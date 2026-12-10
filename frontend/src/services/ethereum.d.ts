// praplečia Window tipą — čia tam, kad typint window.ethereum objektą (o ? priverčia tikrint ar toks yra)

import { Eip1193Provider } from "ethers"

interface PapildEip1193Provider extends Eip1193Provider {
    request: (args: { method: string; params?: unknown[] | object }) => Promise<unknown>;
    on: (event: string, listener: (...args: any[]) => void) => void;
    removeListener: (event: string, listener: (...args: any[]) => void) => void;
}

declare global {
    interface Window {
        ethereum?: PapildEip1193Provider
    }
}