import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'
import { docsPlugin } from './plugins/docs.ts'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [docsPlugin(), react(), babel({ presets: [reactCompilerPreset()] })],
  ssr: {
    noExternal: ['@adobe/react-spectrum'],
  },
})
