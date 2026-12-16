import { useCallback, useEffect, useMemo, useState } from "react";
import type { Krepselis, PaskyruKrepseliai, Preke } from "../types/tipai";

const KREPSELIU_RAKTAS = "dapp-krepseliai";

export interface CartState {
  krepselis: Krepselis;
  krepselioPozicijos: Array<{ preke: Preke; kiekis: number }>;
  krepselioSuma: bigint;
  pridetKrepselin: (prekesId: number, kiekis: number) => string | null;
  pasalintIsKrepselio: (prekesId: number) => void;
  pirktKrepseli: () => Promise<boolean>;
}

export function useCart(
  accountas: string | null,
  prekes: Preke[],
  arGaliPirktiPrekes: boolean,
  vykdytTx: (
    pav: string,
    metodoPav: string,
    argumentai?: unknown[],
    suma?: bigint
  ) => Promise<boolean>
): CartState {
  const [paskyruKrepseliai, setPaskyruKrepseliai] = useState<PaskyruKrepseliai>(() => {
    try {
      return JSON.parse(
        localStorage.getItem(KREPSELIU_RAKTAS) ?? "{}"
      ) as PaskyruKrepseliai;
    } catch {
      return {};
    }
  });

  const paskyrosRaktas = accountas?.toLowerCase();
  const krepselis = useMemo(
    () => paskyrosRaktas
      ? paskyruKrepseliai[paskyrosRaktas] ?? {}
      : {},
    [paskyruKrepseliai, paskyrosRaktas]
  );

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

  useEffect(() => {
    localStorage.setItem(
      KREPSELIU_RAKTAS,
      JSON.stringify(paskyruKrepseliai)
    );
  }, [paskyruKrepseliai]);

  const atnaujintDabartinesPaskyrosKrepseli = useCallback(
    (naujinimoFja: (krepselis: Krepselis) => Krepselis) => {
      if (!paskyrosRaktas) return;

      setPaskyruKrepseliai((visiKrepseliai) => ({
        ...visiKrepseliai,
        [paskyrosRaktas]: naujinimoFja(visiKrepseliai[paskyrosRaktas] ?? {})
      }));
    },
    [paskyrosRaktas]
  );

  const pridetKrepselin = useCallback(
    (prekesId: number, kiekis: number): string | null => {
      if (!arGaliPirktiPrekes) {
        return "Ši paskyra negali pirkti prekių.";
      }

      const preke = prekes.find((item) => item.id === prekesId);

      if (!preke || !Number.isInteger(kiekis) || kiekis <= 0) {
        return "Neteisingas prekės kiekis.";
      }

      const kiekisBigInt = BigInt(kiekis);
      const esamasKiekis = BigInt(krepselis[prekesId] ?? 0);

      if (esamasKiekis + kiekisBigInt > preke.likutis) {
        return "Nepakanka prekės likučio.";
      }

      atnaujintDabartinesPaskyrosKrepseli((esamasKrepselis) => ({
        ...esamasKrepselis,
        [prekesId]: Number(esamasKiekis + kiekisBigInt)
      }));

      return null;
    },
    [arGaliPirktiPrekes, atnaujintDabartinesPaskyrosKrepseli, krepselis, prekes]
  );

  const pasalintIsKrepselio = useCallback((prekesId: number) => {
    atnaujintDabartinesPaskyrosKrepseli((esamasKrepselis) => {
      const naujasKrepselis = { ...esamasKrepselis };
      delete naujasKrepselis[prekesId];
      return naujasKrepselis;
    });
  }, [atnaujintDabartinesPaskyrosKrepseli]);

  const pirktKrepseli = useCallback(async (): Promise<boolean> => {
    if (!arGaliPirktiPrekes || krepselioPozicijos.length === 0) return false;

    const prekiuId = krepselioPozicijos.map(({ preke }) => BigInt(preke.id));
    const kiekiai = krepselioPozicijos.map(({ kiekis }) => BigInt(kiekis));

    const pavyko = await vykdytTx(
      "Prekių pirkimas",
      "pirktPrekes",
      [prekiuId, kiekiai],
      krepselioSuma
    );

    if (pavyko) {
      atnaujintDabartinesPaskyrosKrepseli(() => ({}));
    }

    return pavyko;
  }, [
    atnaujintDabartinesPaskyrosKrepseli,
    arGaliPirktiPrekes,
    krepselioPozicijos,
    krepselioSuma,
    vykdytTx
  ]);

  return {
    krepselis,
    krepselioPozicijos,
    krepselioSuma,
    pridetKrepselin,
    pasalintIsKrepselio,
    pirktKrepseli
  };
}
