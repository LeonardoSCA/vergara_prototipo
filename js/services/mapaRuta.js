/* Mapa interactivo de reparto (Leaflet + OpenStreetMap, sin API de Google).
   Los x,y en data.js son km respecto al almacén Vergara (Puente Piedra); se proyectan sobre el mapa de Lima.
   La línea de ruta intenta seguir calles con OSRM (público, sin clave); si falla, une los puntos en orden. */
Vergara.mapaRuta = {
  _map: null,
  _capas: null,
  // Ubicación real del almacén (Vergara.data.almacen); x,y = km al este y al norte desde aquí.
  get sede() {
    const a = Vergara.data.almacen;
    return { lat: a.lat, lng: a.lng, nombre: a.nombre, direccion: a.direccion, distrito: a.distrito, referencia: a.referencia };
  },

  destruir() {
    if (this._map) {
      this._map.remove();
      this._map = null;
      this._capas = null;
    }
  },

  kmALatLng(xKm, yKm) {
    const m = 1000;
    const base = this.sede;
    const lat = base.lat + (yKm * m) / 111320;
    const lng = base.lng + (xKm * m) / (111320 * Math.cos(base.lat * Math.PI / 180));
    return [lat, lng];
  },

  iconoAlmacen() {
    return L.divIcon({
      className: "mapa-pin mapa-pin--almacen",
      html: '<span title="Vergara SAC · Almacén central">V</span>',
      iconSize: [40, 40],
      iconAnchor: [20, 20]
    });
  },

  iconoParada(numero, activa) {
    return L.divIcon({
      className: "mapa-pin" + (activa ? " mapa-pin--activa" : " mapa-pin--inactiva"),
      html: '<span>' + numero + "</span>",
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });
  },

  iconoCliente() {
    return L.divIcon({
      className: "mapa-pin mapa-pin--cliente",
      html: '<span>•</span>',
      iconSize: [18, 18],
      iconAnchor: [9, 9]
    });
  },

  // Datos para dibujar: { paradas: [{x,y,nombre}], ordenIndices: number[]|null, subtitulo }
  datosRuta() {
    const s = Vergara.state, O = Vergara.rutas.ALMACEN;
    if (s.escenarioPrueba) {
      const paradas = Vergara.data.escenarioPrueba;
      const r = Vergara.ml.aStar.optimizar(O, paradas);
      return {
        paradas: paradas.map(p => ({ x: p.x, y: p.y, nombre: p.cliente })),
        ordenIndices: r.indices,
        subtitulo: "Escenario de prueba · 8 paradas · Lima (GPS simulado)"
      };
    }
    const ruta = Vergara.rutas.calcular();
    if (ruta.length) {
      return {
        paradas: ruta.map(o => {
          const c = Vergara.pedidos.cliente(o);
          return { x: c.x, y: c.y, nombre: c.nombre, pedidoId: o.id };
        }),
        ordenIndices: ruta.map((_, i) => i),
        subtitulo: ruta.length + " paradas · " + Vergara.rutas.algoritmoActivo + " · Lima"
      };
    }
    return {
      paradas: Vergara.data.clientes.map(c => ({ x: c.x, y: c.y, nombre: c.nombre })),
      ordenIndices: null,
      subtitulo: "Sin ruta activa · marque pedidos como preparados en Almacén"
    };
  },

  trazarRutaOSRM(latLngs, grupo) {
    if (latLngs.length < 2) return Promise.resolve();
    const qs = latLngs.map(p => p[1] + "," + p[0]).join(";");   // lng,lat
    const url = "https://router.project-osrm.org/route/v1/driving/" + qs + "?overview=full&geometries=geojson";
    return fetch(url)
      .then(r => r.json())
      .then(data => {
        if (!data.routes || !data.routes[0]) throw new Error("sin ruta OSRM");
        const coords = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
        L.polyline(coords, { color: "#b30f2f", weight: 6, opacity: 0.92, lineJoin: "round" }).addTo(grupo);
      })
      .catch(() => {
        L.polyline(latLngs, { color: "#b30f2f", weight: 5, opacity: 0.85, dashArray: "8 6" }).addTo(grupo);
      });
  },

  montar(contenedorId) {
    if (!window.L) {
      const el = document.getElementById(contenedorId);
      if (el) el.innerHTML = '<p class="muted">No se pudo cargar el mapa (Leaflet). Revise js/vendor/leaflet/.</p>';
      return;
    }
    const el = document.getElementById(contenedorId);
    if (!el) return;
    this.destruir();

    const datos = this.datosRuta();
    const almacenLL = this.kmALatLng(0, 0);
    const map = L.map(el, { scrollWheelZoom: true }).setView(almacenLL, 12);

    // Sin API key: calles reales (OpenStreetMap). CARTO Voyager ahora exige clave y muestra "API KEY REQUIRED".
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      subdomains: "abc",
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);

    const grupos = { rutas: L.layerGroup().addTo(map), marcadores: L.layerGroup().addTo(map) };
    this._map = map;
    this._capas = grupos;

    const sede = this.sede;
    L.marker(almacenLL, { icon: this.iconoAlmacen(), zIndexOffset: 1000 })
      .bindPopup("<b>" + Vergara.ui.escapar(sede.nombre) + "</b><br>" +
        Vergara.ui.escapar(sede.direccion) + "<br>" + Vergara.ui.escapar(sede.distrito) + "<br>" +
        "<span class='muted'>" + Vergara.ui.escapar(sede.referencia) + "</span>")
      .addTo(grupos.marcadores);

    const bounds = [almacenLL];

    if (datos.ordenIndices && datos.ordenIndices.length) {
      const visitaLL = [almacenLL];
      datos.ordenIndices.forEach((idx, pos) => {
        const p = datos.paradas[idx];
        const ll = this.kmALatLng(p.x, p.y);
        visitaLL.push(ll);
        bounds.push(ll);
        const popup = "<b>" + (pos + 1) + ". " + Vergara.ui.escapar(p.nombre) + "</b>" +
          (p.pedidoId ? "<br>Pedido #" + p.pedidoId : "") + "<br><span class='muted'>Parada de reparto</span>";
        L.marker(ll, { icon: this.iconoParada(pos + 1, true) }).bindPopup(popup).addTo(grupos.marcadores);
      });
      datos.paradas.forEach((p, i) => {
        if (datos.ordenIndices.indexOf(i) >= 0) return;
        const ll = this.kmALatLng(p.x, p.y);
        bounds.push(ll);
        L.marker(ll, { icon: this.iconoCliente() }).bindPopup(Vergara.ui.escapar(p.nombre)).addTo(grupos.marcadores);
      });
      this.trazarRutaOSRM(visitaLL, grupos.rutas).then(() => map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14 }));
    } else {
      datos.paradas.forEach(p => {
        const ll = this.kmALatLng(p.x, p.y);
        bounds.push(ll);
        L.marker(ll, { icon: this.iconoCliente() })
          .bindPopup("<b>" + Vergara.ui.escapar(p.nombre) + "</b><br>Sin ruta asignada")
          .addTo(grupos.marcadores);
      });
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 });
    }

    const leyenda = document.getElementById("mapa-repartidor-leyenda");
    if (leyenda) leyenda.textContent = datos.subtitulo;
    setTimeout(() => map.invalidateSize(), 120);
  }
};