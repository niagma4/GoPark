import { describe, expect, it } from "vitest";
import { assertValidPlate, isValidPlate, normalizePlate, PlateError } from "@/lib/placa";

describe("normalización de placas", () => {
  it("pasa a mayúsculas y elimina separadores", () => {
    expect(normalizePlate("abc-123")).toBe("ABC123");
    expect(normalizePlate(" xyz 12d ")).toBe("XYZ12D");
  });

  it("devuelve cadena vacía si no hay caracteres válidos", () => {
    expect(normalizePlate("---")).toBe("");
  });
});

describe("validación por tipo de vehículo", () => {
  it("acepta placas de carro con el patrón AAA123", () => {
    expect(isValidPlate("ABC123", "CAR")).toBe(true);
    expect(isValidPlate("abc-123", "CAR")).toBe(true);
  });

  it("rechaza placas de carro con letra final", () => {
    expect(isValidPlate("ABC12D", "CAR")).toBe(false);
  });

  it("acepta placas de moto con el patrón AAA12D", () => {
    expect(isValidPlate("XYZ12D", "MOTORCYCLE")).toBe(true);
    expect(isValidPlate("XYZ123", "MOTORCYCLE")).toBe(true);
  });

  it("rechaza placas de moto con tres dígitos y letra de más", () => {
    expect(isValidPlate("XYZ1234", "MOTORCYCLE")).toBe(false);
  });

  it("acepta identificadores libres para bicicletas", () => {
    expect(isValidPlate("BICI-01", "BICYCLE")).toBe(true);
  });
});

describe("assertValidPlate", () => {
  it("devuelve la placa normalizada", () => {
    expect(assertValidPlate("abc-123", "CAR")).toBe("ABC123");
  });

  it("lanza PlateError cuando la placa está vacía", () => {
    expect(() => assertValidPlate("   ", "CAR")).toThrow(PlateError);
  });

  it("lanza PlateError cuando el patrón no corresponde", () => {
    expect(() => assertValidPlate("A1", "CAR")).toThrow(PlateError);
  });
});
