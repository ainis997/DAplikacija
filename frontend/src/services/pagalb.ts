export function arTasPatsAdresas(a: string, b: string): boolean {
    return (
        a !== "" && // jei tuščia tai vpš ne adresas
        b !== "" &&
        a.toLowerCase() === b.toLowerCase()
    );
}

export function gautStatusoPav(statusas: number): string {
  const statusai = [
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