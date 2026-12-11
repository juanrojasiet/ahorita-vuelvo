import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Gate from './Gate'
import { supabase } from '../lib'

export default function AddFriend() {
  return <Gate why="Te invitaron a ser amigos en Ahorita Vuelvo">{() => <Adding />}</Gate>
}

function Adding() {
  const { code } = useParams()
  const [msg, setMsg] = useState('Agregando…')
  useEffect(() => {
    supabase.rpc('add_friend', { code: code! }).then(({ data, error }) =>
      setMsg(error ? error.message : `¡Listo! Ahora tú y @${data.username} son amigos 🎉`))
  }, [code])
  return <div className="panel center"><h2>{msg}</h2><Link className="btn" to="/mis">Ir a mis letreros</Link></div>
}
