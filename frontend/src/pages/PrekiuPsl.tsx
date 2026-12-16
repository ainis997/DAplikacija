import { useState } from "react";
import { NaujosPrekesForma } from "../components/NaujosPrekesForma";
import { PrekiuSarasas } from "../components/PrekiuSarasas";
import { useDapp } from "../hooks/useDapp";
import { arTasPatsAdresas } from "../services/pagalb";

export function PrekiuPsl() {
  const {
    accountas,
    pardavejas,
    prekes,
    txBusena,
    arTeisingasTinklas,
    arGaliVykdytTx,
    vykdytTx,
    pridetKrepselin
  } = useDapp();

  const [vietineKlaida, setVietineKlaida] = useState<string | null>(null);

  const arPardavejas =
    !!accountas &&
    !!pardavejas &&
    arTasPatsAdresas(accountas, pardavejas);

  function pridetiPrekeKrepselin(prekesId: number, kiekis: number) {
    setVietineKlaida(pridetKrepselin(prekesId, kiekis));
  }

  return (
    <main className="page">
      {txBusena && <div className="message">{txBusena}</div>}

      {vietineKlaida && (
        <div className="error" role="alert">
          {vietineKlaida}
        </div>
      )}

      {!arTeisingasTinklas && (
        <div className="warning">
          Prijunk MetaMask prie Hardhat Local tinklo,
          kad galėtum naudotis aplikacija.
        </div>
      )}

      <hr />

      <PrekiuSarasas
        prekes={prekes}
        arPardavejas={arPardavejas}
        arGaliVykdytTx={arGaliVykdytTx}
        pridetKrepselin={pridetiPrekeKrepselin}
        vykdytTx={vykdytTx}
      />

      {arPardavejas && (
        <NaujosPrekesForma
          arGaliVykdytTx={arGaliVykdytTx}
          vykdytTx={vykdytTx}
          onKlaida={setVietineKlaida}
        />
      )}

      <hr />
    </main>
  );
}
