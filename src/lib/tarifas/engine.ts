import { resolveStrategy } from "./strategies";
import {
  TariffError,
  type SegmentKind,
  type TariffConfig,
  type TariffResult,
  type TariffSegment,
} from "./types";

const MINUTE_MS = 60_000;

function validate(config: TariffConfig): void {
  if (!Number.isInteger(config.graceMinutes) || config.graceMinutes < 0) {
    throw new TariffError("graceMinutes debe ser un entero mayor o igual a cero");
  }
  if (config.dayRate < 0 || config.nightRate < 0) {
    throw new TariffError("Las tarifas no pueden ser negativas");
  }
  if (config.nightEnabled) {
    if (config.nightStartHour < 0 || config.nightStartHour > 23) {
      throw new TariffError("nightStartHour debe estar entre 0 y 23");
    }
    if (config.nightEndHour < 0 || config.nightEndHour > 23) {
      throw new TariffError("nightEndHour debe estar entre 0 y 23");
    }
    if (config.nightStartHour === config.nightEndHour) {
      throw new TariffError("La ventana nocturna no puede empezar y terminar a la misma hora");
    }
  }
}

/** La ventana nocturna puede cruzar la medianoche (20:00 - 07:00). */
function isNight(at: Date, config: TariffConfig): boolean {
  if (!config.nightEnabled) return false;
  const hour = at.getHours();
  const { nightStartHour: start, nightEndHour: end } = config;
  return start < end ? hour >= start && hour < end : hour >= start || hour < end;
}

/** Primer instante posterior a `from` en el que cambia el tramo dia/noche. */
function nextTransition(from: Date, config: TariffConfig): Date {
  const candidates: number[] = [];
  for (const hour of [config.nightStartHour, config.nightEndHour]) {
    for (const dayOffset of [-1, 0, 1]) {
      const candidate = new Date(from);
      candidate.setDate(candidate.getDate() + dayOffset);
      candidate.setHours(hour, 0, 0, 0);
      if (candidate.getTime() > from.getTime()) {
        candidates.push(candidate.getTime());
      }
    }
  }
  return new Date(Math.min(...candidates));
}

/**
 * Liquida una sesion de parqueadero.
 *
 * Reglas:
 *  1. Los primeros `graceMinutes` no se cobran.
 *  2. El tiempo restante se parte en tramos diurnos y nocturnos.
 *  3. Cada tramo se redondea hacia arriba a la unidad de la estrategia
 *     (hora completa o fraccion configurada) y se cobra por separado.
 *
 * Redondear por tramo es una decision deliberada: un vehiculo que entra a las
 * 19:50 y sale a las 20:10 consume 10 minutos diurnos y 10 nocturnos, y paga una
 * unidad de cada tarifa. Asi lo exige la regla de negocio acordada con el
 * Product Owner para evitar que el cruce de la ventana nocturna regale tiempo.
 */
export function calcularTarifa(start: Date, end: Date, config: TariffConfig): TariffResult {
  validate(config);

  if (!(start instanceof Date) || Number.isNaN(start.getTime())) {
    throw new TariffError("La fecha de entrada no es valida");
  }
  if (!(end instanceof Date) || Number.isNaN(end.getTime())) {
    throw new TariffError("La fecha de salida no es valida");
  }
  if (end.getTime() < start.getTime()) {
    throw new TariffError("La salida no puede ser anterior a la entrada");
  }

  const strategy = resolveStrategy(config.billingMode);
  const totalMinutes = Math.ceil((end.getTime() - start.getTime()) / MINUTE_MS);

  if (totalMinutes <= config.graceMinutes) {
    return {
      totalMinutes,
      graceMinutes: config.graceMinutes,
      billedMinutes: 0,
      total: 0,
      segments: [],
    };
  }

  const billedFrom = new Date(start.getTime() + config.graceMinutes * MINUTE_MS);
  const segments: TariffSegment[] = [];
  let cursor = billedFrom;

  while (cursor.getTime() < end.getTime()) {
    const boundary = config.nightEnabled ? nextTransition(cursor, config) : end;
    const chunkEnd = new Date(Math.min(boundary.getTime(), end.getTime()));
    const minutes = Math.ceil((chunkEnd.getTime() - cursor.getTime()) / MINUTE_MS);

    if (minutes > 0) {
      const kind: SegmentKind = isNight(cursor, config) ? "NIGHT" : "DAY";
      const unitRate = kind === "NIGHT" ? config.nightRate : config.dayRate;
      const units = Math.min(strategy.unitsFor(minutes, config), Math.max(totalMinutes, 1));
      segments.push({
        kind,
        minutes,
        units,
        unitRate,
        amount: units * unitRate,
        from: new Date(cursor),
        to: new Date(chunkEnd),
      });
    }

    cursor = chunkEnd;
    // Guarda contra bucles infinitos si una transicion no avanza.
    if (boundary.getTime() <= cursor.getTime() && cursor.getTime() < end.getTime()) {
      break;
    }
  }

  const billedMinutes = Math.max(totalMinutes - config.graceMinutes, 0);
  const total = segments.reduce((sum, segment) => sum + segment.amount, 0);

  return {
    totalMinutes,
    graceMinutes: config.graceMinutes,
    billedMinutes,
    total,
    segments,
  };
}

export * from "./types";
export * from "./strategies";
