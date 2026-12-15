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