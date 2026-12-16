import { useState, type SyntheticEvent } from "react";
import type { Preke } from "../types/tipai";
import { formatEther, parseEther } from "ethers";
import { gautKlaidosTeksta } from "../services/errors";
import "./PrekesKorta.css";

interface PrekesKortaProps {
  preke: Preke;
  arPardavejas: boolean;
  arGaliVykdytTx: boolean;
  arGaliPirktiPrekes: boolean;
  pridetKrepselin: (id: number, kiekis: number) => void;
  vykdytTx: (
    label: string,
    method: string,
    args?: unknown[],
    value?: bigint
  ) => Promise<boolean>;
}

export function PrekesKorta({
  preke,
  arPardavejas,
  arGaliVykdytTx,
  arGaliPirktiPrekes,
  pridetKrepselin,
  vykdytTx
}: PrekesKortaProps) {
  const [kiekis, setKiekis] = useState("1");
  const [arRedaguojama, setArRedaguojama] = useState(false);
  const [pav, setPav] = useState(preke.pav);
  const [kaina, setKaina] = useState(formatEther(preke.kainaWei));
  const [likutis, setLikutis] = useState(preke.likutis.toString());
  const [komponentoKlaida, setKomponentoKlaida] = useState("");

  async function atnaujintPreke(e: SyntheticEvent) {
    e.preventDefault();
    setKomponentoKlaida("");

    try {
      if (!arPardavejas) {
        throw new Error("Prekes gali redaguoti tik pardavėjas.");
      }

      const kainaWei = parseEther(kaina);
      const likutisBigInt = BigInt(likutis);

      if (!pav.trim() || kainaWei <= 0n || likutisBigInt < 0n) {
        throw new Error("Patikrinkite prekės duomenis.");
      }

      const pavyko = await vykdytTx(
        "Prekės redagavimas",
        "atnaujintPreke",
        [preke.id, pav.trim(), kainaWei, likutisBigInt]
      );

      if (pavyko) setArRedaguojama(false);
    } catch (e) {
      setKomponentoKlaida(gautKlaidosTeksta(e));
    }
  }

  return (
    <article className="card product-card">
      <h3>{preke.pav}</h3>

      <p>Prekės ID: {preke.id}</p>

      <p>
        Kaina: {formatEther(preke.kainaWei)} ETH
      </p>

      <p>Likutis: {preke.likutis.toString()}</p>

      <div className="inline-form">
        <input
          type="number"
          min="1"
          value={kiekis}
          onChange={(e) => setKiekis(e.target.value)}
        />

        <button
          disabled={
            !arGaliVykdytTx ||
            !arGaliPirktiPrekes ||
            preke.likutis === 0n ||
            !/^\d+$/.test(kiekis) ||
            BigInt(kiekis || "0") < 1n ||
            BigInt(kiekis || "0") > preke.likutis
          }
          onClick={() => pridetKrepselin(preke.id, Number(kiekis))}
        >
          {/* Į krepšelį */}
          <span className="material-icons">
            add_shopping_cart
          </span>
        </button>
      </div>

      {arPardavejas && (
        <div className="product-actions">
          <button
            type="button"
            onClick={() => {
              if (!arRedaguojama) {
                setPav(preke.pav);
                setKaina(formatEther(preke.kainaWei));
                setLikutis(preke.likutis.toString());
              }
              setArRedaguojama((esamaReiksme) => !esamaReiksme);
              setKomponentoKlaida("");
            }}
          >
            {arRedaguojama ? "Atšaukti" : "Redaguoti"}
          </button>

          {arRedaguojama && (
            <form onSubmit={atnaujintPreke}>
              <label>
                Pavadinimas
                <input
                  value={pav}
                  onChange={(e) => setPav(e.target.value)}
                />
              </label>

              <label>
                Kaina (ETH)
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={kaina}
                  onChange={(e) => setKaina(e.target.value)}
                />
              </label>

              <label>
                Likutis
                <input
                  type="number"
                  min="0"
                  value={likutis}
                  onChange={(e) => setLikutis(e.target.value)}
                />
              </label>

              {komponentoKlaida && (
                <p className="error">{komponentoKlaida}</p>
              )}

              <button disabled={!arGaliVykdytTx}>
                Išsaugoti pakeitimus
              </button>
            </form>
          )}
        </div>
      )}
    </article>
  );
}