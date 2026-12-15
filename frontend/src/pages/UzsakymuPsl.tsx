import { UzsakymoKorta } from "../components/UzsakymoKorta";
import { useDapp } from "../hooks/useDapp";

export function UzsakymuPsl(
  //
) {
  const {
    accountas,
    pardavejas,
    gincuTeisejas,
    uzsakymai,
    txBusena,
    arTeisingasTinklas,
    arGaliVykdytTx,
    vykdytTx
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

      {/* UŽSAKYMŲ SĄRAŠAS */}
      
      <section>
        <h2>Užsakymai</h2>

        <div className="orders-grid">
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
        </div>

        {uzsakymai.length === 0 && (
          <p>Užsakymų nėra.</p>
        )}
      </section>

      <footer>
        <p>
          Prekių pirkimo ir pristatymo DApp
        </p>
      </footer>
    </main>
  )
}