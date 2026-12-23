
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;

if (!url || !secret) {
  throw new Error("Faltan las variables de entorno.");
}

if (!url.includes("clvftmundxmfzlrdrqmx")) {
  throw new Error("Cancelado: el proyecto no es que_comemos_hoy_dev.");
}

const supabase = createClient(url, secret, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const { data, error } = await supabase.auth.admin.listUsers({
  page: 1,
  perPage: 100,
});

if (error) throw error;

const adminUser = data.users.find(
  (user) => user.email?.toLowerCase() === "qa.admin@gmail.com"
);

if (!adminUser) {
  throw new Error("No se encontró la cuenta qa.admin@gmail.com.");
}

const { error: rpcError } = await supabase.rpc("assign_admin", {
  target_user_id: adminUser.id,
  actor_user_id: null,
});

if (rpcError) {
  throw new Error(`Bootstrap rechazado: ${rpcError.message}`);
}

console.log("Bootstrap administrativo completado.");
console.log("Cuenta:", adminUser.email);
console.log("ID:", adminUser.id);
