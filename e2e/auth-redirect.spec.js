import { test, expect } from '@playwright/test'

// Caso de uso crítico: nadie debería poder ver el dashboard (y los gastos
// de otra persona) sin haber iniciado sesión. Esto protege la ruta privada
// definida en App.jsx (<PrivateRoute>).
test.describe('Acceso sin autenticación', () => {
  test('un usuario no autenticado que intenta acceder a / es redirigido al login', async ({ page }) => {
    await page.goto('/')

    // PrivateRoute (App.jsx) debe redirigir a /auth cuando no hay sesión.
    await expect(page).toHaveURL(/\/auth$/)

    // La pantalla de login/registro debe estar visible, con sus campos
    // principales, confirmando que no se ve ningún dato del dashboard.
    await expect(page.getByTestId('input-email')).toBeVisible()
    await expect(page.getByTestId('input-password')).toBeVisible()
    await expect(page.getByTestId('dashboard-page')).toHaveCount(0)
  })

  test('intentar entrar directamente por URL también redirige al login', async ({ page }) => {
    // Aunque no haya un router con rutas anidadas para /dashboard en esta
    // versión de la app, cualquier ruta desconocida o protegida sin sesión
    // termina en /auth (ver la ruta catch-all "*" -> "/" -> PrivateRoute).
    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/auth$/)
  })
})
