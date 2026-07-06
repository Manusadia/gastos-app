import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function AuthPage() {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [form, setForm] = useState({ nombre: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signIn, signUp } = useAuth()

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'login') {
        await signIn(form.email, form.password)
      } else {
        await signUp(form.email, form.password, form.nombre)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.page}>
      {/* Left side - branding */}
      <div style={styles.left}>
        <div style={styles.logo}>💸</div>
        <h1 style={styles.brand}>Gastos<br />App</h1>
        <p style={styles.tagline}>Controlá tus gastos.<br />Sin excusas.</p>
        <div style={styles.dots}>
          {['var(--accent)', 'var(--accent2)', 'var(--accent3)'].map((c, i) => (
            <div key={i} style={{ ...styles.dot, background: c, animationDelay: `${i * 0.2}s` }} />
          ))}
        </div>
      </div>

      {/* Right side - form */}
      <div style={styles.right}>
        <div style={styles.card} className="fade-up">
          <div style={styles.tabs}>
            {['login', 'register'].map(m => (
              <button
                key={m}
                onClick={() => { setMode(m); setError('') }}
                style={{ ...styles.tab, ...(mode === m ? styles.tabActive : {}) }}
              >
                {m === 'login' ? 'Iniciar sesión' : 'Registrarse'}
              </button>
            ))}
          </div>

          <form onSubmit={submit} style={styles.form}>
            {mode === 'register' && (
              <div style={styles.field}>
                <label style={styles.label}>Tu nombre</label>
                <input
                  name="nombre"
                  value={form.nombre}
                  onChange={handle}
                  placeholder="Juan García"
                  required
                  style={styles.input}
                />
              </div>
            )}
            <div style={styles.field}>
              <label style={styles.label}>Email</label>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={handle}
                placeholder="juan@email.com"
                required
                data-testid="input-email"
                style={styles.input}
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Contraseña</label>
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={handle}
                placeholder="••••••••"
                required
                minLength={6}
                data-testid="input-password"
                style={styles.input}
              />
            </div>

            {error && (
              <div style={styles.error} data-testid="auth-error">{error}</div>
            )}

            <button type="submit" disabled={loading} data-testid="btn-submit-auth" style={styles.btn}>
              {loading ? 'Cargando...' : mode === 'login' ? 'Entrar' : 'Crear cuenta'}
            </button>
          </form>

          {mode === 'register' && (
            <p style={styles.note}>
              Al registrarte aceptás que esto es un TP escolar 🎓
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    background: 'var(--bg)',
  },
  left: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    padding: '60px',
    background: 'linear-gradient(135deg, #0d0d18 0%, #13102a 100%)',
    borderRight: '1px solid var(--border)',
    position: 'relative',
    overflow: 'hidden',
  },
  logo: {
    fontSize: 48,
    marginBottom: 16,
  },
  brand: {
    fontSize: 72,
    fontFamily: 'var(--font-display)',
    fontWeight: 800,
    color: 'var(--text)',
    lineHeight: 1,
    marginBottom: 24,
  },
  tagline: {
    fontSize: 18,
    color: 'var(--text-muted)',
    fontFamily: 'var(--font-body)',
    lineHeight: 1.6,
  },
  dots: {
    display: 'flex',
    gap: 12,
    marginTop: 48,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: '50%',
    opacity: 0.7,
  },
  right: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 20,
    padding: 40,
  },
  tabs: {
    display: 'flex',
    gap: 4,
    background: 'var(--bg)',
    borderRadius: 10,
    padding: 4,
    marginBottom: 32,
  },
  tab: {
    flex: 1,
    padding: '10px 16px',
    border: 'none',
    background: 'transparent',
    color: 'var(--text-muted)',
    fontSize: 14,
    fontWeight: 500,
    borderRadius: 8,
    transition: 'all 0.2s',
  },
  tabActive: {
    background: 'var(--accent)',
    color: '#fff',
    fontWeight: 600,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: 500,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  input: {
    background: 'var(--bg)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    padding: '12px 16px',
    color: 'var(--text)',
    fontSize: 15,
    outline: 'none',
    transition: 'border-color 0.2s',
  },
  error: {
    background: 'rgba(255,107,107,0.1)',
    border: '1px solid rgba(255,107,107,0.3)',
    color: 'var(--accent2)',
    padding: '12px 16px',
    borderRadius: 'var(--radius-sm)',
    fontSize: 14,
  },
  btn: {
    background: 'var(--accent)',
    color: '#fff',
    border: 'none',
    borderRadius: 'var(--radius-sm)',
    padding: '14px',
    fontSize: 15,
    fontWeight: 600,
    fontFamily: 'var(--font-display)',
    letterSpacing: '0.03em',
    transition: 'opacity 0.2s, transform 0.1s',
    marginTop: 4,
  },
  note: {
    textAlign: 'center',
    color: 'var(--text-muted)',
    fontSize: 12,
    marginTop: 20,
  },
}
