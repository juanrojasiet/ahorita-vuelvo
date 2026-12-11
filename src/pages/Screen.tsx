import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { QR } from '../components'
import { signUrl, supabase, type Sign } from '../lib'

const TEASERS = ['¿Dónde andará? 🤔', 'Escanéame para saber 👀', 'Hay un mensaje para ti 📩', '¿Fue por tacos? ¿Al baño? 🌮🚽', 'Solo los valientes escanean 😏']

// Pantalla para el monitor: solo QR, el mensaje queda oculto hasta escanear
export default function Screen() {
  const { slug } = useParams()
  const [sign, setSign] = useState<Pick<Sign, 'id' | 'name' | 'views' | 'updated_at'> | null>(null)
  const [i, setI] = useState(0)
  const [ding, setDing] = useState(0)

  useEffect(() => { const t = setInterval(() => setI(x => (x + 1) % TEASERS.length), 4000); return () => clearInterval(t) }, [])

  // Mantener la pantalla encendida
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null
    const req = () => (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } })
      .wakeLock?.request('screen').then(l => { lock = l }).catch(() => {})
    req()
    const onVis = () => { if (document.visibilityState === 'visible') req() }
    document.addEventListener('visibilitychange', onVis)
    return () => { document.removeEventListener('visibilitychange', onVis); lock?.release() }
  }, [])

  // Solo leemos nombre y vistas (nunca mostramos el mensaje); avisamos cuando cambia
  useEffect(() => {
    let ch: ReturnType<typeof supabase.channel> | null = null
    ;(async () => {
      const { data } = await supabase.from('signs').select('id,name,views,updated_at').eq('slug', slug!).maybeSingle()
      if (!data) return
      setSign(data)
      ch = supabase.channel(`screen-${data.id}`)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'signs', filter: `id=eq.${data.id}` }, p => {
          const n = p.new as Sign
          setSign(old => { if (old && old.updated_at !== n.updated_at) setDing(d => d + 1); return { id: n.id, name: n.name, views: n.views, updated_at: n.updated_at } })
        })
        .subscribe()
    })()
    return () => { if (ch) supabase.removeChannel(ch) }
  }, [slug])

  const full = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {})

  return (
    <div className="screen" onDoubleClick={full}>
      {sign && <div className="screen-name">{sign.name}</div>}
      <div key={`t${i}`} className="screen-teaser">{TEASERS[i]}</div>
      <div className="screen-qr"><QR url={signUrl(slug!)} size={420} /></div>
      <div className="screen-hint">Escanea con la cámara de tu celular</div>
      {ding > 0 && <div key={`d${ding}`} className="screen-ding">🔔 ¡Mensaje nuevo!</div>}
      <div className="screen-foot">
        {sign && <span>👀 {sign.views} ya se enteraron</span>}
        <button className="screen-btn" onClick={full}>⛶ Pantalla completa</button>
      </div>
    </div>
  )
}
