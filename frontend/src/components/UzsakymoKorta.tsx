import { useState, type SyntheticEvent } from "react";
import type { Uzsakymas } from "../types/tipai";
import { formatEther, isAddress } from "ethers";
import { arTasPatsAdresas, formatuotDaton, gautStatusoPav } from "../services/pagalb";

interface UzsakymoKortaProps {
  uzsakymas: Uzsakymas;
  accountas: string | null;
  pardavejas: string;
  gincuTeisejas: string;
  arGaliVykdytTx: boolean;
  vykdytTx: (
    label: string,
    method: string,
    args?: any[]
  ) => Promise<boolean>;
}

export function UzsakymoKorta({
  uzsakymas,
  accountas,
  pardavejas,
  gincuTeisejas,
  arGaliVykdytTx,
  vykdytTx  // funkcija
} : UzsakymoKortaProps) {
  const [kurjerioAdresas, setKurjerioAdresas] = useState("");
  const [irodymuHash, setIrodymuHash] = useState("");
  const [localError, setLocalError] = useState("");

  const arPirkejas =
    !!accountas && arTasPatsAdresas(accountas, uzsakymas.pirkejas);

  const arKurjeris =
    !!accountas && arTasPatsAdresas(accountas, uzsakymas.kurjeris);

  const arPardavejas =
    !!accountas && arTasPatsAdresas(accountas, pardavejas);

  const arGincuTeisejas =
    !!accountas && arTasPatsAdresas(accountas, gincuTeisejas);

  const dbr = Date.now() / 1000;

  const arPristatymasPavelavo =
    dbr >= Number(uzsakymas.pristatymoTerminas);

  const arPatvirtinimasPavelavo =
    dbr >= Number(uzsakymas.patvirtinimoTerminas);

  function priskirtKurjeri(e: SyntheticEvent) {
    e.preventDefault();

    setLocalError("");

    if (!isAddress(kurjerioAdresas)) {
      setLocalError("Neteisingas kurjerio adresas.");
      return;
    }

    if (
      arTasPatsAdresas(kurjerioAdresas, uzsakymas.pirkejas) ||
      arTasPatsAdresas(kurjerioAdresas, pardavejas)
    ) {
      setLocalError("Kurjeris negali būti pirkėjas arba pardavėjas.");
      return;
    }

    void vykdytTx(
      "Užsakymo patvirtinimas",
      "patvirtintUzsakyma",
      [uzsakymas.id, kurjerioAdresas]
    );
  }

  function pradetGinca(e: SyntheticEvent) {
    e.preventDefault();

    setLocalError("");

    if (!/^0x[0-9a-fA-F]{64}$/.test(irodymuHash)) {
      setLocalError("Įvesk galiojančią 32 baitų maišą (bytes32).");
      return;
    }

    void vykdytTx(
      "Ginčo pradėjimas",
      "pradetGinca",
      [uzsakymas.id, irodymuHash]
    );
  }

  return (
    <article className="card uzsakymas-card">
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

      {uzsakymas.pozicijos.map((pozic, idx) => (
        <p key={idx}>
          Prekė #{pozic.prekesId.toString()} –
          kiekis: {pozic.kiekis.toString()},
          vieneto kaina: {formatEther(pozic.vntKaina)} ETH
        </p>
      ))}

      {localError && (
        <p className="error">{localError}</p>
      )}

      {/* pardavėjas patvirtina užsakymą ir paskiria kurjerį */}

      {arPardavejas && uzsakymas.statusas === 0 && (
        <form onSubmit={priskirtKurjeri}>
          <h4>Paskirti kurjerį</h4>

          <input
            value={kurjerioAdresas}
            onChange={(e) => setKurjerioAdresas(e.target.value)}
            placeholder="Kurjerio Ethereum adresas"
          />

          <button disabled={!arGaliVykdytTx}>
            Patvirtinti užsakymą
          </button>
        </form>
      )}

      {/* pirkėjas gali atšaukt dar nepatvirtintą užsakymą */}

      {arPirkejas && uzsakymas.statusas === 0 && (
        <button
          disabled={!arGaliVykdytTx}
          onClick={() =>
            void vykdytTx(
              "Užsakymo atšaukimas",
              "atsauktiUzsakyma",
              [uzsakymas.id]
            )
          }
        >
          Atšaukti užsakymą
        </button>
      )}

      {/* kurjeris patvirtina pristatymą */}

      {arKurjeris && uzsakymas.statusas === 1 && (
        <button
          disabled={!arGaliVykdytTx}
          onClick={() =>
            void vykdytTx(
              "Pristatymo patvirtinimas",
              "patvirtintPristatyma",
              [uzsakymas.id]
            )
          }
        >
          Patvirtinti pristatymą
        </button>
      )}

      {/* pirkėjas patvirtina gavimą */}

      {arPirkejas && uzsakymas.statusas === 2 && (
        <>
          <button
            disabled={!arGaliVykdytTx}
            onClick={() =>
              void vykdytTx(
                "Prekių gavimo patvirtinimas",
                "patvirtintGavima",
                [uzsakymas.id]
              )
            }
          >
            Patvirtinti prekių gavimą
          </button>

          <form onSubmit={pradetGinca}>
            <h4>Pradėti ginčą</h4>

            <input
              value={irodymuHash}
              onChange={(e) => setIrodymuHash(e.target.value)}
              placeholder="Įrodymų maiša (bytes32)"
            />

            <button disabled={!arGaliVykdytTx}>
              Pradėti ginčą
            </button>
          </form>
        </>
      )}

      {/* pirkėjas atšaukia užsakymą, jei nepristatyta laiku */}

      {arPirkejas &&
        uzsakymas.statusas === 1 &&
        arPristatymasPavelavo && (
          <button
            disabled={!arGaliVykdytTx}
            onClick={() =>
              void vykdytTx(
                "Nepristatyto užsakymo atšaukimas",
                "atsauktiNepristatytaUzsakyma",
                [uzsakymas.id]
              )
            }
          >
            Atšaukti nepristatytą užsakymą
          </button>
        )}

      {/* bet kuris naudotojas gali užbaigt užsakymą pasibaigus terminui */}

      {uzsakymas.statusas === 2 && arPatvirtinimasPavelavo && (
        <button
          disabled={!arGaliVykdytTx}
          onClick={() =>
            void vykdytTx(
              "Užsakymo užbaigimas pasibaigus terminui",
              "uzbaigtPasibaigusGavimoPatvirtinimoTerminui",
              [uzsakymas.id]
            )
          }
        >
          Užbaigti pasibaigus terminui
        </button>
      )}

      {/* pardavėjas atsiima pinigus */}

      {arPardavejas &&
        uzsakymas.statusas === 3 &&
        uzsakymas.escrow > 0n && (
          <button
            disabled={!arGaliVykdytTx}
            onClick={() =>
              void vykdytTx(
                "Mokėjimo gavimas",
                "igytMokejima",
                [uzsakymas.id]
              )
            }
          >
            Gauti mokėjimą
          </button>
        )}

      {/* pirkėjas atgauna pinigus */}

      {arPirkejas &&
        (uzsakymas.statusas === 4 || uzsakymas.statusas === 6) &&
        uzsakymas.escrow > 0n && (
          <button
            disabled={!arGaliVykdytTx}
            onClick={() =>
              void vykdytTx(
                "Mokėjimo grąžinimas",
                "grazintMokejima",
                [uzsakymas.id]
              )
            }
          >
            Susigrąžinti mokėjimą
          </button>
        )}

      {/* ginčų teisėjas nusprendžia */}

      {arGincuTeisejas && uzsakymas.statusas === 5 && (
        <div>
          <h4>Ginčo sprendimas</h4>

          <button
            disabled={!arGaliVykdytTx}
            onClick={() =>
              void vykdytTx(
                "Ginčas išspręstas pirkėjo naudai",
                "issprestGinca",
                [uzsakymas.id, true]
              )
            }
          >
            Pirkėjo naudai
          </button>

          <button
            disabled={!arGaliVykdytTx}
            onClick={() =>
              void vykdytTx(
                "Ginčas išspręstas pardavėjo naudai",
                "issprestGinca",
                [uzsakymas.id, false]
              )
            }
          >
            Pardavėjo naudai
          </button>
        </div>
      )}
    </article>
  );
}