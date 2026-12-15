// Service worker: guarda la app en el dispositivo para que abra sin señal.
//
// IMPORTANTE: cada vez que cambies cualquier archivo de la app, sube VERSION
// (v1 → v2 ...). Así los teléfonos detectan la versión nueva y ofrecen "Actualizar".
// Si agregas un archivo nuevo, agrégalo también a ARCHIVOS (npm test lo verifica).

const VERSION = "v3";
const CACHE = "gestor-citricos-" + VERSION;

const ARCHIVOS = [
  "./",
  "index.html",
  "manifest.json",
  "css/estilos.css",
  "js/datos.js",
  "js/programa-datos.js",
  "js/nube-config.js",
  "js/utilidades.js",
  "js/calculos.js",
  "js/sincronizacion.js",
  "js/almacenamiento.js",
  "js/resumen.js",
  "js/programa.js",
  "js/recomendaciones.js",
  "js/labores.js",
  "js/cosecha.js",
  "js/sin-conexion.js",
  "js/nube.js",
  "js/app.js",
  "iconos/icono-192.png",
  "iconos/icono-512.png",
  "iconos/icono-maskable-512.png",
  "iconos/apple-touch-icon.png"
];

// Instalación: descarga y guarda todos los archivos de la app.
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ARCHIVOS)));
});

// Activación: borra las versiones anteriores y toma el control de la página.
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("gestor-citricos-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// La página pide activar la versión nueva cuando el usuario toca "Actualizar".
self.addEventListener("message", event => {
  if (event.data === "ACTUALIZAR") self.skipWaiting();
});

// Peticiones: primero lo guardado (funciona sin señal); si no está, se pide a la red.
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;
      return fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => (request.mode === "navigate" ? caches.match("index.html") : Response.error()));
    })
  );
});
