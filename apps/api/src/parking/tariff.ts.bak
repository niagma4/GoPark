export const DEMO_RATES = { CAR: 3000, MOTORCYCLE: 1500 } as const;

/** Tarifas de demostración en COP por hora iniciada; mínimo una hora. */
export function calculateTariff(type: keyof typeof DEMO_RATES, entered: Date, exited: Date) {
  const hours = Math.max(1, Math.ceil((exited.getTime() - entered.getTime()) / 3_600_000));
  return hours * DEMO_RATES[type];
}
