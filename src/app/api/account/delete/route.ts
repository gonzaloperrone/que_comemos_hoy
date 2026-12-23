import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminServerClient } from "@/lib/supabase/admin.server";

export const runtime = "nodejs";

const requiredConfirmation = "ELIMINAR MI CUENTA";
const maxRecentAuthAgeSeconds = 5 * 60;

type RequestBody = { confirmation?: unknown };
type TokenClaims = { sub?: unknown; auth_time?: unknown };

function failure(status: number, code: string) {
  return NextResponse.json({ ok: false, code }, { status, headers: { "Cache-Control": "no-store" } });
}

function decodeClaims(token: string): TokenClaims | null {
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const decoded: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!decoded || typeof decoded !== "object") return null;
    return decoded as TokenClaims;
  } catch {
    return null;
  }
}

function hasRecentAuthentication(token: string, userId: string) {
  const claims = decodeClaims(token);
  if (!claims || claims.sub !== userId || typeof claims.auth_time !== "number") return false;
  const age = Math.floor(Date.now() / 1000) - claims.auth_time;
  return age >= 0 && age <= maxRecentAuthAgeSeconds;
}

async function listOwnedReviewMedia(adminClient: ReturnType<typeof createAdminServerClient>, userId: string): Promise<string[] | null> {
  const pendingFolders = [userId];
  const paths: string[] = [];
  const expectedPath = new RegExp(`^${userId}/[0-9a-f-]{36}/[0-9a-f-]{36}\\.(?:jpg|jpeg|png|webp)$`, "i");

  while (pendingFolders.length > 0) {
    const folder = pendingFolders.pop();
    if (!folder) continue;
    let offset = 0;
    while (true) {
      const { data, error } = await adminClient.storage.from("review-media").list(folder, { limit: 100, offset, sortBy: { column: "name", order: "asc" } });
      if (error || !data) return null;
      for (const entry of data) {
        if (!entry.name || entry.name.includes("/") || entry.name === "." || entry.name === "..") return null;
        const path = `${folder}/${entry.name}`;
        if (entry.id === null) {
          if (path.split("/").length > 2) return null;
          pendingFolders.push(path);
        } else {
          if (!expectedPath.test(path)) return null;
          paths.push(path);
        }
      }
      if (data.length < 100) break;
      offset += data.length;
    }
  }
  return paths;
}

async function removeOwnedReviewMedia(adminClient: ReturnType<typeof createAdminServerClient>, userId: string) {
  const paths = await listOwnedReviewMedia(adminClient, userId);
  if (!paths) return false;
  for (let index = 0; index < paths.length; index += 100) {
    const { error } = await adminClient.storage.from("review-media").remove(paths.slice(index, index + 100));
    if (error) return false;
  }
  return true;
}

export async function POST(request: NextRequest) {
  if (process.env.ACCOUNT_DELETION_ENABLED !== "true") return failure(503, "not_ready");

  const origin = request.headers.get("origin");
  if (!origin || origin !== request.nextUrl.origin || (request.headers.get("sec-fetch-site") && request.headers.get("sec-fetch-site") !== "same-origin")) {
    return failure(403, "invalid_origin");
  }
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 2048) return failure(413, "invalid_request");

  let body: RequestBody;
  try {
    const raw = await request.text();
    if (raw.length > 2048) return failure(413, "invalid_request");
    body = JSON.parse(raw) as RequestBody;
  } catch {
    return failure(400, "invalid_request");
  }
  if (body.confirmation !== requiredConfirmation) return failure(400, "invalid_confirmation");

  const sessionClient = await createClient();
  const { data: { user }, error: userError } = await sessionClient.auth.getUser();
  if (userError || !user) return failure(401, "not_authenticated");
  if (user.app_metadata.provider !== "email") return failure(400, "unsupported_provider");

  const { data: { session }, error: sessionError } = await sessionClient.auth.getSession();
  if (sessionError || !session || session.user.id !== user.id || !hasRecentAuthentication(session.access_token, user.id)) {
    return failure(401, "reauth_required");
  }

  let adminClient;
  try {
    adminClient = createAdminServerClient();
  } catch {
    return failure(503, "not_ready");
  }

  // Roles are read from Supabase, never from the request or local profile data.
  const { data: ownRole, error: ownRoleError } = await sessionClient.from("user_roles").select("role").eq("user_id", user.id).maybeSingle();
  if (ownRoleError) return failure(503, "role_check_failed");
  if (ownRole?.role === "admin") {
    const { data: otherAdmins, error: adminsError } = await adminClient.from("user_roles").select("user_id").eq("role", "admin").neq("user_id", user.id);
    if (adminsError || !otherAdmins) return failure(503, "admin_check_failed");

    let anotherActiveAdmin = false;
    for (const candidate of otherAdmins) {
      const { data, error } = await adminClient.auth.admin.getUserById(candidate.user_id);
      if (error) {
        if (error.status === 404) continue;
        return failure(503, "admin_check_failed");
      }
      const otherUser = data.user;
      const isBanned = Boolean(otherUser.banned_until && new Date(otherUser.banned_until).getTime() > Date.now());
      if (otherUser.confirmed_at && !isBanned && !otherUser.deleted_at) {
        anotherActiveAdmin = true;
        break;
      }
    }
    if (!anotherActiveAdmin) return failure(409, "last_admin");
  }

  // Supabase Auth rejects deletion while auth.users still owns Storage objects.
  // Only review-media paths under this verified user's reserved UUID prefix are removed;
  // catalog buckets are intentionally untouched so published content survives.
  if (!await removeOwnedReviewMedia(adminClient, user.id)) return failure(503, "storage_cleanup_failed");

  const { error: deleteError } = await adminClient.auth.admin.deleteUser(user.id, false);
  if (deleteError) {
    // A database trigger in the approved migration performs transactional privacy cleanup
    // and enforces the last-administrator invariant as part of the Auth deletion.
    if (deleteError.message.includes("account_deletion_last_admin")) return failure(409, "last_admin");
    return failure(503, "delete_failed");
  }

  try {
    await sessionClient.auth.signOut({ scope: "local" });
  } catch {
    // The client clears the local session after this successful response as well.
  }
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
