import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from 'react';
import './App.css'
import Header from './components/Header'
import { BrowserProvider, Contract, formatEther, parseEther } from 'ethers';
import { gautKontrakta, KONTRAKTO_ADRESAS, LOKALIOS_GRANDINES_ID } from './services/contract';
import type { Preke, Uzsakymas } from './types/tipai';
import { arTasPatsAdresas, gautKlaidosTeksta } from './services/pagalb';
import { PrekesKorta } from './components/PrekesKorta';
import { UzsakymoKorta } from './components/UzsakymoKorta';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { DappoKontekstoTeikejas } from './hooks/useDapp';
import { PrekiuPsl } from './pages/PrekiuPsl';
import { UzsakymuPsl } from './pages/UzsakymuPsl';
import { GincuPsl } from './pages/GincuPsl';

function App() {

  return (
    <DappoKontekstoTeikejas>
      <BrowserRouter>
        {/* meniu */}
        <nav>
          <Link to="/">Prekės</Link>
          <Link to="/uzsakymai">Užsakymai</Link>
          <Link to="/gincai">Ginčai</Link>
        </nav>

        <Routes>
          <Route path="/" element={<PrekiuPsl />} />
          <Route path="/uzsakymai" element={<UzsakymuPsl />} />
          <Route path="/gincai" element={<GincuPsl />} />
        </Routes>
      </BrowserRouter>
    </DappoKontekstoTeikejas>
  )

  
}

export default App
