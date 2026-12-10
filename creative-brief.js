/*
 * Lee el documento de "Diseño de carruseles" que llega en Word y lo separa en creatividades.
 *
 * Reconoce, con tolerancia a variaciones de formato:
 *  - encabezados de cliente ("Cranium Clinic:", "Well Done:")
 *  - pilares ("Pilar 1. ¿Sabías qué?", "PILAR 2. RECOMENDACIONES ⬇️", "3. Pilar: Beneficios")
 *  - separadores (líneas de guiones) y "Carrusel N. Título"
 *  - "Formato: N láminas", "Portada", "Diapositiva N — Título" o "Diapositiva N: texto"
 *  - la marca "YA ESTÁ HECHO"
 */
(function (root) {
  const CATEGORY_WORDS = [["sabias-que", /sab[ií]as/i], ["recomendaciones", /recomend/i], ["beneficios", /benefic/i], ["especiales", /especial|festiv|navidad|feriad/i]];

  function normalize(value) {
    return String(value || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function cleanLine(raw) {
    return String(raw || "")
      .replace(/ /g, " ")
      .replace(/[⬇️⬇️]/g, "")
      .replace(/^\s*[•●▪◦]\s*/, "")
      .trim()
      .replace(/^([-–*])\s+(?=\S)/, "- ");
  }

  function isTitleCandidate(line) {
    return line.length > 2 && line.length <= 80 && !/[.:;,?!]$/.test(line) && !/^[-–—*•\d]/.test(line);
  }

  function clientFor(line, clients) {
    const plain = line.replace(/:$/, "").trim();
    if (!plain || plain.length > 60) return null;
    const key = normalize(plain);
    if (!key) return null;
    const found = clients.find((client) => key.includes(normalize(client.name)) || key.includes(normalize(client.key)));
    if (!found) return null;
    return line.endsWith(":") || key === normalize(found.name) ? found.key : null;
  }

  function parseCreativeBrief(text, options = {}) {
    const clients = Array.isArray(options.clients) ? options.clients : [];
    const items = [];
    let client = options.defaultClient || "";
    let category = "";
    let current = null;
    let mode = "";
    let blankBefore = true;

    const start = () => ({ clientKey: client, category, title: "", format: 0, cover: "", slides: [], done: false });
    const target = () => (mode === "cover" ? { get: () => current.cover, set: (v) => { current.cover = v; } }
      : mode === "slide" ? { get: () => current.slides[current.slides.length - 1].text, set: (v) => { current.slides[current.slides.length - 1].text = v; } }
      : null);
    const finish = () => {
      if (current && (current.cover || current.slides.length)) items.push(current);
      current = null; mode = "";
    };
    const ensure = () => { if (!current) current = start(); return current; };
    // Si el tema del siguiente carrusel quedó pegado como última línea del anterior, se recupera como título.
    const takeTrailingTitle = () => {
      const slot = target();
      if (!slot) return "";
      const lines = slot.get().split("\n");
      const last = lines[lines.length - 1];
      if (lines.length > 1 && lines[lines.length - 2] === "" && isTitleCandidate(last)) {
        slot.set(lines.slice(0, -2).join("\n").trim());
        return last;
      }
      return "";
    };

    String(text || "").split(/\r?\n/).forEach((raw) => {
      let line = cleanLine(raw);
      if (!line) { blankBefore = true; return; }
      const wasBlank = blankBefore;
      blankBefore = false;

      if (/^[-_=–—]{5,}$/.test(line)) { finish(); return; }

      if (/ya\s+est[aá]\s+hech[oa]/i.test(line)) {
        ensure().done = true;
        line = line.replace(/[-–—\s]*ya\s+est[aá]\s+hech[oa][-–—\s]*/gi, " ").trim();
        if (!line) return;
      }

      const pillar = line.match(/^(?:\d+\s*[.)]\s*)?pilar\b\s*(?:\d+)?\s*[.:)\-–—]?\s*(.*)$/i);
      if (pillar) {
        finish();
        category = (CATEGORY_WORDS.find(([, pattern]) => pattern.test(pillar[1])) || [""])[0];
        return;
      }

      const clientKey = clientFor(line, clients);
      if (clientKey && (line.endsWith(":") || !current)) { finish(); client = clientKey; category = ""; return; }

      const carousel = line.match(/^carrusel\s*\d+\s*[.:)\-–—]?\s*(.*)$/i);
      if (carousel) { finish(); ensure().title = carousel[1].trim(); return; }

      const format = line.match(/^formato\s*:?\s*(\d+)/i);
      if (format) {
        if (current && (current.cover || current.slides.length)) {
          const title = takeTrailingTitle();
          finish();
          ensure().title = title;
        }
        ensure().format = Number(format[1]);
        mode = "";
        return;
      }

      const cover = line.match(/^portada\b\s*[:\-–—]?\s*(.*)$/i);
      if (cover) {
        let title = "";
        if (current && (current.cover || current.slides.length)) { title = takeTrailingTitle(); finish(); }
        ensure();
        if (title && !current.title) current.title = title;
        current.cover = cover[1].trim();
        mode = "cover";
        return;
      }

      const slide = line.match(/^diapositiva\s*(\d+)\s*([:\-–—.])?\s*(.*)$/i);
      if (slide) {
        ensure();
        const rest = slide[3].trim();
        const isText = slide[2] === ":";
        current.slides.push({ number: Number(slide[1]), title: isText ? "" : rest, text: isText ? rest : "" });
        mode = "slide";
        return;
      }

      const slot = target();
      if (slot) {
        const previous = slot.get();
        // Las líneas cortadas por el ancho de página se unen; los párrafos y listas se respetan.
        const continuation = previous && !wasBlank && /^[a-záéíóúñü(]/.test(line);
        slot.set(previous ? `${previous}${continuation ? " " : wasBlank ? "\n\n" : "\n"}${line}` : line);
        return;
      }

      if (!current || (!current.cover && !current.slides.length)) {
        ensure();
        if (!current.title && isTitleCandidate(line)) current.title = line;
      }
    });
    finish();

    return items.map((item) => {
      const fallback = item.cover.replace(/\s+/g, " ").slice(0, 90);
      return {
        clientKey: item.clientKey,
        category: item.category,
        title: (item.title || fallback || "Creatividad sin título").replace(/\s+/g, " ").trim(),
        format: item.format || (item.cover ? 1 : 0) + item.slides.length,
        cover: item.cover.trim(),
        slides: item.slides.map((slide) => ({ number: slide.number, title: slide.title.trim(), text: slide.text.trim() })),
        done: item.done,
      };
    });
  }

  // Texto canónico que se guarda en la creatividad y que se puede editar a mano.
  function creativeToText(item) {
    const parts = [];
    if (item.format) parts.push(`Formato: ${item.format} láminas`);
    if (item.cover) parts.push(`Portada\n${item.cover}`);
    item.slides.forEach((slide, index) => {
      parts.push(`Diapositiva ${slide.number || index + 1}${slide.title ? ` — ${slide.title}` : ""}${slide.text ? `\n${slide.text}` : ""}`);
    });
    return parts.join("\n\n");
  }

  // Láminas de una creatividad guardada; si el texto no sigue el formato, se muestra como una sola nota.
  function slidesFromText(text) {
    const [item] = parseCreativeBrief(text);
    if (!item) return { format: 0, cover: "", slides: [] };
    return { format: item.format, cover: item.cover, slides: item.slides };
  }

  const api = { parseCreativeBrief, creativeToText, slidesFromText, normalize };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.OrdyBrief = api;
})(typeof window !== "undefined" ? window : globalThis);
