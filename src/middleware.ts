import { NextResponse, type NextRequest } from "next/server";
import {
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth";
import {
  isReferralResetCode,
  REFERRAL_COOKIE_MAX_AGE_SECONDS,
  REFERRAL_COOKIE_NAME,
  sanitizeReferralCode,
} from "@/lib/referral";

function attachReferralCookieIfPresent(
  request: NextRequest,
  response: NextResponse
) {
  const rawRef = request.nextUrl.searchParams.get("ref");
  if (!rawRef) return;

  // Support ?ref=DIRECT or ?ref=CLEAR to reset/delete rh_ref_code cleanly
  if (isReferralResetCode(rawRef)) {
    response.cookies.set({
      name: REFERRAL_COOKIE_NAME,
      value: "",
      maxAge: 0,
      path: "/",
      sameSite: "lax",
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
    });
    return;
  }

  const cleanedRef = sanitizeReferralCode(rawRef);
  if (!cleanedRef) return;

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

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  const isDashboardRoute =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isLoginRoute = pathname === "/login";

  if (isDashboardRoute) {
    const session = sessionToken
      ? await verifySessionToken(sessionToken)
      : null;

    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      const redirectResponse = NextResponse.redirect(loginUrl);

      if (sessionToken) {
        redirectResponse.cookies.set({
          ...getSessionCookieOptions(0),
          value: "",
        });
      }

      return redirectResponse;
    }

    const response = NextResponse.next();
    attachReferralCookieIfPresent(request, response);
    return response;
  }

  if (isLoginRoute && sessionToken) {
    const session = await verifySessionToken(sessionToken);
    if (session) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  const response = NextResponse.next();
  attachReferralCookieIfPresent(request, response);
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
