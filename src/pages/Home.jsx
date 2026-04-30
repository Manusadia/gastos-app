import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Home() {
  const [gastos, setGastos] = useState([])
  const [descripcion, setDescripcion] = useState('')
  const [monto, setMonto] = useState('')
  const [categoria, setCategoria] = useState('')

  const cargarGastos = async () => {
    const { data } = await supabase.from('gastos').select('*').order('created_at', { ascending: false })
    setGastos(data || [])
  }

  useEffect(() => { cargarGastos() }, [])

  const agregarGasto = async () => {
    if (!descripcion || !monto) return
    const { data: { user } } = await supabase.auth.getUser()
    await supabase.from('gastos').insert({ descripcion, monto: Number(monto), categoria, user_id: user.id })
    setDescripcion(''); setMonto(''); setCategoria('')
    cargarGastos()
  }

  const cerrarSesion = async () => {
    await supabase.auth.signOut()
    window.location.reload()
  }

  return (
    <div style={{ maxWidth: 600, margin: '40px auto', padding: 20 }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <h2>Mis Gastos</h2>
        <button onClick={cerrarSesion} style={{ padding:'6px 14px', background:'#ef4444', color:'white', border:'none', borderRadius:6, cursor:'pointer' }}>Cerrar sesión</button>
      </div>

      <div style={{ background:'#f9fafb', padding:16, borderRadius:8, marginBottom:20 }}>
        <input placeholder="Descripción" value={descripcion} onChange={e => setDescripcion(e.target.value)} style={{ display:'block', width:'100%', marginBottom:8, padding:8 }} />
        <input placeholder="Monto ($)" type="number" value={monto} onChange={e => setMonto(e.target.value)} style={{ display:'block', width:'100%', marginBottom:8, padding:8 }} />
        <input placeholder="Categoría (opcional)" value={categoria} onChange={e => setCategoria(e.target.value)} style={{ display:'block', width:'100%', marginBottom:8, padding:8 }} />
        <button onClick={agregarGasto} style={{ width:'100%', padding:10, background:'#4f46e5', color:'white', border:'none', borderRadius:6, cursor:'pointer' }}>+ Agregar gasto</button>
      </div>

      {gastos.map(g => (
        <div key={g.id} style={{ display:'flex', justifyContent:'space-between', padding:'12px 16px', borderBottom:'1px solid #e5e7eb' }}>
          <div>
            <strong>{g.descripcion}</strong>
            {g.categoria && <span style={{ marginLeft:8, color:'gray', fontSize:13 }}>#{g.categoria}</span>}
          </div>
          <strong style={{ color:'#ef4444' }}>-${g.monto}</strong>
        </div>
      ))}
    </div>
  )
}