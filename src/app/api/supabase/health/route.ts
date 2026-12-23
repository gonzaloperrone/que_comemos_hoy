import { getSupabasePublicConfig } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export async function GET() {
  let config: ReturnType<typeof getSupabasePublicConfig>;

  try {
    config = getSupabasePublicConfig();
  } catch (error) {
    const issue = error instanceof Error && error.message.startsWith("Falta configurar")
      ? "faltan variables de entorno requeridas"
      : "la dirección configurada no es válida";
    console.error(`[supabase-health] Error de configuración: ${issue}.`);
    return Response.json({ connected: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  let response: Response;
  try {
    response = await fetch(`${config.url}/auth/v1/health`, {
      headers: { apikey: config.publishableKey },
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "Error desconocido";
    console.error(`[supabase-health] Error de red al consultar la API REST (${errorType}).`);
    return Response.json({ connected: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  if (!response.ok) {
    console.error(`[supabase-health] La API REST respondió con HTTP ${response.status}.`);
    return Response.json({ connected: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  return Response.json({ connected: true }, { headers: { "Cache-Control": "no-store" } });
}
