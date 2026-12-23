const test = require("node:test");
const assert = require("node:assert/strict");
const { stockSummary, clientKeyFromName, parseLinkList } = require("../avvo-stock.js");

const piece = (category, date, assetUrl) => ({ category, date, assetUrl });

test("el stock cuenta solo piezas diseñadas y sin publicar", () => {
  const stock = stockSummary([
    piece("sabias-que", "2026-12-01", "x"), piece("sabias-que", "", "x"), piece("beneficios", "2026-12-30", "x"),
    piece("recomendaciones", "", ""), piece("recomendaciones", "2026-12-29", ""), piece("especiales", "", "x"),
  ], { today: "2026-12-22", perWeek: 1 });
  assert.equal(stock.stock, 2);
  assert.equal(stock.toDesign, 2);
  assert.equal(stock.weeks, 2);
  assert.equal(stock.coversUntil, "2027-01-05");
  assert.equal(stock.types.especiales.ready, 1);
});

test("el ritmo por semana cambia las semanas cubiertas", () => {
  const items = [1, 2, 3].map(() => piece("beneficios", "", "x"));
  assert.equal(stockSummary(items, { today: "2026-12-22", perWeek: 2 }).weeks, 1);
  assert.equal(stockSummary([], { today: "2026-12-22" }).level, "vacio");
});

test("el tipo que sigue respeta el orden de publicación", () => {
  const next = (category) => stockSummary([piece(category, "2026-12-20", "x"), piece("especiales", "2026-12-24", "x")], { today: "2026-12-22" }).nextType;
  assert.equal(next("sabias-que"), "recomendaciones");
  assert.equal(next("recomendaciones"), "beneficios");
  assert.equal(next("beneficios"), "sabias-que");
});

test("la lista de links reconoce clientes, comillas y columnas pegadas de una hoja", () => {
  const [a, b, c] = parseLinkList('Cliente,Tipo,Nombre,Link,Nota,Importante,Por confirmar\r\nCranium Clinic,Marca,"Manual, final",https://a.co,,sí,\nItaliano Insieme,,Logos,https://b.co,,,Sí\nImpronte,,Sin link,no-es-link,,,\nWell Done,,X,https://c.co');
  assert.deepEqual([a.clientKey, a.title, a.important, a.review], ["cranium", "Manual, final", true, false]);
  assert.deepEqual([b.clientKey, b.origin, b.review], ["archivo", "Italiano Insieme", true]);
  assert.equal(c.clientKey, "welldone");
  assert.equal(parseLinkList("Cliente\tDiseño\tLink\nVal\tPortada\thttps://d.co")[0].clientKey, "vale");
  assert.equal(clientKeyFromName("Rommy"), "cranium");
});
