import { useCallback, useEffect, useState } from "react";

export interface AppNotifications {
  klaida: string | null;
  rodytiKlaida: (klaida: string) => void;
  isvalytiKlaida: () => void;
}

export function useAppNotifications(): AppNotifications {
  const [klaida, setKlaida] = useState<string | null>(null);

  const rodytiKlaida = useCallback((naujaKlaida: string) => {
    setKlaida(naujaKlaida);
  }, []);

  const isvalytiKlaida = useCallback(() => {
    setKlaida(null);
  }, []);

  useEffect(() => {
    if (!klaida) return;

    const timeris = window.setTimeout(() => {
      setKlaida(null);
    }, 5000);

    return () => {
      window.clearTimeout(timeris);
    };
  }, [klaida]);

  return {
    klaida,
    rodytiKlaida,
    isvalytiKlaida
  };
}
