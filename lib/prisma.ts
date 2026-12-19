import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { flyvisionPrisma?: PrismaClient };

export const prisma = globalForPrisma.flyvisionPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.flyvisionPrisma = prisma;
