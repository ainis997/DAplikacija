import { useState, useEffect } from 'react';
import './App.css'
import Header from './components/Header'
import { BrowserProvider, Contract } from 'ethers';
import { gautKontrakta, LOKALIOS_GRANDINES_ID, prijungtPinigine } from './services/contract';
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

  const arGaliVykdytTx =  // nurodo ar gali dbr vykdyt transakcijas kontrakte, valdys leidimus UI'uj, pačioj sutarty valdo patikros jos kode
    !!accountas &&    // prijungta MetaMask paskyra
    arTeisingasTinklas && // pasirinktas tinkamas tinklas (HardHat Local)
    !!kontraktas &&  // 
    !arDbrVykdomaTx;  // ar dabar vykdoma tam tikra transakcija

  async function atnaujintPinigine(requestAccess = false) {

    if (!window.ethereum) {
      setAccountas(null);
      setProvideris(null);
      setKontraktas(null);
      setGrandinesId(null);
      setKlaida("MetaMask nerasta.");
      return;
    }

    const browserProvideris = new BrowserProvider(window.ethereum);

    const accountai = await browserProvideris.send(
      requestAccess ? "eth_requestAccounts" : "eth_accounts",
      []
    ) as string[];

    const tinklas = await browserProvideris.getNetwork();

    const esamosGrandinesId = BigInt(tinklas.chainId);

    setProvideris(browserProvideris);
    setGrandinesId(esamosGrandinesId);
    setAccountas(accountai[0] ?? null);

    if (accountai.length > 0 && esamosGrandinesId === LOKALIOS_GRANDINES_ID) {
      const signeris = await browserProvideris.getSigner(
        accountai[0]
      );
      setKontraktas(gautKontrakta(signeris));
    }
    else {
      setKontraktas(null);
    }

    setKlaida(null);
  }

  async function prijungtPinigine() {
    try {
      await atnaujintPinigine(true);
    }
    catch (err) {
      setKlaida(err);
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
