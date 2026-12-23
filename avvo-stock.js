// Cálculos de stock y lectura de listas de links para el océano de Avvo.
// No toca la pantalla: así se puede probar con node y reutilizar en cualquier vista.
(function (root) {
  const ROTATION = ["sabias-que", "recomendaciones", "beneficios"];
  const ARCHIVE_KEY = "archivo";
  const ALIASES = {
    cranium: ["cranium", "cranium clinic", "rommy"],
    mauricio: ["mauricio", "mauricio aguilar", "mau", "fisioterapia lic mauricio aguilar"],
    vale: ["vale", "val", "impronte", "impronte vitale"],
    "doctor-vision": ["doctor vision", "dr vision", "amir"],
    welldone: ["welldone", "well done", "wd"],
    avvo: ["avvo"],
  };

  function plain(value) {
    return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  function addDays(iso, days) {
    const date = new Date(`${iso}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }

  // Stock = piezas ya diseñadas que todavía no se publicaron, con o sin fecha.
  function stockSummary(items, options) {
    const today = options.today;
    const perWeek = Math.max(1, Number(options.perWeek) || 1);
    const types = {};
    const cell = (key) => (types[key] ||= { toDesign: 0, ready: 0, scheduled: 0 });
    ROTATION.concat("especiales").forEach(cell);
    let stock = 0;
    let toDesign = 0;
    items.forEach((item) => {
      if (item.date && item.date < today) return;
      const type = cell(types[item.category] ? item.category : "sin-tipo");
      const designed = Boolean(item.assetUrl || item.designed);
      if (!designed) { type.toDesign += 1; toDesign += 1; return; }
      if (item.date) type.scheduled += 1; else type.ready += 1;
      // Las fechas especiales no reemplazan la publicación semanal.
      if (item.category !== "especiales") stock += 1;
    });
    const weeks = Math.floor(stock / perWeek);
    const dated = items.filter((item) => item.date && ROTATION.includes(item.category)).sort((a, b) => a.date.localeCompare(b.date));
    const last = dated[dated.length - 1];
    const nextType = last ? ROTATION[(ROTATION.indexOf(last.category) + 1) % ROTATION.length] : ROTATION[0];
    return {
      types, stock, toDesign, perWeek, weeks, nextType,
      coversUntil: weeks ? addDays(today, weeks * 7) : "",
      level: weeks < 1 ? "vacio" : weeks < 3 ? "bajo" : "bien",
    };
  }

  function clientKeyFromName(name) {
    const value = plain(name);
    const match = Object.entries(ALIASES).find(([, names]) => names.includes(value));
    return match ? match[0] : ARCHIVE_KEY;
  }

  function parseTable(text) {
    const source = String(text || "").replace(/^\ufeff/, "");
    const first = source.split(/\r?\n/, 1)[0];
    const separator = ["\t", ";", ","].sort((a, b) => first.split(b).length - first.split(a).length)[0];
    const rows = [[""]];
    let quoted = false;
    for (let i = 0; i < source.length; i += 1) {
      const char = source[i];
      const row = rows[rows.length - 1];
      if (quoted) {
        if (char === '"' && source[i + 1] === '"') { row[row.length - 1] += '"'; i += 1; }
        else if (char === '"') quoted = false;
        else row[row.length - 1] += char;
      } else if (char === '"' && !row[row.length - 1]) quoted = true;
      else if (char === separator) row.push("");
      else if (char === "\n") rows.push([""]);
      else if (char !== "\r") row[row.length - 1] += char;
    }
    return rows.filter((row) => row.some((value) => value.trim()));
  }

  // Columnas: Cliente, Tipo, Nombre, Link, Nota, Importante, Por confirmar. Sobran o faltan sin romper.
  function parseLinkList(text) {
    const rows = parseTable(text);
    if (rows.length < 2) return [];
    const head = rows[0].map(plain);
    const at = (...names) => head.findIndex((value) => names.includes(value));
    const columns = { client: at("cliente"), category: at("tipo"), title: at("nombre", "diseno"), url: at("link", "enlace", "url"), note: at("nota"), important: at("importante"), review: at("por confirmar") };
    if (columns.url < 0) return [];
    const yes = (value) => ["si", "x", "1", "true"].includes(plain(value));
    return rows.slice(1).map((row) => {
      const get = (key) => (columns[key] < 0 ? "" : String(row[columns[key]] || "").trim());
      const clientKey = clientKeyFromName(get("client"));
      return {
        clientKey,
        origin: clientKey === ARCHIVE_KEY ? get("client") : "",
        category: get("category"), title: get("title"), url: get("url"), note: get("note"),
        important: yes(get("important")), review: yes(get("review")),
      };
    }).filter((link) => /^https?:\/\//i.test(link.url));
  }

  const api = { ROTATION, ARCHIVE_KEY, stockSummary, clientKeyFromName, parseLinkList };
  root.OrdyStock = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
