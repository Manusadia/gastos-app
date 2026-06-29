import { describe, it, expect } from 'vitest'
import {
  calcularTotal,
  calcularTotalDelMes,
  categoriaMasUsada,
  filtrarPorCategoria,
  agruparPorMes,
  validarMonto,
  obtenerCategoriasDisponibles,
} from './gastosUtils'

// Set de gastos de prueba reutilizado entre tests. Los montos están en
// formato mixto (number/string) a propósito, porque así llegan desde los
// inputs del formulario y desde Supabase (columna numeric -> string).
const gastosMock = [
  { id: 1, descripcion: 'Supermercado', monto: '1500.50', categoria: 'Comida', fecha: '2026-06-10' },
  { id: 2, descripcion: 'Colectivo', monto: 800, categoria: 'Transporte', fecha: '2026-06-15' },
  { id: 3, descripcion: 'Cine', monto: 2000, categoria: 'Entretenimiento', fecha: '2026-05-20' },
  { id: 4, descripcion: 'Farmacia', monto: 1200, categoria: 'Comida', fecha: '2026-06-01' },
]

describe('calcularTotal', () => {
  it('suma los montos de todos los gastos, sin importar si vienen como string o number', () => {
    expect(calcularTotal(gastosMock)).toBeCloseTo(1500.5 + 800 + 2000 + 1200)
  })

  it('devuelve 0 cuando la lista de gastos está vacía', () => {
    expect(calcularTotal([])).toBe(0)
  })
})

describe('calcularTotalDelMes', () => {
  it('suma solo los gastos del mes y año de referencia indicados', () => {
    // Referencia: junio de 2026. De los 4 gastos mock, 3 son de junio
    // (ids 1, 2 y 4); el de mayo (id 3) no debe contarse.
    const referencia = new Date('2026-06-20')
    expect(calcularTotalDelMes(gastosMock, referencia)).toBeCloseTo(1500.5 + 800 + 1200)
  })

  it('devuelve 0 si ningún gasto pertenece al mes de referencia', () => {
    const referencia = new Date('2026-01-15')
    expect(calcularTotalDelMes(gastosMock, referencia)).toBe(0)
  })
})

describe('categoriaMasUsada', () => {
  it('devuelve la categoría que más se repite', () => {
    // 'Comida' aparece 2 veces (ids 1 y 4); el resto aparece 1 vez.
    expect(categoriaMasUsada(gastosMock)).toBe('Comida')
  })

  it('devuelve "—" cuando no hay gastos registrados (evita romper el render de StatsCards)', () => {
    expect(categoriaMasUsada([])).toBe('—')
  })
})

describe('filtrarPorCategoria', () => {
  it('devuelve la lista completa cuando la categoría es "todos"', () => {
    expect(filtrarPorCategoria(gastosMock, 'todos')).toHaveLength(4)
  })

  it('devuelve solo los gastos de la categoría pedida', () => {
    const resultado = filtrarPorCategoria(gastosMock, 'Comida')
    expect(resultado).toHaveLength(2)
    expect(resultado.every((g) => g.categoria === 'Comida')).toBe(true)
  })

  it('devuelve una lista vacía si ningún gasto coincide con la categoría', () => {
    expect(filtrarPorCategoria(gastosMock, 'Salud')).toEqual([])
  })
})

describe('agruparPorMes', () => {
  it('agrupa los gastos por mes y año, en español', () => {
    const grupos = agruparPorMes(gastosMock)
    const claves = Object.keys(grupos)
    expect(claves).toHaveLength(2) // junio de 2026 y mayo de 2026
    const claveJunio = claves.find((k) => k.includes('junio'))
    expect(grupos[claveJunio]).toHaveLength(3)
  })

  it('devuelve un objeto vacío si no hay gastos', () => {
    expect(agruparPorMes([])).toEqual({})
  })
})

describe('validarMonto', () => {
  it('rechaza un monto vacío', () => {
    const { valido, mensaje } = validarMonto('')
    expect(valido).toBe(false)
    expect(mensaje).toMatch(/mayor a 0/)
  })

  it('rechaza un monto negativo o igual a cero', () => {
    expect(validarMonto('0').valido).toBe(false)
    expect(validarMonto('-50').valido).toBe(false)
  })

  it('rechaza un valor no numérico', () => {
    expect(validarMonto('abc').valido).toBe(false)
  })

  it('acepta un monto numérico mayor a 0', () => {
    expect(validarMonto('1500.50').valido).toBe(true)
    expect(validarMonto(10).valido).toBe(true)
  })
})

describe('obtenerCategoriasDisponibles', () => {
  it('incluye "todos" primero y no repite categorías', () => {
    const categorias = obtenerCategoriasDisponibles(gastosMock)
    expect(categorias[0]).toBe('todos')
    // 4 gastos pero solo 3 categorías distintas (Comida se repite)
    expect(categorias).toHaveLength(4)
  })
})
