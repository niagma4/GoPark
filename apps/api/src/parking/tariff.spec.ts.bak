import { calculateTariff } from './tariff';

describe('Tarifa básica de demostración', () => {
  const entry = new Date('2026-12-04T12:00:00Z');
  it('aplica mínimo de una hora', () => expect(calculateTariff('CAR', entry, entry)).toBe(3000));
  it('cobra dos horas iniciadas', () => expect(calculateTariff('CAR', entry, new Date(+entry + 3_600_001))).toBe(6000));
  it('aplica tarifa de motocicleta', () => expect(calculateTariff('MOTORCYCLE', entry, new Date(+entry + 3_600_000))).toBe(1500));
});
