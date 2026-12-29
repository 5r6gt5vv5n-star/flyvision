import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminTTL, signAdmin, verifyAdmin } from "@/lib/admin-session";

export const ADMIN_COOKIE = "flyvision_admin";

export async function createAdminSession(user: { id: string; passwordHash: string }) {
  const token = await signAdmin(user);
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: adminTTL,
  });
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getAdminSession() {
  return verifyAdmin((await cookies()).get(ADMIN_COOKIE)?.value);
}

export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return session;
}
