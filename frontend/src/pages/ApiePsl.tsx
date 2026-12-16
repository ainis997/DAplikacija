import { useDapp } from "../hooks/useDapp"
import { KONTRAKTO_ADRESAS } from "../services/contract";

export function ApiePsl(
    //
) {
  const {
    pardavejas,
    patvirtintasKurjeris,
    gincuTeisejas
  } = useDapp();

  return (
    <main className="page">
      <section className="contract-info">
        <h2>Sutarties informacija</h2>
        <p>
          Sutarties adresas: {KONTRAKTO_ADRESAS}
        </p>
        <p>
          Pardavėjas: {pardavejas || "–"}
        </p>
        <p>
          Patvirtintas kurjeris: {patvirtintasKurjeris || "–"}
        </p>
        <p>
          Ginčų teisėjas: {gincuTeisejas || "–"}
        </p>
      </section>
    </main>
  )
}