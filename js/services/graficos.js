/* Gráficos SVG ligeros (sin librerías externas) para el rol Gerencia. */
Vergara.graficos = {
  max(vals) { return Math.max(...vals, 0) || 1; },

  cortar(texto, n) {
    const t = String(texto);
    return t.length <= n ? t : t.slice(0, n - 1) + "…";
  },

  barrasVerticales(items, opts) {
    opts = opts || {};
    const h = opts.altura || 220;
    const w = opts.ancho || 560;
    const pad = { t: 14, r: 12, b: 40, l: 12 };
    const innerW = w - pad.l - pad.r;
    const innerH = h - pad.t - pad.b;
    const n = Math.max(items.length, 1);
    const gap = n > 8 ? 3 : 6;
    const barW = (innerW - gap * (n - 1)) / n;
    const vmax = this.max(items.map(i => i.valor));
    let rects = "";
    items.forEach((item, i) => {
      const bh = (item.valor / vmax) * innerH;
      const x = pad.l + i * (barW + gap);
      const y = pad.t + innerH - bh;
      const cls = item.clase ? ` ${item.clase}` : "";
      rects += `<rect class="grafico-barra${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(bh, 1).toFixed(1)}" rx="3"/>`;
      rects += `<text class="grafico-etiq" x="${(x + barW / 2).toFixed(1)}" y="${h - 10}" text-anchor="middle">${this.cortar(item.etiqueta, 10)}</text>`;
      if (opts.mostrarValor !== false) {
        rects += `<text class="grafico-valor" x="${(x + barW / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle">${item.valor}</text>`;
      }
    });
    const titulo = opts.titulo ? `<motionDiv class="grafico-titulo">${opts.titulo}</motionDiv>` : "";
    return `<motionDiv class="grafico-wrap">${titulo}<svg class="grafico-svg" viewBox="0 0 ${w} ${h}" role="img" aria-hidden="true">${rects}</svg></motionDiv>`
      .replace(/motionDiv/g, "div");
  },

  barrasHorizontales(items, opts) {
    opts = opts || {};
    const rowH = opts.filaAlto || 28;
    const h = Math.max(220, items.length * rowH + 40);
    const w = opts.ancho || 560;
    const pad = { t: 12, r: 12, b: 12, l: 140 };
    const innerW = w - pad.l - pad.r;
    const vmax = this.max(items.map(i => i.valor));
    let svg = "";
    items.forEach((item, i) => {
      const y = pad.t + i * rowH + 6;
      const bw = (item.valor / vmax) * innerW;
      const cls = item.clase ? ` ${item.clase}` : "";
      svg += `<text class="grafico-etiq grafico-etiq-h" x="${pad.l - 6}" y="${y + 12}" text-anchor="end">${this.cortar(item.etiqueta, 22)}</text>`;
      svg += `<rect class="grafico-barra grafico-barra-h${cls}" x="${pad.l}" y="${y}" width="${Math.max(bw, 2).toFixed(1)}" height="${rowH - 10}" rx="3"/>`;
      svg += `<text class="grafico-valor" x="${(pad.l + bw + 6).toFixed(1)}" y="${y + 12}">${item.valor}</text>`;
    });
    return `<div class="grafico-wrap">${opts.titulo ? `<div class="grafico-titulo">${opts.titulo}</div>` : ""}
      <svg class="grafico-svg" viewBox="0 0 ${w} ${h}">${svg}</svg></div>`;
  },

  barrasStockDemanda(items, opts) {
    opts = opts || {};
    const rowH = 34;
    const labelW = 148;
    const h = Math.max(200, items.length * rowH + 48);
    const w = opts.ancho || 580;
    const barX = labelW + 8;
    const barMaxW = w - barX - 52;
    const vmax = this.max(items.flatMap(i => [i.stock, i.demanda]));
    const leyenda = `<div class="grafico-leyenda-inline"><span><i class="leyenda-a"></i>Stock</span><span><i class="leyenda-b"></i>Demanda 30d</span></div>`;
    let svg = "";
    items.forEach((item, i) => {
      const y0 = 28 + i * rowH;
      const ws = (item.stock / vmax) * barMaxW;
      const wd = (item.demanda / vmax) * barMaxW;
      svg += `<text class="grafico-etiq grafico-etiq-h" x="${labelW}" y="${y0 + 11}" text-anchor="end">${this.cortar(item.etiqueta, 22)}</text>`;
      svg += `<rect class="grafico-barra bar-a" x="${barX}" y="${y0}" width="${Math.max(ws, 1).toFixed(1)}" height="12" rx="2"/>`;
      svg += `<rect class="grafico-barra bar-b" x="${barX}" y="${y0 + 16}" width="${Math.max(wd, 1).toFixed(1)}" height="12" rx="2"/>`;
      svg += `<text class="grafico-valor" x="${(barX + Math.max(ws, wd) + 6).toFixed(1)}" y="${y0 + 18}">${item.stock}/${item.demanda}</text>`;
    });
    return `<div class="grafico-wrap">${opts.titulo ? `<div class="grafico-titulo">${opts.titulo}</div>` : ""}${leyenda}
      <svg class="grafico-svg" viewBox="0 0 ${w} ${h}">${svg}</svg></div>`;
  },

  barrasAgrupadas(items, opts) {
    opts = opts || {};
    const h = opts.altura || Math.max(260, 80 + items.length * 18);
    const w = opts.ancho || Math.max(560, 420);
    const pad = { t: 14, r: 12, b: 56, l: 12 };
    const innerW = w - pad.l - pad.r;
    const innerH = h - pad.t - pad.b;
    const n = Math.max(items.length, 1);
    const grupoW = innerW / n;
    const barW = grupoW * 0.36;
    const vmax = this.max(items.flatMap(i => [i.a, i.b]));
    let svg = "";
    items.forEach((item, i) => {
      const gx = pad.l + i * grupoW + grupoW * 0.12;
      const ha = (item.a / vmax) * innerH;
      const hb = (item.b / vmax) * innerH;
      const ya = pad.t + innerH - ha;
      const yb = pad.t + innerH - hb;
      svg += `<rect class="grafico-barra bar-a" x="${gx.toFixed(1)}" y="${ya.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(ha, 1).toFixed(1)}" rx="2"/>`;
      svg += `<rect class="grafico-barra bar-b" x="${(gx + barW + 4).toFixed(1)}" y="${yb.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(hb, 1).toFixed(1)}" rx="2"/>`;
      const lx = pad.l + i * grupoW + grupoW / 2;
      svg += `<text class="grafico-etiq" x="${lx.toFixed(1)}" y="${h - 22}" text-anchor="end" transform="rotate(-32 ${lx.toFixed(1)} ${h - 22})">${this.cortar(item.etiqueta, 14)}</text>`;
    });
    const leyenda = `<motionDiv class="grafico-leyenda-inline"><span><i class="leyenda-a"></i>${opts.etiqA || "A"}</span><span><i class="leyenda-b"></i>${opts.etiqB || "B"}</span></motionDiv>`
      .replace(/motionDiv/g, "div");
    return `<div class="grafico-wrap">${opts.titulo ? `<div class="grafico-titulo">${opts.titulo}</div>` : ""}${leyenda}
      <svg class="grafico-svg" viewBox="0 0 ${w} ${h}">${svg}</svg></div>`;
  },

  dona(partes, opts) {
    opts = opts || {};
    const total = partes.reduce((a, p) => a + p.valor, 0) || 1;
  const stops = [];
    let ac = 0;
    partes.forEach(p => {
      const pct = (p.valor / total) * 100;
      const fin = ac + pct;
      stops.push(`${p.color || "var(--accent)"} ${ac.toFixed(2)}% ${fin.toFixed(2)}%`);
      ac = fin;
    });
    const lista = partes.map(p => `<div class="grafico-leyenda-item"><i style="background:${p.color}"></i><span>${p.etiqueta}</span><b>${p.valor}</b></div>`).join("");
    return `<motionDiv class="grafico-dona-layout">
      <motionDiv class="grafico-dona" style="background:conic-gradient(${stops.join(", ")})" role="img" aria-label="${opts.titulo || "Distribución"}"></motionDiv>
      <motionDiv class="grafico-leyenda">${lista}</motionDiv>
    </motionDiv>`.replace(/motionDiv/g, "div");
  },

  lineas(etiquetasX, valores, opts) {
    opts = opts || {};
    const w = opts.ancho || 560;
    const h = opts.altura || 220;
    const pad = { t: 16, r: 16, b: 36, l: 40 };
    const innerW = w - pad.l - pad.r;
    const innerH = h - pad.t - pad.b;
    const vmax = this.max(valores.concat(opts.bandaSuperior || []).concat(opts.bandaInferior || []));
    const vmin = Math.min(...(opts.bandaInferior || valores), 0);
    const rango = vmax - vmin || 1;
    const escala = v => pad.t + innerH - ((v - vmin) / rango) * innerH;
    const escalaX = i => pad.l + (i / Math.max(etiquetasX.length - 1, 1)) * innerW;
    let paths = "";
    if (opts.bandaSuperior && opts.bandaInferior) {
      let d = "";
      etiquetasX.forEach((_, i) => {
        d += (i ? " L" : "M") + escalaX(i).toFixed(1) + " " + escala(opts.bandaSuperior[i]).toFixed(1);
      });
      for (let i = etiquetasX.length - 1; i >= 0; i--) {
        d += " L" + escalaX(i).toFixed(1) + " " + escala(opts.bandaInferior[i]).toFixed(1);
      }
      paths += `<path class="grafico-banda" d="${d} Z"/>`;
    }
    let pts = valores.map((v, i) => `${escalaX(i).toFixed(1)},${escala(v).toFixed(1)}`).join(" ");
    paths += `<polyline class="grafico-linea" points="${pts}" fill="none"/>`;
    valores.forEach((v, i) => {
      paths += `<circle class="grafico-punto" cx="${escalaX(i).toFixed(1)}" cy="${escala(v).toFixed(1)}" r="4"/>`;
      paths += `<text class="grafico-etiq" x="${escalaX(i).toFixed(1)}" y="${h - 8}" text-anchor="middle">${etiquetasX[i]}</text>`;
    });
    paths += `<text class="grafico-eje-y" x="8" y="${pad.t + 6}">${Math.round(vmax)}</text>`;
    return `<div class="grafico-wrap">${opts.titulo ? `<div class="grafico-titulo">${opts.titulo}</div>` : ""}
      <svg class="grafico-svg" viewBox="0 0 ${w} ${h}">${paths}</svg></div>`;
  },

  hashJitter(s) {
    let h = 0;
    const t = String(s);
    for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
    return ((h % 1000) / 1000 - 0.5) * 2;
  },

  dispersión(puntos, opts) {
    opts = opts || {};
    const w = opts.ancho || 560;
    const h = opts.altura || 300;
    const pad = { t: 20, r: 20, b: 48, l: 52 };
    const innerW = w - pad.l - pad.r;
    const innerH = h - pad.t - pad.b;
    const jitter = opts.jitter !== false;
    const xs = pontos => pontos.map(p => p.x);
    const ys = pontos => pontos.map(p => p.y);
    const minX = Math.min(...xs(puntos), 0);
    const maxX = this.max(xs(puntos));
    const minY = Math.min(...ys(puntos), 0);
    const maxY = this.max(ys(puntos));
    const rangoX = maxX - minX || 1;
    const rangoY = maxY - minY || 1;
    const ex = v => pad.l + ((v - minX) / rangoX) * innerW;
    const ey = v => pad.t + innerH - ((v - minY) / rangoY) * innerH;
    const jx = 8, jy = 8;
    let grid = "";
    for (let i = 1; i <= 4; i++) {
      const gy = pad.t + (innerH * i) / 5;
      const gx = pad.l + (innerW * i) / 5;
      grid += `<line class="grafico-rejilla" x1="${pad.l}" y1="${gy}" x2="${pad.l + innerW}" y2="${gy}"/>`;
      grid += `<line class="grafico-rejilla" x1="${gx}" y1="${pad.t}" x2="${gx}" y2="${pad.t + innerH}"/>`;
    }
    let dots = "";
    puntos.forEach(p => {
      const cls = p.clase || (p.anomalo ? "punto-anomalo" : "punto-normal");
      let cx = ex(p.x);
      let cy = ey(p.y);
      if (jitter) {
        const seed = p.jitterKey != null ? p.jitterKey : p.id || p.x + "-" + p.y;
        cx += this.hashJitter(seed) * jx;
        cy += this.hashJitter(seed + "y") * jy;
      }
      dots += `<circle class="grafico-punto-disp ${cls}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${p.r || 5}"/>`;
    });
    const leyenda = opts.leyenda ? `<div class="grafico-leyenda-inline"><span><i class="punto-leyenda-normal"></i> Normal</span><span><i class="punto-leyenda-anomalo"></i> Atípico</span></div>` : "";
    const ejes = `<line class="grafico-eje" x1="${pad.l}" y1="${pad.t + innerH}" x2="${pad.l + innerW}" y2="${pad.t + innerH}"/>
      <line class="grafico-eje" x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${pad.t + innerH}"/>
      <text class="grafico-etiq" x="${(pad.l + innerW / 2).toFixed(0)}" y="${h - 8}" text-anchor="middle">${opts.etiqX || "X"}</text>
      <text class="grafico-etiq" x="14" y="${(pad.t + innerH / 2).toFixed(0)}" transform="rotate(-90 14 ${(pad.t + innerH / 2).toFixed(0)})" text-anchor="middle">${opts.etiqY || "Y"}</text>`;
    return `<div class="grafico-wrap">${opts.titulo ? `<div class="grafico-titulo">${opts.titulo}</div>` : ""}${leyenda}
      <svg class="grafico-svg" viewBox="0 0 ${w} ${h}">${grid}${ejes}${dots}</svg></div>`;
  }
};