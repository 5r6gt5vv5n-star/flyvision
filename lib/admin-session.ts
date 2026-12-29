import { createHmac } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { prisma } from "@/lib/prisma";
import { adminEnvironmentReady, sessionKey } from "@/lib/admin-env";

const audience = "flyvision-admin";
export const adminTTL = 12 * 60 * 60;

// A password change invalidates every older token, without putting the hash in the cookie.
function version(hash: string) {
  return createHmac("sha256", sessionKey()).update("admin-version:").update(hash).digest("base64url");
}

export function signAdmin(user: { id: string; passwordHash: string }) {
  return new SignJWT({ role: "ADMIN", version: version(user.passwordHash) })
    .setProtectedHeader({ alg: "HS256" }).setAudience(audience)
    .setSubject(user.id).setIssuedAt().setExpirationTime(adminTTL + "s").sign(sessionKey());
}

export async function verifyAdmin(token?: string) {
  if (!token || !adminEnvironmentReady()) return null;
  try {
    const { payload } = await jwtVerify(token, sessionKey(), {
      algorithms: ["HS256"], audience, requiredClaims: ["sub", "exp", "iat"],
    });
    if (payload.role !== "ADMIN" || typeof payload.sub !== "string") return null;
    const user = await prisma.adminUser.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, role: true, passwordHash: true },
    });
    if (!user || user.role !== "ADMIN" || payload.version !== version(user.passwordHash)) return null;
    return { id: user.id, email: user.email, role: user.role };
  } catch {
    return null;
  }
}
