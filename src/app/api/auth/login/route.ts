import { NextResponse, type NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getSessionCookieOptions, signSessionToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const parsed = loginSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Periksa kembali email dan kata sandi Anda.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const normalizedEmail = parsed.data.email.toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
      role: true,
      referralCode: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    return NextResponse.json(
      { error: "Email atau kata sandi tidak sesuai." },
      { status: 401 }
    );
  }

  const passwordValid = await bcrypt.compare(
    parsed.data.password,
    user.passwordHash
  );

  if (!passwordValid) {
    return NextResponse.json(
      { error: "Email atau kata sandi tidak sesuai." },
      { status: 401 }
    );
  }

  const token = await signSessionToken({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    referralCode: user.referralCode,
  });

  const response = NextResponse.json(
    {
      user: {
        name: user.name,
        role: user.role,
        referralCode: user.referralCode,
      },
    },
    { status: 200 }
  );

  response.cookies.set({
    ...getSessionCookieOptions(),
    value: token,
  });

  return response;
}
