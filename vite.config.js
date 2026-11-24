import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // The lazy 3D chunk (three + R3F) is ~930 kB raw / ~250 kB gzip and loads after first paint.
  build: { chunkSizeWarningLimit: 1000 },
})
