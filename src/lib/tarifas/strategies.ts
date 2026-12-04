import { TariffError, type BillingMode, type TariffConfig } from "./types";

/**
 * Patron Strategy.
 *
 * Cada modo de liquidacion sabe cuantas unidades cobrar para un tramo de
 * minutos. El motor no pregunta "si es hora o fraccion": delega en la estrategia
 * resuelta a partir de la configuracion del tipo de vehiculo. Agregar un modo
 * nuevo (por ejemplo, tarifa plana nocturna) consiste en implementar esta
 * interfaz y registrarla en `resolveStrategy`, sin tocar el motor.
 */
export interface BillingStrategy {
  readonly mode: BillingMode;
  /** Duracion de una unidad de cobro, en minutos. */
  unitMinutes(config: TariffConfig): number;
  /** Unidades a cobrar por un tramo, redondeando hacia arriba. */
  unitsFor(minutes: number, config: TariffConfig): number;
}

export class HourlyBilling implements BillingStrategy {
  readonly mode = "HOUR" as const;

  unitMinutes(): number {
    return 60;
  }

  unitsFor(minutes: number): number {
    if (minutes <= 0) return 0;
    return Math.ceil(minutes / 60);
  }
}

export class FractionBilling implements BillingStrategy {
  readonly mode = "FRACTION" as const;

  unitMinutes(config: TariffConfig): number {
    const fraction = Math.trunc(config.fractionMinutes);
    if (!Number.isFinite(fraction) || fraction <= 0) {
      throw new TariffError("fractionMinutes debe ser mayor que cero para el modo FRACTION");
    }
    return fraction;
  }

  unitsFor(minutes: number, config: TariffConfig): number {
    if (minutes <= 0) return 0;
    return Math.ceil(minutes / this.unitMinutes(config));
  }
}

const STRATEGIES: Record<BillingMode, BillingStrategy> = {
  HOUR: new HourlyBilling(),
  FRACTION: new FractionBilling(),
};

export function resolveStrategy(mode: BillingMode): BillingStrategy {
  const strategy = STRATEGIES[mode];
  if (!strategy) {
    throw new TariffError(`Modo de liquidacion no soportado: ${mode}`);
  }
  return strategy;
}
