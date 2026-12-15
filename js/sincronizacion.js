"use strict";
// Lógica de sincronización con la nube, sin red ni pantalla (por eso se puede probar).
//
// Idea: guardamos la "firma" de cada registro tal como quedó la última vez que la nube
// lo confirmó (`hecho`). Comparando con lo que hay hoy en el teléfono sabemos qué subir:
//   - firma distinta o registro nuevo  → se sube
//   - estaba en `hecho` y ya no existe → se sube como borrado
// Lo que baja de la nube se aplica, salvo que ese registro tenga cambios sin subir aquí:
// en ese caso gana el cambio local, que se sube en la siguiente vuelta.

const TIPOS_NUBE = ["recipes", "activities", "harvests"];

/** JSON con las llaves ordenadas: el mismo objeto da siempre la misma firma. */
function firma(valor) {
  if (Array.isArray(valor)) return "[" + valor.map(firma).join(",") + "]";
  if (valor && typeof valor === "object") {
    return "{" + Object.keys(valor).sort().filter(k => valor[k] !== undefined)
      .map(k => JSON.stringify(k) + ":" + firma(valor[k])).join(",") + "}";
  }
  return JSON.stringify(valor === undefined ? null : valor);
}

/** Cambios del teléfono que la nube todavía no tiene. */
function cambiosPendientes(listas, hecho) {
  const cambios = [];
  const presentes = new Set();
  TIPOS_NUBE.forEach(tipo => {
    (listas[tipo] || []).forEach(r => {
      if (!r || !r.id) return;
      presentes.add(r.id);
      const f = firma(r);
      if (!hecho[r.id] || hecho[r.id].f !== f) cambios.push({ id: r.id, tipo, borrado: false, datos: r, f });
    });
  });
  Object.keys(hecho).forEach(id => {
    if (!presentes.has(id)) cambios.push({ id, tipo: hecho[id].tipo, borrado: true, datos: {}, f: null });
  });
  return cambios;
}

/** La nube confirmó estos cambios: pasan a ser el estado sincronizado. */
function marcarSubidos(hecho, cambios) {
  cambios.forEach(c => {
    if (c.borrado) delete hecho[c.id];
    else hecho[c.id] = { tipo: c.tipo, f: c.f };
  });
  return hecho;
}

/**
 * Aplica filas que bajaron de la nube ({id, tipo, datos, borrado}).
 * Modifica `listas` y `hecho`; devuelve cuántos registros cambiaron en el teléfono.
 */
function aplicarRemotos(listas, hecho, filas) {
  const pendientes = new Set(cambiosPendientes(listas, hecho).map(c => c.id));
  let cambiados = 0;
  filas.forEach(fila => {
    if (!TIPOS_NUBE.includes(fila.tipo) || pendientes.has(fila.id)) return;
    const lista = listas[fila.tipo] || (listas[fila.tipo] = []);
    const i = lista.findIndex(r => r.id === fila.id);
    if (fila.borrado) {
      if (i >= 0) { lista.splice(i, 1); cambiados++; }
      delete hecho[fila.id];
      return;
    }
    const datos = { ...fila.datos, id: fila.id };
    const f = firma(datos);
    if (i < 0) { lista.unshift(datos); cambiados++; }
    else if (firma(lista[i]) !== f) { lista[i] = datos; cambiados++; }
    hecho[fila.id] = { tipo: fila.tipo, f };
  });
  return cambiados;
}

if (typeof module !== "undefined") {
  module.exports = { TIPOS_NUBE, firma, cambiosPendientes, marcarSubidos, aplicarRemotos };
}
