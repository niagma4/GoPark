/**
 * Tipos del motor de tarifas de GoPark.
 *
 * El motor es puro: no conoce Prisma, ni HTTP, ni la base de datos. Recibe una
 * configuracion y dos instantes, y devuelve el desglose del cobro. Esa pureza es
 * la que permite cubrir las reglas de negocio con pruebas unitarias rapidas.
 */

export type VehicleKind = "CAR" | "MOTORCYCLE" | "BICYCLE";

export type BillingMode = "HOUR" | "FRACTION";

export type SegmentKind = "DAY" | "NIGHT";

export interface TariffConfig {
  vehicleType: VehicleKind;
  billingMode: BillingMode;
  /** Minutos de gracia que no se cobran al inicio de la sesion. */
  graceMinutes: number;
  /** Tamano de la fraccion en minutos. Solo aplica a FRACTION. */
  fractionMinutes: number;
  /** Valor por hora (HOUR) o por fraccion (FRACTION), en pesos. */
  dayRate: number;
  /** Valor en horario nocturno, en la misma unidad que dayRate. */
  nightRate: number;
  nightEnabled: boolean;
  nightStartHour: number;
  nightEndHour: number;
}

export interface TariffSegment {
  kind: SegmentKind;
  minutes: number;
  units: number;
  unitRate: number;
  amount: number;
  from: Date;
  to: Date;
}

export interface TariffResult {
  totalMinutes: number;
  graceMinutes: number;
  billedMinutes: number;
  total: number;
  segments: TariffSegment[];
}

export class TariffError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TariffError";
  }
}
