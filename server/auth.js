/* Registro e inicio de sesión por código de usuario (letra de rol + 4 dígitos). */
const crypto = require("crypto");

const PREFIJO_ROL = {
  cliente: "C",
  ventas: "V",
  almacen: "A",
  repartidor: "R",
  gerencia: "G",
};

const ROL_DESDE_PREFIJO = Object.fromEntries(
  Object.entries(PREFIJO_ROL).map(([rol, letra]) => [letra.toUpperCase(), rol])
);

const FORMATO_CODIGO = /^[cvargCVARG](\d{4})$/;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verificarPassword(password, almacenado) {
  const partes = (almacenado || "").split(":");
  if (partes.length !== 2) return false;
  const [salt, hash] = partes;
  const calculado = crypto.scryptSync(password, salt, 64).toString("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(calculado, "hex"));
  } catch {
    return false;
  }
}

function normalizarCodigo(codigo) {
  const c = String(codigo || "").trim();
  if (!FORMATO_CODIGO.test(c)) return null;
  const letra = c[0].toUpperCase();
  const digitos = c.slice(1);
  return letra + digitos;
}

function rolDesdeCodigo(codigo) {
  const n = normalizarCodigo(codigo);
  if (!n) return null;
  return ROL_DESDE_PREFIJO[n[0]] || null;
}

function generarCodigoNuevo(db, rol) {
  const prefijo = PREFIJO_ROL[rol];
  if (!prefijo) throw new Error("Rol no válido");
  const existentes = db
    .prepare("SELECT codigo FROM usuarios WHERE codigo LIKE ?")
    .all(prefijo + "%")
    .map(r => r.codigo);
  const set = new Set(existentes);
  for (let i = 0; i < 200; i++) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const codigo = prefijo + String(num);
    if (!set.has(codigo)) return codigo;
  }
  throw new Error("No se pudo generar un código único; intente de nuevo");
}

module.exports = {
  PREFIJO_ROL,
  hashPassword,
  verificarPassword,
  normalizarCodigo,
  rolDesdeCodigo,
  generarCodigoNuevo,
};