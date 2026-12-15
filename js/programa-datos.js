"use strict";
// Programa de manejo nutricional y fitosanitario · ciclo Dic 2026 – Nov 2027.
// Fuente: "Programa Manejo Cítricos 2027" (PDF de 10 páginas).
//
// Cómo leer los meses: el ciclo empieza en diciembre, así que el índice 0 es
// Dic 2026 y el 11 es Nov 2027. Cada "tramo" va de `de` hasta `hasta` (sin
// incluirlo) y admite medios meses: { de: 3.5, hasta: 5 } = mediados de marzo
// a fin de abril.

const CICLO = {
  titulo: "Dic 2026 – Nov 2027",
  inicio: "2026-12-01",
  meses: [
    { abbr: "Dic", nombre: "Diciembre", anio: 2026 },
    { abbr: "Ene", nombre: "Enero", anio: 2027 },
    { abbr: "Feb", nombre: "Febrero", anio: 2027 },
    { abbr: "Mar", nombre: "Marzo", anio: 2027 },
    { abbr: "Abr", nombre: "Abril", anio: 2027 },
    { abbr: "May", nombre: "Mayo", anio: 2027 },
    { abbr: "Jun", nombre: "Junio", anio: 2027 },
    { abbr: "Jul", nombre: "Julio", anio: 2027 },
    { abbr: "Ago", nombre: "Agosto", anio: 2027 },
    { abbr: "Sep", nombre: "Septiembre", anio: 2027 },
    { abbr: "Oct", nombre: "Octubre", anio: 2027 },
    { abbr: "Nov", nombre: "Noviembre", anio: 2027 }
  ]
};

// Temporadas de la región (iguales para los tres cultivos).
const CLIMA = [
  { de: 0, hasta: 3, texto: "Nortes", detalle: "Frío y llovizna", clase: "c-nortes" },
  { de: 3, hasta: 6, texto: "Seco y cálido", detalle: "Sin lluvias, temperaturas altas", clase: "c-seco" },
  { de: 6, hasta: 7.5, texto: "Lluvias", detalle: "Inicio de la temporada de lluvias", clase: "c-lluvias" },
  { de: 7.5, hasta: 9, texto: "Canícula", detalle: "Pausa de lluvias con calor", clase: "c-canicula" },
  { de: 9, hasta: 11, texto: "Lluvias", detalle: "Segunda parte de la temporada de lluvias", clase: "c-lluvias" },
  { de: 11, hasta: 12, texto: "Nortes", detalle: "Frío y llovizna", clase: "c-nortes" }
];

// Dos aplicaciones al suelo, al voleo, con la humedad de las lluvias.
const APLICACIONES_SUELO = [
  {
    codigo: "A1", de: 6, hasta: 8, periodo: "Junio–julio",
    urea: 0.55, potasio: 0.5,
    queSeAplica: "55 % de la urea + 50 % del sulfato de potasio",
    paraQue: "Inicio de lluvias, brotación de verano y llenado de fruto"
  },
  {
    codigo: "A2", de: 10, hasta: 12, periodo: "Octubre–noviembre",
    urea: 0.45, potasio: 0.5,
    queSeAplica: "45 % de la urea + 50 % del sulfato de potasio",
    paraQue: "Brote de otoño y reservas para la floración del siguiente ciclo"
  }
];

// Cantidades por año y por unidad (urea = fuente de N; sulfato de potasio = fuente de K).
// Toneladas y bultos tal como vienen en el programa.
const GRANULAR = {
  "Cañadas|Limón": { ureaKgHa: 216, potasioKgHa: 110, ureaT: 10.8, potasioT: 5.5, totalT: 16.3, bultos: 326 },
  "Arrabales|Limón": { ureaKgHa: 257, potasioKgHa: 130, ureaT: 20.5, potasioT: 10.4, totalT: 30.9, bultos: 618 },
  "La Poza|Naranja": { ureaKgHa: 242, potasioKgHa: 120, ureaT: 12.1, potasioT: 6.0, totalT: 18.1, bultos: 362 },
  "La Poza|Limón": { ureaKgHa: 146, potasioKgHa: 70, ureaT: 5.9, potasioT: 2.8, totalT: 8.7, bultos: 173 },
  "Potingo|Naranja": { ureaKgHa: 242, potasioKgHa: 120, ureaT: 3.6, potasioT: 1.8, totalT: 5.4, bultos: 109 },
  "Arrabales|Toronja": { ureaKgHa: 242, potasioKgHa: 140, ureaT: 9.7, potasioT: 5.6, totalT: 15.3, bultos: 306 },
  "Potingo|Limón": { ureaKgHa: 106, potasioKgHa: 50, ureaT: 13.2, potasioT: 6.2, totalT: 19.4, bultos: 389 },
  "Rincón de la Miel|Toronja": { ureaKgHa: 242, potasioKgHa: 140, ureaT: 9.7, potasioT: 5.6, totalT: 15.3, bultos: 306 }
};
const GRANULAR_TOTAL = { ha: 440, ureaT: 85.5, potasioT: 44.0, totalT: 129.5, bultos: 2589 };

// Programa radicular (igual para limón, naranja y toronja).
const RAIZ = [
  {
    codigo: "R1", mes: 2, etapa: "Antes de floración", etapaForm: "Prefloración",
    nutricion: ["Fósforo y calcio radicular"],
    bio: ["Extracto de algas radicular", "Ácidos húmicos y fúlvicos", "Aminoácidos"],
    proteccion: ["Trichoderma o Bacillus para biocontrol de hongos del suelo", "Revisión de cuello y tronco"]
  },
  {
    codigo: "R2", mes: 6, etapa: "Inicio de lluvias, junto con la aplicación 1", etapaForm: "Desarrollo de fruto",
    nutricion: ["Microelementos al suelo"],
    bio: ["Extracto de algas radicular", "Ácidos húmicos y fúlvicos", "Micorrizas"],
    proteccion: ["Phytophthora: fosetil-Al o fosfitos al suelo", "Metalaxil-M en focos con gomosis", "Mejorar drenaje en zonas con encharcamiento"]
  },
  {
    codigo: "R3", mes: 9, etapa: "Fin de lluvias, antes de la aplicación 2", etapaForm: "Calibre / calidad",
    nutricion: ["Fósforo y potasio radicular"],
    bio: ["Extracto de algas radicular", "Ácidos húmicos y fúlvicos", "Aminoácidos"],
    proteccion: ["Fosfitos o fosetil-Al al suelo", "Trichoderma o Bacillus", "Pincelado de troncos con cobre o fosfitos"]
  }
];

// Ingredientes activos de consulta por problema.
const INGREDIENTES = {
  psilido: { nombre: "Psílido asiático (HLB)", epoca: "Brotes: feb–mar, jul–ago, oct–nov", cuando: "Adultos o ninfas en brotes tiernos", ingredientes: "Imidacloprid, tiametoxam, spirotetramat, abamectina con aceite agrícola, bifentrina" },
  minador: { nombre: "Minador de la hoja", epoca: "Brotes", cuando: "Galerías en hojas nuevas", ingredientes: "Abamectina, spinetoram, ciromazina" },
  trips: { nombre: "Trips", epoca: "Floración y cuajado", cuando: "Daño en fruto joven", ingredientes: "Spinetoram, abamectina" },
  acaros: { nombre: "Ácaros", epoca: "Mar–jun", cuando: "Aumento de población en hojas y frutos", ingredientes: "Acequinocyl, bifenazate, abamectina, spirodiclofen, azufre" },
  tizon: { nombre: "Tizón floral y antracnosis", epoca: "Ene–abr", cuando: "Floración con humedad prolongada", ingredientes: "Azoxistrobina, piraclostrobina, difenoconazol, mancozeb" },
  phytophthora: { nombre: "Phytophthora (gomosis, pierna negra)", epoca: "Jun–oct", cuando: "Goma en tronco, encharcamiento", ingredientes: "Fosetil-Al, fosfitos, metalaxil-M, cobre en pincelado" },
  mancha: { nombre: "Mancha grasienta y roña", epoca: "Jun–sep", cuando: "Inicio de lluvias, manchas en hoja y fruto", ingredientes: "Cobre (hidróxido u oxicloruro), mancozeb, estrobilurinas, aceite mineral" },
  mosca: { nombre: "Mosca de la fruta (toronja y naranja)", epoca: "Ago–mar", cuando: "Captura en trampas", ingredientes: "Cebo de proteína hidrolizada con spinosad" }
};

// Atajos para escribir las ventanas de plagas: vM = monitoreo, vA = ventana de control.
const vM = (de, hasta, texto = "Monitoreo", detalle = "") => ({ de, hasta, tipo: "M", texto, detalle });
const vA = (de, hasta, texto = "Ventana de control", detalle = "") => ({ de, hasta, tipo: "A", texto, detalle });

// Las ventanas combinan el PDF (fuente principal) con el calendario HTML anterior,
// que agrega detalle (cortes selectivos, floración escalonada, meses extra de monitoreo).
const GRUPOS = {
  limon: {
    id: "limon",
    nombre: "Limón persa",
    cultivos: ["Limón"],
    prefijo: "N",
    nota: "",
    fenologia: [
      { id: "floracion", nombre: "Floración", tramos: [
        { de: 0, hasta: 2, texto: "Inducción", detalle: "Inducción floral invernal; preparación floral antes de la brotación." },
        { de: 2, hasta: 4, texto: "Floración", detalle: "Floración de primavera con brotes tiernos; transición a cuajado en marzo." },
        { de: 6, hasta: 8, texto: "Escalonada", detalle: "Brotación y floración escalonada con las lluvias de verano." }] },
      { id: "fruto", nombre: "Cuajado y fruto", tramos: [
        { de: 3.5, hasta: 5, texto: "Cuajado", detalle: "Cuajado y crecimiento inicial del fruto." },
        { de: 5, hasta: 10, texto: "Desarrollo y calibre del fruto", detalle: "Desarrollo del fruto (mayo) y calibre y calidad (junio a septiembre)." }] },
      { id: "cosecha", nombre: "Cosecha", tramos: [
        { de: 0, hasta: 2, texto: "Cosecha", detalle: "Cortes de invierno." },
        { de: 2, hasta: 6, texto: "Cortes selectivos", detalle: "Cortes selectivos durante floración y cuajado." },
        { de: 6, hasta: 12, texto: "Cosecha", detalle: "Cosecha principal de verano y otoño." }] },
      { id: "brotacion", nombre: "Brotación", tramos: [
        { de: 2, hasta: 5, texto: "Flush de primavera", detalle: "Brote de primavera (feb–abr): ventana principal de psílido y minador." },
        { de: 7, hasta: 9, texto: "Flush de verano", detalle: "Brote de verano (jul–ago)." },
        { de: 10, hasta: 12, texto: "Flush de otoño", detalle: "Brote de otoño (oct–nov)." }] }
    ],
    analisis: [{ de: 1, hasta: 2, texto: "Suelo" }, { de: 7, hasta: 10, texto: "Hoja" }],
    foliar: [
      {
        codigo: "N1", mes: 0, etapa: "Reposo y prefloración", etapaForm: "Prefloración",
        nutricion: ["Nitrógeno (urea de bajo biuret)", "Zinc y manganeso quelatados", "Magnesio"],
        bio: ["Extracto de algas", "Aminoácidos"],
        proteccion: ["Monitoreo de psílido en brotes de invierno", "Aceite agrícola si hay presencia", "Revisión de botones florales"]
      },
      {
        codigo: "N2", mes: 2, etapa: "Brotación de primavera", etapaForm: "Brotación vegetativa",
        nutricion: ["Boro", "Nitrógeno foliar"],
        bio: ["Extracto de algas (citoquininas y auxinas)"],
        proteccion: ["Psílido: imidacloprid o tiametoxam", "Minador: abamectina con aceite o spinetoram", "Tizón floral: azoxistrobina (preventivo)", "Cobre en brote nuevo"]
      },
      {
        codigo: "N3", mes: 3, etapa: "Floración plena", etapaForm: "Floración",
        nutricion: ["Potasio", "Zinc", "Boro"],
        bio: ["Aminoácidos y algas para cuajado"],
        proteccion: ["Antracnosis y tizón floral: piraclostrobina o difenoconazol", "Trips: spinetoram", "Sin cobre en plena flor abierta"]
      },
      {
        codigo: "N4", mes: 4, etapa: "Cuajado", etapaForm: "Cuajado / fruto pequeño",
        nutricion: ["Calcio (nitrato de calcio o quelato)", "Boro", "Fósforo foliar o fosfitos"],
        bio: ["Aminoácidos", "Extracto de algas"],
        proteccion: ["Ácaros: acequinocyl o bifenazate", "Trips: spinetoram (rotar con abamectina)", "Antracnosis: mancozeb o estrobilurina"]
      },
      {
        codigo: "N5", mes: 5, etapa: "Crecimiento inicial del fruto", etapaForm: "Desarrollo de fruto",
        nutricion: ["Nitrógeno (urea de bajo biuret)", "Magnesio", "Microelementos"],
        bio: ["Extracto de algas", "Ácidos fúlvicos"],
        proteccion: ["Ácaros: spirodiclofen, abamectina o azufre", "Preparación para lluvias: fosfitos al suelo", "Monitoreo de psílido"]
      },
      {
        codigo: "N6", mes: 7, etapa: "Desarrollo del fruto", etapaForm: "Desarrollo de fruto",
        nutricion: ["Potasio", "Calcio"],
        bio: ["Aminoácidos para llenado de fruto"],
        proteccion: ["Phytophthora: fosetil-Al o fosfitos", "Mancha grasienta y roña: cobre", "Psílido en brote de verano: spirotetramat"]
      },
      {
        codigo: "N7", mes: 8, etapa: "Brote de verano y calibre", etapaForm: "Calibre / calidad",
        nutricion: ["Nitrógeno (urea de bajo biuret)", "Zinc", "Magnesio"],
        bio: ["Extracto de algas", "Aminoácidos"],
        proteccion: ["Psílido: rotar con bifentrina o abamectina + aceite", "Minador: spinetoram", "Mancha grasienta: cobre o mancozeb"]
      },
      {
        codigo: "N8", mes: 9, etapa: "Calibre y calidad", etapaForm: "Calibre / calidad",
        nutricion: ["Potasio (nitrato o sulfato)", "Calcio", "Fosfitos de potasio"],
        bio: ["Extracto de algas"],
        proteccion: ["Cobre preventivo de fin de lluvias", "Phytophthora: fosfitos o fosetil-Al, pincelado de troncos", "Monitoreo de ácaros"]
      },
      {
        codigo: "N9", mes: 10, etapa: "Brote de otoño", etapaForm: "Brotación vegetativa",
        nutricion: ["Nitrógeno (urea de bajo biuret)", "Microelementos", "Magnesio"],
        bio: ["Extracto de algas", "Aminoácidos"],
        proteccion: ["Psílido: tiametoxam o spirotetramat (rotar modo de acción)", "Minador: abamectina o spinetoram", "Roña: cobre"]
      }
    ],
    plagas: [
      { id: "psilido", nombre: "Psílido / HLB", tramos: [vM(0, 2), vA(2, 4, "Brote de primavera"), vM(4, 7), vA(7, 9, "Brote de verano"), vM(9, 10), vA(10, 12, "Brote de otoño")] },
      { id: "minador", nombre: "Minador de la hoja", tramos: [vA(2, 4, "Brote de primavera"), vA(7, 9, "Brote de verano"), vA(10, 12, "Brote de otoño")] },
      { id: "trips", nombre: "Trips", tramos: [vM(1, 2), vA(2, 5, "Floración y cuajado")] },
      { id: "acaros", nombre: "Ácaros", tramos: [vM(2, 4), vA(4, 6), vM(6, 7), vM(9, 10, "Monitoreo", "Monitoreo de ácaros al final de lluvias (N8).")] }
    ],
    enfermedades: [
      { id: "tizon", nombre: "Tizón floral / antracnosis", tramos: [vM(1, 2, "Monitoreo", "Revisión de botones florales y humedad."), vA(2, 5, "Floración con humedad")] },
      { id: "phytophthora", nombre: "Phytophthora", tramos: [vM(5, 6, "Monitoreo", "Monitoreo preventivo antes de lluvias."), vA(6, 11, "Lluvias"), vM(11, 12, "Monitoreo", "Revisión de cuello y tronco.")] },
      { id: "mancha", nombre: "Mancha grasienta / roña", tramos: [vM(5, 6, "Monitoreo", "Monitoreo antes del inicio de lluvias."), vA(6, 10, "Lluvias"), vM(10, 11)] }
    ]
  },

  nt: {
    id: "nt",
    nombre: "Naranja y toronja",
    cultivos: ["Naranja", "Toronja"],
    prefijo: "T",
    nota: "Naranja sigue el mismo programa que toronja, con énfasis en potasio y calcio durante el calibre para calidad de jugo y firmeza de cáscara.",
    fenologia: [
      { id: "floracion", nombre: "Floración", tramos: [
        { de: 2, hasta: 5, texto: "Floración", detalle: "Floración de primavera (feb–mar), floración plena en marzo y cierre en abril." }] },
      { id: "fruto", nombre: "Cuajado y fruto", tramos: [
        { de: 3.5, hasta: 6, texto: "Cuajado", detalle: "Cuajado de fruto (abril–mayo)." },
        { de: 6, hasta: 9.5, texto: "Desarrollo y calibre del fruto", detalle: "Desarrollo y calibre; en naranja, énfasis en calcio y potasio." },
        { de: 9.5, hasta: 11, texto: "Color", detalle: "Coloración y maduración del fruto." }] },
      { id: "cosecha", nombre: "Cosecha", tramos: [
        { de: 0, hasta: 4, texto: "Cosecha", detalle: "Cosecha de naranja y toronja; cierre en febrero–marzo." },
        { de: 10, hasta: 12, texto: "Cosecha", detalle: "Inicio de cosecha (octubre–noviembre)." }] },
      { id: "brotacion", nombre: "Brotación", tramos: [
        { de: 2, hasta: 5, texto: "Flush de primavera", detalle: "Brote de primavera (feb–abr)." },
        { de: 7, hasta: 9, texto: "Flush de verano", detalle: "Brote de verano (jul–ago)." },
        { de: 11, hasta: 12, texto: "Flush de otoño", detalle: "Brote de otoño y postcosecha." }] }
    ],
    analisis: [{ de: 1, hasta: 2, texto: "Suelo" }, { de: 8, hasta: 10, texto: "Hoja" }],
    foliar: [
      {
        codigo: "T1", mes: 1, etapa: "Prefloración", etapaForm: "Prefloración",
        nutricion: ["Nitrógeno (urea de bajo biuret)", "Zinc y manganeso quelatados", "Magnesio"],
        bio: ["Extracto de algas", "Aminoácidos"],
        proteccion: ["Psílido: monitoreo en brotes", "Antracnosis: revisión de botón floral y azoxistrobina si hay humedad"]
      },
      {
        codigo: "T2", mes: 2, etapa: "Brotación de primavera", etapaForm: "Brotación vegetativa",
        nutricion: ["Boro", "Nitrógeno foliar"],
        bio: ["Extracto de algas"],
        proteccion: ["Psílido: imidacloprid o tiametoxam", "Minador: abamectina con aceite o spinetoram", "Cobre en brote nuevo"]
      },
      {
        codigo: "T3", mes: 3, etapa: "Floración plena", etapaForm: "Floración",
        nutricion: ["Potasio", "Zinc", "Boro"],
        bio: ["Aminoácidos y algas para cuajado"],
        proteccion: ["Tizón floral y antracnosis: piraclostrobina o difenoconazol", "Trips: spinetoram"]
      },
      {
        codigo: "T4", mes: 4, etapa: "Cuajado", etapaForm: "Cuajado / fruto pequeño",
        nutricion: ["Calcio", "Boro", "Fósforo foliar o fosfitos"],
        bio: ["Aminoácidos", "Extracto de algas"],
        proteccion: ["Ácaros: acequinocyl o bifenazate", "Antracnosis: mancozeb o estrobilurina"]
      },
      {
        codigo: "T5", mes: 6, etapa: "Crecimiento del fruto", etapaForm: "Desarrollo de fruto",
        nutricion: ["Nitrógeno (urea de bajo biuret)", "Magnesio", "Microelementos"],
        bio: ["Extracto de algas", "Ácidos fúlvicos"],
        proteccion: ["Phytophthora: fosetil-Al o fosfitos", "Mancha grasienta: cobre (primera aplicación)", "Ácaros: spirodiclofen o abamectina"]
      },
      {
        codigo: "T6", mes: 8, etapa: "Calibre", etapaForm: "Calibre / calidad",
        nutricion: ["Potasio", "Calcio"],
        bio: ["Aminoácidos", "Extracto de algas"],
        proteccion: ["Mancha grasienta: cobre, mancozeb o estrobilurina con aceite mineral", "Psílido en brote de verano: spirotetramat o bifentrina", "Mosca de la fruta: instalar trampeo"]
      },
      {
        codigo: "T7", mes: 9, etapa: "Calidad y color", etapaForm: "Calibre / calidad",
        nutricion: ["Potasio (nitrato o sulfato)", "Calcio", "Fosfitos de potasio"],
        bio: ["Extracto de algas", "Potasio para color de fruto"],
        proteccion: ["Cobre preventivo de fin de lluvias", "Phytophthora: fosfitos, pincelado de troncos", "Mosca de la fruta: cebo con proteína hidrolizada y spinosad"]
      },
      {
        codigo: "T8", mes: 11, etapa: "Brote postcosecha", etapaForm: "Poscosecha",
        nutricion: ["Nitrógeno (urea de bajo biuret)", "Microelementos", "Magnesio"],
        bio: ["Extracto de algas", "Aminoácidos"],
        proteccion: ["Psílido en brote de otoño: tiametoxam o spirotetramat", "Minador: abamectina o spinetoram", "Mosca de la fruta: continuar cebos"]
      }
    ],
    plagas: [
      { id: "psilido", nombre: "Psílido / HLB", tramos: [vM(0, 2), vA(2, 4, "Brote de primavera"), vM(4, 7), vA(7, 9, "Brote de verano"), vM(9, 11), vA(11, 12, "Brote de otoño")] },
      { id: "minador", nombre: "Minador de la hoja", tramos: [vA(2, 4, "Brote de primavera"), vA(7, 9, "Brote de verano"), vA(11, 12, "Brote de otoño")] },
      { id: "trips", nombre: "Trips", tramos: [vM(1, 2), vA(2, 5, "Floración y cuajado")] },
      { id: "acaros", nombre: "Ácaros", tramos: [vM(3, 4), vA(4, 6), vM(6, 7)] },
      { id: "mosca", nombre: "Mosca de la fruta", tramos: [
        vM(0, 4, "Trampeo", "Trampeo activo durante la cosecha y al cierre."),
        vM(8, 10, "Trampeo y cebos", "Instalar trampeo (agosto) y cebo con proteína hidrolizada y spinosad (septiembre)."),
        vA(10, 12, "Color y cosecha", "Continuar cebos durante color y cosecha.")] }
    ],
    enfermedades: [
      { id: "tizon", nombre: "Tizón floral / antracnosis", tramos: [vM(1, 2, "Monitoreo", "Revisión de botón floral y humedad."), vA(2, 5, "Floración con humedad")] },
      { id: "phytophthora", nombre: "Phytophthora", tramos: [vM(5, 6, "Monitoreo", "Monitoreo preventivo antes de lluvias."), vA(6, 11, "Lluvias"), vM(11, 12, "Monitoreo", "Revisión de cuello y tronco.")] },
      { id: "mancha", nombre: "Mancha grasienta / roña", tramos: [vM(5, 6, "Monitoreo", "Monitoreo antes del inicio de lluvias."), vA(6, 11, "Lluvias")] }
    ]
  }
};

// Labores culturales (limón, naranja y toronja). `meses` = periodo propuesto de
// ejecución; las recurrentes se hacen según necesidad, no cada mes por obligación.
// `tarea` es la opción equivalente del formulario de "Labores de rancho".
const LABORES = [
  { id: "poda-formacion", seccion: "podas", nombre: "Poda de formación", meses: [0, 1, 10, 11], tarea: "Poda de formación", soloJovenes: true, detalle: "Principalmente en plantaciones jóvenes (Potingo y La Poza). Sin podas severas en floración, cuajado ni desarrollo activo de fruta." },
  { id: "poda-mantenimiento", seccion: "podas", nombre: "Poda de mantenimiento", meses: [0, 1, 10, 11], tarea: "Otra labor", detalle: "En plantaciones adultas, para conservar la estructura y permitir iluminación y aireación. Principal en dic–ene; oct–nov según necesidad." },
  { id: "poda-sanitaria", seccion: "podas", nombre: "Poda sanitaria", meses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], tarea: "Poda sanitaria", detalle: "Todo el año, cuando se detecten ramas secas, quebradas o enfermas." },
  { id: "deschuponado", seccion: "podas", nombre: "Deschuponado", meses: [1, 2, 3, 5, 6, 7, 8, 10], tarea: "Otra labor", detalle: "Retiro de chupones que compiten con la copa productiva, según necesidad." },
  { id: "chapeo", seccion: "huerto", nombre: "Chapeo de calles", meses: [0, 2, 3, 4, 5, 6, 7, 8, 9, 10], tarea: "Control de maleza", detalle: "Control de arvenses; más frecuente en lluvias (may–ago)." },
  { id: "cajetes", seccion: "huerto", nombre: "Limpieza de cajetes", meses: [0, 1, 2, 4, 5, 6, 7, 8, 9, 10], tarea: "Control de maleza", detalle: "Antes de las aplicaciones al suelo y durante lluvias." },
  { id: "limpieza-sanitaria", seccion: "huerto", nombre: "Limpieza sanitaria", meses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], tarea: "Otra labor", detalle: "Retiro de fruta caída y material enfermo; reforzar en ago–sep." },
  { id: "drenajes", seccion: "huerto", nombre: "Mantenimiento de drenajes", meses: [4, 5, 6, 7, 8, 9], tarea: "Mantenimiento de drenajes", detalle: "Preparar y mantener salidas de agua en zonas con encharcamiento." },
  { id: "acolchado", seccion: "huerto", nombre: "Acolchado / composta", meses: [1, 5, 6, 8, 9, 10], tarea: "Otra labor", detalle: "Composta en lotes de materia orgánica baja (0.3–2.3 % M.O.; tablas 1, 7 y 10)." },
  { id: "reposicion", seccion: "huerto", nombre: "Reposición de árboles", meses: [2, 3, 5, 6, 7], tarea: "Otra labor", detalle: "Replante de fallas; de preferencia al inicio de lluvias (jun)." },
  { id: "caminos", seccion: "huerto", nombre: "Mantenimiento de caminos", meses: [0, 1, 4, 5, 8, 9, 10], tarea: "Otra labor", detalle: "Antes y después de lluvias, y en cosecha para sacar la fruta." }
];

// Análisis de suelo de las 12 tablas.
const TABLAS_SUELO = [
  { tabla: 1, ph: 5.65, mo: 0.67, p: 16, k: 215, mn: "Bajo" },
  { tabla: 2, ph: 5.65, mo: 1.10, p: 16, k: 214, mn: "Ok" },
  { tabla: 3, ph: 5.32, mo: 1.08, p: 16, k: 221, mn: "Ok" },
  { tabla: 4, ph: 5.45, mo: 1.33, p: 16, k: 216, mn: "Ok" },
  { tabla: 5, ph: 5.98, mo: 1.64, p: 16, k: 218, mn: "Ok" },
  { tabla: 6, ph: 5.00, mo: 1.33, p: 16, k: 202, mn: "Ok" },
  { tabla: 7, ph: 5.89, mo: 0.33, p: 15, k: 205, mn: "Bajo" },
  { tabla: 8, ph: 6.00, mo: 2.34, p: 17, k: 222, mn: "Ok" },
  { tabla: 9, ph: 5.90, mo: 1.33, p: 15, k: 185, mn: "Ok" },
  { tabla: 10, ph: 6.54, mo: 0.33, p: 16, k: 214, mn: "Ok" },
  { tabla: 11, ph: 5.74, mo: 1.67, p: 17, k: 210, mn: "Ok" },
  { tabla: 12, ph: 5.00, mo: 1.68, p: 18, k: 195, mn: "Ok" }
];
// Iguales en las 12 tablas.
const SUELO_COMUN = { n: "Muy bajo", ca: "Alto", mg: "Suficiente", zn: "Medio", b: "Límite" };

const PROGRAMA_ATIENDE = [
  ["Nitrógeno", "Limitante principal", "Fraccionado en 2 aplicaciones al suelo y reforzado con N foliar en brotación, floración y cuajado."],
  ["Materia orgánica", "Baja (tablas 1, 7 y 10 < 0.7 %)", "Programa radicular con bioestimulantes y ácidos húmicos y fúlvicos; composta donde sea posible."],
  ["Fósforo y potasio", "Nivel medio", "P cubierto con fosfitos y fósforo foliar en etapas clave; K reducido en suelo y reforzado con K foliar en cuajado y calibre."],
  ["Magnesio", "Suficiente en suelo", "Aporte foliar en brotes de verano y otoño como respaldo para clorofila y llenado del fruto."],
  ["Mn, Zn, B", "Mn bajo, Zn medio; B en el límite", "Microelementos quelatados en prefloración, floración y cuajado."],
  ["pH", "Ácido", "Seguimiento de pH; evitar fuentes acidificantes en estas tablas."]
];

const REGLAS = [
  { tema: "Mezclas", texto: "Se mezclan productos solo cuando hay compatibilidad física y de pH." },
  { tema: "Mezclas", texto: "El nitrato de calcio no se mezcla con fosfatos ni con sulfatos concentrados." },
  { tema: "Mezclas", texto: "No mezclar aceites con cobre ni con azufre." },
  { tema: "Aplicación", texto: "Evitar urea foliar con calor extremo y sol fuerte; aplicar temprano o al final de la tarde." },
  { tema: "Aplicación", texto: "Sin cobre en plena flor abierta." },
  { tema: "Resistencia", texto: "Rotar modos de acción para evitar resistencia." },
  { tema: "Cosecha", texto: "Respetar los intervalos de seguridad antes de cosecha." },
  { tema: "Muestreo", texto: "Muestreo foliar en hojas de brote de primavera de 4–6 meses, en ramas sin fruto." },
  { tema: "Podas", texto: "No hacer podas severas generalizadas durante floración, cuajado o desarrollo activo de fruta." },
  { tema: "Suelo", texto: "Composta en lotes de materia orgánica baja, control de arvenses en lluvias, drenaje en zonas con encharcamiento y evitar compactación." },
  { tema: "Épocas", texto: "Las épocas son las aproximadas de la región y se afinan con el monitoreo de cada lote." }
];

if (typeof module !== "undefined") {
  module.exports = { CICLO, CLIMA, APLICACIONES_SUELO, GRANULAR, GRANULAR_TOTAL, RAIZ, INGREDIENTES, GRUPOS, LABORES, TABLAS_SUELO, SUELO_COMUN, PROGRAMA_ATIENDE, REGLAS };
}
