// src/lib/gastosUtils.js
//
// Lógica de negocio pura, separada de los componentes de React.
// Se extrajo a este módulo específicamente para poder testearla con
// Vitest sin necesidad de renderizar componentes ni mockear Supabase.
// Ver CALIDAD.md -> "Casos de uso críticos" para la justificación.

/**
 * Suma el monto de una lista de gastos.
 * @param {Array<{monto: number|string}>} gastos
 * @returns {number}
 */
export function calcularTotal(gastos) {
  return gastos.reduce((acc, g) => acc + Number(g.monto), 0)
}

/**
 * Suma el monto de los gastos que pertenecen al mes/año indicados.
 * Por defecto usa la fecha actual (mes en curso).
 * @param {Array<{fecha: string, monto: number|string}>} gastos
 * @param {Date} referencia
 * @returns {number}
 */
export function calcularTotalDelMes(gastos, referencia = new Date()) {
  const delMes = gastos.filter((g) => {
    const d = new Date(g.fecha + 'T12:00:00')
    return (
      d.getMonth() === referencia.getMonth() &&
      d.getFullYear() === referencia.getFullYear()
    )
  })
  return calcularTotal(delMes)
}

/**
 * Devuelve la categoría con más apariciones en la lista de gastos.
 * Si hay empate, devuelve la primera encontrada al ordenar por frecuencia.
 * Si la lista está vacía, devuelve '—'.
 * @param {Array<{categoria: string}>} gastos
 * @returns {string}
 */
export function categoriaMasUsada(gastos) {
  if (!gastos || gastos.length === 0) return '—'
  const conteo = {}
  gastos.forEach((g) => {
    conteo[g.categoria] = (conteo[g.categoria] || 0) + 1
  })
  return Object.entries(conteo).sort((a, b) => b[1] - a[1])[0][0]
}

/**
 * Filtra los gastos por categoría. 'todos' devuelve la lista sin modificar.
 * @param {Array<{categoria: string}>} gastos
 * @param {string} categoria
 * @returns {Array}
 */
export function filtrarPorCategoria(gastos, categoria) {
  if (!categoria || categoria === 'todos') return gastos
  return gastos.filter((g) => g.categoria === categoria)
}

/**
 * Agrupa los gastos por mes (en español, ej. "junio de 2026") preservando
 * el orden de aparición de la lista de entrada dentro de cada grupo.
 * @param {Array<{fecha: string}>} gastos
 * @returns {Object<string, Array>}
 */
export function agruparPorMes(gastos) {
  return gastos.reduce((acc, g) => {
    const date = new Date(g.fecha + 'T12:00:00')
    const key = date.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
    if (!acc[key]) acc[key] = []
    acc[key].push(g)
    return acc
  }, {})
}

/**
 * Valida el monto ingresado en el formulario de un gasto.
 * Reglas de negocio: debe ser numérico y mayor a 0.
 * @param {string|number} monto
 * @returns {{valido: boolean, mensaje: string}}
 */
export function validarMonto(monto) {
  if (monto === '' || monto === null || monto === undefined) {
    return { valido: false, mensaje: 'El monto debe ser un número mayor a 0' }
  }
  if (isNaN(monto) || Number(monto) <= 0) {
    return { valido: false, mensaje: 'El monto debe ser un número mayor a 0' }
  }
  return { valido: true, mensaje: '' }
}

/**
 * Devuelve la lista de categorías presentes en los gastos, con 'todos'
 * siempre primero (sin duplicados).
 * @param {Array<{categoria: string}>} gastos
 * @returns {Array<string>}
 */
export function obtenerCategoriasDisponibles(gastos) {
  return ['todos', ...new Set(gastos.map((g) => g.categoria))]
}
