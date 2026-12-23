import { createClient } from "@supabase/supabase-js";

const PROJECT_REF = "clvftmundxmfzlrdrqmx";
const ACTOR_ADMIN_ID = "33afd33c-5944-46ba-8504-ec122d80e2a4";
const ACTOR_ADMIN_EMAIL = "qa.admin@gmail.com";
const TARGET_USER_ID = process.env.TARGET_USER_ID;
const TARGET_EMAIL = process.env.TARGET_EMAIL?.trim().toLowerCase();
const APPLY = process.argv.includes("--apply");

function stop(message) {
  throw new Error(message);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;

if (!url || !secret) {
  stop("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY en .env.local.");
}
if (!TARGET_USER_ID || !/^[0-9a-f-]{36}$/i.test(TARGET_USER_ID)) {
  stop("Definí TARGET_USER_ID con el UUID exacto de la cuenta destino.");
}
if (!TARGET_EMAIL || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(TARGET_EMAIL)) {
  stop("Definí TARGET_EMAIL con el correo exacto de la cuenta destino.");
}

const projectRef = new URL(url).hostname.split(".")[0];
if (projectRef !== PROJECT_REF) {
  stop(`Operación cancelada: el proyecto detectado (${projectRef}) no es que_comemos_hoy_dev.`);
}
if (TARGET_USER_ID === ACTOR_ADMIN_ID) {
  stop("No se permite promover al propio actor.");
}

const supabase = createClient(url, secret, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
});

// Comprobar las identidades mediante Auth Admin. No consultar tablas privadas
// directamente con service_role: el RPC SECURITY DEFINER valida los permisos
// del actor y la existencia del perfil dentro de PostgreSQL.
const { data: actorData, error: actorError } =
  await supabase.auth.admin.getUserById(ACTOR_ADMIN_ID);
if (actorError) throw actorError;
if (actorData.user?.email?.toLowerCase() !== ACTOR_ADMIN_EMAIL) {
  stop("La cuenta autorizante no coincide con el administrador QA esperado.");
}

const { data: targetData, error: targetError } =
  await supabase.auth.admin.getUserById(TARGET_USER_ID);
if (targetError) throw targetError;
if (targetData.user?.email?.toLowerCase() !== TARGET_EMAIL) {
  stop("El UUID y el correo destino no coinciden. No se modificó ningún rol.");
}
if (!targetData.user.email_confirmed_at) {
  stop("La cuenta destino todavía no confirmó su correo. No se modificó ningún rol.");
}

console.log(`Proyecto: que_comemos_hoy_dev (${PROJECT_REF})`);
console.log(`Destino: ${TARGET_EMAIL} (${TARGET_USER_ID})`);
console.log(`Actor autorizante: ${ACTOR_ADMIN_EMAIL} (${ACTOR_ADMIN_ID})`);
console.log("Validación de identidad: correcta.");

if (!APPLY) {
  console.log("Modo de simulación: no se modificó ningún rol.");
  console.log("El RPC verificará dentro de PostgreSQL que el actor siga siendo admin y que exista el perfil destino.");
  console.log("Para aplicar, repetí el comando agregando --apply.");
  process.exit(0);
}

const { error: grantError } = await supabase.rpc("assign_admin", {
  target_user_id: TARGET_USER_ID,
  actor_user_id: ACTOR_ADMIN_ID,
});
if (grantError) {
  throw new Error(`No se pudo asignar el rol. PostgreSQL rechazó assign_admin: ${grantError.message}`);
}

console.log("La función protegida assign_admin terminó correctamente.");
console.log("No se hicieron lecturas directas de public.user_roles con service_role.");
console.log("Verificá el resultado con la consulta de solo lectura indicada en las instrucciones.");
