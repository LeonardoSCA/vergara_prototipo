/* Rol Gerencia: bloques gráfico + tabla ordenable + export por bloque. */
Vergara.gerencia = {
  G: () => Vergara.graficos,
  D: () => Vergara.gerenciaDatos,
  ui: () => Vergara.ui,
  s: () => Vergara.state,

  ordenarFilas(filas, cols, col, dir) {
    const tipo = (cols.find(c => c.key === col) || {}).type || "text";
    return filas.slice().sort((a, b) => {
      let va = a[col], vb = b[col];
      let cmp = 0;
      if (tipo === "num") cmp = (Number(va) || 0) - (Number(vb) || 0);
      else cmp = String(va == null ? "" : va).localeCompare(String(vb == null ? "" : vb), "es");
      return dir === "desc" ? -cmp : cmp;
    });
  },

  valorCelda(fila, col, ui) {
    if (fila._html && fila._html[col.key]) return fila._html[col.key];
    const v = fila[col.key];
    if (col.key === "ticket" && typeof v === "number") return ui.moneda(v);
    if (col.key === "ticketProm" && typeof v === "number") return ui.moneda(v);
    if (col.key === "total" && typeof v === "number") return ui.moneda(v);
    if (col.key === "valor" && typeof v === "number") return ui.moneda(v);
    if (col.key === "compras" && typeof v === "number") return ui.moneda(v);
    if (col.key === "monto" && typeof v === "number") return ui.moneda(v);
    if (col.key === "precio" && typeof v === "number") return ui.moneda(v);
    if (col.key === "pct" && typeof v === "number") return v + "%";
    return v == null ? "" : v;
  },

  filasOrdenadas(bloqueId) {
    const pack = this.D().obtener(bloqueId);
    if (!pack) return pack;
    const ord = this.s().gerenciaTablaOrden[bloqueId] || pack.defecto;
    const filas = this.ordenarFilas(pack.filas, pack.cols, ord.col, ord.dir);
    return Object.assign({}, pack, { filas, orden: ord });
  },

  tablaOrdenable(bloqueId) {
    const pack = this.filasOrdenadas(bloqueId);
    if (!pack) return "";
    const ui = this.ui();
    const ord = pack.orden;
    const ths = pack.cols.map(c => {
      const activo = ord.col === c.key;
      const flecha = activo ? (ord.dir === "asc" ? " ▲" : " ▼") : "";
      return `<th class="th-orden ${activo ? "th-orden-activo" : ""}" data-action="orden-tabla" data-bloque="${bloqueId}" data-col="${c.key}">${c.label}${flecha}</th>`;
    }).join("");
    const trs = pack.filas.map(f =>
      `<tr>${pack.cols.map(c => `<td>${this.valorCelda(f, c, ui)}</td>`).join("")}</tr>`).join("")
      || `<tr><td colspan="${pack.cols.length}" class="muted">Sin datos</td></tr>`;
    const pie = `<div class="acciones tabla-orden-pie no-imprimir">
      <button type="button" class="btn secundario pequeno" data-action="orden-tabla-reset" data-bloque="${bloqueId}">Orden por defecto</button></div>`;
    const exp = `<div class="acciones bloque-export no-imprimir">
      <button type="button" class="btn secundario" data-action="exportar-gerencia-csv" data-bloque="${bloqueId}">Exportar CSV</button>
      <button type="button" class="btn secundario" data-action="exportar-gerencia-pdf" data-bloque="${bloqueId}">Exportar a PDF</button></div>`;
    return `${pie}<table class="tabla tabla-gerencia"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>${exp}`;
  },

  bloque(bloqueId, titulo, grafico, nota) {
    const meta = this.D().BLOQUES[bloqueId] || {};
    const h3 = titulo || meta.titulo || "";
    const ml = Vergara.mlInfo.VINCULOS[bloqueId] ? Vergara.mlInfo.icono(bloqueId) : "";
    return `<section class="card bloque-analitico" data-bloque="${bloqueId}">
      <div class="bloque-analitico-cabecera"><h3>${h3}</h3>${ml}</div>
      ${nota ? `<p class="muted">${nota}</p>` : ""}
      <div class="bloque-grafico">${grafico}</div>
      <div class="bloque-tabla tabla-scroll">${this.tablaOrdenable(bloqueId)}</div></section>`;
  },

  kpis() {
    const s = this.s(), ESTADO = Vergara.ESTADO;
    const entregados = s.pedidos.filter(o => o.estado === ESTADO.ENTREGADO);
    const pctEntregas = s.pedidos.length ? Math.round(entregados.length / s.pedidos.length * 100) : 0;
    const ventas = s.pedidos.reduce((suma, o) => suma + o.total, 0);
    const costoDist = entregados.reduce((a, o) => a + (o.kmTramo || 0), 0) * Vergara.data.config.costoPorKm;
    return { pctEntregas, ventas, costoDist };
  },

  htmlKpis(k) {
    const s = this.s(), ui = this.ui();
    return `<div class="kpis">
      <div class="card kpi"><small>Pedidos</small><b>${s.pedidos.length}</b></div>
      <div class="card kpi"><small>Ventas</small><b>${ui.moneda(k.ventas)}</b></div>
      <div class="card kpi"><small>Entregas completadas</small><b>${k.pctEntregas}%</b></div>
      <div class="card kpi"><small>Costo distribución</small><b>${ui.moneda(k.costoDist)}</b></div>
    </div>`;
  },

  colorSegmento(n) {
    return { VIP: "#1a7f4b", Recurrente: "#3d9e6a", Ocasional: "#b7791f", "En riesgo": "#b30f2f" }[n] || "var(--muted)";
  },

  resumen() {
    const G = this.G(), s = this.s(), k = this.kpis(), ESTADO = Vergara.ESTADO;
    const estados = [ESTADO.PENDIENTE, ESTADO.LISTO, ESTADO.ENTREGADO].map(e => ({
      etiqueta: e, valor: s.pedidos.filter(o => o.estado === e).length,
      color: e === ESTADO.ENTREGADO ? "#1a7f4b" : e === ESTADO.LISTO ? "#b7791f" : "#667085"
    }));
    const seg = Vergara.analitica.segmentar();
    const segDona = Vergara.analitica.SEGMENTOS.map(n => ({
      etiqueta: n, valor: seg.distribucion[n], color: this.colorSegmento(n)
    }));
    return `<h2 class="gerencia-titulo">Resumen ejecutivo</h2>
      <p class="muted">Vista general. Detalle en Productos y Clientes.</p>
      ${this.htmlKpis(k)}
      ${this.bloque("resumen-pedidos", "Estado de pedidos", G.dona(estados), "Gráfico por estado · tabla con todos los pedidos de la sesión.")}
      ${this.bloque("resumen-segmentos", "Clientes por segmento", G.dona(segDona),
        `Silhouette del clustering: ${seg.silhouette.toFixed(2)}`)}`;
  },

  seccionVentasProducto() {
    const G = this.G();
    const pack = this.D().prodVentas();
    const items = pack.filas.map(f => ({ etiqueta: f.producto, valor: f.unidades }));
    return this.bloque("prod-ventas", null, G.barrasHorizontales(items, { titulo: "Unidades por producto (sesión)" }),
      "Pedidos confirmados en la sesión actual.");
  },

  seccionDemanda() {
    const G = this.G();
    const pack = this.D().prodDemanda();
    const graf = G.barrasStockDemanda(pack.filas.map(d => ({
      etiqueta: d.producto, stock: d.stock, demanda: d.demanda
    })), { titulo: "Stock vs demanda proyectada (30 días)" });
    return this.bloque("prod-demanda", null, graf, "Comparación por producto · predicción con regresión lineal.");
  },

  seccionInventario() {
    const G = this.G(), pack = this.D().prodInventario();
    const items = pack.filas.map(f => ({
      etiqueta: f.producto, valor: f.stock,
      clase: f.stock <= f.reorden ? "bar-bajo" : ""
    }));
    return this.bloque("prod-inventario", null,
      G.barrasHorizontales(items, { titulo: "Stock actual por producto" }));
  },

  seccionVentasSemanales() {
    const G = this.G(), s = this.s(), E = Vergara.ml.estadistica;
    const idx = Math.min(Math.max(s.productoEstadisticaIdx || 0, 0), s.productos.length - 1);
    const p = s.productos[idx];
    const r = E.resumen(p.historial);
    const semanas = p.historial.map((v, i) => "S" + (i + 1));
    const grafLinea = G.lineas(semanas, p.historial, {
      titulo: "Serie semanal — " + p.nombre,
      bandaSuperior: p.historial.map(() => r.rango.superior),
      bandaInferior: p.historial.map(() => r.rango.inferior)
    });
    const medias = s.productos.map(pr => ({
      etiqueta: pr.nombre, valor: Math.round(E.resumen(pr.historial).media * 10) / 10
    }));
    const opts = s.productos.map((pr, i) =>
      `<option value="${i}" ${i === idx ? "selected" : ""}>${pr.nombre}</option>`).join("");
    const selector = `<div class="acciones no-imprimir vista-toggle"><label class="muted">Producto en serie
      <select data-change="producto-estadistica">${opts}</select></label></div>`;
    const graf = `${G.barrasHorizontales(medias, { titulo: "Media semanal por producto" })}${selector}${grafLinea}`;
    return this.bloque("prod-semanales", null, graf,
      "Estadística descriptiva (media, IQR): no es un modelo ML; prepara los datos para la regresión en Demanda.");
  },

  seccionAnomalias() {
    const G = this.G();
    const pack = this.D().prodAnomalias();
    const an = pack.meta;
    const puntos = pack.filas.map(f => ({
      x: f.monto, y: f.items, jitterKey: f.id,
      clase: f.clase === "Atípico" ? "punto-anomalo" : "punto-normal",
      r: f.clase === "Atípico" ? 7 : 4
    }));
    const graf = G.dispersión(puntos, {
      titulo: "Monto vs ítems (DBSCAN)", etiqX: "Monto (S/)", etiqY: "Ítems", leyenda: true
    });
    return this.bloque("prod-anomalias", null, graf,
      `Analizados: ${an.total} · atípicos: ${an.anomalos.length} · eps ${an.eps}`);
  },

  productos() {
    return `<h2 class="gerencia-titulo">Productos e inventario</h2>
      <p class="muted">Ventas, demanda, stock y pedidos inusuales.</p>
      ${this.seccionVentasProducto()}
      ${this.seccionDemanda()}
      ${this.seccionInventario()}
      ${this.seccionVentasSemanales()}
      ${this.seccionAnomalias()}`;
  },

  clientes() {
    const G = this.G(), s = this.s();
    const seg = Vergara.analitica.segmentar();
    const filtro = s.filtroSegmento || "Todos";
    const chips = ["Todos"].concat(Vergara.analitica.SEGMENTOS).map(n =>
      `<button type="button" class="btn chip-segmento ${filtro === n ? "activo" : "secundario"}" data-change="filtro-segmento" data-valor="${n}">${n}</button>`
    ).join("");
    const segDona = Vergara.analitica.SEGMENTOS.map(n => ({
      etiqueta: n, valor: seg.distribucion[n], color: this.colorSegmento(n)
    }));
    const detPack = this.filasOrdenadas("cli-detalle");
    const puntos = detPack.filas.map(f => ({
      x: f.frecuencia, y: f.ticket, jitterKey: f.nombre,
      clase: "seg-" + f.segmento.replace(/\s/g, "-").toLowerCase()
    }));
    const disp = G.dispersión(puntos, {
      titulo: "Frecuencia vs ticket (filtro: " + filtro + ")",
      etiqX: "Nº compras", etiqY: "Ticket (S/)"
    });
    return `<h2 class="gerencia-titulo">Clientes</h2>
      <p class="muted">k=${seg.k} · silhouette ${seg.silhouette.toFixed(2)}</p>
      ${this.bloque("cli-distribucion", "Distribución por segmento", G.dona(segDona))}
      <section class="card bloque-analitico" data-bloque="cli-detalle">
        ${Vergara.mlInfo.cabecera("Detalle de clientes", "cli-detalle")}
        <div class="filtros-segmento no-imprimir">${chips}</div>
        <div class="bloque-grafico">${disp}</div>
        <div class="bloque-tabla tabla-scroll">${this.tablaOrdenable("cli-detalle")}</div>
      </section>`;
  }
};

Vergara.views.gerenciaResumen = () => Vergara.gerencia.resumen();
Vergara.views.gerenciaProductos = () => Vergara.gerencia.productos();
Vergara.views.gerenciaClientes = () => Vergara.gerencia.clientes();
Vergara.views.dashboard = Vergara.views.gerenciaResumen;