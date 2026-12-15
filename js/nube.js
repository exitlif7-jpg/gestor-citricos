"use strict";
// Cuentas y sincronización con Supabase (sin librerías: se usa fetch directo a su API).
// La lógica de qué subir y qué bajar está en sincronizacion.js.

const SESION_KEY = "citrus_manager.sesion.v1";
const SYNC_KEY = "citrus_manager.sync.v1";

const nube = {
  sesion: null,          // { access_token, refresh_token, expires_at, correo }
  hecho: {},             // firma de cada registro confirmado por la nube
  cursor: "",            // hora (del servidor) del último registro bajado
  ultimaVez: 0,          // última sincronización completa (hora de este teléfono)
  error: "",
  ocupado: null,         // promesa de la sincronización en curso
  otraVuelta: false,
  refrescando: null,
  temporizador: 0
};

const nubeActiva = () => Boolean(NUBE.url && NUBE.clave);
const pendientesNube = () => cambiosPendientes(estado, nube.hecho).length;

function leerJSON(key, porDefecto) {
  try { return JSON.parse(localStorage.getItem(key)) || porDefecto; } catch { return porDefecto; }
}

function guardarSesion() {
  if (nube.sesion) localStorage.setItem(SESION_KEY, JSON.stringify(nube.sesion));
  else localStorage.removeItem(SESION_KEY);
}

function guardarSync() {
  localStorage.setItem(SYNC_KEY, JSON.stringify({ hecho: nube.hecho, cursor: nube.cursor }));
}

class ErrorNube extends Error {
  constructor(mensaje, status = 0) { super(mensaje); this.status = status; }
}

/** Traduce los errores de Supabase a algo que se entienda en campo. */
async function errorDeRespuesta(r) {
  let detalle = "";
  try { const j = await r.json(); detalle = j.msg || j.message || j.error_description || j.error || ""; } catch { /* sin cuerpo */ }
  if (r.status === 400 && /invalid login|invalid_grant|credentials/i.test(detalle)) return new ErrorNube("Correo o contraseña incorrectos.", 400);
  if (r.status === 403 || /row-level security/i.test(detalle)) return new ErrorNube("Tu correo no está autorizado en el equipo.", 403);
  if (r.status === 429) return new ErrorNube("Demasiados intentos. Espera un minuto.", 429);
  return new ErrorNube("Error del servidor (" + r.status + ")" + (detalle ? ": " + detalle : ""), r.status);
}

async function pedirAuth(ruta, cuerpo) {
  const r = await fetch(NUBE.url + "/auth/v1/" + ruta, {
    method: "POST",
    headers: { apikey: NUBE.clave, "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo)
  });
  if (!r.ok) throw await errorDeRespuesta(r);
  return r.json();
}

function sesionDe(respuesta, correo) {
  return {
    access_token: respuesta.access_token,
    refresh_token: respuesta.refresh_token,
    expires_at: respuesta.expires_at || Math.floor(Date.now() / 1000) + (respuesta.expires_in || 3600),
    correo: ((respuesta.user && respuesta.user.email) || correo || "").toLowerCase()
  };
}

/** Renueva el permiso de acceso (dura 1 hora). Si la cuenta ya no es válida, pide entrar otra vez. */
function refrescarSesion() {
  if (nube.refrescando) return nube.refrescando;
  nube.refrescando = pedirAuth("token?grant_type=refresh_token", { refresh_token: nube.sesion.refresh_token })
    .then(r => { nube.sesion = sesionDe(r, nube.sesion.correo); guardarSesion(); })
    .catch(e => {
      if (e.status >= 400 && e.status < 500) { nube.sesion = null; guardarSesion(); mostrarAcceso("Tu sesión terminó. Vuelve a entrar."); }
      throw e;
    })
    .finally(() => { nube.refrescando = null; });
  return nube.refrescando;
}

/** Petición a la base de datos con la sesión del usuario. */
async function pedirDatos(ruta, opciones = {}, reintentar = true) {
  if (!nube.sesion) throw new ErrorNube("Sin sesión.");
  if (nube.sesion.expires_at - 60 < Date.now() / 1000) await refrescarSesion();
  const r = await fetch(NUBE.url + "/rest/v1/" + ruta, {
    ...opciones,
    headers: { apikey: NUBE.clave, Authorization: "Bearer " + nube.sesion.access_token, "Content-Type": "application/json", ...(opciones.headers || {}) }
  });
  if (r.status === 401 && reintentar) { await refrescarSesion(); return pedirDatos(ruta, opciones, false); }
  if (!r.ok) throw await errorDeRespuesta(r);
  return r;
}

// ---------------------------------------------------------------------------
// Sincronización
// ---------------------------------------------------------------------------

async function subirCambios() {
  const cambios = cambiosPendientes(estado, nube.hecho);
  for (let i = 0; i < cambios.length; i += 200) {
    const lote = cambios.slice(i, i + 200);
    await pedirDatos("registros?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(lote.map(c => ({ id: c.id, tipo: c.tipo, datos: c.datos, borrado: c.borrado })))
    });
    marcarSubidos(nube.hecho, lote);
    guardarSync();
  }
}

async function bajarCambios() {
  // Se repiten 2 minutos hacia atrás por si un registro se guardó al mismo tiempo; repetir no daña.
  let desde = nube.cursor ? new Date(Date.parse(nube.cursor) - 120000).toISOString() : "1970-01-01T00:00:00Z";
  let cambiados = 0;
  for (;;) {
    const r = await pedirDatos("registros?select=id,tipo,datos,borrado,actualizado&actualizado=gt." + encodeURIComponent(desde) + "&order=actualizado.asc&limit=500");
    const filas = await r.json();
    cambiados += aplicarRemotos(estado, nube.hecho, filas);
    if (filas.length) {
      desde = filas[filas.length - 1].actualizado;
      if (!nube.cursor || desde > nube.cursor) nube.cursor = desde;
    }
    guardarSync();
    if (filas.length < 500) break;
  }
  if (cambiados) {
    guardarLocal();
    renderAll();
  }
}

/** Sube lo pendiente y baja lo nuevo. Si ya hay una en curso, programa otra vuelta al terminar. */
function sincronizar() {
  if (!nubeActiva() || !nube.sesion || !navigator.onLine) { pintarEstadoNube(); return Promise.resolve(); }
  if (nube.ocupado) { nube.otraVuelta = true; return nube.ocupado; }
  pintarEstadoNube("sincronizando");
  nube.ocupado = (async () => {
    try {
      await subirCambios();
      await bajarCambios();
      nube.error = "";
      nube.ultimaVez = Date.now();
    } catch (e) {
      nube.error = e instanceof ErrorNube ? e.message : "Sin conexión con el servidor.";
      console.warn("Sincronización:", e);
    } finally {
      nube.ocupado = null;
      pintarEstadoNube();
      if (nube.otraVuelta) { nube.otraVuelta = false; sincronizar(); }
    }
  })();
  return nube.ocupado;
}

/** Llamado por save(): espera un momento (por si hay varios cambios seguidos) y sincroniza. */
function avisarCambioNube() {
  if (!nubeActiva()) return;
  pintarEstadoNube();
  clearTimeout(nube.temporizador);
  nube.temporizador = setTimeout(sincronizar, 1500);
}

// ---------------------------------------------------------------------------
// Pantalla
// ---------------------------------------------------------------------------

function horaCorta(ms) {
  return new Date(ms).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
}

function pintarEstadoNube(modo = "") {
  const caja = $("nubeEstado");
  if (!caja) return;
  if (!nubeActiva() || !nube.sesion) { caja.classList.add("hidden"); return; }
  const n = pendientesNube();
  let clase = "ok", texto;
  if (modo === "sincronizando") { clase = "trabajando"; texto = "Sincronizando…"; }
  else if (!navigator.onLine) { clase = "offline"; texto = n ? "Sin señal · " + n + (n === 1 ? " cambio por subir" : " cambios por subir") : "Sin señal · todo está guardado en este teléfono"; }
  else if (nube.error) { clase = "error"; texto = nube.error; }
  else if (n) { clase = "trabajando"; texto = n + (n === 1 ? " cambio por subir" : " cambios por subir"); }
  else texto = nube.ultimaVez ? "Sincronizado · " + horaCorta(nube.ultimaVez) : "Conectado";
  caja.className = "nube-estado noPrint " + clase;
  caja.innerHTML =
    '<span class="nube-punto" aria-hidden="true"></span><span class="nube-texto" role="status">' + esc(texto) + "</span>" +
    '<span class="nube-usuario">' + esc(nube.sesion.correo) + "</span>" +
    '<button class="btn" type="button" data-nube="sync"' + (navigator.onLine ? "" : " disabled") + ">Sincronizar</button>" +
    '<button class="btn" type="button" data-nube="salir">Salir</button>';
}

function mostrarAcceso(mensaje = "") {
  $("acceso").classList.remove("hidden");
  document.body.classList.add("con-acceso");
  $("accesoError").textContent = mensaje || (navigator.onLine ? "" : "Necesitas señal para entrar la primera vez.");
  pintarEstadoNube();
  setTimeout(() => $("accesoForm").elements.correo.focus(), 50);
}

function ocultarAcceso() {
  $("acceso").classList.add("hidden");
  document.body.classList.remove("con-acceso");
}

async function entrar(e) {
  e.preventDefault();
  const f = $("accesoForm");
  const correo = f.elements.correo.value.trim().toLowerCase();
  const boton = f.querySelector("button[type=submit]");
  $("accesoError").textContent = "";
  if (!navigator.onLine) { $("accesoError").textContent = "Necesitas señal para entrar."; return; }
  boton.disabled = true;
  boton.textContent = "Entrando…";
  try {
    nube.sesion = sesionDe(await pedirAuth("token?grant_type=password", { email: correo, password: f.elements.clave.value }), correo);
    // Comprobar que el correo está dado de alta en el equipo antes de dejarlo pasar.
    const r = await pedirDatos("rpc/es_miembro", { method: "POST", body: "{}" });
    if ((await r.json()) !== true) {
      await cerrarSesionRemota();
      throw new ErrorNube("Tu correo no está autorizado en el equipo. Pide al administrador que te agregue.");
    }
    guardarSesion();
    f.reset();
    ocultarAcceso();
    await sincronizar();
  } catch (err) {
    nube.sesion = null;
    guardarSesion();
    $("accesoError").textContent = err instanceof ErrorNube ? err.message : "No se pudo conectar. Revisa la señal.";
  } finally {
    boton.disabled = false;
    boton.textContent = "Entrar";
  }
}

async function cerrarSesionRemota() {
  try {
    await fetch(NUBE.url + "/auth/v1/logout", { method: "POST", headers: { apikey: NUBE.clave, Authorization: "Bearer " + nube.sesion.access_token } });
  } catch { /* sin señal: la sesión se borra igual en el teléfono */ }
}

async function salir() {
  const n = pendientesNube();
  const aviso = n
    ? "Hay " + n + (n === 1 ? " cambio que no se ha subido" : " cambios que no se han subido") + " a la nube. Si sales ahora se perderán.\n\n¿Salir de todos modos?"
    : "Al salir se quitan los datos de este teléfono (siguen en la nube). ¿Salir?";
  if (!confirm(aviso)) return;
  await cerrarSesionRemota();
  nube.sesion = null;
  nube.hecho = {};
  nube.cursor = "";
  nube.ultimaVez = 0;
  guardarSesion();
  localStorage.removeItem(SYNC_KEY);
  // En un teléfono compartido, la siguiente persona no debe ver lo capturado por otra cuenta.
  estado.recipes = [];
  estado.activities = [];
  estado.harvests = [];
  guardarLocal();
  renderAll();
  mostrarAcceso();
}

function initNube() {
  if (!nubeActiva()) return;
  nube.sesion = leerJSON(SESION_KEY, null);
  const s = leerJSON(SYNC_KEY, {});
  nube.hecho = s.hecho || {};
  nube.cursor = s.cursor || "";

  $("accesoForm").onsubmit = entrar;
  $("nubeEstado").onclick = e => {
    const b = e.target.closest("[data-nube]");
    if (!b) return;
    if (b.dataset.nube === "sync") sincronizar();
    else salir();
  };
  window.addEventListener("online", sincronizar);
  window.addEventListener("offline", () => pintarEstadoNube());
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sincronizar(); });
  setInterval(() => { if (document.visibilityState === "visible") sincronizar(); }, 60000);

  // Con sesión guardada se entra directo, aunque no haya señal; sin sesión hay que entrar.
  if (nube.sesion) sincronizar();
  else mostrarAcceso();
}
