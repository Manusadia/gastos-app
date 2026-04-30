import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Auth() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLogin, setIsLogin] = useState(true)
  const [message, setMessage] = useState('')

  const handleSubmit = async () => {
    if (isLogin) {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMessage(error.message)
    } else {
      const { error } = await supabase.auth.signUp({ email, password })
      if (error) setMessage(error.message)
      else setMessage('¡Registrado! Revisá tu email para confirmar.')
    }
  }

  return (
    <div style={{ maxWidth: 400, margin: '80px auto', padding: 20 }}>
      <h2>{isLogin ? 'Iniciar sesión' : 'Registrarse'}</h2>
      <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} style={{ display:'block', width:'100%', marginBottom:10, padding:8 }} />
      <input placeholder="Contraseña" type="password" value={password} onChange={e => setPassword(e.target.value)} style={{ display:'block', width:'100%', marginBottom:10, padding:8 }} />
      <button onClick={handleSubmit} style={{ width:'100%', padding:10, background:'#4f46e5', color:'white', border:'none', borderRadius:6, cursor:'pointer' }}>
        {isLogin ? 'Entrar' : 'Registrarse'}
      </button>
      <p style={{ color:'gray', cursor:'pointer', textAlign:'center', marginTop:12 }} onClick={() => setIsLogin(!isLogin)}>
        {isLogin ? '¿No tenés cuenta? Registrate' : '¿Ya tenés cuenta? Iniciá sesión'}
      </p>
      {message && <p style={{ color:'red' }}>{message}</p>}
    </div>
  )
}