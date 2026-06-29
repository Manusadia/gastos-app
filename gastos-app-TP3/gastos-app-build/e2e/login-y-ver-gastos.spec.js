import { test, expect } from '@playwright/test'

// ID de usuario fijo reutilizado entre los mocks de Auth y de la base de
// datos, para que el filtro `eq('user_id', user.id)` de Dashboard.jsx
// "encuentre" los gastos mockeados como lo haría con un usuario real.
const FAKE_USER_ID = '11111111-1111-1111-1111-111111111111'

// Respuesta del endpoint REST público de GoTrue (el servicio de Auth que usa
// Supabase) para un login exitoso. Mockeamos el contrato HTTP documentado
// de la API, no funciones internas de @supabase/supabase-js, así el test
// sigue siendo válido aunque cambie la versión de la librería.
function mockGoTrueTokenResponse() {
  const ahoraEnSegundos = Math.floor(Date.now() / 1000)
  return {
    access_token: 'fake-access-token-para-e2e',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: ahoraEnSegundos + 3600,
    refresh_token: 'fake-refresh-token-para-e2e',
    user: {
      id: FAKE_USER_ID,
      aud: 'authenticated',
      role: 'authenticated',
      email: 'test@example.com',
      email_confirmed_at: '2024-01-01T00:00:00.000Z',
      phone: '',
      confirmed_at: '2024-01-01T00:00:00.000Z',
      last_sign_in_at: '2024-01-01T00:00:00.000Z',
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: {},
      identities: [],
      created_at: '2024-01-01T00:00:00.000Z',
      updated_at: '2024-01-01T00:00:00.000Z',
    },
  }
}

test.describe('Login y visualización de gastos (flujo principal)', () => {
  test('un usuario puede iniciar sesión y ver los gastos que ya tiene registrados', async ({ page }) => {
    // 1) Mockeamos las 3 llamadas de red que dispara este flujo, en vez de
    //    depender de un proyecto Supabase real (esto hace el test rápido,
    //    determinístico y ejecutable en cualquier entorno de CI sin
    //    secretos ni base de datos compartida).
    await page.route('**/auth/v1/token**', async (route) => {
      await route.fulfill({ json: mockGoTrueTokenResponse() })
    })

    await page.route('**/rest/v1/gastos**', async (route) => {
      await route.fulfill({
        json: [
          {
            id: 'g1',
            user_id: FAKE_USER_ID,
            descripcion: 'Supermercado del mes',
            monto: 1500.5,
            categoria: 'Comida',
            fecha: '2026-06-10',
            created_at: '2026-06-10T12:00:00.000Z',
          },
        ],
      })
    })

    await page.route('**/rest/v1/perfiles**', async (route) => {
      await route.fulfill({ json: { id: FAKE_USER_ID, nombre: 'Usuario de Prueba' } })
    })

    // 2) Sin sesión, arranca en /auth (mismo comportamiento que el otro
    //    test E2E; lo re-verificamos para tener el flujo completo en uno).
    await page.goto('/')
    await expect(page).toHaveURL(/\/auth$/)

    // 3) Completa el login.
    await page.getByTestId('input-email').fill('test@example.com')
    await page.getByTestId('input-password').fill('password123')
    await page.getByTestId('btn-submit-auth').click()

    // 4) Tras el login, PublicRoute deja de bloquear /auth y el usuario
    //    cae en el Dashboard (ruta "/").
    await expect(page).toHaveURL('http://localhost:4173/')
    await expect(page.getByTestId('dashboard-page')).toBeVisible()

    // 5) El gasto devuelto por la API mockeada se ve en la lista.
    await expect(page.getByTestId('gasto-descripcion')).toHaveText('Supermercado del mes')
    await expect(page.getByTestId('stats-cards')).toBeVisible()
  })
})
