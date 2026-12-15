# Gestor operativo de cítricos

App web para planear y registrar el manejo de huertas de limón, toronja y naranja:
programa anual de manejo (Dic 2026 – Nov 2027), recomendaciones de aplicación con cálculo
de tanques y dosis, bitácora de labores, y registro de cosecha con calibre y calidad.

## Programa anual

La pestaña **Programa anual** convierte el programa nutricional y fitosanitario en un
calendario de trabajo:

- **Mes en curso:** pasada foliar (N1–N9 limón, T1–T8 naranja/toronja), programa de raíz
  (R1–R3), aplicación al suelo (A1/A2) con kilos y bultos por lote, plagas en ventana de
  control o monitoreo, labores culturales y lo que ya hay en la bitácora.
- **Calendario de 12 meses** en 6 secciones plegables, con buscador (psílido, boro, cobre…).
  Al tocar un mes se ve su detalle.
- **Botones que conectan con el resto de la app:** "Crear recomendación con esta pasada"
  llena el formulario de Recomendaciones; "Programar" agenda la labor en la bitácora.
- Tablas de consulta: nutrición al suelo, 12 análisis de suelo, ingredientes activos y
  reglas de mezcla.

Los datos del programa están en `js/programa-datos.js`. Para un ciclo nuevo se cambia ese
archivo (y `CICLO.inicio`); `npm test` revisa que los meses y totales sigan cuadrando.

## Cómo abrirla

- **Uso normal:** doble clic en `index.html`. No necesita internet.
- **Para desarrollar:** `npm start` y abre <http://localhost:5173>.

## Pruebas automáticas

```
npm test
```

Prueban los cálculos de `js/calculos.js` (tanques, dosis, calidad, rendimiento, meses del
ciclo) y que los datos del programa anual cuadren con el PDF (totales de fertilizante,
meses de cada pasada, etc.) con el probador integrado de Node; no hay que instalar nada.
Están en `pruebas/`.
**Corre `npm test` antes de cada commit**, sobre todo si tocaste un cálculo.

Los datos se guardan en el navegador (localStorage). Usa **Descargar respaldo** en
"Labores de rancho" para guardar una copia en archivo.

## Modo sin señal (PWA)

Publicada en una dirección `https://`, la app se puede **instalar en el celular**
(menú del navegador → "Instalar app" o "Agregar a pantalla de inicio") y abre sin internet.
Si no hay señal aparece un aviso, y todo lo que se capture queda guardado en el teléfono.

- `sw.js` (service worker) guarda los archivos de la app en el dispositivo.
- `manifest.json` define nombre, ícono y colores de la app instalada.
- `js/sin-conexion.js` muestra el aviso de sin señal y el de versión nueva.

**Al publicar cambios:** sube `VERSION` en `sw.js` (v1 → v2…). Los teléfonos mostrarán
"Hay una versión nueva" con un botón **Actualizar**. Si agregas un archivo, añádelo a
`ARCHIVOS` en `sw.js`; `npm test` avisa si se te olvida.

El modo sin señal no funciona al abrir con doble clic (`file://`): los navegadores solo lo
permiten en `https://` o en `localhost`. Ten en cuenta que cada dirección guarda sus propios
datos: lo capturado con doble clic no aparece en la versión publicada. Para pasarlo, usa
**Descargar respaldo** e **Importar respaldo**.

## Estructura

```
index.html               Estructura de la página (pestañas y formularios)
css/estilos.css          Estilos y versión para imprimir
js/datos.js              Unidades productivas (ha, edad, marco de plantación), catálogos
js/programa-datos.js     Programa anual: pasadas, plagas, labores, suelos (fuente: PDF)
js/utilidades.js         Funciones de apoyo (formato, fechas, CSV, selects)
js/calculos.js           Cálculos puros (tanques, dosis, rendimiento, meses del ciclo)
js/almacenamiento.js     Guardado en el navegador y respaldos
js/resumen.js            Pestaña Resumen
js/programa.js           Pestaña Programa anual (mes en curso y calendario)
js/recomendaciones.js    Pestaña Recomendaciones y hoja de aplicación
js/labores.js            Pestaña Labores de rancho
js/cosecha.js            Pestaña Cosecha y calidad
js/sin-conexion.js       Service worker, aviso de sin señal y de versión nueva
js/app.js                Arranque de la app
sw.js                    Service worker: caché para funcionar sin internet
manifest.json            Datos para instalar la app (nombre, íconos, colores)
iconos/                  Íconos de la app instalada
herramientas/servidor.js Servidor local para desarrollo
pruebas/                 Pruebas automáticas de los cálculos
package.json             Comandos npm start y npm test
```

Los scripts se cargan en orden desde `index.html`; `app.js` va al final y arranca todo.

## Trabajar con Git

```
git status                 # qué cambió
git add .                  # preparar los cambios
git commit -m "Mensaje"    # guardar un punto en el historial
git log --oneline          # ver el historial
```

## Hoja de ruta

1. ~~Corregir errores~~
2. ~~Reorganizar en carpetas y usar Git~~
3. ~~Pruebas automáticas de `js/calculos.js`~~
4. Base de datos en la nube con usuarios
5. ~~PWA instalable que funcione sin señal en campo~~
6. ~~Publicar en `https://` (GitHub Pages) para instalarla en los celulares~~
7. ~~Programa anual de manejo conectado a recomendaciones y labores~~
