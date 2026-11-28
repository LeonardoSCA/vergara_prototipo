/* Exportación de reportes: descarga directa a la carpeta de descargas (CSV y PDF).
   El PDF usa jsPDF (archivo local en js/vendor/); no abre el diálogo de impresión de Windows. */
Vergara.exportar = {
  EMPRESA: "Distribuidora Vergara S.A.C.",
  SISTEMA: "Vergara Intelligent Logistics",

  fechaReporte() {
    return new Date().toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" });
  },

  // Descarga compatible con Chrome/Edge/Firefox en Windows, Linux y macOS
  descargarBlob(nombreArchivo, blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nombreArchivo;
    a.rel = "noopener";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 250);
    Vergara.ui.toast("Descargado: " + nombreArchivo);
  },

  descargar(nombreArchivo, filas) {
    const celda = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
    const csv = "\ufeff" + filas.map(f => f.map(celda).join(";")).join("\r\n");
    this.descargarBlob(nombreArchivo, new Blob([csv], { type: "text/csv;charset=utf-8" }));
  },

  _pdfDoc() {
    if (!window.jspdf || !window.jspdf.jsPDF) throw new Error("jsPDF no cargado");
    return new window.jspdf.jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  },

  _pdfCabecera(doc, titulo, subtitulo) {
    const s = Vergara.state;
    const rol = s.rol ? Vergara.data.roles[s.rol].titulo : "Sin sesión";
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(this.SISTEMA, 14, 16);
    doc.setFontSize(11);
    doc.text(titulo, 14, 24);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(80);
    doc.text(this.EMPRESA + "  ·  Rol: " + rol + "  ·  Generado: " + this.fechaReporte(), 14, 30);
    if (subtitulo) doc.text(subtitulo, 14, 35);
    doc.setTextColor(0);
    return subtitulo ? 40 : 36;
  },

  // Escribe líneas con salto de página automático; devuelve la posición Y final
  _pdfLineas(doc, lineas, yInicio) {
    const ancho = 182;
    let y = yInicio;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    lineas.forEach(linea => {
      const partes = doc.splitTextToSize(String(linea), ancho);
      partes.forEach(p => {
        if (y > 288) { doc.addPage(); y = 18; }
        doc.text(p, 14, y);
        y += 4.8;
      });
    });
    return y;
  },

  // Tabla con rejilla (bordes visibles), encabezado sombreado y filas alternadas
  _pdfTabla(doc, encabezados, filas, yInicio) {
    const margenX = 14;
    const anchoTabla = 182;
    const cols = encabezados.length;
    const pad = 1.8;
    const interlinea = cols > 8 ? 3.6 : 4;
    const altoMin = 7;
    const fuente = cols > 8 ? 7 : 8;
    const anchos = encabezados.map((_, i) => anchoTabla / cols);
    let y = yInicio;
    let filaPar = 0;

    const alturaFila = vals => {
      doc.setFontSize(fuente);
      let alto = altoMin;
      vals.forEach((v, i) => {
        const lineas = doc.splitTextToSize(String(v == null ? "" : v), anchos[i] - 2 * pad).length;
        alto = Math.max(alto, lineas * interlinea + 2 * pad);
      });
      return alto;
    };

    const dibujarFila = (vals, modo) => {
      const h = alturaFila(vals);
      if (y + h > 285) { doc.addPage(); y = 18; filaPar = 0; }
      let x = margenX;
      doc.setFontSize(fuente);
      doc.setLineWidth(0.25);
      vals.forEach((v, i) => {
        const w = anchos[i];
        if (modo === "th") {
          doc.setFillColor(235, 238, 243);
          doc.setDrawColor(120, 126, 136);
          doc.setTextColor(25);
          doc.setFont("helvetica", "bold");
          doc.rect(x, y, w, h, "FD");
        } else {
          const zebra = filaPar % 2 === 1;
          doc.setFillColor(zebra ? 248 : 255, zebra ? 249 : 255, zebra ? 251 : 255);
          doc.setDrawColor(160, 166, 175);
          doc.setTextColor(0);
          doc.setFont("helvetica", "normal");
          doc.rect(x, y, w, h, "FD");
        }
        const lineas = doc.splitTextToSize(String(v == null ? "" : v), w - 2 * pad);
        let ty = y + pad + interlinea * 0.85;
        lineas.forEach(linea => {
          doc.text(linea, x + pad, ty);
          ty += interlinea;
        });
        x += w;
      });
      if (modo !== "th") filaPar++;
      y += h;
      return y;
    };

    dibujarFila(encabezados, "th");
    filas.forEach(f => dibujarFila(f, "td"));
    doc.setDrawColor(0);
    doc.setTextColor(0);
    return y + 5;
  },

  _nombrePdf(prefijo) {
    const d = new Date();
    const p = n => String(n).padStart(2, "0");
    return prefijo + "_" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "_" + p(d.getHours()) + p(d.getMinutes()) + ".pdf";
  },

  _guardarPdf(doc, nombre) {
    const blob = doc.output("blob");
    this.descargarBlob(nombre, blob);
  },

  // --- CSV detallados ---

  pedidos() {
    const ui = Vergara.ui;
    const filas = [
      ["EMPRESA", this.EMPRESA],
      ["REPORTE", "Pedidos"],
      ["GENERADO", this.fechaReporte()],
      ["ROL", Vergara.state.rol ? Vergara.data.roles[Vergara.state.rol].titulo : ""],
      []
    ];
    filas.push(["ID", "Fecha", "Cliente", "Distrito", "Nº ítems", "Detalle", "Total (S/)", "Estado", "Riesgo", "Prioridad", "Firmado por", "Km tramo"]);
    Vergara.state.pedidos.forEach(o => {
      if (!o.riesgo) Vergara.pedidos.clasificarRiesgo(o);
      const c = Vergara.pedidos.cliente(o);
      filas.push([
        o.id, ui.fecha(o.creado), c.nombre, c.distrito || "", o.items.length,
        o.items.map(i => i.cantidad + "× " + i.nombre).join(" | "),
        o.total.toFixed(2), o.estado, o.riesgo || "", o.prioridad || "",
        o.firmadoPor || "", o.kmTramo != null ? o.kmTramo.toFixed(2) : ""
      ]);
    });
    this.descargar("pedidos_vergara.csv", filas);
  },

  inventario() {
    const ui = Vergara.ui;
    const filas = [
      ["EMPRESA", this.EMPRESA],
      ["REPORTE", "Inventario"],
      ["GENERADO", this.fechaReporte()],
      []
    ];
    filas.push([
      "Código", "Producto", "Precio (S/)", "Stock (und)", "Valor stock (S/)", "Punto reorden",
      "Sugerencia reponer (und)", "Demanda 30 días (und)", "Confiabilidad (R²)", "Estado"
    ]);
    Vergara.state.productos.forEach(p => {
      const e = ui.estadoStock(p);
      const valor = p.stock * p.precio;
      const r2 = Vergara.prediccion.confianza(p);
      filas.push([
        p.codigo, p.nombre, p.precio.toFixed(2), p.stock, valor.toFixed(2), p.reorden,
        Vergara.inventario.eoq(p), Vergara.prediccion.demanda30Dias(p), r2.toFixed(2), e.texto
      ]);
    });
    const bajos = Vergara.inventario.productosBajos().length;
    filas.push([]);
    filas.push(["RESUMEN", "Productos en lista", Vergara.state.productos.length]);
    filas.push(["RESUMEN", "Productos bajo reorden", bajos]);
    this.descargar("inventario_vergara.csv", filas);
  },

  movimientos() {
    const ui = Vergara.ui;
    const filas = [
      ["EMPRESA", this.EMPRESA],
      ["REPORTE", "Historial de movimientos"],
      ["GENERADO", this.fechaReporte()],
      []
    ];
    filas.push(["Fecha", "Código", "Producto", "Tipo", "Cantidad", "Saldo", "Valor estimado (S/)", "Motivo"]);
    Vergara.state.movimientos.forEach(m => {
      const p = Vergara.state.productos.find(x => x.codigo === m.codigo);
      const precio = p ? p.precio : 0;
      filas.push([
        ui.fecha(m.fecha), m.codigo, m.nombre, m.cantidad > 0 ? "Entrada" : "Salida",
        m.cantidad, m.saldo, (Math.abs(m.cantidad) * precio).toFixed(2), m.motivo
      ]);
    });
    filas.push([]);
    filas.push(["RESUMEN", "Total movimientos", Vergara.state.movimientos.length]);
    this.descargar("movimientos_vergara.csv", filas);
  },

  // --- PDF por vista (sustituye window.print) ---

  pdfVista() {
    try {
      const s = Vergara.state;
      if (!s.rol) return Vergara.ui.toast("Ingrese con un rol para exportar");
      const pestana = s.pestana;
      if (pestana === "dashboard" || pestana === "gerenciaResumen") this.pdfDashboard();
      else if (pestana === "gerenciaProductos") this.pdfDashboard();
      else if (pestana && pestana.startsWith("gerencia")) this.pdfGerencia(pestana);
      else if (pestana === "ventas") this.pdfVentas();
      else if (pestana === "almacen") this.pdfAlmacen();
      else if (pestana === "distribucion") this.pdfDistribucion();
      else if (pestana === "repartoHoy") this.entregasHoyPdf();
      else if (pestana === "repartoHistorial") this.entregasRealizadasPdf();
      else if (pestana === "cliente") this.pdfCliente();
      else this.pdfGenerico();
    } catch (e) {
      console.error(e);
      Vergara.ui.toast("No se pudo generar el PDF. Revise la consola.");
    }
  },

  pdfDashboard() {
    const ui = Vergara.ui, s = Vergara.state, doc = this._pdfDoc();
    let y = this._pdfCabecera(doc, "Dashboard ejecutivo", "Indicadores, predicción de demanda, segmentación y pedidos atípicos");
    const entregados = s.pedidos.filter(o => o.estado === Vergara.ESTADO.ENTREGADO);
    const ventas = s.pedidos.reduce((a, o) => a + o.total, 0);
    y = this._pdfLineas(doc, [
      "— Indicadores —",
      "Pedidos en sesión: " + s.pedidos.length,
      "Ventas acumuladas: " + ui.moneda(ventas),
      "Entregas completadas: " + (s.pedidos.length ? Math.round(entregados.length / s.pedidos.length * 100) : 0) + " %",
      "Productos bajo reorden: " + Vergara.inventario.productosBajos().length,
      ""
    ], y);
    const filasDem = s.productos.map(p => [
      p.nombre, Vergara.prediccion.demanda30Dias(p), p.stock,
      p.stock >= Vergara.prediccion.demanda30Dias(p) ? "Cubierto" : "Faltante",
      Vergara.prediccion.confianza(p).toFixed(2)
    ]);
    y = this._pdfLineas(doc, ["— Predicción de demanda (próximos 30 días) —"], y);
    y = this._pdfTabla(doc, ["Producto", "Demanda est.", "Stock", "Cobertura", "R²"], filasDem, y);
    const seg = Vergara.analitica.segmentar();
    y = this._pdfLineas(doc, [
      "",
      "— Segmentación de clientes (k=" + seg.k + ", silueta=" + seg.silhouette.toFixed(2) + ") —"
    ], y);
    y = this._pdfTabla(doc, ["Segmento", "Clientes"],
      Vergara.analitica.SEGMENTOS.map(n => [n, seg.distribucion[n]]), y);
    const an = Vergara.analitica.anomalias({ eps: 0.15, minSamples: 3 });
    y = this._pdfLineas(doc, [
      "",
      "— Pedidos atípicos —",
      "Analizados: " + an.total + "  ·  Normales: " + an.normales + "  ·  Atípicos: " + an.anomalos.length
    ], y);
    if (an.anomalos.length) {
      y = this._pdfTabla(doc, ["ID", "Cliente", "Monto", "Ítems"],
        an.anomalos.slice(0, 15).map(p => [p.id, p.cliente, ui.moneda(p.monto), p.numItems]), y);
    }
    this._guardarPdf(doc, this._nombrePdf("dashboard_vergara"));
  },

  pdfGerencia(pestana) {
    const titulos = {
      gerenciaClientes: "Clientes",
      gerenciaOperacion: "Panorama operativo"
    };
    const titulo = titulos[pestana] || "Gerencia";
    if (pestana === "gerenciaClientes") {
      const ui = Vergara.ui, doc = this._pdfDoc();
      let y = this._pdfCabecera(doc, titulo, "K-Means");
      const seg = Vergara.analitica.segmentar();
      y = this._pdfTabla(doc, ["Cliente", "Frecuencia", "Ticket", "Segmento"],
        seg.filas.map(f => [f.nombre, f.frecuencia, ui.moneda(f.ticketPromedio), f.segmento]), y);
      this._guardarPdf(doc, this._nombrePdf("clientes_vergara"));
      return;
    }
    if (pestana === "gerenciaAnomalias") {
      const ui = Vergara.ui, an = Vergara.analitica.anomalias({ eps: 0.15, minSamples: 3 });
      const doc = this._pdfDoc();
      let y = this._pdfCabecera(doc, titulo, "DBSCAN");
      if (an.anomalos.length) {
        this._pdfTabla(doc, ["ID", "Cliente", "Monto", "Ítems"],
          an.anomalos.map(p => [p.id, p.cliente, ui.moneda(p.monto), p.numItems]), y);
      } else this._pdfLineas(doc, ["No se detectaron pedidos atípicos."], y);
      this._guardarPdf(doc, this._nombrePdf("anomalias_vergara"));
      return;
    }
    this.pdfGenerico();
  },

  pdfVentas() {
    const ui = Vergara.ui, s = Vergara.state, doc = this._pdfDoc();
    let y = this._pdfCabecera(doc, "Panel de ventas", "Pedidos, riesgo y totales por cliente");
    const filas = s.pedidos.map(o => {
      if (!o.riesgo) Vergara.pedidos.clasificarRiesgo(o);
      return ["#" + o.id, Vergara.pedidos.cliente(o).nombre, o.riesgo, ui.moneda(o.total), o.estado];
    });
    y = this._pdfTabla(doc, ["Pedido", "Cliente", "Riesgo", "Total", "Estado"], filas, y);
    y = this._pdfLineas(doc, ["", "— Ventas por cliente —"], y);
    const porCliente = Vergara.data.clientes.map((c, i) => {
      const suma = s.pedidos.filter(o => o.clienteIdx === i).reduce((a, o) => a + o.total, 0);
      return [c.nombre, ui.moneda(suma)];
    });
    this._pdfTabla(doc, ["Cliente", "Total acumulado"], porCliente, y);
    this._guardarPdf(doc, this._nombrePdf("ventas_vergara"));
  },

  pdfAlmacen() {
    const ui = Vergara.ui, doc = this._pdfDoc();
    let y = this._pdfCabecera(doc, "Almacén e inventario", "Stock, sugerencias de reposición y últimos movimientos");
    const filas = Vergara.state.productos.map(p => {
      const e = ui.estadoStock(p);
      return [p.codigo, p.nombre, p.stock, p.reorden, Vergara.inventario.eoq(p), e.texto];
    });
    y = this._pdfTabla(doc, ["Código", "Producto", "Stock", "Reorden", "Reponer", "Estado"], filas, y);
    const movs = Vergara.state.movimientos.slice(-20);
    y = this._pdfLineas(doc, ["", "— Últimos " + movs.length + " movimientos —"], y);
    y = this._pdfTabla(doc, ["Fecha", "Producto", "Cant.", "Saldo", "Motivo"],
      movs.map(m => [ui.fecha(m.fecha), m.nombre, m.cantidad, m.saldo, m.motivo]), y);
    this._guardarPdf(doc, this._nombrePdf("almacen_vergara"));
  },

  pdfDistribucion() {
    const R = Vergara.rutas, doc = this._pdfDoc();
    const m = R.metricasActuales();
    const ruta = R.calcular();
    const enRuta = R.enRutaHoy();
    let y = this._pdfCabecera(doc, "Análisis y eficiencia de rutas", "Vergara SAC · planificación del reparto");

    y = this._pdfTabla(doc, ["Indicador", "Valor"], [
      ["Paradas en mapa", enRuta.length + " (máx. " + R.maxParadasRuta + ")"],
      ["Distancia optimizada", enRuta.length ? m.distancia.toFixed(2) + " km" : "—"],
      ["Método tradicional", enRuta.length ? m.tradicional.toFixed(2) + " km" : "—"],
      ["Tiempo estimado", enRuta.length ? Math.round(m.tiempoMin) + " min" : "—"],
      ["Ahorro vs tradicional", enRuta.length ? m.ahorroPct.toFixed(1) + " %" : "—"],
      ["Algoritmo / modo", R.algoritmoActivo]
    ], y);

    if (enRuta.length) {
      y = this._pdfLineas(doc, ["", "— Paradas en el mapa —"], y);
      const orden = {};
      ruta.forEach((p, i) => { orden[p.id] = i + 1; });
      y = this._pdfTabla(doc, ["#", "Cliente", "Prioridad", "Ruta", "Pedido"],
        enRuta.slice().sort((a, b) => (orden[a.id] || 99) - (orden[b.id] || 99)).map((o, i) => [
          i + 1,
          Vergara.pedidos.cliente(o).nombre,
          o.prioridad || "normal",
          orden[o.id] != null ? String(orden[o.id]) : "—",
          String(o.id)
        ]), y);
    }
    if (ruta.length) {
      y = this._pdfLineas(doc, ["", "— Orden de visita (km) —"], y);
      y = this._pdfTabla(doc, ["Visita", "Cliente", "Tramo km", "Acum. km"],
        ruta.map((o, i) => [
          i + 1, Vergara.pedidos.cliente(o).nombre,
          (o.kmTramo || 0).toFixed(2), (o.km || 0).toFixed(2)
        ]), y);
    }
    this._guardarPdf(doc, this._nombrePdf("analisis_rutas_vergara"));
  },

  pdfCliente() {
    const ui = Vergara.ui, s = Vergara.state, doc = this._pdfDoc();
    let y = this._pdfCabecera(doc, "Portal de cliente", "Pedidos y notificaciones de la sesión");
    const mis = s.pedidos.filter(p => p.clienteIdx === s.clienteSeleccionado);
    y = this._pdfTabla(doc, ["ID", "Total", "Estado", "Fecha"],
      mis.map(o => ["#" + o.id, ui.moneda(o.total), o.estado, ui.fecha(o.creado)]), y);
    this._guardarPdf(doc, this._nombrePdf("cliente_vergara"));
  },

  pdfGenerico() {
    const doc = this._pdfDoc();
    const titulo = Vergara.data.pestanas[Vergara.state.pestana] || "Reporte";
    let y = this._pdfCabecera(doc, titulo, "");
    const texto = (document.getElementById("contenido") || {}).innerText || "";
    const lineas = texto.split("\n").map(l => l.trim()).filter(Boolean);
    this._pdfLineas(doc, lineas, y);
    this._guardarPdf(doc, this._nombrePdf("reporte_vergara"));
  },

  _filasEntregasHoy() {
    const ui = Vergara.ui, R = Vergara.rutas;
    const lista = R.entregasDelDia();
    const ruta = R.calcular();
    const orden = {};
    ruta.forEach((p, i) => { orden[p.id] = i + 1; });
    return lista.map((o, i) => {
      const c = Vergara.pedidos.cliente(o);
      return [
        i + 1, c.nombre, c.distrito, o.items.map(it => it.cantidad + "× " + it.nombre).join(", "),
        o.prioridad || "normal", orden[o.id] != null ? orden[o.id] : "—",
        o.enRuta ? "En ruta optimizada" : "Lista del día", o.id
      ];
    });
  },

  entregasHoyCsv() {
    this.descargar("entregas_hoy_vergara.csv", [
      ["#", "Cliente", "Distrito", "Detalle", "Prioridad", "Ruta", "Selección", "Id pedido"],
      ...this._filasEntregasHoy()
    ]);
  },

  entregasHoyPdf() {
    const doc = this._pdfDoc();
    let y = this._pdfCabecera(doc, "Entregas de hoy", "");
    this._pdfTabla(doc, ["#", "Cliente", "Distrito", "Detalle", "Prioridad", "Ruta", "Selección", "Pedido"],
      this._filasEntregasHoy(), y);
    this._guardarPdf(doc, this._nombrePdf("entregas_hoy_vergara"));
  },

  entregasRealizadasCsv() {
    const ui = Vergara.ui;
    const entregados = Vergara.state.pedidos.filter(o => o.estado === Vergara.ESTADO.ENTREGADO)
      .sort((a, b) => (b.entregado || 0) - (a.entregado || 0));
    const filas = entregados.map((o, i) => {
      const c = Vergara.pedidos.cliente(o);
      return [
        i + 1, o.id, c.nombre, c.distrito,
        o.items.map(it => it.cantidad + "× " + it.nombre).join(", "),
        ui.moneda(o.total), o.firmadoPor || "", o.entregado ? ui.fecha(o.entregado) : ""
      ];
    });
    this.descargar("entregas_realizadas_vergara.csv", [
      ["#", "Pedido", "Cliente", "Distrito", "Detalle", "Total", "Recibió", "Fecha entrega"],
      ...filas
    ]);
  },

  entregasRealizadasPdf() {
    const ui = Vergara.ui;
    const entregados = Vergara.state.pedidos.filter(o => o.estado === Vergara.ESTADO.ENTREGADO)
      .sort((a, b) => (b.entregado || 0) - (a.entregado || 0));
    const doc = this._pdfDoc();
    let y = this._pdfCabecera(doc, "Entregas realizadas", "");
    const filas = entregados.map((o, i) => {
      const c = Vergara.pedidos.cliente(o);
      return [
        i + 1, String(o.id), c.nombre, c.distrito,
        o.items.map(it => it.cantidad + "× " + it.nombre).join(", "),
        ui.moneda(o.total), o.firmadoPor || "", o.entregado ? ui.fecha(o.entregado) : "—"
      ];
    });
    this._pdfTabla(doc, ["#", "Pedido", "Cliente", "Distrito", "Detalle", "Total", "Recibió", "Fecha"],
      filas, y);
    this._guardarPdf(doc, this._nombrePdf("entregas_realizadas_vergara"));
  },

  // PDF dedicado del historial (misma acción desde Almacén si se prefiere botón aparte)
  movimientosPdf() {
    const ui = Vergara.ui, doc = this._pdfDoc();
    let y = this._pdfCabecera(doc, "Historial de movimientos de inventario", "Kardex completo de la sesión");
    y = this._pdfTabla(doc, ["Fecha", "Código", "Producto", "Tipo", "Cant.", "Saldo", "Motivo"],
      Vergara.state.movimientos.map(m => [
        ui.fecha(m.fecha), m.codigo, m.nombre, m.cantidad > 0 ? "Entrada" : "Salida",
        m.cantidad, m.saldo, m.motivo
      ]), y);
    this._guardarPdf(doc, this._nombrePdf("movimientos_vergara"));
  },

  _gerenciaTablaExport(bloqueId) {
    const pack = Vergara.gerencia.filasOrdenadas(bloqueId);
    if (!pack) return null;
    const enc = pack.cols.map(c => c.label);
    const filas = pack.filas.map(f => pack.cols.map(c => {
      if (f._export && f._export[c.key] != null) return f._export[c.key];
      const v = f[c.key];
      if (c.type === "num" && typeof v === "number") return v;
      return v == null ? "" : v;
    }));
    return { pack, enc, filas, meta: Vergara.gerenciaDatos.BLOQUES[bloqueId] };
  },

  gerenciaBloqueCsv(bloqueId) {
    const t = this._gerenciaTablaExport(bloqueId);
    if (!t) return Vergara.ui.toast("Bloque no encontrado");
    const nombre = (t.meta && t.meta.archivo ? t.meta.archivo : bloqueId) + "_vergara.csv";
    this.descargar(nombre, [t.enc, ...t.filas]);
  },

  gerenciaBloquePdf(bloqueId) {
    const t = this._gerenciaTablaExport(bloqueId);
    if (!t) return Vergara.ui.toast("Bloque no encontrado");
    const titulo = (t.meta && t.meta.titulo) || "Reporte Gerencia";
    const doc = this._pdfDoc();
    let y = this._pdfCabecera(doc, titulo, "Vergara Intelligent Logistics · Gerencia");
    y = this._pdfTabla(doc, t.enc, t.filas, y);
    const archivo = (t.meta && t.meta.archivo ? t.meta.archivo : bloqueId) + "_vergara";
    this._guardarPdf(doc, this._nombrePdf(archivo));
  }
};