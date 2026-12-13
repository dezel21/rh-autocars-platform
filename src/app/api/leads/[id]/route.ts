import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { LeadStage } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

const updateLeadSchema = z
  .object({
    stage: z
      .enum(["NEW", "CONTACTED", "SURVEY", "BOOKED", "SOLD", "LOST"])
      .optional(),
    notes: z.string().trim().max(2000, "Catatan maksimal 2.000 karakter.").nullable().optional(),
  })
  .refine((data) => data.stage !== undefined || data.notes !== undefined, {
    message: "Minimal satu field (stage atau notes) harus diisi.",
  });

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Sesi tidak valid. Silakan masuk kembali." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  if (!id?.trim()) {
    return NextResponse.json(
      { error: "ID lead tidak valid." },
      { status: 400 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const parsed = updateLeadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Data pembaruan lead tidak valid.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const existingLead = await prisma.lead.findUnique({
    where: { id },
    select: {
      id: true,
      salesId: true,
    },
  });

  if (!existingLead) {
    return NextResponse.json(
      { error: "Data lead tidak ditemukan." },
      { status: 404 }
    );
  }

  // Strict RBAC: SALES users may only update leads assigned to themselves
  if (session.role !== "ADMIN" && existingLead.salesId !== session.userId) {
    return NextResponse.json(
      {
        error:
          "Akses ditolak. Anda tidak memiliki izin untuk mengubah lead milik sales lain.",
      },
      { status: 403 }
    );
  }

  const updateData: { stage?: LeadStage; notes?: string | null } = {};
  if (parsed.data.stage !== undefined) {
    updateData.stage = parsed.data.stage as LeadStage;
  }
  if (parsed.data.notes !== undefined) {
    updateData.notes =
      parsed.data.notes && parsed.data.notes.length > 0
        ? parsed.data.notes
        : null;
  }

  const updatedLead = await prisma.lead.update({
    where: { id },
    data: updateData,
    select: {
      id: true,
      stage: true,
      notes: true,
      updatedAt: true,
    },
  });

  revalidatePath("/dashboard/leads");
  revalidatePath("/dashboard");

  return NextResponse.json(
    {
      lead: {
        id: updatedLead.id,
        stage: updatedLead.stage,
        notes: updatedLead.notes,
        updatedAt: updatedLead.updatedAt.toISOString(),
      },
    },
    { status: 200 }
  );
}
