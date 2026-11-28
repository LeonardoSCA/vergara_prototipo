# Arquitectura del sistema

Los **diagramas** son esquemas de cómo se conectan las piezas (navegador, API, base de datos, módulos JS). Sirven para la documentación del proyecto y la defensa oral; no son capturas de pantalla.

## Vista general

```mermaid
flowchart LR
  subgraph cliente [Navegador]
    UI[index.html + views]
    ML[js/services/ml]
    UI --> ML
  end
  subgraph servidor [Node.js]
    API[Express /api/*]
    DB[(SQLite vergara.db)]
    API --> DB
  end
  UI -->|fetch datos y auth| API
```

## Capas

| Capa | Ubicación | Responsabilidad |
|------|-----------|-----------------|
| Presentación | `js/views/`, `css/` | Pantallas por rol |
| Aplicación | `js/main.js`, `js/state.js` | Sesión, menú, eventos |
| Servicios | `js/services/` | Pedidos, inventario, rutas, exportar, auth |
| ML | `js/services/ml/` | Algoritmos ejecutados en el cliente |
| API | `server/index.js` | REST: datos, login, registro |
| Persistencia | `server/db.js`, `database/` | Productos, pedidos, usuarios, etc. |
| Estáticos | `js/data.js` | Clientes del mapa, históricos ML, config |

## Flujo de un pedido

```mermaid
sequenceDiagram
  participant C as Cliente/Ventas
  participant API as Express
  participant DB as SQLite
  participant A as Almacén
  participant R as Repartidor
  C->>C: Clasificar riesgo Árbol
  C->>API: PUT /api/datos
  API->>DB: Guardar pedido
  A->>API: PUT preparado
  R->>C: A star planifica ruta
  R->>API: PUT entregado
```

## Autenticación

```mermaid
flowchart TD
  L[Login: código + contraseña] --> V{Validar formato C####}
  V -->|ok| Q[Buscar en tabla usuarios]
  Q --> M{Contraseña scrypt}
  M -->|ok| S[Sesión: rol + menú]
  M -->|no| E[Error]
```

Tabla `usuarios`: `nombre`, `codigo` (único), `rol`, `password_hash`.

## Algoritmo → pantalla

| Algoritmo | Pantalla / módulo |
|-----------|-------------------|
| Árbol | Ventas — riesgo del pedido |
| KNN / SVM | Ventas — comparar clasificadores |
| Regresión | Gerencia — demanda por producto |
| K-Means | Gerencia — clientes |
| DBSCAN | Gerencia — resumen / pedidos |
| A* | Repartidor — distribución |
| EOQ (no ML) | Almacén — reposición |

Detalle de criterios y fórmulas en los headers de `js/services/ml/*.js` y en el icono **?** de la UI.