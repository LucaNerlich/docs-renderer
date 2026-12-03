/**
 * Redirect inventory for the docs-renderer demo site.
 *
 * Shape matches lucanerlich.com `redirects.ts`:
 * `{ from: string | string[]; to: string }[]`
 *
 * The build validates these against canonical page routes (duplicate `from`,
 * shadowing, missing targets, cycles) and emits `dist/nginx-redirects.conf`
 * for Coolify/nginx `return 301`. HTML meta-refresh stubs are not the
 * production path — prefer real HTTP 301s.
 *
 * When migrating lucanerlich.com, replace this list with that site's
 * inventory (or generate a twin file from it). Do not hand-maintain a
 * separate ad-hoc nginx map.
 */
import type { RedirectEntry } from './plugins/redirects.ts'

const entries: RedirectEntry[] = [
  // Filesystem path abandoned after slug override on demos/08-slug-example.md
  { from: '/demos/08-slug-example/', to: '/examples/custom-slug/' },

  // Array form: multiple legacy URLs → one canonical page
  {
    from: ['/legacy/slug-demo/', '/old/examples/custom-slug/'],
    to: '/examples/custom-slug/',
  },
]

export const redirects: RedirectEntry[] = entries
