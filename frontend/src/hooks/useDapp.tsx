import {
  createContext,
  useContext,
  type ReactNode
} from "react";
import { BrowserProvider, Contract } from "ethers";
import type { Preke, Uzsakymas } from "../types/tipai";
import { useWallet } from "./useWallet";
import { useContractData } from "./useContractData";
import { useTransaction } from "./useTransaction";
import { useCart } from "./useCart";
import { useAppNotifications } from "./useAppNotifications";
import { arTasPatsAdresas } from "../services/pagalb";

export interface DappoKontekstas {
  provideris: BrowserProvider | null;
  kontraktas: Contract | null;
  accountas: string | null;
  grandinesId: bigint | null;
  pardavejas: string;
  patvirtintasKurjeris: string;
  gincuTeisejas: string;
  prekes: Preke[];
  uzsakymai: Uzsakymas[];
  klaida: string | null;
  rodytiKlaida: (klaida: string) => void;
  txBusena: string;
  arDbrVykdomaTx: boolean;
  arTeisingasTinklas: boolean;
  arGaliVykdytTx: boolean;
  arGaliPirktiPrekes: boolean;
  krepselis: Record<number, number>;
  krepselioPozicijos: Array<{ preke: Preke; kiekis: number }>;
  krepselioSuma: bigint;

  prijungtPinigine: () => Promise<void>;
  pakeistTinkla: () => Promise<void>;
  pakrautDuomenis: () => Promise<void>;
  isvalytiKlaida: () => void;
  vykdytTx: (
    pav: string,
    metodoPav: string,
    argumentai?: unknown[],
    suma?: bigint
  ) => Promise<boolean>;
  pridetKrepselin: (prekesId: number, kiekis: number) => string | null;
  pasalintIsKrepselio: (prekesId: number) => void;
  pirktKrepseli: () => Promise<boolean>;
}

const DappoKontekstas = createContext<DappoKontekstas | null>(null);

export function DappoKontekstoTeikejas({ children }: { children: ReactNode }) {
  const notifications = useAppNotifications();

  const wallet = useWallet(
    notifications.rodytiKlaida,
    notifications.isvalytiKlaida
  );
  const contractData = useContractData(
    wallet.provideris,
    wallet.arTeisingasTinklas,
    notifications.rodytiKlaida
  );
  const transaction = useTransaction(
    wallet.kontraktas,
    contractData.pakrautDuomenis,
    notifications.rodytiKlaida,
    notifications.isvalytiKlaida
  );
  const accountas = wallet.accountas;
  const arGaliPirktiPrekes =
    !!accountas &&
    !arTasPatsAdresas(accountas, contractData.pardavejas) &&
    !arTasPatsAdresas(accountas, contractData.gincuTeisejas) &&
    !arTasPatsAdresas(accountas, contractData.patvirtintasKurjeris);
  const cart = useCart(
    wallet.accountas,
    contractData.prekes,
    arGaliPirktiPrekes,
    transaction.vykdytTx
  );

  const arGaliVykdytTx =
    !!wallet.accountas &&
    wallet.arTeisingasTinklas &&
    !!wallet.kontraktas &&
    !transaction.arDbrVykdomaTx;

  return (
    <DappoKontekstas.Provider value={{
      provideris: wallet.provideris,
      kontraktas: wallet.kontraktas,
      accountas: wallet.accountas,
      grandinesId: wallet.grandinesId,
      pardavejas: contractData.pardavejas,
      patvirtintasKurjeris: contractData.patvirtintasKurjeris,
      gincuTeisejas: contractData.gincuTeisejas,
      prekes: contractData.prekes,
      uzsakymai: contractData.uzsakymai,
      klaida: notifications.klaida,
      rodytiKlaida: notifications.rodytiKlaida,
      txBusena: transaction.txBusena,
      arDbrVykdomaTx: transaction.arDbrVykdomaTx,
      arTeisingasTinklas: wallet.arTeisingasTinklas,
      arGaliVykdytTx,
      arGaliPirktiPrekes,
      krepselis: cart.krepselis,
      krepselioPozicijos: cart.krepselioPozicijos,
      krepselioSuma: cart.krepselioSuma,
      prijungtPinigine: wallet.prijungtPinigine,
      pakeistTinkla: wallet.pakeistTinkla,
      pakrautDuomenis: contractData.pakrautDuomenis,
      isvalytiKlaida: notifications.isvalytiKlaida,
      vykdytTx: transaction.vykdytTx,
      pridetKrepselin: cart.pridetKrepselin,
      pasalintIsKrepselio: cart.pasalintIsKrepselio,
      pirktKrepseli: cart.pirktKrepseli
    }}>
      {children}
    </DappoKontekstas.Provider>
  );
}

export function useDapp(): DappoKontekstas {
  const context = useContext(DappoKontekstas);

  if (!context) {
    throw new Error("useDapp turi būti naudojamas DappoKontekstoTeikejas viduje.");
  }

  return context;
}
