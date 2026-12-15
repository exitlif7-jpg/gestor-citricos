"use strict";
// Pestaña "Recomendaciones": formulario, hoja de aplicación, lote y recomendaciones guardadas.

const recipeForm = () => $("recipeForm");

/** Capacidad del tanque elegida (o el volumen personalizado). */
function tankL(f) {
  return f.elements.tank.value === "custom" ? (+f.elements.tankCustom.value || 0) : (+f.elements.tank.value || 0);
}

/** Lee el formulario y devuelve la recomendación como objeto. */
function recData() {
  const f = recipeForm();
  const d = Object.fromEntries(new FormData(f));
  return {
    ...d,
    id: d.id || "rec" + Date.now(),
    area: +d.area || 0,
    tank: tankL(f),
    waterHa: +d.waterHa || 0,
    products: all("#productRows .ingredient").map(row => ({
      name: row.querySelector("[name=product]").value.trim(),
      dose: +row.querySelector("[name=dose]").value || 0,
      unit: row.querySelector("[name=doseUnit]").value
    })).filter(p => p.name)
  };
}

function addProduct(p = {}) {
  const row = document.createElement("div");
  row.className = "ingredient";
  row.innerHTML =
    '<input name="product" placeholder="Nombre del producto" value="' + esc(p.name || "") + '">' +
    '<input name="dose" type="number" min="0" step=".001" placeholder="Dosis" value="' + esc(p.dose || "") + '">' +
    '<select name="doseUnit">' + ["L/ha", "kg/ha", "g/ha", "mL/ha"].map(x => "<option" + (x === (p.unit || "L/ha") ? " selected" : "") + ">" + x + "</option>").join("") + "</select>" +
    '<button class="btn danger noPrint" type="button" aria-label="Quitar producto">Quitar</button>';
  row.querySelector("button").onclick = () => { row.remove(); renderSheet(); };
  $("productRows").append(row);
}

function renderSheet() {
  const x = recData();
  const u = unit(x.unit);
  const coverage = haPorTanque(x.tank, x.waterHa);
  const tanksPerHa = tanquesPorHa(x.tank, x.waterHa);

  $("tanksHa").value = tanksPerHa ? fmtNum(tanksPerHa) : "";
  $("haTank").value = coverage ? fmtNum(coverage) : "";

  const productRows = x.products.map(p => {
    const baseUnit = esc(p.unit.split("/")[0]);
    return "<tr><td>" + esc(p.name) + "</td>" +
      "<td>" + fmtNum(p.dose) + " " + esc(p.unit) + "</td>" +
      '<td class="operator">' + fmtNum(productoPorTanque(p.dose, x.tank, x.waterHa)) + " " + baseUnit + "</td>" +
      '<td class="supply">' + fmtNum(totalRequerido(p.dose, x.area)) + " " + baseUnit + "</td></tr>";
  }).join("");

  $("applicationSheet").innerHTML =
    "<h3>" + esc(x.name || "Hoja de aplicación") + "</h3>" +
    "<div><b>" + esc(fmtDate(x.applicationDate)) + "</b> · " + esc(label(u)) + " · " + esc(x.variety || "") + " · " + esc(x.stage || "") + "</div>" +
    "<p>Equipo: <b>" + esc(x.equipment || "") + "</b> · Tanque: <b>" + fmtNum(x.tank) + " L</b> · Gasto: <b>" + fmtNum(x.waterHa) + " L/ha</b>" +
    " · Cobertura: <b>" + fmtNum(coverage) + " ha/tanque</b> · Tanques requeridos: <b>" + fmtNum(tanquesRequeridos(x.area, x.tank, x.waterHa)) + "</b>" +
    " · Agua total: <b>" + fmtNum(aguaTotal(x.area, x.waterHa)) + " L</b></p>" +
    '<div class="dose-legend"><span><i class="swatch operator"></i>Aplicación por tanque</span><span><i class="swatch supply"></i>Total requerido</span></div>' +
    '<div class="tablewrap"><table><thead><tr><th>Producto</th><th>Dosis por ha</th><th class="operator">Producto por tanque</th><th class="supply">Total requerido</th></tr></thead>' +
    "<tbody>" + productRows + "</tbody></table></div>" +
    "<p>" + esc(x.notes || "") + "</p>";
}

function renderSaved() {
  $("savedCount").textContent = estado.recipes.length;
  $("savedList").innerHTML = estado.recipes.length
    ? estado.recipes.map(r =>
        '<article class="saved"><h3>' + esc(r.name) + "</h3>" +
        "<div>" + esc(r.applicationDate ? fmtDate(r.applicationDate) : "Sin fecha") + " · " + esc(label(unit(r.unit))) + " · " + esc(r.variety || "") + " · " + esc(r.stage) + "</div>" +
        '<div class="actions">' +
        '<button class="btn primary" data-consult="' + esc(r.id) + '">Consultar</button>' +
        '<button class="btn" data-editrecipe="' + esc(r.id) + '">Editar</button>' +
        '<button class="btn orange" data-addunit="' + esc(r.id) + '">Agregar otra unidad</button>' +
        '<button class="btn danger" data-delrecipe="' + esc(r.id) + '">Borrar</button>' +
        "</div></article>"
      ).join("")
    : '<p class="empty">No hay recomendaciones guardadas.</p>';
}

/** Muestra/oculta el campo de volumen personalizado según el tanque elegido. */
function syncTankCustom() {
  const f = recipeForm();
  const custom = f.elements.tank.value === "custom";
  $("tankCustomWrap").classList.toggle("hidden", !custom);
  f.elements.tankCustom.required = custom;
}

/** Carga una recomendación en el formulario. asNew=true la deja como copia sin guardar. */
function setRecipe(r, asNew = false) {
  const f = recipeForm();
  const u = unit(r.unit);
  f.reset();
  f.elements.id.value = asNew ? "" : (r.id || "");
  f.elements.unit.value = u.key;
  optionVariety(f.elements.variety, u.crop, r.variety);
  f.elements.stage.value = r.stage;
  f.elements.applicationDate.value = r.applicationDate || dateToday();
  f.elements.name.value = r.name;
  f.elements.area.value = r.area;
  f.elements.equipment.value = r.equipment;
  f.elements.tank.value = presetTanks.includes(String(r.tank)) ? String(r.tank) : "custom";
  syncTankCustom();
  f.elements.tankCustom.value = f.elements.tank.value === "custom" ? r.tank : "";
  f.elements.waterHa.value = r.waterHa;
  f.elements.notes.value = r.notes || "";
  $("productRows").innerHTML = "";
  (r.products || []).forEach(p => addProduct(p));
  renderSheet();
}

/** Cambia la unidad del formulario y ajusta variedades y superficie. */
function setRecipeUnit(u) {
  const f = recipeForm();
  f.elements.unit.value = u.key;
  optionVariety(f.elements.variety, u.crop);
  f.elements.area.value = u.ha;
}

function clearRecipe() {
  const f = recipeForm();
  f.reset();
  f.elements.id.value = "";
  f.elements.applicationDate.value = dateToday();
  $("productRows").innerHTML = "";
  syncTankCustom();
  setRecipeUnit(unit(f.elements.unit.value));
  renderSheet();
}

/** Valida el formulario; devuelve la recomendación o null si falta algo. */
function validRecipe() {
  if (!recipeForm().reportValidity()) return null;
  const x = recData();
  if (!x.products.length) {
    alert("Agrega al menos un producto.");
    return null;
  }
  return x;
}

function saveRecipeRecord() {
  const f = recipeForm();
  const x = validRecipe();
  if (!x) return;
  x.id = f.elements.id.value || newRecordId("rec");
  const i = estado.recipes.findIndex(r => r.id === x.id);
  if (i >= 0) estado.recipes[i] = x;
  else estado.recipes.unshift(x);
  save();
  renderSaved();
  updateRecommendationOptions();
  f.elements.id.value = x.id;
  renderSheet();
  alert("Recomendación guardada.");
}

function renderRecipeBatch() {
  const batch = estado.recipeBatch;
  $("recipeBatchCount").textContent = batch.length;
  $("addRecipeToBatch").textContent = "Agregar recomendación al lote (" + batch.length + ")";
  $("saveRecipeBatch").textContent = "Guardar todas (" + batch.length + ")";
  $("saveRecipeBatch").disabled = !batch.length;
  $("recipeBatchList").innerHTML = batch.length
    ? batch.map((r, i) =>
        '<article class="saved"><h3>' + esc(r.name) + "</h3>" +
        "<div>" + esc(fmtDate(r.applicationDate)) + " · " + esc(label(unit(r.unit))) + " · " + esc(r.variety) + " · " + esc(r.stage) + " · " + r.products.length + " productos</div>" +
        '<div class="actions"><button class="btn" data-editdraft="' + i + '">Editar</button><button class="btn danger" data-removedraft="' + i + '">Quitar</button></div></article>'
      ).join("")
    : '<div class="empty">Agrega una o varias recomendaciones y guárdalas juntas.</div>';
}

function saveRecipeBatch() {
  if (!estado.recipeBatch.length) return;
  const rows = estado.recipeBatch.map(({ id, draftId, ...rest }) => ({ ...rest, id: newRecordId("rec") }));
  estado.recipes = [...rows, ...estado.recipes];
  save();
  renderSaved();
  updateRecommendationOptions();
  estado.recipeBatch = [];
  renderRecipeBatch();
  alert(rows.length + " recomendaciones guardadas por unidad productiva.");
}

function closeSavedFolder() {
  $("savedFolder").classList.add("hidden");
  $("toggleSaved").firstChild.textContent = "Abrir recomendaciones guardadas (";
}

function onSavedListClick(e) {
  const b = e.target.closest("button");
  if (!b) return;

  if (b.dataset.delrecipe) {
    const r = estado.recipes.find(x => x.id === b.dataset.delrecipe);
    if (!confirm('¿Borrar la recomendación "' + (r?.name || "") + '"? Esta acción no se puede deshacer.')) return;
    estado.recipes = estado.recipes.filter(x => x.id !== b.dataset.delrecipe);
    save();
    renderSaved();
    updateRecommendationOptions();
    return;
  }

  const id = b.dataset.consult || b.dataset.editrecipe || b.dataset.addunit;
  const r = estado.recipes.find(x => x.id === id);
  if (!r) return;
  const copyToNextUnit = !!b.dataset.addunit;
  setRecipe(r, copyToNextUnit);
  if (copyToNextUnit) {
    setRecipeUnit(nextUnit(r.unit));
    renderSheet();
  }
  closeSavedFolder();
  navigate("recipes");
}

function exportRecipeCSV() {
  const x = recData();
  exportCSV("Hoja_de_aplicacion.csv", [
    ["Fecha de aplicación", x.applicationDate],
    ["Unidad", label(unit(x.unit))],
    ["Variedad", x.variety],
    ["Etapa", x.stage],
    ["Equipo", x.equipment],
    ["Tanque L", x.tank],
    ["Gasto L/ha", x.waterHa],
    ["Superficie ha", x.area],
    ["Hectáreas/tanque", haPorTanque(x.tank, x.waterHa)],
    ["Producto", "Dosis/ha", "Unidad", "Producto por tanque", "Total requerido"],
    ...x.products.map(p => [p.name, p.dose, p.unit, productoPorTanque(p.dose, x.tank, x.waterHa), totalRequerido(p.dose, x.area)]),
    ["Indicaciones", x.notes]
  ]);
}

function initRecomendaciones() {
  const f = recipeForm();

  f.elements.unit.onchange = () => {
    const u = unit(f.elements.unit.value);
    optionVariety(f.elements.variety, u.crop);
    if (!f.elements.id.value) f.elements.area.value = u.ha;
    renderSheet();
  };
  f.elements.tank.onchange = () => { syncTankCustom(); renderSheet(); };
  // Cualquier cambio en el formulario (incluidos productos) actualiza la hoja.
  f.addEventListener("input", renderSheet);
  f.addEventListener("change", renderSheet);
  f.onsubmit = e => { e.preventDefault(); saveRecipeRecord(); };

  $("addProduct").onclick = () => { addProduct(); renderSheet(); };
  $("clearRecipe").onclick = clearRecipe;

  $("addRecipeToBatch").onclick = () => {
    const x = validRecipe();
    if (!x) return;
    x.id = "";
    estado.recipeBatch.push(x);
    renderRecipeBatch();
    clearRecipe();
  };
  $("recipeBatchList").onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    const i = Number(b.dataset.editdraft ?? b.dataset.removedraft);
    if (!Number.isInteger(i) || !estado.recipeBatch[i]) return;
    const [draft] = estado.recipeBatch.splice(i, 1);
    renderRecipeBatch();
    if (b.dataset.editdraft !== undefined) {
      setRecipe(draft, true);
      navigate("recipes");
    }
  };
  $("saveRecipeBatch").onclick = saveRecipeBatch;
  $("clearRecipeBatch").onclick = () => { estado.recipeBatch = []; renderRecipeBatch(); };

  $("toggleSaved").onclick = () => {
    const folder = $("savedFolder");
    folder.classList.toggle("hidden");
    $("toggleSaved").firstChild.textContent = folder.classList.contains("hidden") ? "Abrir recomendaciones guardadas (" : "Cerrar recomendaciones guardadas (";
  };
  $("savedList").onclick = onSavedListClick;

  $("exportRecipe").onclick = exportRecipeCSV;
  $("printRecipe").onclick = () => {
    document.body.classList.add("print-sheet");
    window.print();
    setTimeout(() => document.body.classList.remove("print-sheet"), 1000);
  };
}
