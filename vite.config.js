import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import process from 'node:process'

// Link previews need an absolute og:image. On Vercel the build knows the site's production
// address (a system env var), so /og.png becomes https://<that address>/og.png there.
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL
const absoluteOg = {
  name: 'absolute-og-image',
  transformIndexHtml: (html) => (site ? html.replace('content="/og.png"', `content="https://${site}/og.png"`) : html),
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), absoluteOg],
  // The lazy 3D chunk (three) loads after first paint.
  build: {
    chunkSizeWarningLimit: 1000,
    // The admin (/admin/) is its own page and bundle; visitors never load it.
    rollupOptions: { input: { main: 'index.html', admin: 'admin/index.html' } },
  },
})
