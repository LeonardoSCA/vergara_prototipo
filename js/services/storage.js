/* Persistencia híbrida:
   - Datos de negocio → API / SQLite (servidor, capa database/)
   - Preferencias de sesión → localStorage del navegador (rol, carrito, filtros; no se comparten entre PCs) */
Vergara.storage = {
  CLAVE_SESION: "vergara-sesion-v1",
  CLAVE_LOCAL_RESPALDO: "vergara-prototipo-mejorado-v1",
  servidorOk: false,

  payloadPersistente() {
    const s = Vergara.state;
    return {
      productos: s.productos, pedidos: s.pedidos, movimientos: s.movimientos,
      notificaciones: s.notificaciones, segmentos: s.segmentos, siguienteId: s.siguienteId
    };
  },

  aplicarPersistente(datos) {
    if (!datos || !datos.productos) return false;
    const s = Vergara.state;
    s.productos = datos.productos;
    s.pedidos = datos.pedidos || [];
    s.movimientos = datos.movimientos || [];
    s.notificaciones = datos.notificaciones || [];
    s.segmentos = datos.segmentos || {};
    s.siguienteId = datos.siguienteId || 1;
    return true;
  },

  guardarSesion() {
    try {
      const s = Vergara.state;
      localStorage.setItem(this.CLAVE_SESION, JSON.stringify({
        clienteSeleccionado: s.clienteSeleccionado,
        filtroEstado: s.filtroEstado,
        carrito: s.carrito
      }));
    } catch (e) { /* navegador sin almacenamiento */ }
  },

  cargarSesion() {
    try {
      const datos = JSON.parse(localStorage.getItem(this.CLAVE_SESION));
      if (!datos) return;
      const s = Vergara.state;
      if (datos.clienteSeleccionado != null) s.clienteSeleccionado = datos.clienteSeleccionado;
      if (datos.filtroEstado) s.filtroEstado = datos.filtroEstado;
      if (datos.carrito) s.carrito = datos.carrito;
    } catch (e) { /* ignorar */ }
  },

  limpiarSesion() {
    try { localStorage.removeItem(this.CLAVE_SESION); } catch (e) {}
  },

  async cargar() {
    try {
      const r = await fetch("/api/datos", { headers: { Accept: "application/json" } });
      if (r.ok) {
        this.aplicarPersistente(await r.json());
        this.servidorOk = true;
        this.cargarSesion();
        return;
      }
    } catch (e) { /* sin servidor */ }
    this.servidorOk = false;
    this.cargarLocalRespaldo();
    this.cargarSesion();
  },

  cargarLocalRespaldo() {
    try {
      const datos = JSON.parse(localStorage.getItem(this.CLAVE_LOCAL_RESPALDO));
      if (this.aplicarPersistente(datos)) return;
    } catch (e) { /* ignorar */ }
    Vergara.state.reiniciar();
  },

  async guardar() {
    this.guardarSesion();
    if (!this.servidorOk) {
      try {
        localStorage.setItem(this.CLAVE_LOCAL_RESPALDO, JSON.stringify(this.payloadPersistente()));
      } catch (e) {}
      return;
    }
    const r = await fetch("/api/datos", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(this.payloadPersistente())
    });
    if (!r.ok) throw new Error("No se pudo guardar en SQLite");
  },

  async reiniciar() {
    try {
      const r = await fetch("/api/reiniciar", { method: "POST" });
      if (r.ok) {
        this.aplicarPersistente(await r.json());
        this.servidorOk = true;
      } else Vergara.state.reiniciar();
    } catch (e) {
      Vergara.state.reiniciar();
      this.servidorOk = false;
    }
    this.limpiarSesion();
    try { localStorage.removeItem(this.CLAVE_LOCAL_RESPALDO); } catch (e) {}
  }
};