/* Datos tabulares Gerencia (render + CSV/PDF). */
Vergara.gerenciaDatos = {
  BLOQUES: {
    "resumen-pedidos": { titulo: "Estado de pedidos", archivo: "resumen_pedidos" },
    "resumen-segmentos": { titulo: "Clientes por segmento", archivo: "resumen_segmentos" },
    "prod-ventas": { titulo: "Ventas por producto", archivo: "prod_ventas" },
    "prod-demanda": { titulo: "Demanda proyectada", archivo: "prod_demanda" },
    "prod-inventario": { titulo: "Inventario y almacén", archivo: "prod_inventario" },
    "prod-semanales": { titulo: "Ventas semanales", archivo: "prod_semanales" },
    "prod-anomalias": { titulo: "Pedidos atípicos", archivo: "prod_anomalias" },
    "cli-distribucion": { titulo: "Distribución por segmento", archivo: "cli_distribucion" },
    "cli-detalle": { titulo: "Detalle de clientes", archivo: "cli_detalle" }
  },

  distritoCliente(nombre) {
    const c = Vergara.data.clientes.find(x => x.nombre === nombre);
    if (c) return c.distrito;
    const a = (Vergara.data.analitica.clientes || []).find(x => x.nombre === nombre);
    return a ? a.distrito : "—";
  },

  resumenPedidos() {
    const ui = Vergara.ui, s = Vergara.state;
    const cols = [
      { key: "id", label: "Pedido", type: "num" },
      { key: "cliente", label: "Cliente", type: "text" },
      { key: "total", label: "Total", type: "num" },
      { key: "estado", label: "Estado", type: "text" },
      { key: "riesgo", label: "Riesgo", type: "text" },
      { key: "fecha", label: "Fecha", type: "text" }
    ];
    const filas = s.pedidos.map(o => {
      if (!o.riesgo) Vergara.pedidos.clasificarRiesgo(o);
      const c = Vergara.pedidos.cliente(o);
      return {
        id: o.id,
        cliente: c.nombre,
        total: o.total,
        estado: o.estado,
        riesgo: o.riesgo || "—",
        fecha: ui.fecha(o.creado),
        _html: { riesgo: `<span class="badge ${o.riesgo}">${o.riesgo}</span>` }
      };
    });
    return { cols, filas, defecto: { col: "id", dir: "desc" } };
  },

  resumenSegmentos() {
    const ui = Vergara.ui;
    const seg = Vergara.analitica.segmentar();
    const cols = [
      { key: "nombre", label: "Cliente", type: "text" },
      { key: "frecuencia", label: "Frecuencia", type: "num" },
      { key: "ticket", label: "Ticket prom.", type: "num" },
      { key: "segmento", label: "Segmento", type: "text" }
    ];
    const clases = { VIP: "ok", Recurrente: "ok", Ocasional: "warn", "En riesgo": "bad" };
    const filas = seg.filas.map(f => ({
      nombre: f.nombre,
      frecuencia: f.frecuencia,
      ticket: f.ticketPromedio,
      segmento: f.segmento,
      _export: { ticket: ui.moneda(f.ticketPromedio) },
      _html: { segmento: `<b class="${clases[f.segmento]}">${f.segmento}</b>` }
    }));
    return { cols, filas, defecto: { col: "ticket", dir: "desc" } };
  },

  prodVentas() {
    const ui = Vergara.ui, s = Vergara.state;
    const cols = [
      { key: "codigo", label: "Código", type: "text" },
      { key: "producto", label: "Producto", type: "text" },
      { key: "precio", label: "Precio unit.", type: "num" },
      { key: "unidades", label: "Unids. sesión", type: "num" },
      { key: "monto", label: "Monto (S/)", type: "num" },
      { key: "pct", label: "% del total", type: "num" }
    ];
    const totalUnd = s.productos.reduce((a, p) =>
      a + Vergara.prediccion.unidadesVendidasEnSesion(p.codigo), 0) || 1;
    const filas = s.productos.map(p => {
      const unidades = Vergara.prediccion.unidadesVendidasEnSesion(p.codigo);
      const monto = unidades * p.precio;
      const pct = Math.round(unidades / totalUnd * 1000) / 10;
      return {
        codigo: p.codigo, producto: p.nombre, precio: p.precio, unidades, monto, pct,
        _export: { precio: p.precio.toFixed(2), monto: monto.toFixed(2), pct: pct + "%" }
      };
    });
    return { cols, filas, defecto: { col: "unidades", dir: "desc" } };
  },

  prodDemanda() {
    const s = Vergara.state;
    const cols = [
      { key: "producto", label: "Producto", type: "text" },
      { key: "stock", label: "Stock", type: "num" },
      { key: "demanda", label: "Demanda 30d", type: "num" },
      { key: "cobertura", label: "Cobertura", type: "text" },
      { key: "r2", label: "R²", type: "num" }
    ];
    const filas = s.productos.map(p => {
      const demanda = Vergara.prediccion.demanda30Dias(p);
      const r2 = Vergara.prediccion.confianza(p);
      const ok = p.stock >= demanda;
      const brecha = demanda - p.stock;
      return {
        producto: p.nombre, stock: p.stock, demanda, brecha,
        cobertura: ok ? "Cubierto" : "Faltan " + (demanda - p.stock),
        r2: Math.round(r2 * 100) / 100,
        _html: { cobertura: `<span class="${ok ? "ok" : "bad"}">${ok ? "Cubierto" : "Faltan " + (demanda - p.stock)}</span>` }
      };
    });
    return { cols, filas, defecto: { col: "demanda", dir: "desc" } };
  },

  prodInventario() {
    const ui = Vergara.ui, s = Vergara.state;
    const cols = [
      { key: "codigo", label: "Código", type: "text" },
      { key: "producto", label: "Producto", type: "text" },
      { key: "stock", label: "Stock", type: "num" },
      { key: "reorden", label: "Reorden", type: "num" },
      { key: "eoq", label: "EOQ", type: "num" },
      { key: "valor", label: "Valor stock (S/)", type: "num" },
      { key: "estado", label: "Estado", type: "text" }
    ];
    const filas = s.productos.map(p => {
      const e = ui.estadoStock(p);
      const valor = Math.round(p.stock * p.precio * 100) / 100;
      return {
        codigo: p.codigo, producto: p.nombre, stock: p.stock, reorden: p.reorden,
        eoq: Vergara.inventario.eoq(p), valor,
        estado: e.texto,
        _export: { valor: valor.toFixed(2) },
        _html: { estado: `<span class="${e.clase}">${e.texto}</span>` }
      };
    });
    return { cols, filas, defecto: { col: "stock", dir: "asc" } };
  },

  prodSemanales() {
    const E = Vergara.ml.estadistica, s = Vergara.state;
    const fmt = n => (Math.round(n * 100) / 100);
    const cols = [
      { key: "producto", label: "Producto", type: "text" },
      { key: "media", label: "Media", type: "num" },
      { key: "mediana", label: "Mediana", type: "num" },
      { key: "moda", label: "Moda", type: "num" },
      { key: "varianza", label: "Varianza", type: "num" },
      { key: "std", label: "Desv.", type: "num" },
      { key: "min", label: "Mín", type: "num" },
      { key: "max", label: "Máx", type: "num" },
      { key: "rango", label: "Rango normal", type: "text" }
    ];
    const filas = s.productos.map(p => {
      const r = E.resumen(p.historial);
      return {
        producto: p.nombre,
        media: fmt(r.media), mediana: fmt(r.mediana), moda: fmt(r.moda),
        varianza: fmt(r.varianza), std: fmt(r.std), min: r.min, max: r.max,
        rango: fmt(r.rango.inferior) + " – " + fmt(r.rango.superior)
      };
    });
    return { cols, filas, defecto: { col: "media", dir: "desc" } };
  },

  prodAnomalias() {
    const ui = Vergara.ui;
    const an = Vergara.analitica.anomalias({ eps: 0.15, minSamples: 3 });
    const anomIds = new Set(an.anomalos.map(p => p.id));
    const cols = [
      { key: "id", label: "ID", type: "text" },
      { key: "cliente", label: "Cliente", type: "text" },
      { key: "origen", label: "Origen", type: "text" },
      { key: "monto", label: "Monto", type: "num" },
      { key: "items", label: "Ítems", type: "num" },
      { key: "clase", label: "Clasificación", type: "text" }
    ];
    const pedidos = Vergara.analitica.pedidosAnaliticos();
    const filas = pedidos.map(p => {
      const atip = anomIds.has(p.id);
      return {
        id: p.id, cliente: p.cliente,
        origen: p.origen === "sesión" ? "Sesión" : "Histórico",
        monto: p.monto, items: p.numItems,
        clase: atip ? "Atípico" : "Normal",
        _export: { monto: ui.moneda(p.monto) },
        _html: { clase: `<span class="${atip ? "bad" : "ok"}">${atip ? "Atípico" : "Normal"}</span>` }
      };
    });
    return { cols, filas, defecto: { col: "monto", dir: "desc" }, meta: an };
  },

  cliDistribucion() {
    const seg = Vergara.analitica.segmentar();
    const total = seg.filas.length || 1;
    const cols = [
      { key: "segmento", label: "Segmento", type: "text" },
      { key: "clientes", label: "Nº clientes", type: "num" },
      { key: "pct", label: "% del total", type: "num" },
      { key: "freqProm", label: "Frecuencia prom.", type: "num" },
      { key: "ticketProm", label: "Ticket prom.", type: "num" }
    ];
    const filas = Vergara.analitica.SEGMENTOS.map(n => {
      const miembros = seg.filas.filter(f => f.segmento === n);
      const nCli = miembros.length;
      const freqProm = nCli ? miembros.reduce((a, f) => a + f.frecuencia, 0) / nCli : 0;
      const ticketProm = nCli ? miembros.reduce((a, f) => a + f.ticketPromedio, 0) / nCli : 0;
      return {
        segmento: n, clientes: nCli,
        pct: Math.round(nCli / total * 1000) / 10,
        freqProm: Math.round(freqProm * 10) / 10,
        ticketProm: Math.round(ticketProm * 100) / 100,
        _export: { ticketProm: Vergara.ui.moneda(ticketProm), pct: Math.round(nCli / total * 1000) / 10 + "%" }
      };
    });
    return { cols, filas, defecto: { col: "clientes", dir: "desc" }, meta: seg };
  },

  cliDetalle() {
    const ui = Vergara.ui, s = Vergara.state;
    const seg = Vergara.analitica.segmentar();
    const filtro = s.filtroSegmento || "Todos";
    const cols = [
      { key: "nombre", label: "Cliente", type: "text" },
      { key: "frecuencia", label: "Frecuencia", type: "num" },
      { key: "ticket", label: "Ticket prom.", type: "num" },
      { key: "dias", label: "Días sin compra", type: "num" },
      { key: "segmento", label: "Segmento", type: "text" }
    ];
    const clases = { VIP: "ok", Recurrente: "ok", Ocasional: "warn", "En riesgo": "bad" };
    const filas = seg.filas.filter(f => filtro === "Todos" || f.segmento === filtro).map(f => ({
      nombre: f.nombre,
      frecuencia: f.frecuencia,
      ticket: f.ticketPromedio,
      dias: Math.round(f.diasDesdeUltimaCompra),
      segmento: f.segmento,
      _export: { ticket: ui.moneda(f.ticketPromedio) },
      _html: { segmento: `<b class="${clases[f.segmento]}">${f.segmento}</b>` }
    }));
    return { cols, filas, defecto: { col: "ticket", dir: "desc" }, meta: { filtro, seg } };
  },

  obtener(bloqueId) {
    const map = {
      "resumen-pedidos": () => this.resumenPedidos(),
      "resumen-segmentos": () => this.resumenSegmentos(),
      "prod-ventas": () => this.prodVentas(),
      "prod-demanda": () => this.prodDemanda(),
      "prod-inventario": () => this.prodInventario(),
      "prod-semanales": () => this.prodSemanales(),
      "prod-anomalias": () => this.prodAnomalias(),
      "cli-distribucion": () => this.cliDistribucion(),
      "cli-detalle": () => this.cliDetalle()
    };
    return map[bloqueId] ? map[bloqueId]() : null;
  }
};