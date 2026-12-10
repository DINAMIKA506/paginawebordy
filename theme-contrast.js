/*
 * Contraste automático para la apariencia de cada océano.
 *
 * El usuario elige los fondos (y, si quiere, un color de texto preferido).
 * Aquí se calcula qué color de texto se lee bien sobre cada fondo:
 * si el color preferido no alcanza el contraste mínimo, se aclara u oscurece
 * conservando su tono, y si aun así no alcanza, se usa blanco o casi negro.
 */
(function (root) {
  const DARK = "#14161f";
  const LIGHT = "#ffffff";
  const MIN_TEXT = 4.5; // WCAG AA para texto normal

  function parseHex(value) {
    let hex = String(value || "").trim().replace(/^#/, "");
    if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
    if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  }

  function toHex(rgb) {
    return `#${rgb.map((n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, "0")).join("")}`;
  }

  // Mezcla a con b; amount = cuánto de b (0 a 1).
  function mix(a, b, amount) {
    const ca = parseHex(a) || [0, 0, 0];
    const cb = parseHex(b) || [0, 0, 0];
    return toHex(ca.map((n, i) => n + (cb[i] - n) * amount));
  }

  function luminance(color) {
    const rgb = parseHex(color);
    if (!rgb) return 0;
    const [r, g, b] = rgb.map((n) => {
      const c = n / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function contrast(a, b) {
    const la = luminance(a);
    const lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  function isDark(color) {
    return contrast(color, LIGHT) > contrast(color, DARK);
  }

  function minContrast(color, backgrounds) {
    return Math.min(...backgrounds.map((bg) => contrast(color, bg)));
  }

  /*
   * Devuelve un color de texto legible sobre todos los fondos dados.
   * Primero respeta el color preferido; si no se lee, lo empuja hacia
   * claro u oscuro (según el fondo) paso a paso, para conservar el tono.
   */
  function readableOn(backgrounds, preferred, target = MIN_TEXT) {
    const bgs = (Array.isArray(backgrounds) ? backgrounds : [backgrounds]).filter((bg) => parseHex(bg));
    if (!bgs.length) return preferred || DARK;
    if (parseHex(preferred) && minContrast(preferred, bgs) >= target) return preferred;

    const anchors = [DARK, LIGHT].sort((a, b) => minContrast(b, bgs) - minContrast(a, bgs));
    if (parseHex(preferred)) {
      // Al corregir, se busca un contraste cómodo (7:1) y, si no se puede, al menos el mínimo.
      for (const goal of [Math.max(target, 7), target]) {
        for (const anchor of anchors) {
          for (let step = 1; step <= 10; step += 1) {
            const candidate = mix(preferred, anchor, step / 10);
            if (minContrast(candidate, bgs) >= goal) return candidate;
          }
        }
      }
    }
    return anchors[0];
  }

  /*
   * Texto sobre botones y acentos. Se prefiere blanco (el estilo original de Ordy)
   * siempre que se lea en texto destacado; si no, se usa el tono oscuro.
   */
  function textOnAccent(primary, secondary, darkInk) {
    const middle = mix(primary, secondary || primary, 0.5);
    const bgs = [primary, middle];
    if (minContrast(LIGHT, bgs) >= 3) return LIGHT;
    if (parseHex(darkInk) && minContrast(darkInk, bgs) >= MIN_TEXT) return darkInk;
    return [DARK, LIGHT].sort((a, b) => minContrast(b, bgs) - minContrast(a, bgs))[0];
  }

  // Un tono "secundario" legible: lo más suave posible sin bajar del mínimo.
  function mutedOn(ink, background) {
    for (let amount = 0.45; amount > 0; amount -= 0.05) {
      const candidate = mix(ink, background, amount);
      if (contrast(candidate, background) >= MIN_TEXT) return candidate;
    }
    return ink;
  }

  /*
   * Calcula todas las variables de color a partir de la paleta elegida.
   * theme: { primary, secondary, surface (fondo general), panel, sidebar, sidebarInk, ink }
   */
  function themeTokens(theme) {
    const panel = theme.panel;
    const wash = theme.surface;
    const sidebar = theme.sidebar;
    const primary = theme.primary;
    const secondary = theme.secondary || primary;

    const panelSoft = mix(mix(panel, wash, 0.45), theme.ink, 0.035);
    const inkPanel = readableOn([panel, panelSoft], theme.ink);
    const inkWash = readableOn([wash], theme.ink);
    const sidebarInk = readableOn([sidebar, mix(sidebar, primary, 0.18)], theme.sidebarInk, 5.5);
    // Texto sobre el acento sólido (menú activo, pestañas) y sobre los degradados acento → secundario (botones, avatares).
    const onPrimary = textOnAccent(primary, primary, inkPanel);
    const onAccent = textOnAccent(primary, secondary, inkPanel);
    const primarySoft = mix(panel, primary, 0.14);
    const primaryInk = minContrast(primary, [panel, primarySoft]) >= 3 ? primary : inkPanel;

    return {
      "--primary": primary,
      "--secondary": secondary,
      "--wash": wash,
      "--surface": panel,
      "--surface-soft": panelSoft,
      "--field-bg": mix(panel, inkPanel, 0.025),
      "--sidebar": sidebar,
      "--sidebar-ink": sidebarInk,
      "--ink": inkPanel,
      "--ink-2": inkPanel,
      "--muted": mutedOn(inkPanel, panel),
      "--ink-panel": inkPanel,
      "--muted-panel": mutedOn(inkPanel, panel),
      "--ink-wash": inkWash,
      "--muted-wash": mutedOn(inkWash, wash),
      "--line": mix(panel, inkPanel, 0.12),
      "--line-strong": mix(panel, inkPanel, 0.2),
      "--on-primary": onPrimary,
      "--on-accent": onAccent,
      "--primary-soft": primarySoft,
      "--primary-ink": primaryInk,
    };
  }

  const api = { parseHex, mix, luminance, contrast, isDark, readableOn, textOnAccent, mutedOn, themeTokens };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.OrdyContrast = api;
})(typeof window !== "undefined" ? window : globalThis);
