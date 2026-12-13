import { createClient } from "@supabase/supabase-js";

export const CAR_IMAGES_BUCKET = "car-images";
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function sanitizeUploadFilename(
  originalName: string,
  mimeType: string
): string {
  const baseName = originalName.split(/[\\/]/).pop() ?? "unit-photo";
  const withoutExt = baseName.replace(/\.[^.]+$/, "");
  const cleanedBase = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  const ext = MIME_TO_EXT[mimeType] ?? "jpg";
  return `${cleanedBase || "unit-photo"}.${ext}`;
}

function createSupabaseAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Konfigurasi NEXT_PUBLIC_SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diatur."
    );
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function uploadCarImageToSupabase(
  file: File
): Promise<{ url: string; path: string }> {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    throw new Error(
      "Format file tidak didukung. Gunakan JPG, PNG, atau WEBP."
    );
  }

  if (file.size <= 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error("Ukuran file gambar maksimal 5 MB.");
  }

  const supabase = createSupabaseAdminClient();
  const safeName = sanitizeUploadFilename(file.name, file.type);
  const randomTag = Math.random().toString(36).slice(2, 8);
  const objectPath = `cars/${Date.now()}-${randomTag}-${safeName}`;

  const arrayBuffer = await file.arrayBuffer();
  const fileBuffer = Buffer.from(arrayBuffer);

  const { error: uploadError } = await supabase.storage
    .from(CAR_IMAGES_BUCKET)
    .upload(objectPath, fileBuffer, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Gagal mengunggah foto ke storage: ${uploadError.message}`);
  }

  const { data } = supabase.storage
    .from(CAR_IMAGES_BUCKET)
    .getPublicUrl(objectPath);

  if (!data?.publicUrl) {
    throw new Error("Gagal memperoleh URL publik foto dari storage.");
  }

  return {
    url: data.publicUrl,
    path: objectPath,
  };
}
