export function newsHref(item: { href?: string | null; slug: string }) {
  const href = item.href?.trim() || "";
  const fallback = "/news/" + encodeURIComponent(item.slug);
  if (!href || /[\\\u0000-\u001f\u007f]/.test(href)) return fallback;
  if (/^\/(?!\/)/.test(href)) return href;
  if (!/^https:\/\//i.test(href)) return fallback;
  try {
    const url = new URL(href);
    return url.username || url.password ? fallback : url.href;
  } catch {
    return fallback;
  }
}
