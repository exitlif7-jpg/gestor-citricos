"use strict";
// Modo sin conexión: activa el service worker, avisa cuando no hay señal
// y ofrece actualizar cuando hay una versión nueva de la app.

let updateRequested = false;

/** Muestra la barra de aviso. Sin texto, la oculta. */
function showNetStatus(text = "", kind = "", buttonText = "", onClick = null) {
  const bar = $("netStatus");
  bar.className = "netstatus noPrint" + (text ? " " + kind : " hidden");
  bar.innerHTML = text ? "<span>" + esc(text) + "</span>" + (buttonText ? '<button class="btn" type="button">' + esc(buttonText) + "</button>" : "") : "";
  if (buttonText && onClick) bar.querySelector("button").onclick = onClick;
}

function updateOnlineStatus() {
  if (navigator.onLine) showNetStatus();
  else showNetStatus("Sin señal: puedes seguir capturando. Se guarda en este equipo" + (nubeActiva() ? " y se sube solo al volver la señal." : "."), "offline");
}

/** Hay una versión nueva instalada y esperando: ofrecer cambiar a ella. */
function offerUpdate(worker) {
  showNetStatus("Hay una versión nueva de la app.", "update", "Actualizar", () => {
    updateRequested = true;
    worker.postMessage("ACTUALIZAR");
  });
}

function initSinConexion() {
  updateOnlineStatus();
  window.addEventListener("online", updateOnlineStatus);
  window.addEventListener("offline", updateOnlineStatus);

  // Los service workers solo funcionan desde https:// o localhost, no con doble clic (file://).
  if (!("serviceWorker" in navigator) || location.protocol === "file:") return;

  navigator.serviceWorker.register("sw.js").then(registration => {
    if (registration.waiting && navigator.serviceWorker.controller) offerUpdate(registration.waiting);
    registration.addEventListener("updatefound", () => {
      const worker = registration.installing;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) offerUpdate(worker);
      });
    });
  }).catch(err => console.error("No se pudo activar el modo sin conexión:", err));

  // Recarga una sola vez, y solo cuando el usuario pidió actualizar.
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (updateRequested) {
      updateRequested = false;
      location.reload();
    }
  });

  // Pide al navegador no borrar los datos guardados cuando falte espacio.
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(() => {});
  }
}
