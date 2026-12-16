import { readFile, writeFile, mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";

async function main() {
    const rootDir = process.cwd();

    // kelias iki hardhat sugeneruoto kontrakto artefakto
    const keliasIkiArtefakto = path.join(
        rootDir,
        "artifacts",
        "contracts",
        "PrekiuPirkimas.sol",
        "PrekiuPirkimas.json"
    );

    // kelias iki hardhat ignition diegimo duomenų (adreso) failo
    const keliasIkiDiegimoAdr = path.join(
        rootDir,
        "ignition",
        "deployments",
        "chain-31337",
        "deployed_addresses.json"
    );

    // ištraukiam objektus iš jsonų
    const artefaktas = JSON.parse(
        await readFile(keliasIkiArtefakto, "utf8")
    );

    const diegimoAdr = JSON.parse(
        await readFile(keliasIkiDiegimoAdr, "utf8")
    );

    const adresas =
        diegimoAdr["PrekiuPirkimasModulis#PrekiuPirkimas"];

    if (!adresas) {
        throw new Error("Nepavyko rasti sutarties adreso.");
    }

    // sukuriam frontend/src/contracts katalogą
    const isvestiesDir = path.join(
        rootDir,
        "frontend",
        "src",
        "contracts"
    );

    await mkdir(isvestiesDir, { recursive: true });

    // eksportuojam adresą ir ABI
    const isvestis = {
        address: adresas,
        deploymentId: randomUUID(),
        abi: artefaktas.abi
    };

    await writeFile(
        path.join(isvestiesDir, "deployment.json"),
        JSON.stringify(isvestis, null, 2)
    );

    console.log("Frontend konfigūracija atnaujinta.");
    console.log("Sutarties adresas:", adresas);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});