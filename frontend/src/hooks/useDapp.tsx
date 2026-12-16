import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode
} from "react";
import { BrowserProvider, Contract } from "ethers";
import { gautKontrakta, LOKALIOS_GRANDINES_ID } from "../services/contract";
import { type PaskyruKrepseliai, type Krepselis, type Preke, type Uzsakymas } from "../types/tipai";
import { gautKlaidosTeksta } from "../services/pagalb";

interface DappoKontekstas {
  provideris: BrowserProvider | null;
  kontraktas: Contract | null;
  accountas: string | null;
  grandinesId: bigint | null;
  pardavejas: string;
  gincuTeisejas: string;
  prekes: Preke[];
  uzsakymai: Uzsakymas[];
  klaida: string | null;
  txBusena: string;
  arDbrVykdomaTx: boolean;
  arTeisingasTinklas: boolean;
  arGaliVykdytTx: boolean;
  krepselis: Record<number, number>;
  krepselioPozicijos: Array<{ preke: Preke; kiekis: number }>;
  krepselioSuma: bigint;

  prijungtPinigine: () => Promise<void>;
  pakeistTinkla: () => Promise<void>;
  pakrautDuomenis: () => Promise<void>;
  isvalytiKlaida: () => void;
  vykdytTx: (
    pav: string,
    metodoPav: string,
    argumentai?: unknown[],
    suma?: bigint
  ) => Promise<boolean>;
  pridetKrepselin: (prekesId: number, kiekis: number) => string | null;
  pasalintIsKrepselio: (prekesId: number) => void;
  pirktKrepseli: () => Promise<boolean>;
}

const DappoKontekstas = createContext<DappoKontekstas | null>(null);

export function DappoKontekstoTeikejas({ children }: { children: ReactNode }) {
  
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

  const KREPSELIU_RAKTAS = "dapp-krepseliai"; // localStorage'ui
  
  // const [krepselis, setKrepselis] = useState<Record<number, number>>({});
  const [paskyruKrepseliai, setPaskyruKrepseliai] = useState<PaskyruKrepseliai>(() => {
    try {
      return JSON.parse(
        localStorage.getItem(KREPSELIU_RAKTAS) ?? "{}"
      ) as PaskyruKrepseliai;
    }
    catch {
      return {};
    }
  })

  // UI būsenos

  const [klaida, setKlaida] = useState<string | null>(null);
  const [txBusena, setTxBusena] = useState(""); // pvz. vykdoma..., įvykdyta
  const [arDbrVykdomaTx, setArDbrVykdomaTx] = useState(false);  // jeigu true, tai UI laikinai išjungs atitinkamus mygtukus

  const isvalytiKlaida = useCallback(() => {
    setKlaida(null);
  }, []);

  // skirta tam, kad ui'ų galėtų naujint tik naujausi piniginės/kontrakto duomenų atnaujinimai (senesni — ne)
  const piniginesAtnaujinimoNumeris = useRef(0);
  const duomenuAtnaujinimoNumeris = useRef(0);

  const arTeisingasTinklas = grandinesId === LOKALIOS_GRANDINES_ID;
  const arGaliVykdytTx =  // nurodo ar gali dbr vykdyt transakcijas kontrakte, valdys leidimus UI'uj, pačioj sutarty valdo patikros jos kode
    !!accountas &&    // prijungta MetaMask paskyra
    arTeisingasTinklas && // pasirinktas tinkamas tinklas (HardHat Local)
    !!kontraktas &&  // 
    !arDbrVykdomaTx;  // ar dabar vykdoma tam tikra transakcija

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

  const vykdytTx = useCallback(async (
    pav: string,  // bendras labelas
    metodoPav: string, // kontrakto funkcijos pav
    argumentai: any[] = [], // tos funkcijos argumentai
    suma?: bigint  // įmokėti eteriai (jei payable funkcija)
  ): Promise<boolean> => {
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
  }, [kontraktas, pakrautDuomenis]);

  // ----- KREPŠELIUI

  const paskyrosRaktas = accountas?.toLowerCase();
  const krepselis = paskyrosRaktas
    ? paskyruKrepseliai[paskyrosRaktas] ?? {}
    : {};

  // vv read-only išvestos reikšmės

  const krepselioPozicijos = prekes
    .filter((preke) => (krepselis[preke.id] ?? 0) > 0)
    .map((preke) => ({
      preke,
      kiekis: krepselis[preke.id]
    }));

  const krepselioSuma = krepselioPozicijos.reduce(
    (suma, { preke, kiekis }) => suma + preke.kainaWei * BigInt(kiekis),
    0n
  );

  // tam kad nedingt
  useEffect(() => {
    localStorage.setItem(
      KREPSELIU_RAKTAS,
      JSON.stringify(paskyruKrepseliai)
    );
  }, [paskyruKrepseliai]);

  function atnaujintDabPaskyrosKrepseli(
    naujinimoFja: (krepselis: Krepselis) => Krepselis
  ) {
    if (!paskyrosRaktas) return;

    setPaskyruKrepseliai((visiKrepseliai) => ({
      ...visiKrepseliai,  // likę lieka
      [paskyrosRaktas]: naujinimoFja(visiKrepseliai[paskyrosRaktas] ?? {})
    }));
  }

  const pridetKrepselin = useCallback(
    (prekesId: number, kiekis: number): string | null => {
      const preke = prekes.find((item) => item.id === prekesId);

      if (!preke || !Number.isInteger(kiekis) || kiekis <= 0) {
        return "Neteisingas prekės kiekis.";
      }

      const kiekisBigInt = BigInt(kiekis);
      const esamasKiekis = BigInt(krepselis[prekesId] ?? 0);  // kiek jau yra krepšy (dažnai 0)

      if (esamasKiekis + kiekisBigInt > preke.likutis) {
        return "Nepakanka prekės likučio.";
      }

      atnaujintDabPaskyrosKrepseli((krepselis) => ({
        ...krepselis,
        [prekesId]: Number(esamasKiekis + kiekisBigInt)
      }));

      // setKrepselis((esamasKrepselis) => ({
      //   ...esamasKrepselis,
      //   [prekesId]: Number(esamasKiekis + kiekisBigInt)
      // }));

      return null;
    },
    [krepselis, prekes]
  );

  const pasalintIsKrepselio = useCallback((prekesId: number) => {
    atnaujintDabPaskyrosKrepseli((krepselis) => {
      const naujasKrepselis = { ...krepselis };
      delete naujasKrepselis[prekesId];
      return naujasKrepselis;
    });

    // setKrepselis((esamasKrepselis) => {
    //   const naujasKrepselis = { ...esamasKrepselis };
    //   delete naujasKrepselis[prekesId];
    //   return naujasKrepselis;
    // });
  }, []);

  const pirktKrepseli = useCallback(async (): Promise<boolean> => {
    if (krepselioPozicijos.length === 0) return false;

    const prekiuId = krepselioPozicijos.map(({ preke }) => BigInt(preke.id));
    const kiekiai = krepselioPozicijos.map(({ kiekis }) => BigInt(kiekis));

    const pavyko = await vykdytTx(
      "Prekių pirkimas",
      "pirktPrekes",
      [prekiuId, kiekiai],
      krepselioSuma
    );

    if (pavyko) atnaujintDabPaskyrosKrepseli(() => ({}));
    return pavyko;
  }, [krepselioPozicijos, krepselioSuma, vykdytTx, atnaujintDabPaskyrosKrepseli]);

  // const pirktKrepseli = useCallback(async (): Promise<boolean> => {
  //   if (krepselioPozicijos.length === 0) return false;

  //   const prekiuId = krepselioPozicijos.map(({ preke }) => BigInt(preke.id));
  //   const kiekiai = krepselioPozicijos.map(({ kiekis }) => BigInt(kiekis));

  //   const pavyko = await vykdytTx(
  //     "Prekių pirkimas",
  //     "pirktPrekes",
  //     [prekiuId, kiekiai],
  //     krepselioSuma
  //   );

  //   if (pavyko) setKrepselis({});
  //   return pavyko;
  // }, [krepselioPozicijos, krepselioSuma, vykdytTx]);

  // useEffect(() => {
  //   void atnaujintPinigine(false);
  // }, [atnaujintPinigine]);

  // pakeitus tinklą/providerį nuskaitom duomenis per naują

  useEffect(() => {
    const atnaujinimoNumerisRef = duomenuAtnaujinimoNumeris;

    void pakrautDuomenis();

    return () => {
      atnaujinimoNumerisRef.current++;
    };
  }, [pakrautDuomenis]);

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

  return (
    <DappoKontekstas.Provider value={{
      provideris,
      kontraktas,
      accountas,
      grandinesId,
      pardavejas,
      gincuTeisejas,
      prekes,
      uzsakymai,
      klaida,
      txBusena,
      arDbrVykdomaTx,
      arTeisingasTinklas,
      arGaliVykdytTx,
      krepselis,
      krepselioPozicijos,
      krepselioSuma,
      prijungtPinigine,
      pakeistTinkla,
      pakrautDuomenis,
      isvalytiKlaida,
      vykdytTx,
      pridetKrepselin,
      pasalintIsKrepselio,
      pirktKrepseli
    }}>
      {children}
    </DappoKontekstas.Provider>
  );
}

export function useDapp(): DappoKontekstas {
  const context = useContext(DappoKontekstas);

  if (!context) {
    throw new Error("useDapp turi būti naudojamas DappoKontekstoTeikejas viduje.");
  }

  return context;
}