import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserProvider, Contract } from "ethers";
import { gautKontrakta, LOKALIOS_GRANDINES_ID } from "../services/contract";
import { gautKlaidosTeksta } from "../services/errors";

export interface WalletState {
  provideris: BrowserProvider | null;
  kontraktas: Contract | null;
  accountas: string | null;
  grandinesId: bigint | null;
  arTeisingasTinklas: boolean;
  prijungtPinigine: () => Promise<void>;
  pakeistTinkla: () => Promise<void>;
}

export function useWallet(
  rodytiKlaida: (klaida: string) => void,
  isvalytiKlaida: () => void
): WalletState {
  const [provideris, setProvideris] = useState<BrowserProvider | null>(null);
  const [kontraktas, setKontraktas] = useState<Contract | null>(null);
  const [accountas, setAccountas] = useState<string | null>(null);
  const [grandinesId, setGrandinesId] = useState<bigint | null>(null);
  const piniginesAtnaujinimoNumeris = useRef(0);

  const atnaujintPinigine = useCallback(async (requestAccess = false) => {
    const atnaujinimoNumeris = ++piniginesAtnaujinimoNumeris.current;

    try {
      if (!window.ethereum) {
        if (atnaujinimoNumeris !== piniginesAtnaujinimoNumeris.current) return;

        setAccountas(null);
        setProvideris(null);
        setKontraktas(null);
        setGrandinesId(null);
        rodytiKlaida("MetaMask nerasta.");
        return;
      }

      const browserProvideris = new BrowserProvider(window.ethereum);
      const accountai = await browserProvideris.send(
        requestAccess ? "eth_requestAccounts" : "eth_accounts",
        []
      ) as string[];
      const tinklas = await browserProvideris.getNetwork();
      const esamosGrandinesId = BigInt(tinklas.chainId);
      const paskyra = accountai[0] ?? null;
      const kontraktasSuSigneriu = paskyra && esamosGrandinesId === LOKALIOS_GRANDINES_ID
        ? gautKontrakta(await browserProvideris.getSigner(paskyra))
        : null;

      if (atnaujinimoNumeris !== piniginesAtnaujinimoNumeris.current) return;

      setProvideris(browserProvideris);
      setGrandinesId(esamosGrandinesId);
      setAccountas(paskyra);
      setKontraktas(kontraktasSuSigneriu);
      isvalytiKlaida();
    } catch (error) {
      if (atnaujinimoNumeris !== piniginesAtnaujinimoNumeris.current) return;

      if (!requestAccess) {
        setAccountas(null);
        setProvideris(null);
        setKontraktas(null);
        setGrandinesId(null);
      }

      rodytiKlaida(gautKlaidosTeksta(error));
    }
  }, [rodytiKlaida, isvalytiKlaida]);

  const prijungtPinigine = useCallback(async () => {
    await atnaujintPinigine(true);
  }, [atnaujintPinigine]);

  const pakeistTinkla = useCallback(async () => {
    if (!window.ethereum) {
      rodytiKlaida("MetaMask nerasta.");
      return;
    }

    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: "0x7a69" }]
      });
    } catch (error) {
      const klaidosKodas = (error as { code?: number | string }).code;

      if (klaidosKodas !== 4902) {
        rodytiKlaida(gautKlaidosTeksta(error));
        return;
      }

      try {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [{
            chainId: "0x7a69",
            chainName: "Hardhat Local",
            nativeCurrency: {
              name: "Ether",
              symbol: "ETH",
              decimals: 18
            },
            rpcUrls: ["http://127.0.0.1:8545"]
          }]
        });
      } catch (addError) {
        rodytiKlaida(gautKlaidosTeksta(addError));
        return;
      }
    }

    await atnaujintPinigine(false);
  }, [atnaujintPinigine, rodytiKlaida]);

  useEffect(() => {
    const ethereum = window.ethereum;
    const atnaujinimoNumerisRef = piniginesAtnaujinimoNumeris;

    void atnaujintPinigine(false);

    if (!ethereum) return;

    const atnaujintiPoPakeitimo = () => {
      void atnaujintPinigine(false);
    };

    ethereum.on("accountsChanged", atnaujintiPoPakeitimo);
    ethereum.on("chainChanged", atnaujintiPoPakeitimo);

    return () => {
      atnaujinimoNumerisRef.current++;
      ethereum.removeListener?.("accountsChanged", atnaujintiPoPakeitimo);
      ethereum.removeListener?.("chainChanged", atnaujintiPoPakeitimo);
    };
  }, [atnaujintPinigine]);

  return {
    provideris,
    kontraktas,
    accountas,
    grandinesId,
    arTeisingasTinklas: grandinesId === LOKALIOS_GRANDINES_ID,
    prijungtPinigine,
    pakeistTinkla
  };
}
