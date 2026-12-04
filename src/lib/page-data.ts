import type { DocsPage } from './content'
import { pageDataFileName } from '../../plugins/page-data-path.ts'

export { pageDataFileName }
export const PAGE_DATA_SCRIPT_ID = 'docs-page-data'

/** Browser href for a route's page payload. */
export function pageDataHref(route: string): string {
  const base = import.meta.env.BASE_URL || '/'
  return `${base}${pageDataFileName(route)}`.replace(/\/{2,}/g, '/')
}

export function readBootstrappedPage(): DocsPage | null {
  if (typeof document === 'undefined') return null
  const element = document.getElementById(PAGE_DATA_SCRIPT_ID)
  if (!element?.textContent) return null

  try {
    const data = JSON.parse(element.textContent) as DocsPage
    if (!data || typeof data.route !== 'string' || typeof data.html !== 'string') {
      return null
    }
    return data
  } catch {
    return null
  }
}

export async function fetchPageData(route: string): Promise<DocsPage | null> {
  const response = await fetch(pageDataHref(route))
  if (!response.ok) return null
  return (await response.json()) as DocsPage
}
