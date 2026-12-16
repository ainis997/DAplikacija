import { keccak256, toUtf8Bytes } from "ethers";
import type { Uzsakymas } from "../types/tipai";

interface Irodymas {
  tekstas: string;
  maisa: string;
}

interface GincoIrodymaiProps {
  uzsakymas: Uzsakymas;
  pirkejoIrodymas: Irodymas | null;
  pardavejoIrodymas: Irodymas | null;
}

function irasytasIrodymasSutampa(
  irasytaIrodymas: Irodymas,
  grandinesMaisa: string
) {
  return keccak256(toUtf8Bytes(irasytaIrodymas.tekstas)) === grandinesMaisa;
}

export function GincoIrodymai({
  uzsakymas,
  pirkejoIrodymas,
  pardavejoIrodymas
}: GincoIrodymaiProps) {
  if (!pirkejoIrodymas && !pardavejoIrodymas) return null;

  return (
    <div className="evidence">
      <h4>Ginčo įrodymai</h4>

      {pirkejoIrodymas && (
        <section>
          <strong>Pirkėjo įrodymai</strong>
          <p>{pirkejoIrodymas.tekstas}</p>
          {irasytasIrodymasSutampa(
            pirkejoIrodymas,
            uzsakymas.pirkejoIrodymuHash
          ) ? (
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
          {irasytasIrodymasSutampa(
            pardavejoIrodymas,
            uzsakymas.pardavejoIrodymuHash
          ) ? (
            <small>Įrodymai sutampa su blokų grandinėje įrašyta maiša.</small>
          ) : (
            <p className="error">Įrodymai nesutampa su blokų grandinėje įrašyta maiša.</p>
          )}
        </section>
      )}
    </div>
  );
}
