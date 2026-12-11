import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Dashboard from './pages/Dashboard'
import SignView from './pages/SignView'
import Friends from './pages/Friends'
import AddFriend from './pages/AddFriend'

export default function App() {
  return (
    <BrowserRouter>
      <header className="top">
        <Link to="/" className="brand">🚽 Ahorita Vuelvo</Link>
        <nav>
          <Link to="/mis">Mis letreros</Link>
          <Link to="/amigos">Amigos</Link>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/mis" element={<Dashboard />} />
          <Route path="/s/:slug" element={<SignView />} />
          <Route path="/amigos" element={<Friends />} />
          <Route path="/a/:code" element={<AddFriend />} />
        </Routes>
      </main>
      <footer className="foot">Hecho en Supabase Builder Day · Database + Auth + Realtime</footer>
    </BrowserRouter>
  )
}
