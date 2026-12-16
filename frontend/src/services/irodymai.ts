import deployment from "../contracts/deployment.json";

export type IrodymuTipas = "pirkejo" | "pardavejo";

interface Irodymas {
  tekstas: string;
  maisa: string;
}

const IRODYMU_RAKTAS =
  `prekiu-pirkimas-irodymai:${deployment.deploymentId}`;

function gautIrodymuSaugykla(): Record<string, Irodymas> {
  const saugykla = localStorage.getItem(IRODYMU_RAKTAS);

  if (!saugykla) return {};

  return JSON.parse(saugykla) as Record<string, Irodymas>;
}

function gautRaktoDali(
  uzsakymoId: number,
  tipas: IrodymuTipas
): string {
  return `${uzsakymoId}:${tipas}`;
}

export function gautIrodyma(
  uzsakymoId: number,
  tipas: IrodymuTipas
): Irodymas | null {
  return gautIrodymuSaugykla()[gautRaktoDali(uzsakymoId, tipas)] ?? null;
}

export function irasytIrodyma(
  uzsakymoId: number,
  tipas: IrodymuTipas,
  tekstas: string,
  maisa: string
): void {
  const saugykla = gautIrodymuSaugykla();
  saugykla[gautRaktoDali(uzsakymoId, tipas)] = {
    tekstas,
    maisa
  };

  localStorage.setItem(IRODYMU_RAKTAS, JSON.stringify(saugykla));
}
