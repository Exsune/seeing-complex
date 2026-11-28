import {
  abs2,
  add,
  c,
  conj,
  cos,
  div,
  exp,
  mul,
  neg,
  ONE,
  sin,
  sub,
  type Complex,
} from "./complex";

export type FunctionKey = "z2" | "inv" | "exp" | "sin" | "mobius" | "conj" | "mod2" | "x2iy2";

export type FunctionPreset = {
  key: FunctionKey;
  label: string;
  formula: string;
  analytic: boolean;
  map: (z: Complex) => Complex;
  derivative?: (z: Complex) => Complex;
};

export const functionPresets: Record<FunctionKey, FunctionPreset> = {
  z2: {
    key: "z2",
    label: "z²",
    formula: "f(z)=z²",
    analytic: true,
    map: (z) => mul(z, z),
    derivative: (z) => mul(c(2), z),
  },
  inv: {
    key: "inv",
    label: "1/z",
    formula: "f(z)=1/z",
    analytic: true,
    map: (z) => div(ONE, z),
    derivative: (z) => neg(div(ONE, mul(z, z))),
  },
  exp: {
    key: "exp",
    label: "eᶻ",
    formula: "f(z)=eᶻ",
    analytic: true,
    map: (z) => exp(z),
    derivative: (z) => exp(z),
  },
  sin: {
    key: "sin",
    label: "sin z",
    formula: "f(z)=sin z",
    analytic: true,
    map: (z) => sin(z),
    derivative: (z) => cos(z),
  },
  mobius: {
    key: "mobius",
    label: "(z−1)/(z+1)",
    formula: "f(z)=(z−1)/(z+1)",
    analytic: true,
    map: (z) => div(sub(z, ONE), add(z, ONE)),
    derivative: (z) => div(c(2), mul(add(z, ONE), add(z, ONE))),
  },
  conj: {
    key: "conj",
    label: "z̄",
    formula: "f(z)=z̄",
    analytic: false,
    map: (z) => conj(z),
  },
  mod2: {
    key: "mod2",
    label: "|z|²",
    formula: "f(z)=|z|²",
    analytic: false,
    map: (z) => c(abs2(z), 0),
  },
  x2iy2: {
    key: "x2iy2",
    label: "x² + iy²",
    formula: "f(z)=x²+iy²",
    analytic: false,
    map: (z) => c(z.re * z.re, z.im * z.im),
  },
};

export const functionKeys = Object.keys(functionPresets) as FunctionKey[];

export const landscapePresets: FunctionKey[] = ["z2", "inv", "exp", "sin", "mobius"];
