-- Esquema SQLite — capa de persistencia (datos de negocio compartidos)
-- Catálogos ML (historicoRiesgo, clientes para mapa) siguen en js/data.js

CREATE TABLE IF NOT EXISTS productos (
  codigo TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  precio REAL NOT NULL,
  stock INTEGER NOT NULL,
  reorden INTEGER NOT NULL,
  historial TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pedidos (
  id INTEGER PRIMARY KEY,
  cliente_idx INTEGER NOT NULL,
  items TEXT NOT NULL,
  total REAL NOT NULL,
  estado TEXT NOT NULL,
  riesgo TEXT,
  prioridad TEXT,
  firmado_por TEXT,
  km_tramo REAL,
  km REAL,
  creado INTEGER NOT NULL,
  preparado INTEGER,
  entregado INTEGER,
  en_ruta INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS movimientos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha INTEGER NOT NULL,
  codigo TEXT NOT NULL,
  nombre TEXT NOT NULL,
  motivo TEXT NOT NULL,
  cantidad INTEGER NOT NULL,
  saldo INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS notificaciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente_idx INTEGER NOT NULL,
  texto TEXT NOT NULL,
  fecha INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS segmentos (
  nombre TEXT PRIMARY KEY,
  segmento TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS meta (
  clave TEXT PRIMARY KEY,
  valor TEXT NOT NULL
);

-- Usuarios del sistema (código = letra de rol + 4 dígitos, p. ej. C6719)
CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  codigo TEXT NOT NULL UNIQUE,
  rol TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  creado INTEGER NOT NULL
);