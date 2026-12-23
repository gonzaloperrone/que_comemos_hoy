
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

const restaurantId = "87ca49f7-f9b9-482e-b55a-418c9d9bb790";

const { data: login, error: loginError } =
  await supabase.auth.signInWithPassword({
    email: process.env.QA_USER_A_EMAIL,
    password: process.env.QA_USER_A_PASSWORD,
  });

if (loginError || !login.user) {
  throw new Error("No se pudo iniciar sesión como Usuario A.");
}

const { data, error } = await supabase
  .from("favorites")
  .insert({
    user_id: login.user.id,
    restaurant_id: restaurantId,
  })
  .select("id, user_id, restaurant_id");

if (error) throw new Error(`No se pudo crear el favorito: ${error.message}`);

if (data?.length !== 1 || data[0].user_id !== login.user.id) {
  throw new Error("No se confirmó la creación del favorito.");
}

console.log("PASS - Usuario A creó su propio favorito.");

await supabase.auth.signOut();
