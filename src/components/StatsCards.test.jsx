import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import StatsCards from './StatsCards'

// Las fechas se calculan en relación a "ahora" (en vez de hardcodear un mes
// fijo) para que el test no dependa de la fecha en la que se ejecuta el CI.
function fechaISO(date) {
  return date.toISOString().split('T')[0]
}

const hoy = new Date()
const haceSeisMeses = new Date(hoy)
haceSeisMeses.setMonth(haceSeisMeses.getMonth() - 6)

const gastos = [
  { monto: '1000', categoria: 'Comida', fecha: fechaISO(hoy) },
  { monto: '500', categoria: 'Comida', fecha: fechaISO(hoy) },
  { monto: '300', categoria: 'Transporte', fecha: fechaISO(haceSeisMeses) },
]

describe('StatsCards', () => {
  it('muestra el total gastado sumando todos los gastos, sin importar el mes', () => {
    render(<StatsCards gastos={gastos} />)
    expect(screen.getByText('$1.800')).toBeInTheDocument()
  })

  it('muestra la cantidad total de gastos registrados', () => {
    render(<StatsCards gastos={gastos} />)
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('muestra "Comida" como categoría top porque tiene 2 de 3 gastos', () => {
    render(<StatsCards gastos={gastos} />)
    expect(screen.getByText('Comida')).toBeInTheDocument()
  })

  it('no rompe el render cuando la lista de gastos está vacía', () => {
    render(<StatsCards gastos={[]} />)
    // "Total gastado" y "Este mes" muestran ambos $0 cuando no hay datos.
    expect(screen.getAllByText('$0')).toHaveLength(2)
    expect(screen.getByText('—')).toBeInTheDocument()
  })
})
