import { createClient, type Session } from '@supabase/supabase-js'
import { useEffect, useState, useCallback } from 'react'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)

export type Sign = {
  id: string
  owner: string
  slug: string
  name: string
  message: string
  sticker: string
  color: string
  visibility: 'public' | 'friends'
  back_at: string | null
  views: number
  updated_at: string
}
export type Profile = { id: string; username: string; friend_code: string }
export type Favorite = { id: string; message: string; sticker: string }

export type Preset = { message: string; sticker: string; minutes?: number; kind: 'oficina' | 'anuncio' }
export const PRESETS: Preset[] = [
  { kind: 'oficina', sticker: '📠', message: 'Fui a mandar un fax. Regreso en 5 min.', minutes: 5 },
  { kind: 'oficina', sticker: '💩', message: 'Estoy en junta con el señor del trono. Ahorita vuelvo.', minutes: 10 },
  { kind: 'oficina', sticker: '🚽', message: 'Atendiendo un asunto de máxima prioridad. No me esperen.', minutes: 7 },
  { kind: 'oficina', sticker: '☕', message: 'Recargando cafeína. Sin café no hay Excel.', minutes: 10 },
  { kind: 'oficina', sticker: '🌮', message: 'Fui por tacos. Si es urgente, tráeme uno de pastor.', minutes: 30 },
  { kind: 'oficina', sticker: '🧘', message: 'En una junta que pudo ser un correo.', minutes: 60 },
  { kind: 'oficina', sticker: '🏠', message: 'Hoy hago home office. Háblame por Teams (si me acuerdo de abrirlo).' },
  { kind: 'oficina', sticker: '🤫', message: 'Modo concentración. Solo interrumpir si hay pastel.' },
  { kind: 'anuncio', sticker: '🏢', message: 'Rento depa: 2 recámaras, 1 baño, cerca del metro. Escríbeme.' },
  { kind: 'anuncio', sticker: '🎉', message: 'Fiesta el viernes a las 9 pm. Trae botana. Ubicación en privado.' },
  { kind: 'anuncio', sticker: '🐶', message: '¿Viste a este perrito? Se llama Firulais. Recompensa.' },
  { kind: 'anuncio', sticker: '🍰', message: 'Vendo pasteles por encargo. Pregunta por sabores.' },
]
export const STICKER_GROUPS: Record<string, string[]> = {
  'Baño': ['🚽', '💩', '🧻', '🚿', '🧼', '🪠', '😖', '💨'],
  'Oficina': ['📠', '💻', '📞', '📊', '🖨️', '📎', '🗂️', '⌨️', '🧑‍💻', '📅', '🤯', '😵‍💫'],
  'Comida': ['☕', '🌮', '🍕', '🍔', '🌯', '🥤', '🍩', '🍜', '🥑', '🍺', '🍰', '🌶️'],
  'Estado': ['😴', '🧘', '🏃', '🤫', '🥵', '🤒', '🥳', '😎', '🫠', '🙃', '👻', '🤡', '🤖', '🦸'],
  'Anuncios': ['🏠', '🏢', '🎉', '🎂', '🚗', '🛋️', '📦', '💸', '🔑', '📍', '🎁', '🛒'],
  'Animales': ['🐶', '🐱', '🦄', '🐸', '🦖', '🐒', '🦥', '🐔', '🐙', '🦜'],
  'Varios': ['🔥', '🚀', '⚡', '⭐', '❤️', '🌈', '💯', '⏰', '🚧', '🔒', '🎮', '⚽'],
}
export const STICKERS = Object.values(STICKER_GROUPS).flat()
export const COLORS = ['#3ECF8E', '#FFB020', '#FF5A5F', '#7C5CFF', '#1FA2FF', '#111827']
export const REACTIONS = ['😂', '👍', '❤️', '💩', '🔥', '😱'] as const

export const signUrl = (slug: string) => `${location.origin}/s/${slug}`
export const friendUrl = (code: string) => `${location.origin}/a/${code}`

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  const loadProfile = useCallback(async (s: Session | null) => {
    if (!s) { setProfile(null); return }
    const { data } = await supabase.from('profiles').select('*').eq('id', s.user.id).maybeSingle()
    setProfile(data)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      await loadProfile(data.session)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      loadProfile(s)
    })
    return () => sub.subscription.unsubscribe()
  }, [loadProfile])

  const start = async () => {
    const { error } = await supabase.auth.signInAnonymously()
    if (error) alert(error.message)
  }
  const createProfile = async (username: string) => {
    const { data, error } = await supabase.from('profiles')
      .insert({ id: session!.user.id, username: username.toLowerCase().trim() })
      .select().single()
    if (error) return error.code === '23505' ? 'Ese nombre ya está ocupado' : 'Usa 3–20 letras minúsculas, números o _'
    setProfile(data)
    return null
  }
  return { session, profile, loading, start, createProfile }
}

export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t) }, [ms])
  return now
}
