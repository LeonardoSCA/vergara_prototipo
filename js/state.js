/* Estado global: datos de negocio en SQLite (API); sesión UI en localStorage. */
Vergara.ESTADO = { PENDIENTE: "Pendiente", LISTO: "Listo", ENTREGADO: "Entregado" };

Vergara.state = {
  // --- Datos persistentes ---
  productos: [], pedidos: [], movimientos: [], notificaciones: [], siguienteId: 1,
  segmentos: {},   // segmento de cada cliente según K-Means: { "Nombre cliente": "VIP" }
  // --- Estado de la sesión (no se guarda) ---
  rol: null, usuario: null, loginModo: "ingresar", pestana: null, clienteSeleccionado: 0, carrito: {},
  filtroEstado: "Todos", chat: [], modal: null, escenarioPrueba: false,
  desfaseRuta: 0, modoRutaOrden: "optima", tipoPlanificacion: null,
  firmasEntrega: {}, fotosEntrega: {},
  filtroSegmento: "Todos", productoEstadisticaIdx: 0, gerenciaTablaOrden: {},

  // Restaura los datos de fábrica
  reiniciar() {
    this.productos = JSON.parse(JSON.stringify(Vergara.data.productos));
    this.pedidos = []; this.movimientos = []; this.notificaciones = []; this.segmentos = {};
    this.siguienteId = 1; this.carrito = {}; this.chat = []; this.filtroEstado = "Todos"; this.modal = null;
    this.escenarioPrueba = false; this.desfaseRuta = 0; this.modoRutaOrden = "optima"; this.tipoPlanificacion = null;
    this.firmasEntrega = {}; this.fotosEntrega = {};
    this.filtroSegmento = "Todos"; this.productoEstadisticaIdx = 0; this.gerenciaTablaOrden = {};
  }
};
Vergara.state.reiniciar();
