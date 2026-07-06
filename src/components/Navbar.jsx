import { useAuth } from '../context/AuthContext'
import { useState } from 'react'

export default function Navbar({ perfil }) {
  const { signOut, user } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)

  const handleLogout = async () => {
    setLoggingOut(true)
    try { await signOut() } catch (_e) { setLoggingOut(false) }
  }

  const nombre = perfil?.nombre || user?.email?.split('@')[0] || 'Usuario'
  const inicial = nombre[0]?.toUpperCase()

  return (
    <nav style={styles.nav}>
      <div style={styles.logo}>
        <span style={styles.logoEmoji}>💸</span>
        <span style={styles.logoText}>GastosApp</span>
      </div>

      <div style={styles.right}>
        <div style={styles.avatar}>{inicial}</div>
        <div style={styles.userInfo}>
          <span style={styles.userName}>{nombre}</span>
          <span style={styles.userEmail}>{user?.email}</span>
        </div>
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          style={styles.logoutBtn}
        >
          {loggingOut ? '...' : 'Salir'}
        </button>
      </div>
    </nav>
  )
}

const styles = {
  nav: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 32px',
    background: 'var(--surface)',
    borderBottom: '1px solid var(--border)',
    position: 'sticky',
    top: 0,
    zIndex: 50,
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  logoEmoji: { fontSize: 22 },
  logoText: {
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: 18,
    color: 'var(--text)',
  },
  right: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 36,
    height: 36,
    background: 'var(--accent)',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: 14,
    color: '#fff',
  },
  userInfo: {
    display: 'flex',
    flexDirection: 'column',
  },
  userName: {
    fontSize: 14,
    fontWeight: 600,
    color: 'var(--text)',
    lineHeight: 1.2,
  },
  userEmail: {
    fontSize: 11,
    color: 'var(--text-muted)',
  },
  logoutBtn: {
    background: 'var(--surface2)',
    border: '1px solid var(--border)',
    color: 'var(--text-muted)',
    padding: '7px 14px',
    borderRadius: 'var(--radius-sm)',
    fontSize: 13,
    fontWeight: 500,
    marginLeft: 4,
  },
}
