/* Punto de entrada: sesión por rol, menú, render y manejo de eventos (delegación). */
(function () {
  const s = Vergara.state, ui = Vergara.ui, D = Vergara.data;
  const $ = id => document.getElementById(id);

  // Ventana modal (reglas del árbol, comparación de clasificadores, escáner de cámara, etc.)
  function renderModal() {
    // Si el escáner ya está abierto no se vuelve a dibujar: se perdería el <video> con la cámara activa
    if (s.modal === "escaner" && $("modal").firstChild) return;
    if (s.modal !== "escaner" && Vergara.escaner) Vergara.escaner.detener();   // libera la cámara al cerrar
    const modal = Vergara.modales && Vergara.modales[s.modal];
    $("modal").innerHTML = s.rol && modal ? modal() : "";
  }

  // Abre el escáner sin redibujar la pantalla (para conservar lo escrito en los campos de Almacén)
  function abrirEscaner() {
    s.modal = "escaner";
    $("modal").innerHTML = "";
    renderModal();
    Vergara.escaner.iniciar(codigo => {
      // Código detectado: rellena el input, cierra el modal y aplica la misma lógica que el registro manual
      s.modal = null;
      $("modal").innerHTML = "";
      $("codigo").value = codigo;
      acciones["registrar"]();
    });
  }

  function cerrarEscaner() {
    s.modal = null;
    Vergara.escaner.detener();
    $("modal").innerHTML = "";
  }

  function render() {
    guardarBorradoresEntrega();
    if (s.rol && D.roles[s.rol] && !D.roles[s.rol].pestanas.includes(s.pestana)) {
      s.pestana = D.roles[s.rol].pestanas[0];
    }
    // Cabecera y menú según el rol
    $("sesion").innerHTML = s.rol
      ? `<span class="muted">${s.usuario ? s.usuario.nombre + " · " : ""}<b>${D.roles[s.rol].titulo}</b>${s.usuario ? ` · ${s.usuario.codigo}` : ""}</span>
         <button class="btn secundario pequeno" data-action="salir">Cerrar sesión</button>` : "";
    $("menu").innerHTML = s.rol ? D.roles[s.rol].pestanas.map(id =>
      `<button class="${s.pestana === id ? "activo" : ""}" data-action="pestana" data-id="${id}">${D.pestanas[id]}</button>`).join("") : "";

    if (s.pestana !== "distribucion" && Vergara.mapaRuta) Vergara.mapaRuta.destruir();
    $("contenido").innerHTML = Vergara.views[s.rol ? s.pestana : "login"]();
    renderModal();
    const chat = $("chat"); if (chat) chat.scrollTop = chat.scrollHeight;
    if (s.rol && s.pestana === "distribucion") {
      setTimeout(() => Vergara.mapaRuta && Vergara.mapaRuta.montar("mapa-repartidor"), 0);
    }
    actualizarBotonSubir();
  }

  function scrollArriba() {
    window.scrollTo({ top: 0, behavior: "smooth" });
    document.querySelectorAll(".tabla-scroll, .chat").forEach(el => { el.scrollTop = 0; });
  }

  function actualizarBotonSubir() {
    const btn = $("btn-subir");
    if (!btn) return;
    let muestra = window.scrollY > 100;
    if (!muestra) {
      muestra = [...document.querySelectorAll(".tabla-scroll, .chat")].some(el => el.scrollTop > 60);
    }
    btn.classList.toggle("visible", muestra);
  }

  // Ejecuta una acción de servicio, muestra el mensaje, guarda y vuelve a dibujar
  function guardarBorradoresEntrega() {
    document.querySelectorAll("[data-borrador=firma]").forEach(el => {
      const id = Number(el.dataset.pedido);
      if (id) s.firmasEntrega[id] = el.value;
    });
    document.querySelectorAll("[id^=foto-]").forEach(el => {
      const id = Number(el.id.replace("foto-", ""));
      if (id) s.fotosEntrega[id] = el.checked;
    });
  }

  function ejecutar(resultado) {
    if (resultado && resultado.mensaje) ui.toast(resultado.mensaje);
    Vergara.storage.guardar().catch(() => ui.toast("No se pudo guardar en el servidor. ¿Ejecutó npm start?"));
    render();
  }

  function enviarChat(texto) {
    texto = texto.trim();
    if (!texto) return;
    s.chat.push({ autor: "yo", texto }, { autor: "bot", texto: Vergara.chatbot.responder(texto) });
    render();
  }

  // Cada data-action del HTML corresponde a una función de este mapa
  const acciones = {
    "salir": () => { s.rol = null; s.usuario = null; s.modal = null; s.escenarioPrueba = false; render(); },
    "login-modo": d => { s.loginModo = d.modo; render(); },
    "toggle-password": d => {
      const inp = $(d.target);
      if (!inp) return;
      inp.type = inp.type === "password" ? "text" : "password";
    },
    "login-submit": async () => {
      const codigo = ($("login-codigo") && $("login-codigo").value) || "";
      const password = ($("login-password") && $("login-password").value) || "";
      try {
        const r = await Vergara.auth.login(codigo, password);
        if (!r.ok) { ui.toast(r.error || "No se pudo iniciar sesión"); return; }
        s.usuario = { nombre: r.usuario.nombre, codigo: r.usuario.codigo };
        s.rol = r.usuario.rol;
        s.pestana = D.roles[s.rol].pestanas[0];
        s.modal = null;
        ui.toast("Bienvenido, " + r.usuario.nombre);
        render();
      } catch {
        ui.toast("Servidor no disponible. Ejecute npm start.");
      }
    },
    "register-submit": async () => {
      const nombre = ($("reg-nombre") && $("reg-nombre").value) || "";
      const rol = ($("reg-rol") && $("reg-rol").value) || "";
      const password = ($("reg-password") && $("reg-password").value) || "";
      try {
        const r = await Vergara.auth.register(nombre, rol, password);
        if (!r.ok) { ui.toast(r.error || "No se pudo registrar"); return; }
        ui.toast("Cuenta creada. Su código: " + r.usuario.codigo);
        s.loginModo = "ingresar";
        s.usuario = { nombre: r.usuario.nombre, codigo: r.usuario.codigo };
        s.rol = r.usuario.rol;
        s.pestana = D.roles[s.rol].pestanas[0];
        render();
        setTimeout(() => {
          const c = $("login-codigo");
          if (c) c.value = r.usuario.codigo;
        }, 0);
      } catch {
        ui.toast("Servidor no disponible. Ejecute npm start.");
      }
    },
    "abrir-modal":  d => { s.modal = d.id; render(); },
    "cerrar-modal": () => { s.modal = null; render(); },
    "escanear":        () => abrirEscaner(),
    "cerrar-escaner":  () => cerrarEscaner(),
    // Escenario efímero de 8 paradas (no modifica los pedidos reales ni se guarda)
    "escenario-prueba":   () => { s.escenarioPrueba = true; render(); },
    "limpiar-escenario":  () => { s.escenarioPrueba = false; render(); },
    "planificar-rutas": () => {
      const n = Vergara.rutas.planificarRutas().length;
      const m = Vergara.rutas.metricasActuales();
      ejecutar({ mensaje: n ? `Ruta por prioridad: ${n} paradas · ahorro ${m.ahorroPct.toFixed(1)}% vs tradicional` : "No hay entregas listas" });
    },
    "rutas-alternativa": () => {
      const R = Vergara.rutas, n = R.planificarRutasAleatoria().length;
      ejecutar({ mensaje: n ? `Ruta aleatoria: ${n} paradas · ${R.algoritmoActivo}` : "No hay entregas listas" });
    },
    "scroll-arriba": () => scrollArriba(),
    "pestana":    d => { s.pestana = d.id; s.modal = null; render(); },
    "cantidad":   d => { Vergara.pedidos.cambiarCantidad(d.codigo, Number(d.delta)); render(); },
    "confirmar-pedido": () => ejecutar(Vergara.pedidos.confirmar()),
    "registrar":  () => ejecutar(Vergara.inventario.registrarMovimiento($("codigo").value, parseInt($("cantidad").value) || 0)),
    "reponer":    () => ejecutar({ mensaje: Vergara.inventario.reponer() + " productos repuestos" }),
    "preparar":   d => ejecutar(Vergara.pedidos.marcarPreparado(Number(d.id))),
    "entregar":   d => {
      const id = Number(d.id);
      const firmaEl = $("firma-" + id);
      const fotoEl = $("foto-" + id);
      const firma = firmaEl ? firmaEl.value : "";
      const foto = fotoEl ? fotoEl.checked : !ui.esMovil();
      const r = Vergara.pedidos.confirmarEntrega(id, firma, foto);
      if (!r.ok) {
        s.firmasEntrega[id] = firma;
        if (fotoEl) s.fotosEntrega[id] = foto;
        ui.toast(r.mensaje);
        render();
        return;
      }
      delete s.firmasEntrega[id];
      delete s.fotosEntrega[id];
      ejecutar(r);
    },
    "exportar-entregas-hoy": () => Vergara.exportar.entregasHoyCsv(),
    "exportar-entregas-hoy-pdf": () => Vergara.exportar.entregasHoyPdf(),
    "exportar-historial-reparto": () => Vergara.exportar.entregasRealizadasCsv(),
    "exportar-historial-reparto-pdf": () => Vergara.exportar.entregasRealizadasPdf(),
    "chat-enviar": () => enviarChat($("chat-input").value),
    "chat-rapido": d => enviarChat(d.texto),
    "imprimir":   () => Vergara.exportar.pdfVista(),
    "exportar-pedidos":     () => Vergara.exportar.pedidos(),
    "exportar-inventario":  () => Vergara.exportar.inventario(),
    "exportar-movimientos": () => Vergara.exportar.movimientos(),
    "exportar-movimientos-pdf": () => Vergara.exportar.movimientosPdf(),
    "exportar-gerencia-csv": d => Vergara.exportar.gerenciaBloqueCsv(d.bloque),
    "exportar-gerencia-pdf": d => Vergara.exportar.gerenciaBloquePdf(d.bloque),
    "orden-tabla": d => {
      const bloque = d.bloque, col = d.col;
      const pack = Vergara.gerenciaDatos.obtener(bloque);
      if (!pack) return;
      const actual = s.gerenciaTablaOrden[bloque] || pack.defecto;
      const dir = actual.col === col && actual.dir === "asc" ? "desc" : "asc";
      s.gerenciaTablaOrden[bloque] = { col, dir };
      render();
    },
    "orden-tabla-reset": d => {
      delete s.gerenciaTablaOrden[d.bloque];
      render();
    }
  };

  document.addEventListener("click", e => {
    const el = e.target.closest("[data-action]");
    if (el && acciones[el.dataset.action]) acciones[el.dataset.action](el.dataset);
    const ch = e.target.closest("[data-change]");
    if (ch && ch.tagName !== "SELECT" && ch.dataset.change) {
      const tipo = ch.dataset.change;
      if (tipo === "filtro-segmento") { s.filtroSegmento = ch.dataset.valor; render(); }
    }
  });

  document.addEventListener("change", e => {
    const tipo = e.target.dataset.change;
    if (tipo === "cliente") { s.clienteSeleccionado = Number(e.target.value); render(); }
    if (tipo === "filtro")  { s.filtroEstado = e.target.value; render(); }
    if (tipo === "producto-estadistica") { s.productoEstadisticaIdx = Number(e.target.value); render(); }
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Enter" && !s.rol) {
      const id = e.target.id;
      if (id === "login-password" || id === "login-codigo") { e.preventDefault(); acciones["login-submit"](); }
      if (id === "reg-password" || id === "reg-nombre") { e.preventDefault(); acciones["register-submit"](); }
    }
    if (e.key === "Enter" && e.target.id === "chat-input") enviarChat(e.target.value);
    if (e.key === "Escape" && s.modal === "escaner") cerrarEscaner();
    else if (e.key === "Escape" && s.modal) { s.modal = null; render(); }
  });

  document.addEventListener("scroll", actualizarBotonSubir, { capture: true, passive: true });
  window.addEventListener("resize", actualizarBotonSubir, { passive: true });

  Vergara.storage.cargar().then(() => {
    if (!Vergara.storage.servidorOk) {
      ui.toast("Sin servidor: use npm install && npm start (http://localhost:3000)");
    }
    render();
  });
})();
