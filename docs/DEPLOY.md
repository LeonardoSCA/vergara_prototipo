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

## Vercel (enlace público con login)

El repo incluye `vercel.json`: Express en `@vercel/node` sirve la API y los archivos estáticos.

1. Conecte el repositorio en [vercel.com](https://vercel.com) (rama `main`).
2. **Settings → General → Node.js Version → 22.x** (requerido por `node:sqlite`).
3. Cada `git push` a `main` redespliega.

**Base de datos en Vercel:** SQLite en `/tmp` (datos de demo; puede reiniciarse tras inactividad o nuevo deploy). Para revisión use **G6719** / **admin** (ver README).

**Comprobar deploy:**

- `https://<proyecto>.vercel.app/api/health` → JSON con `"entorno":"vercel"`.
- Login con cuentas demo del README.

**Local** sigue igual: `npm install` y `npm start` → `database/vergara.db` persistente en disco.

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