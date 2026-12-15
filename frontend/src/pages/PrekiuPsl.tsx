import { useState, type SyntheticEvent } from "react";
import { PrekesKorta } from "../components/PrekesKorta";
import { useDapp } from "../hooks/useDapp";
import { parseEther } from "ethers";
import { arTasPatsAdresas, gautKlaidosTeksta } from "../services/pagalb";
import { KONTRAKTO_ADRESAS } from "../services/contract";

export function PrekiuPsl(
    //
) {
    const {
      accountas,
      pardavejas,
      gincuTeisejas,
      prekes,
      txBusena,
      arTeisingasTinklas,
      arGaliVykdytTx,
      vykdytTx,
      pridetKrepselin: pridetiKrepselin
    } = useDapp();

    const [naujosPrekesPav, setNaujosPrekesPav] = useState("");
    const [naujosPrekesKaina, setNaujosPrekesKaina] = useState("");
    const [naujosPrekesLikutis, setNaujosPrekesLikutis] = useState("");

    const [vietineKlaida, setVietineKlaida] = useState<string | null>(null);
    
    const arPardavejas =
      !!accountas &&
      !!pardavejas &&
      arTasPatsAdresas(accountas, pardavejas);

    // ===== NAUJOS PREKĖS PRIDĖJIMAS =====
    
  async function pridetPreke(e: SyntheticEvent) {
    e.preventDefault();

    try {
      if (!arPardavejas) {
        throw new Error("Prekes gali pridėti tik pardavėjas.");
      }

      const kaina = parseEther(naujosPrekesKaina);
      const likutis = BigInt(naujosPrekesLikutis);

      if (
        !naujosPrekesPav.trim() ||
        kaina <= 0n ||
        likutis <= 0n
      ) {
        throw new Error("Pertikrinkite įvestus prekės duomenis.");
      }

      await vykdytTx("Prekės pridėjimas", "pridetPreke", [naujosPrekesPav.trim(), kaina, likutis]);

    } catch (e) {
      setVietineKlaida(gautKlaidosTeksta(e));
    }
  }

  // ===== KREPŠELIS IR PREKIŲ PIRKIMAS =====

  function pridetiPrekeKrepselin(prekesId: number, kiekis: number) {
    const klaida = pridetiKrepselin(prekesId, kiekis);
    setVietineKlaida(klaida);
  }

  return (
    <main className="page">

      {txBusena && (
        <div className="message">
          {txBusena}
        </div>
      )}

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

      {/* PREKIŲ SĄRAŠAS */}
  
      <section>
        <h2>Prekės</h2>
        <div className="grid">
        {prekes.map((preke) => (
            <PrekesKorta
            key={preke.id}
            preke={preke}
            arPardavejas={arPardavejas}
            arGaliVykdytTx={arGaliVykdytTx}
            pridetKrepselin={pridetiPrekeKrepselin}
            vykdytTx={vykdytTx}
            />
        ))}
        </div>
        {prekes.length === 0 && (
        <p>Prekių nėra.</p>
        )}
      </section>

      {/* KREPŠELIS */}

      {/* <section className="panel">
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
      </section> */}

      {/* NAUJOS PREKĖS PRIDĖJIMAS */}

      {arPardavejas && (
        <section className="panel">
          <h2>Pridėti naują prekę</h2>

          <form onSubmit={pridetPreke}>

          <label>
            Pavadinimas
            <input
            value={naujosPrekesPav}
            onChange={(e) =>
                setNaujosPrekesPav(e.target.value)
            }
            />
          </label>
          <br />
          <label>
            Kaina (ETH)
            <input
            type="number"
            step="any"
            min="0"
            value={naujosPrekesKaina}
            onChange={(e) =>
                setNaujosPrekesKaina(e.target.value)
            }
            />
          </label>
          <br />
          <label>
            Kiekis
            <input
            type="number"
            min="1"
            value={naujosPrekesLikutis}
            onChange={(e) =>
                setNaujosPrekesLikutis(e.target.value)
            }
            />
          </label>
          <br />
          <button disabled={!arGaliVykdytTx}>
            Pridėti prekę
          </button>

          </form>
        </section>
        )}

      <hr />
    </main>
  )
}