import { useState } from 'react'
import { validarMonto } from '../lib/gastosUtils'

const CATEGORIAS = ['Comida', 'Transporte', 'Entretenimiento', 'Salud', 'Ropa', 'Educación', 'Servicios', 'Otro']

const CATEGORIA_ICONS = {
  Comida: '🍔', Transporte: '🚌', Entretenimiento: '🎮',
  Salud: '💊', Ropa: '👗', Educación: '📚',
  Servicios: '💡', Otro: '📦'
}

export default function GastoModal({ gasto, onClose, onSave }) {
  // El modal se desmonta por completo al cerrarse (ver Dashboard.jsx: `{showModal && <GastoModal .../>}`),
  // así que cada vez que se abre es un montaje nuevo y el estado se puede
  // inicializar directamente desde `gasto`. Esto evita un useEffect que solo
  // serviría para sincronizar estado al montar (antipatrón detectado por
  // react-hooks/set-state-in-effect en el lint).
  const [form, setForm] = useState(() =>
    gasto
      ? { descripcion: gasto.descripcion, monto: gasto.monto, categoria: gasto.categoria, fecha: gasto.fecha }
      : { descripcion: '', monto: '', categoria: 'Comida', fecha: new Date().toISOString().split('T')[0] }
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const { valido, mensaje } = validarMonto(form.monto)
    if (!valido) {
      setError(mensaje)
      return
    }
    setLoading(true)
    try {
      await onSave({ ...form, monto: Number(form.monto) })
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={styles.modal} className="fade-up">
        <div style={styles.header}>
          <h2 style={styles.title}>{gasto ? 'Editar gasto' : 'Nuevo gasto'}</h2>
          <button onClick={onClose} style={styles.closeBtn}>✕</button>
        </div>

        <form onSubmit={submit} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Descripción</label>
            <input
              name="descripcion"
              value={form.descripcion}
              onChange={handle}
              placeholder="Ej: Almuerzo en el trabajo"
              required
              data-testid="input-descripcion"
              style={styles.input}
            />
          </div>

          <div style={styles.row}>
            <div style={styles.field}>
              <label style={styles.label}>Monto ($)</label>
              <input
                name="monto"
                type="number"
                value={form.monto}
                onChange={handle}
                placeholder="0"
                min="0"
                step="0.01"
                required
                data-testid="input-monto"
                style={styles.input}
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Fecha</label>
              <input
                name="fecha"
                type="date"
                value={form.fecha}
                onChange={handle}
                required
                style={styles.input}
              />
            </div>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Categoría</label>
            <div style={styles.categorias}>
              {CATEGORIAS.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setForm({ ...form, categoria: cat })}
                  style={{
                    ...styles.catBtn,
                    ...(form.categoria === cat ? styles.catBtnActive : {})
                  }}
                >
                  {CATEGORIA_ICONS[cat]} {cat}
                </button>
              ))}
            </div>
          </div>

          {error && <div style={styles.error}>{error}</div>}

          <div style={styles.actions}>
            <button type="button" onClick={onClose} style={styles.cancelBtn}>Cancelar</button>
            <button type="submit" disabled={loading} data-testid="btn-guardar-gasto" style={styles.saveBtn}>
              {loading ? 'Guardando...' : gasto ? 'Guardar cambios' : 'Agregar gasto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.7)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    padding: 16,
  },
  modal: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 20,
    padding: 32,
    width: '100%',
    maxWidth: 520,
    maxHeight: '90vh',
    overflowY: 'auto',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
  },
  title: {
    fontSize: 22,
    fontFamily: 'var(--font-display)',
  },
  closeBtn: {
    background: 'var(--surface2)',
    border: 'none',
    color: 'var(--text-muted)',
    width: 32,
    height: 32,
    borderRadius: 8,
    fontSize: 14,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
  },
  row: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 16,
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: 600,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
  },
  input: {
    background: 'var(--bg)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    padding: '11px 14px',
    color: 'var(--text)',
    fontSize: 15,
    outline: 'none',
    width: '100%',
    colorScheme: 'dark',
  },
  categorias: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
  },
  catBtn: {
    background: 'var(--bg)',
    border: '1px solid var(--border)',
    color: 'var(--text-muted)',
    padding: '7px 12px',
    borderRadius: 8,
    fontSize: 13,
    transition: 'all 0.15s',
  },
  catBtnActive: {
    background: 'rgba(124,106,255,0.15)',
    border: '1px solid var(--accent)',
    color: 'var(--accent)',
    fontWeight: 600,
  },
  error: {
    background: 'rgba(255,107,107,0.1)',
    border: '1px solid rgba(255,107,107,0.3)',
    color: 'var(--accent2)',
    padding: '10px 14px',
    borderRadius: 8,
    fontSize: 13,
  },
  actions: {
    display: 'flex',
    gap: 12,
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  cancelBtn: {
    background: 'var(--surface2)',
    border: '1px solid var(--border)',
    color: 'var(--text-muted)',
    padding: '11px 20px',
    borderRadius: 'var(--radius-sm)',
    fontSize: 14,
    fontWeight: 500,
  },
  saveBtn: {
    background: 'var(--accent)',
    border: 'none',
    color: '#fff',
    padding: '11px 24px',
    borderRadius: 'var(--radius-sm)',
    fontSize: 14,
    fontWeight: 600,
    fontFamily: 'var(--font-display)',
  },
}
