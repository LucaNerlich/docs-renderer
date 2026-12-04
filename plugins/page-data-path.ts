/** Dist path for a route's lazy page payload (no leading slash). */
export function pageDataFileName(route: string): string {
  const slug = route === '/' ? 'index' : route.replace(/^\/+|\/+$/g, '')
  return `_page-data/${slug}.json`
}
