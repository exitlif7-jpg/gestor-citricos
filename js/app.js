"use strict";
// Punto de entrada: carga los datos, conecta cada sección y dibuja la app.
// Se carga al final, cuando todos los demás archivos ya definieron sus funciones.

function renderAll() {
  renderSaved();
  updateRecommendationOptions();
  renderHome();
  renderActivities();
  renderHarvest();
  renderPrograma();
}

function startApp() {
  loadState();

  ["recipeForm", "activityForm", "harvestForm"].forEach(id => optionUnits($(id).elements.unit));
  optionUnits($("activityFilter"), true);
  optionUnits($("harvestFilter"), true);

  all(".nav [data-tab]").forEach(b => b.addEventListener("click", () => navigate(b.dataset.tab)));
  initResumen();
  initPrograma();
  initRecomendaciones();
  initLabores();
  initCosecha();
  $("backupBtn").onclick = exportBackup;
  $("restoreBtn").onclick = importBackup;

  // Deja cada formulario en su estado inicial (fecha de hoy, primera unidad, etc.).
  clearRecipe();
  clearActivity();
  clearHarvest();
  renderRecipeBatch();
  renderAll();
  initSinConexion();
}

startApp();
