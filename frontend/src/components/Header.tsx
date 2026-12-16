import "./Header.css";

interface HeaderProps {
    accountas: string | null;
    grandinesId: bigint | null;
    arTeisingasTinklas: boolean;
    prijungtPinigineFja: () => void;
    pakeistTinklaFja: () => void;
}

export default function Header({
    accountas,
    grandinesId,
    arTeisingasTinklas,
    prijungtPinigineFja,
    pakeistTinklaFja
}: HeaderProps) {

    return (
        <header className="panel site-header">
            <h1>Prekių užsakymo sistema</h1>
            <div className="wallet-panel">
                {accountas ? (
                <p>
                    Prijungta paskyra:
                    <strong> {accountas}</strong>
                </p>
                ) : (
                <button onClick={prijungtPinigineFja}>
                    Prijungti MetaMask
                </button>
                )}

                {grandinesId !== null && (
                <p>
                    Grandinės ID: {grandinesId}
                </p>
                )}

                {grandinesId !== null && !arTeisingasTinklas && (
                <button onClick={pakeistTinklaFja}>
                    Prisijungti prie Hardhat Local tinklo
                </button>
                )}
            </div>
        </header>
    );
}