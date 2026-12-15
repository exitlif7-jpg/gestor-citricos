"use strict";
// Pestaña "Programa anual": calendario de manejo Dic 2026 – Nov 2027.
// Usa los datos de programa-datos.js y las funciones puras de calculos.js.

const PROG_PREFS_KEY = "citrus_manager.programa.v1";

// Estado de la pantalla (no son datos del rancho: solo qué está mirando el usuario).
const prog = { grupo: "limon", lote: "", mes: 0, buscar: "", plegadas: {} };

/** Quita acentos y mayúsculas para buscar "psilido" y encontrar "Psílido". */
const normalizar = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const grupoActual = () => GRUPOS[prog.grupo];
const unidadesGrupo = (g = grupoActual()) => units.filter(u => g.cultivos.includes(u.crop));
const loteActual = () => (prog.lote ? unit(prog.lote) : null);
/** Unidades que cubre la vista: el lote elegido o todas las del grupo. */
const unidadesEnVista = () => (prog.lote ? [unit(prog.lote)] : unidadesGrupo());
const nombreMes = i => CICLO.meses[i].nombre + " " + CICLO.meses[i].anio;
const mesHoy = () => indiceCiclo(dateToday(), CICLO.inicio);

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
    id: l.id,
    nombre: l.nombre,
    nota: l.soloJovenes ? "Plantaciones jóvenes" : "",
    tramos: mesesATramos(l.meses).map(t => ({ ...t, texto: "", detalle: l.detalle, clase: "l-" + l.seccion }))
  };
}

function filaPlaga(p) {
  const info = INGREDIENTES[p.id];
  return {
    id: p.id,
    nombre: p.nombre,
    busca: info ? info.ingredientes + " " + info.cuando : "",
    tramos: p.tramos.map(t => ({
      ...t,
      texto: textoVentana(t),
      detalle: t.tipo === "A" ? "Ventana de control" + (info ? " · " + info.ingredientes : "") : "Monitoreo",
      clase: t.tipo === "A" ? "v-a" : "v-m"
    }))
  };
}

/** Las 6 secciones del calendario para un grupo de cultivo. */
function seccionesPrograma(g = grupoActual()) {
  const pasada = (p, clase) => ({
    de: p.mes, hasta: p.mes + 1, texto: p.codigo, detalle: p.etapa, clase,
    busca: [p.etapa, ...p.nutricion, ...p.bio, ...p.proteccion].join(" ")
  });
  return [
    {
      id: "fenologia", titulo: "Clima y fenología",
      filas: [
        { id: "clima", nombre: "Clima", tramos: CLIMA.map(t => ({ ...t })) },
        ...g.fenologia.map(f => ({ id: f.id, nombre: f.nombre, tramos: f.tramos.map(t => ({ ...t, clase: "f-" + f.id })) }))
      ]
    },
    {
      id: "nutricion", titulo: "Nutrición",
      filas: [
        { id: "suelo", nombre: "Suelo (granular)", tramos: APLICACIONES_SUELO.map(a => ({ de: a.de, hasta: a.hasta, texto: a.codigo, detalle: a.queSeAplica, clase: "n-suelo", busca: "urea sulfato de potasio " + a.paraQue })) },
        { id: "foliar", nombre: "Foliar", nota: g.prefijo + "1–" + g.prefijo + g.foliar.length, tramos: g.foliar.map(p => pasada(p, "n-foliar")) },
        { id: "raiz", nombre: "Raíz", nota: "R1–R3", tramos: RAIZ.map(p => pasada(p, "n-raiz")) },
        { id: "analisis", nombre: "Análisis", tramos: g.analisis.map(t => ({ ...t, clase: "n-analisis", detalle: t.texto === "Hoja" ? "Muestreo foliar" : "Análisis de suelo" })) }
      ]
    },
    { id: "plagas", titulo: "Plagas", filas: g.plagas.map(filaPlaga) },
    { id: "enfermedades", titulo: "Enfermedades", filas: g.enfermedades.map(filaPlaga) },
    { id: "podas", titulo: "Podas", filas: LABORES.filter(l => l.seccion === "podas").map(filaLabor) },
    { id: "huerto", titulo: "Manejo del huerto y suelo", filas: LABORES.filter(l => l.seccion === "huerto").map(filaLabor) }
  ];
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
// Dibujo
// ---------------------------------------------------------------------------

function renderPrograma() {
  if (!$("programa")) return;
  renderProgToolbar();
  renderProgMes();
  renderProgGantt();
  renderProgReferencias();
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

/** Pasada foliar del mes o, si no hay, la siguiente del ciclo. */
function pasadaDelMes(lista, mes) {
  return { actual: lista.find(p => p.mes === mes) || null, siguiente: lista.find(p => p.mes > mes) || null };
}

function listaTecnica(titulo, items, clase) {
  return '<div class="tec ' + clase + '"><h4>' + esc(titulo) + "</h4><ul>" + items.map(i => "<li>" + esc(i) + "</li>").join("") + "</ul></div>";
}

function tarjetaPasada(p, tipo) {
  const esRaiz = tipo === "raiz";
  return '<article class="pasada ' + (esRaiz ? "raiz" : "foliar") + '">' +
    '<header><span class="code">' + esc(p.codigo) + "</span><div><small>" + (esRaiz ? "Programa radicular" : "Pasada foliar") + "</small><h3>" + esc(p.etapa) + "</h3></div></header>" +
    '<div class="tec-grid">' +
    listaTecnica("Nutrición", p.nutricion, "nut") +
    listaTecnica("Bioestimulación", p.bio, "bio") +
    listaTecnica("Protección · según monitoreo", p.proteccion, "pro") +
    "</div>" +
    '<div class="actions noPrint"><button class="btn primary" data-crear="' + esc(tipo + ":" + p.codigo) + '">Crear recomendación con esta pasada</button></div>' +
    "</article>";
}

function tarjetaSuelo(a) {
  const filas = unidadesEnVista().map(u => {
    const g = GRANULAR[u.key];
    if (!g) return "";
    const r = repartoAplicacion(g, a);
    return "<tr><td>" + esc(label(u)) + "</td><td>" + u.ha + "</td>" +
      "<td>" + fmtNum(Math.round(r.ureaKg)) + " kg</td><td>" + r.ureaBultos + "</td>" +
      "<td>" + fmtNum(Math.round(r.potasioKg)) + " kg</td><td>" + r.potasioBultos + "</td>" +
      '<td class="noPrint"><button class="btn" data-suelo="' + esc(a.codigo + "|" + u.key) + '">Programar</button></td></tr>';
  }).join("");
  return '<article class="pasada suelo"><header><span class="code">' + a.codigo + "</span><div><small>Aplicación al suelo · " + esc(a.periodo) + "</small><h3>" + esc(a.queSeAplica) + "</h3></div></header>" +
    '<p class="small">' + esc(a.paraQue) + ". Al voleo, con humedad en el suelo. Cantidades para toda la aplicación (no por mes).</p>" +
    '<div class="tablewrap"><table class="compact"><thead><tr><th>Lote</th><th>ha</th><th>Urea</th><th>Bultos</th><th>Sulfato de K</th><th>Bultos</th><th class="noPrint"></th></tr></thead><tbody>' + filas + "</tbody></table></div></article>";
}

function renderProgMes() {
  const g = grupoActual();
  const mes = prog.mes;
  const hoy = mesHoy();
  const climaMes = CLIMA.filter(t => tramoEnMes(t, mes));

  const fases = g.fenologia
    .map(f => {
      const activos = f.tramos.filter(t => tramoEnMes(t, mes)).map(t => t.texto);
      return activos.length ? "<span><b>" + esc(f.nombre) + ":</b> " + esc(activos.join(" → ")) + "</span>" : "";
    })
    .filter(Boolean).join("");

  const foliar = pasadaDelMes(g.foliar, mes);
  const raiz = RAIZ.find(p => p.mes === mes);
  const suelo = APLICACIONES_SUELO.filter(a => tramoEnMes(a, mes));
  const analisis = g.analisis.filter(t => tramoEnMes(t, mes));

  let principal = "";
  if (foliar.actual) principal += tarjetaPasada(foliar.actual, "foliar");
  else principal += '<article class="pasada vacia"><p><b>Sin pasada foliar este mes.</b> ' +
    (foliar.siguiente ? "Próxima: <b>" + esc(foliar.siguiente.codigo) + " · " + esc(foliar.siguiente.etapa) + "</b> en " + esc(nombreMes(foliar.siguiente.mes)) + "." : "Fin del ciclo de pasadas.") +
    ' <button class="btn" data-mes-ir="' + (foliar.siguiente ? foliar.siguiente.mes : mes) + '">Ver ese mes</button></p></article>';
  if (raiz) principal += tarjetaPasada(raiz, "raiz");
  suelo.forEach(a => { principal += tarjetaSuelo(a); });

  // Fitosanidad del mes
  const riesgos = [...g.plagas, ...g.enfermedades].map(p => ({ p, t: p.tramos.find(t => tramoEnMes(t, mes)) })).filter(x => x.t);
  const control = riesgos.filter(x => x.t.tipo === "A");
  const monitoreo = riesgos.filter(x => x.t.tipo === "M");
  const lineaRiesgo = ({ p, t }) => {
    const info = INGREDIENTES[p.id];
    return '<li><div><b>' + esc(p.nombre) + "</b>" + (t.texto && t.tipo === "A" && t.texto !== "Ventana de control" ? ' <span class="small">· ' + esc(t.texto) + "</span>" : "") +
      (t.tipo === "M" && t.texto !== "Monitoreo" ? ' <span class="small">· ' + esc(t.texto) + "</span>" : "") +
      (info ? '<div class="small">' + (t.tipo === "A" ? esc(info.ingredientes) : "Actuar si: " + esc(info.cuando.toLowerCase())) + "</div>" : "") + "</div>" +
      '<button class="btn noPrint" data-monitoreo="' + esc(p.id) + '">Programar</button></li>';
  };

  // Labores del mes (la de formación solo si hay plantaciones jóvenes en la vista).
  const hayJovenes = unidadesEnVista().some(u => u.joven);
  const labores = LABORES.filter(l => l.meses.includes(mes) && (!l.soloJovenes || hayJovenes));

  // Lo que ya está registrado en la bitácora para este mes y estas unidades.
  const claves = unidadesEnVista().map(u => u.key);
  const ym = fechaMesCiclo(mes, CICLO.inicio).slice(0, 7);
  const actsMes = estado.activities.filter(a => claves.includes(a.unit) && (a.date || "").startsWith(ym));
  const pendientes = actsMes.filter(a => !["Realizada", "Cancelada"].includes(a.status)).length;
  const recsMes = estado.recipes.filter(r => claves.includes(r.unit) && (r.applicationDate || "").startsWith(ym)).length;

  const esHoy = hoy.enCiclo && hoy.indice === mes;
  $("progMes").innerHTML =
    '<div class="mes-top">' +
      '<div class="mes-nav noPrint">' +
        '<button class="btn" data-mesnav="-1" aria-label="Mes anterior"' + (mes === 0 ? " disabled" : "") + ">‹</button>" +
        '<button class="btn" data-mesnav="1" aria-label="Mes siguiente"' + (mes === 11 ? " disabled" : "") + ">›</button>" +
      "</div>" +
      '<div class="mes-titulo"><small>' + esc(g.nombre) + " · mes " + (mes + 1) + " de 12" + (esHoy ? ' · <b class="hoy-tag">Hoy</b>' : "") + "</small>" +
        "<h2>" + esc(nombreMes(mes)) + "</h2></div>" +
      '<div class="mes-clima">' + climaMes.map(c => '<span class="chip ' + c.clase + '">' + esc(c.texto) + " · " + esc(c.detalle.toLowerCase()) + "</span>").join("") +
        (!esHoy && hoy.enCiclo ? '<button class="btn noPrint" data-mesnav="hoy">Ir al mes actual</button>' : "") + "</div>" +
    "</div>" +
    '<div class="mes-fases">' + (fases || '<span class="small">Sin etapa marcada en el programa.</span>') + "</div>" +
    '<div class="mes-grid">' +
      '<div class="mes-main">' + principal + "</div>" +
      '<aside class="mes-side">' +
        '<section class="side-box alerta"><h4>Ventana de control <span class="count">' + control.length + "</span></h4>" +
          (control.length ? "<ul>" + control.map(lineaRiesgo).join("") + "</ul>" : '<p class="small">Ninguna plaga o enfermedad en ventana de control.</p>') + "</section>" +
        '<section class="side-box vigilar"><h4>Monitoreo <span class="count">' + monitoreo.length + "</span></h4>" +
          (monitoreo.length ? "<ul>" + monitoreo.map(lineaRiesgo).join("") + "</ul>" : '<p class="small">Sin monitoreos específicos.</p>') + "</section>" +
        '<section class="side-box"><h4>Labores culturales <span class="count">' + labores.length + "</span></h4><ul>" +
          labores.map(l => '<li><div><b>' + esc(l.nombre) + '</b><div class="small">' + esc(l.detalle) + "</div></div>" +
            '<button class="btn noPrint" data-labor="' + esc(l.id) + '">Programar</button></li>').join("") + "</ul></section>" +
        (analisis.length ? '<section class="side-box"><h4>Análisis</h4><ul>' + analisis.map(a => "<li><div><b>" + (a.texto === "Hoja" ? "Muestreo foliar" : "Análisis de suelo") + '</b><div class="small">' +
          (a.texto === "Hoja" ? "Hojas de brote de primavera de 4–6 meses, en ramas sin fruto." : "Muestreo de suelo por tabla para ajustar el siguiente ciclo.") + "</div></div></li>").join("") + "</ul></section>" : "") +
        '<section class="side-box bitacora"><h4>Bitácora de este mes</h4><p><b>' + actsMes.length + "</b> labores (" + pendientes + " pendientes) · <b>" + recsMes + "</b> recomendaciones</p>" +
          '<button class="btn noPrint" data-ir="activities">Abrir bitácora</button></section>' +
      "</aside>" +
    "</div>";
}

function renderProgGantt() {
  const q = normalizar(prog.buscar.trim());
  const hoy = mesHoy();
  const col = (de, hasta) => "grid-column:" + (de * 2 + 2) + " / " + (hasta * 2 + 2);

  let html = '<div class="g-row g-head"><div class="g-label">Actividad</div>' +
    CICLO.meses.map((m, i) =>
      '<button class="g-month' + (i === prog.mes ? " sel" : "") + (hoy.enCiclo && hoy.indice === i ? " hoy" : "") + '" data-mes="' + i + '" style="' + col(i, i + 1) + '">' +
      esc(m.abbr) + "<small>" + m.anio + "</small></button>"
    ).join("") + "</div>";

  let visibles = 0;
  seccionesPrograma().forEach((s, n) => {
    const filas = s.filas.filter(f => filaCoincide(f, q));
    if (!filas.length) return;
    visibles += filas.length;
    const plegada = !q && prog.plegadas[s.id];
    html += '<div class="g-sec sec-' + s.id + '"><button data-sec="' + s.id + '" aria-expanded="' + !plegada + '">' +
      '<span class="chev">' + (plegada ? "▸" : "▾") + "</span> " + (n + 1) + " · " + esc(s.titulo) + ' <small>' + filas.length + "</small></button></div>";
    if (plegada) return;
    filas.forEach(f => {
      html += '<div class="g-row" data-fila="' + esc(f.id) + '">' +
        '<div class="g-label">' + esc(f.nombre) + (f.nota ? "<small>" + esc(f.nota) + "</small>" : "") + "</div>" +
        '<div class="g-track"></div>' +
        '<div class="g-sel" style="' + col(prog.mes, prog.mes + 1) + '"></div>' +
        f.tramos.map(t =>
          '<div class="g-bar ' + esc(t.clase || "") + (q && !tramoCoincide(t, q) ? " dim" : "") + (t.texto ? "" : " punto") + '" style="' + col(t.de, t.hasta) + '" title="' +
          esc([t.texto, t.detalle].filter(Boolean).join(" · ")) + '">' + esc(t.texto) + "</div>"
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

function celdaNivel(valor, rojo, ambar) {
  const clase = valor < rojo ? "lvl-rojo" : valor <= ambar ? "lvl-ambar" : "lvl-verde";
  return '<td class="' + clase + '">' + valor.toFixed(2) + "</td>";
}

function renderProgReferencias() {
  const g = grupoActual();
  const enGrupo = new Set(unidadesGrupo().map(u => u.key));
  const enVista = new Set(unidadesEnVista().map(u => u.key));

  // Nutrición al suelo
  $("progGranular").innerHTML =
    '<div class="tablewrap"><table class="compact"><thead><tr><th>Rancho · cultivo</th><th>ha</th><th>Urea kg/ha</th><th>Sulfato K kg/ha</th><th>Urea t</th><th>Sulfato K t</th><th>Total t</th><th>Bultos 50 kg</th></tr></thead><tbody>' +
    units.map(u => {
      const r = GRANULAR[u.key];
      const clase = enVista.has(u.key) ? "fila-sel" : enGrupo.has(u.key) ? "" : "fila-otra";
      return '<tr class="' + clase + '"><td>' + esc(label(u)) + ' <span class="small">' + esc(u.age) + "</span></td><td>" + u.ha + "</td><td>" + r.ureaKgHa + "</td><td>" + r.potasioKgHa + "</td><td>" +
        fmtNum(r.ureaT) + "</td><td>" + fmtNum(r.potasioT) + "</td><td><b>" + fmtNum(r.totalT) + "</b></td><td>" + fmtNum(r.bultos) + "</td></tr>";
    }).join("") +
    '</tbody><tfoot><tr><td>Total</td><td>' + GRANULAR_TOTAL.ha + "</td><td></td><td></td><td>" + fmtNum(GRANULAR_TOTAL.ureaT) + "</td><td>" + GRANULAR_TOTAL.potasioT.toFixed(1) + "</td><td>" + fmtNum(GRANULAR_TOTAL.totalT) + "</td><td>" + fmtNum(GRANULAR_TOTAL.bultos) + "</td></tr></tfoot></table></div>" +
    '<div class="aplica">' + APLICACIONES_SUELO.map(a => '<div><span class="code sm">' + a.codigo + "</span><div><b>" + esc(a.periodo) + "</b> · " + esc(a.queSeAplica) + '<div class="small">' + esc(a.paraQue) + "</div></div></div>").join("") + "</div>";

  // Diagnóstico de suelo
  $("progSuelo").innerHTML =
    '<div class="tablewrap"><table class="compact suelo-tabla"><thead><tr><th>Tabla</th><th>pH</th><th>M.O. %</th><th>P ppm</th><th>K ppm</th><th>Mn</th></tr></thead><tbody>' +
    TABLAS_SUELO.map(t => "<tr><td>Tabla " + t.tabla + "</td>" + celdaNivel(t.ph, 5.5, 6.0) + celdaNivel(t.mo, 1.0, 1.5) + "<td>" + t.p + "</td><td>" + t.k + '</td><td class="' + (t.mn === "Bajo" ? "lvl-rojo" : "") + '">' + esc(t.mn) + "</td></tr>").join("") +
    "</tbody></table></div>" +
    '<p class="small leyenda"><i class="lvl-rojo"></i>Limitante <i class="lvl-ambar"></i>Medio o límite <i class="lvl-verde"></i>Suficiente · En las 12 tablas: N ' + esc(SUELO_COMUN.n.toLowerCase()) + ", Ca " + esc(SUELO_COMUN.ca.toLowerCase()) + ", Mg " + esc(SUELO_COMUN.mg.toLowerCase()) + ", Zn " + esc(SUELO_COMUN.zn.toLowerCase()) + ", B en el " + esc(SUELO_COMUN.b.toLowerCase()) + ".</p>" +
    '<h3 class="sub">Qué atiende el programa</h3><div class="atiende">' +
    PROGRAMA_ATIENDE.map(([tema, situacion, manejo]) => "<div><b>" + esc(tema) + '</b><span class="small">' + esc(situacion) + "</span><p>" + esc(manejo) + "</p></div>").join("") + "</div>";

  // Ingredientes activos del grupo, marcando lo que está en ventana de control este mes
  const problemas = [...g.plagas, ...g.enfermedades];
  $("progIngredientes").innerHTML =
    '<div class="tablewrap"><table class="compact"><thead><tr><th>Problema</th><th>Época de riesgo</th><th>Cuándo actuar</th><th>Ingredientes activos</th></tr></thead><tbody>' +
    problemas.map(p => {
      const info = INGREDIENTES[p.id];
      const ventana = p.tramos.find(t => tramoEnMes(t, prog.mes));
      const badge = ventana ? ' <span class="badge ' + (ventana.tipo === "A" ? "a" : "m") + '">' + (ventana.tipo === "A" ? "Control en " : "Monitoreo en ") + esc(CICLO.meses[prog.mes].abbr.toLowerCase()) + "</span>" : "";
      return "<tr><td><b>" + esc(info.nombre) + "</b>" + badge + "</td><td>" + esc(info.epoca) + "</td><td>" + esc(info.cuando) + "</td><td>" + esc(info.ingredientes) + "</td></tr>";
    }).join("") + "</tbody></table></div>";

  // Reglas de mezcla y manejo
  $("progReglas").innerHTML = '<ul class="reglas">' + REGLAS.map(r => '<li><span class="tag">' + esc(r.tema) + "</span>" + esc(r.texto) + "</li>").join("") + "</ul>";
}

// ---------------------------------------------------------------------------
// Resumen corto para la pestaña de inicio
// ---------------------------------------------------------------------------

function renderResumenMes() {
  const box = $("homeMes");
  if (!box) return;
  const hoy = mesHoy();
  const mes = hoy.indice;
  const climaMes = CLIMA.filter(t => tramoEnMes(t, mes));
  box.innerHTML =
    '<div class="home-mes-head"><div><small>' + (hoy.enCiclo ? "Programa " + esc(CICLO.titulo) : "Mismo mes del programa " + esc(CICLO.titulo)) + "</small><h3>" + esc(nombreMes(mes)) + "</h3></div>" +
    climaMes.map(c => '<span class="chip ' + c.clase + '">' + esc(c.texto) + "</span>").join("") + "</div>" +
    '<div class="home-mes-grid">' +
    Object.values(GRUPOS).map(g => {
      const { actual, siguiente } = pasadaDelMes(g.foliar, mes);
      const control = [...g.plagas, ...g.enfermedades].filter(p => p.tramos.some(t => t.tipo === "A" && tramoEnMes(t, mes))).map(p => p.nombre);
      const ha = unidadesGrupo(g).reduce((s, u) => s + u.ha, 0);
      return '<div class="home-grupo"><h4>' + esc(g.nombre) + ' <span class="small">' + ha + " ha</span></h4>" +
        (actual
          ? '<p><span class="code sm">' + esc(actual.codigo) + "</span> " + esc(actual.etapa) + "</p>"
          : '<p class="small">Sin pasada foliar. Próxima: ' + (siguiente ? esc(siguiente.codigo + " · " + CICLO.meses[siguiente.mes].abbr) : "—") + "</p>") +
        '<p class="small"><b>Control:</b> ' + (control.length ? esc(control.join(", ")) : "sin ventanas") + "</p>" +
        '<button class="btn noPrint" data-abrir-grupo="' + g.id + '">Ver programa</button></div>';
    }).join("") +
    "</div>";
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

function onProgMesClick(e) {
  const b = e.target.closest("button");
  if (!b) return;
  const g = grupoActual();

  if (b.dataset.mesnav) {
    if (b.dataset.mesnav === "hoy") prog.mes = mesHoy().indice;
    else prog.mes = Math.min(11, Math.max(0, prog.mes + Number(b.dataset.mesnav)));
    renderPrograma();
  } else if (b.dataset.mesIr) {
    prog.mes = Number(b.dataset.mesIr);
    renderPrograma();
  } else if (b.dataset.crear) {
    const [tipo, codigo] = b.dataset.crear.split(":");
    const p = (tipo === "raiz" ? RAIZ : g.foliar).find(x => x.codigo === codigo);
    if (p) crearRecomendacionDesdePasada(p);
  } else if (b.dataset.labor) {
    const l = LABORES.find(x => x.id === b.dataset.labor);
    if (l) prepararLabor({ tarea: l.tarea, notas: l.nombre + ". " + l.detalle });
  } else if (b.dataset.monitoreo) {
    const p = [...g.plagas, ...g.enfermedades].find(x => x.id === b.dataset.monitoreo);
    const info = INGREDIENTES[b.dataset.monitoreo];
    const t = p && p.tramos.find(x => tramoEnMes(x, prog.mes));
    if (p) prepararLabor({
      tarea: "Monitoreo de plagas y enfermedades",
      notas: p.nombre + (t ? " · " + (t.tipo === "A" ? "ventana de control" : "monitoreo") : "") +
        (info ? ". Actuar si: " + info.cuando.toLowerCase() + ". Ingredientes de consulta: " + info.ingredientes + "." : "")
    });
  } else if (b.dataset.suelo) {
    // "A1|Cañadas|Limón": solo el primer "|" separa; la clave de la unidad también lleva "|".
    const corte = b.dataset.suelo.indexOf("|");
    const codigo = b.dataset.suelo.slice(0, corte);
    const key = b.dataset.suelo.slice(corte + 1);
    const a = APLICACIONES_SUELO.find(x => x.codigo === codigo);
    const u = unit(key);
    const r = repartoAplicacion(GRANULAR[key], a);
    prepararLabor({
      u, area: u.ha, tarea: "Fertilización al suelo", etapa: "Desarrollo de fruto",
      notas: "Aplicación " + codigo.slice(1) + " al suelo (" + a.periodo.toLowerCase() + "): urea " + fmtNum(Math.round(r.ureaKg)) + " kg (" + r.ureaBultos + " bultos) + sulfato de potasio " +
        fmtNum(Math.round(r.potasioKg)) + " kg (" + r.potasioBultos + " bultos). Al voleo, con humedad en el suelo."
    });
  } else if (b.dataset.ir) {
    navigate(b.dataset.ir);
  }
}

/** Clic en el calendario: plegar secciones o elegir el mes donde se hizo clic. */
function onProgGanttClick(e) {
  const sec = e.target.closest("[data-sec]");
  if (sec) {
    prog.plegadas[sec.dataset.sec] = !prog.plegadas[sec.dataset.sec];
    guardarPreferencias();
    renderProgGantt();
    return;
  }
  const head = e.target.closest("[data-mes]");
  let mes = head ? Number(head.dataset.mes) : null;
  if (mes === null) {
    const row = e.target.closest(".g-row");
    const track = row && row.querySelector(".g-track");
    if (!track) return;
    const r = track.getBoundingClientRect();
    mes = Math.floor((e.clientX - r.left) / r.width * 12);
    if (mes < 0 || mes > 11) return;
  }
  prog.mes = mes;
  renderPrograma();
  const panel = $("progMes").getBoundingClientRect();
  if (panel.top < 0 || panel.top > window.innerHeight) $("progMes").scrollIntoView({ behavior: "smooth", block: "start" });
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
  $("progMes").onclick = onProgMesClick;
  $("progGantt").onclick = onProgGanttClick;
  $("printPrograma").onclick = () => window.print();

  $("homeMes").onclick = e => {
    const b = e.target.closest("[data-abrir-grupo]");
    if (!b) return;
    prog.grupo = b.dataset.abrirGrupo;
    prog.lote = "";
    prog.mes = mesHoy().indice;
    guardarPreferencias();
    renderPrograma();
    navigate("programa");
    mostrarMesEnGantt();
  };
  // Mientras la pestaña está oculta no se puede medir; se ajusta al abrirla.
  document.querySelector('.nav [data-tab="programa"]').addEventListener("click", mostrarMesEnGantt);
}
