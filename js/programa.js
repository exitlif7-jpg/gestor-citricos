"use strict";
// Pestaña "Programa anual": calendario de manejo Dic 2026 – Nov 2027.
// Todo gira alrededor del calendario: al tocar una barra (o un mes) se abre su ficha.
// Usa los datos de programa-datos.js y las funciones puras de calculos.js.

const PROG_PREFS_KEY = "citrus_manager.programa.v1";

// Estado de la pantalla (no son datos del rancho: solo qué está mirando el usuario).
const prog = { grupo: "limon", lote: "", mes: 0, buscar: "", plegadas: {} };
// Ficha abierta: { filaId, mes, pos } o { resumenMes: n }. Sirve para las flechas ‹ ›.
let fichaActual = null;

/** Quita acentos y mayúsculas para buscar "psilido" y encontrar "Psílido". */
const normalizar = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const grupoActual = () => GRUPOS[prog.grupo];
const unidadesGrupo = (g = grupoActual()) => units.filter(u => g.cultivos.includes(u.crop));
const loteActual = () => (prog.lote ? unit(prog.lote) : null);
/** Unidades que cubre la vista: el lote elegido o todas las del grupo. */
const unidadesEnVista = () => (prog.lote ? [unit(prog.lote)] : unidadesGrupo());
const nombreMes = i => CICLO.meses[i].nombre + " " + CICLO.meses[i].anio;
const mesHoy = () => indiceCiclo(dateToday(), CICLO.inicio);

/** "Feb – Abr", "med. Mar – May", "Jun". */
function rangoMeses(de, hasta) {
  const ini = (de % 1 ? "med. " : "") + CICLO.meses[Math.floor(de)].abbr;
  const fin = (hasta % 1 ? "med. " : "") + CICLO.meses[Math.ceil(hasta) - 1].abbr;
  return ini === fin ? ini : ini + " – " + fin;
}

// Palabras con las que cada plaga aparece en la columna "protección" de las pasadas.
const PALABRAS_RIESGO = {
  psilido: ["psilido"], minador: ["minador"], trips: ["trips"], acaros: ["acaros"],
  tizon: ["tizon", "antracnosis"], phytophthora: ["phytophthora", "gomosis"],
  mancha: ["mancha", "rona"], mosca: ["mosca"]
};

function guardarPreferencias() {
  try {
    localStorage.setItem(PROG_PREFS_KEY, JSON.stringify({ grupo: prog.grupo, lote: prog.lote, plegadas: prog.plegadas }));
  } catch (e) { /* sin espacio o modo privado: no pasa nada */ }
}

function cargarPreferencias() {
  try {
    const p = JSON.parse(localStorage.getItem(PROG_PREFS_KEY) || "{}");
    if (GRUPOS[p.grupo]) prog.grupo = p.grupo;
    if (p.lote && unidadesGrupo().some(u => u.key === p.lote)) prog.lote = p.lote;
    if (p.plegadas && typeof p.plegadas === "object") prog.plegadas = p.plegadas;
  } catch (e) { /* preferencias dañadas: se usan las de fábrica */ }
}

// ---------------------------------------------------------------------------
// Modelo de filas del calendario
// ---------------------------------------------------------------------------

/** Etiqueta corta de una ventana de plaga: "A · Brote de verano". */
function textoVentana(t) {
  const generico = t.texto === "Monitoreo" || t.texto === "Ventana de control";
  return t.tipo + (generico ? "" : " · " + t.texto);
}

function filaLabor(l) {
  return {
    id: l.id, tipo: "labor", ref: l,
    nombre: l.nombre,
    nota: l.soloJovenes ? "Plantaciones jóvenes" : "",
    tramos: mesesATramos(l.meses).map(t => ({ ...t, texto: "", detalle: l.detalle, clase: "l-" + l.seccion }))
  };
}

function filaRiesgo(p) {
  const info = INGREDIENTES[p.id];
  return {
    id: p.id, tipo: "riesgo", ref: p,
    nombre: p.nombre,
    busca: info ? info.ingredientes + " " + info.cuando : "",
    tramos: p.tramos.map(t => ({ ...t, etiqueta: t.texto, texto: textoVentana(t), clase: t.tipo === "A" ? "v-a" : "v-m" }))
  };
}

/** Las 6 secciones del calendario para un grupo de cultivo. */
function seccionesPrograma(g = grupoActual()) {
  const pasada = (p, clase) => ({
    de: p.mes, hasta: p.mes + 1, texto: p.codigo, detalle: p.etapa, clase, ref: p,
    busca: [p.etapa, ...p.nutricion, ...p.bio, ...p.proteccion].join(" ")
  });
  return [
    {
      id: "fenologia", titulo: "Clima y fenología",
      filas: [
        { id: "clima", tipo: "clima", nombre: "Clima", tramos: CLIMA.map(t => ({ ...t })) },
        ...g.fenologia.map(f => ({ id: f.id, tipo: "fenologia", ref: f, nombre: f.nombre, tramos: f.tramos.map(t => ({ ...t, clase: "f-" + f.id })) }))
      ]
    },
    {
      id: "nutricion", titulo: "Nutrición",
      filas: [
        { id: "suelo", tipo: "suelo", nombre: "Suelo (granular)", tramos: APLICACIONES_SUELO.map(a => ({ de: a.de, hasta: a.hasta, texto: a.codigo, detalle: a.queSeAplica, clase: "n-suelo", ref: a, busca: "urea sulfato de potasio " + a.paraQue })) },
        { id: "foliar", tipo: "pasada", nombre: "Foliar", nota: g.prefijo + "1–" + g.prefijo + g.foliar.length, tramos: g.foliar.map(p => pasada(p, "n-foliar")) },
        { id: "raiz", tipo: "pasada", nombre: "Raíz", nota: "R1–R3", tramos: RAIZ.map(p => pasada(p, "n-raiz")) },
        { id: "analisis", tipo: "analisis", nombre: "Análisis", tramos: g.analisis.map(t => ({ ...t, clase: "n-analisis", detalle: t.texto === "Hoja" ? "Muestreo foliar" : "Análisis de suelo" })) }
      ]
    },
    { id: "plagas", titulo: "Plagas", filas: g.plagas.map(filaRiesgo) },
    { id: "enfermedades", titulo: "Enfermedades", filas: g.enfermedades.map(filaRiesgo) },
    { id: "podas", titulo: "Podas", filas: LABORES.filter(l => l.seccion === "podas").map(filaLabor) },
    { id: "huerto", titulo: "Manejo del huerto y suelo", filas: LABORES.filter(l => l.seccion === "huerto").map(filaLabor) }
  ];
}

function buscarFila(id) {
  for (const s of seccionesPrograma()) {
    const f = s.filas.find(x => x.id === id);
    if (f) return { ...f, seccion: s };
  }
  return null;
}

/** ¿La fila coincide con la búsqueda? Revisa nombre, textos de barras y contenido de pasadas. */
function filaCoincide(fila, q) {
  if (!q) return true;
  const texto = [fila.nombre, fila.nota, fila.busca, ...fila.tramos.map(t => [t.texto, t.detalle, t.busca].join(" "))].join(" ");
  return normalizar(texto).includes(q);
}

function tramoCoincide(t, q) {
  return !q || normalizar([t.texto, t.detalle, t.busca].join(" ")).includes(q);
}

// ---------------------------------------------------------------------------
// Calendario
// ---------------------------------------------------------------------------

function renderPrograma() {
  if (!$("programa")) return;
  renderProgToolbar();
  renderProgGantt();
  $("progReglas").innerHTML = '<ul class="reglas">' + REGLAS.map(r => '<li><span class="tag">' + esc(r.tema) + "</span>" + esc(r.texto) + "</li>").join("") + "</ul>";
}

function renderProgToolbar() {
  const g = grupoActual();
  all("#progGrupo [data-grupo]").forEach(b => {
    const activo = b.dataset.grupo === prog.grupo;
    b.classList.toggle("active", activo);
    b.setAttribute("aria-pressed", activo);
  });

  const lista = unidadesGrupo();
  const ha = lista.reduce((s, u) => s + u.ha, 0);
  $("progLote").innerHTML = '<option value="">Todos los lotes · ' + ha + " ha</option>" +
    lista.map(u => '<option value="' + esc(u.key) + '"' + (u.key === prog.lote ? " selected" : "") + ">" + esc(label(u)) + " · " + u.ha + " ha</option>").join("");

  const enVista = unidadesEnVista();
  const arboles = enVista.reduce((s, u) => s + u.ha * u.arbHa, 0);
  const lote = loteActual();
  const partes = lote
    ? [lote.ha + " ha", lote.age, "marco " + lote.marco, lote.arbHa + " árb/ha", "≈ " + fmtNum(arboles) + " árboles"]
    : [enVista.length + " lotes", ha + " ha", "≈ " + fmtNum(arboles) + " árboles", "pasadas foliares " + g.prefijo + "1–" + g.prefijo + g.foliar.length];
  let nota = g.nota;
  if (lote && lote.crop === "Naranja") nota = "Naranja: mismo programa que toronja, con énfasis en potasio y calcio durante el calibre (calidad de jugo y firmeza de cáscara).";
  $("progContexto").innerHTML = partes.map(p => "<span>" + esc(p) + "</span>").join("") + (nota ? '<p class="prog-nota">' + esc(nota) + "</p>" : "");
}

function renderProgGantt() {
  const q = normalizar(prog.buscar.trim());
  const hoy = mesHoy();
  const col = (de, hasta) => "grid-column:" + (de * 2 + 2) + " / " + (hasta * 2 + 2);

  let html = '<div class="g-row g-head"><div class="g-label">Actividad</div>' +
    CICLO.meses.map((m, i) =>
      '<button type="button" class="g-month' + (i === prog.mes ? " sel" : "") + (hoy.enCiclo && hoy.indice === i ? " hoy" : "") + '" data-mes="' + i + '" style="' + col(i, i + 1) + '" title="Ver todo lo de ' + esc(nombreMes(i)) + '">' +
      esc(m.abbr) + "<small>" + m.anio + "</small></button>"
    ).join("") + "</div>";

  let visibles = 0;
  seccionesPrograma().forEach((s, n) => {
    const filas = s.filas.filter(f => filaCoincide(f, q));
    if (!filas.length) return;
    visibles += filas.length;
    const plegada = !q && prog.plegadas[s.id];
    html += '<div class="g-sec sec-' + s.id + '"><button type="button" data-sec="' + s.id + '" aria-expanded="' + !plegada + '">' +
      '<span class="chev">' + (plegada ? "▸" : "▾") + "</span> " + (n + 1) + " · " + esc(s.titulo) + ' <small>' + filas.length + "</small></button></div>";
    if (plegada) return;
    filas.forEach(f => {
      html += '<div class="g-row" data-fila="' + esc(f.id) + '">' +
        '<div class="g-label">' + esc(f.nombre) + (f.nota ? "<small>" + esc(f.nota) + "</small>" : "") + "</div>" +
        '<div class="g-track"></div>' +
        '<div class="g-sel" style="' + col(prog.mes, prog.mes + 1) + '"></div>' +
        f.tramos.map((t, i) =>
          '<button type="button" class="g-bar ' + esc(t.clase || "") + (q && !tramoCoincide(t, q) ? " dim" : "") + (t.texto ? "" : " punto") + '" data-tramo="' + i + '" style="' + col(t.de, t.hasta) + '" title="' +
          esc([t.texto || f.nombre, t.detalle, rangoMeses(t.de, t.hasta)].filter(Boolean).join(" · ")) + '">' + esc(t.texto) + "</button>"
        ).join("") +
        "</div>";
    });
  });
  if (!visibles) html += '<div class="empty">Nada coincide con «' + esc(prog.buscar) + "». Prueba con otro nombre de plaga, nutriente o labor.</div>";
  $("progGantt").innerHTML = html;
  mostrarMesEnGantt();
}

/** En pantallas angostas el calendario se desplaza de lado: deja visible el mes elegido. */
function mostrarMesEnGantt() {
  const wrap = $("progGantt").parentElement;
  const sel = $("progGantt").querySelector(".g-month.sel");
  const etiqueta = $("progGantt").querySelector(".g-head .g-label");
  if (!sel || !etiqueta || wrap.scrollWidth <= wrap.clientWidth) return;
  const izquierda = sel.getBoundingClientRect().left - wrap.getBoundingClientRect().left + wrap.scrollLeft;
  wrap.scrollLeft = Math.max(0, izquierda - etiqueta.offsetWidth - sel.offsetWidth);
}

/** Clic en el calendario: plegar secciones, abrir la ficha de un mes o de una barra. */
function onProgGanttClick(e) {
  const sec = e.target.closest("[data-sec]");
  if (sec) {
    prog.plegadas[sec.dataset.sec] = !prog.plegadas[sec.dataset.sec];
    guardarPreferencias();
    renderProgGantt();
    return;
  }
  const head = e.target.closest("[data-mes]");
  if (head) { abrirFichaMes(Number(head.dataset.mes)); return; }

  const row = e.target.closest(".g-row[data-fila]");
  const track = row && row.querySelector(".g-track");
  if (!track) return;
  const fila = buscarFila(row.dataset.fila);
  const r = track.getBoundingClientRect();
  // Posición en meses (con decimales) donde cayó el clic; fuera del área de meses = clic en el nombre.
  let pos = (e.clientX - r.left) / r.width * 12;
  const bar = e.target.closest("[data-tramo]");
  const tramo = bar ? fila.tramos[Number(bar.dataset.tramo)] : null;
  if (tramo) pos = Math.min(Math.max(pos, tramo.de), tramo.hasta - 0.01);
  if (pos < 0 || pos >= 12) {
    const actual = fila.tramos.find(t => tramoEnMes(t, prog.mes));
    abrirFicha(fila.id, prog.mes, actual ? Math.max(actual.de, prog.mes) : null);
    return;
  }
  abrirFicha(fila.id, Math.floor(pos), pos);
}

// ---------------------------------------------------------------------------
// Fichas
// ---------------------------------------------------------------------------

const encabezadoFicha = ({ color, seccion, titulo, sub }) =>
  '<div class="ficha-marca ' + color + '">' + esc(seccion) + "</div>" +
  '<h2 id="fichaTitulo">' + titulo + "</h2>" + (sub ? '<p class="ficha-sub">' + sub + "</p>" : "");

function bloque(titulo, contenido, clase = "") {
  return '<section class="f-bloque ' + clase + '"><h3>' + esc(titulo) + "</h3>" + contenido + "</section>";
}

/** Botón-chip que abre otra ficha desde dentro de una ficha. */
function enlaceFicha(filaId, mes, texto, clase = "") {
  return '<button type="button" class="f-link ' + clase + '" data-abrir="' + esc(filaId) + '" data-mes="' + mes + '">' + texto + "</button>";
}

/** Tira de 12 meses: marca los meses activos y el mes elegido. */
function tiraMeses(tramos, mes, claseFn = () => "on") {
  return '<div class="f-tira" aria-hidden="true">' + CICLO.meses.map((m, i) => {
    const t = tramos.find(x => tramoEnMes(x, i));
    return '<span class="' + (t ? claseFn(t) : "") + (i === mes ? " sel" : "") + '">' + m.abbr.charAt(0) + "</span>";
  }).join("") + "</div>";
}

/** Lo que ocurre en un periodo: pasadas y ventanas de control, como enlaces. */
function enEstePeriodo(de, hasta, g = grupoActual()) {
  const ini = Math.floor(de), fin = Math.ceil(hasta);
  const pasadas = [...g.foliar.map(p => ["foliar", p]), ...RAIZ.map(p => ["raiz", p])]
    .filter(([, p]) => p.mes >= ini && p.mes < fin)
    .sort((a, b) => a[1].mes - b[1].mes);
  const control = [...g.plagas, ...g.enfermedades]
    .map(p => ({ p, t: p.tramos.find(t => t.tipo === "A" && t.de < hasta && t.hasta > de) }))
    .filter(x => x.t);
  const suelo = APLICACIONES_SUELO.filter(a => a.de < hasta && a.hasta > de);
  let html = "";
  if (pasadas.length || suelo.length) html += bloque("Nutrición en este periodo", '<div class="f-links">' +
    pasadas.map(([fila, p]) => enlaceFicha(fila, p.mes, '<b>' + esc(p.codigo) + "</b> " + esc(p.etapa) + ' <span class="small">' + CICLO.meses[p.mes].abbr + "</span>", fila === "raiz" ? "raiz" : "foliar")).join("") +
    suelo.map(a => enlaceFicha("suelo", Math.max(a.de, ini), "<b>" + a.codigo + "</b> Aplicación al suelo", "suelo")).join("") + "</div>");
  if (control.length) html += bloque("Ventanas de control en este periodo", '<div class="f-links">' +
    control.map(({ p, t }) => enlaceFicha(p.id, Math.floor(Math.max(t.de, de)), esc(p.nombre) + ' <span class="small">' + rangoMeses(t.de, t.hasta) + "</span>", "ctl")).join("") + "</div>");
  return html;
}

function fichaClima(fila, t, mes) {
  if (!t) return { cab: { color: "m-clima", seccion: "Clima", titulo: "Clima" }, cuerpo: "" };
  return {
    cab: { color: "m-clima", seccion: "Clima de la región", titulo: esc(t.texto), sub: rangoMeses(t.de, t.hasta) + " · " + esc(t.detalle) },
    cuerpo: tiraMeses(fila.tramos, mes, x => x.clase) + enEstePeriodo(t.de, t.hasta)
  };
}

function fichaFenologia(fila, t, mes) {
  const otros = '<div class="f-links">' + fila.tramos.map(x => enlaceFicha(fila.id, Math.floor(x.de), esc(x.texto) + ' <span class="small">' + rangoMeses(x.de, x.hasta) + "</span>")).join("") + "</div>";
  if (!t) return {
    cab: { color: "m-fen", seccion: "Fenología · " + fila.nombre, titulo: esc(fila.nombre), sub: "Sin etapa marcada en " + esc(nombreMes(mes)) },
    cuerpo: tiraMeses(fila.tramos, mes) + bloque("Periodos del ciclo", otros)
  };
  return {
    cab: { color: "m-fen", seccion: "Fenología · " + fila.nombre, titulo: esc(t.texto), sub: rangoMeses(t.de, t.hasta) + " · " + esc(grupoActual().nombre) },
    cuerpo: (t.detalle ? '<p class="f-lead">' + esc(t.detalle) + "</p>" : "") + tiraMeses(fila.tramos, mes) +
      enEstePeriodo(t.de, t.hasta) + (fila.tramos.length > 1 ? bloque("Otros periodos", otros) : "")
  };
}

function listaTecnica(titulo, items, clase) {
  return '<div class="tec ' + clase + '"><h4>' + esc(titulo) + "</h4><ul>" + items.map(i => "<li>" + esc(i) + "</li>").join("") + "</ul></div>";
}

function fichaPasada(fila, t, mes) {
  const esRaiz = fila.id === "raiz";
  const lista = fila.tramos.map(x => x.ref);
  if (!t) {
    const sig = lista.find(p => p.mes > mes), ant = [...lista].reverse().find(p => p.mes < mes);
    return {
      cab: { color: esRaiz ? "m-raiz" : "m-foliar", seccion: esRaiz ? "Programa radicular" : "Pasada foliar", titulo: "Sin pasada en " + esc(nombreMes(mes)) },
      cuerpo: tiraMeses(fila.tramos, mes) + '<div class="f-links">' +
        (ant ? enlaceFicha(fila.id, ant.mes, "‹ <b>" + esc(ant.codigo) + "</b> " + esc(ant.etapa) + ' <span class="small">' + CICLO.meses[ant.mes].abbr + "</span>") : "") +
        (sig ? enlaceFicha(fila.id, sig.mes, "<b>" + esc(sig.codigo) + "</b> " + esc(sig.etapa) + ' <span class="small">' + CICLO.meses[sig.mes].abbr + "</span> ›") : "") + "</div>"
    };
  }
  const p = t.ref;
  const clima = CLIMA.filter(c => tramoEnMes(c, p.mes)).map(c => '<span class="chip ' + c.clase + '">' + esc(c.texto) + "</span>").join("");
  return {
    cab: {
      color: esRaiz ? "m-raiz" : "m-foliar",
      seccion: (esRaiz ? "Programa radicular" : "Pasada foliar") + " · " + nombreMes(p.mes),
      titulo: '<span class="code">' + esc(p.codigo) + "</span> " + esc(p.etapa),
      sub: clima
    },
    cuerpo: '<div class="tec-grid">' +
        listaTecnica("Nutrición", p.nutricion, "nut") +
        listaTecnica("Bioestimulación", p.bio, "bio") +
        listaTecnica("Protección · según monitoreo", p.proteccion, "pro") +
      "</div>" +
      tiraMeses(fila.tramos, mes) +
      '<div class="f-acciones"><button class="btn primary" data-crear="' + esc(fila.id + ":" + p.codigo) + '">Crear recomendación con esta pasada</button>' +
      '<span class="small">Llena la recomendación con lote, fecha, etapa y nutrientes. Solo cambias cada nutriente por tu producto y su dosis.</span></div>'
  };
}

function tablaSuelo(a) {
  const filas = unidadesEnVista().map(u => {
    const g = GRANULAR[u.key];
    if (!g) return "";
    const r = repartoAplicacion(g, a);
    return "<tr><td>" + esc(label(u)) + "</td><td>" + u.ha + "</td>" +
      "<td>" + fmtNum(Math.round(r.ureaKg)) + " kg</td><td>" + r.ureaBultos + "</td>" +
      "<td>" + fmtNum(Math.round(r.potasioKg)) + " kg</td><td>" + r.potasioBultos + "</td>" +
      '<td class="noPrint"><button class="btn" data-suelo="' + esc(a.codigo + "|" + u.key) + '">Programar</button></td></tr>';
  }).join("");
  return '<div class="tablewrap"><table class="compact"><thead><tr><th>Lote</th><th>ha</th><th>Urea</th><th>Bultos</th><th>Sulfato de K</th><th>Bultos</th><th class="noPrint"></th></tr></thead><tbody>' + filas + "</tbody></table></div>";
}

function fichaSuelo(fila, t, mes) {
  const a = t ? t.ref : APLICACIONES_SUELO.find(x => x.de > mes) || APLICACIONES_SUELO[0];
  return {
    cab: {
      color: "m-suelo", seccion: "Aplicación al suelo · " + a.periodo,
      titulo: '<span class="code">' + a.codigo + "</span> " + esc(a.queSeAplica),
      sub: t ? esc(a.paraQue) : "Sin aplicación al suelo en " + esc(nombreMes(mes)) + ". La siguiente es " + a.codigo + " (" + esc(a.periodo.toLowerCase()) + ")."
    },
    cuerpo: tiraMeses(fila.tramos, mes) +
      bloque("Cantidades por lote" + (prog.lote ? "" : " · " + grupoActual().nombre), tablaSuelo(a) +
        '<p class="small">Al voleo, con humedad en el suelo. Son cantidades de toda la aplicación (no por mes), en bultos de 50 kg. Dosis anual por lote: Resumen → Diagnóstico de suelo.</p>') +
      (a.codigo === "A1" ? '<p class="small">Junto con el programa radicular R2 (junio).</p>' : "")
  };
}

function fichaAnalisis(fila, t, mes) {
  const hoja = t && t.texto === "Hoja";
  const texto = !t ? "" : hoja
    ? "Muestreo foliar en hojas de brote de primavera de 4–6 meses, en ramas sin fruto. Sirve para ajustar las pasadas del siguiente ciclo."
    : "Muestreo de suelo por tabla: pH, materia orgánica, N, P, K, Ca, Mg, Mn, Zn y B. Los resultados actuales están en Resumen → Diagnóstico de suelo.";
  return {
    cab: { color: "m-analisis", seccion: "Análisis", titulo: t ? (hoja ? "Muestreo foliar" : "Análisis de suelo") : "Sin análisis en " + esc(nombreMes(mes)), sub: t ? rangoMeses(t.de, t.hasta) : "" },
    cuerpo: (texto ? '<p class="f-lead">' + esc(texto) + "</p>" : "") + tiraMeses(fila.tramos, mes) +
      '<div class="f-links">' + fila.tramos.map(x => enlaceFicha("analisis", Math.floor(x.de), (x.texto === "Hoja" ? "Muestreo foliar" : "Análisis de suelo") + ' <span class="small">' + rangoMeses(x.de, x.hasta) + "</span>")).join("") + "</div>" +
      (t ? '<div class="f-acciones"><button class="btn primary" data-muestreo="' + (hoja ? "hoja" : "suelo") + '">Programar muestreo</button>' + (hoja ? "" : '<button class="btn" data-ir="home">Ver diagnóstico de suelo</button>') + "</div>" : "")
  };
}

function fichaRiesgo(fila, t, mes) {
  const p = fila.ref;
  const info = INGREDIENTES[p.id] || {};
  const esEnf = fila.seccion.id === "enfermedades";
  const estadoMes = !t ? '<span class="f-estado off">Sin ventana en ' + esc(CICLO.meses[mes].nombre.toLowerCase()) + "</span>"
    : t.tipo === "A" ? '<span class="f-estado a">Ventana de control · ' + esc(CICLO.meses[mes].nombre.toLowerCase()) + "</span>"
    : '<span class="f-estado m">Monitoreo · ' + esc(CICLO.meses[mes].nombre.toLowerCase()) + "</span>";

  // Pasadas del grupo cuya protección menciona esta plaga o enfermedad.
  const palabras = PALABRAS_RIESGO[p.id] || [normalizar(p.nombre)];
  const g = grupoActual();
  const enPasadas = [...g.foliar.map(x => ["foliar", x]), ...RAIZ.map(x => ["raiz", x])]
    .map(([filaId, x]) => ({ filaId, x, lineas: x.proteccion.filter(l => palabras.some(w => normalizar(l).includes(w))) }))
    .filter(r => r.lineas.length)
    .sort((a, b) => a.x.mes - b.x.mes);

  const ventanas = '<ul class="f-ventanas">' + p.tramos.map(x =>
    '<li class="' + (tramoEnMes(x, mes) ? "actual" : "") + '"><span class="badge ' + (x.tipo === "A" ? "a" : "m") + '">' + (x.tipo === "A" ? "Control" : "Monitoreo") + "</span>" +
    "<b>" + rangoMeses(x.de, x.hasta) + "</b>" +
    (x.texto && x.texto !== "Monitoreo" && x.texto !== "Ventana de control" ? " · " + esc(x.texto) : "") +
    (x.detalle ? '<div class="small">' + esc(x.detalle) + "</div>" : "") + "</li>").join("") + "</ul>";

  return {
    cab: { color: esEnf ? "m-enf" : "m-plaga", seccion: esEnf ? "Enfermedad" : "Plaga", titulo: esc(info.nombre || p.nombre), sub: estadoMes },
    cuerpo:
      (t && t.detalle ? '<p class="f-lead">' + esc(t.detalle) + "</p>" : "") +
      '<div class="f-datos"><div><span>Época de riesgo</span><b>' + esc(info.epoca || "—") + "</b></div><div><span>Cuándo actuar</span><b>" + esc(info.cuando || "—") + "</b></div></div>" +
      bloque("Ingredientes activos de consulta", '<div class="f-ingredientes">' + String(info.ingredientes || "").split(/,\s*/).filter(Boolean).map(i => "<span>" + esc(i) + "</span>").join("") + "</div>" +
        '<p class="small">Rotar modos de acción. Respetar intervalos de seguridad antes de cosecha.</p>', "ing") +
      tiraMeses(p.tramos, mes, x => (x.tipo === "A" ? "a" : "m")) +
      bloque("Calendario del ciclo", ventanas) +
      (enPasadas.length ? bloque("En el programa de aplicaciones", '<ul class="f-pasadas">' + enPasadas.map(r =>
        "<li>" + enlaceFicha(r.filaId, r.x.mes, "<b>" + esc(r.x.codigo) + "</b> " + CICLO.meses[r.x.mes].abbr, r.filaId) + "<span>" + r.lineas.map(esc).join("<br>") + "</span></li>").join("") + "</ul>") : "") +
      '<div class="f-acciones"><button class="btn primary" data-monitoreo="' + esc(p.id) + '">Programar ' + (t && t.tipo === "A" ? "revisión y control" : "monitoreo") + "</button></div>"
  };
}

function fichaLabor(fila, t, mes) {
  const l = fila.ref;
  const toca = l.meses.includes(mes);
  const sig = l.meses.find(m => m > mes);
  const jovenes = units.filter(u => u.joven).map(label);
  return {
    cab: {
      color: l.seccion === "podas" ? "m-podas" : "m-huerto", seccion: l.seccion === "podas" ? "Podas" : "Manejo del huerto y suelo",
      titulo: esc(l.nombre),
      sub: toca ? '<span class="f-estado ok">Periodo propuesto · ' + esc(CICLO.meses[mes].nombre.toLowerCase()) + "</span>"
        : '<span class="f-estado off">Fuera de periodo en ' + esc(CICLO.meses[mes].nombre.toLowerCase()) + "</span>" + (sig !== undefined ? " Próxima: " + esc(nombreMes(sig)) : "")
    },
    cuerpo: '<p class="f-lead">' + esc(l.detalle) + "</p>" +
      tiraMeses(fila.tramos, mes) +
      (l.soloJovenes ? '<p class="small">Lotes jóvenes: ' + esc(jovenes.join(", ")) + ".</p>" : "") +
      '<p class="small">Los meses marcan el periodo propuesto; se hace según necesidad, no cada mes por obligación.</p>' +
      '<div class="f-acciones"><button class="btn primary" data-labor="' + esc(l.id) + '">Programar labor</button></div>'
  };
}

function construirFicha(fila, t, mes) {
  const fn = { clima: fichaClima, fenologia: fichaFenologia, pasada: fichaPasada, suelo: fichaSuelo, analisis: fichaAnalisis, riesgo: fichaRiesgo, labor: fichaLabor }[fila.tipo];
  return fn(fila, t, mes);
}

/** Abre la ficha de una fila. `pos` = mes con decimales donde se tocó (o null). */
function abrirFicha(filaId, mes, pos = null) {
  const fila = buscarFila(filaId);
  if (!fila) return;
  const t = (pos !== null && fila.tramos.find(x => pos >= x.de && pos < x.hasta)) || fila.tramos.find(x => tramoEnMes(x, mes)) || null;
  prog.mes = mes;
  fichaActual = { filaId, mes, pos };
  mostrarFicha(construirFicha(fila, t, mes));
  renderProgGantt();
}

/** Ficha de un mes completo: lo que antes era la "tarjeta del mes". */
function abrirFichaMes(mes) {
  const g = grupoActual();
  prog.mes = mes;
  fichaActual = { resumenMes: mes };
  const hoy = mesHoy();
  const clima = CLIMA.filter(t => tramoEnMes(t, mes)).map(c => '<span class="chip ' + c.clase + '">' + esc(c.texto) + "</span>").join("");
  const fases = g.fenologia.map(f => {
    const t = f.tramos.find(x => tramoEnMes(x, mes));
    return t ? enlaceFicha(f.id, mes, '<span class="small">' + esc(f.nombre) + "</span> " + esc(t.texto)) : "";
  }).join("");

  const nut = [
    ...g.foliar.filter(p => p.mes === mes).map(p => enlaceFicha("foliar", mes, "<b>" + esc(p.codigo) + "</b> " + esc(p.etapa), "foliar")),
    ...RAIZ.filter(p => p.mes === mes).map(p => enlaceFicha("raiz", mes, "<b>" + esc(p.codigo) + "</b> " + esc(p.etapa), "raiz")),
    ...APLICACIONES_SUELO.filter(a => tramoEnMes(a, mes)).map(a => enlaceFicha("suelo", mes, "<b>" + a.codigo + "</b> " + esc(a.queSeAplica), "suelo")),
    ...g.analisis.filter(a => tramoEnMes(a, mes)).map(a => enlaceFicha("analisis", mes, a.texto === "Hoja" ? "Muestreo foliar" : "Análisis de suelo"))
  ];
  const sigFoliar = g.foliar.find(p => p.mes > mes);

  const riesgos = [...g.plagas, ...g.enfermedades].map(p => ({ p, t: p.tramos.find(t => tramoEnMes(t, mes)) })).filter(x => x.t);
  const control = riesgos.filter(x => x.t.tipo === "A"), monitoreo = riesgos.filter(x => x.t.tipo === "M");
  const hayJovenes = unidadesEnVista().some(u => u.joven);
  const labores = LABORES.filter(l => l.meses.includes(mes) && (!l.soloJovenes || hayJovenes));

  const claves = unidadesEnVista().map(u => u.key);
  const ym = fechaMesCiclo(mes, CICLO.inicio).slice(0, 7);
  const actsMes = estado.activities.filter(a => claves.includes(a.unit) && (a.date || "").startsWith(ym));
  const pendientes = actsMes.filter(a => !["Realizada", "Cancelada"].includes(a.status)).length;
  const recsMes = estado.recipes.filter(r => claves.includes(r.unit) && (r.applicationDate || "").startsWith(ym)).length;

  mostrarFicha({
    cab: {
      color: "m-mes", seccion: grupoActual().nombre + " · mes " + (mes + 1) + " de 12" + (hoy.enCiclo && hoy.indice === mes ? " · hoy" : ""),
      titulo: esc(nombreMes(mes)), sub: clima
    },
    cuerpo:
      (fases ? bloque("Fenología", '<div class="f-links">' + fases + "</div>") : "") +
      bloque("Nutrición", nut.length ? '<div class="f-links">' + nut.join("") + "</div>"
        : '<p class="small">Sin pasada este mes.' + (sigFoliar ? " Próxima: " + enlaceFicha("foliar", sigFoliar.mes, "<b>" + esc(sigFoliar.codigo) + "</b> " + CICLO.meses[sigFoliar.mes].abbr, "foliar") : "") + "</p>") +
      bloque("Ventana de control · " + control.length, control.length ? '<div class="f-links">' + control.map(({ p }) => enlaceFicha(p.id, mes, esc(p.nombre), "ctl")).join("") + "</div>" : '<p class="small">Ninguna plaga o enfermedad en ventana de control.</p>') +
      bloque("Monitoreo · " + monitoreo.length, monitoreo.length ? '<div class="f-links">' + monitoreo.map(({ p, t }) => enlaceFicha(p.id, mes, esc(p.nombre) + (t.texto !== "Monitoreo" ? ' <span class="small">' + esc(t.texto) + "</span>" : ""), "mon")).join("") + "</div>" : '<p class="small">Sin monitoreos específicos.</p>') +
      bloque("Labores culturales · " + labores.length, '<div class="f-links">' + labores.map(l => enlaceFicha(l.id, mes, esc(l.nombre), l.seccion)).join("") + "</div>") +
      bloque("Bitácora de este mes", "<p><b>" + actsMes.length + "</b> labores (" + pendientes + " pendientes) · <b>" + recsMes + '</b> recomendaciones</p><button class="btn" data-ir="activities">Abrir bitácora</button>')
  });
  renderProgGantt();
}

function mostrarFicha({ cab, cuerpo }) {
  const d = $("progFicha");
  $("fichaHead").innerHTML = encabezadoFicha(cab);
  $("fichaCuerpo").innerHTML = cuerpo;
  const [ant, sig] = all("#progFicha [data-ficha-nav]");
  ant.disabled = prog.mes === 0;
  sig.disabled = prog.mes === 11;
  $("fichaCuerpo").scrollTop = 0;
  if (!d.open) d.showModal();
}

function cerrarFicha() {
  const d = $("progFicha");
  if (d.open) d.close();
  fichaActual = null;
}

/** Flechas ‹ › de la ficha: misma fila (o mismo resumen) en el mes anterior o siguiente. */
function moverFicha(paso) {
  if (!fichaActual) return;
  const mes = Math.min(11, Math.max(0, prog.mes + paso));
  if (fichaActual.resumenMes !== undefined) { abrirFichaMes(mes); return; }
  const fila = buscarFila(fichaActual.filaId);
  // En pasadas conviene saltar a la anterior o siguiente pasada, no al mes vacío.
  if (fila.tipo === "pasada") {
    const meses = fila.tramos.map(t => t.de);
    const destino = paso > 0 ? meses.find(m => m > prog.mes) : [...meses].reverse().find(m => m < prog.mes);
    if (destino !== undefined) { abrirFicha(fila.id, destino, destino); return; }
  }
  abrirFicha(fila.id, mes, null);
}

// ---------------------------------------------------------------------------
// Conexión con Recomendaciones y Labores
// ---------------------------------------------------------------------------

/** Fecha sugerida para algo del mes `mes`: hoy si es el mes actual, si no el día 1. */
function fechaSugerida(mes) {
  const hoy = mesHoy();
  return hoy.enCiclo && hoy.indice === mes ? dateToday() : fechaMesCiclo(mes, CICLO.inicio);
}

const unidadDestino = () => loteActual() || unidadesGrupo()[0];

function crearRecomendacionDesdePasada(p) {
  const f = recipeForm();
  clearRecipe();
  setRecipeUnit(unidadDestino());
  f.elements.stage.value = p.etapaForm || "Personalizada";
  f.elements.applicationDate.value = fechaSugerida(p.mes);
  f.elements.name.value = p.codigo + " · " + p.etapa;
  $("productRows").innerHTML = "";
  [...p.nutricion, ...p.bio].forEach(nombre => addProduct({ name: nombre }));
  f.elements.notes.value =
    "Pasada " + p.codigo + " del programa " + CICLO.titulo + ". Cambia cada nutriente por el producto comercial y escribe su dosis.\n" +
    "Protección según monitoreo: " + p.proteccion.join("; ") + ".\n" +
    "Recuerda: no mezclar aceites con cobre ni azufre; el nitrato de calcio no va con fosfatos ni sulfatos concentrados.";
  renderSheet();
  navigate("recipes");
}

function prepararLabor({ tarea, etapa = "Mantenimiento", notas, area, u = unidadDestino() }) {
  const f = activityForm();
  clearActivity();
  setActivityUnit(u);
  f.elements.date.value = fechaSugerida(prog.mes);
  f.elements.type.value = "Labor cultural";
  syncRecommendationField();
  f.elements.task.value = tarea;
  f.elements.stage.value = etapa;
  if (area) f.elements.area.value = area;
  f.elements.notes.value = notas;
  navigate("activities");
  setTimeout(() => f.elements.date.focus(), 350);
}

function onFichaClick(e) {
  if (e.target === $("progFicha")) { cerrarFicha(); return; } // clic fuera de la ficha
  const b = e.target.closest("button");
  if (!b) return;
  const g = grupoActual();

  if (b.hasAttribute("data-cerrar")) {
    cerrarFicha();
  } else if (b.dataset.fichaNav) {
    moverFicha(Number(b.dataset.fichaNav));
  } else if (b.dataset.abrir) {
    const mes = Number(b.dataset.mes);
    abrirFicha(b.dataset.abrir, mes, mes);
  } else if (b.dataset.crear) {
    const [tipo, codigo] = b.dataset.crear.split(":");
    const p = (tipo === "raiz" ? RAIZ : g.foliar).find(x => x.codigo === codigo);
    if (p) { cerrarFicha(); crearRecomendacionDesdePasada(p); }
  } else if (b.dataset.labor) {
    const l = LABORES.find(x => x.id === b.dataset.labor);
    if (l) { cerrarFicha(); prepararLabor({ tarea: l.tarea, notas: l.nombre + ". " + l.detalle }); }
  } else if (b.dataset.monitoreo) {
    const p = [...g.plagas, ...g.enfermedades].find(x => x.id === b.dataset.monitoreo);
    const info = INGREDIENTES[b.dataset.monitoreo];
    const t = p && p.tramos.find(x => tramoEnMes(x, prog.mes));
    if (!p) return;
    cerrarFicha();
    prepararLabor({
      tarea: "Monitoreo de plagas y enfermedades",
      notas: p.nombre + (t ? " · " + (t.tipo === "A" ? "ventana de control" : "monitoreo") : "") +
        (info ? ". Actuar si: " + info.cuando.toLowerCase() + ". Ingredientes de consulta: " + info.ingredientes + "." : "")
    });
  } else if (b.dataset.muestreo) {
    cerrarFicha();
    prepararLabor({
      tarea: "Otra labor",
      notas: b.dataset.muestreo === "hoja"
        ? "Muestreo foliar: hojas de brote de primavera de 4–6 meses, en ramas sin fruto."
        : "Muestreo de suelo por tabla para análisis (pH, M.O., N, P, K, Ca, Mg, Mn, Zn, B)."
    });
  } else if (b.dataset.suelo) {
    // "A1|Cañadas|Limón": solo el primer "|" separa; la clave de la unidad también lleva "|".
    const corte = b.dataset.suelo.indexOf("|");
    const codigo = b.dataset.suelo.slice(0, corte);
    const key = b.dataset.suelo.slice(corte + 1);
    const a = APLICACIONES_SUELO.find(x => x.codigo === codigo);
    const u = unit(key);
    const r = repartoAplicacion(GRANULAR[key], a);
    cerrarFicha();
    prepararLabor({
      u, area: u.ha, tarea: "Fertilización al suelo", etapa: "Desarrollo de fruto",
      notas: "Aplicación " + codigo.slice(1) + " al suelo (" + a.periodo.toLowerCase() + "): urea " + fmtNum(Math.round(r.ureaKg)) + " kg (" + r.ureaBultos + " bultos) + sulfato de potasio " +
        fmtNum(Math.round(r.potasioKg)) + " kg (" + r.potasioBultos + " bultos). Al voleo, con humedad en el suelo."
    });
  } else if (b.dataset.ir) {
    cerrarFicha();
    navigate(b.dataset.ir);
  }
}

function initPrograma() {
  cargarPreferencias();
  prog.mes = mesHoy().indice;

  $("progGrupo").onclick = e => {
    const b = e.target.closest("[data-grupo]");
    if (!b || b.dataset.grupo === prog.grupo) return;
    prog.grupo = b.dataset.grupo;
    prog.lote = "";
    guardarPreferencias();
    renderPrograma();
  };
  $("progLote").onchange = e => { prog.lote = e.target.value; guardarPreferencias(); renderPrograma(); };
  $("progBuscar").oninput = e => { prog.buscar = e.target.value; renderProgGantt(); };
  $("progExpandir").onclick = () => {
    const todasAbiertas = seccionesPrograma().every(s => !prog.plegadas[s.id]);
    seccionesPrograma().forEach(s => { prog.plegadas[s.id] = todasAbiertas; });
    $("progExpandir").textContent = todasAbiertas ? "Desplegar todo" : "Plegar todo";
    guardarPreferencias();
    renderProgGantt();
  };
  $("progHoy").onclick = () => abrirFichaMes(mesHoy().indice);
  $("progGantt").onclick = onProgGanttClick;
  $("progFicha").onclick = onFichaClick;
  $("progFicha").addEventListener("close", () => { fichaActual = null; });
  $("printPrograma").onclick = () => window.print();

  // Mientras la pestaña está oculta no se puede medir; se ajusta al abrirla.
  document.querySelector('.nav [data-tab="programa"]').addEventListener("click", mostrarMesEnGantt);
}
