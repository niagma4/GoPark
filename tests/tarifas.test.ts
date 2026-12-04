import { describe, expect, it } from "vitest";
import { calcularTarifa, FractionBilling, HourlyBilling, resolveStrategy, TariffError } from "@/lib/tarifas";
import type { TariffConfig } from "@/lib/tarifas";

/** Configuración base: fracción de 15 minutos, gracia de 10. */
const CAR: TariffConfig = {
  vehicleType: "CAR",
  billingMode: "FRACTION",
  graceMinutes: 10,
  fractionMinutes: 15,
  dayRate: 500,
  nightRate: 700,
  nightEnabled: true,
  nightStartHour: 20,
  nightEndHour: 7,
};

const HOUR_CAR: TariffConfig = {
  ...CAR,
  billingMode: "HOUR",
  graceMinutes: 0,
  dayRate: 3000,
  nightRate: 4000,
};

/** Construye una fecha local del 30/10/2026 a la hora indicada. */
function at(hour: number, minute = 0, day = 30): Date {
  return new Date(2026, 9, day, hour, minute, 0, 0);
}

describe("motor de tarifas · minutos de gracia", () => {
  it("no cobra una sesión dentro de la gracia", () => {
    const result = calcularTarifa(at(9, 0), at(9, 5), CAR);
    expect(result.total).toBe(0);
    expect(result.totalMinutes).toBe(5);
    expect(result.billedMinutes).toBe(0);
    expect(result.segments).toHaveLength(0);
  });

  it("no cobra cuando la sesión dura exactamente la gracia", () => {
    const result = calcularTarifa(at(9, 0), at(9, 10), CAR);
    expect(result.total).toBe(0);
    expect(result.billedMinutes).toBe(0);
  });

  it("cobra la primera fracción al superar la gracia por un minuto", () => {
    const result = calcularTarifa(at(9, 0), at(9, 11), CAR);
    expect(result.totalMinutes).toBe(11);
    expect(result.billedMinutes).toBe(1);
    expect(result.segments).toHaveLength(1);
    expect(result.segments[0]).toMatchObject({ kind: "DAY", units: 1, amount: 500 });
    expect(result.total).toBe(500);
  });

  it("descuenta la gracia del tiempo facturado, no del reloj de entrada", () => {
    const result = calcularTarifa(at(9, 0), at(9, 26), CAR);
    expect(result.billedMinutes).toBe(16);
    expect(result.segments[0].from).toEqual(at(9, 10));
    expect(result.total).toBe(1000);
  });
});

describe("motor de tarifas · fracciones", () => {
  it("redondea hacia arriba cada fracción iniciada", () => {
    // 50 minutos facturables = 4 fracciones de 15 (60 minutos).
    const result = calcularTarifa(at(9, 0), at(10, 0), CAR);
    expect(result.billedMinutes).toBe(50);
    expect(result.segments[0].units).toBe(4);
    expect(result.total).toBe(2000);
  });

  it("cobra una sola fracción cuando el tiempo facturable es menor a la fracción", () => {
    const result = calcularTarifa(at(9, 0), at(9, 20), CAR);
    expect(result.billedMinutes).toBe(10);
    expect(result.segments[0].units).toBe(1);
    expect(result.total).toBe(500);
  });
});

describe("motor de tarifas · horas completas", () => {
  it("cobra una hora exacta como una unidad", () => {
    const result = calcularTarifa(at(9, 0), at(10, 0), HOUR_CAR);
    expect(result.segments[0].units).toBe(1);
    expect(result.total).toBe(3000);
  });

  it("cobra dos horas cuando se excede por un minuto", () => {
    const result = calcularTarifa(at(9, 0), at(10, 1), HOUR_CAR);
    expect(result.segments[0].units).toBe(2);
    expect(result.total).toBe(6000);
  });

  it("aplica la gracia también en modo HOUR", () => {
    const config: TariffConfig = { ...HOUR_CAR, graceMinutes: 10 };
    const result = calcularTarifa(at(9, 0), at(10, 11), config);
    expect(result.billedMinutes).toBe(61);
    expect(result.total).toBe(6000);
  });
});

describe("motor de tarifas · ventana nocturna", () => {
  it("separa el tramo diurno del nocturno y cobra cada tarifa", () => {
    const result = calcularTarifa(at(19, 0), at(22, 0), HOUR_CAR);
    expect(result.segments).toHaveLength(2);
    expect(result.segments[0]).toMatchObject({ kind: "DAY", minutes: 60, units: 1, amount: 3000 });
    expect(result.segments[1]).toMatchObject({ kind: "NIGHT", minutes: 120, units: 2, amount: 8000 });
    expect(result.total).toBe(11000);
  });

  it("cobra toda la sesión como nocturna cuando cruza la medianoche", () => {
    const result = calcularTarifa(at(23, 0), at(1, 0, 31), HOUR_CAR);
    expect(result.segments).toHaveLength(1);
    expect(result.segments[0]).toMatchObject({ kind: "NIGHT", minutes: 120, units: 2 });
    expect(result.total).toBe(8000);
  });

  it("no aplica tarifa nocturna si la regla está deshabilitada", () => {
    const config: TariffConfig = { ...HOUR_CAR, nightEnabled: false };
    const result = calcularTarifa(at(21, 0), at(23, 0), config);
    expect(result.segments).toHaveLength(1);
    expect(result.segments[0].kind).toBe("DAY");
    expect(result.total).toBe(6000);
  });

  it("el tramo nocturno empieza después de descontar la gracia", () => {
    // 19:55 + 10 min de gracia = 20:05, ya dentro de la ventana nocturna.
    const result = calcularTarifa(at(19, 55), at(20, 20), { ...HOUR_CAR, graceMinutes: 10 });
    expect(result.billedMinutes).toBe(15);
    expect(result.segments).toHaveLength(1);
    expect(result.segments[0]).toMatchObject({ kind: "NIGHT", units: 1 });
    expect(result.total).toBe(4000);
  });
});

describe("motor de tarifas · validaciones", () => {
  it("rechaza una salida anterior a la entrada", () => {
    expect(() => calcularTarifa(at(10, 0), at(9, 0), CAR)).toThrow(TariffError);
  });

  it("devuelve cero cuando entrada y salida coinciden", () => {
    const result = calcularTarifa(at(10, 0), at(10, 0), CAR);
    expect(result.total).toBe(0);
    expect(result.totalMinutes).toBe(0);
  });

  it("rechaza una fracción igual a cero", () => {
    const config: TariffConfig = { ...CAR, fractionMinutes: 0 };
    expect(() => calcularTarifa(at(9, 0), at(11, 0), config)).toThrow(TariffError);
  });

  it("rechaza una ventana nocturna vacía", () => {
    const config: TariffConfig = { ...CAR, nightStartHour: 20, nightEndHour: 20 };
    expect(() => calcularTarifa(at(9, 0), at(11, 0), config)).toThrow(TariffError);
  });
});

describe("motor de tarifas · estrategias", () => {
  it("resuelve la estrategia a partir del modo configurado", () => {
    expect(resolveStrategy("HOUR")).toBeInstanceOf(HourlyBilling);
    expect(resolveStrategy("FRACTION")).toBeInstanceOf(FractionBilling);
  });

  it("la estrategia por fracción usa la fracción configurada", () => {
    const strategy = new FractionBilling();
    expect(strategy.unitMinutes({ ...CAR, fractionMinutes: 30 })).toBe(30);
    expect(strategy.unitsFor(31, { ...CAR, fractionMinutes: 30 })).toBe(2);
  });

  it("una tarifa en cero produce un cobro en cero", () => {
    const bicycle: TariffConfig = {
      ...CAR,
      vehicleType: "BICYCLE",
      graceMinutes: 0,
      dayRate: 0,
      nightRate: 0,
    };
    const result = calcularTarifa(at(9, 0), at(12, 0), bicycle);
    expect(result.total).toBe(0);
    expect(result.segments[0].units).toBe(12);
  });
});
