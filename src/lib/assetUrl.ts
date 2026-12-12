export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  if (path.startsWith(base)) return path;
  const clean = path.startsWith('/') ? path.slice(1) : path;
  return `${base}${clean}`;
}
