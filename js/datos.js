"use strict";
// Datos fijos de las unidades productivas.
// El programa anual (calendario, pasadas, plagas, labores) vive en programa-datos.js.
// Siguiente mejora posible: poder editarlos desde la propia app.

// marco: distancia entre árboles; arbHa: árboles por hectárea; joven: recibe poda de formación.
const units = [
  { key: "Cañadas|Limón", ranch: "Cañadas", crop: "Limón", age: "5–10 años", ha: 50, marco: "6×6 m", arbHa: 278 },
  { key: "Arrabales|Limón", ranch: "Arrabales", crop: "Limón", age: "5–15 años", ha: 80, marco: "6×6 m", arbHa: 278 },
  { key: "La Poza|Naranja", ranch: "La Poza", crop: "Naranja", age: "10–20 años", ha: 50, marco: "7×7 m", arbHa: 204 },
  { key: "La Poza|Limón", ranch: "La Poza", crop: "Limón", age: "3–5 años", ha: 40, marco: "6×6 m", arbHa: 278, joven: true },
  { key: "Potingo|Naranja", ranch: "Potingo", crop: "Naranja", age: "10–20 años", ha: 15, marco: "7×7 m", arbHa: 204 },
  { key: "Arrabales|Toronja", ranch: "Arrabales", crop: "Toronja", age: "10–15 años", ha: 40, marco: "7×7 m", arbHa: 204 },
  { key: "Potingo|Limón", ranch: "Potingo", crop: "Limón", age: "2–3 años", ha: 125, marco: "6×6 m", arbHa: 278, joven: true },
  { key: "Rincón de la Miel|Toronja", ranch: "Rincón de la Miel", crop: "Toronja", age: "10–15 años", ha: 40, marco: "7×7 m", arbHa: 204 }
];

const varieties = {
  "Limón": ["Sin especificar", "Persa", "Mexicano", "Italiano", "Otra"],
  "Toronja": ["Sin especificar", "Rio Red", "Marsh", "Star Ruby", "Otra"],
  "Naranja": ["Sin especificar", "Valencia", "Valencia Late", "Navel", "Otra"]
};

// Resumen de los 12 análisis de suelo (detalle por tabla en programa-datos.js).
const soilProfile = [
  ["pH", "5.0 – 6.5 · ácido"],
  ["Materia orgánica", "0.3 – 2.3 %"],
  ["Nitrógeno", "Muy bajo · limitante"],
  ["Fósforo", "Medio · 15–18 ppm"],
  ["Potasio", "Medio · 185–222 ppm"],
  ["Magnesio", "Suficiente"]
];

const cropColors = { "Limón": "#d5bd40", "Toronja": "#e88148", "Naranja": "#e7a02e" };
const chartCropColors = { "Limón": "#c7ad32", "Toronja": "#e27b45", "Naranja": "#df9b28" };
const caliberColors = { "Extra": "#e27b45", "Grande": "#39795a", "Mediano": "#8bab61", "Chico": "#d6b641", "Sin clasificar": "#aab5af" };
const activityStatuses = ["Programada", "En proceso", "Realizada", "Cancelada"];
const presetTanks = ["400", "500", "600", "1200", "1800"];

if (typeof module !== "undefined") {
  module.exports = { units, varieties };
}
