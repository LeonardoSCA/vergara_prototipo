# Despliegue

La forma **recomendada** de ejecutar el proyecto es con **Node.js + Express + SQLite** (`npm start`). Los datos de negocio y los usuarios viven en `database/vergara.db` en el servidor.

## Ejecución local / servidor propio

```bash
npm install
npm start
```

Variables opcionales:

- `PORT=3001` — otro puerto si 3000 está ocupado.

En la terminal aparece un **log** de cada petición a `/api/*` (método, ruta, código HTTP, duración).

## Vercel u otros hosts estáticos

Un despliegue **solo estático** (sin Node) **no** sirve para la versión actual: faltan login, SQLite y sincronización de pedidos. Para demo académica use su laptop con `npm start` o un VPS con Node.

Si en el futuro se separa front estático y API (ver `docs/PLAN_MEJORAS.md`), el front podría ir a Vercel y la API a Railway/Render/Fly.io.

## GitHub

```bash
git init
git add .
git commit -m "Vergara Intelligent Logistics"
git branch -M main
git remote add origin https://github.com/<usuario>/<repositorio>.git
git push -u origin main
```

No suba `database/vergara.db` si contiene datos locales (está en `.gitignore` si está configurado).

## Scripts Python (`ml-reference/`)

No se ejecutan en el despliegue web; son referencia offline con scikit-learn.