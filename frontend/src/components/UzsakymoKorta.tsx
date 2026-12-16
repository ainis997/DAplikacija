import type { Uzsakymas } from "../types/tipai";
import { useUzsakymoKorta } from "../hooks/useUzsakymoKorta";
import { GincoIrodymai } from "./GincoIrodymai";
import { UzsakymoSantrauka } from "./UzsakymoSantrauka";
import { UzsakymoVeiksmai } from "./UzsakymoVeiksmai";
import "./UzsakymoKorta.css";

interface UzsakymoKortaProps {
  uzsakymas: Uzsakymas;
  accountas: string | null;
  pardavejas: string;
  patvirtintasKurjeris: string;
  gincuTeisejas: string;
  arGaliVykdytTx: boolean;
  vykdytTx: (
    label: string,
    method: string,
    args?: unknown[]
  ) => Promise<boolean>;
}

export function UzsakymoKorta({
  uzsakymas,
  accountas,
  pardavejas,
  patvirtintasKurjeris,
  gincuTeisejas,
  arGaliVykdytTx,
  vykdytTx
}: UzsakymoKortaProps) {
  const veiksmai = useUzsakymoKorta({
    uzsakymas,
    accountas,
    pardavejas,
    patvirtintasKurjeris,
    gincuTeisejas,
    vykdytTx
  });

  return (
    <article className="card uzsakymas-card">
      <UzsakymoSantrauka uzsakymas={uzsakymas} />

      <UzsakymoVeiksmai
        uzsakymas={uzsakymas}
        arGaliVykdytTx={arGaliVykdytTx}
        vykdytTx={vykdytTx}
        arPirkejas={veiksmai.arPirkejas}
        arKurjeris={veiksmai.arKurjeris}
        arPardavejas={veiksmai.arPardavejas}
        arGincuTeisejas={veiksmai.arGincuTeisejas}
        arPristatymasPavelavo={veiksmai.arPristatymasPavelavo}
        arPatvirtinimasPavelavo={veiksmai.arPatvirtinimasPavelavo}
        patvirtintasKurjeris={patvirtintasKurjeris}
        kurjerioAdresas={veiksmai.kurjerioAdresas}
        setKurjerioAdresas={veiksmai.setKurjerioAdresas}
        priskirtKurjeri={veiksmai.priskirtKurjeri}
        pirkejoIrodymuTekstas={veiksmai.pirkejoIrodymuTekstas}
        setPirkejoIrodymuTekstas={veiksmai.setPirkejoIrodymuTekstas}
        pradetGinca={veiksmai.pradetGinca}
        pardavejoIrodymuTekstas={veiksmai.pardavejoIrodymuTekstas}
        setPardavejoIrodymuTekstas={veiksmai.setPardavejoIrodymuTekstas}
        pateiktPardavejoIrodyma={veiksmai.pateiktPardavejoIrodyma}
        klaida={veiksmai.klaida}
      />

      <GincoIrodymai
        uzsakymas={uzsakymas}
        pirkejoIrodymas={veiksmai.pirkejoIrodymas}
        pardavejoIrodymas={veiksmai.pardavejoIrodymas}
      />
    </article>
  );
}
