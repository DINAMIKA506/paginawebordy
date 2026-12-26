// Conecta la agenda con Ordy: lee y guarda en /api/agenda con la sesión de la cuenta.
(() => {
  const docs = new Map();
  const listeners = [];
  let pendientes = 0;
  let cambios = 0;
  let leyendo = null;
  let cuenta = "";

  async function pedir(options) {
    const response = await fetch("/api/agenda", { credentials: "same-origin", ...options, headers: { "Content-Type": "application/json", ...(cuenta ? { "X-Ordy-Cuenta": cuenta } : {}) } });
    const payload = await response.json().catch(() => ({ message: "Respuesta inválida del servidor." }));
    if (payload.error === "account_changed") { location.replace("/"); }
    if (response.status === 401) { location.replace("/"); }
    if (response.status === 403) { location.replace("/?espacio=1"); }
    if (!response.ok) throw Object.assign(new Error(payload.message || "No pudimos guardar."), { code: payload.error });
    return payload;
  }

  const foto = (collection) => ({
    docs: [...docs].filter(([path]) => path.startsWith(`${collection}/`)).map(([path, data]) => ({ id: path.split("/")[1], exists: true, data: () => data })),
    metadata: { fromCache: false }
  });
  const avisar = (collection) => listeners.filter((item) => !collection || item.collection === collection).forEach((item) => item.next(foto(item.collection)));

  function leer() {
    if (leyendo) return leyendo;
    const marca = cambios;
    leyendo = pedir({ method: "GET" }).then((payload) => {
      cuenta = payload.cuenta || cuenta;
      if (pendientes || marca !== cambios) return payload; // no pisar algo que se está guardando
      const antes = new Map(docs);
      const tocadas = new Set();
      docs.clear();
      payload.docs.forEach((doc) => {
        const path = `${doc.c}/${doc.id}`;
        docs.set(path, doc.data);
        if (JSON.stringify(antes.get(path)) !== JSON.stringify(doc.data)) tocadas.add(doc.c);
        antes.delete(path);
      });
      antes.forEach((_, path) => tocadas.add(path.split("/")[0]));
      tocadas.forEach(avisar);
      return payload;
    }).finally(() => { leyendo = null; });
    return leyendo;
  }

  const plano = (value) => value && typeof value === "object" && !Array.isArray(value);
  const combinar = (base, extra) => Object.entries(extra).reduce((out, [key, value]) => { out[key] = plano(value) ? combinar(out[key], value) : value; return out; }, { ...(plano(base) ? base : {}) });

  async function escribir(op, path, data) {
    const previo = docs.get(path);
    if (op === "delete") docs.delete(path);
    else docs.set(path, op === "update" ? combinar(previo, data) : data);
    pendientes += 1;
    cambios += 1;
    avisar(path.split("/")[0]);
    try { await pedir({ method: "POST", body: JSON.stringify({ op, path, data }) }); }
    catch (error) {
      if (previo === undefined) docs.delete(path); else docs.set(path, previo);
      avisar(path.split("/")[0]);
      throw error;
    } finally { pendientes -= 1; }
  }

  const db = {
    doc: (path) => ({ set: (data) => escribir("set", path, data), update: (data) => escribir("update", path, data), delete: () => escribir("delete", path) }),
    collection: (collection) => ({ limit: () => ({ onSnapshot: (next) => { listeners.push({ collection, next }); setTimeout(() => next(foto(collection))); } }) })
  };

  const assets = {
    async upload(blob) {
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let binario = "";
      for (let i = 0; i < bytes.length; i += 32768) binario += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return pedir({ method: "POST", body: JSON.stringify({ op: "archivo", tipo: blob.type, b64: btoa(binario) }) });
    }
  };

  let inicio = null;
  window.OrdyAgenda = {
    async use(name) {
      if (name === "assets") return assets;
      if (name !== "db") return null;
      if (!inicio) inicio = leer().then((payload) => {
        const nombre = String(payload.nombre || "").trim().split(/\s+/)[0];
        if (nombre) { document.getElementById("nombre").textContent = nombre; document.title = `La agenda de ${nombre}`; }
      });
      await inicio;
      return db;
    }
  };

  const actualizar = () => { if (!document.hidden && !pendientes) leer().catch(() => {}); };
  setInterval(actualizar, 25000);
  window.addEventListener("focus", actualizar);
  document.addEventListener("visibilitychange", actualizar);
  if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
})();
