import { useDapp } from "../hooks/useDapp";
import { formatEther } from "ethers";

export function KrepselioPsl(
    //
) {
    const {
      accountas,
      txBusena,
      arTeisingasTinklas,
      arGaliVykdytTx,
      arGaliPirktiPrekes,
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

      {accountas && !arGaliPirktiPrekes && (
        <div className="warning">
          Pardavėjas, kurjeriai ir ginčų teisėjas negali pirkti prekių.
        </div>
      )}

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
              disabled={!arGaliVykdytTx || !arGaliPirktiPrekes}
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