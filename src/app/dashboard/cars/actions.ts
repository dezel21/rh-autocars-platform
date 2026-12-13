"use server";

import { revalidatePath } from "next/cache";
import { CarStatus, ConditionGrade } from "@prisma/client";
import { z } from "zod";
import {
  carFormSchema,
  generateCarSlug,
  type CarFormValues,
} from "@/lib/car-validation";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

type ActionResult<T = void> =
  | (T extends void ? { ok: true } : { ok: true } & T)
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string[] | undefined>;
    };

async function assertAdminSession(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  const session = await getServerSession();
  if (!session) {
    return { ok: false, error: "Sesi tidak ditemukan. Silakan masuk kembali." };
  }
  if (session.role !== "ADMIN") {
    return {
      ok: false,
      error: "Akses ditolak. Hanya Admin Showroom yang dapat mengelola unit.",
    };
  }
  return { ok: true };
}

async function resolveUniqueSlug(
  title: string,
  year: number,
  excludeCarId?: string
): Promise<string> {
  const baseSlug = generateCarSlug(title, year);
  let candidate = baseSlug;
  let counter = 2;

  while (true) {
    const existing = await prisma.car.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });

    if (!existing || (excludeCarId && existing.id === excludeCarId)) {
      return candidate;
    }

    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
}

function normalizeImages(images: CarFormValues["images"]) {
  const hasPrimary = images.some((img) => img.isPrimary);
  return images.map((img, index) => ({
    url: img.url,
    isPrimary: hasPrimary ? img.isPrimary : index === 0,
    sortOrder: index,
  }));
}

function buildInspectionData(data: CarFormValues) {
  const allChecksPassed =
    data.engineHealthy &&
    data.undercarriageHealthy &&
    data.accidentFree &&
    data.floodFree &&
    data.documentsComplete;

  return {
    overallGrade: allChecksPassed ? ConditionGrade.A : ConditionGrade.B_PLUS,
    engineScore: data.engineHealthy ? 94 : 80,
    undercarriageScore: data.undercarriageHealthy ? 93 : 80,
    exteriorScore: data.accidentFree ? 92 : 82,
    interiorScore: data.floodFree ? 93 : 82,
    floodFree: data.floodFree,
    accidentFree: data.accidentFree,
    documentsComplete: data.documentsComplete,
    inspectorNotes: data.inspectorNotes,
  };
}

function revalidateVehicleRoutes(slug?: string) {
  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/cars");
  if (slug) {
    revalidatePath(`/cars/${slug}`);
  }
}

const statusUpdateSchema = z.object({
  carId: z.string().trim().min(1),
  status: z.enum(["AVAILABLE", "BOOKED", "SOLD"]),
});

export async function updateCarStatusAction(
  carId: string,
  status: CarStatus
): Promise<ActionResult<{ status: CarStatus }>> {
  const authCheck = await assertAdminSession();
  if (!authCheck.ok) return authCheck;

  const parsed = statusUpdateSchema.safeParse({ carId, status });
  if (!parsed.success) {
    return { ok: false, error: "Data status unit tidak valid." };
  }

  try {
    const updated = await prisma.car.update({
      where: { id: parsed.data.carId },
      data: { status: parsed.data.status },
      select: { slug: true, status: true },
    });

    revalidateVehicleRoutes(updated.slug);
    return { ok: true, status: updated.status };
  } catch {
    return { ok: false, error: "Gagal memperbarui status unit." };
  }
}

const deleteCarSchema = z.object({
  carId: z.string().trim().min(1),
});

export async function deleteCarAction(
  carId: string
): Promise<ActionResult> {
  const authCheck = await assertAdminSession();
  if (!authCheck.ok) return authCheck;

  const parsed = deleteCarSchema.safeParse({ carId });
  if (!parsed.success) {
    return { ok: false, error: "ID unit tidak valid." };
  }

  try {
    const deleted = await prisma.car.delete({
      where: { id: parsed.data.carId },
      select: { slug: true },
    });

    revalidateVehicleRoutes(deleted.slug);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Gagal menghapus unit. Pastikan unit masih tersedia.",
    };
  }
}

export async function createCarAction(
  input: CarFormValues
): Promise<ActionResult<{ id: string; slug: string }>> {
  const authCheck = await assertAdminSession();
  if (!authCheck.ok) return authCheck;

  const parsed = carFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Periksa kembali isian formulir unit.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;

  try {
    const slug = await resolveUniqueSlug(data.title, data.year);
    const normalizedImages = normalizeImages(data.images);
    const inspectionData = buildInspectionData(data);

    const created = await prisma.car.create({
      data: {
        slug,
        title: data.title,
        brand: data.brand,
        model: data.model,
        variant: data.variant,
        year: data.year,
        price: data.price,
        mileageKm: data.mileageKm,
        transmission: data.transmission,
        fuelType: data.fuelType,
        engineCc: data.engineCc,
        color: data.color,
        plateCode: data.plateCode,
        taxStatus: data.taxStatus,
        locationCity: data.locationCity,
        status: data.status,
        isFeatured: data.isFeatured,
        description: data.description,
        images: {
          create: normalizedImages,
        },
        inspectionReport: {
          create: inspectionData,
        },
      },
      select: { id: true, slug: true },
    });

    revalidateVehicleRoutes(created.slug);
    return { ok: true, id: created.id, slug: created.slug };
  } catch {
    return { ok: false, error: "Gagal menyimpan unit baru ke database." };
  }
}

export async function updateCarAction(
  carId: string,
  input: CarFormValues
): Promise<ActionResult<{ id: string; slug: string }>> {
  const authCheck = await assertAdminSession();
  if (!authCheck.ok) return authCheck;

  if (!carId?.trim()) {
    return { ok: false, error: "ID unit tidak valid." };
  }

  const parsed = carFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Periksa kembali isian formulir unit.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;

  try {
    const existing = await prisma.car.findUnique({
      where: { id: carId },
      select: { id: true, slug: true, title: true, year: true },
    });

    if (!existing) {
      return { ok: false, error: "Data unit tidak ditemukan." };
    }

    const slug =
      existing.title === data.title && existing.year === data.year
        ? existing.slug
        : await resolveUniqueSlug(data.title, data.year, carId);

    const normalizedImages = normalizeImages(data.images);
    const inspectionData = buildInspectionData(data);

    const updated = await prisma.$transaction(async (tx) => {
      await tx.carImage.deleteMany({ where: { carId } });

      return tx.car.update({
        where: { id: carId },
        data: {
          slug,
          title: data.title,
          brand: data.brand,
          model: data.model,
          variant: data.variant,
          year: data.year,
          price: data.price,
          mileageKm: data.mileageKm,
          transmission: data.transmission,
          fuelType: data.fuelType,
          engineCc: data.engineCc,
          color: data.color,
          plateCode: data.plateCode,
          taxStatus: data.taxStatus,
          locationCity: data.locationCity,
          status: data.status,
          isFeatured: data.isFeatured,
          description: data.description,
          images: {
            create: normalizedImages,
          },
          inspectionReport: {
            upsert: {
              create: inspectionData,
              update: {
                ...inspectionData,
                inspectedAt: new Date(),
              },
            },
          },
        },
        select: { id: true, slug: true },
      });
    });

    revalidateVehicleRoutes(existing.slug);
    if (updated.slug !== existing.slug) {
      revalidateVehicleRoutes(updated.slug);
    }
    return { ok: true, id: updated.id, slug: updated.slug };
  } catch {
    return { ok: false, error: "Gagal memperbarui data unit." };
  }
}
