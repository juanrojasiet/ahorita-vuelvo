import { useEffect, useState } from 'react'
import Gate from './Gate'
import { QR } from '../components'
import { friendUrl, supabase, type Profile } from '../lib'

export default function Friends() {
  return <Gate why="Agrega amigos para compartir letreros privados">{p => <List me={p} />}</Gate>
}

function List({ me }: { me: Profile }) {
  const [friends, setFriends] = useState<Profile[]>([])
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const load = async () => {
    const { data } = await supabase.from('friendships').select('friend:profiles!friendships_friend_id_fkey(*)').eq('user_id', me.id)
    setFriends((data ?? []).map(r => r.friend as unknown as Profile))
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [])
  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    const { data, error } = await supabase.rpc('add_friend', { code: code.trim() })
    setMsg(error ? error.message : `¡Ahora eres amigo de @${data.username}! 🎉`)
    setCode(''); load()
  }
  return (
    <div className="editor">
      <section className="panel center">
        <h3>Tu código de amigo</h3>
        <div className="code">{me.friend_code}</div>
        <QR url={friendUrl(me.friend_code)} size={200} />
        <p className="muted small">Que tus compas escaneen esto para verse sus letreros privados.</p>
        <Invite me={me} />
      </section>
      <section className="panel">
        <h3>Agregar amigo</h3>
        <form className="row" onSubmit={add}>
          <input value={code} onChange={e => setCode(e.target.value)} placeholder="código de 8 letras" />
          <button className="btn">Agregar</button>
        </form>
        {msg && <p className="flash">{msg}</p>}
        <h3>Mis amigos ({friends.length})</h3>
        {friends.length === 0 ? <p className="muted">Todavía nadie. ¡Comparte tu QR!</p>
          : <ul className="friends">{friends.map(f => <li key={f.id}>👤 @{f.username}</li>)}</ul>}
      </section>
    </div>
  )
}

function Invite({ me }: { me: Profile }) {
  const url = friendUrl(me.friend_code)
  const text = `¡Agrégame en Ahorita Vuelvo para ver mis letreros! 🚽 Soy @${me.username}: ${url}`
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000) }
    catch { prompt('Copia tu link de invitación:', url) }
  }
  const share = () => navigator.share({ title: 'Ahorita Vuelvo', text, url }).catch(() => {})
  const mail = `mailto:?subject=${encodeURIComponent('Agrégame en Ahorita Vuelvo 🚽')}&body=${encodeURIComponent(text)}`
  const wa = `https://wa.me/?text=${encodeURIComponent(text)}`
  return (
    <div className="invite">
      <div className="invite-link">{url.replace(/^https?:\/\//, '')}</div>
      <div className="row center">
        <button className="btn" onClick={copy}>{copied ? '¡Copiado! ✅' : '🔗 Copiar link'}</button>
        {'share' in navigator && <button className="btn ghost" onClick={share}>📤 Compartir</button>}
        <a className="btn ghost" href={wa} target="_blank" rel="noreferrer">💬 WhatsApp</a>
        <a className="btn ghost" href={mail}>✉️ Email</a>
      </div>
    </div>
  )
}
