import { NextResponse, type NextRequest } from "next/server";
import {
  REFERRAL_COOKIE_MAX_AGE_SECONDS,
  REFERRAL_COOKIE_NAME,
  sanitizeReferralCode,
} from "@/lib/referral";

export function middleware(request: NextRequest) {
  const response = NextResponse.next();

  // Last-touch referral attribution: capture ?ref=<CODE> across public routes
  const rawRef = request.nextUrl.searchParams.get("ref");
  if (rawRef) {
    const cleanedRef = sanitizeReferralCode(rawRef);
    if (cleanedRef) {
      response.cookies.set({
        name: REFERRAL_COOKIE_NAME,
        value: cleanedRef,
        maxAge: REFERRAL_COOKIE_MAX_AGE_SECONDS,
        path: "/",
        sameSite: "lax",
        httpOnly: false,
        secure: process.env.NODE_ENV === "production",
      });
    }
  }

  // NOTE (T07): /dashboard/* JWT session protection will be added here.

  return response;
}

export const config = {
  matcher: [
    /*
     * Run on all application routes except Next.js internals, API routes,
     * and static public assets (e.g., images, icons).
     */
    "/((?!api|_next/static|_next/image|favicon.ico|images/).*)",
  ],
};
