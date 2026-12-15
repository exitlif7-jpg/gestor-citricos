"use strict";
// Pestaña "Resumen y calendario".

function renderHome() {
  $("unitBars").innerHTML = units.map(u =>
    '<div class="barrow"><b>' + esc(label(u)) + '</b>' +
    '<div class="track"><span style="width:' + Math.max(3, u.ha / 125 * 100) + "%;background:" + cropColors[u.crop] + '">' + u.ha + " ha</span></div>" +
    "<small>" + esc(u.age) + "</small></div>"
  ).join("");

  $("soilProfile").innerHTML = soilProfile.map(([name, value]) =>
    '<div class="metric"><span class="small">' + esc(name) + "</span><b>" + esc(value) + "</b></div>"
  ).join("");

  $("calendarRows").innerHTML = months.map((month, i) =>
    "<tr><td>" + month + "</td>" +
    ["Limón", "Toronja", "Naranja"].map(c => '<td><span class="tag">' + c + "</span><br>" + esc(stages[c][i]) + "</td>").join("") +
    "<td>" + esc(risks[i][0]) + "</td><td>" + esc(risks[i][1]) + "</td></tr>"
  ).join("");

  renderPending();
}

/** Texto de la recomendación ligada a una labor, si la hay. */
function referenceText(activity) {
  if (!activity.referenceName) return "";
  return (activity.referenceDate ? fmtDate(activity.referenceDate) + " · " : "") + activity.referenceName;
}

function renderPending() {
  const pending = estado.activities
    .filter(a => !["Realizada", "Cancelada"].includes(a.status))
    .sort((a, b) => (a.date || "").localeCompare(b.date || ""));

  $("pendingList").innerHTML = pending.length
    ? pending.map(a =>
        '<div class="pendingline"><div><b>' + esc(fmtDate(a.date) + " · " + label(unit(a.unit))) + "</b>" +
        "<div>" + esc(a.task) + (a.referenceName ? " · " + esc(referenceText(a)) : "") + "</div></div>" +
        statusSelect(a.id, a.status) +
        '<button class="btn" data-gotoact="' + esc(a.id) + '">Abrir</button></div>'
      ).join("")
    : '<div class="empty">No hay actividades pendientes.</div>';
}

function initResumen() {
  $("pendingList").onchange = e => {
    const id = e.target.dataset.status;
    if (!id) return;
    setActivityStatus(id, e.target.value);
  };
  $("pendingList").onclick = e => {
    const button = e.target.closest("[data-gotoact]");
    if (!button) return;
    const activity = estado.activities.find(a => a.id === button.dataset.gotoact);
    if (activity) {
      navigate("activities");
      editActivity(activity);
    }
  };
  $("printHome").onclick = () => window.print();
}
