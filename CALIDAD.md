# CALIDAD.md — GastosApp

> Este documento explica, con nuestras propias palabras, las decisiones que tomamos
> para garantizar la calidad de GastosApp en el marco del TP de Calidad y
> Automatización (CI/CD). No es un log generado automáticamente: lo escribimos
> nosotros y podemos defender cada decisión en la entrega oral.

## 1. Estrategia general

GastosApp es una SPA chica (React + Vite) que habla con Supabase (Auth + Postgres)
para que cada usuario registre y consulte sus propios gastos. El riesgo más
grande de un proyecto así no es que se rompa el diseño, es que:

- un usuario vea o modifique datos de otro usuario,
- un cálculo de plata (totales, filtros) esté mal y el usuario confíe en un número
  incorrecto,
- un cambio en un componente rompa el flujo de login sin que nadie lo note hasta
  que ya esté en producción.

Por eso elegimos una estrategia con tres capas, cada una pensada para atajar un
riesgo distinto:

1. **Lint** para encontrar errores de código y malas prácticas de React *antes*
   de que lleguen a un test o a producción (ver el bug real que encontramos en
   el punto 6).
2. **Tests unitarios sobre la lógica de negocio pura**, separada de los
   componentes de React. Decidimos extraer toda la lógica de cálculo
   (`src/lib/gastosUtils.js`) a funciones puras *específicamente* para poder
   testearla sin tener que mockear Supabase ni renderizar componentes. Esta
   lógica es la que calcula totales, agrupa por mes y valida montos: si se
   rompe, el usuario ve un número de plata mal, que es el peor tipo de bug
   silencioso que puede tener esta app.
3. **Un test E2E** que prueba el flujo completo a través de la UI real
   (navegador), para cubrir lo que los tests unitarios no pueden ver: que las
   piezas (routing, contexto de auth, llamadas a Supabase, componentes)
   funcionen *integradas*.

No alcanza con "tener tests": elegimos *qué* testear unitariamente (la lógica
de negocio, no los estilos ni el JSX) y *qué* testear con E2E (los flujos que
cruzan varias piezas), en vez de escribir tests al azar para llegar a un
número.

## 2. Herramientas seleccionadas

| Necesidad | Elegimos | Por qué | Alternativas que consideramos |
|---|---|---|---|
| Tests unitarios / componentes | **Vitest** + **@testing-library/react** | Ya usamos Vite para todo el proyecto, así que Vitest comparte exactamente la misma configuración de transformación de JSX/imports que el resto de la app (cero configuración duplicada). Es notablemente más rápido que Jest en este stack porque no necesita una capa de transformación aparte. | Jest: es el "default" histórico, pero para un proyecto Vite agrega una capa de configuración (babel/ts-jest) que ya no hace falta con Vitest. |
| Tests E2E | **Playwright** | Corre en CI sin depender de un navegador instalado en la máquina (lo instala el propio comando), tiene auto-espera para elementos async (clave porque nuestra app hace fetch a Supabase) y permite interceptar/mockear peticiones de red con `page.route`, que es la pieza que nos permitió no depender de un proyecto Supabase real para el E2E (ver punto 4). | Cypress: también es una opción válida y muy usada, pero su soporte de interceptación de red (`cy.intercept`) y su modelo de ejecución nos resultó menos directo para mockear la respuesta exacta de la API de Supabase Auth que necesitábamos. |
| Lint | **ESLint** (flat config) con `eslint-plugin-react` y `eslint-plugin-react-hooks` | Es el estándar de facto en proyectos React/Vite (la propia plantilla de Vite lo incluye) y el plugin de hooks detecta clases enteras de bugs de React (dependencias de `useEffect` mal puestas, hooks llamados condicionalmente) que un revisor humano se puede llegar a pasar por alto. | Probamos primero la versión más nueva de `eslint-plugin-react-hooks` (v7, con las reglas experimentales del "React Compiler"), pero nos marcaba como error un patrón estándar de fetching de datos en un `useEffect` (ver punto 6) con una explicación que no podíamos defender con seguridad en la oral. Bajamos a la v5 (estable), que solo trae las dos reglas clásicas y bien documentadas (`rules-of-hooks` y `exhaustive-deps`). |
| CI/CD | **GitHub Actions** | Es gratuito para repos como el nuestro, está integrado directo en GitHub (sin configurar un servicio externo) y tiene un flujo de CLI de Vercel bien documentado para el deploy. | No evaluamos otras alternativas (GitLab CI, CircleCI) porque el repo ya vive en GitHub y mover CI a otra plataforma no nos daba ninguna ventaja para este proyecto. |
| Deploy | **Vercel** (ya lo usábamos desde el TP2) | Vercel ya era nuestro hosting; su CLI tiene un flujo oficial para GitHub Actions (`vercel pull` → `vercel build` → `vercel deploy --prebuilt`) que respeta las variables de entorno configuradas en el dashboard de Vercel, así que no tuvimos que duplicar credenciales reales en GitHub. | — (no se evaluaron alternativas: ya era nuestro hosting elegido en el TP2). |

## 3. Tests desarrollados

### Unitarios / de componentes (Vitest) — `npm run test`

Lo que sigue es la lista completa, no solo "los mínimos 2" que pide la
consigna, porque al separar la lógica de negocio en `gastosUtils.js` cada
función quedó naturalmente testeable y nos pareció más honesto cubrirlas
todas en vez de elegir dos al azar.

**`src/lib/gastosUtils.test.js`** (lógica de negocio pura):

- `calcularTotal`: suma los montos de una lista de gastos, incluyendo el caso
  en que el monto viene como string (así llega desde el input del formulario
  antes de convertirlo) y el caso de lista vacía (debe dar `0`, no `NaN` ni
  romper).
- `calcularTotalDelMes`: suma solo los gastos que caen en el mes/año de una
  fecha de referencia (recibida como parámetro, justamente para poder
  testearla sin depender de la fecha real del día en que corre el test).
  Cubre el caso "hay gastos de varios meses, hay que filtrar bien" y el caso
  "ningún gasto es de ese mes" (debe dar `0`).
- `categoriaMasUsada`: devuelve la categoría con más repeticiones; cubre el
  caso de lista vacía devolviendo `'—'` (si no, `StatsCards` mostraría
  `undefined` en la tarjeta de "Categoría top").
- `filtrarPorCategoria`: el filtro de categoría del dashboard. Cubre "todos"
  (debe devolver la lista completa), una categoría con resultados, y una
  categoría sin ningún gasto (debe devolver `[]`, no `undefined`).
- `agruparPorMes`: agrupa los gastos por mes/año en español (el formato que
  se muestra como encabezado de cada grupo en el dashboard). Cubre el caso de
  varios meses mezclados y el caso de lista vacía.
- `validarMonto`: la regla de negocio "el monto tiene que ser un número mayor
  a 0". Cubre vacío, cero, negativo, no numérico, y un valor válido. Esta es
  la función que más nos importaba blindar: una validación de monto que
  falle permite guardar un gasto en $0 o con texto en el campo de plata.
- `obtenerCategoriasDisponibles`: arma la lista de categorías para los chips
  de filtro, con `'todos'` siempre primero y sin duplicados.

**`src/components/StatsCards.test.jsx`** (componente, no solo la función):
verifica que las 4 tarjetas de estadísticas (total, total del mes, cantidad
de gastos, categoría top) muestren los valores correctos calculados a partir
de una lista de gastos, y que no rompan el render cuando la lista está vacía
(antes de tener `categoriaMasUsada` devolviendo `'—'`, esto directamente
crasheaba con `undefined`).

**`src/components/GastoModal.test.jsx`** (componente): simula que un usuario
completa el formulario de un gasto con `@testing-library/user-event`.

- Test: monto = `0` → el input nativo lo permite escribir (el atributo
  `min="0"` del HTML permite el cero), pero la regla de negocio de
  `validarMonto` exige *mayor* a 0, así que el formulario debe mostrar el
  error y **no** debe llamar a `onSave`. Elegimos `0` (y no, por ejemplo,
  `-10`) a propósito: un valor negativo ya queda bloqueado por la validación
  nativa del navegador antes de que nuestro JS llegue a ejecutarse, y eso
  hubiera hecho que el test "pasara" sin probar realmente nuestra función.
- Test: monto válido → `onSave` se llama una sola vez, con los datos
  correctos (y el monto ya convertido a `number`, no como string), y el modal
  se cierra.
- Test: al editar un gasto existente, el formulario arranca precargado con
  sus datos.

### E2E (Playwright) — `npm run test:e2e`

**`e2e/auth-redirect.spec.js`** — *"usuario no autenticado es redirigido al
login al intentar acceder al dashboard"* (el ejemplo textual de la consigna):
verifica que entrar a `/` sin sesión activa termina en `/auth`, que se ve el
formulario de login, y que ningún elemento del dashboard llega a aparecer en
pantalla. Incluye un segundo caso entrando directamente a una URL inventada
(`/dashboard`), para confirmar que la ruta catch-all también termina
redirigiendo y no deja "colarse" a una URL no contemplada.

**`e2e/login-y-ver-gastos.spec.js`** — flujo principal "login → ver
entidades": simula un login exitoso y la carga del dashboard con gastos ya
existentes. **Mockeamos las 3 llamadas de red que dispara este flujo**
(`POST /auth/v1/token`, `GET /rest/v1/gastos`, `GET /rest/v1/perfiles`) en vez
de apuntar a un proyecto Supabase real. Esto fue una decisión deliberada, no
un atajo:

- El test corre igual de rápido y con el mismo resultado en cualquier
  máquina o runner de CI, sin necesitar una base de datos compartida ni
  credenciales reales.
- No depende de que exista un usuario de prueba real en Supabase, que
  alguien podría borrar o cuya contraseña podría cambiar sin que nos
  enteremos.
- Mockeamos el *contrato HTTP público* de las APIs (la respuesta documentada
  de GoTrue/PostgREST), no funciones internas de `@supabase/supabase-js`. Eso
  significa que el test sigue siendo válido aunque la librería cambie de
  versión, porque lo que estamos simulando es la API REST de Supabase, no
  detalles internos de implementación de su SDK.

El test verifica: que arranca en `/auth` (sin sesión), completa el
formulario, y que tras el login se ve el dashboard con el gasto mockeado
(`gasto-descripcion`) y las tarjetas de estadísticas.

## 4. Casos de uso críticos

Priorizamos proteger con tests, en este orden:

1. **Nadie puede ver el dashboard sin sesión.** Es el caso de seguridad más
   básico de la app entera (cada gasto es de un usuario específico). Lo
   cubrimos con el E2E de redirección.
2. **Los cálculos de plata son correctos** (total, total del mes, categoría
   top). Si estos números están mal, el usuario directamente no puede confiar
   en la app para lo único que la usa: saber cuánto gastó. Lo cubrimos con
   los tests unitarios de `gastosUtils.js`.
3. **No se puede guardar un gasto con un monto inválido.** Si esta validación
   falla silenciosamente, se ensucia la base de datos con datos que después
   rompen los cálculos del punto 2. Lo cubrimos con el test de `GastoModal`.
4. **El flujo de login funciona de punta a punta** (no solo que la función
   `signIn` se llame, sino que el usuario efectivamente termina viendo sus
   datos). Lo cubrimos con el E2E de login.

Decidimos *no* priorizar (por ahora, ver sección de deuda técnica) tests
sobre: el flujo de edición/borrado de un gasto vía UI completa, el registro
de un usuario nuevo, y los estilos/responsive. No porque no importen, sino
porque con 4 semanas de plazo y siendo dos personas, preferimos blindar bien
los casos de arriba que dejar todo "más o menos" cubierto.

## 5. Pipeline de CI/CD

El workflow vive en `.github/workflows/ci.yml` y se dispara en cada `push` y
cada Pull Request contra `main`. Tiene dos jobs:

### Job `quality` (corre siempre)

1. **Checkout + instalación** de dependencias (`npm ci`, no `npm install`,
   para que CI use exactamente las versiones del `package-lock.json` y no se
   nos rompa el pipeline por un cambio de versión inesperado).
2. **Lint** (`npm run lint`). Si el código no pasa las reglas básicas, el
   pipeline se frena ahí: no tiene sentido correr tests ni gastar minutos de
   CI sobre código que ya sabemos que tiene un problema de calidad.
3. **Tests unitarios/componentes** (`npm run test`, Vitest) y **cobertura**
   (`npm run test:coverage`, ver sección de cobertura más abajo). El reporte
   de cobertura se sube como artifact del workflow para poder revisarlo sin
   tener que correrlo localmente.
4. **Tests E2E** (`npm run test:e2e`, Playwright). Antes hay que instalar los
   navegadores de Playwright en el runner (`npx playwright install
   --with-deps chromium`), porque el runner de GitHub Actions no los trae
   instalados. El reporte HTML de Playwright también se sube como artifact
   (con `if: always()`, para poder ver qué falló incluso si el job termina en
   rojo).
5. **Build** (`npm run build`). Es nuestra verificación de humo: confirma que
   el bundle de producción se genera sin errores. Usa variables de entorno
   "de mentira" (`VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` fijas en el
   workflow) porque `vite build` no ejecuta el código de la app, solo lo
   empaqueta — alcanza con que existan para que el bundle se genere, no
   necesitan ser credenciales reales.

**Decisión de diseño clave:** si falla el lint, no se llega a correr los
tests; si fallan los tests, no se llega al build; y si falla *cualquiera* de
los tres, no se llega ni a intentar el deploy (ver abajo). Esto es
intencional: cada paso depende de que el anterior haya salido bien, así un
fallo temprano (por ejemplo, un error de lint) nos avisa rápido en vez de que
el pipeline siga gastando minutos en pasos que de antemano sabemos que van a
fallar o que no tiene sentido ejecutar sobre código roto.

### Job `deploy` (solo en push a `main`, y solo si `quality` pasó)

Usa `needs: quality`, así que GitHub Actions no lo ejecuta si el job anterior
falló. Además tiene la condición `if: github.event_name == 'push' &&
github.ref == 'refs/heads/main'`, para que un Pull Request dispare los
checks de calidad (y así el otro integrante puede ver si el PR está sano
antes de aprobarlo) **sin** desplegar nada a producción todavía.

El deploy usa el flujo oficial de la CLI de Vercel para GitHub Actions:
`vercel pull` (descarga la configuración y las variables de entorno *reales*
del proyecto, configuradas en el dashboard de Vercel) → `vercel build --prod`
(build de producción real, con las credenciales reales de Supabase) →
`vercel deploy --prebuilt --prod` (publica ese build ya armado). Necesita un
secret `VERCEL_TOKEN` configurado en GitHub (Settings → Secrets and
variables → Actions); ver el README para el resto del setup.

## 6. Un bug real que encontramos gracias al lint

Al correr el lint por primera vez sobre el código del TP2, encontramos un
bug real preexistente en `StatsCards.jsx`: el `<div>` de cada tarjeta tenía el
atributo `style` escrito **dos veces** en el mismo elemento JSX (un resabio de
un refactor a medias). React ya lo tomaba silenciosamente (se queda con el
último), así que visualmente no se notaba, pero era exactamente el tipo de
bug que un code review apurado puede dejar pasar. Lo corregimos como parte de
este TP.

También encontramos, ya con el plugin de hooks, un antipatrón real en
`GastoModal.jsx`: usábamos un `useEffect` para copiar la prop `gasto` al
estado del formulario cada vez que se abría el modal para editar. Como el
modal se desmonta por completo al cerrarse (`{showModal && <GastoModal
.../>}` en `Dashboard.jsx`), cada apertura ya es un montaje nuevo, así que el
`useEffect` era innecesario: lo reemplazamos inicializando el estado
directamente desde la prop en el `useState`, siguiendo la recomendación
oficial de React para este caso.

## 7. Limitaciones y deuda técnica

Somos honestos sobre lo que quedó afuera:

- **Cobertura desigual entre capas.** `src/lib/gastosUtils.js` (el núcleo de
  la lógica de negocio) tiene **100% de cobertura** de statements/branches.
  `GastoModal.jsx` y `StatsCards.jsx` están bien cubiertos (92% y 100%
  respectivamente). Pero `Dashboard.jsx`, `AuthPage.jsx`, `AuthContext.jsx` y
  `Navbar.jsx` no tienen tests unitarios propios — quedan cubiertos solo
  indirectamente por el E2E de login. La cobertura total del repo es baja
  (~33%) precisamente por eso. Decidimos priorizar la lógica de negocio (la
  parte con más riesgo de bug silencioso) en vez de perseguir un número de
  cobertura global; ver la sección 4 para el razonamiento de esa prioridad.
- **El E2E de login es 100% mockeado.** No corre nunca contra un proyecto
  Supabase real, ni siquiera uno de staging. Esto nos da velocidad y
  determinismo, pero significa que un cambio real en el esquema de la base
  (por ejemplo, renombrar una columna) no lo va a detectar este test — lo
  detectaría recién al usar la app de verdad. Es un riesgo conocido y
  aceptado: con el tiempo disponible, preferimos un E2E rápido y confiable
  sobre uno que dependa de infraestructura externa.
- **No hay tests para el flujo de crear/editar/borrar un gasto contra
  Supabase real**, ni para el registro de un usuario nuevo. Con más tiempo,
  el siguiente test E2E que agregaríamos sería justamente "crear un gasto
  nuevo y verlo aparecer en la lista" (mockeando también el `POST` de
  inserción), que es el otro ejemplo que da la consigna.
- **No hay manejo de errores de red más allá de mostrar el mensaje de
  Supabase tal cual.** Si la red falla a mitad de un `fetchGastos`, el
  usuario ve una lista vacía sin ningún aviso de que hubo un error (en vez de
  "no tenés gastos"). Es una mejora de UX que quedó pendiente.
- **El test E2E mockeado asume un contrato estable de la API REST de
  GoTrue/PostgREST.** Validamos ese contrato contra el código fuente exacto
  de la versión de `@supabase/supabase-js` que usa el proyecto, pero si en el
  futuro se actualiza la librería a una versión mayor, hay que revisar que el
  mock siga siendo válido.

## 8. Cobertura de tests (bonus)

Corriendo `npm run test:coverage`:

| Archivo | % Statements | % Branch |
|---|---|---|
| `src/lib/gastosUtils.js` | 100% | 100% |
| `src/components/StatsCards.jsx` | 100% | 100% |
| `src/components/GastoModal.jsx` | 92.3% | 93.75% |
| Resto del repo (`Dashboard`, `AuthPage`, `AuthContext`, `Navbar`) | 0% | 0% |

Ver la sección 7 para el razonamiento de por qué la cobertura no es pareja
entre capas.

## 9. Uso de IA (bonus)

Usamos un agente de IA (Claude, de Anthropic) como asistente para armar la
infraestructura de calidad de este TP sobre el proyecto que ya teníamos del
TP2: la configuración de ESLint, Vitest y Playwright, el workflow de GitHub
Actions, el refactor de `gastosUtils.js`, y un primer borrador de los tests y
de este mismo documento.

Lo que **revisamos y entendemos** nosotros, no solo lo que "generó la IA":

- Por qué bajamos `eslint-plugin-react-hooks` de v7 a v5 (sección 2): la IA
  primero configuró la v7, vimos que marcaba un error en un patrón de
  fetching estándar, y junto con la IA investigamos el motivo antes de
  decidir bajar de versión en lugar de simplemente silenciar la regla.
- El bug del `style` duplicado y el antipatrón del `useEffect` en
  `GastoModal` (sección 6): los detectó el lint, pero el arreglo lo
  entendimos y lo podemos explicar línea por línea en la defensa.
- El mock del E2E de login: pedimos específicamente que se mockeara el
  contrato HTTP público de Supabase Auth/PostgREST (no funciones internas de
  la librería) y validamos junto con la IA esos mocks contra el código fuente
  de la versión exacta de `@supabase/supabase-js` instalada en el proyecto.

Lo que **no pudimos verificar en el entorno donde se generó este código**:
el entorno de generación no tenía acceso de red para descargar los binarios
del navegador que usa Playwright, así que los tests E2E no se llegaron a
*ejecutar* ahí — se revisaron por contrato/código fuente, pero hay que
correrlos de verdad (`npm run test:e2e`) en una máquina con acceso normal a
internet antes de abrir el primer Pull Request, y ajustar lo que haga falta.

## 10. Workflow de trabajo en GitHub (bonus)

Ver el README para la convención de nombres de rama (`feature/...`,
`fix/...`) y el flujo de Issues → Pull Requests → revisión cruzada. Usamos el
tablero de Issues de GitHub (kanban To Do / In Progress / Done) para
organizar las tareas de este TP, y un PR template
(`.github/pull_request_template.md`) con checklist de revisión para que
ningún PR se apruebe sin pasar por esa lista.
