import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import Navbar from '../components/Navbar'
import GastoModal from '../components/GastoModal'
import StatsCards from '../components/StatsCards'
import { filtrarPorCategoria, agruparPorMes, obtenerCategoriasDisponibles } from '../lib/gastosUtils'

const CATEGORIA_ICONS = {
  Comida: '🍔', Transporte: '🚌', Entretenimiento: '🎮',
  Salud: '💊', Ropa: '👗', Educación: '📚',
  Servicios: '💡', Otro: '📦'
}

const CATEGORIA_COLORS = {
  Comida: '#ff6b6b', Transporte: '#4ecdc4', Entretenimiento: '#7c6aff',
  Salud: '#43e97b', Ropa: '#f6c90e', Educación: '#48dbfb',
  Servicios: '#ffa502', Otro: '#a29bfe'
}

export default function Dashboard() {
  const { user } = useAuth()
  const [gastos, setGastos] = useState([])
  const [perfil, setPerfil] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingGasto, setEditingGasto] = useState(null)
  const [filtro, setFiltro] = useState('todos')
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  const fetchGastos = useCallback(async () => {
    const { data, error } = await supabase
      .from('gastos')
      .select('*')
      .eq('user_id', user.id)
      .order('fecha', { ascending: false })
    if (!error) setGastos(data || [])
  }, [user])

  const fetchPerfil = useCallback(async () => {
    const { data } = await supabase
      .from('perfiles')
      .select('*')
      .eq('id', user.id)
      .single()
    if (data) setPerfil(data)
  }, [user])

  const fetchAll = useCallback(async () => {
    setLoading(true)
    await Promise.all([fetchGastos(), fetchPerfil()])
    setLoading(false)
  }, [fetchGastos, fetchPerfil])

  useEffect(() => {
    fetchAll()
  }, [fetchAll])

  async function handleSave(formData) {
    if (editingGasto) {
      // Update
      const { error } = await supabase
        .from('gastos')
        .update(formData)
        .eq('id', editingGasto.id)
      if (error) throw error
    } else {
      // Insert
      const { error } = await supabase
        .from('gastos')
        .insert({ ...formData, user_id: user.id })
      if (error) throw error
    }
    await fetchGastos()
    setEditingGasto(null)
  }

  async function handleDelete(id) {
    const { error } = await supabase.from('gastos').delete().eq('id', id)
    if (error) throw error
    setDeleteConfirm(null)
    await fetchGastos()
  }

  const openNew = () => { setEditingGasto(null); setShowModal(true) }
  const openEdit = (g) => { setEditingGasto(g); setShowModal(true) }

  // Filter
  const categorias = obtenerCategoriasDisponibles(gastos)
  const filtrados = filtrarPorCategoria(gastos, filtro)

  // Group by month
  const grouped = agruparPorMes(filtrados)

  return (
    <div style={styles.page} data-testid="dashboard-page">
      <Navbar perfil={perfil} />

      <main style={styles.main}>
        {/* Header */}
        <div style={styles.pageHeader}>
          <div>
            <h1 style={styles.pageTitle}>Mis gastos</h1>
            <p style={styles.pageSubtitle}>
              {gastos.length === 0 ? 'Todavía no registraste ningún gasto' : `${gastos.length} gastos registrados`}
            </p>
          </div>
          <button onClick={openNew} style={styles.addBtn} data-testid="btn-nuevo-gasto">
            + Nuevo gasto
          </button>
        </div>

        {/* Stats */}
        {gastos.length > 0 && <StatsCards gastos={gastos} />}

        {/* Filter chips */}
        {gastos.length > 0 && (
          <div style={styles.filters}>
            {categorias.map(cat => (
              <button
                key={cat}
                onClick={() => setFiltro(cat)}
                style={{
                  ...styles.filterChip,
                  ...(filtro === cat ? styles.filterChipActive : {})
                }}
              >
                {cat === 'todos' ? '🗂 Todos' : `${CATEGORIA_ICONS[cat]} ${cat}`}
              </button>
            ))}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div style={styles.emptyState}>
            <div style={styles.spinner} />
          </div>
        )}

        {/* Empty state */}
        {!loading && gastos.length === 0 && (
          <div style={styles.emptyState}>
            <div style={styles.emptyIcon}>💸</div>
            <h2 style={styles.emptyTitle}>Sin gastos aún</h2>
            <p style={styles.emptyText}>Agregá tu primer gasto para empezar a controlar tus finanzas</p>
            <button onClick={openNew} style={styles.addBtn}>+ Agregar primer gasto</button>
          </div>
        )}

        {/* Gastos grouped by month */}
        {!loading && Object.entries(grouped).map(([mes, items]) => (
          <div key={mes} style={styles.group}>
            <div style={styles.groupHeader}>
              <h3 style={styles.groupTitle}>{mes}</h3>
              <span style={styles.groupTotal}>
                ${items.reduce((a, g) => a + Number(g.monto), 0).toLocaleString('es-AR')}
              </span>
            </div>

            <div style={styles.list}>
              {items.map((gasto, i) => (
                <div key={gasto.id} className="fade-up" data-testid="gasto-item" style={{ ...styles.item, animationDelay: `${i * 0.04}s` }}>
                  <div style={{
                    ...styles.catIcon,
                    background: `${CATEGORIA_COLORS[gasto.categoria]}18`,
                    color: CATEGORIA_COLORS[gasto.categoria],
                  }}>
                    {CATEGORIA_ICONS[gasto.categoria]}
                  </div>

                  <div style={styles.itemInfo}>
                    <div style={styles.itemDesc} data-testid="gasto-descripcion">{gasto.descripcion}</div>
                    <div style={styles.itemMeta}>
                      <span style={{
                        ...styles.catBadge,
                        background: `${CATEGORIA_COLORS[gasto.categoria]}15`,
                        color: CATEGORIA_COLORS[gasto.categoria],
                      }}>
                        {gasto.categoria}
                      </span>
                      <span style={styles.itemDate}>
                        {new Date(gasto.fecha + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}
                      </span>
                    </div>
                  </div>

                  <div style={styles.itemMonto}>
                    ${Number(gasto.monto).toLocaleString('es-AR')}
                  </div>

                  <div style={styles.itemActions}>
                    <button onClick={() => openEdit(gasto)} style={styles.editBtn} title="Editar">✏️</button>
                    <button onClick={() => setDeleteConfirm(gasto.id)} style={styles.deleteBtn} title="Eliminar">🗑️</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </main>

      {/* Modal add/edit */}
      {showModal && (
        <GastoModal
          gasto={editingGasto}
          onClose={() => { setShowModal(false); setEditingGasto(null) }}
          onSave={handleSave}
        />
      )}

      {/* Delete confirmation */}
      {deleteConfirm && (
        <div style={styles.overlay}>
          <div style={styles.confirmBox} className="fade-up">
            <div style={styles.confirmIcon}>🗑️</div>
            <h3 style={styles.confirmTitle}>¿Eliminár este gasto?</h3>
            <p style={styles.confirmText}>Esta acción no se puede deshacer.</p>
            <div style={styles.confirmActions}>
              <button onClick={() => setDeleteConfirm(null)} style={styles.cancelBtn}>Cancelar</button>
              <button onClick={() => handleDelete(deleteConfirm)} style={styles.deleteConfirmBtn}>Sí, eliminar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const styles = {
  page: { minHeight: '100vh', background: 'var(--bg)' },
  main: { maxWidth: 900, margin: '0 auto', padding: '32px 24px' },
  pageHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 32,
  },
  pageTitle: { fontSize: 36, fontFamily: 'var(--font-display)', marginBottom: 4 },
  pageSubtitle: { color: 'var(--text-muted)', fontSize: 14 },
  addBtn: {
    background: 'var(--accent)',
    color: '#fff',
    border: 'none',
    borderRadius: 'var(--radius-sm)',
    padding: '12px 22px',
    fontSize: 14,
    fontWeight: 600,
    fontFamily: 'var(--font-display)',
    letterSpacing: '0.02em',
    whiteSpace: 'nowrap',
  },
  filters: {
    display: 'flex',
    gap: 8,
    flexWrap: 'wrap',
    marginBottom: 24,
  },
  filterChip: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    color: 'var(--text-muted)',
    padding: '6px 14px',
    borderRadius: 20,
    fontSize: 13,
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  filterChipActive: {
    background: 'rgba(124,106,255,0.15)',
    border: '1px solid var(--accent)',
    color: 'var(--accent)',
    fontWeight: 600,
  },
  emptyState: {
    textAlign: 'center',
    padding: '80px 20px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 16,
  },
  emptyIcon: { fontSize: 64 },
  emptyTitle: { fontSize: 24, fontFamily: 'var(--font-display)' },
  emptyText: { color: 'var(--text-muted)', maxWidth: 300 },
  spinner: {
    width: 36, height: 36,
    border: '3px solid var(--border)',
    borderTopColor: 'var(--accent)',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  group: { marginBottom: 32 },
  groupHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottom: '1px solid var(--border)',
  },
  groupTitle: {
    fontSize: 13,
    fontWeight: 600,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    fontFamily: 'var(--font-body)',
  },
  groupTotal: {
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: 16,
    color: 'var(--text)',
  },
  list: { display: 'flex', flexDirection: 'column', gap: 8 },
  item: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding: '14px 18px',
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    transition: 'border-color 0.15s',
  },
  catIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 18,
    flexShrink: 0,
  },
  itemInfo: { flex: 1, minWidth: 0 },
  itemDesc: {
    fontSize: 15,
    fontWeight: 500,
    color: 'var(--text)',
    marginBottom: 4,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  itemMeta: { display: 'flex', alignItems: 'center', gap: 8 },
  catBadge: {
    fontSize: 11,
    fontWeight: 600,
    padding: '2px 8px',
    borderRadius: 4,
    letterSpacing: '0.04em',
  },
  itemDate: { fontSize: 12, color: 'var(--text-muted)' },
  itemMonto: {
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: 17,
    color: 'var(--text)',
    flexShrink: 0,
  },
  itemActions: { display: 'flex', gap: 4, flexShrink: 0 },
  editBtn: {
    background: 'var(--surface2)',
    border: 'none',
    borderRadius: 8,
    width: 32,
    height: 32,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 14,
    cursor: 'pointer',
  },
  deleteBtn: {
    background: 'var(--surface2)',
    border: 'none',
    borderRadius: 8,
    width: 32,
    height: 32,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 14,
    cursor: 'pointer',
  },
  overlay: {
    position: 'fixed', inset: 0,
    background: 'rgba(0,0,0,0.7)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  confirmBox: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 20,
    padding: 40,
    textAlign: 'center',
    maxWidth: 360,
    width: '90%',
  },
  confirmIcon: { fontSize: 48, marginBottom: 16 },
  confirmTitle: { fontSize: 20, fontFamily: 'var(--font-display)', marginBottom: 8 },
  confirmText: { color: 'var(--text-muted)', fontSize: 14, marginBottom: 24 },
  confirmActions: { display: 'flex', gap: 12, justifyContent: 'center' },
  cancelBtn: {
    background: 'var(--surface2)',
    border: '1px solid var(--border)',
    color: 'var(--text)',
    padding: '10px 20px',
    borderRadius: 'var(--radius-sm)',
    fontSize: 14,
    cursor: 'pointer',
  },
  deleteConfirmBtn: {
    background: 'var(--accent2)',
    border: 'none',
    color: '#fff',
    padding: '10px 20px',
    borderRadius: 'var(--radius-sm)',
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
  },
}
