import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ForbiddenError, UnauthorizedError } from "@/lib/auth/session";
import { PlateError } from "@/lib/placa";
import { TariffError } from "@/lib/tarifas";

/** Error de negocio con codigo HTTP explicito. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

/** Traduce excepciones conocidas a respuestas HTTP consistentes. */
export function handleError(error: unknown) {
  if (error instanceof HttpError) return fail(error.message, error.status);
  if (error instanceof ZodError) {
    const detail = error.issues.map((issue) => `${issue.path.join(".") || "cuerpo"}: ${issue.message}`).join("; ");
    return fail(`Datos invalidos. ${detail}`, 422);
  }
  if (error instanceof UnauthorizedError) return fail(error.message, 401);
  if (error instanceof ForbiddenError) return fail(error.message, 403);
  if (error instanceof PlateError) return fail(error.message, 422);
  if (error instanceof TariffError) return fail(error.message, 422);

  console.error("[gopark] error no controlado", error);
  return fail("Error interno del servidor", 500);
}

/** Envuelve un handler para no repetir try/catch en cada ruta. */
export function withErrorHandling<T extends unknown[]>(handler: (...args: T) => Promise<Response>) {
  return async (...args: T): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      return handleError(error);
    }
  };
}
