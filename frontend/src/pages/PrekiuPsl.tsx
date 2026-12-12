import { useState, type SyntheticEvent } from "react";
import { PrekesKorta } from "../components/PrekesKorta";
import { useDapp } from "../hooks/useDapp";
import { formatEther, parseEther } from "ethers";
import { arTasPatsAdresas, gautKlaidosTeksta } from "../services/pagalb";
import { KONTRAKTO_ADRESAS, prijungtPinigine } from "../services/contract";
import Header from "../components/Header";

export function PrekiuPsl(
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

    const [krepselis, setKrepselis] = useState<Record<number, number>>({});
    
    const [naujosPrekesPav, setNaujosPrekesPav] = useState("");
    const [naujosPrekesKaina, setNaujosPrekesKaina] = useState("");
    const [naujosPrekesLikutis, setNaujosPrekesLikutis] = useState("");

    const [vietineKlaida, setVietineKlaida] = useState<string | null>(null);
    
    const krepselioPozicijos = prekes
        .filter((preke) => (krepselis[preke.id] ?? 0) > 0)
        .map((preke) => ({
        preke,
        kiekis: krepselis[preke.id]
        }));

    const krepselioSuma = krepselioPozicijos.reduce(
        (suma, { preke, kiekis }) => suma + preke.kainaWei * BigInt(kiekis),
        0n
    );

    // ===== NAUJOS PREKĖS PRIDĖJIMAS =====
    
  async function pridetPreke(e: SyntheticEvent) {
    e.preventDefault();

    try {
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

  function pridetKrepselin(prekesId: number, kiekis: number) {
    const preke = prekes.find((p) => p.id === prekesId);

    if (!preke || !Number.isInteger(kiekis) || kiekis <= 0) {
      setVietineKlaida("Neteisingas prekės kiekis.");
      return;
    }

    const kiekisBigInt = BigInt(kiekis);
    const esamasKiekis = BigInt(krepselis[prekesId] ?? 0);  // krepšely

    if (esamasKiekis + kiekisBigInt > preke.likutis) {
      setVietineKlaida("Nepakanka prekės likučio.");
      return;
    }

    setKrepselis((esamasKrepselis) => ({
      ...esamasKrepselis,
      [prekesId]: Number(esamasKiekis + kiekisBigInt)
    }));
    setVietineKlaida(null);
  }

  function pasalintIsKrepselio(prekesId: number) {
    setKrepselis((esamasKrepselis) => {
      const naujasKrepselis = { ...esamasKrepselis };
      delete naujasKrepselis[prekesId];
      return naujasKrepselis;
    });
  }

  async function pirktKrepseli() {
    if (krepselioPozicijos.length === 0) return;

    const prekiuId = krepselioPozicijos.map(({ preke }) => BigInt(preke.id));
    const kiekiai = krepselioPozicijos.map(({ kiekis }) => BigInt(kiekis));

    const pavyko = await vykdytTx(
      "Prekių pirkimas",
      "pirktPrekes",
      [prekiuId, kiekiai],
      krepselioSuma
    );

    if (pavyko) setKrepselis({});
  }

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

      {/* PREKIŲ SĄRAŠAS */}
  
      <section>
        <h2>Prekės</h2>
        <div className="grid">
        {prekes.map((preke) => (
            <PrekesKorta
            key={preke.id}
            preke={preke}
            arGaliVykdytTx={arGaliVykdytTx}
            pridetKrepselin={pridetKrepselin}
            />
        ))}
        </div>
        {prekes.length === 0 && (
        <p>Prekių nėra.</p>
        )}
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
          <p><strong>Bendra suma: {formatEther(krepselioSuma)} ETH</strong></p>
          <button
          disabled={!arGaliVykdytTx}
          onClick={() => void pirktKrepseli()}
          >
          Pirkti visas prekes
          </button>
        </>
        )}
      </section>

      {/* NAUJOS PREKĖS PRIDĖJIMAS */}

      {accountas &&
        pardavejas &&
        arTasPatsAdresas(accountas, pardavejas) && (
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
    </>
  )
}