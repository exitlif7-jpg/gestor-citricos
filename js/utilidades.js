"use strict";
// Funciones de apoyo que usan todas las secciones.

const $ = id => document.getElementById(id);
const all = selector => [...document.querySelectorAll(selector)];

/** Escapa texto antes de insertarlo como HTML (evita inyección de código). */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const fmtNum = n => new Intl.NumberFormat("es-MX", { maximumFractionDigits: 3 }).format(Number(n) || 0);

/** "2026-12-15" → "15/12/2026" */
function fmtDate(s) {
  if (!s) return "";
  const [y, m, d] = String(s).split("-");
  return d && m && y ? d + "/" + m + "/" + y : String(s);
}

/** Fecha de hoy según el reloj local (no UTC). */
function dateToday() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

function newRecordId(prefix) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/** Busca una unidad; si ya no existe devuelve un marcador visible en vez de otra unidad. */
function unit(key) {
  return units.find(u => u.key === key) || { key: key || "", ranch: "Unidad no encontrada", crop: "Limón", age: "", ha: 0 };
}
const label = u => u.ranch + " (" + u.crop + ")";

/** La unidad siguiente en la lista (para "agregar otra unidad"). */
function nextUnit(key) {
  const i = units.findIndex(u => u.key === key);
  return units[(i + 1 + units.length) % units.length];
}

function optionUnits(select, includeAll = false) {
  select.innerHTML = (includeAll ? '<option value="">Todas las unidades</option>' : "") +
    units.map(u => '<option value="' + esc(u.key) + '">' + esc(label(u)) + " · " + u.ha + " ha</option>").join("");
}

function optionVariety(select, crop, value) {
  select.innerHTML = varieties[crop].map(v => "<option>" + esc(v) + "</option>").join("");
  if (value && [...select.options].some(o => o.value === value)) select.value = value;
}

/** Selector de estado para una labor. */
function statusSelect(id, current) {
  return '<select data-status="' + esc(id) + '">' +
    activityStatuses.map(s => "<option" + (s === current ? " selected" : "") + ">" + s + "</option>").join("") +
    "</select>";
}

function navigate(id) {
  all(".view").forEach(v => v.classList.toggle("active", v.id === id));
  all(".nav [data-tab]").forEach(b => b.classList.toggle("active", b.dataset.tab === id));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function downloadBlob(blob, fileName) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1200);
}

/** Descarga filas como CSV compatible con Excel (UTF-8 con BOM). */
function exportCSV(fileName, rows) {
  const quote = x => '"' + String(x ?? "").replace(/"/g, '""') + '"';
  const text = "﻿" + rows.map(r => r.map(quote).join(",")).join("\r\n");
  downloadBlob(new Blob([text], { type: "text/csv;charset=utf-8" }), fileName);
}
