
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

const restaurantId = "87ca49f7-f9b9-482e-b55a-418c9d9bb790";

const { error: loginError } = await supabase.auth.signInWithPassword({
  email: process.env.QA_USER_B_EMAIL,
  password: process.env.QA_USER_B_PASSWORD,
});

if (loginError) throw new Error("No se pudo iniciar sesión como Usuario B.");

const { data, error } = await supabase
  .from("favorites")
  .select("id, user_id, restaurant_id")
  .eq("restaurant_id", restaurantId);

if (error) throw new Error(`Error consultando favoritos: ${error.message}`);

if (data?.length !== 0) {
  console.log("FAIL - Usuario B pudo ver favoritos ajenos.");
  process.exitCode = 1;
} else {
  console.log("PASS - Usuario B no puede ver el favorito de Usuario A.");
}

await supabase.auth.signOut();
