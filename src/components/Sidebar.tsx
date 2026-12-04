import { useEffect, useState } from 'react'
import type { NavNode } from '../lib/content'
import { ancestorFolderIds } from '../lib/nav'
import { ChevronIcon, CloseIcon } from './Icons'

const STORAGE_KEY = 'docs-collapsed-folders'

interface SidebarProps {
  nav: NavNode[]
  currentRoute: string
  open: boolean
  onClose: () => void
}

/**
 * Collapse every folder except ancestors of the current route.
 * Keeps prerendered HTML small (full nav was ~50KB+ duplicated per page).
 */
function collapsedExceptAncestors(nav: NavNode[], currentRoute: string): Set<string> {
  const active = new Set(ancestorFolderIds(nav, currentRoute))
  const collapsed = new Set<string>()

  const walk = (nodes: NavNode[]) => {
    for (const node of nodes) {
      if (node.type !== 'folder') continue
      if (!active.has(node.id)) collapsed.add(node.id)
      walk(node.children)
    }
  }

  walk(nav)
  return collapsed
}

export default function Sidebar({ nav, currentRoute, open, onClose }: SidebarProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() =>
    collapsedExceptAncestors(nav, currentRoute),
  )
  const activeFolders = new Set(ancestorFolderIds(nav, currentRoute))

  useEffect(() => {
    const next = collapsedExceptAncestors(nav, currentRoute)
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed: unknown = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          for (const id of parsed) {
            if (typeof id === 'string') next.add(id)
          }
        }
      }
    } catch {
      // Ignore malformed or unavailable storage.
    }

    for (const id of ancestorFolderIds(nav, currentRoute)) {
      next.delete(id)
    }
    // Initial SSR/client render already expands only the active path; this
    // effect layers the user's stored collapse preferences after hydration.
    setCollapsed(next)
  }, [nav, currentRoute])

  const toggleFolder = (id: string) => {
    setCollapsed((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]))
      } catch {
        // Ignore unavailable storage.
      }
      return next
    })
  }

  return (
    <>
      <button
        type="button"
        className={`sidebar-scrim${open ? ' is-open' : ''}`}
        aria-label="Close navigation"
        aria-hidden={!open}
        tabIndex={-1}
        onClick={onClose}
      />
      <aside className={`sidebar${open ? ' is-open' : ''}`} aria-label="Documentation navigation">
        <div className="sidebar-mobile-header">
          <span>Navigation</span>
          <button type="button" className="icon-button" aria-label="Close navigation" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        <nav className="sidebar-nav">
          {nav.length === 0 ? (
            <p className="sidebar-empty">No pages yet.</p>
          ) : (
            <ul className="nav-list nav-list-root">
              {nav.map((node) => (
                <NavNodeView
                  key={node.id}
                  node={node}
                  currentRoute={currentRoute}
                  activeFolders={activeFolders}
                  collapsed={collapsed}
                  onToggle={toggleFolder}
                  onNavigate={onClose}
                />
              ))}
            </ul>
          )}
        </nav>
      </aside>
    </>
  )
}

interface NavNodeViewProps {
  node: NavNode
  currentRoute: string
  activeFolders: Set<string>
  collapsed: Set<string>
  onToggle: (id: string) => void
  onNavigate: () => void
}

function NavNodeView({
  node,
  currentRoute,
  activeFolders,
  collapsed,
  onToggle,
  onNavigate,
}: NavNodeViewProps) {
  if (node.type === 'page') {
    const active = node.route === currentRoute
    return (
      <li className="nav-item">
        <a
          className={`nav-link${active ? ' is-active' : ''}`}
          href={node.route}
          aria-current={active ? 'page' : undefined}
          onClick={onNavigate}
        >
          {node.title}
        </a>
      </li>
    )
  }

  const expanded = !collapsed.has(node.id)
  const active = activeFolders.has(node.id)

  return (
    <li className="nav-item">
      <button
        type="button"
        className={`nav-folder${active ? ' is-active' : ''}`}
        aria-expanded={expanded}
        onClick={() => onToggle(node.id)}
      >
        <ChevronIcon className={`nav-chevron${expanded ? ' is-expanded' : ''}`} />
        <span>{node.title}</span>
      </button>
      {expanded && (
        <ul className="nav-list">
          {node.children.map((child) => (
            <NavNodeView
              key={child.id}
              node={child}
              currentRoute={currentRoute}
              activeFolders={activeFolders}
              collapsed={collapsed}
              onToggle={onToggle}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
      )}
    </li>
  )
}
