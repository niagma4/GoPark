import "server-only";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import type { SessionUser } from "./session";

export async function verifyCredentials(email: string, password: string): Promise<SessionUser | null> {
  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: { id: true, email: true, name: true, role: true, passwordHash: true },
  });

  if (!user) {
    // Comparacion contra un hash señuelo: mantiene un tiempo de respuesta estable
    // y evita distinguir por temporizacion si el correo existe.
    await bcrypt.compare(password, "$2b$10$CwTycUXWue0Thq9StjUM0uJ8h1Fq0J0m2v3fW8kXb0Y3l6Q1r9z2S");
    return null;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return null;

  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}
