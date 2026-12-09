import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './styles/tokens.css'
import './index.css'
import './styles/app.css'
import './styles/markdown.css'
// Generated from `theme:` in docs/config.yaml; keep last so overrides win.
import 'virtual:docs-theme.css'
import App from './App.tsx'
import { normalizePath } from './lib/path'

const container = document.getElementById('root')

if (!container) {
  throw new Error('Root element not found')
}

const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

if (container.hasChildNodes()) {
  const prerenderedRoute = document.documentElement.dataset.route
  if (prerenderedRoute && normalizePath(prerenderedRoute) !== normalizePath(window.location.pathname)) {
    // The static host served a page for a different route (for example, a 404
    // fallback). Rendering this tree fresh avoids a hydration mismatch.
    container.replaceChildren()
    createRoot(container).render(app)
  } else {
    hydrateRoot(container, app)
  }
} else {
  createRoot(container).render(app)
}
