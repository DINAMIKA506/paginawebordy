const assert = require("node:assert/strict");
const test = require("node:test");
const { parseCreativeBrief, creativeToText, slidesFromText } = require("../creative-brief.js");

const CLIENTS = [{ key: "cranium", name: "Cranium" }, { key: "welldone", name: "Welldone" }, { key: "doctor-vision", name: "Doctor Vision" }];

// Ejemplo inventado con las mismas variaciones de formato del documento real.
const BRIEF = `CLIENTES
Clínica Cranium:

Pilar 1. ¿Sabías qué?
El primer tema - YA ESTÁ HECHO

Formato: 3 láminas

Portada

¿Sabías que este es un dato de ejemplo?

Diapositiva 1 — ¿Qué significa?

Una explicación que se corta por el ancho de la
página y sigue en la otra línea.

Diapositiva 2 — ¿Cuándo prestar atención?

Otro texto.

-------------------------------------------
Formato: 2 láminas

Portada

¿Esta portada no tiene tema arriba?

Diapositiva 1 — Único paso

Texto.

PILAR 2. RECOMENDACIONES ⬇️
Cuidado de ejemplo

Portada

Evitá estos errores.

Diapositiva 1 — Hábitos

    -    Primer punto.
    -    Segundo punto.

Well Done:
3. Pilar: Beneficios
Carrusel 1. Beneficios de ejemplo

   •   Portada: Tres beneficios.
   •   Diapositiva 2:
          1. Uno.
          2. Dos.
   •   Diapositiva 3:

3. Tres.
`;

test("separa el documento en carruseles por cliente y pilar", () => {
  const items = parseCreativeBrief(BRIEF, { clients: CLIENTS, defaultClient: "doctor-vision" });
  assert.deepEqual(items.map((item) => [item.clientKey, item.category, item.title, item.format, item.done]), [
    ["cranium", "sabias-que", "El primer tema", 3, true],
    ["cranium", "sabias-que", "¿Esta portada no tiene tema arriba?", 2, false],
    ["cranium", "recomendaciones", "Cuidado de ejemplo", 2, false],
    ["welldone", "beneficios", "Beneficios de ejemplo", 3, false],
  ]);
});

test("une las líneas cortadas y conserva listas y numeración", () => {
  const [first, , third, fourth] = parseCreativeBrief(BRIEF, { clients: CLIENTS });
  assert.equal(first.slides[0].text, "Una explicación que se corta por el ancho de la página y sigue en la otra línea.");
  assert.equal(third.slides[0].text, "- Primer punto.\n- Segundo punto.");
  assert.deepEqual(fourth.slides.map((slide) => slide.number), [2, 3]);
  assert.equal(fourth.cover, "Tres beneficios.");
});

test("el texto guardado se vuelve a leer igual", () => {
  for (const item of parseCreativeBrief(BRIEF, { clients: CLIENTS })) {
    const back = slidesFromText(creativeToText(item));
    assert.equal(back.cover, item.cover);
    assert.deepEqual(back.slides, item.slides);
  }
});

test("sin encabezado de cliente usa el cliente por defecto", () => {
  const [item] = parseCreativeBrief("Pilar 3. Beneficios\nPortada\nHola\nDiapositiva 1 — A\nB", { clients: CLIENTS, defaultClient: "doctor-vision" });
  assert.equal(item.clientKey, "doctor-vision");
  assert.equal(item.category, "beneficios");
});

test("reconoce el pilar de fechas especiales", () => {
  const [item] = parseCreativeBrief("Pilar: Fechas especiales\nFeliz Navidad\nFormato: 1 lámina\nPortada\nFelices fiestas.", { clients: CLIENTS, defaultClient: "cranium" });
  assert.deepEqual([item.category, item.title, item.format], ["especiales", "Feliz Navidad", 1]);
});
