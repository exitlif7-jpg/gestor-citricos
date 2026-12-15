"use strict";
// Pestaña "Cosecha y calidad": registros, gráficas y resumen.

const harvestForm = () => $("harvestForm");
const caliberOrder = ["Extra", "Grande", "Mediano", "Chico", "Sin clasificar"];

function renderProductionChart(rows) {
  const byUnit = {};
  rows.forEach(r => { byUnit[r.unit] = (byUnit[r.unit] || 0) + (+r.tons || 0); });
  const production = Object.entries(byUnit).map(([key, tons]) => ({ key, tons })).sort((a, b) => b.tons - a.tons);
  const max = Math.max(0, ...production.map(p => p.tons));

  $("productionChart").innerHTML = production.length
    ? '<div class="chart-list">' + production.map(p => {
        const width = max ? Math.max(p.tons > 0 ? 2 : 0, p.tons / max * 100) : 0;
        return '<div class="chart-row"><span>' + esc(label(unit(p.key))) + "</span>" +
          '<div class="chart-track"><div class="chart-fill" style="width:' + width + "%;background:" + chartCropColors[unit(p.key).crop] + '"></div></div>' +
          '<span class="chart-value">' + fmtNum(p.tons) + " t</span></div>";
      }).join("") + "</div>"
    : '<div class="chart-empty">Registra cosechas para ver producción por rancho y cultivo.</div>';
}

function renderCaliberChart(rows) {
  const total = totalToneladas(rows);
  const calibers = caliberOrder
    .map(name => ({ name, tons: totalToneladas(rows.filter(r => (r.caliber || "Sin clasificar") === name)) }))
    .filter(c => c.tons > 0);

  if (!total || !calibers.length) {
    $("caliberChart").innerHTML = '<div class="chart-empty">Agrega toneladas y calibre para ver la distribución.</div>';
    return;
  }

  // Gráfica de dona con conic-gradient: cada calibre ocupa su porcentaje del círculo.
  let cursor = 0;
  const stops = calibers.map(c => {
    const start = cursor;
    cursor += c.tons / total * 100;
    return caliberColors[c.name] + " " + start.toFixed(2) + "% " + cursor.toFixed(2) + "%";
  }).join(", ");

  $("caliberChart").innerHTML =
    '<div class="donut-layout">' +
    '<div class="donut" role="img" aria-label="Distribución de toneladas por calibre" style="background:conic-gradient(' + stops + ')">' +
    '<div class="donut-center"><span>Total</span><b>' + fmtNum(total) + " t</b></div></div>" +
    '<div class="chart-legend">' + calibers.map(c =>
      '<div class="legend-row"><i class="legend-swatch" style="background:' + caliberColors[c.name] + '"></i>' +
      "<span>" + esc(c.name) + " · " + fmtNum(c.tons) + " t</span><b>" + fmtNum(c.tons / total * 100) + "%</b></div>"
    ).join("") + "</div></div>";
}

function renderHarvestSummary(rows) {
  const total = totalToneladas(rows);
  const quality = calidadPonderada(rows);
  const yields = rendimientoPorUnidadAnio(rows);
  const yieldHtml = yields.length
    ? yields.map(g => "<div>" + esc(g.year + " · " + label(unit(g.unit))) + ": " + fmtNum(g.tons) + " t / " + fmtNum(g.area) + " ha · " +
        (g.tonsPerHa === null ? "—" : fmtNum(g.tonsPerHa)) + " t/ha</div>").join("")
    : "—";

  $("harvestSummary").innerHTML = [
    ["Registros", rows.length],
    ["Fruta registrada", fmtNum(total) + " t"],
    ["Calidad media ponderada", quality === null ? "—" : fmtNum(quality) + "%"],
    ["Rendimiento por unidad/año", yieldHtml]
  ].map(([name, value]) => '<div class="metric"><span class="small">' + esc(name) + "</span><b>" + value + "</b></div>").join("");
}

function renderHarvest() {
  const filter = $("harvestFilter").value;
  const rows = estado.harvests
    .filter(r => !filter || r.unit === filter)
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  $("harvestTable").innerHTML = rows.length
    ? '<div class="tablewrap"><table><thead><tr><th>Fecha</th><th>Unidad y variedad</th><th>ha</th><th>Toneladas</th><th>t/ha</th><th>Calibre</th><th>Calidad</th><th>Notas</th><th></th></tr></thead><tbody>' +
      rows.map(r =>
        "<tr><td>" + esc(fmtDate(r.date)) + "</td>" +
        "<td>" + esc(label(unit(r.unit))) + " · " + esc(r.variety) + "</td>" +
        "<td>" + fmtNum(r.area) + "</td>" +
        "<td>" + fmtNum(r.tons) + "</td>" +
        "<td>" + (r.area ? fmtNum(r.tons / r.area) : "—") + "</td>" +
        "<td>" + esc(r.caliber) + "</td>" +
        "<td>" + (tieneCalidad(r) ? fmtNum(r.quality) + "%" : "—") + "</td>" +
        "<td>" + esc(r.notes) + "</td>" +
        '<td><button class="btn" data-harvest-edit="' + esc(r.id) + '">Editar</button> <button class="btn danger" data-harvest-del="' + esc(r.id) + '">Borrar</button></td></tr>'
      ).join("") +
      "</tbody></table></div>"
    : '<div class="empty">No hay registros de cosecha.</div>';

  renderProductionChart(rows);
  renderCaliberChart(rows);
  renderHarvestSummary(rows);
}

function clearHarvest() {
  const f = harvestForm();
  f.reset();
  f.elements.id.value = "";
  f.elements.date.value = dateToday();
  const u = unit(f.elements.unit.value);
  f.elements.area.value = u.ha;
  optionVariety(f.elements.variety, u.crop);
}

function saveHarvest(e) {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(harvestForm()));
  const x = {
    ...d,
    id: d.id || newRecordId("harv"),
    area: +d.area || 0,
    tons: +d.tons || 0,
    quality: d.quality === "" ? null : +d.quality  // vacío = sin dato, no 0 %
  };
  const i = estado.harvests.findIndex(r => r.id === x.id);
  if (i >= 0) estado.harvests[i] = x;
  else estado.harvests.unshift(x);
  save();
  clearHarvest();
  renderHarvest();
  alert("Cosecha guardada.");
}

function editHarvest(id) {
  const x = estado.harvests.find(r => r.id === id);
  if (!x) return;
  const f = harvestForm();
  f.reset();
  Object.keys(x).forEach(k => { if (f.elements[k]) f.elements[k].value = x[k] ?? ""; });
  optionVariety(f.elements.variety, unit(x.unit).crop, x.variety);
  f.scrollIntoView({ behavior: "smooth" });
}

function exportHarvestCSV() {
  exportCSV("Cosecha_y_calidad.csv", [
    ["Fecha", "Unidad", "Variedad", "ha", "Toneladas", "Calibre", "Calidad %", "Notas"],
    ...estado.harvests.map(r => [r.date, label(unit(r.unit)), r.variety, r.area, r.tons, r.caliber, r.quality, r.notes])
  ]);
}

function initCosecha() {
  const f = harvestForm();
  f.onsubmit = saveHarvest;
  f.elements.unit.onchange = () => {
    const u = unit(f.elements.unit.value);
    optionVariety(f.elements.variety, u.crop);
    if (!f.elements.id.value) f.elements.area.value = u.ha;
  };
  $("clearHarvest").onclick = clearHarvest;
  $("harvestTable").onclick = e => {
    const edit = e.target.closest("[data-harvest-edit]");
    const del = e.target.closest("[data-harvest-del]");
    if (edit) editHarvest(edit.dataset.harvestEdit);
    if (del) {
      if (!confirm("¿Borrar este registro de cosecha? Esta acción no se puede deshacer.")) return;
      estado.harvests = estado.harvests.filter(r => r.id !== del.dataset.harvestDel);
      save();
      renderHarvest();
    }
  };
  $("harvestFilter").onchange = renderHarvest;
  $("exportHarvest").onclick = exportHarvestCSV;
  $("printHarvest").onclick = () => window.print();
}
