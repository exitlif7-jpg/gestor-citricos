// Verifica que el modo sin conexión guarde todos los archivos que usa la app.
// Si agregas un script, estilo o ícono y olvidas ponerlo en sw.js, esta prueba falla
// (en campo, la app abriría rota sin señal).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const leer = archivo => fs.readFileSync(path.join(ROOT, archivo), "utf8");

/** Lista ARCHIVOS declarada en sw.js. */
function archivosEnCache() {
  const bloque = leer("sw.js").match(/const ARCHIVOS = (\[[\s\S]*?\]);/);
  assert.ok(bloque, "sw.js debe declarar const ARCHIVOS = [...]");
  return JSON.parse(bloque[1]);
}

/** Archivos locales que index.html y manifest.json piden al cargar. */
function archivosQueUsaLaApp() {
  const html = leer("index.html");
  const enHtml = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]);
  const iconos = JSON.parse(leer("manifest.json")).icons.map(i => i.src);
  return [...new Set([...enHtml, ...iconos])];
}

test("cada archivo que usa la app está en la caché del service worker", () => {
  const cache = archivosEnCache();
  const faltan = archivosQueUsaLaApp().filter(f => !cache.includes(f));
  assert.deepEqual(faltan, [], "Agrega estos archivos a ARCHIVOS en sw.js");
});

test("cada archivo de la caché existe (si no, la instalación falla completa)", () => {
  const noExisten = archivosEnCache().filter(f => f !== "./" && !fs.existsSync(path.join(ROOT, f)));
  assert.deepEqual(noExisten, []);
});

test("todos los scripts de js/ se cargan en index.html", () => {
  const html = leer("index.html");
  const sinCargar = fs.readdirSync(path.join(ROOT, "js")).filter(f => !html.includes('src="js/' + f + '"'));
  assert.deepEqual(sinCargar, []);
});
