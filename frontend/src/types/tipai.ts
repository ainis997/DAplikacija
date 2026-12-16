export type Preke = {
  id: number;
  pav: string;
  kainaWei: bigint;
  likutis: bigint;
};

export type UzsakymoPozicija = {
  prekesId: bigint;
  kiekis: bigint;
  vntKaina: bigint;
};

export const UzsakymoStatusas = {
  Uzsakyta: 0,
  Patvirtinta: 1,
  Pristatyta: 2,
  Baigta: 3,
  Atsaukta: 4,
  Gince: 5,
  GincasPirkejoNaudai: 6
} as const;

export type Uzsakymas = {
  id: number;
  pirkejas: string;
  kurjeris: string;
  suma: bigint;
  escrow: bigint;
  statusas: number;
  sukurta: bigint;  // createdAt
  pristatymoTerminas: bigint;
  patvirtinimoTerminas: bigint;
  pirkejoIrodymuHash: string;
  pardavejoIrodymuHash: string;
  pozicijos: UzsakymoPozicija[];
};

// užsakymai

export type Krepselis = Record<number, number>;
export type PaskyruKrepseliai = Record<string, Krepselis>;