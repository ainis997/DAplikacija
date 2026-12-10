import { useState } from "react";
import type { Preke } from "../types/tipai";
import { formatEther } from "ethers";

interface PrekesKortaProps {
  preke: Preke;
  canWrite: boolean;
  onBuy: (id: number, quantity: number) => void;
}

export function PrekesKorta({
  preke,
  canWrite,
  onBuy
}: PrekesKortaProps) {
  const [quantity, setQuantity] = useState("1");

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
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />

        <button
          disabled={
            !canWrite ||
            preke.likutis === 0n ||
            !/^\d+$/.test(quantity) ||
            BigInt(quantity || "0") < 1n ||
            BigInt(quantity || "0") > preke.likutis
          }
          onClick={() => onBuy(preke.id, Number(quantity))}
        >
          Pirkti
        </button>
      </div>
    </article>
  );
}