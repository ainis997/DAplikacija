interface HeaderProps {
    account: string | null;
    chainId: bigint | null;
    onConnect: () => void;
}

export default function Header({
    account,
    chainId,
    onConnect
}: HeaderProps) {
    const arPrisijungtaPrieTinklo = account !== null;
    const teisingasTinklas = chainId === 31337n;

    return (
        <header>
            <h1>Prekių pirkimo ir pristatymo sistema</h1>
            {arPrisijungtaPrieTinklo ? (
                <>
                    <p>Paskyra: {account}</p>
                    <p>
                        Tinklas: {
                            teisingasTinklas
                                ? "Hardhat Local (31337)"
                                : `Netinkamas tinklas (${chainId?.toString()})`
                        }
                    </p>
                </>
            )
            :
            (
                <button onClick={onConnect}>
                    Prisijungti su MetaMask
                </button>
            )}
        </header>
    );
}