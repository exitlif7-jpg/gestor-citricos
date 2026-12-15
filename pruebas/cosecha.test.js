// Pruebas de los cálculos de cosecha: toneladas, calidad ponderada y rendimiento.
const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const c = require("../js/calculos.js");

describe("tieneCalidad", () => {
  test("0 % es un dato válido (fruta toda de rezaga)", () => {
    assert.equal(c.tieneCalidad({ quality: 0 }), true);
  });
  test("vacío, null o sin campo significa sin dato", () => {
    assert.equal(c.tieneCalidad({ quality: null }), false);
    assert.equal(c.tieneCalidad({ quality: "" }), false);
    assert.equal(c.tieneCalidad({}), false);
  });
});

describe("totalToneladas", () => {
  test("suma números y textos numéricos; ignora vacíos", () => {
    assert.equal(c.totalToneladas([{ tons: 10 }, { tons: "5.5" }, { tons: "" }]), 15.5);
  });
  test("lista vacía → 0", () => {
    assert.equal(c.totalToneladas([]), 0);
  });
});

describe("calidadPonderada", () => {
  test("pondera por toneladas: 10 t al 90 % y 30 t al 70 % → 75 %", () => {
    assert.equal(c.calidadPonderada([{ tons: 10, quality: 90 }, { tons: 30, quality: 70 }]), 75);
  });
  test("un corte sin calidad no baja el promedio (error corregido en el paso 1)", () => {
    assert.equal(c.calidadPonderada([{ tons: 10, quality: null }, { tons: 30, quality: 80 }]), 80);
  });
  test("0 % sí cuenta en el promedio", () => {
    assert.equal(c.calidadPonderada([{ tons: 10, quality: 0 }, { tons: 10, quality: 100 }]), 50);
  });
  test("si nadie capturó calidad devuelve null (se muestra —)", () => {
    assert.equal(c.calidadPonderada([{ tons: 10, quality: null }]), null);
    assert.equal(c.calidadPonderada([]), null);
  });
});

describe("rendimientoPorUnidadAnio", () => {
  const cañadas = "Cañadas|Limón";

  test("varios cortes de la misma huerta suman toneladas pero no hectáreas", () => {
    const [g] = c.rendimientoPorUnidadAnio([
      { date: "2026-03-10", unit: cañadas, area: 50, tons: 100 },
      { date: "2026-07-22", unit: cañadas, area: 30, tons: 50 }
    ]);
    assert.equal(g.tons, 150);
    assert.equal(g.area, 50);
    assert.equal(g.tonsPerHa, 3);
  });

  test("separa por año y por unidad", () => {
    const grupos = c.rendimientoPorUnidadAnio([
      { date: "2025-11-01", unit: cañadas, area: 50, tons: 40 },
      { date: "2026-02-01", unit: cañadas, area: 50, tons: 60 },
      { date: "2026-02-01", unit: "Potingo|Limón", area: 125, tons: 250 }
    ]);
    assert.equal(grupos.length, 3);
    const potingo = grupos.find(g => g.unit === "Potingo|Limón");
    assert.equal(potingo.year, "2026");
    assert.equal(potingo.tonsPerHa, 2);
  });

  test("sin superficie el rendimiento es null, no infinito", () => {
    const [g] = c.rendimientoPorUnidadAnio([{ date: "2026-01-01", unit: cañadas, area: 0, tons: 10 }]);
    assert.equal(g.tonsPerHa, null);
  });

  test("un registro sin fecha no rompe el cálculo", () => {
    const [g] = c.rendimientoPorUnidadAnio([{ unit: cañadas, area: 10, tons: 20 }]);
    assert.equal(g.year, "");
    assert.equal(g.tonsPerHa, 2);
  });
});
