import { useState, type ReactNode } from 'react'
import { useAuth, type Profile } from '../lib'

// Pide sesión anónima + nombre de usuario antes de mostrar children
export default function Gate({ children, why }: { children: (p: Profile) => ReactNode; why: string }) {
  const { session, profile, loading, start, createProfile } = useAuth()
  const [name, setName] = useState('')
  const [err, setErr] = useState<string | null>(null)
  if (loading) return <p className="center muted">Cargando…</p>
  if (!session) return (
    <div className="panel center">
      <h2>{why}</h2>
      <p className="muted">Sin correo ni contraseña: entras en un clic.</p>
      <button className="btn" onClick={start}>Empezar 🚀</button>
    </div>
  )
  if (!profile) return (
    <form className="panel center" onSubmit={async e => { e.preventDefault(); setErr(await createProfile(name)) }}>
      <h2>¿Cómo te dicen?</h2>
      <p className="muted">Tu nombre aparece en tus letreros y lo ven tus amigos.</p>
      <input value={name} onChange={e => setName(e.target.value)} placeholder="el_inge" autoFocus />
      {err && <p className="error">{err}</p>}
      <button className="btn">Listo</button>
    </form>
  )
  return <>{children(profile)}</>
}
