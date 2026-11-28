export type Complex = {
  re: number;
  im: number;
};

export const c = (re: number, im = 0): Complex => ({ re, im });

export const ZERO = c(0);
export const ONE = c(1);
export const I = c(0, 1);

export const add = (a: Complex, b: Complex): Complex => c(a.re + b.re, a.im + b.im);
export const sub = (a: Complex, b: Complex): Complex => c(a.re - b.re, a.im - b.im);
export const neg = (a: Complex): Complex => c(-a.re, -a.im);
export const conj = (a: Complex): Complex => c(a.re, -a.im);

export const mul = (a: Complex, b: Complex): Complex =>
  c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);

export const div = (a: Complex, b: Complex): Complex => {
  const d = b.re * b.re + b.im * b.im;
  if (d === 0) return c(Number.NaN, Number.NaN);
  return c((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
};

export const scale = (a: Complex, k: number): Complex => c(a.re * k, a.im * k);

export const abs2 = (a: Complex): number => a.re * a.re + a.im * a.im;
export const abs = (a: Complex): number => Math.hypot(a.re, a.im);
export const arg = (a: Complex): number => Math.atan2(a.im, a.re);

export const fromPolar = (r: number, theta: number): Complex =>
  c(r * Math.cos(theta), r * Math.sin(theta));

export const exp = (a: Complex): Complex => {
  const er = Math.exp(a.re);
  return c(er * Math.cos(a.im), er * Math.sin(a.im));
};

export const log = (a: Complex, k = 0): Complex => {
  const r = abs(a);
  if (r === 0) return c(Number.NEGATIVE_INFINITY, Number.NaN);
  return c(Math.log(r), arg(a) + 2 * Math.PI * k);
};

export const principalLog = (a: Complex): Complex => log(a, 0);

export const pow = (a: Complex, b: Complex): Complex => exp(mul(b, principalLog(a)));

export const sin = (a: Complex): Complex => {
  const iz = mul(I, a);
  return div(sub(exp(iz), exp(neg(iz))), c(0, 2));
};

export const cos = (a: Complex): Complex => {
  const iz = mul(I, a);
  return div(add(exp(iz), exp(neg(iz))), c(2, 0));
};

export const sqrt = (a: Complex): Complex => {
  const r = abs(a);
  if (r === 0) return c(0);
  const theta = arg(a) / 2;
  return fromPolar(Math.sqrt(r), theta);
};

export const nthRoots = (a: Complex, n: number): Complex[] => {
  if (!Number.isInteger(n) || n < 1) return [];
  const r = abs(a);
  const theta = arg(a);
  if (r === 0) return Array.from({ length: n }, () => c(0));
  return Array.from({ length: n }, (_, k) =>
    fromPolar(Math.pow(r, 1 / n), (theta + 2 * Math.PI * k) / n),
  );
};

export const isFiniteComplex = (a: Complex): boolean =>
  Number.isFinite(a.re) && Number.isFinite(a.im);

export const equals = (a: Complex, b: Complex, eps = 1e-9): boolean =>
  Math.abs(a.re - b.re) <= eps && Math.abs(a.im - b.im) <= eps;

export const formatNumber = (x: number, digits = 2): string => {
  if (Number.isNaN(x)) return "NaN";
  if (!Number.isFinite(x)) return x > 0 ? "∞" : "−∞";
  if (Math.abs(x) < 1e-10) return "0";
  const rounded = Number(x.toFixed(digits));
  return String(rounded);
};

export const formatComplex = (z: Complex, digits = 2): string => {
  if (Number.isNaN(z.re) || Number.isNaN(z.im)) return "未定义";
  if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) return "∞";
  const re = formatNumber(z.re, digits);
  const im = formatNumber(Math.abs(z.im), digits);
  if (Math.abs(z.im) < 1e-10) return re;
  if (Math.abs(z.re) < 1e-10) return `${z.im < 0 ? "−" : ""}${im}i`;
  return `${re} ${z.im < 0 ? "−" : "+"} ${im}i`;
};

export const formatPolar = (z: Complex, digits = 2): string => {
  const r = abs(z);
  if (r === 0) return "r = 0，辐角未定义";
  const theta = arg(z);
  return `r = ${formatNumber(r, digits)}，θ = ${formatNumber(theta, digits)} rad`;
};
