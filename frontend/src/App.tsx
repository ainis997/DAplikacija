import { useState, useEffect, type SyntheticEvent } from 'react';
import './App.css'
import Header from './components/Header'
import { BrowserProvider, Contract, parseEther } from 'ethers';
import { gautKontrakta, LOKALIOS_GRANDINES_ID, prijungtPinigine } from './services/contract';
import deployment from "./contracts/deployment.json";  // importinam jsoną su kontrakto deploymento duomenim (adresu ir abi)
import type { Preke, Uzsakymas } from './types/tipai';
import { gautKlaidosTeksta } from './services/pagalb';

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
  const [txBusena, setTxBusena] = useState(""); // pvz. vykdoma..., įvykdyta
  const [arDbrVykdomaTx, setArDbrVykdomaTx] = useState(false);  // jeigu true, tai UI laikinai išjungs atitinkamus mygtukus

  // naujai kuriamų prekių duomenim laikyt
  const [naujosPrekesPav, setNaujosPrekesPav] = useState("");
  const [naujosPrekesKaina, setNaujosPrekesKaina] = useState("");
  const [naujosPrekesLikutis, setNaujosPrekesLikutis] = useState("");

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
    catch (e) {
      setKlaida(gautKlaidosTeksta(e));
    }
  }

  // ===== tinklo pakeitimas (į HardHat Local)

  // fja nepridės automatiškai tinklo jei dar nepridėtas
  async function pakeistTinkla() {

    if (!window.ethereum) {
      setKlaida("MetaMask nerasta.");
      return;
    }

    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: "0x7a69" }] // 31337
      });

      await atnaujintPinigine(false);
    } catch (e) {
      setKlaida(gautKlaidosTeksta(e));
    }
  }

  // ===== MetaMask paskyros / tinklo valdiklis (automat. stebėjimas)

  useEffect(() => {
    const ethereum = window.ethereum;

    atnaujintPinigine(false).catch((err) => {
      setKlaida(err);
    });

    if (!ethereum) return;

    const pasikeitusPaskyrom = () => {
      atnaujintPinigine(false);
    };

    const pasikeitusGrandinei = () => {
      atnaujintPinigine(false);
    };

    ethereum.on("accountsChanged", pasikeitusPaskyrom);
    ethereum.on("chainChanged", pasikeitusGrandinei);

    // grąžinam efekto valymo funkciją
    // joj ištrina sukurtus listenerius, kad jie nesidubliuotų po to ar šjp netrukdytų
    // nes efektas gali būt vykdomas iš naujo arba dingt kai komponentas pašalinamas
    return () => {
      ethereum.removeListener?.(
        "accountsChanged",
        pasikeitusPaskyrom
      );

      ethereum.removeListener?.(
        "chainChanged",
        pasikeitusGrandinei
      );
    };
  }, [atnaujintPinigine]);

  // ===== prekių ir užsakymų nuskaitymas iš kontrakto

  async function pakrautDuomenis() {

    if (!provideris || !arTeisingasTinklas) {
      setPrekes([]);
      setUzsakymai([]);
      setPardavejas("");
      setGincuTeisejas("");
      return;
    }

    try {
      const gautasKontraktas = gautKontrakta(provideris);

      // pardavėjo ir ginčų teisėjo adresai

      const pardavejoAdr = await gautasKontraktas.getFunction("pardavejas")();  // su ličnu () iškart vietoj iškviečiam

      const gincuTeisejoAdr = await gautasKontraktas.getFunction("gincuTeisejas")();

      setPardavejas(String(pardavejoAdr));
      setGincuTeisejas(String(gincuTeisejoAdr));

      // === prekių nuskaitymas

      const prekesIdSkaitliukas = Number(
        await gautasKontraktas.getFunction("prekesIdSkaitliukas")()
      );

      const pakrautosPrekes: Preke[] = [];

      for (let id = 1; id < prekesIdSkaitliukas; id++) {

        const preke = await gautasKontraktas.getFunction("prekes")(id);

        pakrautosPrekes.push({
          id,
          pav: String(preke[0]),
          kainaWei: BigInt(preke[1]),
          likutis: BigInt(preke[2])
        });
      }

      setPrekes(pakrautosPrekes);

      // === užsakymų nuskaitymas

      const uzsakymoIdSkaitliukas = Number(
        await gautasKontraktas.getFunction("uzsakymoIdSkaitliukas")()
      );

      const pakrautiUzsakymai: Uzsakymas[] = [];

      for (let id = 1; id < uzsakymoIdSkaitliukas; id++) {

        const uzsakymas = await gautasKontraktas.getFunction("gautiUzsakymoDuomenis")(id);

        const uzsakymoPozicijos = await gautasKontraktas.getFunction("gautiUzsakymoPozicijas")(id);

        pakrautiUzsakymai.push({
          id,
          pirkejas: String(uzsakymas[0]),
          kurjeris: String(uzsakymas[1]),
          suma: BigInt(uzsakymas[2]),
          escrow: BigInt(uzsakymas[3]),
          statusas: Number(uzsakymas[4]),
          sukurta: BigInt(uzsakymas[5]),
          pristatymoTerminas: BigInt(uzsakymas[6]),
          patvirtinimoTerminas: BigInt(uzsakymas[7]),
          pirkejoIrodymuHash: String(uzsakymas[8]),
          pardavejoIrodymuHash: String(uzsakymas[9]),
          pozicijos: Array.from(uzsakymoPozicijos).map((pozic: any) => ({
            prekesId: BigInt(pozic[0]),
            kiekis: BigInt(pozic[1]),
            vntKaina: BigInt(pozic[2])
          }))
        });
      }

      setUzsakymai(pakrautiUzsakymai);

    } catch (e) {
      setKlaida("Nepavyko nuskaityti sutarties duomenų: " + e);
    }
  }

  // pakeitus tinklą/providerį nuskaitom duomenis per naują

  useEffect(() => {
    void pakrautDuomenis();
  }, [pakrautDuomenis]);

  // ===== TRANSAKCIJŲ VYKDYMAS =====

  async function vykdytTx(
    pav: string,  // bendras labelas
    metodoPav: string, // kontrakto funkcijos pav
    argumentai: any[] = [], // tos funkcijos argumentai
    suma?: bigint  // įmokėti eteriai (jei payable funkcija)
  ) {
    if (!kontraktas) {
      setKlaida("Pirmiausia prijunk MetaMask prie tinkamos paskyros ir tinklo.");
      return;
    }

    setArDbrVykdomaTx(true);
    setKlaida(null);
    setTxBusena(`${pav}: laukiamas patvirtinimas MetaMask...`);

    try {
      const contractMethod = kontraktas.getFunction(metodoPav);

      const tx = suma === undefined
        ? await contractMethod(...argumentai)
        : await contractMethod(...argumentai, { suma });

      setTxBusena(`${pav}: transakcija išsiųsta. Laukiama patvirtinimo...`);

      const receipt = await tx.wait();

      if (!receipt || receipt.status !== 1) {
        throw new Error("Transakcija nebuvo sėkmingai patvirtinta.");
      }

      setTxBusena(`${pav}: sėkmingai patvirtinta!`);

      await pakrautDuomenis();

    }
    catch (e) {
      setKlaida(gautKlaidosTeksta(e));
      setTxBusena("");

    }
    finally {
      setArDbrVykdomaTx(false);
    }
  }

  // ===== NAUJOS PREKĖS PRIDĖJIMAS =====

  async function pridetPreke(e: SyntheticEvent) {
    e.preventDefault();

    try {
      const kaina = parseEther(naujosPrekesKaina);
      const likutis = BigInt(naujosPrekesLikutis);

      if (
        !naujosPrekesPav.trim() ||
        kaina <= 0n ||
        likutis <= 0n
      ) {
        throw new Error("Pertikrinkite įvestus prekės duomenis.");
      }

      await vykdytTx("Prekės pridėjimas", "pridetPreke", [naujosPrekesPav.trim(), kaina, likutis]);

    } catch (e) {
      setKlaida(gautKlaidosTeksta(e));
    }
  }

  // ===== PREKĖS PIRKIMAS =====

  async function pirktPreke(prekesId: number, kiekis: number) {
    
    const preke = prekes.find((p) => p.id === prekesId);

    if (!preke || !Number.isInteger(kiekis) || kiekis <= 0) {
      setKlaida("Neteisingas prekės kiekis.");
      return;
    }

    const kiekisBigInt = BigInt(kiekis);

    if (kiekisBigInt > preke.likutis) {
      setKlaida("Nepakanka prekės likučio.");
      return;
    }

    const totalPrice = preke.kainaWei * kiekisBigInt;

    await vykdytTx("Prekių pirkimas", "pirktPrekes", [[BigInt(prekesId)], [kiekisBigInt]], totalPrice);
  }

  // ===== PATS UI =====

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
