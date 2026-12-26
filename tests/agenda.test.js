const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const read = (name) => fs.readFileSync(path.join(__dirname, "..", name), "utf8");

// Supabase de mentira: una tabla en memoria con las mismas reglas de filtro que usa la agenda.
function entorno({ modules = ["library", "tasks", "agenda"], antesDePatch } = {}) {
  const filas = [];
  const ok = (payload, status = 200) => ({ ok: status < 300, status, text: async () => (payload === undefined ? "" : JSON.stringify(payload)) });
  const fetch = async (raw, options = {}) => {
    const url = new URL(raw);
    const token = String(options.headers?.Authorization || "").replace("Bearer ", "");
    if (url.pathname === "/auth/v1/user") return token.startsWith("u-") ? ok({ id: token, email: `${token}@ordy.test` }) : ok({ message: "no" }, 401);
    if (url.pathname.endsWith("/ordy_profiles")) return ok([{ id: url.searchParams.get("id").slice(3), email: "x", display_name: "Ana Prueba", role: "user", active: true }]);
    if (url.pathname.endsWith("/ordy_user_oceans")) return ok([{ modules }]);
    assert.ok(url.pathname.endsWith("/ordy_agenda_docs"), url.pathname);
    if (options.method === "POST") {
      const row = JSON.parse(options.body);
      const previo = filas.find((f) => f.user_id === row.user_id && f.collection === row.collection && f.doc_id === row.doc_id);
      if (previo) { previo.data = row.data; previo.version += 1; } else filas.push({ ...row, version: 1 });
      return ok();
    }
    assert.match(url.searchParams.get("user_id") || "", /^eq\.u-/, "toda consulta filtra por la cuenta");
    const pasa = (f) => ["user_id", "collection", "doc_id", "version"].every((k) => { const v = url.searchParams.get(k); if (!v) return true; const [op, ...r] = v.split("."); return op === "eq" ? String(f[k]) === r.join(".") : String(f[k]) !== r.join("."); });
    if (options.method === "PATCH" && antesDePatch) { antesDePatch(filas); antesDePatch = null; }
    const encontradas = filas.filter(pasa);
    if (options.method === "PATCH") { encontradas.forEach((f) => { f.data = JSON.parse(options.body).data; f.version += 1; }); return ok(encontradas.map((f) => ({ version: f.version }))); }
    if (options.method === "DELETE") { encontradas.forEach((f) => filas.splice(filas.indexOf(f), 1)); return ok(); }
    return ok(encontradas.map((f) => ({ c: f.collection, id: f.doc_id, doc_id: f.doc_id, data: f.data, v: f.version, version: f.version })));
  };
  const llamar = async (cuenta, method, body, query = {}, origin = "https://ordy.test") => {
    const previo = { fetch: global.fetch, url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SECRET_KEY };
    global.fetch = fetch; process.env.SUPABASE_URL = "https://supabase.test"; process.env.SUPABASE_SECRET_KEY = "sb_secret_x";
    const res = { statusCode: 0, headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = b; } };
    try { await require("../lib/agenda.js")({ method, body, query, headers: { origin, host: "ordy.test", cookie: cuenta ? `ordy_access=${cuenta}` : "" } }, res); }
    finally {
      global.fetch = previo.fetch;
      for (const [k, v] of [["SUPABASE_URL", previo.url], ["SUPABASE_SECRET_KEY", previo.key]]) if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
    return { status: res.statusCode, headers: res.headers, body: res.body, json: typeof res.body === "string" ? JSON.parse(res.body) : null };
  };
  return { llamar, filas };
}

test("la agenda guarda, combina y borra dentro de la cuenta", async () => {
  const { llamar } = entorno();
  assert.equal((await llamar("u-a", "POST", { op: "set", path: "clients/c1", data: { n: "Uno", post: { bodega: 1 }, st: ["a", "b"] } })).status, 200);
  assert.equal((await llamar("u-a", "POST", { op: "update", path: "clients/c1", data: { post: { pagos: 1 }, st: ["c"] } })).status, 200);
  const { json } = await llamar("u-a", "GET");
  assert.equal(json.nombre, "Ana Prueba");
  assert.deepEqual(json.docs[0].data, { n: "Uno", post: { bodega: 1, pagos: 1 }, st: ["c"] });
  await llamar("u-a", "POST", { op: "delete", path: "clients/c1" });
  assert.equal((await llamar("u-a", "GET")).json.docs.length, 0);
});

test("una cuenta nunca ve ni cambia la agenda de otra", async () => {
  const { llamar } = entorno();
  await llamar("u-a", "POST", { op: "set", path: "clients/c1", data: { n: "Privado" }, user_id: "u-b" });
  const archivo = await llamar("u-a", "POST", { op: "archivo", tipo: "image/png", b64: "iVBORw0KGgo=" });
  assert.equal((await llamar("u-b", "GET")).json.docs.length, 0);
  assert.equal((await llamar("u-b", "POST", { op: "update", path: "clients/c1", data: { n: "x" } })).status, 404);
  assert.equal((await llamar("u-b", "GET", null, { archivo: archivo.json.id })).status, 404);
  await llamar("u-b", "POST", { op: "delete", path: "clients/c1" });
  assert.equal((await llamar("u-a", "GET")).json.docs[0].data.n, "Privado");
  const imagen = await llamar("u-a", "GET", null, { archivo: archivo.json.id });
  assert.equal(imagen.headers["Content-Type"], "image/png");
  assert.equal(imagen.body.length, 8);
});

test("la agenda exige sesión, módulo activo, mismo origen y datos válidos", async () => {
  const { llamar } = entorno();
  assert.equal((await llamar("", "GET")).status, 401);
  assert.equal((await entorno({ modules: ["library"] }).llamar("u-a", "GET")).status, 403);
  assert.equal((await llamar("u-a", "POST", { op: "set", path: "clients/a", data: {} }, {}, "https://otro.test")).status, 403);
  for (const ruta of ["archivos/a", "otra/a", "clients/a/b", "clients/a&user_id=eq.b", "clients/"]) assert.equal((await llamar("u-a", "POST", { op: "set", path: ruta, data: {} })).status, 400, ruta);
  assert.equal((await llamar("u-a", "POST", { op: "set", path: "clients/a", data: { t: "x".repeat(300000) } })).status, 400);
  assert.equal((await llamar("u-a", "POST", { op: "archivo", tipo: "image/svg+xml", b64: "PHN2Zz4=" })).status, 400);
});

test("si dos personas guardan a la vez no se pierde ningún cambio", async () => {
  const { llamar, filas } = entorno({ antesDePatch: (f) => { f[0].data = { ...f[0].data, next: "de afuera" }; f[0].version += 1; } });
  await llamar("u-a", "POST", { op: "set", path: "clients/c1", data: { n: "Uno" } });
  await llamar("u-a", "POST", { op: "update", path: "clients/c1", data: { rem: "2027-01-01" } });
  assert.deepEqual(filas[0].data, { n: "Uno", next: "de afuera", rem: "2027-01-01" });
});

test("la agenda está conectada a Ordy y no lleva datos de ninguna clienta en el código", () => {
  const { MODULES, normalizeModules } = require("../lib/templates.js");
  assert.ok(MODULES.has("agenda"));
  assert.deepEqual(normalizeModules(["agenda"]), ["agenda"]);
  assert.match(read("api/ordy.js"), /"agenda":\s+\(\) => require/);
  assert.match(read("vercel.json"), /"source": "\/agenda"/);
  assert.match(read("admin.js"), /openAgendaIfEnabled/);
  assert.match(read("agenda.html"), /noindex/);
  assert.match(read("supabase/agenda.sql"), /enable row level security/);
});

test("los enlaces de contraseña abren Ordy y no el sitio principal del proyecto compartido", async () => {
  const { passwordLink } = require("../lib/_supabase.js");
  const req = { headers: { origin: "https://ordy.test", host: "ordy.test" } };
  assert.equal(passwordLink(req, { hashed_token: "a".repeat(40), action_link: "https://supabase.test/verify" }), `https://ordy.test/reset#type=recovery&token_hash=${"a".repeat(40)}`);
  const previo = { fetch: global.fetch, url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SECRET_KEY };
  process.env.SUPABASE_URL = "https://supabase.test"; process.env.SUPABASE_SECRET_KEY = "sb_secret_x";
  let usado = false; const pasos = [];
  global.fetch = async (url, options = {}) => {
    const ruta = new URL(url).pathname; pasos.push(`${options.method || "GET"} ${ruta}`);
    const responder = (payload, status = 200) => ({ ok: status < 300, status, text: async () => JSON.stringify(payload) });
    if (ruta === "/auth/v1/verify") { if (usado) return responder({ msg: "expired" }, 403); usado = true; return responder({ access_token: "sesion" }); }
    if (ruta === "/auth/v1/user" && options.method === "PUT" && JSON.parse(options.body).password === "repetida-1234") return responder({ msg: "Usá otra contraseña" }, 422);
    return responder({ id: "u-1" });
  };
  const pedir = async (body) => {
    const res = { setHeader() {}, end(b) { this.json = JSON.parse(b); } };
    await require("../lib/reset.js")({ method: "POST", body, headers: { origin: "https://ordy.test", host: "ordy.test" } }, res);
    return { status: res.statusCode, ...res.json };
  };
  try {
    const tokenHash = "a".repeat(40);
    assert.equal((await pedir({ tokenHash, password: "corta" })).status, 400);
    assert.equal(usado, false, "una contraseña corta no gasta el enlace");
    const fallo = await pedir({ tokenHash, password: "repetida-1234" });
    assert.equal(fallo.status, 422);
    assert.equal((await pedir({ accessToken: fallo.accessToken, password: "nueva-segura-1" })).status, 200);
    assert.match((await pedir({ tokenHash, password: "nueva-segura-1" })).message, /ya se usó o venció/);
    assert.ok(pasos.includes("PATCH /rest/v1/ordy_profiles"));
  } finally {
    global.fetch = previo.fetch;
    for (const [k, v] of [["SUPABASE_URL", previo.url], ["SUPABASE_SECRET_KEY", previo.key]]) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
});
