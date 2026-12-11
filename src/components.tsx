import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useNow, type Sign } from './lib'

const fmt = (ms: number) => {
  const s = Math.floor(Math.abs(ms) / 1000)
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60
  return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + `:${String(sec).padStart(2, '0')}`
}

export function Countdown({ backAt }: { backAt: string | null }) {
  const now = useNow()
  if (!backAt) return null
  const diff = new Date(backAt).getTime() - now
  return diff > 0
    ? <div className="countdown">⏱️ Regreso en <b>{fmt(diff)}</b></div>
    : <div className="countdown late">😬 Ya se tardó <b>+{fmt(diff)}</b></div>
}

export function QR({ url, size = 260 }: { url: string; size?: number }) {
  const [src, setSrc] = useState('')
  useEffect(() => { QRCode.toDataURL(url, { margin: 1, width: 600 }).then(setSrc) }, [url])
  return src ? <img className="qr" src={src} width={size} height={size} alt={`QR ${url}`} /> : <div style={{ width: size, height: size }} />
}

export function SignCard({ sign, big }: { sign: Pick<Sign, 'message' | 'sticker' | 'color' | 'back_at'> & { owner_name?: string }; big?: boolean }) {
  return (
    <div className={`sign ${big ? 'big' : ''}`} style={{ ['--c' as string]: sign.color }}>
      <div className="sticker">{sign.sticker}</div>
      <p className="msg">{sign.message}</p>
      <Countdown backAt={sign.back_at} />
      {sign.owner_name && <div className="owner">— @{sign.owner_name}</div>}
    </div>
  )
}
