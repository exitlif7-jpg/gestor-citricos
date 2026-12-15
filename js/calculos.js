"use strict";
// Cálculos agronómicos como funciones puras: reciben números y devuelven números,
// sin tocar la página. Así se pueden probar de forma automática (paso 3).

/** Hectáreas que cubre un tanque. */
function haPorTanque(tanqueL, gastoLHa) {
  return gastoLHa > 0 ? tanqueL / gastoLHa : 0;
}

/** Tanques necesarios para cubrir una hectárea. */
function tanquesPorHa(tanqueL, gastoLHa) {
  return gastoLHa > 0 && tanqueL > 0 ? gastoLHa / tanqueL : 0;
}

/** Tanques necesarios para toda la superficie. */
function tanquesRequeridos(areaHa, tanqueL, gastoLHa) {
  const cobertura = haPorTanque(tanqueL, gastoLHa);
  return areaHa && cobertura ? areaHa / cobertura : 0;
}

/** Litros de agua para toda la superficie. */
function aguaTotal(areaHa, gastoLHa) {
  return (areaHa || 0) * (gastoLHa || 0);
}

/** Cantidad de producto que lleva cada tanque. */
function productoPorTanque(dosisHa, tanqueL, gastoLHa) {
  return gastoLHa ? (dosisHa * tanqueL) / gastoLHa : 0;
}

/** Cantidad total de producto para la superficie. */
function totalRequerido(dosisHa, areaHa) {
  return dosisHa * areaHa;
}

/** true si el registro de cosecha tiene calidad capturada (0 cuenta como dato). */
function tieneCalidad(registro) {
  const q = registro.quality;
  return q !== null && q !== undefined && q !== "";
}

/** Suma de toneladas. */
function totalToneladas(registros) {
  return registros.reduce((suma, r) => suma + (+r.tons || 0), 0);
}

/** Calidad media ponderada por toneladas; null si ningún registro tiene calidad. */
function calidadPonderada(registros) {
  const conCalidad = registros.filter(tieneCalidad);
  const toneladas = totalToneladas(conCalidad);
  if (!toneladas) return null;
  return conCalidad.reduce((suma, r) => suma + (+r.quality) * (+r.tons || 0), 0) / toneladas;
}

/**
 * Rendimiento agrupado por año y unidad productiva.
 * La superficie de cada grupo es la mayor registrada (varios cortes sobre la misma huerta
 * no deben sumar hectáreas).
 */
function rendimientoPorUnidadAnio(registros) {
  const grupos = {};
  registros.forEach(r => {
    const year = (r.date || "").slice(0, 4);
    const clave = year + "|" + r.unit;
    if (!grupos[clave]) grupos[clave] = { year, unit: r.unit, area: 0, tons: 0 };
    grupos[clave].area = Math.max(grupos[clave].area, +r.area || 0);
    grupos[clave].tons += +r.tons || 0;
  });
  return Object.values(grupos).map(g => ({ ...g, tonsPerHa: g.area ? g.tons / g.area : null }));
}

// ---------- Programa anual (ciclo que empieza en diciembre) ----------

/**
 * Posición de una fecha dentro del ciclo Dic–Nov.
 * "2026-12-15" → { indice: 0, enCiclo: true }; "2027-03-02" → { indice: 3, ... }.
 * Fuera del ciclo 2026-27 devuelve el mismo mes del calendario con enCiclo = false.
 */
function indiceCiclo(fechaISO, inicioCiclo = "2026-12-01") {
  const [y, m] = String(fechaISO).split("-").map(Number);
  const [y0, m0] = String(inicioCiclo).split("-").map(Number);
  const meses = (y - y0) * 12 + (m - m0);
  return { indice: ((meses % 12) + 12) % 12, enCiclo: meses >= 0 && meses < 12 };
}

/** Primer día del mes `indice` del ciclo, en formato "AAAA-MM-01". */
function fechaMesCiclo(indice, inicioCiclo = "2026-12-01") {
  const [y0, m0] = String(inicioCiclo).split("-").map(Number);
  const total = (m0 - 1) + indice;
  return (y0 + Math.floor(total / 12)) + "-" + String((total % 12) + 1).padStart(2, "0") + "-01";
}

/** ¿El tramo { de, hasta } toca el mes `mes`? (admite medios meses) */
function tramoEnMes(tramo, mes) {
  return tramo.de < mes + 1 && tramo.hasta > mes;
}

/** Convierte meses sueltos [0,1,2,5] en tramos continuos [{de:0,hasta:3},{de:5,hasta:6}]. */
function mesesATramos(meses) {
  const orden = [...new Set(meses)].sort((a, b) => a - b);
  const tramos = [];
  orden.forEach(m => {
    const ultimo = tramos[tramos.length - 1];
    if (ultimo && ultimo.hasta === m) ultimo.hasta = m + 1;
    else tramos.push({ de: m, hasta: m + 1 });
  });
  return tramos;
}

/**
 * Cantidades de una aplicación al suelo para una unidad.
 * granular: { ureaT, potasioT } por año; aplicacion: { urea, potasio } = fracción que lleva.
 * Devuelve kg y bultos de 50 kg (redondeados hacia arriba: no se compran medios bultos).
 */
function repartoAplicacion(granular, aplicacion) {
  const ureaKg = granular.ureaT * 1000 * aplicacion.urea;
  const potasioKg = granular.potasioT * 1000 * aplicacion.potasio;
  return {
    ureaKg,
    potasioKg,
    ureaBultos: Math.ceil(ureaKg / 50 - 1e-9),
    potasioBultos: Math.ceil(potasioKg / 50 - 1e-9)
  };
}

// Permite usar estas funciones desde Node.js para las pruebas automáticas.
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    haPorTanque, tanquesPorHa, tanquesRequeridos, aguaTotal, productoPorTanque,
    totalRequerido, tieneCalidad, totalToneladas, calidadPonderada, rendimientoPorUnidadAnio,
    indiceCiclo, fechaMesCiclo, tramoEnMes, mesesATramos, repartoAplicacion
  };
}
