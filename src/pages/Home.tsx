import { Link } from 'react-router-dom'
import { SignCard } from '../components'

export default function Home() {
  const demo = { message: 'Fui a mandar un fax. Regreso en 5 min.', sticker: '📠', color: '#FFB020', back_at: new Date(Date.now() + 4.5 * 60000).toISOString(), owner_name: 'el_inge' }
  return (
    <div className="home">
      <section className="hero">
        <div>
          <h1>Un QR en tu monitor.<br />Un mensaje que cambias desde tu cel.</h1>
          <p className="lead">Imprime tu QR una vez y pégalo en tu monitor, puerta o cartel. Cuando alguien lo escanea ve tu mensaje del momento, con sticker y cuenta regresiva, y se actualiza en vivo.</p>
          <Link className="btn big" to="/mis">Crear mi letrero gratis</Link>
        </div>
        <SignCard sign={demo} big />
      </section>
      <section className="steps">
        <div><b>1.</b> Crea tu letrero y pega el QR.</div>
        <div><b>2.</b> Cambia el mensaje con un toque: “Fui al baño 🚽”, “En junta 🧘”, “Fui por tacos 🌮”.</div>
        <div><b>3.</b> Elige quién lo ve: <b>🌍 cualquiera</b> o <b>👯 solo tus amigos</b>.</div>
      </section>
      <section className="uses">
        <h3>También sirve para anuncios impresos</h3>
        <p className="muted">🏢 Rento depa · 🎉 Fiesta el viernes · 🐶 Se busca perrito · 🍰 Vendo pasteles. El papel no cambia y la info siempre está al día.</p>
      </section>
    </div>
  )
}
