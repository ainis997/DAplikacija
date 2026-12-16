import { useCallback, useState } from "react";
import { Contract } from "ethers";
import { gautKlaidosTeksta } from "../services/pagalb";

export interface TransactionState {
  txBusena: string;
  arDbrVykdomaTx: boolean;
  vykdytTx: (
    pav: string,
    metodoPav: string,
    argumentai?: unknown[],
    suma?: bigint
  ) => Promise<boolean>;
}

export function useTransaction(
  kontraktas: Contract | null,
  pakrautDuomenis: () => Promise<void>,
  setKlaida: (klaida: string | null) => void
): TransactionState {
  const [txBusena, setTxBusena] = useState("");
  const [arDbrVykdomaTx, setArDbrVykdomaTx] = useState(false);

  const vykdytTx = useCallback(async (
    pav: string,
    metodoPav: string,
    argumentai: unknown[] = [],
    suma?: bigint
  ): Promise<boolean> => {
    if (!kontraktas) {
      setKlaida("Pirmiausia prijunk MetaMask prie tinkamos paskyros ir tinklo.");
      return false;
    }

    setArDbrVykdomaTx(true);
    setKlaida(null);
    setTxBusena(`${pav}: laukiamas patvirtinimas MetaMask...`);

    try {
      const contractMethod = kontraktas.getFunction(metodoPav);
      const tx = suma === undefined
        ? await contractMethod(...argumentai)
        : await contractMethod(...argumentai, { value: suma });

      setTxBusena(`${pav}: transakcija išsiųsta. Laukiama patvirtinimo...`);
      const receipt = await tx.wait();

      if (!receipt || receipt.status !== 1) {
        throw new Error("Transakcija nebuvo sėkmingai patvirtinta.");
      }

      setTxBusena(`${pav}: sėkmingai patvirtinta!`);
      await pakrautDuomenis();
      return true;
    } catch (error) {
      setKlaida(gautKlaidosTeksta(error));
      setTxBusena("");
      return false;
    } finally {
      setArDbrVykdomaTx(false);
    }
  }, [kontraktas, pakrautDuomenis, setKlaida]);

  return {
    txBusena,
    arDbrVykdomaTx,
    vykdytTx
  };
}
