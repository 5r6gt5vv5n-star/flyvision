import { prisma } from "@/lib/prisma";

export const winterKey = "site.winter";
export async function winterSettings() {
  const saved = process.env.DATABASE_URL
    ? await prisma.siteSetting
        .findUnique({ where: { key: winterKey } })
        .catch(() => null)
    : null;
  return saved?.value !== false;
}
