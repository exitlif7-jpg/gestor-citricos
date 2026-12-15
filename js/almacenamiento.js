"use strict";
// Guardado en el navegador (localStorage). La base de datos en la nube llega en el paso 4.
// Las claves no cambian respecto a la versión anterior, para conservar los datos ya capturados.

const STORAGE_KEYS = {
  recipes: "citrus_manager.recipes.v5",
  activities: "citrus_manager.activities.v5",
  harvests: "citrus_manager.harvest.v5"
};

/** Estado de la app: todo lo que se captura vive aquí. */
const estado = { recipes: [], activities: [], harvests: [] };

function readList(storageKey) {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || [];
  } catch {
    return [];
  }
}

function loadState() {
  estado.recipes = readList(STORAGE_KEYS.recipes);
  estado.activities = readList(STORAGE_KEYS.activities);
  estado.harvests = readList(STORAGE_KEYS.harvests);
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEYS.recipes, JSON.stringify(estado.recipes));
    localStorage.setItem(STORAGE_KEYS.activities, JSON.stringify(estado.activities));
    localStorage.setItem(STORAGE_KEYS.harvests, JSON.stringify(estado.harvests));
  } catch (e) {
    console.error(e);
    alert("No se pudo guardar en este navegador.");
  }
}
