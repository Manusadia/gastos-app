import { defineConfig, devices } from '@playwright/test'

// URL y key falsas usadas SOLO para que la app pueda inicializar el cliente
// de Supabase durante los tests E2E. No apuntan a un proyecto real: las
// llamadas de red que importan se interceptan y mockean desde cada test
// (ver e2e/login-y-ver-gastos.spec.js). El test de redirección ni siquiera
// necesita que estas llamadas funcionen, porque ocurre antes de cualquier
// fetch real.
const ENV_E2E = {
  VITE_SUPABASE_URL: 'https://ci-test.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'test-anon-key-e2e',
}

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'html',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  // Playwright levanta automáticamente un build de producción + preview
  // server antes de correr los tests, y lo apaga al terminar. Así los
  // tests E2E corren contra un bundle real (no contra el servidor de
  // desarrollo de Vite), de forma consistente en CI y en local.
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
    env: ENV_E2E,
  },
})
