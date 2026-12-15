import { useDapp } from "../hooks/useDapp";

export function GincuPsl(
  //
) {
  const {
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

      {!arTeisingasTinklas && (
        <div className="warning">
          Prijunk MetaMask prie Hardhat Local tinklo,
          kad galėtum naudotis aplikacija.
        </div>
      )}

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