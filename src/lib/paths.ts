export const base = import.meta.env.BASE_URL;

export function withBase(path = "/"): string {
  if (/^(?:[a-z]+:)?\/\//i.test(path)) return path;
  if (path.startsWith("#")) return path;

  const prefix = base.endsWith("/") ? base : `${base}/`;
  const clean = path.replace(/^\/+/, "");
  return `${prefix}${clean}`;
}

export function canonical(path = "/"): string {
  const origin = import.meta.env.SITE || "https://exsune.github.io";
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  const alreadyBased = normalizedBase !== "/" && path.startsWith(normalizedBase);
  return new URL(alreadyBased ? path : withBase(path), origin).toString();
}
