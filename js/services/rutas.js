/* Rutas del día: lista completa de entregas Listo; A* elige el mejor subconjunto (hasta 8) y el orden. */
Vergara.rutas = {
  ALMACEN: { x: 0, y: 0 },
  algoritmoActivo: "A*",
  maxParadasRuta: 8,

  listos() {
    return Vergara.state.pedidos.filter(p => p.estado === Vergara.ESTADO.LISTO);
  },

  entregasDelDia() {
    return this.listos().slice().sort((a, b) => a.id - b.id);
  },

  prioridadValor(p) {
    return { urgente: 3, alta: 2, normal: 1 }[p.prioridad] || 1;
  },

  ordenarPorNegocio(pool) {
    return pool.slice().sort((a, b) => this.prioridadValor(b) - this.prioridadValor(a) || a.creado - b.creado);
  },

  distanciaSubconjunto(candidatos) {
    const paradas = candidatos.map(p => Vergara.pedidos.cliente(p));
    try {
      return Vergara.ml.aStar.optimizar(this.ALMACEN, paradas).distanciaTotal;
    } catch (e) {
      return this.vecinoMasCercano(this.ALMACEN, paradas).distanciaTotal;
    }
  },

  // Hasta max paradas: todas las urgentes, luego altas, luego normales (por antigüedad dentro de cada grupo).
  elegirMejorSubconjunto(pool, max, offsetVentana) {
    max = max || this.maxParadasRuta;
    if (pool.length <= max) return pool.slice();
    const urgentes = [], altas = [], normales = [];
    pool.forEach(p => {
      const v = this.prioridadValor(p);
      if (v >= 3) urgentes.push(p);
      else if (v >= 2) altas.push(p);
      else normales.push(p);
    });
    const porFecha = (a, b) => a.creado - b.creado;
    urgentes.sort(porFecha);
    altas.sort(porFecha);
    normales.sort(porFecha);
    const encola = urgentes.concat(altas, normales);
    if (offsetVentana != null) {
      const ventanas = Math.max(1, encola.length - max + 1);
      const o = offsetVentana % ventanas;
      return encola.slice(o, o + max);
    }
    return encola.slice(0, max);
  },

  marcarEnRuta(elegidos) {
    const ids = new Set(elegidos.map(p => p.id));
    this.listos().forEach(p => { p.enRuta = ids.has(p.id); });
    return elegidos;
  },

  // Lista completa → mejor combinación de paradas + orden A* en mapa
  planificarRutas() {
    const pool = this.listos();
    if (!pool.length) return [];
    Vergara.state.desfaseRuta = 0;
    Vergara.state.modoRutaOrden = "optima";
    Vergara.state.tipoPlanificacion = "prioridad";
    return this.marcarEnRuta(this.elegirMejorSubconjunto(pool, this.maxParadasRuta, null));
  },

  // Paradas al azar (sin criterio urgente/alta/normal); orden tradicional = vecino más cercano
  planificarRutasAleatoria() {
    const pool = this.listos();
    const max = this.maxParadasRuta;
    if (!pool.length) return [];
    const copia = pool.slice();
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    Vergara.state.modoRutaOrden = "vecino";
    Vergara.state.tipoPlanificacion = "aleatoria";
    return this.marcarEnRuta(copia.slice(0, max));
  },

  enRutaHoy() {
    return this.listos().filter(p => p.enRuta);
  },

  // Métricas de la selección actual: A* (optimizada) vs vecino más cercano (método tradicional)
  metricasActuales() {
    const pedidos = this.enRutaHoy();
    const cfg = Vergara.data.config;
    if (pedidos.length < 1) {
      return { paradas: 0, distancia: 0, tradicional: 0, ahorroPct: 0, tiempoMin: 0, algoritmo: this.algoritmoActivo };
    }
    const paradas = pedidos.map(p => Vergara.pedidos.cliente(p));
    const tradicional = this.vecinoMasCercano(this.ALMACEN, paradas).distanciaTotal;
    let distancia;
    try {
      distancia = Vergara.ml.aStar.optimizar(this.ALMACEN, paradas).distanciaTotal;
    } catch (e) {
      distancia = tradicional;
    }
    const ahorroPct = tradicional > 0 ? Math.max(0, (tradicional - distancia) / tradicional * 100) : 0;
    return {
      paradas: pedidos.length,
      distancia,
      tradicional,
      ahorroPct,
      tiempoMin: distancia / cfg.velocidadKmH * 60 + pedidos.length * cfg.minutosPorParada,
      algoritmo: this.algoritmoActivo
    };
  },

  vecinoMasCercano(origen, paradas) {
    const dist = Vergara.ml.aStar.distancia;
    const pendientes = paradas.map((_, i) => i);
    const orden = [];
    let actual = origen, total = 0, iteraciones = 0;
    while (pendientes.length) {
      iteraciones++;
      let mejor = 0;
      pendientes.forEach((idx, k) => { if (dist(paradas[idx], actual) < dist(paradas[pendientes[mejor]], actual)) mejor = k; });
      const idx = pendientes.splice(mejor, 1)[0];
      total += dist(paradas[idx], actual);
      orden.push(idx);
      actual = paradas[idx];
    }
    return { orden: Vergara.ml.aStar.representarOrden(paradas, orden), indices: orden, distanciaTotal: total, iteraciones };
  },

  calcular() {
    const pendientes = this.enRutaHoy();
    if (!pendientes.length) return [];
    const paradas = pendientes.map(p => Vergara.pedidos.cliente(p));
    const modo = Vergara.state.modoRutaOrden || "optima";
    let resultado;
    try {
      if (modo === "vecino") {
        resultado = this.vecinoMasCercano(this.ALMACEN, paradas);
        this.algoritmoActivo = "Vecino más cercano";
      } else if (modo === "hill") {
        resultado = Vergara.ml.hillClimbing.optimizar(this.ALMACEN, paradas, { semilla: (Vergara.state.desfaseRuta || 0) + 1 });
        this.algoritmoActivo = "Hill Climbing";
      } else {
        resultado = Vergara.ml.aStar.optimizar(this.ALMACEN, paradas);
        this.algoritmoActivo = "A*";
      }
    } catch (e) {
      resultado = this.vecinoMasCercano(this.ALMACEN, paradas);
      this.algoritmoActivo = "Vecino más cercano (respaldo)";
    }

    const dist = Vergara.ml.aStar.distancia;
    const ruta = [];
    let actual = this.ALMACEN, acumulado = 0;
    resultado.indices.forEach(i => {
      const pedido = pendientes[i], destino = paradas[i];
      pedido.kmTramo = dist(destino, actual);
      acumulado += pedido.kmTramo;
      pedido.km = acumulado;
      ruta.push(pedido);
      actual = destino;
    });
    return ruta;
  },

  compararAlgoritmos(pedidos) {
    pedidos = pedidos || this.enRutaHoy();
    const r = this.compararParadas(pedidos.map(p => Vergara.pedidos.cliente(p)));
    [r.aStar, r.hillClimbing, r.nearestNeighbor].forEach(x => { x.pedidos = x.indices.map(i => pedidos[i]); });
    return r;
  },

  compararParadas(paradas) {
    const cfg = Vergara.data.config;
    const completar = (nombre, r) => Object.assign({ nombre }, r, {
      paradas: r.indices.map(i => paradas[i]),
      tiempoMin: r.distanciaTotal / cfg.velocidadKmH * 60 + paradas.length * cfg.minutosPorParada
    });

    const nn = completar("Vecino más cercano", this.vecinoMasCercano(this.ALMACEN, paradas));
    const hc = completar("Hill Climbing", Vergara.ml.hillClimbing.optimizar(this.ALMACEN, paradas, { semilla: 1 }));
    let as;
    try { as = completar("A*", Vergara.ml.aStar.optimizar(this.ALMACEN, paradas)); }
    catch (e) { as = completar("A* (no disponible: se usó vecino más cercano)", this.vecinoMasCercano(this.ALMACEN, paradas)); }

    const ahorro = r => (nn.distanciaTotal > 0 ? (nn.distanciaTotal - r.distanciaTotal) / nn.distanciaTotal * 100 : 0);
    [as, hc, nn].forEach(r => { r.ahorroPct = ahorro(r); });
    return { aStar: as, hillClimbing: hc, nearestNeighbor: nn };
  }
};