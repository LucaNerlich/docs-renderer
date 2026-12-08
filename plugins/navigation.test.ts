import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { breadcrumbFor, buildNavigation } from './docs.ts'

type Pages = Parameters<typeof buildNavigation>[0]
type Folders = Parameters<typeof buildNavigation>[1]

function page(rel: string, title: string): Pages[number] {
  const segments = rel.replace(/\.md$/, '').split('/')
  const isIndex = segments.at(-1) === 'index'
  const folderSegments = segments.slice(0, -1)
  const route = `/${(isIndex ? folderSegments : segments).join('/')}/`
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
      anchors: [],
    },
    html: '',
    headings: [],
    chunks: [],
    breadcrumb: [],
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
        route: '/api/',
        children: [{ type: 'page', id: 'page:/api/auth/', title: 'Auth', route: '/api/auth/' }],
      },
      // No config title: falls back to the index page title.
      { type: 'page', id: 'page:/faq/', title: 'Questions', route: '/faq/' },
      // Config title wins over the index page title; folder color carries over.
      { type: 'page', id: 'page:/guides/', title: 'Guides', route: '/guides/', color: '#f00' },
    ])
  })
})

describe('breadcrumbFor', () => {
  const site = { title: 'Site', description: '' }
  const folders: Folders = new Map([
    ['customers', { title: 'Customers' }],
    ['customers/santander', { color: '#f00' }],
    ['guides', { title: 'User Guides' }],
  ])
  const routeMap = new Map([
    ['customers', '/customers/'],
    ['customers/santander', '/customers/santander/'],
    ['guides', '/guides/'],
  ])
  const crumbs = (rel: string, title: string) =>
    breadcrumbFor(page(rel, title).raw, folders, routeMap, site)

  it('titles a folder index page after the folder config title', () => {
    assert.deepEqual(crumbs('guides/index.md', 'Summary'), [
      { title: 'Site', route: '/' },
      { title: 'User Guides' },
    ])
  })

  it('falls back to the humanized folder name when the config has no title', () => {
    assert.deepEqual(crumbs('customers/santander/index.md', 'Summary'), [
      { title: 'Site', route: '/' },
      { title: 'Customers', route: '/customers/' },
      { title: 'Santander' },
    ])
  })

  it('keeps the page title for non-index pages', () => {
    assert.deepEqual(crumbs('customers/santander/notes.md', 'Meeting Notes'), [
      { title: 'Site', route: '/' },
      { title: 'Customers', route: '/customers/' },
      { title: 'Santander', route: '/customers/santander/' },
      { title: 'Meeting Notes' },
    ])
  })
})
