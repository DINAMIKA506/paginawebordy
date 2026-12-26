const assert = require("node:assert/strict");
const test = require("node:test");

// Supabase de mentira: cada sesión tiene una llave que cambia cada vez que se renueva.
function aparato({ alRenovar } = {}) {
  const perfiles = { ana: "user", avvo: "user", jefa: "admin" };
  const sesiones = new Map(); // llave de renovación -> cuenta
  const cerradas = [];
  const galletas = new Map();
  let serie = 0;
  const ok = (p, s = 200) => ({ ok: s < 300, status: s, text: async () => JSON.stringify(p ?? {}) });
  const abrir = (id) => { const r = `r-${id}-${++serie}`; sesiones.set(r, id); return { access_token: `a-${id}`, refresh_token: r, expires_in: 3600, user: { id, email: `${id}@x.co` } }; };
  const fetch = async (raw, o = {}) => {
    const url = new URL(raw);
    const body = o.body ? JSON.parse(o.body) : {};
    const token = String(o.headers?.Authorization || "").replace("Bearer a-", "");
    if (url.pathname.includes("/rpc/")) return ok(true);
    if (url.pathname === "/auth/v1/user") return perfiles[token] ? ok({ id: token, email: `${token}@x.co` }) : ok({}, 401);
    if (url.pathname === "/auth/v1/logout") { assert.equal(url.searchParams.get("scope"), "local"); cerradas.push(token); return ok(); }
    if (url.pathname === "/auth/v1/token") {
      if (url.searchParams.get("grant_type") === "password") { const id = body.email.split("@")[0]; return perfiles[id] && body.password === "clave-buena" ? ok(abrir(id)) : ok({}, 400); }
      const falla = alRenovar?.(); if (falla) return ok({}, falla);
      const id = sesiones.get(body.refresh_token); sesiones.delete(body.refresh_token);
      return id ? ok(abrir(id)) : ok({}, 400);
    }
    if (url.pathname.endsWith("/ordy_profiles")) { const id = url.searchParams.get("id").slice(3); return ok([{ id, email: `${id}@x.co`, display_name: id.toUpperCase(), role: perfiles[id], active: true }]); }
    if (url.pathname.endsWith("/ordy_user_oceans")) { guardados.push({ metodo: o.method, cuerpo: body }); return ok([]); }
    throw new Error(url.pathname);
  };
  const guardados = [];
  const llamar = async (ruta, body, extra = {}) => {
    const previo = { fetch: global.fetch, url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SECRET_KEY };
    global.fetch = fetch; process.env.SUPABASE_URL = "https://supabase.test"; process.env.SUPABASE_SECRET_KEY = "sb_secret_x";
    const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, getHeader(k) { return this.headers[k]; }, end(b) { this.body = b; } };
    try {
      await require(`../lib/${ruta}.js`)({ method: extra.method || (body ? "POST" : "GET"), body, query: {}, headers: { origin: extra.origin || "https://ordy.test", host: "ordy.test", cookie: [...galletas].map(([k, v]) => `${k}=${v}`).join("; "), ...extra.headers } }, res);
    } finally {
      global.fetch = previo.fetch;
      for (const [k, v] of [["SUPABASE_URL", previo.url], ["SUPABASE_SECRET_KEY", previo.key]]) if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
    for (const linea of res.headers["Set-Cookie"] || []) {
      assert.match(linea, /HttpOnly/);
      const [, k, v] = linea.match(/^([^=]+)=([^;]*)/);
      if (/Max-Age=0(;|$)/.test(linea)) galletas.delete(k); else galletas.set(k, v);
    }
    return { status: res.statusCode, json: JSON.parse(res.body), crudo: res.body };
  };
  const entrar = (id, agregar, password = "clave-buena") => llamar("auth/login", { username: `${id}@x.co`, password, agregar });
  const quien = async () => (await llamar("auth/me")).json.user?.id;
  return { llamar, entrar, quien, galletas, sesiones, cerradas, guardados };
}

test("agregar una cuenta guarda la anterior y se puede ir y volver sin contraseña", async () => {
  const a = aparato();
  await a.entrar("ana");
  assert.equal((await a.entrar("avvo", true)).status, 200);
  assert.equal(await a.quien(), "avvo");
  for (const id of ["ana", "avvo", "ana"]) {
    assert.equal((await a.llamar("auth/accounts", { op: "cambiar", id })).status, 200);
    assert.equal(await a.quien(), id);
  }
  const lista = await a.llamar("auth/accounts");
  assert.equal(lista.json.actual.id, "ana");
  assert.deepEqual(lista.json.guardadas, [{ id: "avvo", name: "AVVO", email: "avvo@x.co" }]);
  assert.doesNotMatch(lista.crudo, /r-avvo|refresh/, "la llave nunca llega a la página");
});

test("volver funciona aunque la sesión de una hora haya vencido", async () => {
  const a = aparato();
  await a.entrar("ana");
  await a.entrar("avvo", true);
  a.galletas.delete("ordy_access");
  assert.equal((await a.llamar("auth/accounts", { op: "cambiar", id: "ana" })).status, 200);
  assert.equal((await a.llamar("auth/accounts", { op: "cambiar", id: "avvo" })).status, 200);
  assert.equal(await a.quien(), "avvo");
});

test("una contraseña mala o una falla de conexión no saca de la cuenta actual", async () => {
  let falla = 0;
  const a = aparato({ alRenovar: () => falla });
  await a.entrar("ana");
  assert.equal((await a.entrar("avvo", true, "clave-mala")).json.message, "Usuario o contraseña incorrectos.");
  assert.equal(await a.quien(), "ana");
  await a.entrar("avvo", true);
  falla = 503;
  assert.equal((await a.llamar("auth/accounts", { op: "cambiar", id: "ana" })).status, 503);
  assert.equal(await a.quien(), "avvo");
  falla = 0;
  assert.equal((await a.llamar("auth/accounts", { op: "cambiar", id: "ana" })).status, 200);
});

test("si la cuenta guardada venció, pide la contraseña y no toca la actual", async () => {
  const a = aparato();
  await a.entrar("ana");
  await a.entrar("avvo", true);
  for (const [llave, id] of a.sesiones) if (id === "ana") a.sesiones.delete(llave);
  const r = await a.llamar("auth/accounts", { op: "cambiar", id: "ana" });
  assert.equal(r.json.error, "account_expired");
  assert.equal(r.json.email, "ana@x.co");
  assert.equal(await a.quien(), "avvo");
});

test("una ventana vieja no puede guardar encima de otra cuenta", async () => {
  const a = aparato();
  await a.entrar("avvo");
  await a.entrar("ana", true);
  const r = await a.llamar("ocean", { ocean: { settings: {} } }, { method: "PUT", headers: { "x-ordy-cuenta": "avvo" } });
  assert.equal(r.status, 409);
  assert.equal(r.json.error, "account_changed");
  assert.equal(a.guardados.length, 0);
  assert.equal((await a.llamar("auth/logout", {}, { headers: { "x-ordy-cuenta": "avvo" } })).status, 409);
  assert.equal(await a.quien(), "ana");
});

test("salir cierra una, salir de todas las cierra todas, y quitar borra solo esa", async () => {
  const a = aparato();
  await a.entrar("ana");
  await a.entrar("avvo", true);
  await a.entrar("jefa", true);
  await a.llamar("auth/accounts", { op: "quitar", id: "avvo" });
  assert.deepEqual(a.cerradas, ["avvo"]);
  await a.llamar("auth/logout", {});
  assert.equal(await a.quien(), undefined);
  assert.deepEqual((await a.llamar("auth/accounts")).json.guardadas.map((c) => c.id), ["ana"]);
  await a.llamar("auth/accounts", { op: "cambiar", id: "ana" });
  await a.entrar("avvo", true);
  await a.llamar("auth/logout", { todas: true });
  assert.equal(a.galletas.size, 0);
  assert.equal((await a.llamar("auth/accounts", { op: "cambiar", id: "ana" })).status, 404);
});

test("entrar normal no guarda la cuenta anterior, y otro sitio no puede cambiar cuentas", async () => {
  const a = aparato();
  await a.entrar("ana");
  await a.entrar("avvo");
  assert.equal((await a.llamar("auth/accounts")).json.guardadas.length, 0);
  assert.equal((await a.llamar("auth/accounts", { op: "cambiar", id: "ana" }, { origin: "https://otro.test" })).status, 403);
});
