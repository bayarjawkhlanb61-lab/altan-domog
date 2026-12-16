export function appUrl(path, origin = window.location.origin, baseUrl = import.meta.env.BASE_URL) {
  const target = new URL(path, origin);
  if (target.origin !== new URL(origin).origin) return target.toString();

  const basePath = new URL(baseUrl, origin).pathname.replace(/\/?$/, '/');
  if (target.pathname.startsWith(basePath)) return target.toString();

  const routePath = target.pathname.replace(/^\/+/, '');
  return new URL(`${basePath}${routePath}${target.search}${target.hash}`, origin).toString();
}