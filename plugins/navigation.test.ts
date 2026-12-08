import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { breadcrumbFor, buildNavigation, navTitlesByRoute } from './docs.ts'

type Pages = Parameters<typeof buildNavigation>[0]
type Folders = Parameters<typeof buildNavigation>[1]

function page(
  rel: string,
  title: string,
  extra: Partial<Pages[number]['raw']> = {},
): Pages[number] {
  const segments = rel.replace(/\.md$/, '').split('/')
  const isIndex = segments.at(-1) === 'index'
  const folderSegments = segments.slice(0, -1)
  const route = isIndex
    ? folderSegments.length > 0
      ? `/${folderSegments.join('/')}`
      : '/'
    : `/${segments.join('/')}`
  return {
    raw: {
      absPath: `/docs/${rel}`,
      rel,
      route,
      segments,
      folderSegments,
      isIndex,
      title,
      description: '',
      order: 1000,
      draft: false,
      hidden: false,
      searchable: true,
      body: '',
      markdown: '',
      anchors: [],
      ...extra,
    },
    html: '',
    headings: [],
    chunks: [],
    description: '',
  }
}

describe('buildNavigation', () => {
  it('turns a folder with only an index page into a page link', () => {
    const pages = [
      page('api/index.md', 'API'),
      page('api/auth.md', 'Auth'),
      page('faq/index.md', 'Questions'),
      page('guides/index.md', 'Summary'),
    ]
    const folders: Folders = new Map([['guides', { title: 'Guides', color: '#f00' }]])

    assert.deepEqual(buildNavigation(pages, folders, { title: 'Site', description: '' }), [
      {
        type: 'folder',
        id: 'folder:api',
        title: 'Api',
        route: '/api',
        children: [{ type: 'page', id: 'page:/api/auth', title: 'Auth', route: '/api/auth' }],
      },
      // No config title: falls back to the index page title.
      { type: 'page', id: 'page:/faq', title: 'Questions', route: '/faq' },
      // Config title wins over the index page title; folder color carries over.
      { type: 'page', id: 'page:/guides', title: 'Guides', route: '/guides', color: '#f00' },
    ])
  })
})

describe('breadcrumbFor', () => {
  const site = { title: 'Site', description: '' }
  const pages = [
    page('customers/index.md', 'Overview'),
    page('customers/santander/index.md', 'Summary'),
    page('customers/santander/notes.md', 'Meeting Notes'),
    page('customers/ligthhouse/index.md', 'Agentic Marketing Lighthouse'),
    page('guides/index.md', 'Summary'),
    page('old-notes/index.md', 'Summary', { hidden: true }),
  ]
  const folders: Folders = new Map([
    ['customers', { title: 'Customers' }],
    ['customers/santander', { color: '#f00' }],
    ['guides', { title: 'User Guides' }],
  ])
  const routeMap = new Map<string, string>()
  for (const { raw } of pages) {
    routeMap.set(raw.rel.replace(/\.md$/, ''), raw.route)
    if (raw.isIndex) routeMap.set(raw.folderSegments.join('/'), raw.route)
  }
  const navTitles = navTitlesByRoute(buildNavigation(pages, folders, site))
  const crumbs = (rel: string) => {
    const target = pages.find(({ raw }) => raw.rel === rel)!
    return breadcrumbFor(target.raw, folders, routeMap, site, navTitles)
  }
  const lastCrumb = (rel: string) => crumbs(rel).at(-1)?.title

  it('titles a folder index page with its sidebar folder label', () => {
    assert.deepEqual(crumbs('customers/santander/index.md'), [
      { title: 'Site', route: '/' },
      { title: 'Customers', route: '/customers' },
      // Config without a title: humanized folder name, as in the sidebar.
      { title: 'Santander' },
    ])
    assert.equal(lastCrumb('customers/index.md'), 'Customers')
  })

  it('titles a single-index folder with its sidebar page link label', () => {
    assert.equal(lastCrumb('guides/index.md'), 'User Guides')
    // No config title: the page title, not the (misspelled) folder slug.
    assert.equal(lastCrumb('customers/ligthhouse/index.md'), 'Agentic Marketing Lighthouse')
  })

  it('falls back to the folder title for hidden index pages', () => {
    assert.deepEqual(crumbs('old-notes/index.md'), [
      { title: 'Site', route: '/' },
      { title: 'Old notes' },
    ])
  })

  it('keeps the page title for non-index pages', () => {
    assert.deepEqual(crumbs('customers/santander/notes.md'), [
      { title: 'Site', route: '/' },
      { title: 'Customers', route: '/customers' },
      { title: 'Santander', route: '/customers/santander' },
      { title: 'Meeting Notes' },
    ])
  })
})
