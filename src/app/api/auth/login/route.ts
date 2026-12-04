import { z } from "zod";
import { verifyCredentials } from "@/lib/auth/credentials";
import {
  createSessionToken,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/lib/auth/session";
import { fail, ok, withErrorHandling } from "@/lib/api";

export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().email("Correo invalido"),
  password: z.string().min(1, "La contrasena es obligatoria"),
});

export const POST = withErrorHandling(async (request: Request) => {
  const payload = schema.parse(await request.json());
  const user = await verifyCredentials(payload.email, payload.password);

  if (!user) {
    return fail("Credenciales invalidas", 401);
  }

  const token = await createSessionToken(user);
  const response = ok({ user });
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return response;
});
