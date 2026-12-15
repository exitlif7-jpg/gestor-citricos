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

// Permite usar estas funciones desde Node.js para las pruebas automáticas.
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    haPorTanque, tanquesPorHa, tanquesRequeridos, aguaTotal, productoPorTanque,
    totalRequerido, tieneCalidad, totalToneladas, calidadPonderada, rendimientoPorUnidadAnio
  };
}
