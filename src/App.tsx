import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import Home from './pages/Home'
import Dashboard from './pages/Dashboard'
import SignView from './pages/SignView'
import Friends from './pages/Friends'
import AddFriend from './pages/AddFriend'
import Screen from './pages/Screen'

export default function App() {
  return <BrowserRouter><Layout /></BrowserRouter>
}

function Layout() {
  const bare = useLocation().pathname.startsWith('/pantalla/')
  return (
    <>
      {!bare && <header className="top">
        <Link to="/" className="brand">🚽 Ahorita Vuelvo</Link>
        <nav>
          <Link to="/mis">Mis letreros</Link>
          <Link to="/amigos">Amigos</Link>
        </nav>
      </header>}
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/mis" element={<Dashboard />} />
          <Route path="/s/:slug" element={<SignView />} />
          <Route path="/amigos" element={<Friends />} />
          <Route path="/a/:code" element={<AddFriend />} />
          <Route path="/pantalla/:slug" element={<Screen />} />
        </Routes>
      </main>
      {!bare && <footer className="foot">Hecho en Supabase Builder Day · Database + Auth + Realtime</footer>}
    </>
  )
}
