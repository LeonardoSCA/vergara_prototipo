/* Vista: Distribución — mapa, análisis y tabla del día (Repartidor). Gerencia: vista completa. */
Vergara.views.distribucion = function () {
  return Vergara.reparto.htmlRutaYMapa() + Vergara.reparto.htmlAnalisis();
};