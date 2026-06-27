import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function normalizeName(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase("tr-TR")
    .replace(/\s+/g, " ");
}

function pathFromPublicUrl(url: string, bucket: string): string | null {
  try {
    const marker = `/storage/v1/object/public/${bucket}/`;
    const idx = url.indexOf(marker);
    if (idx === -1) return null;
    return decodeURIComponent(url.slice(idx + marker.length));
  } catch {
    return null;
  }
}

async function verifyAdmin(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return { ok: false as const, error: "Unauthorized" };

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return { ok: false as const, error: "Unauthorized" };

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const { data: publicUser, error: userError } = await adminClient
    .from("users")
    .select("id, role, email")
    .eq("id", user.id)
    .maybeSingle();

  if (userError || !publicUser || publicUser.role !== "admin") {
    return { ok: false as const, error: "Bu işlem için admin yetkisi gerekli" };
  }

  return { ok: true as const, adminClient, adminId: user.id, adminEmail: publicUser.email };
}

async function getAdminFullName(adminClient: ReturnType<typeof createClient>, adminId: string): Promise<string | null> {
  const { data: alumni } = await adminClient
    .from("alumni")
    .select("first_name, last_name")
    .eq("user_id", adminId)
    .maybeSingle();

  if (alumni?.first_name && alumni?.last_name) {
    return `${alumni.first_name} ${alumni.last_name}`;
  }

  const { data: userRow } = await adminClient
    .from("users")
    .select("email")
    .eq("id", adminId)
    .maybeSingle();

  return userRow?.email ?? null;
}

async function assertDeletableTarget(
  adminClient: ReturnType<typeof createClient>,
  targetUserId: string,
  adminId: string,
) {
  if (targetUserId === adminId) {
    throw new Error("Kendi hesabınızı silemezsiniz");
  }

  const { data: targetUser, error } = await adminClient
    .from("users")
    .select("id, role, email")
    .eq("id", targetUserId)
    .maybeSingle();

  if (error || !targetUser) {
    throw new Error("Silinecek kullanıcı bulunamadı");
  }

  if (targetUser.role === "admin") {
    throw new Error("Admin hesapları silinemez");
  }

  return targetUser;
}

async function collectStoragePaths(adminClient: ReturnType<typeof createClient>, targetUserId: string) {
  const imagesPaths: string[] = [];
  const graduationPaths: string[] = [];

  const addPath = (bucket: "images" | "graduation-documents", path: string | null | undefined) => {
    if (!path?.trim()) return;
    if (bucket === "images") imagesPaths.push(path);
    else graduationPaths.push(path);
  };

  const addUrl = (bucket: "images" | "graduation-documents", url: string | null | undefined) => {
    if (!url?.trim()) return;
    const fromUrl = pathFromPublicUrl(url, bucket);
    if (fromUrl) {
      addPath(bucket, fromUrl);
      return;
    }
    if (!url.startsWith("http")) addPath(bucket, url);
  };

  const { data: alumni } = await adminClient
    .from("alumni")
    .select("id, profile_photo")
    .eq("user_id", targetUserId)
    .maybeSingle();

  if (alumni) {
    addUrl("images", alumni.profile_photo);

    const { data: docs } = await adminClient
      .from("application_documents")
      .select("file_path")
      .eq("alumni_id", alumni.id);

    for (const doc of docs || []) addPath("graduation-documents", doc.file_path);
  }

  const { data: payments } = await adminClient
    .from("dues_payments")
    .select("receipt_file_path")
    .eq("user_id", targetUserId);

  for (const pay of payments || []) addPath("graduation-documents", pay.receipt_file_path);

  const { data: brands } = await adminClient
    .from("bilgili_brands")
    .select("logo_url, cover_image_url, receipt_file_path")
    .eq("user_id", targetUserId);

  for (const brand of brands || []) {
    addUrl("images", brand.logo_url);
    addUrl("images", brand.cover_image_url);
    addPath("graduation-documents", brand.receipt_file_path);
  }

  const { data: eventRegs } = await adminClient
    .from("event_registrations")
    .select("receipt_file_path")
    .eq("user_id", targetUserId);

  for (const reg of eventRegs || []) addPath("graduation-documents", reg.receipt_file_path);

  return {
    images: [...new Set(imagesPaths)],
    graduation: [...new Set(graduationPaths)],
  };
}

async function removeStorageFiles(
  adminClient: ReturnType<typeof createClient>,
  paths: { images: string[]; graduation: string[] },
) {
  const errors: string[] = [];

  if (paths.images.length) {
    const { error } = await adminClient.storage.from("images").remove(paths.images);
    if (error) errors.push(`images: ${error.message}`);
  }

  if (paths.graduation.length) {
    const { error } = await adminClient.storage.from("graduation-documents").remove(paths.graduation);
    if (error) errors.push(`graduation-documents: ${error.message}`);
  }

  return errors;
}

async function nullApproverReferences(adminClient: ReturnType<typeof createClient>, targetUserId: string) {
  await adminClient.from("alumni").update({ approved_by: null }).eq("approved_by", targetUserId);
  await adminClient.from("application_documents").update({ verified_by: null }).eq("verified_by", targetUserId);
  await adminClient.from("bilgili_brands").update({ approved_by: null }).eq("approved_by", targetUserId);
  await adminClient.from("bilgili_brand_settings").update({ updated_by: null }).eq("updated_by", targetUserId);
}

async function deleteRelatedUserData(
  adminClient: ReturnType<typeof createClient>,
  targetUserId: string,
) {
  const { data: alumniRows, error: alumniFetchError } = await adminClient
    .from("alumni")
    .select("id")
    .eq("user_id", targetUserId);

  if (alumniFetchError) {
    throw new Error(`Alumni kayıtları okunamadı: ${alumniFetchError.message}`);
  }

  const alumniIds = (alumniRows || []).map((row) => row.id);

  if (alumniIds.length) {
    const alumniChildTables = [
      "application_timeline",
      "admin_notes",
      "onboarding_steps",
      "application_documents",
      "alumni_education",
      "alumni_jobs",
    ] as const;

    for (const table of alumniChildTables) {
      const { error } = await adminClient.from(table).delete().in("alumni_id", alumniIds);
      if (error && !error.message.includes("Could not find the table")) {
        throw new Error(`${table} silme hatası: ${error.message}`);
      }
    }

    const { error: commPrefsError } = await adminClient
      .from("communication_preferences")
      .delete()
      .in("alumni_id", alumniIds);
    if (commPrefsError) {
      throw new Error(`communication_preferences silme hatası: ${commPrefsError.message}`);
    }

    const { error: alumniDeleteError } = await adminClient
      .from("alumni")
      .delete()
      .eq("user_id", targetUserId);

    if (alumniDeleteError) {
      throw new Error(`Alumni silme hatası: ${alumniDeleteError.message}`);
    }
  }

  const userLinkedTables = [
    "bilgili_brands",
    "dues_payments",
    "notifications",
    "event_registrations",
    "job_applications",
    "communication_preferences",
    "user_deletion_requests",
  ] as const;

  for (const table of userLinkedTables) {
    const { error } = await adminClient.from(table).delete().eq("user_id", targetUserId);
    if (error) {
      throw new Error(`${table} silme hatası: ${error.message}`);
    }
  }
}

async function deleteUserCompletely(
  adminClient: ReturnType<typeof createClient>,
  targetUserId: string,
) {
  const storagePaths = await collectStoragePaths(adminClient, targetUserId);
  const storageErrors = await removeStorageFiles(adminClient, storagePaths);
  await nullApproverReferences(adminClient, targetUserId);
  await deleteRelatedUserData(adminClient, targetUserId);

  const { error: deletePublicError } = await adminClient
    .from("users")
    .delete()
    .eq("id", targetUserId);

  if (deletePublicError) {
    throw new Error(`Veritabanı silme hatası: ${deletePublicError.message}`);
  }

  const { error: deleteAuthError } = await adminClient.auth.admin.deleteUser(targetUserId);
  if (deleteAuthError) {
    throw new Error(`Auth silme hatası: ${deleteAuthError.message}`);
  }

  return storageErrors;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ success: false, error: "Method not allowed" }, 405);
  }

  const auth = await verifyAdmin(req);
  if (!auth.ok) {
    return jsonResponse({ success: false, error: auth.error }, 401);
  }

  const { adminClient, adminId } = auth;

  try {
    const body = await req.json();
    const mode = body?.mode as string;

    if (mode === "approve_request") {
      const requestId = body?.requestId as string;
      if (!requestId) {
        return jsonResponse({ success: false, error: "requestId gerekli" }, 400);
      }

      const { data: request, error: requestError } = await adminClient
        .from("user_deletion_requests")
        .select("*")
        .eq("id", requestId)
        .eq("status", "pending")
        .maybeSingle();

      if (requestError || !request) {
        return jsonResponse({ success: false, error: "Bekleyen silme talebi bulunamadı" }, 404);
      }

      await assertDeletableTarget(adminClient, request.user_id, adminId);

      await adminClient
        .from("user_deletion_requests")
        .update({
          status: "completed",
          processed_at: new Date().toISOString(),
          processed_by: adminId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", requestId);

      const storageErrors = await deleteUserCompletely(adminClient, request.user_id);

      return jsonResponse({
        success: true,
        message: "Kullanıcı hesabı ve tüm kayıtları silindi",
        storageWarnings: storageErrors.length ? storageErrors : undefined,
      });
    }

    if (mode === "manual") {
      const userId = body?.userId as string;
      const adminConfirmedName = (body?.adminConfirmedName as string)?.trim();

      if (!userId) {
        return jsonResponse({ success: false, error: "userId gerekli" }, 400);
      }
      if (!adminConfirmedName) {
        return jsonResponse({ success: false, error: "Admin ad soyad onayı gerekli" }, 400);
      }

      const expectedName = await getAdminFullName(adminClient, adminId);
      if (!expectedName || normalizeName(adminConfirmedName) !== normalizeName(expectedName)) {
        return jsonResponse({
          success: false,
          error: "Girilen ad soyad admin profili ile eşleşmiyor",
        }, 400);
      }

      await assertDeletableTarget(adminClient, userId, adminId);

      const storageErrors = await deleteUserCompletely(adminClient, userId);

      return jsonResponse({
        success: true,
        message: "Kullanıcı manuel olarak silindi",
        storageWarnings: storageErrors.length ? storageErrors : undefined,
      });
    }

    return jsonResponse({ success: false, error: "Geçersiz mode" }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Bilinmeyen hata";
    return jsonResponse({ success: false, error: message }, 500);
  }
});
