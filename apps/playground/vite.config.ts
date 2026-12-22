import { fileURLToPath } from 'node:url'

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import { willowformsAliases } from '../../aliases.js'

const page = (name: string): string => fileURLToPath(new URL(name, import.meta.url))

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // Distribution smoke builds resolve workspace packages through package exports.
  ...(mode === 'dist' ? {} : { resolve: { alias: willowformsAliases } }),
  server: { port: 5180, strictPort: true },
  build: {
    rolldownOptions: {
      input: {
        main: page('index.html'),
        twoForms: page('two-forms.html'),
        directionHost: page('direction-host.html'),
        // `examples/` is no package, so package exports do not resolve from it.
        ...(mode === 'dist' ? {} : { submissionHost: page('submission-host.html') }),
        steps: page('steps.html'),
      },
    },
  },
}))
