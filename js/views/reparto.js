/* Bloques de UI de reparto (compartidos entre pestañas del rol Repartidor). */
Vergara.reparto = {
  contexto() {
    const s = Vergara.state, R = Vergara.rutas;
    const listaCompleta = R.entregasDelDia();
    const enRuta = listaCompleta.filter(p => p.enRuta);
    const ruta = R.calcular();
    const ordenRuta = {};
    ruta.forEach((p, i) => { ordenRuta[p.id] = i + 1; });
    const metricas = R.metricasActuales();
    return { ui: Vergara.ui, s, R, listaCompleta, enRuta, ruta, ordenRuta, metricas, entregados: s.pedidos.filter(o => o.estado === Vergara.ESTADO.ENTREGADO) };
  },

  htmlRutaYMapa() {
    const { R, listaCompleta, ruta } = this.contexto();
    const kmTotal = ruta.reduce((a, o) => a + (o.kmTramo || 0), 0);
    return `<section class="card bloque-analitico">${Vergara.mlInfo.cabecera("Ruta optimizada del día", "reparto-mapa", "h2")}
      <p class="muted">${ruta.length
        ? "<b>" + ruta.length + "</b> paradas · <b>" + kmTotal.toFixed(1) + " km</b> · " + R.algoritmoActivo
        : "Pulse <em>Ruta por prioridad</em> en el análisis de abajo."}
        Entregas listas: <b>${listaCompleta.length}</b>.</p>
      <p id="mapa-repartidor-leyenda" class="muted" style="margin:0 0 8px"></p>
      <div id="mapa-repartidor" class="mapa-ruta" role="application" aria-label="Mapa de reparto en Lima"></div></section>`;
  },

  htmlListaHoy() {
    const { listaCompleta, R, ordenRuta } = this.contexto();
    const idEnLista = {};
    listaCompleta.forEach((o, i) => { idEnLista[o.id] = i + 1; });
    const filas = listaCompleta.map(o => {
      const cliente = Vergara.pedidos.cliente(o);
      const items = o.items.map(i => i.cantidad + "× " + i.nombre).join(", ");
      const prioridad = o.prioridad || "normal";
      const nRuta = ordenRuta[o.id];
      const celdaRuta = nRuta ? `<span class="ok">${nRuta}</span>` : '<span class="muted">—</span>';
      const seleccion = o.enRuta ? '<span class="ok">En ruta optimizada</span>' : '<span class="muted">Lista del día</span>';
      return `<tr>
        <td class="tabla-num">${idEnLista[o.id]}</td>
        <td>${cliente.nombre}<br><span class="muted">${cliente.distrito}</span></td>
        <td>${items}</td>
        <td><span class="badge ${o.riesgo}">${prioridad}</span></td>
        <td class="tabla-num">${celdaRuta}</td>
        <td>${seleccion}</td>
      </tr>`;
    }).join("");
    const cuerpo = filas || '<tr><td colspan="6" class="muted">No hay entregas listas para hoy.</td></tr>';
    return `<section class="card"><h2>Entregas de hoy</h2>
      <div class="acciones no-imprimir" style="margin-bottom:10px">
        <button class="btn secundario" data-action="exportar-entregas-hoy">Exportar CSV</button>
        <button class="btn secundario" data-action="exportar-entregas-hoy-pdf">Exportar PDF</button></div>
      <div class="tabla-scroll"><table class="tabla">
        <thead><tr>
          <th>#</th><th>Cliente / lugar</th><th>Detalle</th>
          <th>Prioridad</th><th title="Orden de visita">Ruta</th><th>Selección</th>
        </tr></thead>
        <tbody>${cuerpo}</tbody>
      </table></div></section>`;
  },

  htmlTablaParadasSeleccionadas() {
    const { enRuta, ordenRuta, R, s, ui } = this.contexto();
    const movil = ui.esMovil();
    if (!enRuta.length) {
      return `<h3 style="margin:16px 0 8px;font-size:1rem">Paradas en el mapa</h3>
        <p class="muted">Use <b>Ruta por prioridad</b> u <b>Otra ruta aleatoria</b>.</p>`;
    }
    const ordenadas = enRuta.slice().sort((a, b) => {
      const d = R.prioridadValor(b) - R.prioridadValor(a);
      if (d) return d;
      return (ordenRuta[a.id] || 99) - (ordenRuta[b.id] || 99);
    });
    const filas = ordenadas.map((o, i) => {
      const cliente = Vergara.pedidos.cliente(o);
      const nRuta = ordenRuta[o.id];
      const firmaVal = ui.escapar(s.firmasEntrega[o.id] || "");
      const fotoChecked = s.fotosEntrega[o.id] ? " checked" : "";
      const celdaFoto = movil
        ? `<td class="tabla-num"><label class="muted"><input type="checkbox" id="foto-${o.id}"${fotoChecked}> Foto</label></td>`
        : "";
      return `<tr class="fila-entrega">
        <td class="tabla-num">${i + 1}</td>
        <td>${cliente.nombre}<br><span class="muted">pedido ${o.id}</span></td>
        <td><span class="badge ${o.riesgo}">${o.prioridad || "normal"}</span></td>
        <td class="tabla-num">${nRuta != null ? nRuta : "—"}</td>
        <td><input id="firma-${o.id}" class="input-tabla" placeholder="Quién recibe" size="14" value="${firmaVal}" data-borrador="firma" data-pedido="${o.id}"></td>
        ${celdaFoto}
        <td><button class="btn pequeno" type="button" data-action="entregar" data-id="${o.id}">Confirmar</button></td>
      </tr>`;
    }).join("");
    const headFoto = movil ? "<th>Foto</th>" : "";
    return `<h3 style="margin:16px 0 8px;font-size:1rem">Paradas en el mapa (${enRuta.length})</h3>
      <div class="tabla-scroll"><table class="tabla tabla-compacta tabla-entregas">
        <thead><tr>
          <th>#</th><th>Cliente</th><th>Prioridad</th><th title="Visita">Ruta</th>
          <th>Quién recibe</th>${headFoto}<th></th>
        </tr></thead>
        <tbody>${filas}</tbody>
      </table></div>`;
  },

  htmlAnalisis() {
    const { R, listaCompleta, enRuta, metricas, s } = this.contexto();
    const tipo = s.tipoPlanificacion === "aleatoria" ? "aleatoria" : s.tipoPlanificacion === "prioridad" ? "prioridad" : "—";
    const textoAnalisis = `<b>${listaCompleta.length}</b> entregas listas · <b>${enRuta.length}</b> en mapa · modo: <b>${tipo}</b>.`;
    const ahorroTxt = enRuta.length
      ? metricas.ahorroPct.toFixed(1) + '% <span class="muted">(opt. ' + metricas.distancia.toFixed(2)
        + " km vs trad. " + metricas.tradicional.toFixed(2) + " km)</span>"
      : "—";

    return `<section class="card bloque-analitico">${Vergara.mlInfo.cabecera("Análisis y eficiencia de rutas", "reparto-analisis", "h2")}
      <p class="muted">${textoAnalisis}
        Tiempo estimado a ${Vergara.data.config.velocidadKmH} km/h más ${Vergara.data.config.minutosPorParada} min por parada.</p>
      <div class="acciones no-imprimir" style="margin-bottom:10px">
        <button class="btn" data-action="planificar-rutas">Ruta por prioridad (urgentes y altas)</button>
        <button class="btn secundario" data-action="rutas-alternativa">Otra ruta aleatoria</button>
        <button class="btn secundario" data-action="imprimir">Exportar análisis (PDF)</button></div>
      <div class="tabla-scroll"><table class="tabla">
        <thead><tr><th></th><th>Valor</th></tr></thead>
        <tbody>
          <tr><td>Paradas en mapa</td><td>${enRuta.length} de ${listaCompleta.length || "—"} (máx. ${R.maxParadasRuta})</td></tr>
          <tr><td>Distancia total (optimizada)</td><td>${enRuta.length ? metricas.distancia.toFixed(2) + " km" : "—"}</td></tr>
          <tr><td>Tiempo estimado</td><td>${enRuta.length ? Math.round(metricas.tiempoMin) + " min" : "—"}</td></tr>
          <tr><td>Ahorro vs método tradicional</td><td class="${metricas.ahorroPct > 0.05 ? "ok" : ""}">${ahorroTxt}</td></tr>
        </tbody></table></div>
      ${this.htmlTablaParadasSeleccionadas()}</section>`;
  },

  htmlHistorial() {
    const { entregados, ui } = this.contexto();
    const filas = entregados.slice().sort((a, b) => (b.entregado || 0) - (a.entregado || 0)).map((o, i) => {
      const c = Vergara.pedidos.cliente(o);
      const items = o.items.map(it => it.cantidad + "× " + it.nombre).join(", ");
      return `<tr>
        <td class="tabla-num">${i + 1}</td>
        <td>${o.id}</td>
        <td>${c.nombre}<br><span class="muted">${c.distrito}</span></td>
        <td>${items}</td>
        <td>${ui.moneda(o.total)}</td>
        <td>${ui.escapar(o.firmadoPor || "")}</td>
        <td>${o.entregado ? ui.fecha(o.entregado) : "—"}</td>
      </tr>`;
    }).join("");
    const cuerpo = filas || '<tr><td colspan="7" class="muted">Sin entregas registradas.</td></tr>';
    return `<section class="card"><h2>Entregas realizadas</h2>
      <div class="acciones no-imprimir" style="margin-bottom:10px">
        <button class="btn secundario" data-action="exportar-historial-reparto">Exportar CSV</button>
        <button class="btn secundario" data-action="exportar-historial-reparto-pdf">Exportar PDF</button></div>
      <div class="tabla-scroll"><table class="tabla">
        <thead><tr>
          <th>#</th><th>Pedido</th><th>Cliente</th><th>Detalle</th><th>Total</th><th>Recibió</th><th>Fecha entrega</th>
        </tr></thead>
        <tbody>${cuerpo}</tbody>
      </table></div></section>`;
  },

  vistaCompleta() {
    return this.htmlRutaYMapa() + this.htmlAnalisis() + this.htmlListaHoy() + this.htmlHistorial();
  }
};

Vergara.views.repartoHoy = function () { return Vergara.reparto.htmlListaHoy(); };
Vergara.views.repartoHistorial = function () { return Vergara.reparto.htmlHistorial(); };