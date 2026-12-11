import { NextResponse, type NextRequest } from "next/server";
import { LeadStage } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  buildWhatsAppLeadUrl,
  DEFAULT_REFERRAL_CODE,
  normalizeReferralCode,
  REFERRAL_COOKIE_NAME,
} from "@/lib/referral";

const createLeadSchema = z.object({
  carId: z.string().trim().min(1, "ID unit wajib diisi"),
  salesCode: z.string().trim().max(40).optional().nullable(),
  buyerName: z.string().trim().max(100).optional().nullable(),
  buyerCity: z.string().trim().max(100).optional().nullable(),
  sourceChannel: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .optional()
    .default("WEB_DIRECT"),
  simulationSummary: z.string().trim().max(240).optional().nullable(),
});

function toOptionalString(value?: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const parsed = createLeadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Data permintaan tidak valid.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const data = parsed.data;

  const car = await prisma.car.findUnique({
    where: { id: data.carId },
    select: {
      id: true,
      title: true,
      year: true,
      plateCode: true,
      price: true,
    },
  });

  if (!car) {
    return NextResponse.json(
      { error: "Unit kendaraan tidak ditemukan." },
      { status: 404 }
    );
  }

  // Prefer explicit salesCode from payload; otherwise read cookie; normalize to A-Z0-9 or DIRECT
  const cookieRef = request.cookies.get(REFERRAL_COOKIE_NAME)?.value;
  const candidateCode = normalizeReferralCode(
    toOptionalString(data.salesCode) ?? cookieRef
  );

  // Validate against active sales/admin referralCode; fallback to DIRECT
  let attributedUser = await prisma.user.findFirst({
    where: {
      referralCode: candidateCode,
      isActive: true,
    },
    select: {
      id: true,
      referralCode: true,
    },
  });

  if (!attributedUser && candidateCode !== DEFAULT_REFERRAL_CODE) {
    attributedUser = await prisma.user.findFirst({
      where: {
        referralCode: DEFAULT_REFERRAL_CODE,
        isActive: true,
      },
      select: {
        id: true,
        referralCode: true,
      },
    });
  }

  if (!attributedUser) {
    attributedUser = await prisma.user.findFirst({
      where: {
        referralCode: DEFAULT_REFERRAL_CODE,
      },
      select: {
        id: true,
        referralCode: true,
      },
    });
  }

  if (!attributedUser) {
    return NextResponse.json(
      {
        error:
          "Konfigurasi akun atribusi showroom belum tersedia. Hubungi administrator.",
      },
      { status: 500 }
    );
  }

  const buyerName = toOptionalString(data.buyerName);
  const buyerCity = toOptionalString(data.buyerCity);
  const simulationSummary = toOptionalString(data.simulationSummary);
  const sourceChannel = data.sourceChannel.trim().toUpperCase() || "WEB_DIRECT";

  const lead = await prisma.lead.create({
    data: {
      carId: car.id,
      salesId: attributedUser.id,
      referralCodeUsed: attributedUser.referralCode,
      buyerName,
      buyerCity,
      sourceChannel,
      simulationSummary,
      stage: LeadStage.NEW,
    },
    select: {
      id: true,
    },
  });

  const whatsappUrl = buildWhatsAppLeadUrl({
    carTitle: car.title,
    carYear: car.year,
    plateCode: car.plateCode,
    carPrice: car.price,
    salesCode: attributedUser.referralCode,
    simulationSummary,
    buyerName,
    buyerCity,
  });

  return NextResponse.json(
    {
      leadId: lead.id,
      attributedTo: attributedUser.referralCode,
      whatsappUrl,
    },
    { status: 201 }
  );
}
