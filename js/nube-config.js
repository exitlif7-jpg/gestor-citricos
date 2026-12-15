"use strict";
// Conexión con Supabase. Los dos valores están en Supabase → Project Settings → API Keys.
//
// `clave` es la clave PÚBLICA (publishable / anon): está hecha para ir en el código de la app.
// Los datos los protegen las reglas de supabase/esquema.sql.
// NUNCA pongas aquí la "secret" o "service_role" key.
//
// Si se dejan vacíos, la app funciona como antes: solo en este teléfono, sin cuentas.
const NUBE = {
  url: "",
  clave: ""
};
