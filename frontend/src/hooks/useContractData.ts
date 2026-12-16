import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserProvider } from "ethers";
import { gautKontrakta } from "../services/contract";
import { gautKlaidosTeksta } from "../services/errors";
import type { Preke, Uzsakymas } from "../types/tipai";

export interface ContractDataState {
  pardavejas: string;
  patvirtintasKurjeris: string;
  gincuTeisejas: string;
  prekes: Preke[];
  uzsakymai: Uzsakymas[];
  pakrautDuomenis: () => Promise<void>;
}

export function useContractData(
  provideris: BrowserProvider | null,
  arTeisingasTinklas: boolean,
  rodytiKlaida: (klaida: string) => void
): ContractDataState {
  const [pardavejas, setPardavejas] = useState("");
  const [patvirtintasKurjeris, setPatvirtintasKurjeris] = useState("");
  const [gincuTeisejas, setGincuTeisejas] = useState("");
  const [prekes, setPrekes] = useState<Preke[]>([]);
  const [uzsakymai, setUzsakymai] = useState<Uzsakymas[]>([]);
  const duomenuAtnaujinimoNumeris = useRef(0);

  const pakrautDuomenis = useCallback(async () => {
    const atnaujinimoNumeris = ++duomenuAtnaujinimoNumeris.current;

    if (!provideris || !arTeisingasTinklas) {
      setPrekes([]);
      setUzsakymai([]);
      setPardavejas("");
      setPatvirtintasKurjeris("");
      setGincuTeisejas("");
      return;
    }

    try {
      const gautasKontraktas = gautKontrakta(provideris);
      const pardavejoAdr = await gautasKontraktas.getFunction("pardavejas")();
      const patvirtintoKurjerioAdr = await gautasKontraktas.getFunction(
        "patvirtintasKurjeris"
      )();
      const gincuTeisejoAdr = await gautasKontraktas.getFunction("gincuTeisejas")();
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
          pozicijos: Array.from(uzsakymoPozicijos).map((pozicija) => {
            const pozicijaMas = pozicija as unknown as readonly [unknown, unknown, unknown];
            return {
              prekesId: BigInt(pozicijaMas[0] as bigint),
              kiekis: BigInt(pozicijaMas[1] as bigint),
              vntKaina: BigInt(pozicijaMas[2] as bigint)
            };
          })
        });
      }

      if (atnaujinimoNumeris !== duomenuAtnaujinimoNumeris.current) return;

      setPardavejas(String(pardavejoAdr));
      setPatvirtintasKurjeris(String(patvirtintoKurjerioAdr));
      setGincuTeisejas(String(gincuTeisejoAdr));
      setPrekes(pakrautosPrekes);
      setUzsakymai(pakrautiUzsakymai);
    } catch (error) {
      if (atnaujinimoNumeris === duomenuAtnaujinimoNumeris.current) {
        rodytiKlaida("Nepavyko nuskaityti sutarties duomenų: " + gautKlaidosTeksta(error));
      }
    }
  }, [provideris, arTeisingasTinklas, rodytiKlaida]);

  useEffect(() => {
    const atnaujinimoNumerisRef = duomenuAtnaujinimoNumeris;
    void pakrautDuomenis();

    return () => {
      atnaujinimoNumerisRef.current++;
    };
  }, [pakrautDuomenis]);

  return {
    pardavejas,
    patvirtintasKurjeris,
    gincuTeisejas,
    prekes,
    uzsakymai,
    pakrautDuomenis
  };
}
