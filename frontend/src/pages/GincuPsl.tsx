import Header from "../components/Header";
import { useDapp } from "../hooks/useDapp";
import { KONTRAKTO_ADRESAS, prijungtPinigine } from "../services/contract";

export function GincuPsl(
  //
) {
  const {
    provideris,
    kontraktas,
    accountas,
    grandinesId,
    pardavejas,
    gincuTeisejas,
    prekes,
    uzsakymai,
    klaida,
    txBusena,
    arDbrVykdomaTx,
    arTeisingasTinklas,
    arGaliVykdytTx,
    vykdytTx,
    pakeistTinkla
  } = useDapp();

  return (
    <>
      <Header
        accountas={accountas}
        grandinesId={grandinesId}
        arTeisingasTinklas={arTeisingasTinklas}
        prijungtPinigineFja={prijungtPinigine}
        pakeistTinklaFja={pakeistTinkla} />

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

      <section>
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
    </>
  )
}