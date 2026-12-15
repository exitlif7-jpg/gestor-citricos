"use strict";
// Datos fijos de las unidades productivas y del calendario agronómico.
// Siguiente mejora posible: poder editarlos desde la propia app.

const units = [
  { key: "Cañadas|Limón", ranch: "Cañadas", crop: "Limón", age: "5–10 años", ha: 50 },
  { key: "Arrabales|Limón", ranch: "Arrabales", crop: "Limón", age: "5–15 años", ha: 80 },
  { key: "La Poza|Naranja", ranch: "La Poza", crop: "Naranja", age: "10–20 años", ha: 50 },
  { key: "La Poza|Limón", ranch: "La Poza", crop: "Limón", age: "3–5 años", ha: 40 },
  { key: "Potingo|Naranja", ranch: "Potingo", crop: "Naranja", age: "10–20 años", ha: 15 },
  { key: "Arrabales|Toronja", ranch: "Arrabales", crop: "Toronja", age: "10–15 años", ha: 40 },
  { key: "Potingo|Limón", ranch: "Potingo", crop: "Limón", age: "2–3 años", ha: 125 },
  { key: "Rincón de la Miel|Toronja", ranch: "Rincón de la Miel", crop: "Toronja", age: "10–15 años", ha: 40 }
];

const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

const varieties = {
  "Limón": ["Sin especificar", "Persa", "Mexicano", "Italiano", "Otra"],
  "Toronja": ["Sin especificar", "Rio Red", "Marsh", "Star Ruby", "Otra"],
  "Naranja": ["Sin especificar", "Valencia", "Valencia Late", "Navel", "Otra"]
};

// Etapa fenológica de cada cultivo, de enero a diciembre.
const stagesNaranjaToronja = ["Cosecha según variedad", "Reposo / inducción floral", "Floración posible", "Floración / cuajado", "Cuajado / fruto pequeño", "Desarrollo de fruto", "Desarrollo de fruto", "Fruto en crecimiento", "Maduración según variedad", "Maduración / cosecha", "Cosecha según variedad", "Cosecha / recuperación"];
const stages = {
  "Limón": ["Cosecha y floración escalonada", "Brotación / floración variable", "Floración / cuajado", "Cuajado y fruto pequeño", "Brotación de lluvias / fruto pequeño", "Brote y fruto en crecimiento", "Brotación y fruto en expansión", "Fruto en expansión", "Fruto / transición", "Maduración y cosecha", "Cosecha / brotación", "Cosecha / mantenimiento"],
  "Toronja": stagesNaranjaToronja,
  "Naranja": stagesNaranjaToronja
};

// [plagas y enfermedades, labores y manejo] por mes.
const risks = [
  ["Psílido, ácaros; fruta madura", "Revisar brotes, fruta y caída; higiene de herramientas"],
  ["Psílido, pulgones, minador; floración temprana", "Registrar brotación y floración"],
  ["Psílido, ácaros y minador", "Monitorear brotes y cuajado"],
  ["Minador, ácaros; gomosis en suelo saturado", "Revisar drenaje y fruto en crecimiento"],
  ["Psílido, minador, pulgones; melanosis en lluvias", "Monitorear brotes tiernos y drenajes"],
  ["Psílido, minador, áfidos; melanosis y gomosis por humedad", "Inspeccionar copa y zona radicular"],
  ["Minador, pulgones, ácaros; enfermedades con humedad", "Registrar brotes afectados y lluvia"],
  ["Ácaros con calor; enfermedades con humedad", "Revisar agua, copa y calibre"],
  ["Mosca de la fruta; minador en brote otoñal", "Revisar fruta/trampas y retirar fruta caída"],
  ["Mosca de la fruta; psílido en nuevos brotes", "Cosechar por madurez y registrar calidad"],
  ["Psílido, mosca donde persiste fruta", "Registrar cortes y fruta remanente"],
  ["Psílido; ácaros en sequedad; gomosis con humedad", "Consolidar labores y mantener drenaje"]
];

const soilProfile = [
  ["pH", "5.68"],
  ["Materia orgánica", "1.24%"],
  ["Nitrógeno", "Prioridad de manejo"],
  ["Magnesio", "Suficiente"],
  ["Fósforo", "Nivel medio"],
  ["Potasio", "Nivel medio"]
];

const cropColors = { "Limón": "#d5bd40", "Toronja": "#e88148", "Naranja": "#e7a02e" };
const chartCropColors = { "Limón": "#c7ad32", "Toronja": "#e27b45", "Naranja": "#df9b28" };
const caliberColors = { "Extra": "#e27b45", "Grande": "#39795a", "Mediano": "#8bab61", "Chico": "#d6b641", "Sin clasificar": "#aab5af" };
const activityStatuses = ["Programada", "En proceso", "Realizada", "Cancelada"];
const presetTanks = ["400", "500", "600", "1200", "1800"];
