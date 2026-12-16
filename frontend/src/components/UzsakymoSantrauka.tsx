import { formatEther } from "ethers";
import { formatuotDaton, gautStatusoPav } from "../services/pagalb";
import type { Uzsakymas } from "../types/tipai";

export function UzsakymoSantrauka({ uzsakymas }: { uzsakymas: Uzsakymas }) {
  return (
    <>
      <h3>Užsakymas #{uzsakymas.id}</h3>

      <p>
        <strong>Būsena:</strong>{" "}
        {gautStatusoPav(uzsakymas.statusas)}
      </p>
      <p>
        <strong>Pirkėjas:</strong> {uzsakymas.pirkejas}
      </p>
      <p>
        <strong>Kurjeris:</strong> {uzsakymas.kurjeris}
      </p>
      <p>
        <strong>Suma:</strong> {formatEther(uzsakymas.suma)} ETH
      </p>
      <p>
        <strong>Dar neišmokėta:</strong>{" "}
        {formatEther(uzsakymas.escrow)} ETH
      </p>
      <p>
        <strong>Sukūrimo data:</strong>{" "}
        {formatuotDaton(uzsakymas.sukurta)}
      </p>
      <p>
        <strong>Pristatymo terminas:</strong>{" "}
        {formatuotDaton(uzsakymas.pristatymoTerminas)}
      </p>
      <p>
        <strong>Gavimo patvirtinimo terminas:</strong>{" "}
        {formatuotDaton(uzsakymas.patvirtinimoTerminas)}
      </p>

      <h4>Užsakytos prekės</h4>
      <div className="order-items">
        {uzsakymas.pozicijos.map((pozicija) => (
          <p key={`${pozicija.prekesId}-${pozicija.vntKaina}`}>
            Prekė #{pozicija.prekesId.toString()} –
            kiekis: {pozicija.kiekis.toString()},
            vieneto kaina: {formatEther(pozicija.vntKaina)} ETH
          </p>
        ))}
      </div>
    </>
  );
}
