import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "@/lib/session";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  uploadCarImageToSupabase,
} from "@/lib/storage";

export async function POST(request: NextRequest) {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json(
      { error: "Sesi tidak ditemukan. Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  if (session.role !== "ADMIN") {
    return NextResponse.json(
      {
        error:
          "Akses ditolak. Hanya Admin Showroom yang dapat mengunggah foto unit.",
      },
      { status: 403 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Format FormData tidak valid." },
      { status: 400 }
    );
  }

  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File)) {
    return NextResponse.json(
      { error: "File gambar wajib disertakan pada field 'file'." },
      { status: 400 }
    );
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.has(fileEntry.type)) {
    return NextResponse.json(
      {
        error:
          "Format gambar tidak didukung. Gunakan file JPG, PNG, atau WEBP.",
      },
      { status: 400 }
    );
  }

  if (fileEntry.size <= 0 || fileEntry.size > MAX_IMAGE_SIZE_BYTES) {
    return NextResponse.json(
      { error: "Ukuran file gambar tidak boleh melebihi 5 MB." },
      { status: 400 }
    );
  }

  try {
    const uploaded = await uploadCarImageToSupabase(fileEntry);
    return NextResponse.json(
      { url: uploaded.url, path: uploaded.path },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Terjadi kendala saat mengunggah foto.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
