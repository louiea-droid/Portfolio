import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import process from 'node:process'
import { readFileSync } from 'node:fs'

// Link previews need an absolute og:image. On Vercel the build knows the site's production
// address (a system env var), so /og.png becomes https://<that address>/og.png there.
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL
const absoluteOg = {
  name: 'absolute-og-image',
  transformIndexHtml: (html) => (site ? html.replace('content="/og.png"', `content="https://${site}/og.png"`) : html),
}

// The hero photo is the largest thing on screen, but the browser would only find it once React
// renders. A tiny inline script preloads the one this visit will show (mode.js rules: ?v= first, then
// the saved choice): the cut-out on the classic site, the framed photo on the game's title screen.
// Read from content.json at build time, so a new photo from the admin is preloaded too.
const photo = JSON.parse(readFileSync('src/content.json', 'utf8')).profile.photo
const preloadPhoto = {
  name: 'preload-hero-photo',
  transformIndexHtml: (html, ctx) => ctx.path.includes('admin') ? html : {
    html,
    tags: [{ tag: 'script', injectTo: 'head-prepend', children: `(function(){var q=new URLSearchParams(location.search).get('v'),s;try{s=localStorage.getItem('view')}catch(e){}var g=/^(game|folder|3d)$/.test(q)||(!/^(classic|2d)$/.test(q)&&s==='folder');var l=document.createElement('link');l.rel='preload';l.as='image';l.fetchPriority='high';l.href=g?${JSON.stringify(photo.src)}:${JSON.stringify(photo.cutout ?? photo.src)};document.head.appendChild(l)})()` }],
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), absoluteOg, preloadPhoto],
  // The lazy 3D chunk (three) loads after first paint.
  build: {
    chunkSizeWarningLimit: 1000,
    // The admin (/admin/) is its own page and bundle; visitors never load it.
    rollupOptions: { input: { main: 'index.html', admin: 'admin/index.html' } },
  },
})
