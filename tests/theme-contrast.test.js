const assert = require("node:assert/strict");
const test = require("node:test");
const { contrast, isDark, themeTokens } = require("../theme-contrast.js");

const ORDY = { primary: "#4e4bf7", secondary: "#b1b1fc", surface: "#f6f7fc", panel: "#ffffff", sidebar: "#172354", sidebarInk: "#ffffff", ink: "#172052" };

function assertReadable(t, theme) {
  assert.ok(contrast(t["--ink-panel"], theme.panel) >= 4.5, "texto sobre tarjetas");
  assert.ok(contrast(t["--ink-wash"], theme.surface) >= 4.5, "texto sobre el fondo general");
  assert.ok(contrast(t["--muted-panel"], theme.panel) >= 4.5, "texto secundario sobre tarjetas");
  assert.ok(contrast(t["--sidebar-ink"], theme.sidebar) >= 4.5, "texto de la barra lateral");
  assert.ok(contrast(t["--on-primary"], theme.primary) >= 3, "texto sobre botones");
}

test("la paleta original de Ordy se conserva", () => {
  const t = themeTokens(ORDY);
  assert.equal(t["--ink-panel"], ORDY.ink);
  assert.equal(t["--sidebar-ink"], ORDY.sidebarInk);
  assert.equal(t["--on-primary"], "#ffffff");
});

test("botón blanco con texto blanco pasa a texto oscuro (caso Avvo)", () => {
  const avvo = { primary: "#ffffff", secondary: "#f9f6ea", surface: "#f9f6ea", panel: "#f9f6ea", sidebar: "#f9f6ea", sidebarInk: "#556c30", ink: "#556c30" };
  const t = themeTokens(avvo);
  assert.notEqual(t["--on-primary"], "#ffffff");
  assertReadable(t, avvo);
});

test("fondos oscuros con textos oscuros pasan a textos claros", () => {
  const dark = { primary: "#556c30", secondary: "#2e3a1a", surface: "#1d2414", panel: "#2a331d", sidebar: "#10140b", sidebarInk: "#556c30", ink: "#3a4a20" };
  const t = themeTokens(dark);
  assertReadable(t, dark);
  assert.equal(isDark(t["--ink-panel"]), false, "el texto debe ser claro");
  assert.equal(isDark(t["--sidebar-ink"]), false, "la navegación debe ser clara");
});

test("fondo general claro y tarjetas oscuras usan cada uno su color", () => {
  const mixed = { ...ORDY, surface: "#f5f5f5", panel: "#1b1b2a" };
  const t = themeTokens(mixed);
  assertReadable(t, mixed);
  assert.notEqual(t["--ink-panel"], t["--ink-wash"]);
});

test("se puede cargar en el navegador antes de app.js", () => {
  const fs = require("node:fs");
  const html = fs.readFileSync(require("node:path").join(__dirname, "..", "index.html"), "utf8");
  assert.ok(html.indexOf("/theme-contrast.js") < html.indexOf("/app.js"));
});
