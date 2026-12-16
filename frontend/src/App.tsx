import './App.css'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { DappoKontekstoTeikejas, useDapp } from './hooks/useDapp';
import { PrekiuPsl } from './pages/PrekiuPsl';
import { UzsakymuPsl } from './pages/UzsakymuPsl';
import Header from './components/Header';
import { prijungtPinigine } from './services/contract';
import { KrepselioPsl } from './pages/KrepselioPsl';
import { ApiePsl } from './pages/ApiePsl';
import { AppErrorAlert } from './components/AppErrorAlert';

function AppContent() {

  const {
      accountas,
      grandinesId,
      arTeisingasTinklas,
      krepselioPozicijos,
      pakeistTinkla,
      klaida,
      isvalytiKlaida
    } = useDapp();

  const krepselioPrekiuSk = krepselioPozicijos.reduce(
    (suma, { kiekis }) => suma + kiekis,
    0
  );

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
            {/* <Link to="/gincai">Ginčai</Link> */}
            <Link to="/krepselis">
              Krepšelis
              {krepselioPrekiuSk > 0 && (
                <span className="cart-count">
                  {krepselioPrekiuSk}
                </span>
              )}
            </Link>
            <Link to="/apie">Apie</Link>
          </nav>

          <AppErrorAlert
            klaida={klaida}
            onClose={isvalytiKlaida}
          />

          <Routes>
            <Route path="/" element={<PrekiuPsl />} />
            <Route path="/uzsakymai" element={<UzsakymuPsl />} />
            {/* <Route path="/gincai" element={<GincuPsl />} /> */}
            <Route path="/krepselis" element={<KrepselioPsl />} />
            <Route path="/apie" element={<ApiePsl />} />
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
