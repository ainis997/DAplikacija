import { useDapp } from "../hooks/useDapp";
import { KONTRAKTO_ADRESAS } from "../services/contract";

export function GincuPsl(
  //
) {
  const {
    pardavejas,
    gincuTeisejas,
    klaida,
    txBusena,
    arTeisingasTinklas
  } = useDapp();

  return (
    <main className="page">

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

      <h2>Ginčai</h2>

      <p>...</p>

      <footer>
        <p>
          Prekių pirkimo ir pristatymo DApp
        </p>
      </footer>
    </main>
  )
}