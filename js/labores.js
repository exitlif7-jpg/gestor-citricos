"use strict";
// Pestaña "Labores de rancho": programar, registrar y dar seguimiento a labores.

const activityForm = () => $("activityForm");
const APPLICATION_TYPE = "Aplicación de recomendación";

/** Llena el selector de recomendaciones con las de la unidad elegida. */
function updateRecommendationOptions(unitKey = activityForm().elements.unit.value) {
  const list = estado.recipes.filter(r => !unitKey || r.unit === unitKey);
  activityForm().elements.recommendation.innerHTML = '<option value="">Seleccionar recomendación</option>' +
    list.map(r => '<option value="' + esc(r.id) + '">' + esc(r.applicationDate ? fmtDate(r.applicationDate) : "Sin fecha") + " · " + esc(r.name) + " · " + esc(r.stage) + "</option>").join("");
}

function syncRecommendationField() {
  $("recommendationWrap").classList.toggle("hidden", activityForm().elements.type.value !== APPLICATION_TYPE);
}

function renderActivities() {
  const filter = $("activityFilter").value;
  const rows = estado.activities
    .filter(a => !filter || a.unit === filter)
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  $("activityTable").innerHTML = rows.length
    ? '<div class="tablewrap"><table><thead><tr><th>Fecha</th><th>Unidad / variedad</th><th>Labor</th><th>Etapa</th><th>Superficie</th><th>Estado</th><th>Responsable</th><th></th></tr></thead><tbody>' +
      rows.map(a =>
        "<tr><td>" + esc(fmtDate(a.date)) + "</td>" +
        "<td>" + esc(label(unit(a.unit))) + " · " + esc(a.variety) + "</td>" +
        "<td>" + esc(a.task) + (a.referenceName ? "<br>Recomendación: " + esc(referenceText(a)) : "") + "</td>" +
        "<td>" + esc(a.stage) + "</td>" +
        "<td>" + fmtNum(a.area) + " ha</td>" +
        "<td>" + statusSelect(a.id, a.status) + "</td>" +
        "<td>" + esc(a.owner) + "</td>" +
        '<td><button class="btn" data-edit="' + esc(a.id) + '">Editar</button> <button class="btn danger" data-delete="' + esc(a.id) + '">Borrar</button></td></tr>'
      ).join("") +
      "</tbody></table></div>"
    : '<div class="empty">No hay labores registradas.</div>';

  renderPending();
}

function setActivityStatus(id, status) {
  const activity = estado.activities.find(a => a.id === id);
  if (!activity) return;
  activity.status = status;
  save();
  renderActivities();
}

function editActivity(a) {
  const f = activityForm();
  f.reset();
  f.elements.id.value = a.id;
  f.elements.date.value = a.date;
  f.elements.type.value = a.type;
  f.elements.unit.value = a.unit;
  optionVariety(f.elements.variety, unit(a.unit).crop, a.variety);
  updateRecommendationOptions(a.unit);
  f.elements.stage.value = a.stage;
  f.elements.task.value = a.task;
  // "recommendation" cubre labores guardadas antes de la corrección.
  f.elements.recommendation.value = a.reference || a.recommendation || "";
  f.elements.area.value = a.area;
  f.elements.owner.value = a.owner || "";
  f.elements.notes.value = a.notes || "";
  f.elements.status.value = a.status || "Programada";
  syncRecommendationField();
  f.scrollIntoView({ behavior: "smooth" });
}

/** Cambia la unidad del formulario y ajusta variedades, superficie y recomendaciones. */
function setActivityUnit(u) {
  const f = activityForm();
  f.elements.unit.value = u.key;
  optionVariety(f.elements.variety, u.crop);
  f.elements.area.value = u.ha;
  updateRecommendationOptions(u.key);
}

function saveActivityRecord(addAnother = false) {
  const f = activityForm();
  if (!f.reportValidity()) return;
  const d = Object.fromEntries(new FormData(f));
  const ref = estado.recipes.find(r => r.id === d.recommendation);
  if (d.type === APPLICATION_TYPE && !ref) {
    alert("Elige una recomendación guardada para esta misma unidad productiva.");
    return;
  }
  const x = {
    ...d,
    id: f.elements.id.value || newRecordId("act"),
    status: d.status || "Programada",
    area: +d.area || 0,
    reference: ref?.id || "",
    referenceName: ref?.name || "",
    referenceDate: ref?.applicationDate || ""
  };
  const i = estado.activities.findIndex(a => a.id === x.id);
  if (i >= 0) estado.activities[i] = x;
  else estado.activities.unshift(x);
  save();
  renderActivities();

  if (addAnother) {
    f.elements.id.value = "";
    f.elements.status.value = "Programada";
    setActivityUnit(nextUnit(x.unit));
    alert("Labor guardada. El formulario quedó listo para otra unidad; selecciona su recomendación si corresponde.");
  } else {
    clearActivity();
    alert("Labor guardada.");
  }
}

function clearActivity() {
  const f = activityForm();
  f.reset();
  f.elements.id.value = "";
  f.elements.date.value = dateToday();
  f.elements.status.value = "Programada";
  setActivityUnit(unit(f.elements.unit.value));
  syncRecommendationField();
}

function exportActivitiesCSV() {
  exportCSV("Bitacora_de_labores.csv", [
    ["Fecha", "Unidad", "Variedad", "Tipo", "Labor", "Etapa", "Recomendación", "ha", "Estado", "Responsable", "Observaciones"],
    ...estado.activities.map(a => [a.date, label(unit(a.unit)), a.variety, a.type, a.task, a.stage, a.referenceName, a.area, a.status, a.owner, a.notes])
  ]);
}

function initLabores() {
  const f = activityForm();
  f.addEventListener("change", e => {
    if (e.target.name === "unit") {
      const u = unit(f.elements.unit.value);
      optionVariety(f.elements.variety, u.crop);
      updateRecommendationOptions(u.key);
      if (!f.elements.id.value) f.elements.area.value = u.ha;
    }
    if (e.target.name === "type") {
      syncRecommendationField();
      if (f.elements.type.value === APPLICATION_TYPE) f.elements.task.value = "Aplicación foliar / fumigación";
    }
  });
  f.onsubmit = e => { e.preventDefault(); saveActivityRecord(false); };
  $("saveAddActivity").onclick = () => saveActivityRecord(true);
  $("clearActivity").onclick = clearActivity;

  $("activityTable").onclick = e => {
    const edit = e.target.closest("[data-edit]");
    const del = e.target.closest("[data-delete]");
    if (edit) {
      const a = estado.activities.find(x => x.id === edit.dataset.edit);
      if (a) editActivity(a);
    }
    if (del) {
      if (!confirm("¿Borrar esta labor? Esta acción no se puede deshacer.")) return;
      estado.activities = estado.activities.filter(x => x.id !== del.dataset.delete);
      save();
      renderActivities();
    }
  };
  $("activityTable").onchange = e => {
    const id = e.target.dataset.status;
    if (id) setActivityStatus(id, e.target.value);
  };
  $("activityFilter").onchange = renderActivities;
  $("exportActivities").onclick = exportActivitiesCSV;
  $("printActivities").onclick = () => window.print();
}
