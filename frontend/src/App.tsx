import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from 'react';
import './App.css'
import Header from './components/Header'
import { BrowserProvider, Contract, formatEther, parseEther } from 'ethers';
import { gautKontrakta, KONTRAKTO_ADRESAS, LOKALIOS_GRANDINES_ID } from './services/contract';
import type { Preke, Uzsakymas } from './types/tipai';
import { arTasPatsAdresas, gautKlaidosTeksta } from './services/pagalb';
import { PrekesKorta } from './components/PrekesKorta';
import { UzsakymoKorta } from './components/UzsakymoKorta';

function App() {

  // MetaMask / piniginės duomenys

  // ethers.js objektas, leidžiantis prisjungt prie blockchain tinklo ir skaityt jo duomenis
  const [provideris, setProvideris] = useState<BrowserProvider | null>(null);

  // objektas, su kuriuo signeris galės sąveikaut su kontraktu (t.y. ale pats kontraktas)
  const [kontraktas, setKontraktas] = useState<Contract | null>(null);

  const [accountas, setAccountas] = useState<string | null>(null);

  const [grandinesId, setGrandinesId] = useState<bigint | null>(null);

  // smart kontrakto duomenys

  const [pardavejas, setPardavejas] = useState("");
  const [gincuTeisejas, setGincuTeisejas] = useState("");

  const [prekes, setPrekes] = useState<Preke[]>([]);
  const [uzsakymai, setUzsakymai] = useState<Uzsakymas[]>([]);
  const [krepselis, setKrepselis] = useState<Record<number, number>>({});

  // UI būsenos

  const [klaida, setKlaida] = useState<string | null>(null);
  const [txBusena, setTxBusena] = useState(""); // pvz. vykdoma..., įvykdyta
  const [arDbrVykdomaTx, setArDbrVykdomaTx] = useState(false);  // jeigu true, tai UI laikinai išjungs atitinkamus mygtukus

  // naujai kuriamų prekių duomenim laikyt
  const [naujosPrekesPav, setNaujosPrekesPav] = useState("");
  const [naujosPrekesKaina, setNaujosPrekesKaina] = useState("");
  const [naujosPrekesLikutis, setNaujosPrekesLikutis] = useState("");

  // skirta tam, kad ui'ų galėtų naujint tik naujausi piniginės/kontrakto duomenų atnaujinimai (senesni — ne)
  const piniginesAtnaujinimoNumeris = useRef(0);
  const duomenuAtnaujinimoNumeris = useRef(0);

  const arTeisingasTinklas = grandinesId === LOKALIOS_GRANDINES_ID;

  const arGaliVykdytTx =  // nurodo ar gali dbr vykdyt transakcijas kontrakte, valdys leidimus UI'uj, pačioj sutarty valdo patikros jos kode
    !!accountas &&    // prijungta MetaMask paskyra
    arTeisingasTinklas && // pasirinktas tinkamas tinklas (HardHat Local)
    !!kontraktas &&  // 
    !arDbrVykdomaTx;  // ar dabar vykdoma tam tikra transakcija

  const krepselioPozicijos = prekes
    .filter((preke) => (krepselis[preke.id] ?? 0) > 0)
    .map((preke) => ({
      preke,
      kiekis: krepselis[preke.id]
    }));

  const krepšelioSuma = krepselioPozicijos.reduce(
    (suma, { preke, kiekis }) => suma + preke.kainaWei * BigInt(kiekis),
    0n
  );

  // callbackai galba nidāt tikint pūnkcijans eraīnan enkraūsnan
  const atnaujintPinigine = useCallback(async (requestAccess = false) => {
    const atnaujinimoNumeris = ++piniginesAtnaujinimoNumeris.current;

    try {
      if (!window.ethereum) {
        if (atnaujinimoNumeris !== piniginesAtnaujinimoNumeris.current) return;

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

      const paskyra = accountai[0] ?? null;
      const kontraktasSuSigneriu = paskyra && esamosGrandinesId === LOKALIOS_GRANDINES_ID
        ? gautKontrakta(await browserProvideris.getSigner(paskyra))
        : null;

      if (atnaujinimoNumeris !== piniginesAtnaujinimoNumeris.current) return;

      setProvideris(browserProvideris);
      setGrandinesId(esamosGrandinesId);
      setAccountas(paskyra);
      setKontraktas(kontraktasSuSigneriu);

      setKlaida(null);
    } catch (e) {
      if (atnaujinimoNumeris !== piniginesAtnaujinimoNumeris.current) return;

      if (!requestAccess) {
        setAccountas(null);
        setProvideris(null);
        setKontraktas(null);
        setGrandinesId(null);
      }

      setKlaida(gautKlaidosTeksta(e));
    }
  }, []);

  const prijungtPinigine = useCallback(async () => {
    await atnaujintPinigine(true);
  }, [atnaujintPinigine]);

  // ===== tinklo pakeitimas (į HardHat Local)

  const pakeistTinkla = useCallback(async () => {

    if (!window.ethereum) {
      setKlaida("MetaMask nerasta.");
      return;
    }

    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: "0x7a69" }] // 31337
      });
    } catch (e) {
      const klaidosKodas = (e as { code?: number | string }).code;

      if (klaidosKodas !== 4902) {
        setKlaida(gautKlaidosTeksta(e));
        return;
      }

      try {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [{
            chainId: "0x7a69",
            chainName: "Hardhat Local",
            nativeCurrency: {
              name: "Ether",
              symbol: "ETH",
              decimals: 18
            },
            rpcUrls: ["http://127.0.0.1:8545"]
          }]
        });
      } catch (addError) {
        setKlaida(gautKlaidosTeksta(addError));
        return;
      }
    }

    await atnaujintPinigine(false);
  }, [atnaujintPinigine]);

  // ===== MetaMask paskyros / tinklo valdiklis (automat. stebėjimas)

  useEffect(() => {
    const ethereum = window.ethereum;
    const atnaujinimoNumerisRef = piniginesAtnaujinimoNumeris;

    void atnaujintPinigine(false);

    if (!ethereum) return;

    const atnaujintiPoPakeitimo = () => {
      void atnaujintPinigine(false);
    };

    const pasikeitusPaskyrom = atnaujintiPoPakeitimo;
    const pasikeitusGrandinei = atnaujintiPoPakeitimo;

    ethereum.on("accountsChanged", pasikeitusPaskyrom);
    ethereum.on("chainChanged", pasikeitusGrandinei);

    // grąžinam efekto valymo funkciją
    // joj ištrina sukurtus listenerius, kad jie nesidubliuotų po to ar šjp netrukdytų
    // nes efektas gali būt vykdomas iš naujo arba dingt kai komponentas pašalinamas
    return () => {
      atnaujinimoNumerisRef.current++;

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

  const pakrautDuomenis = useCallback(async () => {
    const atnaujinimoNumeris = ++duomenuAtnaujinimoNumeris.current;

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

      // === užsakymų nuskaitymas

      const uzsakymoIdSkaitliukas = Number(
        await gautasKontraktas.getFunction("uzsakymoIdSkaitliukas")()
      );

      const pakrautiUzsakymai: Uzsakymas[] = [];

      for (let id = 1; id < uzsakymoIdSkaitliukas; id++) {

        const uzsakymas = await gautasKontraktas.getFunction("gautUzsakymoDuomenis")(id);

        const uzsakymoPozicijos = await gautasKontraktas.getFunction("gautUzsakymoPozicijas")(id);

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

      if (atnaujinimoNumeris !== duomenuAtnaujinimoNumeris.current) return;

      setPardavejas(String(pardavejoAdr));
      setGincuTeisejas(String(gincuTeisejoAdr));
      setPrekes(pakrautosPrekes);
      setUzsakymai(pakrautiUzsakymai);

    } catch (e) {
      if (atnaujinimoNumeris === duomenuAtnaujinimoNumeris.current) {
        setKlaida("Nepavyko nuskaityti sutarties duomenų: " + gautKlaidosTeksta(e));
      }
    }
  }, [provideris, arTeisingasTinklas]);

  // pakeitus tinklą/providerį nuskaitom duomenis per naują

  useEffect(() => {
    const atnaujinimoNumerisRef = duomenuAtnaujinimoNumeris;

    void pakrautDuomenis();

    return () => {
      atnaujinimoNumerisRef.current++;
    };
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
      return false;
    }

    setArDbrVykdomaTx(true);
    setKlaida(null);
    setTxBusena(`${pav}: laukiamas patvirtinimas MetaMask...`);

    try {
      const contractMethod = kontraktas.getFunction(metodoPav);

      const tx = suma === undefined
        ? await contractMethod(...argumentai)
        : await contractMethod(...argumentai, { value: suma });

      setTxBusena(`${pav}: transakcija išsiųsta. Laukiama patvirtinimo...`);

      const receipt = await tx.wait();

      if (!receipt || receipt.status !== 1) {
        throw new Error("Transakcija nebuvo sėkmingai patvirtinta.");
      }

      setTxBusena(`${pav}: sėkmingai patvirtinta!`);

      await pakrautDuomenis();
      return true;

    }
    catch (e) {
      setKlaida(gautKlaidosTeksta(e));
      setTxBusena("");
      return false;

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

  // ===== KREPŠELIS IR PREKIŲ PIRKIMAS =====

  function pridetKrepselin(prekesId: number, kiekis: number) {
    const preke = prekes.find((p) => p.id === prekesId);

    if (!preke || !Number.isInteger(kiekis) || kiekis <= 0) {
      setKlaida("Neteisingas prekės kiekis.");
      return;
    }

    const kiekisBigInt = BigInt(kiekis);
    const esamasKiekis = BigInt(krepselis[prekesId] ?? 0);  // krepšely

    if (esamasKiekis + kiekisBigInt > preke.likutis) {
      setKlaida("Nepakanka prekės likučio.");
      return;
    }

    setKrepselis((esamasKrepselis) => ({
      ...esamasKrepselis,
      [prekesId]: Number(esamasKiekis + kiekisBigInt)
    }));
    setKlaida(null);
  }

  function pasalintIsKrepselio(prekesId: number) {
    setKrepselis((esamasKrepselis) => {
      const naujasKrepselis = { ...esamasKrepselis };
      delete naujasKrepselis[prekesId];
      return naujasKrepselis;
    });
  }

  async function pirktKrepseli() {
    if (krepselioPozicijos.length === 0) return;

    const prekiuId = krepselioPozicijos.map(({ preke }) => BigInt(preke.id));
    const kiekiai = krepselioPozicijos.map(({ kiekis }) => BigInt(kiekis));

    const pavyko = await vykdytTx(
      "Prekių pirkimas",
      "pirktPrekes",
      [prekiuId, kiekiai],
      krepšelioSuma
    );

    if (pavyko) setKrepselis({});
  }

  // ===== PATS UI =====

  return (
    <>
      <Header
        accountas={accountas}
        grandinesId={grandinesId}
        arTeisingasTinklas={arTeisingasTinklas}
        prijungtPinigineFja={prijungtPinigine}
        pakeistTinklaFja={pakeistTinkla} />

        {txBusena && (
          <div className="message">
            {txBusena}
          </div>
        )}

        {klaida && (
          <div className="error" role="alert">
            {klaida}
          </div>
        )}

        {!arTeisingasTinklas && (
          <div className="warning">
            Prijunk MetaMask prie Hardhat Local tinklo,
            kad galėtum naudotis aplikacija.
          </div>
        )}

        <hr />

        <section>
          <h2>Sutarties informacija</h2>
          <p>
            Sutarties adresas: {KONTRAKTO_ADRESAS}
          </p>
          <p>
            Pardavėjas: {pardavejas || "–"}
          </p>
          <p>
            Ginčų teisėjas: {gincuTeisejas || "–"}
          </p>
        </section>

        {/* PREKIŲ SĄRAŠAS */}

        <section>
          <h2>Prekės</h2>
          <div className="grid">
            {prekes.map((preke) => (
              <PrekesKorta
                key={preke.id}
                preke={preke}
                arGaliVykdytTx={arGaliVykdytTx}
                pridetKrepselin={pridetKrepselin}
              />
            ))}
          </div>
          {prekes.length === 0 && (
            <p>Prekių nėra.</p>
          )}
        </section>

        {/* KREPŠELIS */}

        <section className="panel">
          <h2>Krepšelis</h2>

          {krepselioPozicijos.map(({ preke, kiekis }) => (
            <div className="cart-item" key={preke.id}>
              <span>{preke.pav} × {kiekis}</span>
              <span>{formatEther(preke.kainaWei * BigInt(kiekis))} ETH</span>
              <button onClick={() => pasalintIsKrepselio(preke.id)}>
                Pašalinti
              </button>
            </div>
          ))}

          {krepselioPozicijos.length === 0 ? (
            <p>Krepšelis tuščias.</p>
          ) : (
            <>
              <p><strong>Bendra suma: {formatEther(krepšelioSuma)} ETH</strong></p>
              <button
                disabled={!arGaliVykdytTx}
                onClick={() => void pirktKrepseli()}
              >
                Pirkti visas prekes
              </button>
            </>
          )}
        </section>

        {/* NAUJOS PREKĖS PRIDĖJIMAS */}

        {accountas &&
          pardavejas &&
          arTasPatsAdresas(accountas, pardavejas) && (
            <section className="panel">
              <h2>Pridėti naują prekę</h2>

              <form onSubmit={pridetPreke}>

                <label>
                  Pavadinimas
                  <input
                    value={naujosPrekesPav}
                    onChange={(e) =>
                      setNaujosPrekesPav(e.target.value)
                    }
                  />
                </label>
                <br />
                <label>
                  Kaina (ETH)
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={naujosPrekesKaina}
                    onChange={(e) =>
                      setNaujosPrekesKaina(e.target.value)
                    }
                  />
                </label>
                <br />
                <label>
                  Kiekis
                  <input
                    type="number"
                    min="1"
                    value={naujosPrekesLikutis}
                    onChange={(e) =>
                      setNaujosPrekesLikutis(e.target.value)
                    }
                  />
                </label>
                <br />
                <button disabled={!arGaliVykdytTx}>
                  Pridėti prekę
                </button>

              </form>
            </section>
          )}

        <hr />

        {/* UŽSAKYMŲ SĄRAŠAS */}

        <section>
          <h2>Užsakymai</h2>

          {uzsakymai.map((uzsakymas) => (
            <UzsakymoKorta
              key={uzsakymas.id}
              uzsakymas={uzsakymas}
              accountas={accountas}
              pardavejas={pardavejas}
              gincuTeisejas={gincuTeisejas}
              arGaliVykdytTx={arGaliVykdytTx}
              vykdytTx={vykdytTx}
            />
          ))}

          {uzsakymai.length === 0 && (
            <p>Užsakymų nėra.</p>
          )}
        </section>

        <footer>
          <p>
            Prekių pirkimo ir pristatymo DApp
          </p>
        </footer>

    </>
  )

  
}

export default App
