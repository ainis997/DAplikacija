import type { Preke } from "../types/tipai";
import { PrekesKorta } from "./PrekesKorta";

interface PrekiuSarasasProps {
  prekes: Preke[];
  arPardavejas: boolean;
  arGaliVykdytTx: boolean;
  arGaliPirktiPrekes: boolean;
  pridetKrepselin: (prekesId: number, kiekis: number) => void;
  vykdytTx: (
    label: string,
    method: string,
    args?: unknown[],
    value?: bigint
  ) => Promise<boolean>;
}

export function PrekiuSarasas({
  prekes,
  arPardavejas,
  arGaliVykdytTx,
  arGaliPirktiPrekes,
  pridetKrepselin,
  vykdytTx
}: PrekiuSarasasProps) {
  return (
    <section>
      <h2>Prekės</h2>

      <div className="grid">
        {prekes.map((preke) => (
          <PrekesKorta
            key={preke.id}
            preke={preke}
            arPardavejas={arPardavejas}
            arGaliVykdytTx={arGaliVykdytTx}
            arGaliPirktiPrekes={arGaliPirktiPrekes}
            pridetKrepselin={pridetKrepselin}
            vykdytTx={vykdytTx}
          />
        ))}
      </div>

      {prekes.length === 0 && <p>Prekių nėra.</p>}
    </section>
  );
}
