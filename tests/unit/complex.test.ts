import { describe, expect, it } from "vitest";
import {
  abs,
  add,
  arg,
  c,
  cos,
  div,
  formatComplex,
  formatPolar,
  fromPolar,
  mul,
  nthRoots,
  principalLog,
  sin,
  sub,
  type Complex,
} from "../../src/lib/complex";
import { functionPresets } from "../../src/lib/functions";

describe("complex arithmetic", () => {
  it("adds and subtracts", () => {
    expect(add(c(1, 2), c(3, -1))).toEqual(c(4, 1));
    expect(sub(c(1, 2), c(3, -1))).toEqual(c(-2, 3));
  });

  it("multiplies with i^2 = -1", () => {
    expect(mul(c(0, 1), c(0, 1))).toEqual(c(-1, 0));
    expect(mul(c(1, 2), c(3, 4))).toEqual(c(-5, 10));
  });

  it("divides", () => {
    expect(div(c(1, 2), c(3, 4))).toEqual(c(0.44, 0.08));
  });

  it("returns NaN for division by zero", () => {
    const result = div(c(1, 2), c(0, 0));
    expect(Number.isNaN(result.re)).toBe(true);
    expect(Number.isNaN(result.im)).toBe(true);
  });

  it("computes modulus and argument", () => {
    expect(abs(c(3, 4))).toBe(5);
    expect(arg(c(0, 1))).toBeCloseTo(Math.PI / 2);
    expect(arg(c(-1, 0))).toBeCloseTo(Math.PI);
  });

  it("round-trips polar form", () => {
    const z = fromPolar(2, Math.PI / 3);
    expect(z.re).toBeCloseTo(1);
    expect(z.im).toBeCloseTo(Math.sqrt(3));
  });
});

describe("roots and logs", () => {
  it("returns n roots that reconstruct z^n", () => {
    const z = c(1, 0);
    const roots = nthRoots(z, 5);
    expect(roots).toHaveLength(5);
    for (const root of roots) {
      const power = Array.from({ length: 5 }).reduce<Complex>(
        (acc) => mul(acc, root),
        c(1, 0),
      );
      expect(power.re).toBeCloseTo(1);
      expect(power.im).toBeCloseTo(0);
    }
  });

  it("principal log has argument in (-pi, pi]", () => {
    const value = principalLog(c(0, -1));
    expect(value.re).toBeCloseTo(0);
    expect(value.im).toBeCloseTo(-Math.PI / 2);
  });
});

describe("elementary functions", () => {
  it("computes sin and cos at real and imaginary points", () => {
    expect(sin(c(0, 0)).re).toBeCloseTo(0);
    expect(sin(c(0, 0)).im).toBeCloseTo(0);
    expect(cos(c(0, 0)).re).toBeCloseTo(1);
    expect(sin(c(0, 0)).im).toBeCloseTo(0);
    expect(sin(c(0, 1)).re).toBeCloseTo(0);
    expect(sin(c(0, 1)).im).toBeCloseTo(Math.sinh(1));
  });
});

describe("function presets", () => {
  it("maps z^2 and its derivative", () => {
    const preset = functionPresets.z2;
    const value = preset.map(c(1, 1));
    expect(value.re).toBeCloseTo(0);
    expect(value.im).toBeCloseTo(2);
    const derivative = preset.derivative?.(c(1, 1));
    expect(derivative?.re).toBeCloseTo(2);
    expect(derivative?.im).toBeCloseTo(2);
  });

  it("maps the Möbius preset at zero", () => {
    const value = functionPresets.mobius.map(c(0, 0));
    expect(value.re).toBeCloseTo(-1);
    expect(value.im).toBeCloseTo(0);
  });

  it("marks conjugation and |z|^2 as non-analytic", () => {
    expect(functionPresets.conj.analytic).toBe(false);
    expect(functionPresets.mod2.analytic).toBe(false);
  });
});

describe("formatting", () => {
  it("formats real, imaginary and mixed values", () => {
    expect(formatComplex(c(2, 0))).toBe("2");
    expect(formatComplex(c(0, -3))).toBe("−3i");
    expect(formatComplex(c(1, -2))).toBe("1 − 2i");
  });

  it("formats polar values", () => {
    expect(formatPolar(c(1, 0))).toContain("r = 1");
    expect(formatPolar(c(0, 0))).toContain("辐角未定义");
  });
});
