import { createClient } from "@/lib/supabase/server";
import { createAdminServerClient } from "@/lib/supabase/admin.server";

export const runtime = "nodejs";

function hasTrustedSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try { return new URL(origin).origin === new URL(request.url).origin; } catch { return false; }
  }
  return request.headers.get("sec-fetch-site") === "same-origin";
}

export async function POST(request: Request) {
  if (!hasTrustedSameOrigin(request)) return Response.json({ error: "Origen de petición no permitido." }, { status: 403 });

  const session = await createClient();
  const { data: { user }, error: authError } = await session.auth.getUser();
  if (authError || !user) return Response.json({ error: "Iniciá sesión." }, { status: 401 });
  const { data: role, error: roleError } = await session.from("user_roles").select("role").eq("user_id", user.id).maybeSingle();
  if (roleError || role?.role !== "admin") return Response.json({ error: "No tenés permisos." }, { status: 403 });

  const admin = createAdminServerClient();
  const { data: jobs, error } = await admin.from("storage_cleanup_jobs").select("id,bucket,storage_path,attempts").is("completed_at", null).order("queued_at", { ascending: true }).limit(50);
  if (error) return Response.json({ error: "No se pudo consultar la cola de limpieza." }, { status: 500 });

  let completed = 0;
  let failed = 0;
  for (const job of jobs ?? []) {
    if (!job.storage_path || !["catalog-staging", "catalog-public", "review-media"].includes(job.bucket)) {
      failed += 1;
      await admin.from("storage_cleanup_jobs").update({ attempts: job.attempts + 1, last_error: "Trabajo sin ruta o bucket permitido." }).eq("id", job.id);
      continue;
    }
    const removed = await admin.storage.from(job.bucket).remove([job.storage_path]);
    if (removed.error) {
      failed += 1;
      await admin.from("storage_cleanup_jobs").update({ attempts: job.attempts + 1, last_error: removed.error.message.slice(0, 500) }).eq("id", job.id);
      continue;
    }
    const marked = await admin.from("storage_cleanup_jobs").update({ completed_at: new Date().toISOString(), storage_path: null, last_error: null }).eq("id", job.id);
    if (marked.error) failed += 1;
    else completed += 1;
  }

  return Response.json({ ok: true, processed: jobs?.length ?? 0, completed, failed, remaining: Math.max(0, (jobs?.length ?? 0) - completed) });
}
