import { PrismaClient } from "@prisma/client";

/**
 * En desarrollo Next.js recarga los modulos en cada cambio. Guardar la instancia
 * en globalThis evita abrir una conexion nueva por recarga y agotar el pool de
 * PostgreSQL.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
