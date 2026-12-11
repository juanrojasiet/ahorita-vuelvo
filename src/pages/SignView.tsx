import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { SignCard } from '../components'
import { REACTIONS, supabase, type Sign } from '../lib'

type Float = { id: number; emoji: string; x: number }

export default function SignView() {
  const { slug } = useParams()
  const [sign, setSign] = useState<Sign | null>(null)
  const [owner, setOwner] = useState('')
  const [state, setState] = useState<'loading' | 'ok' | 'hidden'>('loading')
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [floats, setFloats] = useState<Float[]>([])
  const [pulse, setPulse] = useState(0)
  const n = useRef(0)

  const pop = (emoji: string) => {
    const f = { id: ++n.current, emoji, x: 10 + Math.random() * 80 }
    setFloats(fs => [...fs, f])
    setTimeout(() => setFloats(fs => fs.filter(x => x.id !== f.id)), 1800)
    setCounts(c => ({ ...c, [emoji]: (c[emoji] ?? 0) + 1 }))
  }

  useEffect(() => {
    let ch: ReturnType<typeof supabase.channel> | null = null
    ;(async () => {
      const { data } = await supabase.from('signs').select('*').eq('slug', slug!).maybeSingle()
      if (!data) return setState('hidden')
      setSign(data); setState('ok')
      supabase.rpc('bump_view', { s: slug }).then(() => supabase.from('signs').select('views').eq('id', data.id).single()
        .then(({ data: v }) => v && setSign(s => s && { ...s, views: Math.max(s.views, v.views) })))
      const [{ data: p }, { data: rs }] = await Promise.all([
        supabase.from('profiles').select('username').eq('id', data.owner).single(),
        supabase.from('reactions').select('emoji').eq('sign_id', data.id).limit(5000),
      ])
      setOwner(p?.username ?? '')
      const c: Record<string, number> = {}
      rs?.forEach(r => { c[r.emoji] = (c[r.emoji] ?? 0) + 1 })
      setCounts(c)
      ch = supabase.channel(`sign-${data.id}`)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'signs', filter: `id=eq.${data.id}` }, p => {
          const nu = p.new as Sign
          setSign(old => { if (old && old.updated_at !== nu.updated_at) setPulse(x => x + 1); return nu })
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'reactions', filter: `sign_id=eq.${data.id}` }, p => pop(p.new.emoji))
        .subscribe()
    })()
    return () => { if (ch) supabase.removeChannel(ch) }
  }, [slug])

  const react = async (emoji: string) => {
    if (!sign) return
    await supabase.from('reactions').insert({ sign_id: sign.id, emoji })
  }

  if (state === 'loading') return <p className="center muted">Cargando letrero…</p>
  if (state === 'hidden') return (
    <div className="panel center">
      <div className="sticker-xl">🔒</div>
      <h2>Este letrero es solo para amigos</h2>
      <p className="muted">O ya no existe. Si conoces al dueño, pídele su código de amigo.</p>
      <Link className="btn" to="/amigos">Entrar / agregar amigo</Link>
    </div>
  )
  return (
    <div className="view">
      <div key={pulse} className={pulse ? 'pulse' : ''}>
        <SignCard sign={{ ...sign!, owner_name: owner }} big />
      </div>
      <div className="reactions">
        {REACTIONS.map(e => <button key={e} onClick={() => react(e)}>{e}<small>{counts[e] ?? 0}</small></button>)}
      </div>
      <p className="muted small center">👀 {sign!.views} vistas · se actualiza en vivo · {sign!.visibility === 'friends' ? '👯 solo amigos' : '🌍 público'}</p>
      <p className="center"><Link to="/mis" className="btn ghost">Quiero mi propio letrero</Link></p>
      {floats.map(f => <span key={f.id} className="float" style={{ left: `${f.x}%` }}>{f.emoji}</span>)}
    </div>
  )
}
