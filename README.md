# Gestor operativo de cítricos

App web para planear y registrar el manejo de huertas de limón, toronja y naranja:
programa anual de manejo (Dic 2026 – Nov 2027), recomendaciones de aplicación con cálculo
de tanques y dosis, bitácora de labores, y registro de cosecha con calibre y calidad.

## Programa anual

La pestaña **Programa anual** convierte el programa nutricional y fitosanitario en un
calendario de trabajo de 12 meses, en 6 secciones plegables y con buscador (psílido, boro,
cobre…). Todo se consulta desde el calendario:

- **Al tocar una barra se abre su ficha:** pasada foliar (N1–N9 limón, T1–T8
  naranja/toronja) o de raíz (R1–R3) con nutrición, bioestimulación y protección;
  aplicación al suelo (A1/A2) con kilos y bultos por lote; plaga o enfermedad con época de
  riesgo, cuándo actuar, ingredientes activos y las pasadas que la atienden; labores,
  clima y fenología con lo que ocurre en ese periodo.
- **Al tocar un mes** se ve todo lo de ese mes, incluida la bitácora.
- **Botones que conectan con el resto de la app:** "Crear recomendación con esta pasada"
  llena el formulario de Recomendaciones; "Programar" agenda la labor en la bitácora.

Los datos están en `js/programa-datos.js`. Combinan el PDF "Programa Manejo Cítricos 2027"
con el calendario HTML anterior, que agrega meses y detalle (cortes selectivos, floración
escalonada, más meses de labores). Para un ciclo nuevo se cambia ese archivo (y
`CICLO.inicio`); `npm test` revisa que los meses y totales sigan cuadrando.

La pestaña **Resumen** muestra la superficie por cultivo, los lotes de cada rancho (edad,
marco, árboles, pendientes), las actividades pendientes y el diagnóstico de suelo de las 12
tablas, con la nutrición al suelo 2027 como sección desplegable.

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

## Base de datos en la nube (Supabase)

Cada persona del equipo entra con su correo y contraseña y todos ven las mismas
recomendaciones, labores y cosechas. Sin señal se sigue capturando: los datos se guardan en
el teléfono y se suben solos cuando vuelve la conexión (barra de estado bajo el título).

- `supabase/esquema.sql`: tablas y reglas de seguridad. Se pega en Supabase → SQL Editor.
- `js/nube-config.js`: dirección del proyecto y clave **pública**. Vacío = solo en el teléfono.
- `js/nube.js`: entrada, sesión y sincronización (fetch directo, sin librerías).
- `js/sincronizacion.js`: qué subir y qué bajar; probado en `pruebas/sincronizacion.test.js`.

**Dar de alta a alguien:** en Supabase → Authentication → Users → *Add user* (correo y
contraseña, con *Auto Confirm User*), y agregar su correo a la tabla `miembros`
(última línea de `esquema.sql`). Quien no esté en `miembros` no puede leer ni escribir nada.

Si dos personas cambian el mismo registro sin señal, queda el último que se sube.
Al tocar **Salir** se quitan los datos del teléfono (siguen en la nube).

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
datos: lo capturado con doble clic no aparece en la versión publicada.

## Estructura

```
index.html               Estructura de la página (pestañas y formularios)
css/estilos.css          Estilos y versión para imprimir
js/datos.js              Unidades productivas (ha, edad, marco de plantación), catálogos
js/programa-datos.js     Programa anual: pasadas, plagas, labores, suelos (fuente: PDF)
js/utilidades.js         Funciones de apoyo (formato, fechas, CSV, selects)
js/calculos.js           Cálculos puros (tanques, dosis, rendimiento, meses del ciclo)
js/nube-config.js        Dirección y clave pública de Supabase
js/sincronizacion.js     Qué subir y qué bajar de la nube (funciones puras)
js/almacenamiento.js     Guardado en el teléfono
js/resumen.js            Pestaña Resumen (ranchos, pendientes, diagnóstico de suelo)
js/programa.js           Pestaña Programa anual (calendario y fichas)
js/recomendaciones.js    Pestaña Recomendaciones y hoja de aplicación
js/labores.js            Pestaña Labores de rancho
js/cosecha.js            Pestaña Cosecha y calidad
js/sin-conexion.js       Service worker, aviso de sin señal y de versión nueva
js/nube.js               Entrada con correo, sesión y sincronización con Supabase
supabase/esquema.sql     Tablas y reglas de seguridad de la base de datos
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
