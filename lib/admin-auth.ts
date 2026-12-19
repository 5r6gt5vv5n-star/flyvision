import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";
import { adminEnvironmentReady } from "@/lib/admin-env";

export const ADMIN_COOKIE = "flyvision_admin";
const SESSION_TTL_SECONDS = 60 * 60 * 12;

function sessionKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) return null;
  return new TextEncoder().encode(secret);
}

export async function createAdminSession(user: { id: string; email: string }) {
  const key = sessionKey();
  if (!key) throw new Error("SESSION_SECRET is missing or too short");
  const token = await new SignJWT({ email: user.email, role: "ADMIN" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(key);
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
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
  const key = sessionKey();
  if (!key) return null;
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    if (payload.role !== "ADMIN" || typeof payload.sub !== "string" || typeof payload.email !== "string") return null;
    return { id: payload.sub, email: payload.email };
  } catch {
    return null;
  }
}

export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!adminEnvironmentReady()) redirect("/admin/login?error=setup");
  try {
    const user = await prisma.adminUser.findUnique({
      where: { id: session.id },
      select: { id: true, email: true, role: true },
    });
    if (!user || user.role !== "ADMIN") redirect("/admin/login");
    return user;
  } catch {
    redirect("/admin/login?error=setup");
  }
}
