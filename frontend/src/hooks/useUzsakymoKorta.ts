import { useState, type SyntheticEvent } from "react";
import { isAddress, keccak256, toUtf8Bytes } from "ethers";
import { arTasPatsAdresas } from "../services/pagalb";
import { gautIrodyma, irasytIrodyma } from "../services/irodymai";
import type { Uzsakymas } from "../types/tipai";

type VykdytTx = (
  label: string,
  method: string,
  args?: unknown[]
) => Promise<boolean>;

interface UseUzsakymoKortaParams {
  uzsakymas: Uzsakymas;
  accountas: string | null;
  pardavejas: string;
  patvirtintasKurjeris: string;
  gincuTeisejas: string;
  vykdytTx: VykdytTx;
}

export function useUzsakymoKorta({
  uzsakymas,
  accountas,
  pardavejas,
  patvirtintasKurjeris,
  gincuTeisejas,
  vykdytTx
}: UseUzsakymoKortaParams) {
  const [kurjerioAdresas, setKurjerioAdresas] = useState("");
  const [pirkejoIrodymuTekstas, setPirkejoIrodymuTekstas] = useState("");
  const [pardavejoIrodymuTekstas, setPardavejoIrodymuTekstas] = useState("");
  const [pirkejoIrodymas, setPirkejoIrodymas] = useState(() =>
    gautIrodyma(uzsakymas.id, "pirkejo")
  );
  const [pardavejoIrodymas, setPardavejoIrodymas] = useState(() =>
    gautIrodyma(uzsakymas.id, "pardavejo")
  );
  const [klaida, setKlaida] = useState("");

  const arPirkejas =
    !!accountas && arTasPatsAdresas(accountas, uzsakymas.pirkejas);
  const arKurjeris =
    !!accountas && arTasPatsAdresas(accountas, uzsakymas.kurjeris);
  const arPardavejas =
    !!accountas && arTasPatsAdresas(accountas, pardavejas);
  const arGincuTeisejas =
    !!accountas && arTasPatsAdresas(accountas, gincuTeisejas);

  const dabar = Date.now() / 1000;
  const arPristatymasPavelavo =
    dabar >= Number(uzsakymas.pristatymoTerminas);
  const arPatvirtinimasPavelavo =
    dabar >= Number(uzsakymas.patvirtinimoTerminas);

  function priskirtKurjeri(event: SyntheticEvent) {
    event.preventDefault();
    setKlaida("");

    if (!isAddress(kurjerioAdresas)) {
      setKlaida("Neteisingas kurjerio adresas.");
      return;
    }

    if (!arTasPatsAdresas(kurjerioAdresas, patvirtintasKurjeris)) {
      setKlaida("Galima priskirti tik patvirtintą kurjerį.");
      return;
    }

    if (
      arTasPatsAdresas(kurjerioAdresas, uzsakymas.pirkejas) ||
      arTasPatsAdresas(kurjerioAdresas, pardavejas)
    ) {
      setKlaida("Kurjeris negali būti pirkėjas arba pardavėjas.");
      return;
    }

    void vykdytTx(
      "Užsakymo patvirtinimas",
      "patvirtintUzsakyma",
      [uzsakymas.id, kurjerioAdresas]
    );
  }

  async function pradetGinca(event: SyntheticEvent) {
    event.preventDefault();
    setKlaida("");

    if (!pirkejoIrodymuTekstas.trim()) {
      setKlaida("Įvesk ginčo įrodymus.");
      return;
    }

    const maisa = keccak256(toUtf8Bytes(pirkejoIrodymuTekstas));
    const pavyko = await vykdytTx(
      "Ginčo pradėjimas",
      "pradetGinca",
      [uzsakymas.id, maisa]
    );

    if (pavyko) {
      const irasyta = irasytIrodyma(
        uzsakymas.id,
        "pirkejo",
        pirkejoIrodymuTekstas,
        maisa
      );

      if (!irasyta) {
        setKlaida("Blokų grandinėje įrašyta maiša, bet įrodymai nepavyko išsaugoti naršyklėje.");
      }

      setPirkejoIrodymas({
        tekstas: pirkejoIrodymuTekstas,
        maisa
      });
      setPirkejoIrodymuTekstas("");
    }
  }

  async function pateiktPardavejoIrodyma(event: SyntheticEvent) {
    event.preventDefault();
    setKlaida("");

    if (!pardavejoIrodymuTekstas.trim()) {
      setKlaida("Įvesk atsakymo įrodymus.");
      return;
    }

    const maisa = keccak256(toUtf8Bytes(pardavejoIrodymuTekstas));
    const pavyko = await vykdytTx(
      "Pardavėjo įrodymų pateikimas",
      "pateiktPardavejoIrodymuMaisa",
      [uzsakymas.id, maisa]
    );

    if (pavyko) {
      const irasyta = irasytIrodyma(
        uzsakymas.id,
        "pardavejo",
        pardavejoIrodymuTekstas,
        maisa
      );

      if (!irasyta) {
        setKlaida("Blokų grandinėje įrašyta maiša, bet įrodymai nepavyko išsaugoti naršyklėje.");
      }

      setPardavejoIrodymas({
        tekstas: pardavejoIrodymuTekstas,
        maisa
      });
      setPardavejoIrodymuTekstas("");
    }
  }

  return {
    kurjerioAdresas,
    setKurjerioAdresas,
    pirkejoIrodymuTekstas,
    setPirkejoIrodymuTekstas,
    pardavejoIrodymuTekstas,
    setPardavejoIrodymuTekstas,
    pirkejoIrodymas,
    pardavejoIrodymas,
    klaida,
    arPirkejas,
    arKurjeris,
    arPardavejas,
    arGincuTeisejas,
    arPristatymasPavelavo,
    arPatvirtinimasPavelavo,
    priskirtKurjeri,
    pradetGinca,
    pateiktPardavejoIrodyma
  };
}
