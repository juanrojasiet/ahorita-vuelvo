import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Gate from './Gate'
import { QR, SignCard } from '../components'
import { COLORS, PRESETS, STICKER_GROUPS, signUrl, supabase, type Favorite, type Profile, type Sign } from '../lib'

const MINUTES = [0, 5, 10, 15, 30, 60]

export default function Dashboard() {
  return <Gate why="Crea tu primer letrero QR">{p => <Board me={p} />}</Gate>
}

function Board({ me }: { me: Profile }) {
  const [signs, setSigns] = useState<Sign[]>([])
  const [sel, setSel] = useState<string | null>(null)
  const [favs, setFavs] = useState<Favorite[]>([])

  const load = async () => {
    const { data } = await supabase.from('signs').select('*').eq('owner', me.id).order('created_at')
    setSigns(data ?? [])
    if (data?.length && !sel) setSel(data[0].id)
  }
  const loadFavs = async () => {
    const { data } = await supabase.from('favorites').select('*').order('created_at', { ascending: false })
    setFavs(data ?? [])
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); loadFavs() }, [])

  // Vistas en vivo de mis letreros
  useEffect(() => {
    const ch = supabase.channel('mis-letreros')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'signs', filter: `owner=eq.${me.id}` },
        p => setSigns(s => s.map(x => x.id === p.new.id ? p.new as Sign : x)))
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [me.id])

  const create = async () => {
    const { data, error } = await supabase.from('signs')
      .insert({ name: signs.length ? `Letrero ${signs.length + 1}` : 'Mi monitor' }).select().single()
    if (error) return alert(error.message)
    setSigns(s => [...s, data]); setSel(data.id)
  }

  const sign = signs.find(s => s.id === sel)
  return (
    <div className="board">
      <div className="row between">
        <h2>Hola @{me.username} 👋</h2>
        <button className="btn" onClick={create}>+ Nuevo letrero</button>
      </div>
      {signs.length === 0 && <div className="panel center"><p>Aún no tienes letreros.</p><button className="btn big" onClick={create}>Crear mi primer letrero</button></div>}
      {signs.length > 1 && (
        <div className="tabs">{signs.map(s => <button key={s.id} className={s.id === sel ? 'on' : ''} onClick={() => setSel(s.id)}>{s.sticker} {s.name}</button>)}</div>
      )}
      {sign && <Editor key={sign.id} sign={sign} favs={favs} me={me}
        onSaved={n => setSigns(s => s.map(x => x.id === n.id ? n : x))}
        onDeleted={() => { setSigns(s => s.filter(x => x.id !== sign.id)); setSel(null) }}
        reloadFavs={loadFavs} />}
    </div>
  )
}

function Editor({ sign, favs, me, onSaved, onDeleted, reloadFavs }: {
  sign: Sign; favs: Favorite[]; me: Profile; onSaved: (s: Sign) => void; onDeleted: () => void; reloadFavs: () => void
}) {
  const [draft, setDraft] = useState(sign)
  const [minutes, setMinutes] = useState(0)
  const [saving, setSaving] = useState(false)
  const [flash, setFlash] = useState('')
  useEffect(() => { setDraft(d => ({ ...d, views: sign.views })) }, [sign.views])

  const save = async (patch: Partial<Sign> = {}, mins = minutes) => {
    const next = { ...draft, ...patch }
    const back_at = 'back_at' in patch ? patch.back_at : mins ? new Date(Date.now() + mins * 60000).toISOString() : null
    setSaving(true)
    const { data, error } = await supabase.from('signs').update({
      name: next.name, message: next.message, sticker: next.sticker, color: next.color, visibility: next.visibility, back_at,
    }).eq('id', sign.id).select().single()
    setSaving(false)
    if (error) return alert(error.message)
    setDraft(data); onSaved(data); setFlash('¡Publicado! Ya se ve en el QR ✅'); setTimeout(() => setFlash(''), 2500)
  }
  const applyQuick = (message: string, sticker: string, mins = 0) => { setMinutes(mins); save({ message, sticker }, mins) }
  const addFav = async () => {
    const { error } = await supabase.from('favorites').insert({ message: draft.message, sticker: draft.sticker })
    if (error) alert(error.message); else { reloadFavs(); setFlash('Guardado en frecuentes ⭐'); setTimeout(() => setFlash(''), 2000) }
  }
  const delFav = async (id: string) => { await supabase.from('favorites').delete().eq('id', id); reloadFavs() }
  const del = async () => { if (confirm('¿Borrar este letrero? El QR impreso dejará de funcionar.')) { await supabase.from('signs').delete().eq('id', sign.id); onDeleted() } }

  const url = signUrl(sign.slug)
  return (
    <div className="editor">
      <div className="col">
        <section className="panel">
          <h3>⚡ Cambio rápido</h3>
          {favs.length > 0 && <>
            <h4>⭐ Tus frecuentes</h4>
            <div className="chips">{favs.map(f => (
              <span key={f.id} className="chip fav"><button onClick={() => applyQuick(f.message, f.sticker)}>{f.sticker} {f.message}</button><button className="x" onClick={() => delFav(f.id)} title="Quitar">×</button></span>
            ))}</div>
          </>}
          <h4>🏢 Oficina</h4>
          <div className="chips">{PRESETS.filter(p => p.kind === 'oficina').map(p => (
            <button key={p.message} className="chip" onClick={() => applyQuick(p.message, p.sticker, p.minutes)}>{p.sticker} {p.message}{p.minutes ? ` · ${p.minutes}′` : ''}</button>
          ))}</div>
          <h4>📌 Anuncios</h4>
          <div className="chips">{PRESETS.filter(p => p.kind === 'anuncio').map(p => (
            <button key={p.message} className="chip" onClick={() => applyQuick(p.message, p.sticker)}>{p.sticker} {p.message}</button>
          ))}</div>
        </section>

        <form className="panel" onSubmit={e => { e.preventDefault(); save() }}>
          <h3>✏️ Escribe el tuyo</h3>
          <label>Nombre del letrero<input value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
          <label>Mensaje<textarea rows={3} maxLength={280} value={draft.message} onChange={e => setDraft({ ...draft, message: e.target.value })} /></label>
          <div className="label">Sticker</div>
          <div className="sticker-groups">{Object.entries(STICKER_GROUPS).map(([g, list]) => (
            <div key={g}><div className="group-name">{g}</div>
              <div className="stickers">{list.map(s => <button type="button" key={s} className={s === draft.sticker ? 'on' : ''} onClick={() => setDraft({ ...draft, sticker: s })}>{s}</button>)}</div>
            </div>))}</div>
          <div className="label">Color</div>
          <div className="colors">{COLORS.map(c => <button type="button" key={c} style={{ background: c }} className={c === draft.color ? 'on' : ''} onClick={() => setDraft({ ...draft, color: c })} />)}</div>
          <div className="label">Regreso en</div>
          <div className="seg">{MINUTES.map(m => <button type="button" key={m} className={m === minutes ? 'on' : ''} onClick={() => setMinutes(m)}>{m ? `${m} min` : 'Sin tiempo'}</button>)}</div>
          <div className="label">¿Quién lo puede ver?</div>
          <div className="seg">
            <button type="button" className={draft.visibility === 'public' ? 'on' : ''} onClick={() => setDraft({ ...draft, visibility: 'public' })}>🌍 Cualquiera con el QR</button>
            <button type="button" className={draft.visibility === 'friends' ? 'on' : ''} onClick={() => setDraft({ ...draft, visibility: 'friends' })}>👯 Solo mis amigos</button>
          </div>
          {draft.visibility === 'friends' && <p className="muted small">Solo tus <Link to="/amigos">amigos registrados</Link> verán el mensaje; los demás verán que es privado.</p>}
          <div className="row">
            <button className="btn" disabled={saving}>{saving ? 'Publicando…' : 'Publicar en mi QR'}</button>
            <button type="button" className="btn ghost" onClick={addFav}>⭐ Guardar como frecuente</button>
          </div>
        </form>
      </div>

      <div className="col side">
        <section className="panel center printable">
          <div className="print-only print-title">{draft.sticker} Escanéame</div>
          <div className="preview-label no-print">👁️ Vista previa: esto solo lo ve quien escanea</div>
          <SignCard sign={{ ...draft, owner_name: me.username }} />
          {flash && <div className="flash">{flash}</div>}
          <QR url={url} />
          <a className="url" href={url} target="_blank">{url.replace(/^https?:\/\//, '')}</a>
          <div className="stats no-print">👀 {sign.views} vistas · {draft.visibility === 'public' ? '🌍 Público' : '👯 Solo amigos'}</div>
          <a className="btn big no-print" href={`/pantalla/${sign.slug}`} target="_blank">🖥️ Poner QR en mi pantalla</a>
          <div className="row center no-print">
            <button className="btn ghost" onClick={() => window.print()}>🖨️ Imprimir QR</button>
            <button className="btn ghost" onClick={() => navigator.clipboard?.writeText(url).catch(() => prompt('Copia el link:', url)) ?? prompt('Copia el link:', url)}>🔗 Copiar link</button>
          </div>
          <button className="link danger no-print" onClick={del}>Borrar letrero</button>
        </section>
      </div>
    </div>
  )
}
