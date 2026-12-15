import { useState, type SyntheticEvent } from "react";
import type { Uzsakymas } from "../types/tipai";
import { formatEther, isAddress, keccak256, toUtf8Bytes } from "ethers";
import { arTasPatsAdresas, formatuotDaton, gautStatusoPav } from "../services/pagalb";
import { gautIrodyma, irasytIrodyma } from "../services/irodymai";
import "./UzsakymoKorta.css";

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
  const [pirkejoIrodymuTekstas, setPirkejoIrodymuTekstas] = useState("");
  const [pardavejoIrodymuTekstas, setPardavejoIrodymuTekstas] = useState("");
  const [pirkejoIrodymas, setPirkejoIrodymas] = useState(() =>
    gautIrodyma(uzsakymas.id, "pirkejo")
  );
  const [pardavejoIrodymas, setPardavejoIrodymas] = useState(() =>
    gautIrodyma(uzsakymas.id, "pardavejo")
  );
  const [komponentoKlaida, setKomponentoKlaida] = useState("");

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

    setKomponentoKlaida("");

    if (!isAddress(kurjerioAdresas)) {
      setKomponentoKlaida("Neteisingas kurjerio adresas.");
      return;
    }

    if (
      arTasPatsAdresas(kurjerioAdresas, uzsakymas.pirkejas) ||
      arTasPatsAdresas(kurjerioAdresas, pardavejas)
    ) {
      setKomponentoKlaida("Kurjeris negali būti pirkėjas arba pardavėjas.");
      return;
    }

    void vykdytTx(
      "Užsakymo patvirtinimas",
      "patvirtintUzsakyma",
      [uzsakymas.id, kurjerioAdresas]
    );
  }

  async function pradetGinca(e: SyntheticEvent) {
    e.preventDefault();

    setKomponentoKlaida("");

    if (!pirkejoIrodymuTekstas.trim()) {
      setKomponentoKlaida("Įvesk ginčo įrodymus.");
      return;
    }

    const maisa = keccak256(toUtf8Bytes(pirkejoIrodymuTekstas));
    const pavyko = await vykdytTx("Ginčo pradėjimas", "pradetGinca", [uzsakymas.id, maisa]);

    if (pavyko) {
      irasytIrodyma(uzsakymas.id, "pirkejo", pirkejoIrodymuTekstas, maisa);
      setPirkejoIrodymas({
        tekstas: pirkejoIrodymuTekstas,
        maisa
      });
      setPirkejoIrodymuTekstas("");
    }
  }

  async function pateiktPardavejoIrodyma(e: SyntheticEvent) {
    e.preventDefault();

    setKomponentoKlaida("");

    if (!pardavejoIrodymuTekstas.trim()) {
      setKomponentoKlaida("Įvesk atsakymo įrodymus.");
      return;
    }

    const maisa = keccak256(toUtf8Bytes(pardavejoIrodymuTekstas));
    const pavyko = await vykdytTx("Pardavėjo įrodymų pateikimas", "pateiktPardavejoIrodymuMaisa", [uzsakymas.id, maisa]);

    if (pavyko) {
      irasytIrodyma(uzsakymas.id, "pardavejo", pardavejoIrodymuTekstas, maisa);
      setPardavejoIrodymas({
        tekstas: pardavejoIrodymuTekstas,
        maisa
      });
      setPardavejoIrodymuTekstas("");
    }
  }

  const pirkejoIrodymasPatvirtintas =
    pirkejoIrodymas &&
    keccak256(toUtf8Bytes(pirkejoIrodymas.tekstas)) ===
      uzsakymas.pirkejoIrodymuHash;

  const pardavejoIrodymasPatvirtintas =
    pardavejoIrodymas &&
    keccak256(toUtf8Bytes(pardavejoIrodymas.tekstas)) ===
      uzsakymas.pardavejoIrodymuHash;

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

      <div className="order-items">
        {uzsakymas.pozicijos.map((pozic, idx) => (
          <p key={idx}>
            Prekė #{pozic.prekesId.toString()} –
            kiekis: {pozic.kiekis.toString()},
            vieneto kaina: {formatEther(pozic.vntKaina)} ETH
          </p>
        ))}
      </div>

      {komponentoKlaida && (
        <p className="error">{komponentoKlaida}</p>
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
              "atsauktUzsakyma",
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

            <textarea
              value={pirkejoIrodymuTekstas}
              onChange={(e) => setPirkejoIrodymuTekstas(e.target.value)}
              placeholder="Aprašykite ginčo priežastį ir pateikite įrodymus"
              rows={5}
            />

            <button disabled={!arGaliVykdytTx}>
              Pradėti ginčą
            </button>
          </form>
        </>
      )}

      {arPardavejas &&
        uzsakymas.statusas === 5 &&
        uzsakymas.pardavejoIrodymuHash ===
          "0x0000000000000000000000000000000000000000000000000000000000000000" && (
        <form onSubmit={pateiktPardavejoIrodyma}>
          <h4>Pateikti atsakymo įrodymus</h4>

          <textarea
            value={pardavejoIrodymuTekstas}
            onChange={(e) => setPardavejoIrodymuTekstas(e.target.value)}
            placeholder="Aprašykite atsakymą ir pateikite įrodymus"
            rows={5}
          />

          <button disabled={!arGaliVykdytTx}>
            Pateikti įrodymus
          </button>
        </form>
      )}

      {(pirkejoIrodymas || pardavejoIrodymas) && (
        <div className="evidence">
          <h4>Ginčo įrodymai</h4>

          {pirkejoIrodymas && (
            <section>
              <strong>Pirkėjo įrodymai</strong>
              <p>{pirkejoIrodymas.tekstas}</p>
              {pirkejoIrodymasPatvirtintas ? (
                <small>Įrodymai sutampa su blokų grandinėje įrašyta maiša.</small>
              ) : (
                <p className="error">Įrodymai nesutampa su blokų grandinėje įrašyta maiša.</p>
              )}
            </section>
          )}

          {pardavejoIrodymas && (
            <section>
              <strong>Pardavėjo įrodymai</strong>
              <p>{pardavejoIrodymas.tekstas}</p>
              {pardavejoIrodymasPatvirtintas ? (
                <small>Įrodymai sutampa su blokų grandinėje įrašyta maiša.</small>
              ) : (
                <p className="error">Įrodymai nesutampa su blokų grandinėje įrašyta maiša.</p>
              )}
            </section>
          )}
        </div>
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
                "atsauktNepristatytaUzsakyma",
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