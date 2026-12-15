# Gestor operativo de cítricos

App web para planear y registrar el manejo de huertas de limón, toronja y naranja:
recomendaciones de aplicación con cálculo de tanques y dosis, bitácora de labores,
y registro de cosecha con calibre y calidad.

## Cómo abrirla

- **Uso normal:** doble clic en `index.html`. No necesita internet.
- **Para desarrollar:** `npm start` y abre <http://localhost:5173>.

## Pruebas automáticas

```
npm test
```

Prueban los cálculos de `js/calculos.js` (tanques, dosis, calidad, rendimiento) con el
probador integrado de Node; no hay que instalar nada. Están en `pruebas/`.
**Corre `npm test` antes de cada commit**, sobre todo si tocaste un cálculo.

Los datos se guardan en el navegador (localStorage). Usa **Descargar respaldo** en
"Labores de rancho" para guardar una copia en archivo.

## Estructura

```
index.html               Estructura de la página (pestañas y formularios)
css/estilos.css          Estilos y versión para imprimir
js/datos.js              Unidades productivas, calendario, catálogos
js/utilidades.js         Funciones de apoyo (formato, fechas, CSV, selects)
js/calculos.js           Cálculos agronómicos puros (tanques, dosis, rendimiento)
js/almacenamiento.js     Guardado en el navegador y respaldos
js/resumen.js            Pestaña Resumen y calendario
js/recomendaciones.js    Pestaña Recomendaciones y hoja de aplicación
js/labores.js            Pestaña Labores de rancho
js/cosecha.js            Pestaña Cosecha y calidad
js/app.js                Arranque de la app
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
5. PWA instalable que funcione sin señal en campo
