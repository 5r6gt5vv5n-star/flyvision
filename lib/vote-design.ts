import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const voteDesignKey = "site.vote.design";
export const voteDesignSchema = z.object({
  background: z.enum(["site", "soft", "plain"]),
  accent: z.enum(["site", "violet", "rose", "blue"]),
  layout: z.enum(["cards", "list"]),
  titleSize: z.enum(["compact", "large"]),
});
export const defaultVoteDesign = { background: "site", accent: "site", layout: "cards", titleSize: "compact" } as const;
export async function getVoteDesign() {
  const saved = await prisma.siteSetting.findUnique({ where: { key: voteDesignKey } }).catch(() => null);
  const parsed = voteDesignSchema.safeParse(saved?.value);
  return parsed.success ? parsed.data : defaultVoteDesign;
}
