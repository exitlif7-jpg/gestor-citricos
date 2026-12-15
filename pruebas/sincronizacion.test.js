"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { firma, cambiosPendientes, marcarSubidos, aplicarRemotos } = require("../js/sincronizacion.js");

const vacio = () => ({ recipes: [], activities: [], harvests: [] });

test("la firma no depende del orden de las llaves (la nube las reordena)", () => {
  assert.equal(firma({ a: 1, b: [2, { c: 3, d: 4 }] }), firma({ b: [2, { d: 4, c: 3 }], a: 1 }));
  assert.notEqual(firma({ a: 1 }), firma({ a: 2 }));
});

test("lo capturado antes de tener cuenta se sube completo la primera vez", () => {
  const listas = vacio();
  listas.activities.push({ id: "act1", task: "Poda sanitaria" });
  listas.harvests.push({ id: "har1", tons: 12 });
  const cambios = cambiosPendientes(listas, {});
  assert.deepEqual(cambios.map(c => c.id + ":" + c.tipo), ["act1:activities", "har1:harvests"]);
});

test("después de subir no queda nada pendiente; un cambio nuevo vuelve a quedar pendiente", () => {
  const listas = vacio();
  listas.recipes.push({ id: "rec1", name: "N1" });
  const hecho = marcarSubidos({}, cambiosPendientes(listas, {}));
  assert.equal(cambiosPendientes(listas, hecho).length, 0);
  listas.recipes[0].name = "N1 · corregida";
  assert.deepEqual(cambiosPendientes(listas, hecho).map(c => c.id), ["rec1"]);
});

test("un registro borrado en el teléfono se sube como borrado", () => {
  const listas = vacio();
  listas.activities.push({ id: "act1" });
  const hecho = marcarSubidos({}, cambiosPendientes(listas, {}));
  listas.activities = [];
  const [c] = cambiosPendientes(listas, hecho);
  assert.equal(c.id, "act1");
  assert.equal(c.borrado, true);
  marcarSubidos(hecho, [c]);
  assert.deepEqual(hecho, {});
});

test("si cambia algo mientras se subía, el cambio nuevo no se pierde", () => {
  const listas = vacio();
  listas.activities.push({ id: "act1", status: "Programada" });
  const enviados = cambiosPendientes(listas, {});   // empieza la subida
  listas.activities[0].status = "Realizada";         // el usuario cambia algo mientras tanto
  const hecho = marcarSubidos({}, enviados);         // la nube confirma lo enviado
  assert.equal(cambiosPendientes(listas, hecho)[0].datos.status, "Realizada");
});

test("lo que baja de la nube se agrega, actualiza y borra en el teléfono", () => {
  const listas = vacio();
  listas.activities.push({ id: "act1", status: "Programada" }, { id: "act2" });
  const hecho = marcarSubidos({}, cambiosPendientes(listas, {}));
  const n = aplicarRemotos(listas, hecho, [
    { id: "act1", tipo: "activities", datos: { id: "act1", status: "Realizada" }, borrado: false },
    { id: "act2", tipo: "activities", datos: {}, borrado: true },
    { id: "har9", tipo: "harvests", datos: { id: "har9", tons: 5 }, borrado: false }
  ]);
  assert.equal(n, 3);
  assert.deepEqual(listas.activities, [{ id: "act1", status: "Realizada" }]);
  assert.deepEqual(listas.harvests, [{ id: "har9", tons: 5 }]);
  assert.equal(cambiosPendientes(listas, hecho).length, 0, "lo que bajó no debe volver a subirse");
});

test("si el teléfono tiene un cambio sin subir, la nube no lo pisa", () => {
  const listas = vacio();
  listas.activities.push({ id: "act1", status: "Programada" });
  const hecho = marcarSubidos({}, cambiosPendientes(listas, {}));
  listas.activities[0].status = "Realizada";   // cambio local sin subir (sin señal)
  const n = aplicarRemotos(listas, hecho, [{ id: "act1", tipo: "activities", datos: { id: "act1", status: "Cancelada" }, borrado: false }]);
  assert.equal(n, 0);
  assert.equal(listas.activities[0].status, "Realizada");
});

test("bajar dos veces la misma fila no cambia nada (la descarga repite un margen)", () => {
  const listas = vacio();
  const hecho = {};
  const fila = { id: "rec1", tipo: "recipes", datos: { id: "rec1", name: "N2" }, borrado: false };
  assert.equal(aplicarRemotos(listas, hecho, [fila]), 1);
  assert.equal(aplicarRemotos(listas, hecho, [fila]), 0);
  assert.equal(listas.recipes.length, 1);
});
