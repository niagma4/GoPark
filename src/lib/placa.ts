import type { VehicleKind } from "./tarifas";

export class PlateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PlateError";
  }
}

/**
 * Normaliza la placa: mayusculas, sin espacios ni separadores.
 * "abc-12d" -> "ABC12D"
 */
export function normalizePlate(raw: string): string {
  return (raw ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

const PATTERNS: Record<VehicleKind, RegExp> = {
  // Vehiculos particulares: tres letras y tres digitos.
  CAR: /^[A-Z]{3}\d{3}$/,
  // Motocicletas: tres letras, dos digitos y una letra o digito.
  MOTORCYCLE: /^[A-Z]{3}\d{2}[A-Z0-9]$/,
  // Bicicletas: identificador libre, sin placa oficial.
  BICYCLE: /^[A-Z0-9]{4,10}$/,
};

export function isValidPlate(raw: string, vehicleType: VehicleKind): boolean {
  return PATTERNS[vehicleType].test(normalizePlate(raw));
}

/** Devuelve la placa normalizada o lanza un error de validacion. */
export function assertValidPlate(raw: string, vehicleType: VehicleKind): string {
  const plate = normalizePlate(raw);
  if (!plate) {
    throw new PlateError("La placa es obligatoria");
  }
  if (!isValidPlate(plate, vehicleType)) {
    throw new PlateError(`La placa ${plate} no es valida para el tipo ${vehicleType}`);
  }
  return plate;
}

/** Etiqueta legible para la placa de una bicicleta o un vehiculo sin placa. */
export function plateLabel(vehicleType: VehicleKind): string {
  return vehicleType === "BICYCLE" ? "Identificador" : "Placa";
}
