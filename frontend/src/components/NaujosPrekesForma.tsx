import { useState, type SyntheticEvent } from "react";
import { parseEther } from "ethers";
import { gautKlaidosTeksta } from "../services/pagalb";

interface NaujosPrekesFormaProps {
  arGaliVykdytTx: boolean;
  vykdytTx: (
    label: string,
    method: string,
    args?: unknown[],
    value?: bigint
  ) => Promise<boolean>;
  onKlaida: (klaida: string | null) => void;
}

export function NaujosPrekesForma({
  arGaliVykdytTx,
  vykdytTx,
  onKlaida
}: NaujosPrekesFormaProps) {
  const [pavadinimas, setPavadinimas] = useState("");
  const [kaina, setKaina] = useState("");
  const [likutis, setLikutis] = useState("");

  async function pridetiPreke(event: SyntheticEvent) {
    event.preventDefault();
    onKlaida(null);

    try {
      const kainaWei = parseEther(kaina);
      const likutisBigInt = BigInt(likutis);

      if (
        !pavadinimas.trim() ||
        kainaWei <= 0n ||
        likutisBigInt <= 0n
      ) {
        throw new Error("Pertikrinkite įvestus prekės duomenis.");
      }

      await vykdytTx(
        "Prekės pridėjimas",
        "pridetPreke",
        [pavadinimas.trim(), kainaWei, likutisBigInt]
      );
    } catch (error) {
      onKlaida(gautKlaidosTeksta(error));
    }
  }

  return (
    <section className="panel">
      <h2>Pridėti naują prekę</h2>

      <form onSubmit={pridetiPreke}>
        <label>
          Pavadinimas
          <input
            value={pavadinimas}
            onChange={(event) => setPavadinimas(event.target.value)}
          />
        </label>
        <br />

        <label>
          Kaina (ETH)
          <input
            type="number"
            step="any"
            min="0"
            value={kaina}
            onChange={(event) => setKaina(event.target.value)}
          />
        </label>
        <br />

        <label>
          Kiekis
          <input
            type="number"
            min="1"
            value={likutis}
            onChange={(event) => setLikutis(event.target.value)}
          />
        </label>
        <br />

        <button disabled={!arGaliVykdytTx}>
          Pridėti prekę
        </button>
      </form>
    </section>
  );
}
