import type { ChangeEvent, SyntheticEvent } from "react";
import type { Uzsakymas } from "../types/tipai";
import { UzsakymoStatusas } from "../types/tipai";

type VykdytTx = (
  label: string,
  method: string,
  args?: unknown[]
) => Promise<boolean>;

interface UzsakymoVeiksmaiProps {
  uzsakymas: Uzsakymas;
  arGaliVykdytTx: boolean;
  vykdytTx: VykdytTx;
  arPirkejas: boolean;
  arKurjeris: boolean;
  arPardavejas: boolean;
  arGincuTeisejas: boolean;
  arPristatymasPavelavo: boolean;
  arPatvirtinimasPavelavo: boolean;
  patvirtintasKurjeris: string;
  kurjerioAdresas: string;
  setKurjerioAdresas: (adresas: string) => void;
  priskirtKurjeri: (event: SyntheticEvent) => void;
  pirkejoIrodymuTekstas: string;
  setPirkejoIrodymuTekstas: (tekstas: string) => void;
  pradetGinca: (event: SyntheticEvent) => void;
  pardavejoIrodymuTekstas: string;
  setPardavejoIrodymuTekstas: (tekstas: string) => void;
  pateiktPardavejoIrodyma: (event: SyntheticEvent) => void;
  klaida: string;
}

const ZERO_HASH =
  "0x0000000000000000000000000000000000000000000000000000000000000000";

export function UzsakymoVeiksmai({
  uzsakymas,
  arGaliVykdytTx,
  vykdytTx,
  arPirkejas,
  arKurjeris,
  arPardavejas,
  arGincuTeisejas,
  arPristatymasPavelavo,
  arPatvirtinimasPavelavo,
  patvirtintasKurjeris,
  kurjerioAdresas,
  setKurjerioAdresas,
  priskirtKurjeri,
  pirkejoIrodymuTekstas,
  setPirkejoIrodymuTekstas,
  pradetGinca,
  pardavejoIrodymuTekstas,
  setPardavejoIrodymuTekstas,
  pateiktPardavejoIrodyma,
  klaida
}: UzsakymoVeiksmaiProps) {
  const onKurjerioAdresasChanged = (event: ChangeEvent<HTMLSelectElement>) =>
    setKurjerioAdresas(event.target.value);

  return (
    <>
      {klaida && <p className="error">{klaida}</p>}

      {arPardavejas && uzsakymas.statusas === UzsakymoStatusas.Uzsakyta && (
        <form onSubmit={priskirtKurjeri}>
          <h4>Paskirti kurjerį</h4>
          <label>
            Patvirtintas kurjeris
            <select
              name="uzsakymo-kurjerio-ivestis"
              value={kurjerioAdresas}
              onChange={onKurjerioAdresasChanged}
            >
              <option value="" disabled>
                Pasirinkite patvirtintą kurjerį
              </option>
              {patvirtintasKurjeris && (
                <option value={patvirtintasKurjeris}>
                  {patvirtintasKurjeris}
                </option>
              )}
            </select>
          </label>
          <button disabled={!arGaliVykdytTx}>
            Patvirtinti užsakymą
          </button>
        </form>
      )}

      {arPirkejas && uzsakymas.statusas === UzsakymoStatusas.Uzsakyta && (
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

      {arKurjeris && uzsakymas.statusas === UzsakymoStatusas.Patvirtinta && (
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

      {arPirkejas && uzsakymas.statusas === UzsakymoStatusas.Pristatyta && (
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
              onChange={(event) =>
                setPirkejoIrodymuTekstas(event.target.value)
              }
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
        uzsakymas.statusas === UzsakymoStatusas.Gince &&
        uzsakymas.pardavejoIrodymuHash === ZERO_HASH && (
          <form onSubmit={pateiktPardavejoIrodyma}>
            <h4>Pateikti atsakymo įrodymus</h4>
            <textarea
              value={pardavejoIrodymuTekstas}
              onChange={(event) =>
                setPardavejoIrodymuTekstas(event.target.value)
              }
              placeholder="Aprašykite atsakymą ir pateikite įrodymus"
              rows={5}
            />
            <button disabled={!arGaliVykdytTx}>
              Pateikti įrodymus
            </button>
          </form>
        )}

      {arPirkejas &&
        uzsakymas.statusas === UzsakymoStatusas.Patvirtinta &&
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

      {uzsakymas.statusas === UzsakymoStatusas.Pristatyta &&
        arPatvirtinimasPavelavo && (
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

      {arPardavejas &&
        uzsakymas.statusas === UzsakymoStatusas.Baigta &&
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

      {arPirkejas &&
        (uzsakymas.statusas === UzsakymoStatusas.Atsaukta ||
          uzsakymas.statusas === UzsakymoStatusas.GincasPirkejoNaudai) &&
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

      {arGincuTeisejas && uzsakymas.statusas === UzsakymoStatusas.Gince && (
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
    </>
  );
}
