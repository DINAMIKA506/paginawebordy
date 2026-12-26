// Cambiar de cuenta sin cerrar sesión. Lo usan el espacio Ordy, la administración y la agenda.
// Las llaves de cada cuenta viven en cookies que esta página no puede leer.
(() => {
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const AVISO = "ordy-cambio-de-cuenta";
  let antes = async () => {};
  let hoja = null;
  let datos = { actual: null, guardadas: [] };
  let ocupada = false;

  async function pedir(path, body) {
    const response = await fetch(path, { method: body ? "POST" : "GET", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(payload.message || "No pudimos completar esta acción."), { code: payload.error, email: payload.email });
    return payload;
  }

  function entrar(user) {
    try { localStorage.setItem(AVISO, String(Date.now())); } catch {}
    location.replace(user?.role === "admin" ? "/admin" : "/");
  }
  // Las otras ventanas abiertas pasan también a la cuenta nueva.
  addEventListener("storage", (event) => { if (event.key === AVISO) location.replace("/"); });

  const css = `
.cu{--cu-t:#3a37b8;--cu-s:#5653b5;--cu-f:#fff;--cu-l:#dcdbfb;--cu-a:#4e4bf7;border:0;padding:0;width:min(420px,94vw);max-height:88dvh;border-radius:28px;background:var(--cu-f);color:var(--cu-t);font-family:inherit;box-shadow:0 40px 80px -24px #2b2a8680}
.cu:focus{outline:0}
.cu.rosa{--cu-t:#8a2549;--cu-s:#8f3558;--cu-f:#fff8fa;--cu-l:#efc6d1;--cu-a:#c92b61;font-weight:300}
.cu::backdrop{background:color-mix(in srgb,var(--cu-a) 38%,transparent);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.cu *{box-sizing:border-box;font-family:inherit;color:inherit;letter-spacing:normal;text-transform:none}
.cu .cu-in{padding:22px;display:grid;gap:12px}
.cu header{display:flex;align-items:center;justify-content:space-between;gap:12px}
.cu h2{margin:0;font-size:20px;font-weight:700;line-height:1.25}
.cu p{margin:0;font-size:14px;line-height:1.5;color:var(--cu-s)}
.cu ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.cu li{display:flex;align-items:center;gap:4px}
.cu button{min-height:44px;border:0;border-radius:999px;background:none;padding:0 16px;font-size:15px;cursor:pointer;box-shadow:none;width:auto}
.cu button:focus-visible,.cu input:focus-visible{outline:2px solid var(--cu-a);outline-offset:2px}
.cu button:disabled{opacity:.55;cursor:default}
.cu .cu-c{flex:1;min-width:0;display:flex;align-items:center;gap:12px;text-align:left;padding:9px 12px;border-radius:20px;border:1px solid var(--cu-l)}
.cu button.cu-c:hover{background:color-mix(in srgb,var(--cu-a) 8%,transparent)}
.cu .cu-c.si{border-color:var(--cu-a);background:color-mix(in srgb,var(--cu-a) 9%,transparent)}
.cu .cu-o{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:18px;color:#fff;background:linear-gradient(var(--x),color-mix(in srgb,var(--x) 82%,#fff))}
.cu .cu-n{min-width:0;flex:1;display:grid;line-height:1.35}
.cu .cu-n b{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cu .cu-n small{font-size:13px;color:var(--cu-s);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cu .cu-v{flex:none;font-weight:700;color:var(--cu-a)}
.cu .cu-q{flex:none;padding:0 10px;font-size:13px;color:var(--cu-s)}
.cu .cu-g{background:var(--cu-a);color:#fff;font-weight:700;width:100%}
.cu .cu-b{border:1px solid var(--cu-l);width:100%}
.cu .cu-x{width:44px;padding:0;font-size:24px;line-height:1}
.cu label{display:grid;gap:6px;font-size:14px;font-weight:700}
.cu input{font-size:16px;font-weight:inherit;min-height:48px;width:100%;border:1px solid var(--cu-l);border-radius:16px;padding:9px 14px;background:#fff}
.cu form{display:grid;gap:12px;padding:0}
.cu .cu-e{font-weight:700;color:var(--cu-t)}
.cu .cu-e:empty{display:none}
.cu .cu-fin{display:flex;flex-wrap:wrap;justify-content:center;gap:0 6px}.cu .cu-fin button{font-size:14px}
@media(max-width:600px){.cu{width:100vw;max-width:100vw;margin:auto 0 0;border-radius:28px 28px 0 0}.cu .cu-in{padding-bottom:max(22px,env(safe-area-inset-bottom))}}`;
  const TONOS = ["#c02559", "#4744d6", "#2f7a1f", "#0d7478", "#8a5a00", "#7a3fb0"];
  const tono = (id) => TONOS[[...String(id)].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7) % TONOS.length];
  const ficha = (c, activa) => `<span class="cu-o" style="--x:${tono(c.id)}" aria-hidden="true">${esc((c.name || c.email || "?").trim()[0]?.toUpperCase())}</span><span class="cu-n"><b>${esc(c.name || c.email)}</b><small>${esc(c.email)}</small></span>${activa ? '<span class="cu-v">✓ Aquí estás</span>' : ""}`;

  function pintarLista(error = "") {
    const { actual, guardadas } = datos;
    hoja.innerHTML = `<div class="cu-in"><header><h2 id="cuT">Tus cuentas</h2><button type="button" class="cu-x" data-cu="cerrar" aria-label="Cerrar">×</button></header>
<ul>${actual ? `<li><div class="cu-c si" aria-current="true">${ficha(actual, true)}</div></li>` : ""}${guardadas.map((c) => `<li><button type="button" class="cu-c" data-cu="cambiar" data-id="${esc(c.id)}" aria-label="Cambiar a ${esc(c.name || c.email)}">${ficha(c)}</button><button type="button" class="cu-q" data-cu="quitar" data-id="${esc(c.id)}" aria-label="Quitar ${esc(c.name || c.email)} de este aparato">Quitar</button></li>`).join("")}</ul>
<p class="cu-e" role="alert">${esc(error)}</p><button type="button" class="cu-b" data-cu="agregar">＋ Agregar cuenta</button>
<div class="cu-fin"><button type="button" data-cu="salir">Salir de ${guardadas.length ? "esta cuenta" : "mi cuenta"}</button>${guardadas.length ? '<button type="button" data-cu="todas">Salir de todas</button>' : ""}</div></div>`;
  }

  function pintarEntrada(email = "", error = "") {
    hoja.innerHTML = `<div class="cu-in"><header><h2 id="cuT">${email ? "Volvé a entrar" : "Agregar cuenta"}</h2><button type="button" class="cu-x" data-cu="cerrar" aria-label="Cerrar">×</button></header>
<p>${email ? "" : "Entrá una vez y queda guardada en este aparato. Tu cuenta de ahora sigue abierta."}</p>
<form><label>Correo<input name="username" type="text" inputmode="email" autocapitalize="none" autocomplete="username" required value="${esc(email)}"></label><label>Contraseña<input name="password" type="password" autocomplete="current-password" minlength="8" required></label><p class="cu-e" role="alert">${esc(error)}</p><button class="cu-g">Entrar</button></form>
<button type="button" class="cu-b" data-cu="volver">Volver a mis cuentas</button></div>`;
    hoja.querySelector(email ? "[name=password]" : "[name=username]").focus();
  }

  async function hacer(accion) {
    if (ocupada) return;
    ocupada = true;
    hoja?.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    try { await accion(); }
    finally { ocupada = false; hoja?.querySelectorAll("button").forEach((b) => { b.disabled = false; }); }
  }

  const cargar = async () => { const r = await pedir("/api/auth/accounts"); datos = { actual: r.actual, guardadas: r.guardadas }; return datos; };

  async function cambiar(id) {
    await antes();
    entrar((await pedir("/api/auth/accounts", { op: "cambiar", id })).user);
  }

  async function salir(todas) {
    await antes();
    await pedir("/api/auth/logout", { todas });
    entrar();
  }

  function crear() {
    const estilo = document.createElement("style");
    estilo.textContent = css;
    document.head.append(estilo);
    hoja = document.createElement("dialog");
    hoja.className = "cu";
    hoja.setAttribute("aria-labelledby", "cuT");
    document.body.append(hoja);
    hoja.addEventListener("click", (event) => {
      event.stopPropagation();
      if (event.target === hoja) return hoja.close();
      const boton = event.target.closest("[data-cu]");
      if (!boton) return;
      const { cu, id } = boton.dataset;
      if (cu === "cerrar") hoja.close();
      if (cu === "agregar") pintarEntrada();
      if (cu === "volver") pintarLista();
      const conAviso = (accion) => hacer(async () => {
        try { await accion(); }
        catch (error) {
          if (error.code === "account_expired") { datos.guardadas = datos.guardadas.filter((c) => c.id !== id); pintarEntrada(error.email, error.message); }
          else pintarLista(error.message);
        }
      });
      if (cu === "cambiar") conAviso(() => cambiar(id));
      if (cu === "salir" || cu === "todas") conAviso(() => salir(cu === "todas"));
      if (cu === "quitar") conAviso(async () => { await pedir("/api/auth/accounts", { op: "quitar", id }); await cargar(); pintarLista(); });
    });
    hoja.addEventListener("submit", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const form = event.target;
      const body = { ...Object.fromEntries(new FormData(form)), agregar: true };
      hacer(async () => {
        try { await antes(); entrar((await pedir("/api/auth/login", body)).user); }
        catch (error) { form.querySelector(".cu-e").textContent = error.message; }
      });
    });
  }

  window.OrdyCuentas = {
    // Lo que falte guardar se guarda antes de cambiar; si falla, no se cambia.
    antesDeCambiar(accion) { antes = accion; },
    async abrir(tema = "") {
      if (!hoja) crear();
      hoja.className = `cu ${tema}`;
      hoja.innerHTML = '<div class="cu-in"><h2 id="cuT">Tus cuentas</h2><p>Buscando tus cuentas…</p></div>';
      if (!hoja.open) hoja.showModal();
      try { await cargar(); pintarLista(); } catch (error) { pintarLista(error.message); }
    },
    guardadas: () => cargar().then((r) => r.guardadas),
    cambiar
  };
})();
