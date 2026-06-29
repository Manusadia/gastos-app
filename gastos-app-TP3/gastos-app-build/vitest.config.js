import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Configuración de Vitest separada de vite.config.js para no mezclar
// configuración de testing con la de build/producción.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.js',
    css: true,
    // Los tests E2E (Playwright) viven en /e2e y se ejecutan con su propio
    // runner; Vitest no debe intentar recolectarlos.
    exclude: ['node_modules', 'dist', 'e2e'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/lib/**', 'src/components/**', 'src/context/**', 'src/pages/**'],
      exclude: ['src/lib/supabase.js', 'src/main.jsx', 'src/test/**'],
    },
  },
})
