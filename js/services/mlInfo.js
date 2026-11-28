/* Iconos ? y textos de algoritmos ML usados en el prototipo (no estadística clásica ni EOQ). */
Vergara.mlInfo = {
  MODELOS: {
    "arbol-riesgo": {
      titulo: "Árbol de decisión (ID3)",
      texto: "Clasifica el riesgo del pedido (bajo, medio, alto) con reglas legibles. En Ventas alimenta la columna de riesgo; en Reparto define la prioridad."
    },
    "regresion-demanda": {
      titulo: "Regresión lineal",
      texto: "Estima la demanda a 30 días a partir del historial semanal y los pedidos de la sesión. El R² mide el ajuste del modelo."
    },
    "kmeans-clientes": {
      titulo: "K-Means",
      texto: "Segmenta clientes (VIP, Recurrente, Ocasional, En riesgo) según frecuencia, ticket y recencia de compra."
    },
    "dbscan-pedidos": {
      titulo: "DBSCAN",
      texto: "Detecta pedidos atípicos por densidad en monto e ítems; los puntos aislados se marcan como ruido."
    },
    "astar-ruta": {
      titulo: "A* (búsqueda informada)",
      texto: "Ordena las paradas de reparto minimizando la distancia total desde el almacén, con heurística admisible sobre coordenadas km."
    },
    "rutas-comparacion": {
      titulo: "A* vs vecino más cercano",
      texto: "La ruta optimizada usa A*. El ahorro % compara contra el método tradicional (vecino más cercano). La opción “Otra ruta aleatoria” puede usar vecino más cercano u Hill Climbing según el modo activo."
    },
    "hill-climbing-nota": {
      titulo: "Hill Climbing",
      texto: "Búsqueda local que intercambia paradas adyacentes para bajar la distancia hasta un óptimo local. Referencia interna al comparar alternativas de ruta."
    },
    "clasificadores-riesgo": {
      titulo: "Árbol, KNN y SVM",
      texto: "Comparación de clasificadores de riesgo: árbol (reglas), KNN (voto por vecinos) y SVM lineal (hiperplano alto/bajo; no clasifica riesgo medio)."
    }
  },

  /* Clave de bloque o vista → modelo ML */
  VINCULOS: {
    "resumen-pedidos": "arbol-riesgo",
    "resumen-segmentos": "kmeans-clientes",
    "prod-demanda": "regresion-demanda",
    "prod-anomalias": "dbscan-pedidos",
    "cli-distribucion": "kmeans-clientes",
    "cli-detalle": "kmeans-clientes",
    "ventas-pedidos": "arbol-riesgo",
    "reparto-mapa": "astar-ruta",
    "reparto-analisis": "rutas-comparacion"
  },

  modelo(id) {
    const key = this.VINCULOS[id] || id;
    return this.MODELOS[key];
  },

  icono(id) {
    const alg = this.modelo(id);
    if (!alg) return "";
    const ui = Vergara.ui;
    const t = ui.escapar(alg.titulo);
    const txt = ui.escapar(alg.texto);
    return `<span class="info-ml no-imprimir" tabindex="0" aria-label="Modelo ML: ${t}"><span class="info-ml-btn">?</span>
      <span class="info-ml-panel" role="tooltip"><b>${t}</b><br>${txt}</span></span>`;
  },

  cabecera(titulo, idMl, tag) {
    const h = tag || "h3";
    return `<div class="bloque-analitico-cabecera"><${h}>${titulo}</${h}>${idMl ? this.icono(idMl) : ""}</div>`;
  }
};