// metamask prisijungimo funkcija

import { BrowserProvider, Contract, type InterfaceAbi } from "ethers"; // BrowserProvider klasė gaubia window.ethereum objektą (mum jo reiks bendravimui su metamask)
import deployment from "../contracts/deployment.json";  // importinam jsoną su kontrakto deploymento duomenim (adresu ir abi)
import type { ContractRunner } from "ethers";

export const KONTRAKTO_ADRESAS = deployment.address;
export const KONTRAKTO_ABI = deployment.abi as InterfaceAbi;

export const LOKALIOS_GRANDINES_ID = 31337n;

export function gautKontrakta(runneris: ContractRunner) {
    return new Contract(KONTRAKTO_ADRESAS, KONTRAKTO_ABI, runneris);
}

export async function prijungtPinigine() {

    if (!window.ethereum) {
        throw new Error("MetaMask piniginė nerasta.");
    }

    // sukuria ethers.js provider
    const provider = new BrowserProvider(window.ethereum);

    // paprašo naudotojo leidimo prisijungt
    await provider.send("eth_requestAccounts", []);

    // nuskaito tinklą
    const network = await provider.getNetwork();

    const signer = await provider.getSigner();

    const account = await signer.getAddress();

    // sukuria smart contracto objektą
    const contract = new Contract(
        deployment.address,
        deployment.abi,
        signer
    );

    return { provider, signer, contract, account, chainId: network.chainId };
}