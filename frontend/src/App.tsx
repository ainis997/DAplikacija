import './App.css'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { DappoKontekstoTeikejas, useDapp } from './hooks/useDapp';
import { PrekiuPsl } from './pages/PrekiuPsl';
import { UzsakymuPsl } from './pages/UzsakymuPsl';
import { GincuPsl } from './pages/GincuPsl';
import Header from './components/Header';
import { prijungtPinigine } from './services/contract';
import { KrepselioPsl } from './pages/KrepselioPsl';

function AppContent() {

  const {
      accountas,
      grandinesId,
      arTeisingasTinklas,
      krepselis,
      pakeistTinkla
    } = useDapp();

  return (
    <BrowserRouter>
      <div className="app-shell">
          <Header
            accountas={accountas}
            grandinesId={grandinesId}
            arTeisingasTinklas={arTeisingasTinklas}
            prijungtPinigineFja={prijungtPinigine}
            pakeistTinklaFja={pakeistTinkla} />
          <nav className="app-nav" aria-label="Pagrindinis meniu">
            <Link to="/">Prekės</Link>
            <Link to="/uzsakymai">Užsakymai</Link>
            <Link to="/gincai">Ginčai</Link>
            <Link to="/krepselis">Krepšelis</Link>
          </nav>

          <Routes>
            <Route path="/" element={<PrekiuPsl />} />
            <Route path="/uzsakymai" element={<UzsakymuPsl />} />
            <Route path="/gincai" element={<GincuPsl />} />
            <Route path="/krepselis" element={<KrepselioPsl />} />
          </Routes>
      </div>
    </BrowserRouter>
  )
}

function App() {
  return (
    <DappoKontekstoTeikejas>
      <AppContent />
    </DappoKontekstoTeikejas>
  )
}

export default App
