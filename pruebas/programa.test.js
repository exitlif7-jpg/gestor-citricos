// Pruebas del programa anual: que los datos coincidan con el PDF del programa
// y que los cálculos del calendario den lo correcto.
const { test } = require("node:test");
const assert = require("node:assert/strict");

const { units } = require("../js/datos.js");
const P = require("../js/programa-datos.js");
const { indiceCiclo, fechaMesCiclo, tramoEnMes, mesesATramos, repartoAplicacion } = require("../js/calculos.js");

const cerca = (a, b, tol = 0.051) => Math.abs(a - b) <= tol;

// ---------- Cálculos del ciclo ----------

test("el ciclo empieza en diciembre 2026", () => {
  assert.deepEqual(indiceCiclo("2026-12-15"), { indice: 0, enCiclo: true });
  assert.deepEqual(indiceCiclo("2027-01-10"), { indice: 1, enCiclo: true });
  assert.deepEqual(indiceCiclo("2027-11-30"), { indice: 11, enCiclo: true });
});

test("fuera del ciclo usa el mismo mes del calendario", () => {
  assert.deepEqual(indiceCiclo("2028-03-01"), { indice: 3, enCiclo: false });
  assert.deepEqual(indiceCiclo("2026-11-20"), { indice: 11, enCiclo: false });
});

test("fechaMesCiclo devuelve el primer día de cada mes del ciclo", () => {
  assert.equal(fechaMesCiclo(0), "2026-12-01");
  assert.equal(fechaMesCiclo(1), "2027-01-01");
  assert.equal(fechaMesCiclo(11), "2027-11-01");
});

test("tramoEnMes respeta medios meses", () => {
  const cuajado = { de: 3.5, hasta: 5 }; // mediados de marzo a fin de abril
  assert.equal(tramoEnMes(cuajado, 2), false); // febrero
  assert.equal(tramoEnMes(cuajado, 3), true);  // marzo (segunda mitad)
  assert.equal(tramoEnMes(cuajado, 4), true);  // abril
  assert.equal(tramoEnMes(cuajado, 5), false); // mayo
});

test("mesesATramos une meses seguidos", () => {
  assert.deepEqual(mesesATramos([1, 2, 3, 5, 7, 8, 10]), [
    { de: 1, hasta: 4 }, { de: 5, hasta: 6 }, { de: 7, hasta: 9 }, { de: 10, hasta: 11 }
  ]);
  assert.deepEqual(mesesATramos([]), []);
});

// ---------- Nutrición al suelo ----------

test("cada unidad productiva tiene su dosis granular", () => {
  units.forEach(u => assert.ok(P.GRANULAR[u.key], "falta " + u.key));
  assert.equal(Object.keys(P.GRANULAR).length, units.length);
});

test("los totales granulares cuadran con el PDF (85.5 + 44.0 = 129.5 t; 2,589 bultos)", () => {
  const filas = Object.values(P.GRANULAR);
  const suma = k => filas.reduce((s, r) => s + r[k], 0);
  // Cada fila del PDF viene redondeada a 0.1 t; por eso la suma de filas de sulfato de K
  // da 43.9 t y el total del PDF dice 44.0 t. Se acepta esa diferencia de redondeo.
  const redondeo = 0.2;
  assert.ok(cerca(suma("ureaT"), P.GRANULAR_TOTAL.ureaT, redondeo));
  assert.ok(cerca(suma("potasioT"), P.GRANULAR_TOTAL.potasioT, redondeo));
  assert.ok(cerca(suma("totalT"), P.GRANULAR_TOTAL.totalT, redondeo));
  assert.equal(suma("bultos"), P.GRANULAR_TOTAL.bultos);
  assert.equal(units.reduce((s, u) => s + u.ha, 0), P.GRANULAR_TOTAL.ha);
});

test("kg/ha × hectáreas da las toneladas de cada unidad", () => {
  units.forEach(u => {
    const g = P.GRANULAR[u.key];
    assert.ok(cerca(g.ureaKgHa * u.ha / 1000, g.ureaT, 0.1), u.key + " urea");
    assert.ok(cerca(g.potasioKgHa * u.ha / 1000, g.potasioT, 0.1), u.key + " potasio");
    assert.ok(cerca(g.ureaT + g.potasioT, g.totalT), u.key + " total");
  });
});

test("las dos aplicaciones al suelo reparten el 100 % de urea y potasio", () => {
  const [a1, a2] = P.APLICACIONES_SUELO;
  assert.ok(cerca(a1.urea + a2.urea, 1, 1e-9));
  assert.ok(cerca(a1.potasio + a2.potasio, 1, 1e-9));
  const g = P.GRANULAR["Cañadas|Limón"]; // 10.8 t urea, 5.5 t sulfato K
  const r1 = repartoAplicacion(g, a1);
  const r2 = repartoAplicacion(g, a2);
  assert.ok(cerca(r1.ureaKg, 5940, 1e-6));       // 55 % de 10,800 kg
  assert.ok(cerca(r2.ureaKg, 4860, 1e-6));       // 45 %
  assert.ok(cerca(r1.potasioKg, 2750, 1e-6));    // 50 % de 5,500 kg
  assert.equal(r1.ureaBultos, 119);              // 5,940 / 50 = 118.8 → 119 bultos
  assert.equal(r1.potasioBultos, 55);
});

// ---------- Calendario ----------

const todosLosTramos = g => [
  ...P.CLIMA,
  ...g.fenologia.flatMap(f => f.tramos),
  ...g.analisis,
  ...g.plagas.flatMap(p => p.tramos),
  ...g.enfermedades.flatMap(p => p.tramos)
];

test("todos los tramos caen dentro de los 12 meses del ciclo", () => {
  Object.values(P.GRUPOS).forEach(g => {
    todosLosTramos(g).forEach(t => {
      assert.ok(t.de >= 0 && t.hasta <= 12 && t.de < t.hasta, g.id + ": tramo inválido " + JSON.stringify(t));
    });
  });
});

test("ninguna fila tiene tramos encimados", () => {
  const filas = g => [{ tramos: P.CLIMA }, ...g.fenologia, ...g.plagas, ...g.enfermedades];
  Object.values(P.GRUPOS).forEach(g => {
    filas(g).forEach(f => {
      const orden = [...f.tramos].sort((a, b) => a.de - b.de);
      for (let i = 1; i < orden.length; i++) {
        assert.ok(orden[i].de >= orden[i - 1].hasta, g.id + " " + (f.nombre || "clima") + ": tramos encimados");
      }
    });
  });
});

test("el clima cubre los 12 meses sin huecos", () => {
  for (let m = 0; m < 12; m++) assert.ok(P.CLIMA.some(t => tramoEnMes(t, m)), "sin clima en mes " + m);
});

test("limón tiene 9 pasadas foliares N1–N9 en los meses del PDF", () => {
  const f = P.GRUPOS.limon.foliar;
  assert.deepEqual(f.map(p => p.codigo), ["N1", "N2", "N3", "N4", "N5", "N6", "N7", "N8", "N9"]);
  // Dic, Feb, Mar, Abr, May, Jul, Ago, Sep, Oct
  assert.deepEqual(f.map(p => p.mes), [0, 2, 3, 4, 5, 7, 8, 9, 10]);
});

test("naranja y toronja tienen 8 pasadas foliares T1–T8 en los meses del PDF", () => {
  const f = P.GRUPOS.nt.foliar;
  assert.deepEqual(f.map(p => p.codigo), ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8"]);
  // Ene, Feb, Mar, Abr, Jun, Ago, Sep, Nov
  assert.deepEqual(f.map(p => p.mes), [1, 2, 3, 4, 6, 8, 9, 11]);
});

test("cada pasada (foliar y raíz) trae nutrición, bioestimulación y protección", () => {
  const pasadas = [...P.GRUPOS.limon.foliar, ...P.GRUPOS.nt.foliar, ...P.RAIZ];
  pasadas.forEach(p => {
    assert.ok(p.nutricion.length && p.bio.length && p.proteccion.length, p.codigo + " incompleta");
    assert.ok(p.etapa && p.etapaForm, p.codigo + " sin etapa");
  });
  assert.deepEqual(P.RAIZ.map(p => p.mes), [2, 6, 9]); // Feb, Jun, Sep
});

test("las etapas de las pasadas existen en el formulario de recomendaciones", () => {
  const fs = require("node:fs");
  const html = fs.readFileSync(require("node:path").join(__dirname, "..", "index.html"), "utf8");
  const pasadas = [...P.GRUPOS.limon.foliar, ...P.GRUPOS.nt.foliar, ...P.RAIZ];
  pasadas.forEach(p => assert.ok(html.includes("<option>" + p.etapaForm + "</option>"), p.codigo + ": etapa «" + p.etapaForm + "» no está en el formulario"));
});

test("cada plaga y enfermedad tiene su ficha de ingredientes activos", () => {
  Object.values(P.GRUPOS).forEach(g => {
    [...g.plagas, ...g.enfermedades].forEach(p => assert.ok(P.INGREDIENTES[p.id], g.id + ": falta ficha de " + p.id));
  });
  assert.ok(!P.GRUPOS.limon.plagas.some(p => p.id === "mosca"), "mosca de la fruta es solo de naranja y toronja");
});

test("la R2 y la A1 coinciden en junio (raíz junto con la aplicación 1)", () => {
  const r2 = P.RAIZ.find(p => p.codigo === "R2");
  const a1 = P.APLICACIONES_SUELO.find(a => a.codigo === "A1");
  assert.ok(tramoEnMes(a1, r2.mes));
});

test("labores culturales: meses válidos y tareas que existen en el formulario de labores", () => {
  const fs = require("node:fs");
  const html = fs.readFileSync(require("node:path").join(__dirname, "..", "index.html"), "utf8");
  P.LABORES.forEach(l => {
    assert.ok(l.meses.length && l.meses.every(m => Number.isInteger(m) && m >= 0 && m <= 11), l.id + " meses");
    assert.ok(html.includes("<option>" + l.tarea + "</option>"), l.id + ": tarea «" + l.tarea + "» no está en el formulario");
  });
  const meses = id => P.LABORES.find(l => l.id === id).meses;
  assert.deepEqual(meses("poda-formacion"), [0, 1, 10, 11]); // dic–ene (PDF) + oct–nov (calendario anterior)
  assert.equal(meses("poda-sanitaria").length, 12);           // todo el año
  assert.deepEqual(meses("deschuponado"), [1, 2, 3, 5, 6, 7, 8, 10]);
});

test("al combinar con el calendario anterior no se perdió ningún mes del PDF", () => {
  // Meses de labores tal como vienen en el PDF.
  const pdf = {
    "poda-formacion": [0, 1], "poda-mantenimiento": [0, 1], deschuponado: [1, 2, 3, 5, 7, 8, 10],
    chapeo: [2, 3, 4, 5, 6, 7, 8, 9, 10], cajetes: [1, 2, 4, 6, 7, 9], drenajes: [4, 5, 6, 7, 8, 9],
    acolchado: [5, 6, 10], reposicion: [2, 3], caminos: [4, 5, 9, 10]
  };
  Object.entries(pdf).forEach(([id, meses]) => {
    const l = P.LABORES.find(x => x.id === id);
    meses.forEach(m => assert.ok(l.meses.includes(m), id + ": falta el mes " + m + " del PDF"));
    assert.deepEqual([...l.meses].sort((a, b) => a - b), l.meses, id + ": meses fuera de orden");
  });
  // Ventanas de control del PDF que deben seguir marcadas.
  const control = (g, id, mes) => [...P.GRUPOS[g].plagas, ...P.GRUPOS[g].enfermedades].find(p => p.id === id).tramos.some(t => t.tipo === "A" && tramoEnMes(t, mes));
  [["limon", "psilido", 2], ["limon", "psilido", 7], ["limon", "phytophthora", 6], ["nt", "mosca", 10], ["nt", "mancha", 8]]
    .forEach(([g, id, mes]) => assert.ok(control(g, id, mes), g + " " + id + " sin control en mes " + mes));
});

test("cada plaga tiene palabras para encontrarla en la protección de las pasadas", () => {
  // Cada plaga o enfermedad debe aparecer en al menos una pasada de su grupo (ficha "En el programa").
  const norm = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const palabras = { psilido: ["psilido"], minador: ["minador"], trips: ["trips"], acaros: ["acaros"], tizon: ["tizon", "antracnosis"], phytophthora: ["phytophthora", "gomosis"], mancha: ["mancha", "rona"], mosca: ["mosca"] };
  Object.values(P.GRUPOS).forEach(g => {
    const proteccion = [...g.foliar, ...P.RAIZ].flatMap(p => p.proteccion).map(norm);
    [...g.plagas, ...g.enfermedades].forEach(p =>
      assert.ok(proteccion.some(l => palabras[p.id].some(w => l.includes(w))), g.id + ": " + p.id + " no aparece en ninguna pasada"));
  });
});

test("las 12 tablas de suelo están completas", () => {
  assert.deepEqual(P.TABLAS_SUELO.map(t => t.tabla), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const bajasMO = P.TABLAS_SUELO.filter(t => t.mo < 0.7).map(t => t.tabla);
  assert.deepEqual(bajasMO, [1, 7, 10]); // "tablas 1, 7 y 10 < 0.7 %"
});
