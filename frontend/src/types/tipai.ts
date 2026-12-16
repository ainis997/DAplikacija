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