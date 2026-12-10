const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("la raíz contiene Ordy y no conserva la página info", () => {
  assert.match(read("index.html"), /Ordy — tu propio océano/);
  assert.doesNotMatch(read("app.js"), /href="\/info"/);
  assert.equal(fs.existsSync(path.join(root, "info/index.html")), false);
});

test("una caída general se explica antes de culpar al acceso del cliente", () => {
  const app = read("app.js");
  const admin = read("admin.js");
  assert.match(admin, /await api\("\/api\/health"\)/);
  assert.match(app, /Tu cuenta y tu contraseña siguen bien/);
  assert.match(app, /data-action="refresh-service"/);
});

test("Vercel conserva rutas públicas y dinámicas", () => {
  const config = JSON.parse(read("vercel.json"));
  const sources = config.rewrites.map((item) => item.source);
  for (const route of ["/admin", "/admi", "/reset", "/api/admin/conversations/:id", "/api/admin/contacts/:id", "/api/admin/users/:id/reset"]) assert.ok(sources.includes(route));
  assert.ok(!sources.includes("/info"));
});

test("Vercel mantiene activa la base gratuita con un latido diario", () => {
  const config = JSON.parse(read("vercel.json"));
  assert.deepEqual(config.crons, [{ path: "/api/health", schedule: "0 13 * * *" }]);
});

test("la migración usa Supabase y mantiene separado a Impronte", () => {
  const sql = read("supabase/ordy.sql");
  for (const table of ["ordy_profiles", "ordy_contacts", "ordy_conversations", "ordy_messages", "ordy_space_requests", "ordy_user_oceans"]) assert.match(sql, new RegExp(table));
  assert.match(sql, /enable row level security/i);
  assert.doesNotMatch(sql, /drop table/i);
});

test("la API no conserva dependencias de Cloudflare D1", () => {
  const apiFiles = fs.readdirSync(path.join(root, "api"), { recursive: true }).filter((name) => name.endsWith(".js"));
  assert.deepEqual(apiFiles, ["ordy.js"]);
  const files = ["api/ordy.js", ...fs.readdirSync(path.join(root, "lib"), { recursive: true }).filter((name) => name.endsWith(".js")).map((name) => path.join("lib", name))];
  const source = files.map(read).join("\n");
  assert.match(source, /SUPABASE/);
  assert.doesNotMatch(source, /env\.DB|\.prepare\(|db\.batch/);
});

test("cada acceso recibe un océano propio y limpio", () => {
  const { buildOceanTemplate } = require("../lib/templates");
  const avvo = buildOceanTemplate({ displayName: "Cliente", spaceName: "Océano Avvo", templateKey: "avvo" });
  assert.equal(avvo.settings.spaceName, "Océano Avvo");
  assert.deepEqual(avvo.modules, ["content"]);
  assert.deepEqual(avvo.contentClients.map((client) => client.name), ["Avvo", "Cranium", "Mauricio", "Vale", "Doctor Vision", "Welldone"]);
  assert.deepEqual(avvo.folders, []);
  assert.deepEqual(avvo.tasks, []);
  assert.doesNotMatch(JSON.stringify(avvo), /Majo|ONUDI|LESCO/);
  const second = buildOceanTemplate({ displayName: "Otra persona", templateKey: "general" });
  assert.notStrictEqual(avvo.folders, second.folders);
});

test("el panel de cuentas queda en modo consulta y recuperación", () => {
  const admin = read("admin.js");
  const accessView = admin.slice(admin.indexOf("function renderAdminAccess"), admin.indexOf("function moduleLabel"));
  assert.match(accessView, /Cuentas y accesos/);
  assert.match(accessView, /Generar enlace de recuperación/);
  assert.match(accessView, /creación de océanos está deshabilitada/);
  assert.doesNotMatch(accessView, /open-create-user|edit-platform|toggle-user-access|Personalizar|Pausar/);
});

test("la base Ordy conserva datos al sumar o quitar pluses", () => {
  const { buildOceanTemplate, updateOceanConfiguration } = require("../lib/templates");
  const base = buildOceanTemplate({ displayName: "Cliente", spaceName: "Mi plataforma", modules: ["library", "tasks"] });
  base.tasks.push({ id: "task-1", title: "No borrar" });
  const customized = updateOceanConfiguration(base, { modules: ["library", "tasks", "content", "impronte"], primary: "#123456" });
  assert.deepEqual(customized.tasks, [{ id: "task-1", title: "No borrar" }]);
  assert.deepEqual(customized.modules, ["library", "tasks", "content", "impronte"]);
  assert.equal(customized.settings.primary, "#123456");
});

test("Círculos recibe calendario, equipo, tareas y biblioteca propios", () => {
  const { buildOceanTemplate } = require("../lib/templates");
  const ocean = buildOceanTemplate({
    displayName: "Círculos 3:33",
    spaceName: "Océano Círculos 3:33",
    templateKey: "circulos333",
    modules: ["content", "team", "tasks", "library"]
  });
  assert.deepEqual(ocean.team.map((member) => member.name), ["Debi", "Meme", "Pau", "Majo"]);
  assert.deepEqual(ocean.modules, ["content", "team", "tasks", "library"]);
  assert.deepEqual(ocean.folders.map((folder) => folder.name), ["Biblioteca"]);
  assert.deepEqual(ocean.contentItems, []);
  assert.deepEqual(
    { primary: ocean.settings.primary, secondary: ocean.settings.secondary, surface: ocean.settings.surface, ink: ocean.settings.ink },
    { primary: "#ff8aca", secondary: "#463755", surface: "#f9f1e9", ink: "#231f20" }
  );
  assert.equal(ocean.settings.avatar, "/assets/ordy/avatar.png");
});

test("la interfaz de Círculos conecta contenidos, responsables y tareas", () => {
  const app = read("app.js");
  for (const feature of ["renderCalendar", "openSocialForm", "openNewsletterForm", "syncContentTask", "openMemberForm"]) assert.match(app, new RegExp(`function ${feature}`));
  for (const member of ["Debi", "Meme", "Pau", "Majo"]) assert.match(read("lib/templates.js"), new RegExp(member));
  assert.match(app, /calendarItemId/);
  assert.match(app, /data-block-field="materialsUrl"/);
  assert.match(app, /brand-circulos/);
  assert.doesNotMatch(`${app}\n${read("admin.js")}\n${read("lib/templates.js")}`, /🌊|🎉|👋|👥|💸|📁|🔗|⚡|📅|📚|✅|📝|📧|📱|📎|🤖|😊|🚀|💡|🔍|🔒/u);
});

test("Avvo organiza publicaciones en seis calendarios de cliente", () => {
  const app = read("app.js");
  const usersApi = read("lib/admin/users.js");
  for (const client of ["Avvo", "Cranium", "Mauricio", "Vale", "Doctor Vision", "Welldone"]) assert.match(app, new RegExp(client));
  assert.match(app, /function renderAvvoHome/);
  assert.match(app, /data-action="open-content-client"/);
  assert.match(app, /data-action="select-content-client"/);
  assert.match(app, /name="clientKey"/);
  assert.match(app, /Link de Canva/);
  assert.match(usersApi, /avvocr@gmail\.com/);
  assert.match(usersApi, /templateKey === "avvo" \? \["content"\]/);
});

test("una cuenta Avvo antigua se migra sin tocar Círculos", () => {
  const { buildOceanTemplate, specializeKnownOcean } = require("../lib/templates");
  const legacyAvvo = buildOceanTemplate({ displayName: "Avvo", spaceName: "Océano Avvo", templateKey: "general", modules: ["library", "tasks", "content"] });
  legacyAvvo.contentItems.push({ id: "content-1", type: "social", title: "Se conserva", date: "2026-12-07" });
  const migrated = specializeKnownOcean(legacyAvvo, { email: "avvocr@gmail.com", display_name: "Avvo" });
  assert.equal(migrated.templateKey, "avvo");
  assert.deepEqual(migrated.modules, ["content"]);
  assert.deepEqual(migrated.folders, []);
  assert.equal(migrated.contentItems[0].title, "Se conserva");
  const circulos = buildOceanTemplate({ displayName: "Círculos 3:33", spaceName: "Océano Círculos 3:33", templateKey: "circulos333" });
  assert.strictEqual(specializeKnownOcean(circulos, { email: "mujeresmusicamagia@gmail.com" }), circulos);
});

test("el dashboard móvil siempre permite abrir secciones y volver a Inicio", () => {
  const app = read("app.js");
  const css = read("styles.css");
  assert.match(app, /mobile-workspace-tools/);
  assert.match(app, /data-action="workspace-back"/);
  assert.match(app, /mobile-nav-menu/);
  assert.match(app, /window\.addEventListener\("popstate"/);
  assert.match(css, /@media \(max-width: 680px\)[\s\S]*\.mobile-workspace-tools/);
});

test("cada cliente puede personalizar toda la paleta sin perder datos", () => {
  const app = read("app.js");
  const css = read("styles.css");
  const templates = read("lib/templates.js");
  for (const field of ["primary", "secondary", "surface", "panel", "sidebar", "sidebarInk", "ink"]) {
    assert.match(app, new RegExp(`\\["${field}",`));
    assert.match(templates, new RegExp(`${field}:`));
  }
  assert.match(app, /navButton\("settings", "Apariencia"\)/);
  assert.match(app, /function resetTheme/);
  assert.match(app, /Restaurar colores originales/);
  assert.doesNotMatch(app, /Identidad visual de Círculos aplicada/);
  assert.match(css, /--sidebar:/);
  assert.match(css, /background: var\(--surface\)/);
  assert.match(css, /background: var\(--sidebar\)/);
});

test("los accesos directos por cliente de Avvo se conservan al cargar el océano", () => {
  const { specializeKnownOcean } = require("../lib/templates.js");
  const link = { id: "clientlink-1", clientKey: "cranium", title: "Drive de Cranium", url: "https://drive.google.com/x", category: "Drive", note: "", important: true };
  const ocean = specializeKnownOcean({ templateKey: "avvo", settings: { spaceName: "Océano Avvo" }, contentItems: [], clientLinks: [link] }, { display_name: "Avvo" });
  assert.deepEqual(ocean.clientLinks, [link]);
});

test("las creatividades de Avvo sin fecha y con tipo se conservan al cargar el océano", () => {
  const { specializeKnownOcean } = require("../lib/templates.js");
  const creative = { id: "content-1", type: "social", clientKey: "vale", title: "Sabías que el agua…", date: "", category: "sabias-que", copy: "", assetUrl: "" };
  const ocean = specializeKnownOcean({ templateKey: "avvo", settings: { spaceName: "Océano Avvo" }, contentItems: [creative] }, { display_name: "Avvo" });
  assert.deepEqual(ocean.contentItems, [creative]);
});
