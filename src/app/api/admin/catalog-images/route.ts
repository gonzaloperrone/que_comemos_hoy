import { createClient } from "@/lib/supabase/server";
import { createAdminServerClient } from "@/lib/supabase/admin.server";

export const runtime = "nodejs";
const imageTables = { restaurant: "restaurant_images", recipe: "recipe_images", market: "market_images" } as const;
const parentTables = { restaurant: "restaurants", recipe: "recipes", market: "markets" } as const;
type ImageKind = keyof typeof imageTables;

function dimensions(bytes: Buffer, mime: string): { width: number; height: number } | null {
  if (mime === "image/png") {
    if (bytes.length < 24 || bytes.toString("hex", 0, 8) !== "89504e470d0a1a0a") return null;
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (mime === "image/jpeg") {
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
    let offset = 2;
    while (offset + 9 < bytes.length) {
      if (bytes[offset] !== 0xff) { offset += 1; continue; }
      const marker = bytes[offset + 1];
      const length = bytes.readUInt16BE(offset + 2);
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
        return { height: bytes.readUInt16BE(offset + 5), width: bytes.readUInt16BE(offset + 7) };
      }
      if (length < 2) return null;
      offset += 2 + length;
    }
    return null;
  }
  if (mime === "image/webp") {
    if (bytes.toString("ascii", 0, 4) !== "RIFF" || bytes.toString("ascii", 8, 12) !== "WEBP") return null;
    const chunk = bytes.toString("ascii", 12, 16);
    if (chunk === "VP8X" && bytes.length >= 30) {
      const width = 1 + bytes[24] + (bytes[25] << 8) + (bytes[26] << 16);
      const height = 1 + bytes[27] + (bytes[28] << 8) + (bytes[29] << 16);
      return { width, height };
    }
    if (chunk === "VP8L" && bytes.length >= 25 && bytes[20] === 0x2f) {
      const b1 = bytes[21], b2 = bytes[22], b3 = bytes[23], b4 = bytes[24];
      return { width: 1 + b1 + ((b2 & 0x3f) << 8), height: 1 + (b2 >> 6) + (b3 << 2) + ((b4 & 0x0f) << 10) };
    }
    if (chunk === "VP8 " && bytes.length >= 30 && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
      return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
    }
  }
  return null;
}


function hasTrustedSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try { return new URL(origin).origin === new URL(request.url).origin; } catch { return false; }
  }
  return request.headers.get("sec-fetch-site") === "same-origin";
}

export async function POST(request: Request) {
  if (!hasTrustedSameOrigin(request)) return Response.json({ error: "Origen de petición no permitido." }, { status: 403 });
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return Response.json({ error: "Iniciá sesión para subir fotografías." }, { status: 401 });
  const { data: role, error: roleError } = await supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle();
  if (roleError || role?.role !== "admin") return Response.json({ error: "No tenés permisos para cargar fotografías." }, { status: 403 });

  const admin = createAdminServerClient();
  const { data: limitsRows, error: limitsError } = await admin.rpc("get_catalog_upload_limits");
  const limits = Array.isArray(limitsRows) ? limitsRows[0] : limitsRows;
  if (limitsError || !limits || !limits.max_upload_bytes || !limits.max_image_width_px || !limits.max_image_height_px || !limits.max_photos_per_entity || !limits.max_photo_uploads_per_window || !limits.rate_window_seconds) {
    return Response.json({ error: "La carga multimedia está deshabilitada hasta aplicar y configurar la migración de límites de Storage en Supabase Dev." }, { status: 503 });
  }
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > Number(limits.max_upload_bytes) + 64 * 1024) return Response.json({ error: "La solicitud supera el límite de carga permitido." }, { status: 413 });

  const form = await request.formData();
  const file = form.get("file");
  const kind = String(form.get("kind") ?? "") as ImageKind;
  const contentId = String(form.get("contentId") ?? "");
  const altText = String(form.get("altText") ?? "").trim();
  const originType = String(form.get("originType") ?? "own");
  const sourceUrl = String(form.get("sourceUrl") ?? "").trim();
  const credit = String(form.get("credit") ?? "").trim();
  const rightsReference = String(form.get("rightsReference") ?? "").trim();
  if (!(file instanceof File) || !Object.hasOwn(imageTables, kind) || !/^[0-9a-f-]{36}$/i.test(contentId)) return Response.json({ error: "Datos de fotografía incompletos." }, { status: 400 });
  if (!altText || altText.length > 250) return Response.json({ error: "El texto alternativo es obligatorio y debe tener hasta 250 caracteres." }, { status: 400 });
  if (!["own", "licensed", "other"].includes(originType) || (originType !== "own" && !rightsReference)) return Response.json({ error: "Indicá la procedencia y referencia de derechos de la fotografía." }, { status: 400 });
  if (sourceUrl && !isHttps(sourceUrl)) return Response.json({ error: "La URL de origen debe usar HTTPS." }, { status: 400 });

  if (file.size <= 0 || file.size > Number(limits.max_upload_bytes)) return Response.json({ error: `La fotografía supera el límite permitido de ${Math.round(Number(limits.max_upload_bytes) / 1024 / 1024)} MB.` }, { status: 413 });
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = detectMime(bytes);
  if (!mime || mime !== file.type) return Response.json({ error: "El contenido del archivo no coincide con un JPEG, PNG o WebP válido." }, { status: 415 });
  const size = dimensions(bytes, mime);
  if (!size || size.width < 1 || size.height < 1) return Response.json({ error: "No se pudieron verificar las dimensiones de la imagen." }, { status: 415 });
  if (size.width > limits.max_image_width_px || size.height > limits.max_image_height_px) return Response.json({ error: `La imagen supera las dimensiones máximas de ${limits.max_image_width_px} × ${limits.max_image_height_px} px.` }, { status: 413 });

  const parent = await supabase.from(parentTables[kind]).select("id").eq("id", contentId).maybeSingle();
  if (parent.error || !parent.data) return Response.json({ error: "No se encontró el contenido al que pertenece la fotografía." }, { status: 404 });
  const table = imageTables[kind];
  const count = await supabase.from(table).select("id", { count: "exact", head: true }).eq(`${kind}_id`, contentId);
  if (count.error) return Response.json({ error: "No se pudo comprobar el límite de fotografías." }, { status: 500 });
  if ((count.count ?? 0) >= limits.max_photos_per_entity) return Response.json({ error: `Este contenido alcanzó el máximo de ${limits.max_photos_per_entity} fotografías.` }, { status: 409 });

  const reservation = await admin.rpc("reserve_catalog_photo_upload", { target_actor_id: user.id });
  if (reservation.error) return Response.json({ error: reservation.error.message.includes("límite") ? reservation.error.message : "No se pudo reservar la carga. Revisá los límites y permisos de Storage." }, { status: 429 });

  const extension = mime === "image/jpeg" ? "jpg" : mime === "image/png" ? "png" : "webp";
  const path = `${user.id}/${kind}/${contentId}/${crypto.randomUUID()}.${extension}`;
  const upload = await admin.storage.from("catalog-staging").upload(path, bytes, { contentType: mime, upsert: false, cacheControl: "3600" });
  if (upload.error) return Response.json({ error: "No se pudo cargar la fotografía en el almacenamiento temporal." }, { status: 500 });

  const inserted = await supabase.from(table).insert({
    [`${kind}_id`]: contentId, storage_path: path, alt_text: altText, origin_type: originType,
    source_url: sourceUrl || null, credit: credit || null, rights_reference: rightsReference || null,
    moderation_status: "pending", is_cover: false, sort_order: count.count ?? 0,
  }).select("id,storage_path,alt_text,origin_type,source_url,credit,rights_reference,moderation_status,is_cover,sort_order").single();
  if (inserted.error || !inserted.data) {
    await admin.storage.from("catalog-staging").remove([path]);
    return Response.json({ error: inserted.error?.message ?? "No se pudo registrar la fotografía." }, { status: 500 });
  }
  const signed = await admin.storage.from("catalog-staging").createSignedUrl(path, 900);
  return Response.json({ image: { ...inserted.data, url: signed.data?.signedUrl ?? null } }, { status: 201 });
}

function detectMime(bytes: Buffer): string | null {
  if (bytes.length >= 8 && bytes.toString("hex", 0, 8) === "89504e470d0a1a0a") return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}
function isHttps(value: string) { try { return new URL(value).protocol === "https:"; } catch { return false; } }
