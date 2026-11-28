# Vergara Intelligent Logistics

Prototipo web para **Distribuidora Vergara S.A.C.**: pedido → almacén → reparto → indicadores de gerencia, con **Machine Learning en JavaScript** (regresión lineal, árbol de decisión, KNN/SVM, K-Means, DBSCAN, A* y comparación de rutas).

## Stack

- Front: HTML, CSS y JavaScript vanilla (`window.Vergara`).
- Servidor: **Node.js + Express** (API REST y archivos estáticos).
- Persistencia: **SQLite** en [`database/`](database/) (`vergara.db` se crea al arrancar).
- Sesión de usuario y preferencias de UI: registro/login en SQLite; carrito y filtros en `localStorage`.
- Algoritmos: `js/services/ml/`; catálogos y mapa en `js/data.js`.

## Cómo ejecutarlo

1. Instale [Node.js](https://nodejs.org/) **22.5 o superior** (SQLite integrado en Node).
2. En la carpeta del proyecto:

```bash
npm install
npm start
```

3. Abra la URL que muestra la terminal (por defecto **http://localhost:3000**).

> No use Live Server ni abrir `index.html` directamente: sin `npm start` no hay API ni usuarios en base de datos.

Si el puerto está ocupado: `PORT=3001 npm start`.

**Vercel:** el mismo código se despliega con API + login (`vercel.json`). En el panel de Vercel use **Node.js 22.x**. La base en la nube es temporal (`/tmp`); para revisión remota use las cuentas demo del README. Detalle en [`docs/DEPLOY.md`](docs/DEPLOY.md).

## Acceso (login)

Al abrir la app verá **Iniciar sesión** o **Registrarse**.

| Concepto | Detalle |
|----------|---------|
| Código | Una letra de rol + **4 dígitos**: **C**liente, **V**entas, **A**lmacén, **R**epartidor, **G**erencia (ej. `V1234`). Mayúsculas o minúsculas. |
| Registro | Nombre, rol y contraseña; el sistema genera el código automáticamente. |
| Exposición | `C6719`, `V6719`, `A6719`, `R6719`, `G6719` — contraseña **`admin`**. |

Cada rol solo ve las pantallas de su función.

| Rol | Pantallas |
|-----|-----------|
| Cliente | Portal de clientes |
| Ventas | Panel de ventas |
| Almacén | Inventario y preparación |
| Repartidor | Distribución · Entregas de hoy · Entregas realizadas |
| Gerencia | Resumen · Productos · Clientes |

## Flujo de prueba sugerido

1. Inicie con **C6719** / **admin**, confirme un pedido.
2. **V6719**: riesgo del pedido, reglas del árbol, comparar clasificadores.
3. **A6719**: alertas EOQ, movimientos, preparar pedidos.
4. **R6719**: mapa con ruta A*, confirmar entrega (firma/foto en móvil).
5. **G6719**: KPIs, demanda (regresión), segmentos K-Means, anomalías DBSCAN, export CSV/PDF por bloque.

## Tests unitarios (ML)

Con el servidor en marcha: **http://localhost:3000/tests.html** — **25 pruebas**. Detalle y métricas en [`docs/PRUEBAS.md`](docs/PRUEBAS.md).

## Machine Learning (dónde se usa)

| Algoritmo | Uso principal |
|-----------|----------------|
| Regresión lineal | Demanda a 30 días (gerencia / predicción) |
| Árbol de decisión | Riesgo y prioridad de pedidos (ventas) |
| KNN / SVM | Comparación de clasificadores (ventas) |
| K-Means | Segmentación de clientes (gerencia) |
| DBSCAN | Pedidos atípicos (gerencia) |
| A* (+ comparación) | Ruta de reparto (repartidor) |
| Estadística descriptiva | Ventas semanales (gerencia; no es modelo ML) |

Almacén usa **EOQ y reglas de inventario**, sin modelos ML.

Icono **?** en pantalla: explicación del modelo (véase `js/services/mlInfo.js`).

## Documentación

| Archivo | Contenido |
|---------|-----------|
| [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) | Diagramas y capas del sistema |
| [`docs/PRUEBAS.md`](docs/PRUEBAS.md) | Tests y tabla de métricas |
| [`docs/GUION_DEMO.md`](docs/GUION_DEMO.md) | Guion para presentación (~12 min) |
| [`docs/PLAN_MEJORAS.md`](docs/PLAN_MEJORAS.md) | Escalabilidad y mejoras futuras |
| [`docs/DEPLOY.md`](docs/DEPLOY.md) | Despliegue |
| [`docs/UAT.md`](docs/UAT.md) | Plantilla de pruebas con usuarios |
| [`database/README.md`](database/README.md) | Esquema y seeds |
| [`ml-reference/README.md`](ml-reference/README.md) | Scripts Python de referencia |

## Estructura del proyecto

```
vergara-prototipo-mejorado/
├── index.html
├── tests.html
├── server/           Express, db.js, auth
├── database/         schema.sql, seeds, vergara.db
├── css/
├── js/
│   ├── data.js · state.js · main.js · ui.js
│   ├── services/     auth, storage, ml/, exportar, …
│   └── views/        login, cliente, ventas, almacen, reparto, gerencia
└── ml-reference/
```

## Limitaciones del prototipo

- Históricos de riesgo y compras en parte **sintéticos** (`js/data.js`); métricas **ilustrativas**.
- Rutas con coordenadas simuladas en km (mapa Leaflet).
- Contraseñas con hash en SQLite; sin JWT ni recuperación de clave (adecuado para demo académica).

Scripts Python opcionales:

```bash
cd ml-reference && pip install -r requirements.txt && python regresion_demanda.py
```