const app = document.querySelector("#app");
const modalRoot = document.querySelector("#modal-root");
const toastRoot = document.querySelector("#toast-root");

const DATA_KEY = "ordy-oceano-v3";
const CHAT_KEY = "ordy-chat-visitante-v1";

const STATUS = ["Pendiente", "En proceso", "Esperando respuesta", "Listo", "Pausado", "Reprogramar"];
const PRIORITIES = ["Baja", "Media", "Alta", "Urgente"];
const ENERGIES = ["Baja", "Media", "Alta"];
const IMPORTANCE = ["Baja", "Media", "Alta"];
const SOCIAL_CHANNELS = ["Instagram", "Facebook", "LinkedIn", "TikTok", "YouTube", "Otra"];
const FOLDER_COLORS = ["#4e4bf7", "#b1b1fc", "#f94446", "#31aebb", "#2bbd8a", "#f0a735", "#a548b6"];
const ORDY_ASSETS = {
  avatar: "/assets/ordy/avatar.png",
  logo: "/assets/ordy/logo-horizontal.png",
  notes: "/assets/ordy/notas.png",
};
const ORDY_THEME = { primary: "#4e4bf7", secondary: "#b1b1fc", surface: "#f6f7fc", panel: "#ffffff", sidebar: "#172354", sidebarInk: "#ffffff", ink: "#172052" };
const CIRCULOS_THEME = { primary: "#ff8aca", secondary: "#463755", surface: "#f9f1e9", panel: "#ffffff", sidebar: "#463755", sidebarInk: "#f4e9ef", ink: "#231f20" };
const AVVO_CONTENT_CLIENTS = [
  { key: "avvo", name: "Avvo", color: "#556c30", ink: "#ffffff" },
  { key: "cranium", name: "Cranium", color: "#f2c230", ink: "#2b2408" },
  { key: "mauricio", name: "Mauricio", color: "#1e3a6e", ink: "#ffffff" },
  { key: "vale", name: "Vale", color: "#eda6be", ink: "#3d1424" },
  { key: "doctor-vision", name: "Doctor Vision", color: "#1d4ed8", ink: "#ffffff" },
  { key: "welldone", name: "Welldone", color: "#3cc9c4", ink: "#06302e" },
];
// Solo existe en la biblioteca: guarda links de clientes anteriores o sin identificar.
const AVVO_ARCHIVE = { key: "archivo", name: "Otros", color: "#7b8794", ink: "#ffffff" };

const spaceTypes = [
  ["clientes", "Clientes y proyectos", "Seguimiento sin perder accesos ni próximos pasos."],
  ["finanzas", "Finanzas", "Ingresos, gastos y fechas importantes en un solo lugar."],
  ["contenido", "Contenido", "Ideas, publicaciones y materiales listos para encontrar."],
  ["documentos", "Documentos personales", "Papeles personales y profesionales sin búsquedas eternas."],
  ["tareas", "Retos y seguimiento", "Próximas acciones pensadas para tu energía real."],
  ["recursos", "Recursos", "Tus links frecuentes convertidos en un escritorio útil."],
  ["personas", "Personas y seguimiento", "Tus contactos, conversaciones y próximos pasos en orden."],
  ["personalizado", "Espacio personalizado", "Una combinación hecha alrededor de tu propio océano."],
];

const ui = {
  view: "home",
  libraryQuery: "",
  librarySort: "manual",
  selectedFolderId: null,
  taskQuery: "",
  taskProject: "all",
  taskStatus: "all",
  taskPriority: "all",
  taskEnergy: "all",
  taskAssignee: "all",
  taskDate: "all",
  taskView: "list",
  calendarMonth: new Date().toISOString().slice(0, 7),
  contentClient: "avvo",
  clientLinksQuery: "",
  creativeFilter: "all",
  clientLinksReview: false,
};
const AVVO_CREATIVE_TYPES = [["sabias-que", "Sabías que"], ["recomendaciones", "Recomendaciones"], ["beneficios", "Beneficios"], ["especiales", "Fechas especiales"]];
const CREATIVE_STATUS = { pendiente: "Por diseñar", lista: "Lista para programar", programada: "Programada" };
function creativeTypeLabel(key) { return AVVO_CREATIVE_TYPES.find(([value]) => value === key)?.[1] || "Sin tipo"; }
// Una creatividad pasa de "por diseñar" (sin Canva) a "lista" (con Canva, sin fecha) y a "programada" (con fecha).
function creativeStatus(item) { return item.date ? "programada" : item.assetUrl || item.designed ? "lista" : "pendiente"; }
function creativeSlides(item) { return window.OrdyBrief ? window.OrdyBrief.slidesFromText(item.copy || "") : { format: 0, cover: "", slides: [] }; }
const CLIENT_LINK_CATEGORIES = ["Drive", "Carruseles", "Historias y reels", "Plantillas", "Contacto y ubicación", "Fechas especiales", "Promos y eventos", "Marca", "Impresos", "Canva", "Redes sociales", "Documentos", "Otro"];

function uid(prefix = "id") {
  const value = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}-${value}`;
}

function isoOffset(days) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function nowIso() { return new Date().toISOString(); }

function initialState(displayName = "Vos", spaceName = "Mi océano") {
  const createdAt = nowIso();
  return {
    version: 6,
    templateKey: "general",
    templateLabel: "Personalizada",
    modules: ["library", "tasks", "quick"],
    settings: {
      userName: displayName,
      spaceName,
      spacePhrase: "Orden personal y empresarial",
      welcome: "Acá vive lo importante para que no tengás que recordarlo todo.",
      avatar: ORDY_ASSETS.avatar,
      primary: "#4e4bf7",
      secondary: "#b1b1fc",
      surface: "#f6f7fc",
      panel: "#ffffff",
      sidebar: "#172354",
      sidebarInk: "#ffffff",
      ink: "#172052",
    },
    folders: [
      {
        id: "folder-library-biblioteca",
        module: "library",
        name: "Biblioteca",
        icon: "▣",
        color: "#4e4bf7",
        createdAt,
        subfolders: [
          { id: "sub-library-general", name: "General", links: [] },
          { id: "sub-library-documentos", name: "Documentos", links: [] },
          { id: "sub-library-recursos", name: "Recursos", links: [] },
        ],
      },
    ],
    tasks: [],
    contentItems: [],
    contentClients: [],
    team: [],
    internalClients: [],
    stockBatches: [],
    portfolio: [],
    createdAt,
  };
}

function starterCirculosTeam() {
  const createdAt = nowIso();
  return ["Debi", "Meme", "Pau", "Majo"].map((name) => ({ id: `member-${slug(name)}`, name, role: "Integrante", createdAt }));
}

function normalizeOceanState(saved) {
  if (!saved || typeof saved !== "object") return initialState();
  const previousVersion = Number(saved.version || 0);
  const identity = `${saved.templateKey || ""} ${saved.settings?.spaceName || ""}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (identity.includes("circulos333") || identity.includes("circulos 3:33")) saved.templateKey = "circulos333";
  if (identity.includes("avvo")) saved.templateKey = "avvo";
  saved.version = 6;
  if (!Array.isArray(saved.modules)) saved.modules = ["library", "tasks", "quick"];
  if (!saved.templateKey) saved.templateKey = "general";
  if (!saved.templateLabel) saved.templateLabel = saved.templateKey === "circulos333" ? "Círculos 3:33" : "Personalizada";
  if (!Array.isArray(saved.folders)) saved.folders = [];
  if (!Array.isArray(saved.tasks)) saved.tasks = [];
  if (!Array.isArray(saved.contentItems)) saved.contentItems = [];
  if (!Array.isArray(saved.contentClients)) saved.contentClients = [];
  if (!Array.isArray(saved.clientLinks)) saved.clientLinks = [];
  if (!saved.clientPlans || typeof saved.clientPlans !== "object") saved.clientPlans = {};
  if (!Array.isArray(saved.team)) saved.team = [];
  if (!Array.isArray(saved.internalClients)) saved.internalClients = [];
  if (!Array.isArray(saved.stockBatches)) saved.stockBatches = [];
  if (!Array.isArray(saved.portfolio)) saved.portfolio = [];
  saved.tasks.forEach((task) => { if (!task.assignee) task.assignee = "Sin asignar"; });
  saved.contentItems.forEach((item) => { if (!Array.isArray(item.blocks)) item.blocks = []; });

  if (saved.templateKey === "circulos333") {
    saved.modules = [...new Set([...saved.modules, "content", "team", "library", "tasks"])];
    if (previousVersion < 4 && !saved.team.length) saved.team = starterCirculosTeam();
    saved.settings = { ...CIRCULOS_THEME, ...saved.settings, avatar: ORDY_ASSETS.avatar };
    saved.folders.forEach((folder) => {
      if (folder.module === "library") {
        folder.icon = "B";
        folder.color = CIRCULOS_THEME.primary;
      }
    });
  } else if (saved.templateKey === "avvo") {
    saved.templateLabel = "Avvo";
    saved.modules = ["content"];
    saved.contentClients = AVVO_CONTENT_CLIENTS.map((client) => ({ ...client }));
    saved.contentItems.forEach((item) => { if (!item.clientKey) item.clientKey = "avvo"; });
    saved.settings = { ...ORDY_THEME, ...saved.settings, avatar: ORDY_ASSETS.avatar };
    saved.settings.spaceName ||= "Océano Avvo";
    saved.settings.spacePhrase ||= "Cronogramas de contenido por cliente";
    saved.settings.welcome ||= "Cada cliente tiene su propio calendario para que títulos, copies y enlaces de Canva estén siempre a mano.";
  } else {
    saved.settings.avatar = ORDY_ASSETS.avatar;
    saved.settings.surface ||= ORDY_THEME.surface;
    saved.settings.panel ||= ORDY_THEME.panel;
    saved.settings.sidebar ||= ORDY_THEME.sidebar;
    saved.settings.sidebarInk ||= ORDY_THEME.sidebarInk;
    saved.settings.ink ||= ORDY_THEME.ink;
  }
  return saved;
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(DATA_KEY));
    if (saved?.settings && Array.isArray(saved.folders) && Array.isArray(saved.tasks)) {
      if (saved.settings.primary === "#3158d4") saved.settings.primary = "#4e4bf7";
      if (saved.settings.secondary === "#7451ee") saved.settings.secondary = "#b1b1fc";
      saved.folders.forEach((folder) => {
        if (folder.color === "#3158d4") folder.color = "#4e4bf7";
        if (folder.color === "#7451ee") folder.color = "#b1b1fc";
        if (folder.color === "#ff6b70") folder.color = "#f94446";
      });
      return normalizeOceanState(saved);
    }
  } catch (error) { console.warn("No fue posible leer los datos guardados", error); }
  return initialState();
}

let state = loadState();
let sessionActive = false;
let authUser = null;
let clientServiceUnavailable = false;
let adminData = null;
let adminSection = "resumen";
let selectedConversationId = null;
let chatSession = JSON.parse(localStorage.getItem(CHAT_KEY) || "null");

function persist(message = "Cambios guardados") {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(state));
    syncOcean();
    if (message) toast(message);
  } catch (error) {
    toast("No pudimos guardar este cambio en el navegador");
    console.error(error);
  }
}

function esc(value = "") {
  return String(value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[char]);
}

function slug(value = "") { return String(value).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""); }

function safeUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch { return ""; }
}

function domain(value) {
  try { return new URL(value).hostname.replace(/^www\./, ""); } catch { return value; }
}

function formatDate(value, short = false) {
  if (!value) return "Sin fecha";
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  return new Intl.DateTimeFormat("es-CR", short ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function isDone(task) { return task.status === "Listo"; }
// Fecha local: con la hora UTC, en Costa Rica "hoy" saltaba a mañana desde las 6 p. m.
function todayIso() { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function isOverdue(task) { return Boolean(task.dueDate && task.dueDate < todayIso() && !isDone(task)); }
function isToday(task) { return task.dueDate === todayIso() && !isDone(task); }
function isUpcoming(task) { return Boolean(task.dueDate && task.dueDate > todayIso() && !isDone(task)); }

function allLinks() {
  return state.folders.flatMap((folder) => folder.subfolders.flatMap((subfolder) => subfolder.links.map((link, index) => ({ ...link, folderId: folder.id, folderName: folder.name, subfolderId: subfolder.id, subfolderName: subfolder.name, order: index }))));
}

function findFolder(id) { return state.folders.find((folder) => folder.id === id); }
function findSubfolder(folderId, subfolderId) { return findFolder(folderId)?.subfolders.find((subfolder) => subfolder.id === subfolderId); }
function findTask(id) { return state.tasks.find((task) => task.id === id); }
function findContentItem(id) { return state.contentItems.find((item) => item.id === id); }
function findClientLink(id) { return (state.clientLinks || []).find((link) => link.id === id); }
function clientLinksFor(clientKey) { return (state.clientLinks || []).filter((link) => link.clientKey === clientKey); }
function isCirculosOcean() { return state.templateKey === "circulos333"; }
function isAvvoOcean() { return state.templateKey === "avvo"; }
function avvoContentClients() { return Array.isArray(state.contentClients) && state.contentClients.length ? state.contentClients : AVVO_CONTENT_CLIENTS; }
function avvoLibraryClients() { return [...avvoContentClients(), AVVO_ARCHIVE]; }
function currentLibraryClient() { return avvoLibraryClients().find((client) => client.key === ui.contentClient) || avvoContentClients()[0]; }
function clientColors(client) { return `--client:${esc(client.color || "#4e4bf7")};--client-ink:${esc(client.ink || "#ffffff")}`; }
function clientStock(client) { return window.OrdyStock.stockSummary(clientCreatives(client.key), { today: todayIso(), perWeek: state.clientPlans?.[client.key]?.perWeek }); }
function weeksLabel(stock) { return stock.weeks ? `${stock.weeks} ${stock.weeks === 1 ? "semana" : "semanas"}` : "Sin stock"; }
function currentContentClient() { return avvoContentClients().find((client) => client.key === ui.contentClient) || avvoContentClients()[0]; }
function memberNames() { return state.team.map((member) => member.name).filter(Boolean); }

function personOptions(selected = "") {
  const names = memberNames();
  return `<option value="">Sin asignar</option>${names.map((name) => `<option value="${esc(name)}" ${selected === name ? "selected" : ""}>${esc(name)}</option>`).join("")}`;
}

const THEME_KEYS = ["primary", "secondary", "surface", "panel", "sidebar", "sidebarInk", "ink"];
const DERIVED_THEME_VARS = ["--surface-soft", "--field-bg", "--muted", "--ink-panel", "--muted-panel", "--ink-wash", "--muted-wash", "--line", "--line-strong", "--on-primary", "--on-accent", "--primary-soft", "--primary-ink"];

function setThemeVars(node, tokens) {
  Object.entries(tokens).forEach(([name, value]) => node.style.setProperty(name, value));
}

// Vista previa de la página de Apariencia: usa los mismos cálculos que el océano real.
function applyThemePreview(theme) {
  const preview = document.querySelector(".theme-preview");
  if (!preview || !window.OrdyContrast) return;
  const t = window.OrdyContrast.themeTokens(theme);
  const cardInk = window.OrdyContrast.readableOn([theme.sidebar, window.OrdyContrast.mix(theme.sidebar, theme.primary, 0.3)], t["--sidebar-ink"]);
  setThemeVars(preview, {
    "--preview-bg": theme.surface,
    "--preview-panel": theme.panel,
    "--preview-sidebar": theme.sidebar,
    "--preview-sidebar-ink": t["--sidebar-ink"],
    "--preview-ink": t["--ink-panel"],
    "--preview-primary": theme.primary,
    "--preview-on-primary": t["--on-primary"],
    "--preview-card-ink": cardInk,
  });
}

function applyTheme(override) {
  const rootStyle = document.documentElement.style;
  const custom = Boolean(override) || sessionActive;
  const theme = override || (sessionActive ? { ...ORDY_THEME, ...state.settings } : ORDY_THEME);
  if (custom && window.OrdyContrast) {
    // Los textos se eligen solos: si un fondo es oscuro, el texto encima se vuelve claro (y al revés).
    setThemeVars(document.documentElement, window.OrdyContrast.themeTokens(theme));
  } else {
    DERIVED_THEME_VARS.forEach((name) => rootStyle.removeProperty(name));
    rootStyle.setProperty("--primary", theme.primary);
    rootStyle.setProperty("--secondary", theme.secondary);
    rootStyle.setProperty("--wash", theme.surface);
    rootStyle.setProperty("--surface", theme.panel);
    rootStyle.setProperty("--sidebar", theme.sidebar);
    rootStyle.setProperty("--sidebar-ink", theme.sidebarInk);
    rootStyle.setProperty("--ink", theme.ink);
    rootStyle.setProperty("--ink-2", theme.ink);
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme.primary);
  if (custom) applyThemePreview(theme);
}

function themeFromForm(form) {
  const base = { ...ORDY_THEME, ...state.settings };
  return THEME_KEYS.reduce((theme, key) => {
    const input = form?.elements?.[key];
    theme[key] = input?.value || base[key];
    return theme;
  }, {});
}

function toast(message) {
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  toastRoot.appendChild(node);
  setTimeout(() => node.remove(), 2600);
}

function openModal(content, small = false) {
  document.body.classList.add("modal-open");
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="close-modal"><section class="modal ${small ? "modal-small" : ""}" role="dialog" aria-modal="true" aria-labelledby="modal-title" data-modal-panel>${content}</section></div>`;
  requestAnimationFrame(() => modalRoot.querySelector("input, select, textarea, button")?.focus());
}

function closeModal() {
  document.body.classList.remove("modal-open");
  modalRoot.innerHTML = "";
  if (location.pathname === "/" && location.hash === "#pedir") {
    history.replaceState(null, "", `${location.pathname}${location.search}`);
  }
}

function modalHeader(title, copy = "") {
  return `<header class="modal-head"><div><h2 id="modal-title">${esc(title)}</h2>${copy ? `<p>${esc(copy)}</p>` : ""}</div><button class="btn btn-icon" type="button" data-action="close-modal" aria-label="Cerrar">×</button></header>`;
}

function render() {
  applyTheme();
  if (location.pathname.startsWith("/admin")) renderAdmin();
  else if (location.pathname.startsWith("/reset")) renderResetPassword();
  else if (sessionActive) { renderWorkspace(); applyThemePreview({ ...ORDY_THEME, ...state.settings }); }
  else renderLanding();
}

function renderLanding() {
  app.innerHTML = `
    <main class="public-shell">
      <nav class="public-nav" aria-label="Navegación principal">
        <a class="brand" href="#inicio" aria-label="Ordy, inicio"><img class="brand-logo" src="${ORDY_ASSETS.logo}" alt="Ordy — orden y plan" /></a>
        <div class="nav-actions"><button class="btn btn-quiet" data-action="open-request">Pedir mi espacio</button></div>
      </nav>
      <section class="entry-hero" id="inicio">
        <div class="entry-copy">
          <span class="eyebrow">Un espacio hecho a tu medida</span>
          <h1>Tu propio <span class="gradient-text">océano.</span></h1>
          <p>Personal o empresarial: reuní clientes, proyectos, documentos, pagos, tareas y todo lo que hoy vive regado.</p>
          <div class="ocean-examples"><span>Clientes</span><span>Proyectos</span><span>Finanzas</span><span>Vida personal</span></div>
          <div class="depth-scale" aria-label="De herramientas para empezar a un océano hecho a tu medida">
            <div><b>1 m</b><span>Herramientas para empezar</span></div>
            <i aria-hidden="true">→</i>
            <div><b>200 m</b><span>Tu océano, conectado y a tu medida</span></div>
          </div>
          <img class="entry-ordy" src="/assets/ordy/laptop.png" alt="Ordy trabajando en su escritorio digital" />
        </div>
        <article class="entry-card" aria-label="Acceso a Ordy">
          ${clientServiceUnavailable ? `
            <span class="entry-kicker">Estado de Ordy</span>
            <h2>Estamos reconectando tu espacio</h2>
            <p>Tu cuenta y tu contraseña siguen bien. En este momento Ordy no puede consultar los espacios, así que no necesitás cambiar tus datos de acceso.</p>
            <div class="connection-note" role="status">
              <img src="${ORDY_ASSETS.avatar}" alt="" />
              <div><b>Es una falla de conexión general</b><span>Afecta también a administración; no es un problema de tu usuario.</span></div>
            </div>
            <button class="btn btn-primary request-wide" data-action="refresh-service">Comprobar conexión</button>
            <button class="text-link forgot-link" data-action="open-chat">Avisarle a la creadora</button>
          ` : `
            <span class="entry-kicker">Bienvenido a Ordy</span>
            <h2>Entrá a tu océano</h2>
            <p>Ingresá con tu correo y la contraseña que vos elegiste.</p>
            ${savedAccountsMarkup()}
            <form data-form="login" class="entry-form">
              <label>Correo<input class="field" name="username" type="email" autocomplete="username" required placeholder="tu@correo.com" /></label>
              <label>Contraseña<input class="field" name="password" type="password" autocomplete="current-password" required placeholder="••••••••" /></label>
              <button class="btn btn-primary" type="submit">Ingresar</button>
            </form>
            <button class="text-link forgot-link" data-action="forgot-password">¿Necesitás restablecer tu contraseña?</button>
            <div class="entry-divider"><span>¿Todavía no tenés un océano?</span></div>
            <button class="btn btn-quiet request-wide" data-action="open-request">Pedir mi espacio</button>
            <a class="admin-link" href="/admin">Administración Ordy →</a>
          `}
        </article>
      </section>
      <section class="ocean-grid" aria-label="Todo lo que podés ordenar con Ordy">
        ${spaceTypes.slice(0, 6).map(([icon, title, copy]) => `<button class="space-card" data-action="space-choice" data-space="${esc(title)}"><span class="card-icon card-icon-${icon}" aria-hidden="true"></span><h3>${esc(title)}</h3><p>${esc(copy)}</p></button>`).join("")}
      </section>
      <section class="public-story">
        <div class="story-inner">
          <div>
            <span class="story-kicker">Sin palabras complicadas</span>
            <h2>No necesitás saber qué es un CRM.</h2>
            <p>Solo necesitás saber qué querés ordenar. Ordy transforma ese desorden en un océano propio, con las secciones y herramientas que sí tienen sentido para vos.</p>
          </div>
          <div class="principle-list">
            <article class="principle"><span>✦</span><div><b>Personalizado hacia afuera</b><span>Tu espacio se adapta a tu manera real de trabajar.</span></div></article>
            <article class="principle"><span>▦</span><div><b>Modular por dentro</b><span>Biblioteca, tareas y recursos crecen sin empezar de nuevo.</span></div></article>
            <article class="principle"><span>◡</span><div><b>Menos carga mental</b><span>Cada módulo existe para evitar búsquedas, olvidos y repetición.</span></div></article>
          </div>
        </div>
      </section>
      <section class="public-cta">
        <img class="cta-ordy" src="/assets/ordy/celebra.png" alt="" aria-hidden="true" />
        <h2>Contanos qué necesitás ordenar.</h2>
        <p>Te ayudamos a convertirlo en un espacio claro, útil y tuyo.</p>
        <button class="btn btn-primary" data-action="open-request">Pedir mi espacio</button>
      </section>
      <button class="human-chat-launcher" data-action="open-chat" aria-label="Conversar con la creadora de Ordy">
        <img src="${ORDY_ASSETS.avatar}" alt="" /><span><b>¿Tenés alguna consulta?</b><small>No soy una IA. Soy la creadora de Ordy.</small></span><i>Chatear</i>
      </button>
    </main>`;
}

function navButton(view, label) {
  return `<button class="${ui.view === view ? "active" : ""}" data-action="set-view" data-view="${view}"><span class="nav-glyph nav-glyph-${view}" aria-hidden="true"></span><span>${label}</span></button>`;
}

function workspaceNavButtons() {
  return `${moduleEnabled("agenda") ? `<a class="btn btn-small" href="/agenda">Mi agenda</a>` : ""}${navButton("home", "Inicio")}${isAvvoOcean() ? navButton("stock", "Stock") + navButton("client", "Clientes") + navButton("creatives", "Creatividades") : ""}${moduleEnabled("content") ? navButton("calendar", "Calendario") : ""}${moduleEnabled("tasks") ? navButton("tasks", "Tareas") : ""}${moduleEnabled("team") ? navButton("team", "Equipo") : ""}${moduleEnabled("library") || isAvvoOcean() ? navButton("library", isAvvoOcean() ? "Links" : "Biblioteca") : ""}${moduleEnabled("quick") ? navButton("quick", "Accesos") : ""}${navButton("settings", "Apariencia")}`;
}

function setWorkspaceView(view, pushHistory = true) {
  const nextView = String(view || "home");
  if (pushHistory && nextView !== ui.view) history.pushState({ ordyView: nextView }, "");
  ui.view = nextView;
  ui.selectedFolderId = null;
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function goBackInWorkspace() {
  if (history.state?.ordyView) history.back();
  else setWorkspaceView("home", false);
}

function moduleEnabled(moduleKey) {
  return Array.isArray(state.modules) && state.modules.includes(moduleKey);
}

function renderWorkspace() {
  const s = state.settings;
  app.innerHTML = `
    <main class="workspace ${isCirculosOcean() ? "brand-circulos" : isAvvoOcean() ? "brand-avvo" : "brand-ordy"}">
      <aside class="sidebar">
        <div class="brand sidebar-brand"><img class="sidebar-logo" src="${ORDY_ASSETS.logo}" alt="Ordy — orden y plan" /></div>
        ${isCirculosOcean() ? `<div class="client-brand"><span>Espacio de</span><strong>Círculos 3:33</strong></div>` : isAvvoOcean() ? `<div class="client-brand"><span>Espacio de</span><strong>Avvo</strong></div>` : ""}
        <nav class="side-nav workspace-nav" aria-label="Navegación del espacio">
          ${workspaceNavButtons()}
        </nav>
        <div class="side-foot"><div class="pilot-badge"><b>Tu océano</b><br />Los cambios se guardan en tu cuenta.</div><button class="btn btn-small" data-action="open-accounts">Cambiar de cuenta</button><button class="btn btn-small" data-action="install-app">Instalar Ordy</button><button class="btn btn-small" data-action="logout">Cerrar sesión</button></div>
      </aside>
      <section class="workspace-main">
        <header class="workspace-top">
          <div class="mobile-workspace-tools">
            ${ui.view !== "home" ? `<button class="mobile-back" data-action="workspace-back">← Inicio</button>` : `<span class="mobile-current">Inicio</span>`}
            <details class="mobile-nav-menu"><summary>Secciones</summary><nav class="mobile-nav-list" aria-label="Secciones del espacio">${workspaceNavButtons()}<button data-action="open-accounts">Cambiar de cuenta</button></nav></details>
          </div>
          <div class="space-title"><span class="avatar"><img src="${esc(s.avatar || ORDY_ASSETS.avatar)}" alt="Ordy" /></span><div><h1>${esc(s.spaceName)}</h1><p>${esc(s.spacePhrase)}</p></div></div>
          <div class="top-controls"><span class="save-state">● Guardado en Ordy</span><button class="btn btn-quiet btn-small" data-action="quick-add">${isAvvoOcean() ? "＋ Creatividad" : "＋ Agregar"}</button></div>
        </header>
        <div class="content">${renderView()}</div>
      </section>
    </main>`;
}

function renderView() {
  if (ui.view === "library") return isAvvoOcean() ? renderAvvoLibrary() : renderLibrary();
  if (ui.view === "tasks") return renderTasks();
  if (ui.view === "calendar") return renderCalendar();
  if (ui.view === "creatives" && isAvvoOcean()) return renderAvvoCreatives();
  if (ui.view === "client" && isAvvoOcean()) return renderAvvoClient();
  if (ui.view === "stock" && isAvvoOcean()) return renderAvvoStock();
  if (ui.view === "team") return renderTeam();
  if (ui.view === "quick") return renderQuick();
  if (ui.view === "settings") return renderSettings();
  return renderHome();
}

function renderHome() {
  if (isCirculosOcean()) return renderCirculosHome();
  if (isAvvoOcean()) return renderAvvoHome();
  const links = allLinks();
  const openTasks = state.tasks.filter((task) => !isDone(task));
  const overdue = openTasks.filter(isOverdue);
  const upcoming = [...openTasks].filter((task) => task.dueDate).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5);
  const important = links.filter((link) => link.importance === "Alta");
  return `
    <header class="view-head"><div><h2>Hola, ${esc(state.settings.userName)}</h2><p>${esc(state.settings.welcome)}</p></div><div class="head-actions"><button class="btn btn-quiet btn-small" data-action="open-link-form">＋ Guardar link</button><button class="btn btn-primary btn-small" data-action="open-task-form">＋ Nueva tarea</button></div></header>
    <label class="ocean-search"><span>⌕</span><input type="search" data-action="global-search" placeholder="¿Qué querés ordenar hoy? Buscá un link, cliente, proyecto o tarea…" aria-label="Buscar en todo el espacio" /></label>
    <section class="stat-grid" aria-label="Resumen del espacio">
      ${statCard("library", "CARPETAS", state.folders.length, `${links.length} links organizados`)}
      ${statCard("tasks", "TAREAS ABIERTAS", openTasks.length, `${state.tasks.filter(isDone).length} ya están listas`)}
      ${statCard("alert", "VENCIDAS", overdue.length, overdue.length ? "Necesitan una decisión" : "Tu océano está al día")}
      ${statCard("quick", "ACCESOS RÁPIDOS", important.length, "Links de importancia alta")}
    </section>
    <section class="home-grid">
      <article class="panel"><header class="panel-head"><h3>Próximas acciones</h3><button class="text-link" data-action="set-view" data-view="tasks">Ver todas →</button></header>${upcoming.length ? `<div class="next-list">${upcoming.map(renderNextTask).join("")}</div>` : emptyState("✓", "No hay tareas pendientes", "Podés respirar o crear tu próxima acción.")}</article>
      <article class="panel"><header class="panel-head"><h3>Carpetas a mano</h3><button class="text-link" data-action="set-view" data-view="library">Abrir biblioteca →</button></header>${state.folders.length ? `<div class="folder-mini-grid">${state.folders.slice(0, 6).map(renderMiniFolder).join("")}</div>` : emptyState("▣", "Tu biblioteca está vacía", "Creá la primera carpeta de tu océano.")}</article>
    </section>
    <div class="ocean-note"><b>Primero ordenamos nuestro océano.</b><span>Cada cambio que hagás acá nos ayuda a convertir Espacios Ordy en una herramienta que acompañe el trabajo real.</span></div>`;
}

function contentTypeLabel(type) {
  return type === "newsletter" ? "Newsletter" : "Publicación";
}

function renderCirculosHome() {
  const openTasks = state.tasks.filter((task) => !isDone(task));
  const upcomingContent = [...state.contentItems].filter((item) => item.date >= todayIso()).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  const newsletters = state.contentItems.filter((item) => item.type === "newsletter").length;
  const social = state.contentItems.filter((item) => item.type === "social").length;
  return `
    <section class="circulos-hero">
      <div class="circulos-hero-copy"><span class="circulos-kicker">CALENDARIO EDITORIAL</span><h2>Círculos 3:33</h2><p>${esc(state.settings.welcome)}</p><div class="head-actions"><button class="btn btn-quiet btn-small" data-action="open-social-form">＋ Publicación</button><button class="btn btn-primary btn-small" data-action="open-newsletter-form">＋ Newsletter</button></div></div>
      <div class="circulos-ordy"><img src="${ORDY_ASSETS.notes}" alt="Ordy tomando notas" /><span>Ordy acompaña el orden; Círculos conserva su identidad.</span></div>
    </section>
    <section class="stat-grid" aria-label="Resumen de Círculos 3:33">
      ${statCard("calendar", "CALENDARIO", state.contentItems.length, `${social} publicaciones · ${newsletters} newsletters`)}
      ${statCard("tasks", "TAREAS ABIERTAS", openTasks.length, `${state.tasks.filter(isDone).length} ya están listas`)}
      ${statCard("team", "INTEGRANTES", state.team.length, "Responsabilidades visibles")}
      ${statCard("library", "BIBLIOTECA", allLinks().length, "Links y materiales a mano")}
    </section>
    <section class="home-grid">
      <article class="panel"><header class="panel-head"><h3>Próximo en el calendario</h3><button class="text-link" data-action="set-view" data-view="calendar">Ver calendario →</button></header>${upcomingContent.length ? `<div class="content-agenda">${upcomingContent.map((item) => `<button data-action="edit-content-item" data-id="${item.id}"><span class="content-type type-${item.type}">${contentTypeLabel(item.type)}</span><div><b>${esc(item.title)}</b><small>${formatDate(item.date, true)} · ${esc(item.responsible || "Sin asignar")}</small></div><i>›</i></button>`).join("")}</div>` : emptyState(ORDY_ASSETS.notes, "El calendario está vacío", "Creá la primera publicación o newsletter.", `<button class="btn btn-primary btn-small" data-action="open-social-form">Crear contenido</button>`)}</article>
      <article class="panel"><header class="panel-head"><h3>Tareas por integrante</h3><button class="text-link" data-action="show-tasks-by-person">Ver tareas →</button></header><div class="people-workload">${state.team.map((member) => { const count = openTasks.filter((task) => task.assignee === member.name).length; return `<button data-action="filter-person-tasks" data-person="${esc(member.name)}"><span>${esc(member.name.slice(0, 1).toUpperCase())}</span><div><b>${esc(member.name)}</b><small>${count} ${count === 1 ? "tarea abierta" : "tareas abiertas"}</small></div><strong>${count}</strong></button>`; }).join("")}</div></article>
    </section>`;
}

function renderAvvoHome() {
  const clients = avvoContentClients();
  const upcoming = [...state.contentItems]
    .filter((item) => item.date >= todayIso())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 6);
  return `
    <section class="avvo-hero">
      <div><span class="entry-kicker">CRONOGRAMA DE CONTENIDO</span><h2>Océano Avvo</h2><p>${esc(state.settings.welcome)}</p></div>
      <button class="btn btn-primary" data-action="open-social-form">＋ Nueva creatividad</button>
    </section>
    <section class="stat-grid avvo-creative-stats" aria-label="Estado de las creatividades">${(() => {
      const social = state.contentItems.filter((item) => item.type === "social");
      const count = (status) => social.filter((item) => creativeStatus(item) === status).length;
      return `<button data-action="open-creatives-filter" data-filter="pendiente">${statCard("tasks", "POR DISEÑAR", count("pendiente"), "Sin link de Canva todavía")}</button><button data-action="open-creatives-filter" data-filter="lista">${statCard("alert", "LISTAS PARA PROGRAMAR", count("lista"), "Con Canva, falta la fecha")}</button><button data-action="open-creatives-filter" data-filter="programada">${statCard("calendar", "PROGRAMADAS", count("programada"), "Ya están en el calendario")}</button>`;
    })()}</section>
    <header class="view-head avvo-folder-head"><div><h2>Clientes</h2><p>Abrí un cliente para ver su stock, sus próximas publicaciones y sus links.</p></div><div class="head-actions"><button class="btn btn-quiet btn-small" data-action="set-view" data-view="stock">Ver todo el stock</button></div></header>
    <section class="avvo-client-grid">${clients.map((client) => {
      const stock = clientStock(client);
      const next = clientCreatives(client.key).filter((item) => item.date && item.date >= todayIso()).sort((x, y) => x.date.localeCompare(y.date))[0];
      return `<button class="avvo-client-card" style="${clientColors(client)}" data-action="open-client-home" data-client="${esc(client.key)}"><span>${esc(client.name.slice(0, 1).toUpperCase())}</span><div><h3>${esc(client.name)}</h3><p>${next ? `Próxima: ${formatDate(next.date, true)}` : "Sin publicaciones próximas"} · ${clientLinksFor(client.key).length} links</p><b class="stock-pill level-${stock.level}">${stock.weeks ? `Stock para ${weeksLabel(stock)}` : "Sin stock"}</b></div><i>›</i></button>`;
    }).join("")}</section>
    <section class="panel avvo-upcoming"><header class="panel-head"><h3>Próximas publicaciones</h3><button class="text-link" data-action="set-view" data-view="calendar">Ver calendario →</button></header>${upcoming.length ? `<div class="content-agenda">${upcoming.map((item) => { const client = clients.find((entry) => entry.key === (item.clientKey || "avvo")); return `<button data-action="edit-content-item" data-id="${item.id}"><span class="content-type type-social">${esc(client?.name || "Avvo")}</span><div><b>${esc(item.title)}</b><small>${formatDate(item.date, true)}</small></div><i>›</i></button>`; }).join("")}</div>` : emptyState(ORDY_ASSETS.notes, "El calendario está vacío", "Abrí una carpeta y creá la primera publicación.")}</section>`;
}

function statCard(icon, label, value, copy) {
  return `<article class="stat-card"><div class="stat-top"><small>${esc(label)}</small><span class="stat-icon stat-icon-${esc(icon)}" aria-hidden="true"></span></div><strong>${value}</strong><span>${esc(copy)}</span></article>`;
}

function renderNextTask(task) {
  const day = new Date(`${task.dueDate}T12:00:00`);
  const dayName = isToday(task) ? "HOY" : new Intl.DateTimeFormat("es-CR", { weekday: "short" }).format(day).toUpperCase().replace(".", "");
  const dayNumber = day.getDate();
  return `<div class="next-item"><span class="next-date">${dayName}<br>${dayNumber}</span><div><b>${esc(task.title)}</b><span>${esc(task.assignee || task.project)} · Energía ${esc(task.energy.toLowerCase())}</span></div><button class="btn btn-icon" data-action="edit-task" data-id="${task.id}" aria-label="Editar ${esc(task.title)}">›</button></div>`;
}

function renderMiniFolder(folder) {
  const count = folder.subfolders.reduce((sum, sub) => sum + sub.links.length, 0);
  return `<button class="folder-mini" data-action="open-folder" data-id="${folder.id}"><span style="color:${folder.color}">${esc(folder.icon)}</span><b>${esc(folder.name)}</b><small>${folder.subfolders.length} secciones · ${count} links</small></button>`;
}

function emptyState(icon, title, copy, action = "") {
  const visual = String(icon).endsWith(".png") ? `<img class="empty-ordy" src="${esc(icon)}" alt="Ordy" />` : `<span class="empty-icon">${icon}</span>`;
  return `<div class="empty-state">${visual}<strong>${esc(title)}</strong><span>${esc(copy)}</span>${action}</div>`;
}

function renderLibrary() {
  const selected = ui.selectedFolderId ? findFolder(ui.selectedFolderId) : null;
  return `
    <header class="view-head"><div><h2>Biblioteca</h2><p>Tu escritorio de carpetas, subcarpetas y accesos importantes.</p></div><div class="head-actions"><button class="btn btn-quiet btn-small" data-action="open-link-form">＋ Guardar link</button><button class="btn btn-primary btn-small" data-action="open-folder-form">＋ Nueva carpeta</button></div></header>
    <div class="toolbar"><div class="toolbar-search"><input type="search" value="${esc(ui.libraryQuery)}" data-action="library-search" placeholder="Buscar por título, carpeta, sección o nota…" aria-label="Buscar en la biblioteca" /></div><select data-action="library-sort" aria-label="Ordenar links"><option value="manual" ${ui.librarySort === "manual" ? "selected" : ""}>Orden manual</option><option value="importance" ${ui.librarySort === "importance" ? "selected" : ""}>Importancia</option><option value="created" ${ui.librarySort === "created" ? "selected" : ""}>Más recientes</option></select></div>
    ${selected ? renderFolderDetail(selected) : renderFolderGrid()}`;
}

function folderMatches(folder, query) {
  if (!query) return true;
  const haystack = [folder.name, ...folder.subfolders.flatMap((sub) => [sub.name, ...sub.links.flatMap((link) => [link.title, link.note, link.url])])].join(" ").toLowerCase();
  return haystack.includes(query.toLowerCase());
}

function renderFolderGrid() {
  const folders = state.folders.filter((folder) => folderMatches(folder, ui.libraryQuery));
  if (!folders.length) return emptyState("⌕", "No encontramos esa carpeta", "Probá con otro nombre, cliente o nota.");
  return `<section class="folder-grid">${folders.map((folder) => {
    const linkCount = folder.subfolders.reduce((sum, sub) => sum + sub.links.length, 0);
    return `<article class="folder-card" style="--folder-color:${folder.color}"><button class="folder-open" data-action="open-folder" data-id="${folder.id}"><span class="folder-symbol">${esc(folder.icon)}</span><h3>${esc(folder.name)}</h3><span class="folder-meta">${folder.subfolders.length} subcarpetas · ${linkCount} links</span></button><div class="folder-actions"><button class="btn btn-icon" data-action="edit-folder" data-id="${folder.id}" aria-label="Editar ${esc(folder.name)}">✎</button><button class="btn btn-icon" data-action="delete-folder" data-id="${folder.id}" aria-label="Eliminar ${esc(folder.name)}">×</button></div></article>`;
  }).join("")}</section>`;
}

function sortLinks(links) {
  const copy = [...links];
  if (ui.librarySort === "importance") return copy.sort((a, b) => IMPORTANCE.indexOf(b.importance) - IMPORTANCE.indexOf(a.importance));
  if (ui.librarySort === "created") return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return copy;
}

function linkMatches(link, query) {
  if (!query) return true;
  return [link.title, link.note, link.url].join(" ").toLowerCase().includes(query.toLowerCase());
}

function renderFolderDetail(folder) {
  const totalLinks = folder.subfolders.reduce((sum, sub) => sum + sub.links.length, 0);
  return `<div class="breadcrumb"><button data-action="close-folder">Biblioteca</button><span>›</span><b>${esc(folder.name)}</b></div>
    <section class="folder-detail-head"><div class="folder-detail-title"><span class="folder-symbol" style="--folder-color:${folder.color}">${esc(folder.icon)}</span><div><h3>${esc(folder.name)}</h3><p>${folder.subfolders.length} subcarpetas · ${totalLinks} links guardados</p></div></div><div class="inline-actions"><button class="btn btn-quiet btn-small" data-action="edit-folder" data-id="${folder.id}">Editar carpeta</button><button class="btn btn-primary btn-small" data-action="open-subfolder-form" data-folder-id="${folder.id}">＋ Subcarpeta</button></div></section>
    <section class="subfolder-list">${folder.subfolders.length ? folder.subfolders.map((sub) => renderSubfolder(folder, sub)).join("") : emptyState("▧", "Esta carpeta todavía no tiene secciones", "Creá una subcarpeta para empezar a guardar links.", `<button class="btn btn-primary btn-small" data-action="open-subfolder-form" data-folder-id="${folder.id}">Crear subcarpeta</button>`)}</section>`;
}

function renderSubfolder(folder, subfolder) {
  const links = sortLinks(subfolder.links.filter((link) => linkMatches(link, ui.libraryQuery)));
  return `<article class="subfolder"><header class="subfolder-head"><div class="subfolder-title"><span>▧</span><h4>${esc(subfolder.name)}</h4><span>${subfolder.links.length} links</span></div><div class="inline-actions"><button class="btn btn-icon" data-action="open-link-form" data-folder-id="${folder.id}" data-subfolder-id="${subfolder.id}" aria-label="Agregar link">＋</button><button class="btn btn-icon" data-action="edit-subfolder" data-folder-id="${folder.id}" data-subfolder-id="${subfolder.id}" aria-label="Editar subcarpeta">✎</button><button class="btn btn-icon" data-action="delete-subfolder" data-folder-id="${folder.id}" data-subfolder-id="${subfolder.id}" aria-label="Eliminar subcarpeta">×</button></div></header>${links.length ? `<div class="link-grid">${links.map((link) => renderLinkCard(folder, subfolder, link)).join("")}</div>` : `<div class="empty-inline">${ui.libraryQuery ? "No hay links que coincidan con la búsqueda." : "Todavía no hay links acá. Usá + para guardar el primero."}</div>`}</article>`;
}

function renderLinkCard(folder, subfolder, link) {
  const index = subfolder.links.findIndex((item) => item.id === link.id);
  return `<article class="link-card"><div class="link-top"><div style="min-width:0"><h5>${esc(link.title)}</h5><div class="url-line">${esc(domain(link.url))}</div></div><span class="importance importance-${slug(link.importance)}">● ${esc(link.importance)}</span></div><p class="link-note">${esc(link.note || "Sin nota")}</p><div class="link-foot"><span class="link-date">Editado ${formatDate(link.updatedAt)}</span><div class="inline-actions">${ui.librarySort === "manual" ? `<button class="btn btn-icon" data-action="move-link" data-folder-id="${folder.id}" data-subfolder-id="${subfolder.id}" data-id="${link.id}" data-direction="up" aria-label="Mover arriba" ${index === 0 ? "disabled" : ""}>↑</button><button class="btn btn-icon" data-action="move-link" data-folder-id="${folder.id}" data-subfolder-id="${subfolder.id}" data-id="${link.id}" data-direction="down" aria-label="Mover abajo" ${index === subfolder.links.length - 1 ? "disabled" : ""}>↓</button>` : ""}<a class="btn btn-icon" href="${esc(link.url)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir ${esc(link.title)}">↗</a><button class="btn btn-icon" data-action="edit-link" data-folder-id="${folder.id}" data-subfolder-id="${subfolder.id}" data-id="${link.id}" aria-label="Editar ${esc(link.title)}">✎</button><button class="btn btn-icon" data-action="delete-link" data-folder-id="${folder.id}" data-subfolder-id="${subfolder.id}" data-id="${link.id}" aria-label="Eliminar ${esc(link.title)}">×</button></div></div></article>`;
}

function clientCreatives(clientKey) {
  return state.contentItems.filter((item) => item.type === "social" && (item.clientKey || "avvo") === clientKey);
}

function renderCreativeCard(item) {
  const status = creativeStatus(item);
  const canva = item.assetUrl
    ? `<a class="btn btn-quiet btn-small" href="${esc(item.assetUrl)}" target="_blank" rel="noopener noreferrer">Abrir Canva ↗</a><button class="btn btn-icon" data-action="creative-canva" data-id="${item.id}" aria-label="Cambiar link de Canva">✎</button>`
    : `<button class="btn btn-primary btn-small" data-action="creative-canva" data-id="${item.id}">＋ Link de Canva</button>`;
  const date = item.date
    ? `<button class="creative-date" data-action="creative-schedule" data-id="${item.id}" aria-label="Cambiar fecha">${formatDate(item.date, true)} ✎</button>`
    : `<button class="btn btn-quiet btn-small" data-action="creative-schedule" data-id="${item.id}">Poner fecha</button>`;
  const deck = creativeSlides(item);
  const summary = deck.cover || deck.slides.length ? `${deck.format ? `<small class="creative-format">${deck.format} láminas</small>` : ""}${deck.cover && deck.cover.replace(/\s+/g, " ").slice(0, 90) !== item.title ? `<p>${esc(deck.cover)}</p>` : ""}` : item.copy ? `<p>${esc(item.copy)}</p>` : "";
  return `<article class="creative-card status-${status}"><button class="creative-open" data-action="edit-content-item" data-id="${item.id}"><span class="creative-status">${CREATIVE_STATUS[status]}${item.designed && !item.assetUrl && !item.date ? " · ya hecha" : ""}</span><h4>${esc(item.title)}</h4>${summary}</button><footer><div class="inline-actions">${canva}</div>${date}</footer></article>`;
}

function renderAvvoCreatives() {
  const client = currentContentClient();
  const all = clientCreatives(client.key);
  const counts = { all: all.length, pendiente: 0, lista: 0, programada: 0 };
  all.forEach((item) => { counts[creativeStatus(item)] += 1; });
  const filter = ui.creativeFilter in counts ? ui.creativeFilter : "all";
  const visible = all.filter((item) => filter === "all" || creativeStatus(item) === filter)
    .sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999") || String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  const known = AVVO_CREATIVE_TYPES.map(([key]) => key);
  const columns = [...AVVO_CREATIVE_TYPES, ...(visible.some((item) => !known.includes(item.category)) ? [["sin-tipo", "Sin tipo"]] : [])];
  const filters = [["all", "Todas"], ["pendiente", "Por diseñar"], ["lista", "Listas para programar"], ["programada", "Programadas"]];
  return `
    <header class="view-head"><div><h2>Creatividades de ${esc(client.name)}</h2><p>Las ideas llegan sin fecha. Diseño agrega el link de Canva y después se les pone fecha para que pasen al calendario.</p></div><div class="head-actions"><button class="btn btn-quiet btn-small" data-action="open-brief-import">Importar documento</button><button class="btn btn-primary btn-small" data-action="open-social-form">＋ Creatividad</button></div></header>
    ${avvoClientNav(client, "creatives")}
    <div class="segmented creative-filters" role="tablist" aria-label="Filtrar por estado">${filters.map(([key, label]) => `<button class="${filter === key ? "active" : ""}" data-action="creative-filter" data-filter="${key}">${label} <small>${counts[key]}</small></button>`).join("")}</div>
    ${all.length ? "" : `<div class="creative-hint"><img src="${ORDY_ASSETS.notes}" alt="" /><div><b>${esc(client.name)} todavía no tiene creatividades</b><span>Pegá el documento de diseño de carruseles con <b>Importar documento</b>, o usá el ＋ de cada columna. La fecha se pone después.</span></div></div>`}
    ${`<section class="creative-board">${columns.map(([key, label]) => { const items = visible.filter((item) => (known.includes(item.category) ? item.category : "sin-tipo") === key); return `<div class="creative-column cat-${key}"><header><h3>${esc(label)}</h3><span>${items.length}</span><button class="btn btn-icon" data-action="new-creative" data-category="${key}" aria-label="Agregar en ${esc(label)}">＋</button></header>${items.length ? items.map(renderCreativeCard).join("") : `<div class="empty-inline">Nada acá por ahora.</div>`}</div>`; }).join("")}</section>`}`;
}

// Mismas pestañas en las cuatro secciones: arriba el cliente, abajo qué parte del cliente.
function avvoClientNav(client, view) {
  const actions = { client: "open-client-home", creatives: "select-creatives-client", calendar: "select-content-client", library: "select-library-client" };
  const list = view === "library" ? avvoLibraryClients() : avvoContentClients();
  const sections = [["client", "Resumen"], ["creatives", "Creatividades"], ["calendar", "Calendario"], ["library", "Links"]];
  const badge = (item) => (view === "library" ? clientLinksFor(item.key).length : view === "creatives" ? clientCreatives(item.key).filter((creative) => !creative.date).length : 0);
  return `<nav class="avvo-client-tabs" aria-label="Elegir cliente">${list.map((item) => `<button class="${item.key === client.key ? "active" : ""}" style="${clientColors(item)}" data-action="${actions[view]}" data-client="${esc(item.key)}" ${item.key === client.key ? 'aria-current="true"' : ""}>${esc(item.name)}${badge(item) ? ` <small>${badge(item)}</small>` : ""}</button>`).join("")}</nav>
    ${client.key === AVVO_ARCHIVE.key ? "" : `<nav class="client-sections" aria-label="Secciones de ${esc(client.name)}">${sections.map(([key, label]) => `<button class="${key === view ? "active" : ""}" data-action="set-view" data-view="${key}" ${key === view ? 'aria-current="page"' : ""}>${label}</button>`).join("")}</nav>`}`;
}

function stockSentence(stock) {
  if (stock.weeks) return `Alcanza para ${weeksLabel(stock)}, hasta el ${formatDate(stock.coversUntil, true)}`;
  return stock.stock ? "No alcanza para una semana completa" : "No hay piezas diseñadas en reserva";
}

function creativeRow(item) {
  return `<button data-action="edit-content-item" data-id="${item.id}"><span class="brief-cat cat-${esc(item.category || "sin-tipo")}">${esc(creativeTypeLabel(item.category))}</span><div><b>${esc(item.title)}</b><small>${item.date ? formatDate(item.date, true) : "Sin fecha"}${item.assetUrl || item.designed ? "" : " · falta diseño"}</small></div><i>›</i></button>`;
}

function renderAvvoClient() {
  const client = currentContentClient();
  const stock = clientStock(client);
  const all = clientCreatives(client.key);
  const byDate = (a, b) => a.date.localeCompare(b.date);
  const upcoming = all.filter((item) => item.date && item.date >= todayIso()).sort(byDate).slice(0, 4);
  const toDesign = all.filter((item) => creativeStatus(item) === "pendiente").slice(0, 4);
  const nextReady = all.find((item) => creativeStatus(item) === "lista" && item.category === stock.nextType);
  const links = clientLinksFor(client.key).sort((a, b) => Number(Boolean(b.important)) - Number(Boolean(a.important))).slice(0, 6);
  const total = clientLinksFor(client.key).length;
  const types = [...AVVO_CREATIVE_TYPES, ...(stock.types["sin-tipo"] ? [["sin-tipo", "Sin tipo"]] : [])];
  return `
    ${avvoClientNav(client, "client")}
    <section class="client-hero level-${stock.level}" style="${clientColors(client)}"><span class="client-mark" aria-hidden="true">${esc(client.name.slice(0, 1).toUpperCase())}</span><div><h2>${esc(client.name)}</h2><p>${stockSentence(stock)}</p></div><div class="head-actions"><button class="btn btn-quiet btn-small" data-action="open-brief-import">Importar documento</button><button class="btn btn-primary btn-small" data-action="open-social-form">＋ Creatividad</button></div></section>
    <section class="client-grid">
      <article class="panel client-stock"><header class="panel-head"><h3>Stock</h3><label class="plan-select">Publica <select data-action="client-plan" data-client="${esc(client.key)}">${[1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${n === stock.perWeek ? "selected" : ""}>${n}</option>`).join("")}</select> por semana</label></header>
        <table class="stock-mini"><thead><tr><th scope="col">Tipo</th><th scope="col">Por diseñar</th><th scope="col">Listas</th><th scope="col">Con fecha</th></tr></thead><tbody>${types.map(([key, label]) => { const cell = stock.types[key]; return `<tr class="cat-${key}"><th scope="row">${esc(label)}</th><td>${cell.toDesign}</td><td>${cell.ready}</td><td>${cell.scheduled}</td></tr>`; }).join("")}</tbody></table>
        <div class="next-type"><div><small>Según el orden, sigue</small><b>${esc(creativeTypeLabel(stock.nextType))}</b><span>${nextReady ? esc(nextReady.title) : "No hay ninguna lista de este tipo"}</span></div>${nextReady ? `<button class="btn btn-primary btn-small" data-action="creative-schedule" data-id="${nextReady.id}">Poner fecha</button>` : `<button class="btn btn-quiet btn-small" data-action="new-creative" data-category="${stock.nextType}">Agregar</button>`}</div>
      </article>
      <article class="panel"><header class="panel-head"><h3>Links a mano</h3><button class="text-link" data-action="open-client-library" data-client="${esc(client.key)}">${total ? `Ver los ${total}` : "Abrir links"} →</button></header>${links.length ? `<ul class="link-rows">${links.map((link) => `<li><a href="${esc(link.url)}" target="_blank" rel="noopener noreferrer"><b>${esc(link.title)}</b><small>${esc(link.category)}</small></a></li>`).join("")}</ul><p class="form-hint">La estrella en Links decide cuáles aparecen primero acá.</p>` : emptyState("↗", "Todavía no hay links", "Guardá el Drive, el manual de marca y los Canva de este cliente.", `<button class="btn btn-quiet btn-small" data-action="open-client-library" data-client="${esc(client.key)}">Agregar links</button>`)}</article>
      <article class="panel"><header class="panel-head"><h3>Próximas publicaciones</h3><button class="text-link" data-action="open-content-client" data-client="${esc(client.key)}">Calendario →</button></header>${upcoming.length ? `<div class="content-agenda">${upcoming.map(creativeRow).join("")}</div>` : `<div class="empty-inline">No hay nada con fecha todavía.</div>`}</article>
      <article class="panel"><header class="panel-head"><h3>Por diseñar</h3><button class="text-link" data-action="open-creatives-filter" data-filter="pendiente" data-client="${esc(client.key)}">Ver todas →</button></header>${toDesign.length ? `<div class="content-agenda">${toDesign.map(creativeRow).join("")}</div>` : `<div class="empty-inline">Diseño está al día con este cliente.</div>`}</article>
    </section>`;
}

function avvoStockRows() {
  return avvoContentClients().map((client) => ({ client, stock: clientStock(client) })).sort((a, b) => a.stock.weeks - b.stock.weeks || b.stock.toDesign - a.stock.toDesign);
}

function renderAvvoStock() {
  const rows = avvoStockRows();
  const low = rows.filter((row) => row.stock.weeks < 1).length;
  return `
    <header class="view-head"><div><h2>Stock por cliente</h2><p>${low ? `${low} ${low === 1 ? "cliente no tiene" : "clientes no tienen"} stock para la próxima semana. Van primero.` : "Todos los clientes tienen al menos una semana cubierta."}</p></div><div class="head-actions"><button class="btn btn-quiet btn-small" data-action="copy-stock">Copiar resumen para WhatsApp</button><button class="btn btn-primary btn-small" data-action="open-brief-import">Importar documento</button></div></header>
    <section class="panel stock-shell"><table class="stock-table"><thead><tr><th scope="col">Cliente</th><th scope="col">Alcanza para</th>${AVVO_CREATIVE_TYPES.map(([, label]) => `<th scope="col">${label}</th>`).join("")}<th scope="col">Sigue</th></tr></thead><tbody>${rows.map(({ client, stock }) => `<tr style="${clientColors(client)}"><th scope="row"><button data-action="open-client-home" data-client="${esc(client.key)}"><span class="client-mark" aria-hidden="true">${esc(client.name.slice(0, 1))}</span>${esc(client.name)}</button></th><td data-label="Alcanza para"><b class="stock-pill level-${stock.level}">${weeksLabel(stock)}</b>${stock.coversUntil ? `<small>hasta ${formatDate(stock.coversUntil, true)}</small>` : ""}</td>${AVVO_CREATIVE_TYPES.map(([key, label]) => { const cell = stock.types[key]; const ready = cell.ready + cell.scheduled; return `<td data-label="${label}"><b class="${ready ? "" : "is-zero"}">${ready}</b>${cell.toDesign ? `<small>${cell.toDesign} por diseñar</small>` : ""}</td>`; }).join("")}<td data-label="Sigue">${esc(creativeTypeLabel(stock.nextType))}</td></tr>`).join("")}</tbody></table></section>
    <p class="form-hint">El número grande son piezas ya diseñadas que no se han publicado. Las fechas especiales no suman semanas. Cuántas publica cada cliente por semana se cambia en su resumen.</p>`;
}

function stockAsText() {
  return [`*Stock al ${formatDate(todayIso(), true)}*`, ...avvoStockRows().map(({ client, stock }) => {
    const pending = AVVO_CREATIVE_TYPES.filter(([key]) => stock.types[key].toDesign).map(([key, label]) => `${stock.types[key].toDesign} de ${label}`).join(", ");
    return `\n*${client.name}:* ${stock.weeks ? `alcanza para ${weeksLabel(stock)}` : "sin stock"}\n- Sigue: ${creativeTypeLabel(stock.nextType)}${pending ? `\n- Por diseñar: ${pending}` : ""}`;
  })].join("\n");
}

function renderUnscheduledTray(client) {
  const items = clientCreatives(client.key).filter((item) => !item.date);
  if (!items.length) return "";
  return `<section class="unscheduled-tray"><header><h3>Sin fecha <span>${items.length}</span></h3><button class="text-link" data-action="open-creatives-filter" data-filter="all" data-client="${esc(client.key)}">Ver todas →</button></header><div>${items.map((item) => `<article class="cat-${esc(item.category || "sin-tipo")}"><button class="unscheduled-open" data-action="edit-content-item" data-id="${item.id}"><b>${esc(creativeTypeLabel(item.category))}${item.assetUrl ? "" : " · falta Canva"}</b><span>${esc(item.title)}</span></button><button class="btn btn-primary btn-small" data-action="creative-schedule" data-id="${item.id}">Poner fecha</button></article>`).join("")}</div></section>`;
}

function openCreativeDetail(item) {
  const deck = creativeSlides(item);
  const status = creativeStatus(item);
  const client = avvoContentClients().find((entry) => entry.key === (item.clientKey || "avvo"));
  const slideBlock = (label, title, text, index) => `<article class="slide-block"><header><b>${esc(label)}</b><button class="btn btn-quiet btn-small" type="button" data-action="copy-slide" data-id="${item.id}" data-slide="${index}">Copiar</button></header>${title ? `<h4>${esc(title)}</h4>` : ""}${text ? `<p>${esc(text)}</p>` : ""}</article>`;
  const hasDeck = deck.cover || deck.slides.length;
  const slides = hasDeck
    ? `${deck.cover ? slideBlock("Portada", "", deck.cover, -1) : ""}${deck.slides.map((slide, index) => slideBlock(`Diapositiva ${slide.number || index + 1}`, slide.title, slide.text, index)).join("")}`
    : item.copy ? `<article class="slide-block"><header><b>Texto</b><button class="btn btn-quiet btn-small" type="button" data-action="copy-slide" data-id="${item.id}" data-slide="all">Copiar</button></header><p>${esc(item.copy)}</p></article>` : `<div class="empty-inline">Esta creatividad todavía no tiene texto.</div>`;
  openModal(`${modalHeader(item.title, `${client?.name || "Avvo"} · ${creativeTypeLabel(item.category)}${deck.format ? ` · ${deck.format} láminas` : ""}`)}<div class="modal-body creative-detail status-${status}">
    <div class="creative-detail-bar"><span class="creative-status">${CREATIVE_STATUS[status]}</span>
      ${item.assetUrl ? `<a class="btn btn-primary btn-small" href="${esc(item.assetUrl)}" target="_blank" rel="noopener noreferrer">Abrir Canva ↗</a><button class="btn btn-quiet btn-small" data-action="creative-canva" data-id="${item.id}">Cambiar link</button>` : `<button class="btn btn-primary btn-small" data-action="creative-canva" data-id="${item.id}">＋ Link de Canva</button>`}
      <button class="btn btn-quiet btn-small" data-action="creative-schedule" data-id="${item.id}">${item.date ? `Fecha: ${formatDate(item.date, true)}` : "Poner fecha"}</button>
      ${item.assetUrl ? "" : `<button class="btn btn-quiet btn-small" data-action="toggle-creative-done" data-id="${item.id}">${item.designed ? "Quitar “ya hecha”" : "Marcar como ya hecha"}</button>`}
    </div>
    <div class="slide-list">${slides}</div>
    <div class="modal-foot"><button class="btn btn-danger" type="button" data-action="delete-content-item" data-id="${item.id}">Eliminar</button><button class="btn btn-quiet" type="button" data-action="close-modal">Cerrar</button><button class="btn btn-primary" type="button" data-action="edit-creative-full" data-id="${item.id}">Editar</button></div>
  </div>`);
}

function copyCreativeSlide(item, which) {
  const deck = creativeSlides(item);
  let text = item.copy || "";
  if (which === "-1") text = deck.cover;
  else if (which !== "all") { const slide = deck.slides[Number(which)]; text = slide ? [slide.title, slide.text].filter(Boolean).join("\n\n") : ""; }
  if (!text) return;
  navigator.clipboard?.writeText(text).then(() => toast("Texto copiado"), () => toast("No se pudo copiar; seleccioná el texto a mano"));
}

// Acciones de creatividades: se usan desde las tarjetas y desde los modales.
function handleCreativeAction(action, trigger) {
  const item = trigger.dataset.id ? findContentItem(trigger.dataset.id) : null;
  if (action === "creative-unschedule") { unscheduleCreative(trigger.dataset.id); return; }
  if (!item) return;
  if (action === "creative-canva") openCreativeCanvaForm(item);
  if (action === "creative-schedule") openCreativeScheduleForm(item);
  if (action === "copy-slide") copyCreativeSlide(item, trigger.dataset.slide);
  if (action === "edit-creative-full") openSocialForm(item);
  if (action === "toggle-creative-done") { item.designed = !item.designed; item.updatedAt = nowIso(); persist(item.designed ? "Marcada como ya hecha" : "Volvió a por diseñar"); render(); openCreativeDetail(item); }
}

let pendingBrief = [];

function briefPreviewMarkup(text) {
  const clients = avvoContentClients();
  const fallback = currentContentClient();
  const existing = new Set(state.contentItems.map((item) => `${item.clientKey || "avvo"}|${window.OrdyBrief.normalize(item.title)}`));
  const parsed = window.OrdyBrief.parseCreativeBrief(text, { clients, defaultClient: fallback.key });
  pendingBrief = parsed.map((item) => ({ ...item, clientKey: item.clientKey || fallback.key, duplicate: existing.has(`${item.clientKey || fallback.key}|${window.OrdyBrief.normalize(item.title)}`) }));
  if (!text.trim()) return `<p class="form-hint">Cuando pegues el texto, acá vas a ver cómo se separan las creatividades antes de importarlas.</p>`;
  if (!pendingBrief.length) return `<div class="empty-inline">No encontramos carruseles. Revisá que el texto tenga “Portada” y “Diapositiva”.</div>`;
  const groups = clients.map((client) => [client, pendingBrief.filter((item) => item.clientKey === client.key)]).filter(([, items]) => items.length);
  const fresh = pendingBrief.filter((item) => !item.duplicate).length;
  return `<p class="brief-total"><b>${pendingBrief.length}</b> creatividades encontradas${fresh !== pendingBrief.length ? ` · ${pendingBrief.length - fresh} ya estaban y se van a saltar` : ""}.</p>${groups.map(([client, items]) => `<section class="brief-group"><h4>${esc(client.name)} <span>${items.length}</span></h4><ul>${items.map((item) => `<li class="${item.duplicate ? "is-duplicate" : ""}"><span class="brief-cat cat-${esc(item.category || "sin-tipo")}">${esc(creativeTypeLabel(item.category))}</span><span>${esc(item.title)}</span><small>${item.format} láminas${item.done ? " · ya hecha" : ""}${item.duplicate ? " · ya existe" : ""}</small></li>`).join("")}</ul></section>`).join("")}`;
}

function openBriefImport() {
  pendingBrief = [];
  openModal(`${modalHeader("Importar documento de carruseles", "Abrí el Word, seleccioná todo (Ctrl+A), copiá (Ctrl+C) y pegalo acá. Ordy separa cada carrusel por cliente y pilar.")}<form class="modal-body" data-form="brief-import"><div class="field-group"><label for="brief-text">Texto del documento</label><textarea class="field brief-text" id="brief-text" name="text" data-action="brief-preview" required placeholder="Cranium Clinic:&#10;Pilar 1. ¿Sabías qué?&#10;La apertura de la mandíbula&#10;Formato: 3 láminas&#10;Portada&#10;…"></textarea><p class="form-hint">Si un bloque no dice de qué cliente es, se asigna a ${esc(currentContentClient().name)}. Las marcadas “YA ESTÁ HECHO” entran como ya hechas.</p></div><div class="brief-preview" data-brief-preview>${briefPreviewMarkup("")}</div><div class="modal-foot"><button class="btn btn-quiet" type="button" data-action="close-modal">Cancelar</button><button class="btn btn-primary" type="submit">Importar</button></div></form>`);
}

function importBrief() {
  const fresh = pendingBrief.filter((item) => !item.duplicate);
  if (!fresh.length) { toast(pendingBrief.length ? "Esas creatividades ya estaban importadas" : "No encontramos carruseles en el texto"); return; }
  const now = nowIso();
  fresh.forEach((item) => state.contentItems.push({
    id: uid("content"), type: "social", title: item.title, date: "", channel: "", copy: window.OrdyBrief.creativeToText(item),
    assetUrl: "", responsible: "", clientKey: item.clientKey, category: item.category, designed: item.done, blocks: [], createdAt: now, updatedAt: now,
  }));
  const firstClient = fresh[0].clientKey;
  ui.contentClient = firstClient; ui.creativeFilter = "all"; ui.view = "creatives";
  persist(`${fresh.length} creatividades importadas`); closeModal(); render();
}

function openCreativeCanvaForm(item) {
  openModal(`${modalHeader("Link de Canva", item.title)}<form class="modal-body" data-form="creative-canva" data-id="${item.id}"><div class="field-group"><label for="creative-canva-url">Link del diseño en Canva</label><input class="field" id="creative-canva-url" name="assetUrl" required type="text" inputmode="url" value="${esc(item.assetUrl || "")}" placeholder="https://www.canva.com/design/…" /><p class="form-hint">Con el link, la creatividad queda lista para programar.</p></div><div class="modal-foot"><button class="btn btn-quiet" type="button" data-action="close-modal">Cancelar</button><button class="btn btn-primary" type="submit">Guardar link</button></div></form>`, true);
}

function openCreativeScheduleForm(item) {
  openModal(`${modalHeader(item.date ? "Cambiar fecha" : "Poner fecha", item.title)}<form class="modal-body" data-form="creative-schedule" data-id="${item.id}"><div class="field-group"><label for="creative-date">Fecha de publicación</label><input class="field" id="creative-date" name="date" type="date" required value="${esc(item.date || "")}" /><p class="form-hint">${item.assetUrl ? "Va a aparecer en el calendario de ese día." : "Todavía no tiene link de Canva; igual aparece en el calendario marcada como “falta Canva”."}</p></div><div class="modal-foot">${item.date ? `<button class="btn btn-quiet" type="button" data-action="creative-unschedule" data-id="${item.id}">Quitar fecha</button>` : `<button class="btn btn-quiet" type="button" data-action="close-modal">Cancelar</button>`}<button class="btn btn-primary" type="submit">Programar</button></div></form>`, true);
}

function saveCreativeCanva(form, data) {
  const item = findContentItem(form.dataset.id);
  const url = safeUrl(data.assetUrl);
  if (!item) return;
  if (!url) { toast("Ingresá un link válido de Canva"); return; }
  item.assetUrl = url; item.updatedAt = nowIso();
  persist(item.date ? "Link de Canva guardado" : "Lista para programar"); closeModal(); render();
}

function saveCreativeSchedule(form, data) {
  const item = findContentItem(form.dataset.id);
  if (!item || !data.date) return;
  item.date = data.date; item.updatedAt = nowIso();
  persist(`Programada para el ${formatDate(item.date, true)}`); closeModal(); render();
}

function unscheduleCreative(id) {
  const item = findContentItem(id);
  if (!item) return;
  item.date = ""; item.updatedAt = nowIso();
  persist("Volvió a creatividades sin fecha"); closeModal(); render();
}

function renderAvvoLibrary() {
  const client = currentLibraryClient();
  const query = ui.clientLinksQuery.trim().toLowerCase();
  const names = Object.fromEntries(avvoLibraryClients().map((item) => [item.key, item.name]));
  const all = query ? state.clientLinks : clientLinksFor(client.key);
  const toReview = clientLinksFor(client.key).filter((link) => link.review).length;
  const onlyReview = ui.clientLinksReview && toReview && !query;
  const links = all.filter((link) => (!query || [link.title, link.note, link.url, link.category, link.origin, names[link.clientKey]].join(" ").toLowerCase().includes(query)) && (!onlyReview || link.review));
  const groupOf = (link) => (query ? names[link.clientKey] || AVVO_ARCHIVE.name : client.key === AVVO_ARCHIVE.key ? link.origin || "Sin identificar" : link.important ? "Importantes" : CLIENT_LINK_CATEGORIES.includes(link.category) ? link.category : "Otro");
  const order = query ? avvoLibraryClients().map((item) => item.name) : client.key === AVVO_ARCHIVE.key ? [...new Set(links.map(groupOf))].sort((a, b) => a.localeCompare(b, "es")) : ["Importantes", ...CLIENT_LINK_CATEGORIES];
  const groups = order.map((name) => [name, links.filter((link) => groupOf(link) === name)]).filter(([, items]) => items.length);
  const addButton = `<button class="btn btn-primary btn-small" data-action="open-client-link-form">＋ Link</button>`;
  return `
    <header class="view-head"><div><h2>${client.key === AVVO_ARCHIVE.key ? "Otros links" : `Links de ${esc(client.name)}`}</h2><p>${client.key === AVVO_ARCHIVE.key ? "Clientes anteriores y links sin identificar. Editá uno para pasarlo a su cliente." : "Drive, Canva, manual de marca y todo lo que hay que tener a mano."}</p></div><div class="head-actions"><button class="btn btn-quiet btn-small" data-action="open-link-import">Importar lista</button>${addButton}</div></header>
    ${avvoClientNav(client, "library")}
    ${state.clientLinks.length ? `<div class="toolbar"><div class="toolbar-search"><input type="search" value="${esc(ui.clientLinksQuery)}" data-action="client-links-search" placeholder="Buscar en todos los clientes…" aria-label="Buscar links en todos los clientes" /></div>${toReview && !query ? `<button class="btn btn-quiet btn-small ${onlyReview ? "is-on" : ""}" data-action="toggle-link-review" aria-pressed="${Boolean(onlyReview)}">Por confirmar <small>${toReview}</small></button>` : ""}</div>` : ""}
    ${groups.length ? groups.map(([name, items]) => `<section class="link-section"><h3>${esc(name)} <span>${items.length}</span></h3><div class="link-table">${items.map(renderClientLinkRow).join("")}</div></section>`).join("")
      : query ? emptyState("⌕", "No encontramos ese link", "Probá con otro nombre, nota o cliente.")
      : emptyState(ORDY_ASSETS.avatar, `${client.name} todavía no tiene links`, "Guardá uno por uno o importá una lista completa.", addButton)}`;
}

function renderClientLinkRow(link) {
  const id = esc(link.id);
  const title = esc(link.title);
  return `<article class="link-row"><button class="star ${link.important ? "is-on" : ""}" data-action="star-client-link" data-id="${id}" aria-pressed="${Boolean(link.important)}" aria-label="Marcar ${title} como importante">${link.important ? "★" : "☆"}</button><a href="${esc(link.url)}" target="_blank" rel="noopener noreferrer"><b>${title}</b><small>${esc([domain(link.url), link.note].filter(Boolean).join(" · "))}</small></a>${link.review ? `<button class="review-chip" data-action="confirm-client-link" data-id="${id}" aria-label="Confirmar que ${title} es de este cliente">Por confirmar ✓</button>` : ""}<div class="inline-actions"><button class="btn btn-icon" data-action="copy-client-link" data-id="${id}" aria-label="Copiar link de ${title}">⧉</button><button class="btn btn-icon" data-action="edit-client-link" data-id="${id}" aria-label="Editar ${title}">✎</button><button class="btn btn-icon" data-action="delete-client-link" data-id="${id}" aria-label="Eliminar ${title}">×</button></div></article>`;
}

let pendingLinks = [];

function linkImportPreview(text) {
  const known = new Set(state.clientLinks.map((link) => link.url));
  pendingLinks = window.OrdyStock.parseLinkList(text).map((link) => ({ ...link, url: safeUrl(link.url) })).filter((link) => link.url && !known.has(link.url) && known.add(link.url));
  if (!text.trim()) return "";
  if (!pendingLinks.length) return `<div class="empty-inline">No hay links nuevos. La lista necesita una columna “Link”; los que ya existen se saltan.</div>`;
  const review = pendingLinks.filter((link) => link.review).length;
  return `<p class="brief-total"><b>${pendingLinks.length}</b> links nuevos${review ? ` · ${review} por confirmar` : ""}.</p><ul class="import-counts">${avvoLibraryClients().map((client) => [client, pendingLinks.filter((link) => link.clientKey === client.key).length]).filter(([, count]) => count).map(([client, count]) => `<li>${esc(client.name)} <b>${count}</b></li>`).join("")}</ul>`;
}

function openLinkImport() {
  pendingLinks = [];
  openModal(`${modalHeader("Importar lista de links", "Elegí el archivo CSV o pegá la tabla copiada de una hoja de cálculo.")}<form class="modal-body" data-form="link-import"><div class="field-group"><label for="link-file">Archivo CSV</label><input class="field" id="link-file" type="file" accept=".csv,text/csv" data-action="link-file" /></div><div class="field-group"><label for="link-text">O pegá la tabla</label><textarea class="field" id="link-text" data-action="link-preview" placeholder="Cliente, Tipo, Nombre, Link, Nota"></textarea></div><div class="brief-preview" data-link-preview aria-live="polite"></div><div class="modal-foot"><button class="btn btn-quiet" type="button" data-action="close-modal">Cancelar</button><button class="btn btn-primary" type="submit">Importar</button></div></form>`);
}

function showLinkPreview(text) {
  const box = document.querySelector("[data-link-preview]");
  if (box) box.innerHTML = linkImportPreview(text);
}

function importLinks() {
  if (!pendingLinks.length) { toast("Elegí un archivo o pegá una lista con links nuevos"); return; }
  const now = nowIso();
  const count = pendingLinks.length;
  state.clientLinks.push(...pendingLinks.map((link) => ({
    id: uid("clientlink"), clientKey: link.clientKey, title: (link.title || domain(link.url)).slice(0, 120), url: link.url,
    category: CLIENT_LINK_CATEGORIES.includes(link.category) ? link.category : "Otro", note: link.note.slice(0, 500), origin: link.origin.slice(0, 80),
    important: link.important, review: link.review, createdAt: now, updatedAt: now,
  })));
  pendingLinks = [];
  ui.view = "library";
  persist(`${count} links importados`); closeModal(); render();
}

function handleClientLinkAction(action, trigger) {
  if (action === "open-link-import") { openLinkImport(); return; }
  if (action === "toggle-link-review") { ui.clientLinksReview = !ui.clientLinksReview; render(); return; }
  if (action === "copy-stock") { navigator.clipboard?.writeText(stockAsText()).then(() => toast("Resumen copiado"), () => toast("No se pudo copiar")); return; }
  const link = trigger.dataset.id ? findClientLink(trigger.dataset.id) : null;
  if (!link) return;
  if (action === "star-client-link") { link.important = !link.important; persist(link.important ? "Aparece primero" : "Ya no es importante"); render(); }
  if (action === "confirm-client-link") { link.review = false; persist("Link confirmado"); render(); }
  if (action === "copy-client-link") navigator.clipboard?.writeText(link.url).then(() => toast("Link copiado"), () => toast("No se pudo copiar"));
}

function openClientLinkForm(link = null) {
  const clientKey = link?.clientKey || currentLibraryClient().key;
  const clientOptions = avvoLibraryClients().map((client) => `<option value="${esc(client.key)}" ${client.key === clientKey ? "selected" : ""}>${esc(client.name)}</option>`).join("");
  const category = link?.category || "Drive";
  openModal(`${modalHeader(link ? "Editar acceso directo" : "Nuevo acceso directo", "Un enlace importante del cliente, a un clic de distancia.")}<form class="modal-body" data-form="client-link" data-id="${esc(link?.id || "")}"><div class="form-grid"><div class="field-group"><label for="client-link-client">Cliente</label><select class="field" id="client-link-client" name="clientKey" required>${clientOptions}</select></div><div class="field-group"><label for="client-link-category">Tipo</label><select class="field" id="client-link-category" name="category">${CLIENT_LINK_CATEGORIES.map((value) => `<option ${value === category ? "selected" : ""}>${value}</option>`).join("")}</select></div><div class="field-group full"><label for="client-link-title">Nombre</label><input class="field" id="client-link-title" name="title" required maxlength="120" value="${esc(link?.title || "")}" placeholder="Ej. Carpeta de fotos en Drive" /></div><div class="field-group full"><label for="client-link-url">Enlace</label><input class="field" id="client-link-url" name="url" required type="text" inputmode="url" autocomplete="url" value="${esc(link?.url || "")}" placeholder="https://…" /></div><div class="field-group full"><label for="client-link-note">Nota opcional</label><textarea class="field" id="client-link-note" name="note" maxlength="500" placeholder="Ej. Contraseña en el gestor, versión final de abril…">${esc(link?.note || "")}</textarea></div><label class="field-group full check-line"><input type="checkbox" name="important" ${link?.important ? "checked" : ""} /> <span>Marcar como importante (aparece primero)</span></label></div><div class="modal-foot"><button class="btn btn-quiet" type="button" data-action="close-modal">Cancelar</button><button class="btn btn-primary" type="submit">${link ? "Guardar cambios" : "Guardar acceso"}</button></div></form>`);
}

function saveClientLink(form, data) {
  const url = safeUrl(data.url);
  if (!url) { toast("Ingresá un enlace válido"); return; }
  if (!avvoLibraryClients().some((client) => client.key === data.clientKey)) { toast("Elegí un cliente"); return; }
  if (!Array.isArray(state.clientLinks)) state.clientLinks = [];
  const existing = form.dataset.id ? findClientLink(form.dataset.id) : null;
  const item = {
    id: existing?.id || uid("clientlink"),
    clientKey: data.clientKey,
    title: String(data.title || "").trim().slice(0, 120),
    url,
    category: CLIENT_LINK_CATEGORIES.includes(data.category) ? data.category : "Otro",
    note: String(data.note || "").trim().slice(0, 500),
    important: data.important === "on",
    origin: data.clientKey === AVVO_ARCHIVE.key ? existing?.origin || "" : "",
    review: false,
    createdAt: existing?.createdAt || nowIso(),
    updatedAt: nowIso(),
  };
  if (!item.title) { toast("Poné un nombre al acceso"); return; }
  state.clientLinks = existing ? state.clientLinks.map((link) => (link.id === existing.id ? item : link)) : [...state.clientLinks, item];
  ui.contentClient = item.clientKey;
  persist(existing ? "Acceso actualizado" : "Acceso guardado"); closeModal(); ui.view = "library"; render();
}

function deleteClientLink(id) {
  const link = findClientLink(id);
  if (!link || !confirm(`¿Eliminar el acceso “${link.title}”?`)) return;
  state.clientLinks = state.clientLinks.filter((item) => item.id !== id);
  persist("Acceso eliminado"); render();
}

function calendarMonthDate() {
  const [year, month] = String(ui.calendarMonth || todayIso().slice(0, 7)).split("-").map(Number);
  return new Date(year, month - 1, 1, 12);
}

function moveCalendarMonth(direction) {
  const date = calendarMonthDate();
  date.setMonth(date.getMonth() + direction);
  ui.calendarMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  render();
}

function renderCalendar() {
  const first = calendarMonthDate();
  const year = first.getFullYear();
  const monthIndex = first.getMonth();
  const days = new Date(year, monthIndex + 1, 0).getDate();
  const leading = (first.getDay() + 6) % 7;
  const title = new Intl.DateTimeFormat("es-CR", { month: "long", year: "numeric" }).format(first);
  const avvoClient = isAvvoOcean() ? currentContentClient() : null;
  const cells = Array.from({ length: leading }, () => `<div class="calendar-day calendar-blank" aria-hidden="true"></div>`);
  for (let day = 1; day <= days; day += 1) {
    const date = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const items = state.contentItems.filter((item) => item.date === date && (!avvoClient || (item.clientKey || "avvo") === avvoClient.key));
    cells.push(`<article class="calendar-day ${date === todayIso() ? "today" : ""}"><header><span>${day}</span><button data-action="open-calendar-add" data-date="${date}" aria-label="Agregar contenido el ${day}">＋</button></header><div>${items.map((item) => `<button class="calendar-item type-${item.type} ${isAvvoOcean() ? `cat-${esc(item.category || "sin-tipo")}` : ""}" data-action="edit-content-item" data-id="${item.id}"><b>${isAvvoOcean() ? `${esc(creativeTypeLabel(item.category))}${item.assetUrl ? "" : " · falta Canva"}` : contentTypeLabel(item.type)}</b><span>${esc(item.title)}</span>${isAvvoOcean() ? "" : `<small>${esc(item.responsible || "Sin asignar")}</small>`}</button>`).join("")}</div></article>`);
  }
  return `
    <header class="view-head"><div><h2>${avvoClient ? `Calendario de ${esc(avvoClient.name)}` : "Calendario editorial"}</h2><p>${avvoClient ? "Las creatividades con fecha. Las que todavía no tienen fecha están en la bandeja de abajo." : "Newsletters y publicaciones con materiales y responsables claros."}</p></div><div class="head-actions"><button class="btn ${avvoClient ? "btn-primary" : "btn-quiet"} btn-small" data-action="open-social-form">${avvoClient ? "＋ Creatividad" : "＋ Publicación"}</button>${avvoClient ? "" : `<button class="btn btn-primary btn-small" data-action="open-newsletter-form">＋ Newsletter</button>`}</div></header>
    ${avvoClient ? avvoClientNav(avvoClient, "calendar") : ""}
    <div class="calendar-toolbar"><button class="btn btn-icon" data-action="calendar-prev" aria-label="Mes anterior">←</button><h3>${esc(title.charAt(0).toUpperCase() + title.slice(1))}</h3><button class="btn btn-icon" data-action="calendar-next" aria-label="Mes siguiente">→</button><button class="text-link" data-action="calendar-today">Ir a hoy</button></div>
    ${avvoClient ? renderUnscheduledTray(avvoClient) : ""}
    <section class="calendar-shell"><div class="calendar-weekdays">${["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day) => `<span>${day}</span>`).join("")}</div><div class="calendar-grid">${cells.join("")}</div></section>`;
}

function renderTeam() {
  return `
    <header class="view-head"><div><h2>Equipo</h2><p>Quiénes forman parte de Círculos y qué tienen a cargo.</p></div><div class="head-actions"><button class="btn btn-primary btn-small" data-action="open-member-form">＋ Agregar integrante</button></div></header>
    <section class="member-grid">${state.team.length ? state.team.map((member) => {
      const taskCount = state.tasks.filter((task) => task.assignee === member.name && !isDone(task)).length;
      const contentCount = state.contentItems.filter((item) => item.responsible === member.name && item.date >= todayIso()).length;
      return `<article class="member-card"><span class="member-avatar">${esc(member.name.slice(0, 1).toUpperCase())}</span><div><h3>${esc(member.name)}</h3><p>${esc(member.role || "Integrante")}</p></div><dl><div><dt>Tareas abiertas</dt><dd>${taskCount}</dd></div><div><dt>Próximos contenidos</dt><dd>${contentCount}</dd></div></dl><button class="btn btn-quiet btn-small" data-action="filter-person-tasks" data-person="${esc(member.name)}">Ver tareas</button><button class="btn btn-icon member-remove" data-action="remove-member" data-id="${member.id}" aria-label="Eliminar a ${esc(member.name)}">×</button></article>`;
    }).join("") : emptyState("◎", "Todavía no hay integrantes", "Agregá a la primera persona del equipo.")}</section>`;
}

function filterTasks() {
  return state.tasks.filter((task) => {
    const query = ui.taskQuery.toLowerCase();
    const queryMatch = !query || [task.title, task.project, task.type, task.note, task.assignee].join(" ").toLowerCase().includes(query);
    const dateMatch = ui.taskDate === "all" || (ui.taskDate === "today" && isToday(task)) || (ui.taskDate === "overdue" && isOverdue(task)) || (ui.taskDate === "upcoming" && isUpcoming(task));
    return queryMatch && (ui.taskProject === "all" || task.project === ui.taskProject) && (ui.taskStatus === "all" || task.status === ui.taskStatus) && (ui.taskPriority === "all" || task.priority === ui.taskPriority) && (ui.taskEnergy === "all" || task.energy === ui.taskEnergy) && (ui.taskAssignee === "all" || task.assignee === ui.taskAssignee) && dateMatch;
  }).sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));
}

function renderTasks() {
  const tasks = filterTasks();
  const projects = [...new Set(state.tasks.map((task) => task.project))].sort();
  const assignees = [...new Set([...memberNames(), ...state.tasks.map((task) => task.assignee || "Sin asignar")])];
  return `
    <header class="view-head"><div><h2>Tareas</h2><p>${isCirculosOcean() ? "Responsabilidades del calendario y tareas internas, organizadas por integrante." : "Cliente → tipo de trabajo → próxima acción → fecha → energía."}</p></div><div class="head-actions"><button class="btn btn-primary btn-small" data-action="open-task-form">＋ Nueva tarea</button></div></header>
    <div class="filter-tabs"><button class="filter-tab ${ui.taskDate === "all" ? "active" : ""}" data-action="task-date" data-value="all">Todas <span class="count-pill">${state.tasks.length}</span></button><button class="filter-tab ${ui.taskDate === "today" ? "active" : ""}" data-action="task-date" data-value="today">Hoy <span class="count-pill">${state.tasks.filter(isToday).length}</span></button><button class="filter-tab ${ui.taskDate === "overdue" ? "active" : ""}" data-action="task-date" data-value="overdue">Vencidas <span class="count-pill">${state.tasks.filter(isOverdue).length}</span></button><button class="filter-tab ${ui.taskDate === "upcoming" ? "active" : ""}" data-action="task-date" data-value="upcoming">Próximas <span class="count-pill">${state.tasks.filter(isUpcoming).length}</span></button></div>
    <div class="toolbar"><div class="toolbar-search"><input type="search" value="${esc(ui.taskQuery)}" data-action="task-search" placeholder="Buscar tarea, responsable o nota…" aria-label="Buscar tareas" /></div>${moduleEnabled("team") ? filterSelect("task-assignee", "Responsable", ui.taskAssignee, ["all", ...assignees]) : ""}${!isCirculosOcean() ? filterSelect("task-project", "Proyecto", ui.taskProject, ["all", ...projects]) : ""}${filterSelect("task-status", "Estado", ui.taskStatus, ["all", ...STATUS])}<div class="segmented"><button class="${ui.taskView === "list" ? "active" : ""}" data-action="task-view" data-value="list">Lista</button>${moduleEnabled("team") ? `<button class="${ui.taskView === "assignee" ? "active" : ""}" data-action="task-view" data-value="assignee">Persona</button>` : ""}${!isCirculosOcean() ? `<button class="${ui.taskView === "project" ? "active" : ""}" data-action="task-view" data-value="project">Cliente</button><button class="${ui.taskView === "energy" ? "active" : ""}" data-action="task-view" data-value="energy">Energía</button>` : ""}</div></div>
    ${tasks.length ? renderTaskCollection(tasks) : emptyState("✓", "No hay tareas en esta vista", "Cambiá los filtros o creá una nueva próxima acción.", `<button class="btn btn-primary btn-small" data-action="open-task-form">Crear tarea</button>`)}`;
}

function filterSelect(action, label, value, options) {
  return `<label class="sr-only" for="${action}">${label}</label><select id="${action}" data-action="${action}">${options.map((option) => `<option value="${esc(option)}" ${value === option ? "selected" : ""}>${option === "all" ? label : esc(option)}</option>`).join("")}</select>`;
}

function renderTaskCollection(tasks) {
  if (ui.taskView === "list") return `<div class="task-list">${tasks.map(renderTaskCard).join("")}</div>`;
  if (ui.taskView === "assignee") {
    const values = [...new Set([...memberNames(), ...tasks.map((task) => task.assignee || "Sin asignar")])];
    return `<div class="assignee-board">${values.map((value) => `<section class="assignee-group"><header><span>${esc(value.slice(0, 1).toUpperCase())}</span><div><h3>${esc(value)}</h3><small>${tasks.filter((task) => (task.assignee || "Sin asignar") === value).length} tareas</small></div></header><div class="task-list">${tasks.filter((task) => (task.assignee || "Sin asignar") === value).map(renderTaskCard).join("") || `<div class="empty-inline">Sin tareas</div>`}</div></section>`).join("")}</div>`;
  }
  const values = ui.taskView === "energy" ? ENERGIES : [...new Set(tasks.map((task) => task.project))].sort();
  if (ui.taskView === "energy") return `<div class="task-board">${values.map((value) => `<section class="board-column"><h3><span class="energy energy-${slug(value)}">Energía ${esc(value.toLowerCase())}</span></h3><div class="task-list">${tasks.filter((task) => task.energy === value).map(renderTaskCard).join("") || `<div class="empty-inline">Sin tareas</div>`}</div></section>`).join("")}</div>`;
  return values.map((value) => `<section class="group"><h3 class="group-title">${esc(value)} <span>${tasks.filter((task) => task.project === value).length} tareas</span></h3><div class="task-list">${tasks.filter((task) => task.project === value).map(renderTaskCard).join("")}</div></section>`).join("");
}

function renderTaskCard(task) {
  return `<article class="task-card ${isDone(task) ? "done" : ""}"><button class="task-check" data-action="toggle-task" data-id="${task.id}" aria-label="${isDone(task) ? "Reabrir" : "Marcar lista"}">✓</button><div class="task-main"><b>${esc(task.title)}</b><span>${esc(task.assignee || "Sin asignar")} · ${esc(task.type)}${task.note ? ` · ${esc(task.note)}` : ""}</span></div><div class="task-cell task-status"><label>Estado</label><select data-action="inline-task-status" data-id="${task.id}">${STATUS.map((status) => `<option ${task.status === status ? "selected" : ""}>${status}</option>`).join("")}</select></div><div class="task-cell"><label>Fecha</label><span class="date-chip ${isOverdue(task) ? "overdue" : ""}">${formatDate(task.dueDate, true)}</span></div><div class="task-cell task-energy"><label>Energía</label><span class="energy energy-${slug(task.energy)}">${esc(task.energy)}</span></div><div class="task-actions">${task.url ? `<a class="btn btn-icon" href="${esc(task.url)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir link relacionado">↗</a>` : ""}<button class="btn btn-icon" data-action="edit-task" data-id="${task.id}" aria-label="Editar tarea">✎</button><button class="btn btn-icon" data-action="delete-task" data-id="${task.id}" aria-label="Eliminar tarea">×</button></div></article>`;
}

function renderQuick() {
  const links = allLinks().filter((link) => link.importance === "Alta").sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return `<header class="view-head"><div><h2>Accesos rápidos</h2><p>Lo más importante de tu océano, sin abrir cinco carpetas.</p></div><div class="head-actions"><button class="btn btn-primary btn-small" data-action="open-link-form">＋ Guardar link</button></div></header>${links.length ? `<section class="quick-grid">${links.map((link) => `<article class="quick-card"><span class="quick-icon">↗</span><h3>${esc(link.title)}</h3><p>${esc(link.note || `${link.folderName} · ${link.subfolderName}`)}</p><a href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">Abrir ${esc(domain(link.url))} →</a></article>`).join("")}</section>` : emptyState(ORDY_ASSETS.avatar, "Todavía no hay accesos rápidos", "Marcá un link con importancia alta y aparecerá acá.")}`;
}

function themeColorField(name, label, help, value) {
  return `<div class="field-group theme-color-field"><label for="${name}">${esc(label)}</label><div class="color-field"><input id="${name}" name="${name}" type="color" value="${esc(value)}" data-action="theme-color" /><output for="${name}" data-theme-value="${name}">${esc(value)}</output></div><p class="form-hint">${esc(help)}</p></div>`;
}

function renderSettings() {
  const s = { ...ORDY_THEME, ...state.settings };
  const colorFields = [
    ["surface", "Fondo general", "El color detrás de calendarios y tarjetas."],
    ["panel", "Tarjetas y paneles", "El color de las superficies donde vive la información."],
    ["sidebar", "Barra lateral", "El panel de navegación de la izquierda; en celular aparece abajo."],
    ["sidebarInk", "Texto de navegación", "Tono preferido para la barra lateral. Si no se lee sobre su fondo, se aclara u oscurece solo."],
    ["ink", "Textos principales", "Tono preferido para títulos y contenido. Si no se lee sobre el fondo, se aclara u oscurece solo."],
    ["primary", "Botones y acentos", "Acciones principales, selección y elementos destacados."],
    ["secondary", "Detalles secundarios", "Degradados, apoyos visuales y elementos suaves."],
  ].map(([name, label, help]) => themeColorField(name, label, help, s[name])).join("");
  return `<header class="view-head"><div><h2>Apariencia de tu océano</h2><p>Elegí una combinación que se sienta propia. Los cambios solo afectan este espacio.</p></div></header><section class="settings-grid"><article class="preview-card theme-preview"><div class="preview-avatar"><img src="${ORDY_ASSETS.avatar}" alt="Ordy" /></div><h3>${esc(s.spaceName)}</h3><b>${esc(s.spacePhrase)}</b><p>${esc(s.welcome)}</p><div class="theme-miniature" aria-label="Vista previa de la combinación"><span><i></i><i></i><i></i></span><section><b></b><p></p><button type="button" tabindex="-1">Acción</button></section></div></article><form class="panel" data-form="settings"><div class="form-grid"><div class="field-group"><label for="userName">Nombre del usuario</label><input class="field" id="userName" name="userName" required value="${esc(s.userName)}" /></div><div class="field-group"><label>Acompañante del espacio</label><div class="ordy-fixed"><img src="${ORDY_ASSETS.avatar}" alt="" /><span>Ordy oficial</span></div></div><div class="field-group"><label for="spaceName">Nombre del espacio</label><input class="field" id="spaceName" name="spaceName" required value="${esc(s.spaceName)}" /></div><div class="field-group"><label for="spacePhrase">Frase del espacio</label><input class="field" id="spacePhrase" name="spacePhrase" required value="${esc(s.spacePhrase)}" /></div><div class="field-group full"><label for="welcome">Mensaje de bienvenida</label><textarea class="field" id="welcome" name="welcome" required>${esc(s.welcome)}</textarea></div><fieldset class="field-group full appearance-fieldset"><legend>Colores del espacio</legend><p>Podés cambiar cada parte por separado y volver a la paleta original cuando querás. Los textos se ajustan solos: sobre fondos oscuros se ven claros y sobre fondos claros, oscuros.</p><div class="theme-color-grid">${colorFields}</div></fieldset></div><div class="settings-actions"><button class="btn btn-quiet" type="button" data-action="reset-theme">Restaurar colores originales</button><button class="btn btn-primary" type="submit">Guardar apariencia</button></div></form></section>`;
}

function openHumanChat() {
  const existing = chatSession?.token;
  openModal(`${modalHeader("Hablemos con calma", "Acá no responde una IA. Tu mensaje le llega directamente a la creadora de Ordy.")}<div class="modal-body"><div class="human-note"><img src="${ORDY_ASSETS.avatar}" alt="Ordy" /><div><b>Hola, soy la humana detrás de Ordy</b><p>Contame qué necesitás, qué te confunde o qué te gustaría ordenar. Yo misma te responderé por acá.</p></div></div>${existing ? `<div class="chat-thread" data-chat-thread><div class="chat-loading">Cargando la conversación…</div></div><form data-form="chat-message" class="chat-compose"><textarea class="field" name="message" required placeholder="Escribí tu mensaje…"></textarea><button class="btn btn-primary" type="submit">Enviar</button></form>` : `<form data-form="chat-start" class="entry-form"><label>Tu nombre<input class="field" name="name" required autocomplete="name" /></label><label>Correo para identificar tu conversación<input class="field" name="email" type="email" required autocomplete="email" /></label><label>¿En qué te puedo ayudar?<textarea class="field" name="message" required placeholder="Quiero ordenar…"></textarea></label><button class="btn btn-primary" type="submit">Iniciar conversación</button></form>`}</div>`);
  if (existing) loadPublicChat();
}

function openRequest(selected = "") {
  openModal(`${modalHeader("Pedir mi espacio", "Contanos qué necesitás tener en un solo lugar. Cada solicitud la revisa personalmente la creadora de Ordy.")}<form class="modal-body" data-form="request"><div class="form-grid"><div class="field-group"><label for="request-name">Nombre</label><input class="field" id="request-name" name="name" required autocomplete="name" /></div><div class="field-group"><label for="request-project">Empresa, proyecto o espacio personal</label><input class="field" id="request-project" name="project" required /></div><div class="field-group"><label for="request-email">Correo</label><input class="field" id="request-email" name="email" type="email" required autocomplete="email" /></div><div class="field-group"><label for="request-phone">WhatsApp</label><input class="field" id="request-phone" name="phone" required autocomplete="tel" /></div><div class="field-group full"><label for="request-order">¿Qué querés ordenar?</label><textarea class="field" id="request-order" name="order" required>${esc(selected)}</textarea></div><div class="field-group"><label for="request-current">¿Qué usás actualmente?</label><input class="field" id="request-current" name="current" placeholder="Drive, WhatsApp, libretas…" /></div><div class="field-group"><label for="request-urgency">Nivel de urgencia</label><select class="field" id="request-urgency" name="urgency"><option>Baja</option><option selected>Media</option><option>Alta</option></select></div><div class="field-group full"><label for="request-wish">¿Qué te gustaría tener en un solo lugar?</label><textarea class="field" id="request-wish" name="wish"></textarea></div><div class="field-group full"><label for="request-comments">Comentarios adicionales</label><textarea class="field" id="request-comments" name="comments"></textarea></div></div><div class="request-human-help"><img src="${ORDY_ASSETS.avatar}" alt="Ordy" /><div><b>¿Tenés alguna consulta antes de enviar?</b><span>No es una IA: podés hablar directamente con la creadora de Ordy.</span></div><button class="btn btn-quiet btn-small" type="button" data-action="open-chat">Chatear</button></div><div class="modal-foot"><button class="btn btn-quiet" type="button" data-action="close-modal">Cancelar</button><button class="btn btn-primary" type="submit">Enviar solicitud</button></div></form>`);
}

function openFolderForm(folder = null) {
  openModal(`${modalHeader(folder ? "Editar carpeta" : "Nueva carpeta", "Las carpetas principales representan áreas reales de tu trabajo o vida.")}<form class="modal-body" data-form="folder" data-id="${folder?.id || ""}"><div class="form-grid"><div class="field-group full"><label for="folder-name">Nombre</label><input class="field" id="folder-name" name="name" required value="${esc(folder?.name || "")}" placeholder="Ej. Clientes, ONUDI o Documentos personales" /></div><div class="field-group"><label for="folder-icon">Ícono</label><input class="field" id="folder-icon" name="icon" maxlength="4" value="${esc(folder?.icon || "▣")}" /></div><div class="field-group"><label for="folder-color">Color</label><input class="field" id="folder-color" name="color" type="color" value="${esc(folder?.color || FOLDER_COLORS[state.folders.length % FOLDER_COLORS.length])}" /></div></div><div class="modal-foot"><button class="btn btn-quiet" type="button" data-action="close-modal">Cancelar</button><button class="btn btn-primary" type="submit">${folder ? "Guardar" : "Crear carpeta"}</button></div></form>`, true);
}

function openSubfolderForm(folderId, subfolder = null) {
  const folder = findFolder(folderId);
  if (!folder) return;
  openModal(`${modalHeader(subfolder ? "Editar subcarpeta" : "Nueva subcarpeta", `Dentro de ${folder.name}`)}<form class="modal-body" data-form="subfolder" data-folder-id="${folderId}" data-id="${subfolder?.id || ""}"><div class="field-group"><label for="subfolder-name">Nombre</label><input class="field" id="subfolder-name" name="name" required value="${esc(subfolder?.name || "")}" placeholder="Ej. Página web, CV o materiales" /></div><div class="modal-foot"><button class="btn btn-quiet" type="button" data-action="close-modal">Cancelar</button><button class="btn btn-primary" type="submit">Guardar</button></div></form>`, true);
}

function folderOptions(selectedFolderId = "") {
  return state.folders.map((folder) => `<option value="${folder.id}" ${folder.id === selectedFolderId ? "selected" : ""}>${esc(folder.name)}</option>`).join("");
}

function subfolderOptions(folderId, selectedSubfolderId = "") {
  return (findFolder(folderId)?.subfolders || []).map((sub) => `<option value="${sub.id}" ${sub.id === selectedSubfolderId ? "selected" : ""}>${esc(sub.name)}</option>`).join("");
}

function openLinkForm(folderId = "", subfolderId = "", link = null) {
  if (!state.folders.length) { toast("Primero creá una carpeta"); openFolderForm(); return; }
  const chosenFolderId = folderId || state.folders[0].id;
  const chosenSubfolderId = subfolderId || findFolder(chosenFolderId)?.subfolders[0]?.id || "";
  openModal(`${modalHeader(link ? "Editar link" : "Guardar link", "Poné un nombre que te permita encontrarlo sin recordar dónde estaba.")}<form class="modal-body" data-form="link" data-original-folder-id="${folderId}" data-original-subfolder-id="${subfolderId}" data-id="${link?.id || ""}"><div class="form-grid"><div class="field-group"><label for="link-folder">Carpeta</label><select class="field" id="link-folder" name="folderId" data-action="link-folder-select" required>${folderOptions(chosenFolderId)}</select></div><div class="field-group"><label for="link-subfolder">Subcarpeta</label><select class="field" id="link-subfolder" name="subfolderId" required>${subfolderOptions(chosenFolderId, chosenSubfolderId)}</select><p class="form-hint">Si no aparece ninguna, creá una subcarpeta primero.</p></div><div class="field-group full"><label for="link-title">Título</label><input class="field" id="link-title" name="title" required value="${esc(link?.title || "")}" placeholder="Ej. Drive materiales" /></div><div class="field-group full"><label for="link-url">URL</label><input class="field" id="link-url" name="url" required type="url" value="${esc(link?.url || "")}" placeholder="https://…" /></div><div class="field-group full"><label for="link-note">Nota opcional</label><textarea class="field" id="link-note" name="note">${esc(link?.note || "")}</textarea></div><div class="field-group"><label for="link-importance">Importancia</label><select class="field" id="link-importance" name="importance">${IMPORTANCE.map((value) => `<option ${link?.importance === value ? "selected" : ""}>${value}</option>`).join("")}</select></div></div><div class="modal-foot"><button class="btn btn-quiet" type="button" data-action="close-modal">Cancelar</button><button class="btn btn-primary" type="submit">Guardar link</button></div></form>`);
}

function openSocialForm(item = null, presetDate = "", presetCategory = "") {
  const avvo = isAvvoOcean();
  const category = item?.category || presetCategory || "";
  const selectedClient = item?.clientKey || ui.contentClient || "avvo";
  openModal(`${modalHeader(avvo ? (item ? "Editar creatividad" : "Nueva creatividad") : (item ? "Editar publicación" : "Nueva publicación"), avvo ? "Diseño agrega el link de Canva; la fecha se puede poner después." : "Planificá el contenido y asignalo. La tarea aparecerá automáticamente para la persona responsable.")}<form class="modal-body" data-form="social-content" data-id="${item?.id || ""}"><div class="form-grid">${avvo ? `<div class="field-group full"><label for="social-client">Carpeta del cliente</label><select class="field" id="social-client" name="clientKey" required>${avvoContentClients().map((client) => `<option value="${esc(client.key)}" ${selectedClient === client.key ? "selected" : ""}>${esc(client.name)}</option>`).join("")}</select></div>` : ""}${avvo ? `<div class="field-group full"><label>Tipo de creatividad</label><div class="choice-row">${AVVO_CREATIVE_TYPES.map(([value, label]) => `<label class="choice-chip"><input type="radio" name="category" value="${value}" ${category === value ? "checked" : ""} required /><span>${label}</span></label>`).join("")}</div></div>` : ""}<div class="field-group full"><label for="social-title">${avvo ? "Título de la creatividad" : "Título de la publicación"}</label><input class="field" id="social-title" name="title" required value="${esc(item?.title || "")}" placeholder="Ej. Lanzamiento del episodio" /></div><div class="field-group"><label for="social-date">Fecha de publicación${avvo ? " (opcional)" : ""}</label><input class="field" id="social-date" name="date" type="date" ${avvo ? "" : "required"} value="${esc(item?.date || presetDate || (avvo ? "" : todayIso()))}" />${avvo ? `<p class="form-hint">Dejala vacía si todavía no se sabe cuándo se publica.</p>` : ""}</div>${avvo ? "" : `<div class="field-group"><label for="social-channel">Red social</label><select class="field" id="social-channel" name="channel">${SOCIAL_CHANNELS.map((channel) => `<option ${item?.channel === channel ? "selected" : ""}>${channel}</option>`).join("")}</select></div>`}<div class="field-group full"><label for="social-copy">${avvo ? "Contenido del carrusel" : "Copy"}</label><textarea class="field content-copy" id="social-copy" name="copy" ${avvo ? `placeholder="Formato: 3 láminas&#10;&#10;Portada&#10;¿Sabías que…?&#10;&#10;Diapositiva 1 — Título&#10;Texto"` : "required"} placeholder="Texto que acompañará la publicación">${esc(item?.copy || "")}</textarea></div><div class="field-group full"><label for="social-asset">${avvo ? "Link de Canva" : "Asset"}</label><input class="field" id="social-asset" name="assetUrl" type="text" inputmode="url" value="${esc(item?.assetUrl || "")}" placeholder="Link de Canva${avvo ? "" : " o de la publicación ya posteada"}" /><p class="form-hint">Podés completarlo ahora o agregarlo cuando el diseño esté listo.</p></div>${avvo ? "" : `<div class="field-group"><label for="social-responsible">Responsable</label><select class="field" id="social-responsible" name="responsible" required>${personOptions(item?.responsible || "")}</select></div>`}</div><div class="modal-foot">${item ? `<button class="btn btn-danger" type="button" data-action="delete-content-item" data-id="${item.id}">Eliminar</button>` : ""}<button class="btn btn-quiet" type="button" data-action="close-modal">Cancelar</button><button class="btn btn-primary" type="submit">${avvo ? "Guardar creatividad" : "Guardar publicación"}</button></div></form>`);
}

function newsletterBlockMarkup(block = {}, index = 0) {
  return `<article class="newsletter-block" data-newsletter-block><header><b>Bloque <span data-block-number>${index + 1}</span></b><button class="btn btn-icon" type="button" data-action="remove-newsletter-block" aria-label="Eliminar bloque">×</button></header><div class="field-group"><label>Título</label><input class="field" data-block-field="title" required value="${esc(block.title || "")}" placeholder="Ej. Artículo recomendado" /></div><div class="field-group"><label>Explicación</label><textarea class="field" data-block-field="explanation" required placeholder="Contá por qué este contenido importa">${esc(block.explanation || "")}</textarea></div><div class="field-group"><label>Link de materiales</label><input class="field" data-block-field="materialsUrl" type="url" value="${esc(block.materialsUrl || "")}" placeholder="Drive, artículo, video o publicación" /></div></article>`;
}

function openNewsletterForm(item = null, presetDate = "") {
  const blocks = item?.blocks?.length ? item.blocks : [{}];
  openModal(`${modalHeader(item ? "Editar newsletter" : "Nuevo newsletter", "Armá el envío con todos los bloques que necesités. Podés agregar o quitar secciones libremente.")}<form class="modal-body" data-form="newsletter-content" data-id="${item?.id || ""}"><div class="form-grid"><div class="field-group full"><label for="newsletter-title">Título del newsletter</label><input class="field" id="newsletter-title" name="title" required value="${esc(item?.title || "")}" placeholder="Ej. Newsletter de setiembre" /></div><div class="field-group"><label for="newsletter-date">Fecha de envío</label><input class="field" id="newsletter-date" name="date" type="date" required value="${esc(item?.date || presetDate || todayIso())}" /></div><div class="field-group"><label for="newsletter-responsible">Responsable</label><select class="field" id="newsletter-responsible" name="responsible" required>${personOptions(item?.responsible || "")}</select></div></div><section class="newsletter-blocks" data-newsletter-blocks><div class="newsletter-blocks-head"><div><h3>Contenido del newsletter</h3><p>Sirve para artículos, posteos, videos o cualquier material.</p></div><button class="btn btn-quiet btn-small" type="button" data-action="add-newsletter-block">＋ Agregar bloque</button></div>${blocks.map(newsletterBlockMarkup).join("")}</section><div class="modal-foot">${item ? `<button class="btn btn-danger" type="button" data-action="delete-content-item" data-id="${item.id}">Eliminar</button>` : ""}<button class="btn btn-quiet" type="button" data-action="close-modal">Cancelar</button><button class="btn btn-primary" type="submit">Guardar newsletter</button></div></form>`);
}

function addNewsletterBlock() {
  const container = modalRoot.querySelector("[data-newsletter-blocks]");
  if (!container) return;
  container.insertAdjacentHTML("beforeend", newsletterBlockMarkup({}, container.querySelectorAll("[data-newsletter-block]").length));
}

function removeNewsletterBlock(button) {
  const blocks = [...modalRoot.querySelectorAll("[data-newsletter-block]")];
  if (blocks.length === 1) { toast("El newsletter necesita al menos un bloque"); return; }
  button.closest("[data-newsletter-block]")?.remove();
  modalRoot.querySelectorAll("[data-block-number]").forEach((number, index) => { number.textContent = index + 1; });
}

function openCalendarAdd(date = "") {
  if (isAvvoOcean()) { openSocialForm(null, date); return; }
  openModal(`${modalHeader("Agregar al calendario", "Elegí qué tipo de contenido querés planificar.")}<div class="modal-body login-options"><button class="btn btn-primary" data-action="open-social-form" data-date="${esc(date)}">◎ Publicación en redes</button><button class="btn btn-quiet" data-action="open-newsletter-form" data-date="${esc(date)}">✉ Newsletter</button></div>`, true);
}

function openMemberForm() {
  openModal(`${modalHeader("Agregar integrante", "La persona quedará disponible para asignarle contenidos y tareas.")}<form class="modal-body" data-form="member"><div class="form-grid"><div class="field-group"><label for="member-name">Nombre</label><input class="field" id="member-name" name="name" required placeholder="Ej. Ana" /></div><div class="field-group"><label for="member-role">Rol opcional</label><input class="field" id="member-role" name="role" placeholder="Ej. Contenido" /></div></div><div class="modal-foot"><button class="btn btn-quiet" type="button" data-action="close-modal">Cancelar</button><button class="btn btn-primary" type="submit">Agregar integrante</button></div></form>`);
}

function openTaskForm(task = null) {
  openModal(`${modalHeader(task ? "Editar tarea" : "Nueva tarea", "Convertí el pendiente en una próxima acción que sí se pueda empezar.")}<form class="modal-body" data-form="task" data-id="${task?.id || ""}"><div class="form-grid"><div class="field-group"><label for="task-project-field">Cliente o proyecto</label><input class="field" id="task-project-field" name="project" required value="${esc(task?.project || (isCirculosOcean() ? "Círculos 3:33" : ""))}" placeholder="Ej. ONUDI" /></div><div class="field-group"><label for="task-type">Tipo de trabajo</label><input class="field" id="task-type" name="type" required value="${esc(task?.type || "")}" placeholder="Ej. Plataforma" /></div><div class="field-group full"><label for="task-title">Tarea / próxima acción</label><input class="field" id="task-title" name="title" required value="${esc(task?.title || "")}" placeholder="Empezá con un verbo concreto" /></div>${state.team.length ? `<div class="field-group"><label for="task-assignee-field">Responsable</label><select class="field" id="task-assignee-field" name="assignee">${personOptions(task?.assignee || "")}</select></div>` : ""}<div class="field-group"><label for="task-date-field">Fecha límite</label><input class="field" id="task-date-field" name="dueDate" type="date" value="${esc(task?.dueDate || isoOffset(1))}" /></div><div class="field-group"><label for="task-status-field">Estado</label><select class="field" id="task-status-field" name="status">${STATUS.map((value) => `<option ${task?.status === value ? "selected" : ""}>${value}</option>`).join("")}</select></div><div class="field-group"><label for="task-priority-field">Prioridad</label><select class="field" id="task-priority-field" name="priority">${PRIORITIES.map((value) => `<option ${task?.priority === value ? "selected" : ""}>${value}</option>`).join("")}</select></div><div class="field-group"><label for="task-energy-field">Energía requerida</label><select class="field" id="task-energy-field" name="energy">${ENERGIES.map((value) => `<option ${task?.energy === value ? "selected" : ""}>${value}</option>`).join("")}</select></div><div class="field-group full"><label for="task-url">Link relacionado</label><input class="field" id="task-url" name="url" type="url" value="${esc(task?.url || "")}" placeholder="https://…" /></div><div class="field-group full"><label for="task-note">Nota</label><textarea class="field" id="task-note" name="note">${esc(task?.note || "")}</textarea></div></div><div class="modal-foot"><button class="btn btn-quiet" type="button" data-action="close-modal">Cancelar</button><button class="btn btn-primary" type="submit">Guardar tarea</button></div></form>`);
}

function openQuickAdd() {
  if (isAvvoOcean()) { openSocialForm(); return; }
  openModal(`${modalHeader("¿Qué querés agregar?", "Elegí la pieza que te ayude a sacar algo de la cabeza.")}<div class="modal-body login-options"><button class="btn btn-primary" data-action="open-task-form">✓ Nueva tarea</button><button class="btn btn-quiet" data-action="open-link-form">↗ Guardar link</button><button class="btn btn-quiet" data-action="open-folder-form">▣ Nueva carpeta</button></div>`, true);
}

app.addEventListener("click", (event) => {
  const trigger = event.target.closest("[data-action]");
  if (!trigger) return;
  const action = trigger.dataset.action;
  if (action === "open-chat") openHumanChat();
  if (action === "open-request") {
    if (location.pathname === "/") history.replaceState(null, "", "#pedir");
    openRequest();
  }
  if (action === "space-choice") openRequest(trigger.dataset.space || "");
  if (action === "forgot-password") openForgotPassword();
  if (action === "refresh-service") {
    trigger.disabled = true;
    trigger.textContent = "Comprobando…";
    initializeOrdy();
  }
  if (action === "install-app") installOrdy();
  if (action === "admin-logout") adminLogout();
  if (action === "refresh-admin") loadAdminDashboard();
  if (action === "admin-section") { adminSection = trigger.dataset.section; selectedConversationId = null; renderAdmin(); }
  if (action === "select-conversation") selectAdminConversation(trigger.dataset.id);
  if (action === "edit-contact") openContactEditor(trigger.dataset.id);
  if (action === "open-create-contact") openCreateContact(trigger.dataset.returnToAccess === "true");
  if (action === "open-create-user") openCreateUser();
  if (action === "edit-platform") openPlatformEditor(trigger.dataset.id);
  if (action === "create-reset") createResetLink(trigger.dataset.id);
  if (action === "toggle-user-access") toggleAdminUser(trigger.dataset.id, trigger.dataset.active === "true");
  if (action === "copy-secret") navigator.clipboard.writeText(trigger.dataset.value).then(() => toast("Copiado de forma segura"));
  if (action === "logout") logout();
  if (action === "open-accounts") window.OrdyCuentas.abrir();
  if (action === "switch-account") switchAccount(trigger.dataset.id, trigger);
  if (action === "set-view") setWorkspaceView(trigger.dataset.view);
  if (action === "open-content-client" || action === "select-content-client") { ui.contentClient = trigger.dataset.client || "avvo"; setWorkspaceView("calendar"); }
  if (action === "open-client-library" || action === "select-library-client") { ui.contentClient = trigger.dataset.client || "avvo"; ui.clientLinksQuery = ""; if (ui.view === "library") render(); else setWorkspaceView("library"); }
  if (action === "open-client-home") { ui.contentClient = trigger.dataset.client || "avvo"; if (ui.view === "client") render(); else setWorkspaceView("client"); }
  handleClientLinkAction(action, trigger);
  if (action === "open-client-link-form") openClientLinkForm();
  if (action === "select-creatives-client") { ui.contentClient = trigger.dataset.client || "avvo"; render(); }
  if (action === "open-creatives-filter") { ui.creativeFilter = trigger.dataset.filter || "all"; if (trigger.dataset.client) ui.contentClient = trigger.dataset.client; setWorkspaceView("creatives"); }
  if (action === "creative-filter") { ui.creativeFilter = trigger.dataset.filter || "all"; render(); }
  if (action === "new-creative") openSocialForm(null, "", trigger.dataset.category === "sin-tipo" ? "" : trigger.dataset.category);
  if (action === "open-brief-import") openBriefImport();
  handleCreativeAction(action, trigger);
  if (action === "edit-client-link") { const link = findClientLink(trigger.dataset.id); if (link) openClientLinkForm(link); }
  if (action === "delete-client-link") deleteClientLink(trigger.dataset.id);
  if (action === "workspace-back") goBackInWorkspace();
  if (action === "quick-add") openQuickAdd();
  if (action === "open-folder-form") { closeModal(); openFolderForm(); }
  if (action === "edit-folder") openFolderForm(findFolder(trigger.dataset.id));
  if (action === "delete-folder") deleteFolder(trigger.dataset.id);
  if (action === "open-folder") { ui.view = "library"; ui.selectedFolderId = trigger.dataset.id; render(); }
  if (action === "close-folder") { ui.selectedFolderId = null; render(); }
  if (action === "open-subfolder-form") openSubfolderForm(trigger.dataset.folderId);
  if (action === "edit-subfolder") openSubfolderForm(trigger.dataset.folderId, findSubfolder(trigger.dataset.folderId, trigger.dataset.subfolderId));
  if (action === "delete-subfolder") deleteSubfolder(trigger.dataset.folderId, trigger.dataset.subfolderId);
  if (action === "open-link-form") { closeModal(); openLinkForm(trigger.dataset.folderId, trigger.dataset.subfolderId); }
  if (action === "edit-link") { const sub = findSubfolder(trigger.dataset.folderId, trigger.dataset.subfolderId); const link = sub?.links.find((item) => item.id === trigger.dataset.id); if (link) openLinkForm(trigger.dataset.folderId, trigger.dataset.subfolderId, link); }
  if (action === "delete-link") deleteLink(trigger.dataset.folderId, trigger.dataset.subfolderId, trigger.dataset.id);
  if (action === "move-link") moveLink(trigger.dataset.folderId, trigger.dataset.subfolderId, trigger.dataset.id, trigger.dataset.direction);
  if (action === "open-task-form") { closeModal(); openTaskForm(); }
  if (action === "edit-task") openTaskForm(findTask(trigger.dataset.id));
  if (action === "delete-task") deleteTask(trigger.dataset.id);
  if (action === "toggle-task") toggleTask(trigger.dataset.id);
  if (action === "open-calendar-add") openCalendarAdd(trigger.dataset.date || "");
  if (action === "open-social-form") { closeModal(); openSocialForm(null, trigger.dataset.date || ""); }
  if (action === "open-newsletter-form") { closeModal(); openNewsletterForm(null, trigger.dataset.date || ""); }
  if (action === "edit-content-item") {
    const item = findContentItem(trigger.dataset.id);
    if (item?.type === "newsletter") openNewsletterForm(item); else if (item && isAvvoOcean()) openCreativeDetail(item); else if (item) openSocialForm(item);
  }
  if (action === "calendar-prev") moveCalendarMonth(-1);
  if (action === "calendar-next") moveCalendarMonth(1);
  if (action === "calendar-today") { ui.calendarMonth = todayIso().slice(0, 7); render(); }
  if (action === "open-member-form") openMemberForm();
  if (action === "remove-member") removeMember(trigger.dataset.id);
  if (action === "show-tasks-by-person") { ui.view = "tasks"; ui.taskView = "assignee"; ui.taskAssignee = "all"; render(); }
  if (action === "filter-person-tasks") { ui.view = "tasks"; ui.taskView = "assignee"; ui.taskAssignee = trigger.dataset.person; render(); }
  if (action === "task-date") { ui.taskDate = trigger.dataset.value; render(); }
  if (action === "task-view") { ui.taskView = trigger.dataset.value; render(); }
  if (action === "reset-theme") resetTheme();
  if (action === "reset-space") resetSpace();
});

modalRoot.addEventListener("click", (event) => {
  const trigger = event.target.closest("[data-action]");
  if (!trigger) return;
  const action = trigger.dataset.action;
  if (action === "close-modal" && (!event.target.closest("[data-modal-panel]") || trigger.closest("button"))) closeModal();
  if (action === "open-request") { closeModal(); openRequest(); }
  if (action === "open-chat") { closeModal(); openHumanChat(); }
  if (action === "copy-secret") navigator.clipboard.writeText(trigger.dataset.value).then(() => toast("Copiado de forma segura"));
  if (action === "open-folder-form") { closeModal(); openFolderForm(); }
  if (action === "open-link-form") { closeModal(); openLinkForm(); }
  if (action === "open-task-form") { closeModal(); openTaskForm(); }
  if (action === "open-social-form") { const date = trigger.dataset.date || ""; closeModal(); openSocialForm(null, date); }
  if (action === "open-newsletter-form") { const date = trigger.dataset.date || ""; closeModal(); openNewsletterForm(null, date); }
  if (action === "add-newsletter-block") addNewsletterBlock();
  if (action === "remove-newsletter-block") removeNewsletterBlock(trigger);
  if (action === "delete-content-item") deleteContentItem(trigger.dataset.id);
  handleCreativeAction(action, trigger);
  if (action === "open-create-contact") { closeModal(); openCreateContact(trigger.dataset.returnToAccess === "true"); }
});

document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModal(); });

window.addEventListener("hashchange", () => {
  if (!sessionActive && location.pathname === "/" && location.hash === "#pedir") openRequest();
});

window.addEventListener("popstate", (event) => {
  if (!sessionActive || location.pathname.startsWith("/admin") || location.pathname.startsWith("/admi") || location.pathname.startsWith("/reset")) return;
  setWorkspaceView(event.state?.ordyView || "home", false);
});

document.addEventListener("input", (event) => {
  const action = event.target.dataset.action;
  if (action === "library-search") { ui.libraryQuery = event.target.value; render(); requestAnimationFrame(() => { const input = document.querySelector('[data-action="library-search"]'); input?.focus(); input?.setSelectionRange(ui.libraryQuery.length, ui.libraryQuery.length); }); }
  if (action === "link-preview") showLinkPreview(event.target.value);
  if (action === "brief-preview") { const box = document.querySelector("[data-brief-preview]"); if (box) box.innerHTML = briefPreviewMarkup(event.target.value); }
  if (action === "client-links-search") { ui.clientLinksQuery = event.target.value; render(); requestAnimationFrame(() => { const input = document.querySelector('[data-action="client-links-search"]'); input?.focus(); input?.setSelectionRange(ui.clientLinksQuery.length, ui.clientLinksQuery.length); }); }
  if (action === "task-search") { ui.taskQuery = event.target.value; render(); requestAnimationFrame(() => { const input = document.querySelector('[data-action="task-search"]'); input?.focus(); input?.setSelectionRange(ui.taskQuery.length, ui.taskQuery.length); }); }
  if (action === "global-search" && event.target.value.trim()) { const value = event.target.value.trim(); ui.libraryQuery = value; ui.taskQuery = value; }
  if (action === "theme-color") {
    const name = event.target.name;
    const output = document.querySelector(`[data-theme-value="${name}"]`);
    if (output) output.textContent = event.target.value;
    applyTheme(themeFromForm(event.target.form));
  }
});

document.addEventListener("change", (event) => {
  const action = event.target.dataset.action;
  if (action === "link-file" && event.target.files?.[0]) event.target.files[0].text().then(showLinkPreview, () => toast("No pudimos leer ese archivo"));
  if (action === "client-plan") { state.clientPlans[event.target.dataset.client] = { perWeek: Number(event.target.value) || 1 }; persist("Ritmo actualizado"); render(); }
  if (action === "library-sort") { ui.librarySort = event.target.value; render(); }
  if (action === "task-project") { ui.taskProject = event.target.value; render(); }
  if (action === "task-status") { ui.taskStatus = event.target.value; render(); }
  if (action === "task-priority") { ui.taskPriority = event.target.value; render(); }
  if (action === "task-energy") { ui.taskEnergy = event.target.value; render(); }
  if (action === "task-assignee") { ui.taskAssignee = event.target.value; render(); }
  if (action === "inline-task-status") { const task = findTask(event.target.dataset.id); if (task) { task.status = event.target.value; task.updatedAt = nowIso(); persist("Estado actualizado"); render(); } }
  if (action === "link-folder-select") { const form = event.target.closest("form"); const subSelect = form?.querySelector('[name="subfolderId"]'); if (subSelect) subSelect.innerHTML = subfolderOptions(event.target.value); }
  if (action === "access-contact") updateAccessContact(event.target);
});

document.addEventListener("submit", (event) => {
  const form = event.target.closest("[data-form]");
  if (!form) return;
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  const submitter = form.querySelector('[type="submit"]');
  if (form.dataset.form === "login") handleLogin(data, submitter);
  if (form.dataset.form === "admin-login") handleAdminLogin(data, submitter);
  if (form.dataset.form === "admin-bootstrap") bootstrapAdmin(data, submitter);
  if (form.dataset.form === "request") submitSpaceRequest(data, submitter);
  if (form.dataset.form === "chat-start") startPublicChat(data, submitter);
  if (form.dataset.form === "chat-message") sendPublicChat(data, submitter);
  if (form.dataset.form === "admin-reply") submitAdminReply(form, data, submitter);
  if (form.dataset.form === "contact") saveAdminContact(form, data, submitter);
  if (form.dataset.form === "create-contact") saveNewAdminContact(form, data, submitter);
  if (form.dataset.form === "create-user") saveAdminUser(data, submitter);
  if (form.dataset.form === "platform-user") saveAdminPlatform(data, submitter);
  if (form.dataset.form === "reset-password") saveResetPassword(data, submitter);
  if (form.dataset.form === "change-password") saveChangedPassword(data, submitter);
  if (form.dataset.form === "recover-access") requestPasswordRecovery(data, submitter);
  if (form.dataset.form === "folder") saveFolder(form, data);
  if (form.dataset.form === "subfolder") saveSubfolder(form, data);
  if (form.dataset.form === "link") saveLink(form, data);
  if (form.dataset.form === "client-link") saveClientLink(form, data);
  if (form.dataset.form === "creative-canva") saveCreativeCanva(form, data);
  if (form.dataset.form === "brief-import") importBrief();
  if (form.dataset.form === "link-import") importLinks();
  if (form.dataset.form === "creative-schedule") saveCreativeSchedule(form, data);
  if (form.dataset.form === "task") saveTask(form, data);
  if (form.dataset.form === "social-content") saveSocialContent(form, data);
  if (form.dataset.form === "newsletter-content") saveNewsletterContent(form, data);
  if (form.dataset.form === "member") saveMember(data);
  if (form.dataset.form === "settings") saveSettings(data);
});

function saveRequest(data) {
  return submitSpaceRequest(data, document.querySelector('[data-form="request"] [type="submit"]'));
}

function saveFolder(form, data) {
  const folder = form.dataset.id ? findFolder(form.dataset.id) : null;
  if (folder) { folder.name = data.name.trim(); folder.icon = data.icon.trim() || "▣"; folder.color = data.color; }
  else state.folders.push({ id: uid("folder"), name: data.name.trim(), icon: data.icon.trim() || "▣", color: data.color, createdAt: nowIso(), subfolders: [] });
  persist(folder ? "Carpeta actualizada" : "Carpeta creada"); closeModal(); render();
}

function deleteFolder(id) {
  const folder = findFolder(id);
  if (!folder || !confirm(`¿Eliminar “${folder.name}” y todo lo que contiene?`)) return;
  state.folders = state.folders.filter((item) => item.id !== id); ui.selectedFolderId = null; persist("Carpeta eliminada"); render();
}

function saveSubfolder(form, data) {
  const folder = findFolder(form.dataset.folderId); if (!folder) return;
  const sub = form.dataset.id ? findSubfolder(folder.id, form.dataset.id) : null;
  if (sub) sub.name = data.name.trim(); else folder.subfolders.push({ id: uid("subfolder"), name: data.name.trim(), links: [] });
  persist(sub ? "Subcarpeta actualizada" : "Subcarpeta creada"); closeModal(); render();
}

function deleteSubfolder(folderId, subfolderId) {
  const folder = findFolder(folderId); const sub = findSubfolder(folderId, subfolderId);
  if (!folder || !sub || !confirm(`¿Eliminar “${sub.name}” y sus links?`)) return;
  folder.subfolders = folder.subfolders.filter((item) => item.id !== subfolderId); persist("Subcarpeta eliminada"); render();
}

function saveLink(form, data) {
  const target = findSubfolder(data.folderId, data.subfolderId);
  const url = safeUrl(data.url);
  if (!target) { toast("Elegí una subcarpeta válida"); return; }
  if (!url) { toast("Ingresá una URL válida"); return; }
  const original = form.dataset.id ? findSubfolder(form.dataset.originalFolderId, form.dataset.originalSubfolderId) : null;
  const existing = original?.links.find((item) => item.id === form.dataset.id);
  const item = { id: existing?.id || uid("link"), title: data.title.trim(), url, note: data.note.trim(), importance: data.importance, createdAt: existing?.createdAt || nowIso(), updatedAt: nowIso() };
  if (existing) original.links = original.links.filter((link) => link.id !== existing.id);
  target.links.push(item);
  persist(existing ? "Link actualizado" : "Link guardado"); closeModal(); ui.view = "library"; ui.selectedFolderId = data.folderId; render();
}

function deleteLink(folderId, subfolderId, id) {
  const sub = findSubfolder(folderId, subfolderId); const link = sub?.links.find((item) => item.id === id);
  if (!sub || !link || !confirm(`¿Eliminar “${link.title}”?`)) return;
  sub.links = sub.links.filter((item) => item.id !== id); persist("Link eliminado"); render();
}

function moveLink(folderId, subfolderId, id, direction) {
  const sub = findSubfolder(folderId, subfolderId); if (!sub) return;
  const index = sub.links.findIndex((link) => link.id === id); const next = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || next < 0 || next >= sub.links.length) return;
  [sub.links[index], sub.links[next]] = [sub.links[next], sub.links[index]]; persist("Orden actualizado"); render();
}

function syncContentTask(item) {
  if (isAvvoOcean()) return;
  const existing = state.tasks.find((task) => task.calendarItemId === item.id);
  const isNewsletter = item.type === "newsletter";
  const relatedUrl = isNewsletter ? item.blocks.find((block) => block.materialsUrl)?.materialsUrl || "" : item.assetUrl || "";
  const task = {
    id: existing?.id || uid("task"),
    calendarItemId: item.id,
    project: "Círculos 3:33",
    type: isNewsletter ? "Newsletter" : `Redes · ${item.channel}`,
    title: `${isNewsletter ? "Preparar newsletter" : "Preparar publicación"}: ${item.title}`,
    dueDate: item.date,
    status: existing?.status || "Pendiente",
    priority: existing?.priority || "Media",
    energy: existing?.energy || "Media",
    assignee: item.responsible || "Sin asignar",
    url: relatedUrl,
    note: "Responsabilidad creada desde el calendario.",
    createdAt: existing?.createdAt || nowIso(),
    updatedAt: nowIso()
  };
  if (existing) Object.assign(existing, task); else state.tasks.push(task);
}

function saveSocialContent(form, data) {
  const existing = form.dataset.id ? findContentItem(form.dataset.id) : null;
  const assetUrl = data.assetUrl?.trim() ? safeUrl(data.assetUrl) : "";
  if (data.assetUrl?.trim() && !assetUrl) { toast("Ingresá un link válido para el asset"); return; }
  const item = {
    id: existing?.id || uid("content"),
    type: "social",
    title: data.title.trim(),
    date: data.date || "",
    channel: data.channel || "",
    copy: String(data.copy || "").trim(),
    category: isAvvoOcean() ? (AVVO_CREATIVE_TYPES.some(([key]) => key === data.category) ? data.category : existing?.category || "") : existing?.category || "",
    assetUrl,
    responsible: data.responsible || "",
    clientKey: isAvvoOcean() ? data.clientKey || ui.contentClient || "avvo" : existing?.clientKey || "",
    createdAt: existing?.createdAt || nowIso(),
    updatedAt: nowIso()
  };
  if (existing) Object.assign(existing, item); else state.contentItems.push(item);
  syncContentTask(item);
  if (isAvvoOcean()) {
    ui.contentClient = item.clientKey;
    persist(existing ? "Creatividad actualizada" : item.date ? "Creatividad programada" : "Creatividad guardada sin fecha");
    closeModal();
    if (!["creatives", "client"].includes(ui.view) && item.date) { ui.view = "calendar"; ui.calendarMonth = item.date.slice(0, 7); }
    else if (!["calendar", "client"].includes(ui.view)) ui.view = "creatives";
    render();
    return;
  }
  persist(existing ? "Publicación actualizada" : "Publicación planificada");
  closeModal(); ui.view = "calendar"; ui.calendarMonth = data.date.slice(0, 7); render();
}

function saveNewsletterContent(form, data) {
  const existing = form.dataset.id ? findContentItem(form.dataset.id) : null;
  const blocks = [...form.querySelectorAll("[data-newsletter-block]")].map((block) => {
    const materialsInput = block.querySelector('[data-block-field="materialsUrl"]');
    const rawUrl = materialsInput.value.trim();
    return {
      id: uid("block"),
      title: block.querySelector('[data-block-field="title"]').value.trim(),
      explanation: block.querySelector('[data-block-field="explanation"]').value.trim(),
      materialsUrl: rawUrl ? safeUrl(rawUrl) : ""
    };
  });
  if (blocks.some((block) => !block.title || !block.explanation)) { toast("Completá el título y la explicación de cada bloque"); return; }
  if (blocks.some((block, index) => form.querySelectorAll('[data-block-field="materialsUrl"]')[index].value.trim() && !block.materialsUrl)) { toast("Revisá los links de materiales"); return; }
  const item = {
    id: existing?.id || uid("content"),
    type: "newsletter",
    title: data.title.trim(),
    date: data.date,
    responsible: data.responsible,
    blocks,
    createdAt: existing?.createdAt || nowIso(),
    updatedAt: nowIso()
  };
  if (existing) Object.assign(existing, item); else state.contentItems.push(item);
  syncContentTask(item);
  persist(existing ? "Newsletter actualizado" : "Newsletter planificado");
  closeModal(); ui.view = "calendar"; ui.calendarMonth = data.date.slice(0, 7); render();
}

function deleteContentItem(id) {
  const item = findContentItem(id);
  if (!item || !confirm(isAvvoOcean() ? `¿Eliminar la creatividad “${item.title}”?` : `¿Eliminar “${item.title}” del calendario y de las tareas?`)) return;
  state.contentItems = state.contentItems.filter((content) => content.id !== id);
  state.tasks = state.tasks.filter((task) => task.calendarItemId !== id);
  persist("Contenido eliminado"); closeModal(); render();
}

function saveMember(data) {
  const name = data.name.trim();
  if (state.team.some((member) => member.name.toLowerCase() === name.toLowerCase())) { toast("Esa persona ya forma parte del equipo"); return; }
  state.team.push({ id: uid("member"), name, role: data.role.trim() || "Integrante", createdAt: nowIso() });
  persist("Integrante agregado"); closeModal(); ui.view = "team"; render();
}

function removeMember(id) {
  const member = state.team.find((item) => item.id === id);
  if (!member || !confirm(`¿Quitar a ${member.name} del equipo? Sus pendientes quedarán sin asignar.`)) return;
  state.team = state.team.filter((item) => item.id !== id);
  state.tasks.forEach((task) => { if (task.assignee === member.name) task.assignee = "Sin asignar"; });
  state.contentItems.forEach((item) => { if (item.responsible === member.name) item.responsible = "Sin asignar"; });
  persist("Integrante eliminado"); render();
}

function saveTask(form, data) {
  const task = form.dataset.id ? findTask(form.dataset.id) : null;
  const item = { id: task?.id || uid("task"), calendarItemId: task?.calendarItemId || "", project: data.project.trim(), type: data.type.trim(), title: data.title.trim(), dueDate: data.dueDate, status: data.status, priority: data.priority, energy: data.energy, assignee: data.assignee || task?.assignee || "Sin asignar", url: safeUrl(data.url), note: data.note.trim(), createdAt: task?.createdAt || nowIso(), updatedAt: nowIso() };
  if (task) Object.assign(task, item); else state.tasks.push(item);
  persist(task ? "Tarea actualizada" : "Tarea creada"); closeModal(); ui.view = "tasks"; render();
}

function deleteTask(id) {
  const task = findTask(id); if (!task || !confirm(`¿Eliminar “${task.title}”?`)) return;
  state.tasks = state.tasks.filter((item) => item.id !== id); persist("Tarea eliminada"); render();
}

function toggleTask(id) {
  const task = findTask(id); if (!task) return;
  task.status = isDone(task) ? "Pendiente" : "Listo"; task.updatedAt = nowIso(); persist(isDone(task) ? "Tarea lista" : "Tarea reabierta"); render();
}

function saveSettings(data) {
  const theme = {
    primary: data.primary,
    secondary: data.secondary,
    surface: data.surface,
    panel: data.panel,
    sidebar: data.sidebar,
    sidebarInk: data.sidebarInk,
    ink: data.ink,
  };
  state.settings = { ...state.settings, ...theme, userName: data.userName.trim(), spaceName: data.spaceName.trim(), spacePhrase: data.spacePhrase.trim(), welcome: data.welcome.trim(), avatar: ORDY_ASSETS.avatar };
  persist("Apariencia guardada"); render();
}

function resetTheme() {
  const defaults = isCirculosOcean() ? CIRCULOS_THEME : ORDY_THEME;
  state.settings = { ...state.settings, ...defaults };
  persist("Colores originales restaurados");
  render();
}

function resetSpace() {
  if (!confirm("¿Restaurar tu océano? Se perderán las carpetas y tareas actuales.")) return;
  state = initialState();
  if (authUser) { state.settings.userName = authUser.displayName; state.settings.spaceName = `Océano de ${authUser.displayName}`; }
  persist("Océano restaurado"); ui.view = "home"; render();
}

initializeOrdy();
