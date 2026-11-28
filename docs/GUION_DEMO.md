# Guion de la demo (~12 minutos)

**Antes:** `npm install && npm start`, abrir http://localhost:3000 y en otra pestaña `/tests.html`.

| Tiempo | Acción | Pantalla |
|--------|--------|----------|
| 0:00–0:30 | Problema: pedidos, stock y reparto sin datos para decidir | Intro |
| 0:30–1:00 | Login **C6719** / **admin**; crear pedido (ej. arroz + aceite) | Acceso + cliente |
| 1:00–2:00 | **V6719**: badge de riesgo, reglas del árbol, comparar Árbol/KNN/SVM | Ventas |
| 2:00–3:30 | **A6719**: inventario, EOQ, registrar movimiento / preparar pedidos | Almacén |
| 3:30–5:30 | **R6719**: mapa, ruta A*, ahorro vs vecino cercano; confirmar entrega | Repartidor |
| 5:30–8:30 | **G6719**: Resumen (KPIs, DBSCAN), Productos (demanda, R²), Clientes (K-Means); export CSV si hay tiempo | Gerencia |
| 8:30–9:30 | Tests en vivo: **25 tests passed** en `tests.html` | Tests |
| 9:30–12:00 | Arquitectura (`docs/ARQUITECTURA.md`), registro de usuarios, plan de mejoras | Cierre |

## Credenciales rápidas

| Código | Rol | Contraseña |
|--------|-----|------------|
| C6719 | Cliente | admin |
| V6719 | Ventas | admin |
| A6719 | Almacén | admin |
| R6719 | Repartidor | admin |
| G6719 | Gerencia | admin |

## Mensajes clave por algoritmo

- **Regresión**: demanda continua; R² indica ajuste sobre datos de entrenamiento (sintéticos).
- **Árbol**: reglas legibles; KNN/SVM son referencia en el modal de comparación.
- **K-Means**: k = 4 segmentos comerciales conocidos.
- **DBSCAN**: detecta ruido sin fijar número de clusters.
- **A\***: ruta con heurística; con pocas paradas el vecino más cercano puede empatar.

## Aviso para el jurado

Los históricos son sintéticos y pequeños. Las métricas en `docs/PRUEBAS.md` ilustran el comportamiento; en producción se alimentarían con datos reales de la empresa.