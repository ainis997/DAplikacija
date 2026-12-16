import { UzsakymoKorta } from "../components/UzsakymoKorta";
import { useDapp } from "../hooks/useDapp";
import { arTasPatsAdresas } from "../services/pagalb";

export function UzsakymuPsl(
  //
) {
  const {
    accountas,
    pardavejas,
    patvirtintasKurjeris,
    gincuTeisejas,
    uzsakymai,
    txBusena,
    arTeisingasTinklas,
    arGaliVykdytTx,
    vykdytTx
  } = useDapp();

  const arGaliMatytiVisusUzsakymus =
    !!accountas &&
    (arTasPatsAdresas(accountas, pardavejas) ||
      arTasPatsAdresas(accountas, patvirtintasKurjeris) ||
      arTasPatsAdresas(accountas, gincuTeisejas));
  const rodomiUzsakymai = arGaliMatytiVisusUzsakymus
    ? uzsakymai
    : uzsakymai.filter(
        (uzsakymas) =>
          !!accountas && arTasPatsAdresas(accountas, uzsakymas.pirkejas)
      );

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

      {/* UŽSAKYMŲ SĄRAŠAS */}
      
      <section>
        <h2>Užsakymai</h2>

        <div className="orders-grid">
          {rodomiUzsakymai.map((uzsakymas) => (
            <UzsakymoKorta
              key={uzsakymas.id}
              uzsakymas={uzsakymas}
              accountas={accountas}
              pardavejas={pardavejas}
              patvirtintasKurjeris={patvirtintasKurjeris}
              gincuTeisejas={gincuTeisejas}
              arGaliVykdytTx={arGaliVykdytTx}
              vykdytTx={vykdytTx}
            />
          ))}
        </div>

        {rodomiUzsakymai.length === 0 && (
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