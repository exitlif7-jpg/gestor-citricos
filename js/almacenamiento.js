"use strict";
// Guardado en el navegador (localStorage) y respaldos en archivo JSON.
// Las claves no cambian respecto a la versión anterior, para conservar los datos ya capturados.

const STORAGE_KEYS = {
  recipes: "citrus_manager.recipes.v5",
  activities: "citrus_manager.activities.v5",
  harvests: "citrus_manager.harvest.v5"
};

/** Estado de la app: todo lo que se captura vive aquí. */
const estado = { recipes: [], activities: [], harvests: [], recipeBatch: [] };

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

function exportBackup() {
  const data = { recipes: estado.recipes, activities: estado.activities, harvests: estado.harvests };
  downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), "Respaldo_gestor_citricos.json");
}

function importBackup() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json";
  input.onchange = async () => {
    let data;
    try {
      data = JSON.parse(await input.files[0].text());
      const valid = data && ["recipes", "activities", "harvests"].every(k => data[k] === undefined || Array.isArray(data[k]));
      if (!valid) throw new Error("formato");
    } catch {
      alert("El archivo de respaldo no tiene el formato esperado.");
      return;
    }
    const msg = "Importar este respaldo reemplazará TODOS los datos actuales (" +
      estado.recipes.length + " recomendaciones, " + estado.activities.length + " labores, " +
      estado.harvests.length + " cosechas). ¿Continuar?";
    if (!confirm(msg)) return;
    estado.recipes = data.recipes || [];
    estado.activities = data.activities || [];
    estado.harvests = data.harvests || [];
    save();
    renderAll();
  };
  input.click();
}
