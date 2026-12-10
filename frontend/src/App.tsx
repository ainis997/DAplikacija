import { useState, useEffect } from 'react';
import './App.css'
import Header from './components/Header'
import { BrowserProvider, Contract } from 'ethers';
import { LOKALIOS_GRANDINES_ID, prijungtPinigine } from './services/contract';
import deployment from "./contracts/deployment.json";  // importinam jsoną su kontrakto deploymento duomenim (adresu ir abi)
import type { Preke, Uzsakymas } from './types/tipai';

function App() {

  // MetaMask / piniginės duomenys

  // ethers.js objektas, leidžiantis prisjungt prie blockchain tinklo ir skaityt jo duomenis
  const [provideris, setProvideris] =
    useState<BrowserProvider | null>(null);

  // objektas, su kuriuo signeris galės sąveikaut su kontraktu (t.y. ale pats kontraktas)
  const [kontraktas, setKontraktas] =
    useState<Contract | null>(null);

  const [accountas, setAccountas] =
    useState<string | null>(null);

  const [grandinesId, setGrandinesId] =
    useState<bigint | null>(null);

  // smart kontrakto duomenys

  const [pardavejas, setPardavejas] = useState("");
  const [gincuTeisejas, setGincuTeisejas] = useState("");

  const [prekes, setPrekes] = useState<Preke[]>([]);
  const [uzsakymai, setUzsakymai] = useState<Uzsakymas[]>([]);

  // UI būsenos

  const [klaida, setKlaida] = useState<string | null>(null);

  const [arDbrVykdomaTx, setArDbrVykdomaTx] = useState(false);  // jeigu true, tai UI laikinai išjungs atitinkamus mygtukus

  const arTeisingasTinklas = grandinesId === LOKALIOS_GRANDINES_ID;

  const canWrite =  // valdys leidimus UI'uj, pačioj sutarty valdo patikros jos kode
    !!accountas &&    // prijungta MetaMask paskyra
    arTeisingasTinklas && // pasirinktas tinkamas tinklas (HardHat Local)
    !!kontraktas &&  // 
    !arDbrVykdomaTx;  // ar dabar vykdoma tam tikra transakcija

  async function atnaujintPinigine(arLeistPrieiga = false) {
    if (!window.ethereum) {
        setAccountas(null);
        setKontraktas(null);
        setKlaida("MetaMask nerastas.");
        return;
    }

    try {
      const provideris = new BrowserProvider(window.ethereum);
      
      // parenkam naudosimą MetaMask metodą
      const metodas = arLeistPrieiga
        ? "eth_requestAccounts" // kai vartotojas paspaudžia prisijungimo mygtuką
        : "eth_accounts"; // kai norim patikrint ar paskyra jau buvo suteikus prieiga, nerodant naujo prisjungimo lango

      const accountai: string[] = await provideris.send(metodas, []);
      const tinklas = await provideris.getNetwork();

      setGrandinesId(tinklas.chainId);

      if (accountai.length === 0) {
        setAccountas(null);
        setKontraktas(null);
        return;
      }

      const aktyvusisAccountas = accountai[0];

      setAccountas(aktyvusisAccountas);

      if (tinklas.chainId !== LOKALIOS_GRANDINES_ID) {
        setKontraktas(null);
        setKlaida("Prisijunkite prie Hardhat Local tinklo.");
        return;
      }

      const signeris = await provideris.getSigner(aktyvusisAccountas);

      const naujasKontraktas = new Contract(
        deployment.address,
        deployment.abi,
        signeris
      );

      setKontraktas(naujasKontraktas);
      setKlaida(null);
    }
    catch (error) {
      setKlaida("Nepavyko prisijungti prie MetaMask.");
    }
  }

  useEffect(() => {
    if (!window.ethereum) return;

    void atnaujintPinigine(false);

    const valdytAccountoPasikeitima = () => {
      atnaujintPinigine();
    }

    const valdytGrandinesPasikeitima = () => {
      // perkraunam psl, iš naujo įvertinsim aktyvųjį tinklą
      window.location.reload();
    }

    window.ethereum.on("accountsChanged", valdytAccountoPasikeitima);
    window.ethereum.on("chainChanged", valdytGrandinesPasikeitima);

    return () => {
      window.ethereum.removeListener("accountsChanged", valdytAccountoPasikeitima);
      window.ethereum.removeListener("chainChanged", valdytGrandinesPasikeitima);
    }
  }, []);

  return (
    <>
      <Header
        account={accountas}
        chainId={grandinesId}
        onConnect={() => {
          atnaujintPinigine(true);
        }} />
    </>
  )

  
}

export default App
