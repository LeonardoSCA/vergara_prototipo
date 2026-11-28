# Capa de base de datos

- **schema.sql** — tablas: productos, pedidos, movimientos, notificaciones, segmentos, meta, **usuarios**.
- **seed.sql** — inventario inicial.
- **seed-demo.sql** — pedidos y datos de ejemplo para la demo.
- **config.json** — motor SQLite y ruta del archivo.
- **vergara.db** — generado al ejecutar `npm start` (no versionar si tiene datos locales).

Los usuarios de exposición se crean al primer arranque si la tabla `usuarios` está vacía (`C6719` … `G6719`, contraseña `admin`).

Catálogos del mapa, históricos de ML y configuración de roles siguen en `js/data.js`.

## Inicio

```bash
npm install
npm start
```

Abrir **http://localhost:3000**.