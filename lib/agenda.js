// Agenda personal: documentos privados de cada cuenta.
// Todas las consultas llevan el user_id de la sesión; nunca se acepta uno enviado por el navegador.
const crypto = require("node:crypto");
const { supabaseRequest, bodyObject, sameOrigin, json, fail } = require("./_supabase");
const { requireUser } = require("./_auth");

const TABLA = "ordy_agenda_docs";
const COLECCIONES = new Set(["clients", "ev", "pay", "months", "inbox", "stk", "meta", "weeks", "goals"]);
const TIPOS = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_DOC = 256 * 1024;
const MAX_ARCHIVO = 3 * 1024 * 1024;
const MAX_DOCS = 4000;
const MAX_ARCHIVOS = 150;
const PROHIBIDAS = new Set(["__proto__", "constructor", "prototype"]);

function error(message, statusCode = 400) { return Object.assign(new Error(message), { statusCode }); }

function referencia(path) {
  const [collection, id, ...resto] = String(path || "").split("/");
  if (resto.length || !COLECCIONES.has(collection) || !/^[A-Za-z0-9_-]{1,80}$/.test(id || "")) throw error("Ese elemento no es válido.");
  return { collection, id };
}

function contenido(data) {
  if (!data || typeof data !== "object" || Array.isArray(data) || JSON.stringify(data).length > MAX_DOC) throw error("El contenido no es válido o es muy grande.");
  return data;
}

// Los objetos se combinan; las listas y los demás valores se reemplazan.
function combinar(base, cambios) {
  const plano = (value) => value && typeof value === "object" && !Array.isArray(value);
  const salida = { ...(plano(base) ? base : {}) };
  for (const [key, value] of Object.entries(cambios)) {
    if (PROHIBIDAS.has(key)) continue;
    salida[key] = plano(value) ? combinar(salida[key], value) : value;
  }
  return salida;
}

function filtro(userId, collection, id) {
  return `${TABLA}?user_id=eq.${encodeURIComponent(userId)}&collection=eq.${collection}&doc_id=eq.${encodeURIComponent(id)}`;
}

async function requireAgenda(req, res) {
  const current = await requireUser(req, res);
  const rows = await supabaseRequest(`ordy_user_oceans?user_id=eq.${encodeURIComponent(current.profile.id)}&select=modules:data_json->modules&limit=1`, { method: "GET" });
  if (!Array.isArray(rows[0]?.modules) || !rows[0].modules.includes("agenda")) throw error("Esta cuenta no tiene la agenda activada.", 403);
  return current;
}

async function contar(userId, condicion, maximo) {
  const rows = await supabaseRequest(`${TABLA}?user_id=eq.${encodeURIComponent(userId)}&${condicion}&select=doc_id&limit=${maximo}`, { method: "GET" });
  return rows.length;
}

async function guardar(userId, collection, id, data) {
  await supabaseRequest(`${TABLA}?on_conflict=user_id,collection,doc_id`, {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ user_id: userId, collection, doc_id: id, data })
  });
}

async function actualizar(userId, collection, id, cambios) {
  for (let intento = 0; intento < 4; intento += 1) {
    const rows = await supabaseRequest(`${filtro(userId, collection, id)}&select=data,version&limit=1`, { method: "GET" });
    if (!rows.length) throw error("Ese elemento ya no existe.", 404);
    const updated = await supabaseRequest(`${filtro(userId, collection, id)}&version=eq.${Number(rows[0].version)}&select=version`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ data: contenido(combinar(rows[0].data, cambios)) })
    });
    if (Array.isArray(updated) && updated.length) return;
  }
  throw error("Alguien más estaba guardando lo mismo. Intentá de nuevo.", 409);
}

async function listar(userId) {
  const docs = [];
  for (let desde = 0; desde < MAX_DOCS; desde += 1000) {
    const rows = await supabaseRequest(`${TABLA}?user_id=eq.${encodeURIComponent(userId)}&collection=neq.archivos&select=c:collection,id:doc_id,data,v:version&order=collection,doc_id&limit=1000&offset=${desde}`, { method: "GET" });
    docs.push(...rows);
    if (rows.length < 1000) break;
  }
  return docs;
}

module.exports = async function handler(req, res) {
  if (!["GET", "POST"].includes(req.method)) return json(res, 405, { message: "Método no permitido." });
  try {
    if (req.method === "POST" && !sameOrigin(req)) return json(res, 403, { message: "Solicitud no permitida." });
    const current = await requireAgenda(req, res);
    const userId = current.profile.id;

    if (req.method === "GET") {
      const archivo = [].concat(req.query?.archivo || "")[0];
      if (archivo) {
        if (!/^[a-f0-9-]{36}$/.test(archivo)) throw error("Ese archivo no es válido.");
        const rows = await supabaseRequest(`${filtro(userId, "archivos", archivo)}&select=data&limit=1`, { method: "GET" });
        const file = rows[0]?.data;
        if (!file || !TIPOS.has(file.tipo)) throw error("Ese archivo no existe.", 404);
        res.statusCode = 200;
        res.setHeader("Content-Type", file.tipo);
        res.setHeader("Cache-Control", "private, max-age=31536000, immutable");
        res.setHeader("Content-Security-Policy", "default-src 'none'");
        return res.end(Buffer.from(file.b64, "base64"));
      }
      return json(res, 200, { ok: true, cuenta: userId, nombre: current.profile.display_name, docs: await listar(userId) });
    }

    const body = bodyObject(req);
    if (body.op === "archivo") {
      const b64 = String(body.b64 || "");
      if (!TIPOS.has(body.tipo) || !b64 || b64.length > MAX_ARCHIVO * 1.34 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) throw error("Subí una imagen PNG, JPG o WebP de menos de 3 MB.");
      if (await contar(userId, "collection=eq.archivos", MAX_ARCHIVOS) >= MAX_ARCHIVOS) throw error("Llegaste al límite de imágenes de la agenda.");
      const id = crypto.randomUUID();
      await guardar(userId, "archivos", id, { tipo: body.tipo, b64 });
      return json(res, 201, { ok: true, id });
    }
    const { collection, id } = referencia(body.path);
    if (body.op === "set") {
      if (await contar(userId, "collection=neq.archivos", MAX_DOCS) >= MAX_DOCS) throw error("Llegaste al límite de elementos de la agenda.");
      await guardar(userId, collection, id, contenido(body.data));
    } else if (body.op === "update") await actualizar(userId, collection, id, contenido(body.data));
    else if (body.op === "delete") await supabaseRequest(filtro(userId, collection, id), { method: "DELETE", headers: { Prefer: "return=minimal" } });
    else throw error("Esa acción no existe.");
    return json(res, 200, { ok: true });
  } catch (cause) { return fail(res, cause); }
};
module.exports.combinar = combinar;
