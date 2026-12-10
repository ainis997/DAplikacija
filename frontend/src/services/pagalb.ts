export function arTasPatsAdresas(a: string, b: string): boolean {
    return (
        a !== "" && // jei tuščia tai vpš ne adresas
        b !== "" &&
        a.toLowerCase() === b.toLowerCase()
    );
}

export function gautStatusoPav(statusas: number): string {
  const statusai = [
    "Neužsakyta",
    "Užsakyta",
    "Patvirtinta",
    "Pristatyta",
    "Baigta",
    "Atšaukta",
    "Ginče",
    "Ginčas pirkėjo naudai"
  ];

  // kontrakte enumas, tai galim gaut pagal numerį (statusas: number)
  return statusai[statusas] ?? "Nežinoma būsena";
}

export function formatuotDaton(timestampas: bigint): string {
  if (timestampas === 0n) return "–";

  return new Date(
    Number(timestampas) * 1000
  ).toLocaleString("lt-LT");    // pagal lietuvišką datą
}

// reik nes meta unknown tipą, tai reik iš gauto obj gražiai išimt tekstą
export function gautKlaidosTeksta(error: unknown): string {

  const e = error as any;

  if (e?.code === 4001 || e?.code === "ACTION_REJECTED") {
    return "Transakcija buvo atmesta MetaMask piniginėje.";
  }

  const rpcPranesimas = e?.data?.message;

  if (typeof rpcPranesimas === "string") {
    const revertavimoPriezastis = rpcPranesimas.match(
      /reverted with reason string '(.+)'$/
    );

    return revertavimoPriezastis?.[1] ?? rpcPranesimas;
  }

  if (
    e?.code === -32603 &&
    typeof e?.message === "string" &&
    e.message.toLowerCase().includes("failed to fetch")
  ) {
    return "Nepavyko prisijungti prie Hardhat Local tinklo. Patikrinkite, ar Hardhat node veikia adresu http://127.0.0.1:8545.";
  }

  return (
    e?.reason ||
    e?.shortMessage ||
    e?.message ||
    "Įvyko nežinoma klaida."
  );
}