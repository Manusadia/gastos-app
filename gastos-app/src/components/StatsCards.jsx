export default function StatsCards({ gastos }) {
  const total = gastos.reduce((acc, g) => acc + Number(g.monto), 0)

  // This month
  const now = new Date()
  const thisMes = gastos.filter(g => {
    const d = new Date(g.fecha)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })
  const totalMes = thisMes.reduce((acc, g) => acc + Number(g.monto), 0)

  // Most used category
  const catCount = {}
  gastos.forEach(g => { catCount[g.categoria] = (catCount[g.categoria] || 0) + 1 })
  const topCat = Object.entries(catCount).sort((a, b) => b[1] - a[1])[0]?.[0] || '—'

  const cards = [
    { label: 'Total gastado', value: `$${total.toLocaleString('es-AR')}`, icon: '💰', color: 'var(--accent)' },
    { label: 'Este mes', value: `$${totalMes.toLocaleString('es-AR')}`, icon: '📅', color: 'var(--accent3)' },
    { label: 'Gastos registrados', value: gastos.length, icon: '📝', color: 'var(--accent2)' },
    { label: 'Categoría top', value: topCat, icon: '🏆', color: '#f6c90e' },
  ]

  return (
    <div style={styles.grid}>
      {cards.map((card, i) => (
        <div key={i} style={styles.card} className="fade-up" style={{ ...styles.card, animationDelay: `${i * 0.08}s` }}>
          <div style={{ ...styles.icon, background: `${card.color}18`, color: card.color }}>
            {card.icon}
          </div>
          <div>
            <div style={styles.cardLabel}>{card.label}</div>
            <div style={styles.cardValue}>{card.value}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

const styles = {
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: 16,
    marginBottom: 32,
  },
  card: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding: '20px 24px',
    display: 'flex',
    alignItems: 'center',
    gap: 16,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 20,
    flexShrink: 0,
  },
  cardLabel: {
    fontSize: 12,
    color: 'var(--text-muted)',
    fontWeight: 500,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: 4,
  },
  cardValue: {
    fontSize: 22,
    fontWeight: 700,
    fontFamily: 'var(--font-display)',
    color: 'var(--text)',
  },
}
