import { useState } from "react";
import type { Preke } from "../types/tipai";
import { formatEther } from "ethers";

interface PrekesKortaProps {
  preke: Preke;
  arGaliVykdytTx: boolean;
  pridetKrepselin: (id: number, kiekis: number) => void;
}

export function PrekesKorta({
  preke,
  arGaliVykdytTx,
  pridetKrepselin
}: PrekesKortaProps) {
  const [kiekis, setKiekis] = useState("1");

  return (
    <article className="card">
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
            preke.likutis === 0n ||
            !/^\d+$/.test(kiekis) ||
            BigInt(kiekis || "0") < 1n ||
            BigInt(kiekis || "0") > preke.likutis
          }
          onClick={() => pridetKrepselin(preke.id, Number(kiekis))}
        >
          Į krepšelį
        </button>
      </div>
    </article>
  );
}