import { ok } from "@/lib/api";
import { getSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSession();
  if (!user) return ok({ user: null });
  return ok({ user });
}
