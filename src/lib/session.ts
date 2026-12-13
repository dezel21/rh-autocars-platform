import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
  type SessionPayload,
} from "@/lib/auth";

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

/**
 * Page-level RBAC guard for ADMIN-only dashboard routes.
 * Redirects unauthenticated users to /login and non-ADMIN staff to /dashboard.
 */
export async function requireAdminPageSession(): Promise<SessionPayload> {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "ADMIN") {
    redirect("/dashboard");
  }
  return session;
}
