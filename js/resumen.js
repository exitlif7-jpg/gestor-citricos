"use strict";
// Pestaña "Resumen": superficie, lotes por rancho, pendientes y diagnóstico de suelo.
// El calendario completo está en programa.js.

const arbolesDe = u => Math.round(u.ha * u.arbHa);

function renderHome() {
  renderKpis();
  renderRanchos();
  renderPending();
  renderDiagnosticoSuelo();
}

function renderKpis() {
  const ranchos = new Set(units.map(u => u.ranch)).size;
  const totalHa = units.reduce((s, u) => s + u.ha, 0);
  const totalArb = units.reduce((s, u) => s + arbolesDe(u), 0);
  const porCultivo = ["Limón", "Toronja", "Naranja"].map(crop => {
    const us = units.filter(u => u.crop === crop);
    return { crop, ha: us.reduce((s, u) => s + u.ha, 0), lotes: us.length, arb: us.reduce((s, u) => s + arbolesDe(u), 0) };
  });
  $("kpis").innerHTML =
    '<article class="card kpi"><div class="label">Superficie total</div><div class="num">' + totalHa + ' ha</div><div class="small">' + units.length + " lotes · " + ranchos + " ranchos · ≈ " + fmtNum(totalArb) + " árboles</div></article>" +
    porCultivo.map(c =>
      '<article class="card kpi" style="--cultivo:' + cropColors[c.crop] + '"><div class="label"><i class="punto-cultivo"></i>' + esc(c.crop) + '</div><div class="num">' + c.ha + ' ha</div>' +
      '<div class="small">' + Math.round(c.ha / totalHa * 100) + " % · " + c.lotes + (c.lotes === 1 ? " lote" : " lotes") + " · ≈ " + fmtNum(c.arb) + " árboles</div></article>"
    ).join("");
}

/** Lotes agrupados por rancho, con lo que interesa en campo: edad, marco, árboles y pendientes. */
function renderRanchos() {
  const ranchos = [...new Set(units.map(u => u.ranch))];
  $("ranchos").innerHTML = ranchos.map(r => {
    const lotes = units.filter(u => u.ranch === r);
    const ha = lotes.reduce((s, u) => s + u.ha, 0);
    return '<article class="rancho"><header><h3>' + esc(r) + '</h3><span>' + ha + " ha" + (lotes.length > 1 ? " · " + lotes.length + " lotes" : "") + "</span></header>" +
      lotes.map(u => {
        const pend = estado.activities.filter(a => a.unit === u.key && !["Realizada", "Cancelada"].includes(a.status)).length;
        const ton = estado.harvests.filter(h => h.unit === u.key).reduce((s, h) => s + (Number(h.tons) || 0), 0);
        return '<div class="lote" style="--cultivo:' + cropColors[u.crop] + '">' +
          '<div class="lote-top"><span class="cultivo">' + esc(u.crop) + "</span>" + (u.joven ? '<span class="tag-joven">Joven</span>' : "") +
            '<b class="lote-ha">' + u.ha + " ha</b></div>" +
          '<dl class="lote-datos">' +
            "<div><dt>Edad</dt><dd>" + esc(u.age) + "</dd></div>" +
            "<div><dt>Marco</dt><dd>" + esc(u.marco) + "</dd></div>" +
            "<div><dt>Árboles</dt><dd>≈ " + fmtNum(arbolesDe(u)) + "</dd></div>" +
          "</dl>" +
          '<div class="lote-pie"><span class="' + (pend ? "pend" : "") + '">' + (pend ? pend + (pend === 1 ? " labor pendiente" : " labores pendientes") : "Sin pendientes") + "</span>" +
            (ton ? "<span>" + fmtNum(Math.round(ton * 10) / 10) + " t cosechadas</span>" : "") +
            '<button class="btn noPrint" data-lote-programa="' + esc(u.key) + '">Ver programa</button></div>' +
        "</div>";
      }).join("") +
      "</article>";
  }).join("");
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

// ---------------------------------------------------------------------------
// Diagnóstico de suelo (12 tablas)
// ---------------------------------------------------------------------------

const NIVEL_TEXTO = { rojo: "Limitante", ambar: "Atención", verde: "Adecuado" };

/** Indicadores del suelo: rango medido en las 12 tablas, nivel y cómo lo atiende el programa. */
function indicadoresSuelo() {
  const rango = campo => {
    const v = TABLAS_SUELO.map(t => t[campo]);
    return [Math.min(...v), Math.max(...v)];
  };
  const tablasDonde = fn => TABLAS_SUELO.filter(fn).map(t => t.tabla);
  const [phMin, phMax] = rango("ph"), [moMin, moMax] = rango("mo"), [pMin, pMax] = rango("p"), [kMin, kMax] = rango("k");
  const moBaja = tablasDonde(t => t.mo < 1);
  const mnBajo = tablasDonde(t => t.mn === "Bajo");
  const atiende = tema => (PROGRAMA_ATIENDE.find(([t]) => t === tema) || [])[2] || "";
  return [
    { nombre: "Nitrógeno", valor: SUELO_COMUN.n, nivel: "rojo", nota: atiende("Nitrógeno") },
    { nombre: "Materia orgánica", valor: moMin.toFixed(2) + " – " + moMax.toFixed(2) + " %", nivel: "rojo", nota: "Baja en tablas " + moBaja.join(", ") + ". " + atiende("Materia orgánica") },
    { nombre: "pH", valor: phMin.toFixed(1) + " – " + phMax.toFixed(1), nivel: "ambar", nota: "Ácido. " + atiende("pH") },
    { nombre: "Fósforo", valor: pMin + " – " + pMax + " ppm", nivel: "ambar", nota: "Medio. P con fosfitos y fósforo foliar en etapas clave." },
    { nombre: "Potasio", valor: kMin + " – " + kMax + " ppm", nivel: "ambar", nota: "Medio. K reducido en suelo y reforzado foliar en cuajado y calibre." },
    { nombre: "Manganeso", valor: mnBajo.length + " de 12 bajas", nivel: "ambar", nota: "Bajo en tablas " + mnBajo.join(" y ") + ". Quelatados en prefloración y floración." },
    { nombre: "Zinc", valor: SUELO_COMUN.zn, nivel: "ambar", nota: "Zinc quelatado en prefloración, floración y brotes." },
    { nombre: "Boro", valor: "En el " + SUELO_COMUN.b.toLowerCase(), nivel: "ambar", nota: "Boro foliar en brotación, floración y cuajado." },
    { nombre: "Magnesio", valor: SUELO_COMUN.mg, nivel: "verde", nota: atiende("Magnesio") },
    { nombre: "Calcio", valor: SUELO_COMUN.ca, nivel: "verde", nota: "Sin aporte al suelo; calcio foliar en cuajado y calibre para firmeza del fruto." }
  ];
}

function celdaNivel(valor, rojo, ambar) {
  const clase = valor < rojo ? "lvl-rojo" : valor <= ambar ? "lvl-ambar" : "lvl-verde";
  return '<td class="' + clase + '">' + valor.toFixed(2) + "</td>";
}

function renderDiagnosticoSuelo() {
  const tablas =
    '<div class="tablewrap"><table class="compact suelo-tabla"><thead><tr><th>Tabla</th><th>pH</th><th>M.O. %</th><th>P ppm</th><th>K ppm</th><th>Mn</th></tr></thead><tbody>' +
    TABLAS_SUELO.map(t => "<tr><td>Tabla " + t.tabla + "</td>" + celdaNivel(t.ph, 5.5, 6.0) + celdaNivel(t.mo, 1.0, 1.5) + "<td>" + t.p + "</td><td>" + t.k + '</td><td class="' + (t.mn === "Bajo" ? "lvl-rojo" : "") + '">' + esc(t.mn) + "</td></tr>").join("") +
    "</tbody></table></div>" +
    '<p class="small leyenda"><i class="lvl-rojo"></i>Limitante <i class="lvl-ambar"></i>Medio o límite <i class="lvl-verde"></i>Suficiente · En las 12 tablas: N ' + esc(SUELO_COMUN.n.toLowerCase()) + ", Ca " + esc(SUELO_COMUN.ca.toLowerCase()) + ", Mg " + esc(SUELO_COMUN.mg.toLowerCase()) + ", Zn " + esc(SUELO_COMUN.zn.toLowerCase()) + ", B en el " + esc(SUELO_COMUN.b.toLowerCase()) + ".</p>";

  const granular =
    '<div class="tablewrap"><table class="compact"><thead><tr><th>Rancho · cultivo</th><th>ha</th><th>Urea kg/ha</th><th>Sulfato K kg/ha</th><th>Urea t</th><th>Sulfato K t</th><th>Total t</th><th>Bultos 50 kg</th></tr></thead><tbody>' +
    units.map(u => {
      const r = GRANULAR[u.key];
      return "<tr><td>" + esc(label(u)) + ' <span class="small">' + esc(u.age) + "</span></td><td>" + u.ha + "</td><td>" + r.ureaKgHa + "</td><td>" + r.potasioKgHa + "</td><td>" +
        fmtNum(r.ureaT) + "</td><td>" + fmtNum(r.potasioT) + "</td><td><b>" + fmtNum(r.totalT) + "</b></td><td>" + fmtNum(r.bultos) + "</td></tr>";
    }).join("") +
    "</tbody><tfoot><tr><td>Total</td><td>" + GRANULAR_TOTAL.ha + "</td><td></td><td></td><td>" + fmtNum(GRANULAR_TOTAL.ureaT) + "</td><td>" + GRANULAR_TOTAL.potasioT.toFixed(1) + "</td><td>" + fmtNum(GRANULAR_TOTAL.totalT) + "</td><td>" + fmtNum(GRANULAR_TOTAL.bultos) + "</td></tr></tfoot></table></div>" +
    '<div class="aplica">' + APLICACIONES_SUELO.map(a => '<div><span class="code sm">' + a.codigo + "</span><div><b>" + esc(a.periodo) + "</b> · " + esc(a.queSeAplica) + '<div class="small">' + esc(a.paraQue) + "</div></div></div>").join("") + "</div>";

  $("diagnosticoSuelo").innerHTML =
    '<div class="indicadores">' + indicadoresSuelo().map(i =>
      '<div class="indicador ' + i.nivel + '"><div class="ind-top"><span>' + esc(i.nombre) + '</span><em>' + NIVEL_TEXTO[i.nivel] + "</em></div>" +
      "<b>" + esc(i.valor) + "</b><p>" + esc(i.nota) + "</p></div>"
    ).join("") + "</div>" +
    '<details class="desplegable"><summary>Resultados por tabla <span class="small">pH, M.O., P, K y Mn de las 12 tablas</span></summary>' + tablas + "</details>" +
    '<details class="desplegable"><summary>Nutrición al suelo 2027 <span class="small">urea y sulfato de potasio por lote · ' + fmtNum(GRANULAR_TOTAL.bultos) + " bultos</span></summary>" + granular + "</details>";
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
  // "Ver programa" de un lote: abre el calendario ya filtrado a ese lote.
  $("ranchos").onclick = e => {
    const b = e.target.closest("[data-lote-programa]");
    if (!b) return;
    const u = unit(b.dataset.lotePrograma);
    prog.grupo = Object.values(GRUPOS).find(g => g.cultivos.includes(u.crop)).id;
    prog.lote = u.key;
    guardarPreferencias();
    renderPrograma();
    navigate("programa");
    mostrarMesEnGantt();
  };
  $("printHome").onclick = () => window.print();
}
