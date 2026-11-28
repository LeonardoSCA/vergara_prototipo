/* Vista: registro e inicio de sesión (código C/V/A/R/G + 4 dígitos). */
Vergara.views = Vergara.views || {};
Vergara.views.login = function () {
  const s = Vergara.state;
  const modo = s.loginModo || "ingresar";
  const roles = Object.entries(Vergara.data.roles)
    .map(
      ([id, r]) =>
        `<option value="${id}">${r.titulo}</option>`
    )
    .join("");

  const tabs = `<div class="login-tabs" role="tablist">
    <button type="button" class="${modo === "ingresar" ? "activo" : ""}" data-action="login-modo" data-modo="ingresar">Iniciar sesión</button>
    <button type="button" class="${modo === "registrar" ? "activo" : ""}" data-action="login-modo" data-modo="registrar">Registrarse</button>
  </div>`;

  const ojo = (id) =>
    `<button type="button" class="btn-ojo" data-action="toggle-password" data-target="${id}" aria-label="Mostrar u ocultar contraseña" title="Ver contraseña">👁</button>`;

  const ingresar = `<form class="login-form" id="form-ingresar" autocomplete="on" onsubmit="return false">
    <label class="campo">Código de usuario
      <input id="login-codigo" type="text" inputmode="text" maxlength="5" placeholder="Ej. V2840" autocomplete="username">
    </label>
    <p class="muted pequeno">Formato: una letra del rol (<b>C</b>liente, <b>V</b>entas, <b>A</b>lmacén, <b>R</b>epartidor, <b>G</b>erencia) y cuatro números.</p>
    <label class="campo">Contraseña
      <span class="input-con-ojo">
        <input id="login-password" type="password" autocomplete="current-password">
        ${ojo("login-password")}
      </span>
    </label>
    <button type="button" class="btn ancho" data-action="login-submit">Entrar</button>
    <p class="muted pequeno login-ayuda">¿No tiene código? Pase a <b>Registrarse</b>. Para la exposición, use las credenciales del <b>README</b> del proyecto.</p>
  </form>`;

  const registrar = `<form class="login-form" id="form-registrar" autocomplete="on" onsubmit="return false">
    <label class="campo">Tu nombre
      <input id="reg-nombre" type="text" maxlength="80" autocomplete="name">
    </label>
    <label class="campo">Rol
      <select id="reg-rol">${roles}</select>
    </label>
    <p class="muted pequeno">Al registrarte se genera tu código (letra del rol + 4 dígitos).</p>
    <label class="campo">Contraseña
      <span class="input-con-ojo">
        <input id="reg-password" type="password" autocomplete="new-password">
        ${ojo("reg-password")}
      </span>
    </label>
    <button type="button" class="btn ancho" data-action="register-submit">Crear cuenta</button>
  </form>`;

  return `<section class="card login">
    <h2>Acceso al sistema</h2>
    ${tabs}
    ${modo === "registrar" ? registrar : ingresar}
  </section>`;
};