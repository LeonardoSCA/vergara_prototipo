/* Capa de acceso a datos: SQLite (preparado para cambiar driver vía database/config.json). */
const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");
const auth = require("./auth");

const RAIZ = path.join(__dirname, "..");
const config = JSON.parse(fs.readFileSync(path.join(RAIZ, "database", "config.json"), "utf8"));

function rutaArchivoDb() {
  if (process.env.VERCEL) return path.join("/tmp", "vergara.db");
  return path.resolve(RAIZ, config.sqlite.file);
}

function conectar() {
  if (config.driver !== "sqlite") throw new Error("Solo SQLite está implementado; driver=" + config.driver);
  const archivoDb = rutaArchivoDb();
  const nuevo = !fs.existsSync(archivoDb);
  const db = new DatabaseSync(archivoDb);
  db.exec(process.env.VERCEL ? "PRAGMA journal_mode = DELETE" : "PRAGMA journal_mode = WAL");
  db.exec("PRAGMA foreign_keys = ON");
  const schema = fs.readFileSync(path.join(RAIZ, "database", "schema.sql"), "utf8");
  db.exec(schema);
  if (nuevo || db.prepare("SELECT COUNT(*) AS n FROM productos").get().n === 0) {
    db.exec(fs.readFileSync(path.join(RAIZ, "database", "seed.sql"), "utf8"));
  }
  migrarPedidosEnRuta(db);
  cargarDemoSiFalta(db);
  sembrarUsuariosDemo(db);
  return db;
}

function sembrarUsuariosDemo(database) {
  const n = database.prepare("SELECT COUNT(*) AS n FROM usuarios").get().n;
  if (n > 0) return;
  const ahora = Date.now();
  const hashAdmin = auth.hashPassword("admin");
  const demos = [
    { nombre: "Demo Cliente", codigo: "C6719", rol: "cliente" },
    { nombre: "Demo Ventas", codigo: "V6719", rol: "ventas" },
    { nombre: "Demo Almacén", codigo: "A6719", rol: "almacen" },
    { nombre: "Demo Repartidor", codigo: "R6719", rol: "repartidor" },
    { nombre: "Demo Gerencia", codigo: "G6719", rol: "gerencia" },
  ];
  const ins = database.prepare(
    "INSERT INTO usuarios (nombre, codigo, rol, password_hash, creado) VALUES (?,?,?,?,?)"
  );
  demos.forEach(u => ins.run(u.nombre, u.codigo, u.rol, hashAdmin, ahora));
}

function migrarPedidosEnRuta(database) {
  const cols = database.prepare("PRAGMA table_info(pedidos)").all().map(c => c.name);
  if (!cols.includes("en_ruta")) database.exec("ALTER TABLE pedidos ADD COLUMN en_ruta INTEGER NOT NULL DEFAULT 0");
}

function cargarDemoSiFalta(database) {
  const nPed = database.prepare("SELECT COUNT(*) AS n FROM pedidos").get().n;
  const ver = database.prepare("SELECT valor FROM meta WHERE clave = 'demo_datos'").get();
  if (nPed > 0 && ver && ver.valor === "3") return;
  if (nPed > 0 && (!ver || ver.valor !== "3")) {
    database.exec(fs.readFileSync(path.join(RAIZ, "database", "seed.sql"), "utf8"));
  }
  database.exec(fs.readFileSync(path.join(RAIZ, "database", "seed-demo.sql"), "utf8"));
}

let db = conectar();

function leerTodo() {
  const productos = db.prepare("SELECT * FROM productos").all().map(p => ({
    codigo: p.codigo, nombre: p.nombre, precio: p.precio, stock: p.stock, reorden: p.reorden,
    historial: JSON.parse(p.historial)
  }));
  const pedidos = db.prepare("SELECT * FROM pedidos ORDER BY id").all().map(rowToPedido);
  const movimientos = db.prepare("SELECT fecha, codigo, nombre, motivo, cantidad, saldo FROM movimientos ORDER BY id").all();
  const notificaciones = db.prepare("SELECT cliente_idx AS clienteIdx, texto, fecha FROM notificaciones ORDER BY id").all();
  const segmentos = {};
  db.prepare("SELECT nombre, segmento FROM segmentos").all().forEach(r => { segmentos[r.nombre] = r.segmento; });
  const meta = db.prepare("SELECT valor FROM meta WHERE clave = 'siguiente_id'").get();
  const siguienteId = meta ? parseInt(meta.valor, 10) : 1;
  return { productos, pedidos, movimientos, notificaciones, segmentos, siguienteId };
}

function rowToPedido(p) {
  const o = {
    id: p.id, clienteIdx: p.cliente_idx, items: JSON.parse(p.items), total: p.total, estado: p.estado,
    creado: p.creado
  };
  if (p.riesgo) o.riesgo = p.riesgo;
  if (p.prioridad) o.prioridad = p.prioridad;
  if (p.firmado_por) o.firmadoPor = p.firmado_por;
  if (p.km_tramo != null) o.kmTramo = p.km_tramo;
  if (p.km != null) o.km = p.km;
  if (p.preparado) o.preparado = p.preparado;
  if (p.entregado) o.entregado = p.entregado;
  o.enRuta = !!(p.en_ruta);
  return o;
}

function guardarTodo(datos) {
  db.exec("BEGIN");
  try {
    db.prepare("DELETE FROM productos").run();
    db.prepare("DELETE FROM pedidos").run();
    db.prepare("DELETE FROM movimientos").run();
    db.prepare("DELETE FROM notificaciones").run();
    db.prepare("DELETE FROM segmentos").run();

    const insP = db.prepare("INSERT INTO productos (codigo,nombre,precio,stock,reorden,historial) VALUES (?,?,?,?,?,?)");
    datos.productos.forEach(p => insP.run(p.codigo, p.nombre, p.precio, p.stock, p.reorden, JSON.stringify(p.historial)));

    const insPed = db.prepare(`INSERT INTO pedidos (id,cliente_idx,items,total,estado,riesgo,prioridad,firmado_por,km_tramo,km,creado,preparado,entregado,en_ruta)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    (datos.pedidos || []).forEach(o => insPed.run(
      o.id, o.clienteIdx, JSON.stringify(o.items), o.total, o.estado,
      o.riesgo || null, o.prioridad || null, o.firmadoPor || null,
      o.kmTramo ?? null, o.km ?? null, o.creado, o.preparado || null, o.entregado || null,
      o.enRuta ? 1 : 0
    ));

    const insM = db.prepare("INSERT INTO movimientos (fecha,codigo,nombre,motivo,cantidad,saldo) VALUES (?,?,?,?,?,?)");
    (datos.movimientos || []).forEach(m => insM.run(m.fecha, m.codigo, m.nombre, m.motivo, m.cantidad, m.saldo));

    const insN = db.prepare("INSERT INTO notificaciones (cliente_idx,texto,fecha) VALUES (?,?,?)");
    (datos.notificaciones || []).forEach(n => insN.run(n.clienteIdx, n.texto, n.fecha));

    const insS = db.prepare("INSERT INTO segmentos (nombre,segmento) VALUES (?,?)");
    Object.keys(datos.segmentos || {}).forEach(n => insS.run(n, datos.segmentos[n]));

    db.prepare("INSERT OR REPLACE INTO meta (clave,valor) VALUES ('siguiente_id',?)").run(String(datos.siguienteId || 1));
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

function reiniciar() {
  db.exec(fs.readFileSync(path.join(RAIZ, "database", "seed.sql"), "utf8"));
  db.exec(fs.readFileSync(path.join(RAIZ, "database", "seed-demo.sql"), "utf8"));
  return leerTodo();
}

function autenticarUsuario(codigo, password) {
  const normalizado = auth.normalizarCodigo(codigo);
  if (!normalizado) return { ok: false, error: "Código inválido. Use una letra (C, V, A, R o G) y cuatro dígitos." };
  const fila = db.prepare("SELECT nombre, codigo, rol, password_hash FROM usuarios WHERE codigo = ?").get(normalizado);
  if (!fila) return { ok: false, error: "No existe un usuario con ese código." };
  const rolCodigo = auth.rolDesdeCodigo(normalizado);
  if (rolCodigo && fila.rol !== rolCodigo) {
    return { ok: false, error: "El código no coincide con el rol registrado." };
  }
  if (!auth.verificarPassword(password, fila.password_hash)) {
    return { ok: false, error: "Contraseña incorrecta." };
  }
  return {
    ok: true,
    usuario: { nombre: fila.nombre, codigo: fila.codigo, rol: fila.rol },
  };
}

function registrarUsuario(nombre, rol, password) {
  const nom = String(nombre || "").trim();
  if (nom.length < 2) return { ok: false, error: "Indique su nombre (mínimo 2 caracteres)." };
  if (!auth.PREFIJO_ROL[rol]) return { ok: false, error: "Seleccione un rol válido." };
  const pass = String(password || "");
  if (pass.length < 1) return { ok: false, error: "La contraseña no puede estar vacía." };
  let codigo;
  try {
    codigo = auth.generarCodigoNuevo(db, rol);
  } catch (e) {
    return { ok: false, error: e.message };
  }
  const creado = Date.now();
  const hash = auth.hashPassword(pass);
  try {
    db.prepare("INSERT INTO usuarios (nombre, codigo, rol, password_hash, creado) VALUES (?,?,?,?,?)").run(
      nom,
      codigo,
      rol,
      hash,
      creado
    );
  } catch (e) {
    return { ok: false, error: "No se pudo registrar. ¿El código ya existe?" };
  }
  return { ok: true, usuario: { nombre: nom, codigo, rol } };
}

module.exports = {
  leerTodo,
  guardarTodo,
  reiniciar,
  autenticarUsuario,
  registrarUsuario,
  config: config.driver,
};