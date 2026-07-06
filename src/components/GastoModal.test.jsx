import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import GastoModal from './GastoModal'

describe('GastoModal', () => {
  it('muestra un error y no llama a onSave si el monto es 0 (el atributo min="0" del input permite escribirlo, pero la regla de negocio exige mayor a 0)', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    const onClose = vi.fn()

    render(<GastoModal gasto={null} onClose={onClose} onSave={onSave} />)

    await user.type(screen.getByTestId('input-descripcion'), 'Café')
    await user.clear(screen.getByTestId('input-monto'))
    await user.type(screen.getByTestId('input-monto'), '0')
    await user.click(screen.getByTestId('btn-guardar-gasto'))

    expect(await screen.findByText(/mayor a 0/i)).toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('llama a onSave con los datos del formulario y cierra el modal cuando el monto es válido', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)
    const onClose = vi.fn()

    render(<GastoModal gasto={null} onClose={onClose} onSave={onSave} />)

    await user.type(screen.getByTestId('input-descripcion'), 'Café')
    await user.clear(screen.getByTestId('input-monto'))
    await user.type(screen.getByTestId('input-monto'), '350')
    await user.click(screen.getByTestId('btn-guardar-gasto'))

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    const datosEnviados = onSave.mock.calls[0][0]
    expect(datosEnviados.descripcion).toBe('Café')
    expect(datosEnviados.monto).toBe(350) // se convierte a number, no queda como string
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
  })

  it('precarga los datos del gasto cuando se edita uno existente', () => {
    const gastoExistente = {
      id: 'abc',
      descripcion: 'Supermercado',
      monto: 1500,
      categoria: 'Comida',
      fecha: '2026-06-10',
    }
    render(<GastoModal gasto={gastoExistente} onClose={() => {}} onSave={() => {}} />)
    expect(screen.getByTestId('input-descripcion')).toHaveValue('Supermercado')
    expect(screen.getByTestId('input-monto')).toHaveValue(1500)
    expect(screen.getByText('Guardar cambios')).toBeInTheDocument()
  })
})
