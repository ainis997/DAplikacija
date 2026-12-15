import { useDapp } from "../hooks/useDapp";
import { KONTRAKTO_ADRESAS } from "../services/contract";
import { formatEther } from "ethers";

export function KrepselioPsl(
    //
) {
    const {
      pardavejas,
      gincuTeisejas,
      txBusena,
      arTeisingasTinklas,
      arGaliVykdytTx,
      krepselioPozicijos,
      krepselioSuma,
      pasalintIsKrepselio,
      pirktKrepseli
    } = useDapp();

  return (
    <main className="page">

      {txBusena && (
        <div className="message">
          {txBusena}
        </div>
      )}

      {!arTeisingasTinklas && (
        <div className="warning">
          Prijunk MetaMask prie Hardhat Local tinklo,
          kad galėtum naudotis aplikacija.
        </div>
      )}

      <hr />

      <section className="contract-info">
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
          <div className="cart-summary">
            <p><strong>Bendra suma: {formatEther(krepselioSuma)} ETH</strong></p>
            <button
              disabled={!arGaliVykdytTx}
              onClick={() => void pirktKrepseli()}
            >
              Pirkti visas prekes
            </button>
          </div>
        </>
        )}
      </section>

      <hr />
    </main>
  )
}