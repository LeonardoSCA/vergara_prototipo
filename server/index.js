/* Servidor: API REST + archivos estáticos del prototipo (capa de servidor). */
const path = require("path");
const express = require("express");
const db = require("./db");

const app = express();
const PUERTO = process.env.PORT || 3000;
const RAIZ = path.join(__dirname, "..");

app.use(express.json({ limit: "4mb" }));

app.use((req, res, next) => {
  const t0 = Date.now();
  res.on("finish", () => {
    const ms = Date.now() - t0;
    if (req.path.startsWith("/api/")) {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} → ${res.statusCode} (${ms} ms)`);
    }
  });
  next();
});

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    motor: db.config,
    entorno: process.env.VERCEL ? "vercel" : "local",
    mensaje: "Vergara Intelligent Logistics",
  });
});

app.get("/api/datos", (req, res) => {
  try {
    res.json(db.leerTodo());
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put("/api/datos", (req, res) => {
  try {
    db.guardarTodo(req.body);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/api/reiniciar", (req, res) => {
  try {
    res.json(db.reiniciar());
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/api/auth/login", (req, res) => {
  try {
    const { codigo, password } = req.body || {};
    const r = db.autenticarUsuario(codigo, password);
    res.status(r.ok ? 200 : 401).json(r);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/api/auth/register", (req, res) => {
  try {
    const { nombre, rol, password } = req.body || {};
    const r = db.registrarUsuario(nombre, rol, password);
    res.status(r.ok ? 201 : 400).json(r);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.use(express.static(RAIZ));

module.exports = app;

if (!process.env.VERCEL) {
  const servidor = app.listen(PUERTO, () => {
    const url = `http://localhost:${PUERTO}`;
    console.log("\n  ═══════════════════════════════════════════════════");
    console.log("   VERGARA INTELLIGENT LOGISTICS");
    console.log("  ═══════════════════════════════════════════════════");
    console.log(`   Abra en el navegador:  ${url}`);
    console.log(`   Tests unitarios:       ${url}/tests.html`);
    console.log(`   Base de datos:         database/vergara.db (SQLite)`);
    console.log("  ═══════════════════════════════════════════════════\n");
  });

  servidor.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`\n  El puerto ${PUERTO} ya está en uso (otro "npm start" sigue activo).`);
      console.error("  • Cierre esa terminal o detenga el proceso Node en ese puerto.");
      console.error(`  • O use otro puerto:  PORT=3001 npm start\n`);
      process.exit(1);
    }
    throw err;
  });
}