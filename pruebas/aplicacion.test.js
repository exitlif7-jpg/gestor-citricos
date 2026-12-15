// Pruebas de los cálculos de la hoja de aplicación (tanques, agua y dosis).
// Ejecutar con: npm test
const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const c = require("../js/calculos.js");

/** Compara decimales con tolerancia (evita fallas por redondeo binario). */
const casi = (real, esperado) => assert.ok(Math.abs(real - esperado) < 1e-9, `${real} ≠ ${esperado}`);

describe("haPorTanque: hectáreas que cubre un tanque", () => {
  test("tanque de 600 L con gasto de 300 L/ha cubre 2 ha", () => {
    assert.equal(c.haPorTanque(600, 300), 2);
  });
  test("tanque de 400 L con gasto de 300 L/ha cubre 1.333 ha", () => {
    casi(c.haPorTanque(400, 300), 4 / 3);
  });
  test("sin gasto de agua devuelve 0 en vez de dividir entre cero", () => {
    assert.equal(c.haPorTanque(600, 0), 0);
  });
});

describe("tanquesPorHa: tanques necesarios por hectárea", () => {
  test("600 L de tanque y 300 L/ha → medio tanque por hectárea", () => {
    assert.equal(c.tanquesPorHa(600, 300), 0.5);
  });
  test("tanque de 0 L o gasto de 0 devuelve 0", () => {
    assert.equal(c.tanquesPorHa(0, 300), 0);
    assert.equal(c.tanquesPorHa(600, 0), 0);
  });
});

describe("tanquesRequeridos: tanques para toda la superficie", () => {
  test("50 ha con tanque de 600 L a 300 L/ha → 25 tanques", () => {
    assert.equal(c.tanquesRequeridos(50, 600, 300), 25);
  });
  test("45 ha con tanque de 400 L a 300 L/ha → 33.75 tanques", () => {
    casi(c.tanquesRequeridos(45, 400, 300), 33.75);
  });
  test("sin superficie o sin gasto devuelve 0", () => {
    assert.equal(c.tanquesRequeridos(0, 600, 300), 0);
    assert.equal(c.tanquesRequeridos(50, 600, 0), 0);
  });
});

describe("aguaTotal", () => {
  test("50 ha a 300 L/ha → 15,000 L", () => {
    assert.equal(c.aguaTotal(50, 300), 15000);
  });
  test("valores vacíos cuentan como 0", () => {
    assert.equal(c.aguaTotal(undefined, 300), 0);
  });
});

describe("productoPorTanque: lo que el operador pone en cada tanque", () => {
  test("0.5 L/ha en tanque de 600 L a 300 L/ha → 1 L por tanque", () => {
    assert.equal(c.productoPorTanque(0.5, 600, 300), 1);
  });
  test("2 kg/ha en tanque de 1800 L a 450 L/ha → 8 kg por tanque", () => {
    assert.equal(c.productoPorTanque(2, 1800, 450), 8);
  });
  test("sin gasto de agua devuelve 0", () => {
    assert.equal(c.productoPorTanque(2, 1800, 0), 0);
  });
});

describe("totalRequerido: producto a comprar o surtir", () => {
  test("0.5 L/ha en 50 ha → 25 L", () => {
    assert.equal(c.totalRequerido(0.5, 50), 25);
  });
  test("producto por tanque × tanques = total requerido", () => {
    // Comprobación cruzada: las dos columnas de la hoja deben cuadrar entre sí.
    const [dosis, area, tanque, gasto] = [1.25, 125, 1200, 400];
    casi(c.productoPorTanque(dosis, tanque, gasto) * c.tanquesRequeridos(area, tanque, gasto), c.totalRequerido(dosis, area));
  });
});
