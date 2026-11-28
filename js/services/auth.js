/* Inicio de sesión y registro contra la API (SQLite). */
Vergara.auth = {
  async login(codigo, password) {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ codigo, password }),
    });
    return res.json();
  },

  async register(nombre, rol, password) {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombre, rol, password }),
    });
    return res.json();
  },
};