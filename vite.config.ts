import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Version 1 has its own server; editing it must not reload this one.
  server: { watch: { ignored: ['**/versions/**'] } },
})
