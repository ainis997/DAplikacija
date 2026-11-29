// kāi waidinsnas setups boūlai dīwaisis

import { network } from "hardhat";
import { readFile } from "fs/promises";

async function setup() {
    // prisjungiam prie pasirinkto tinklo
    const { ethers, networkName } = await network.create();

    // gaunam paskyras (demonstravimui reik)
    const paskyros = await ethers.getSigners();

    if (paskyros.length < 4) {
        throw new Error("Tinkle reikia bent 4 paskyrų");
    }

    const [pardavejas, pirkejas, kurjeris, gincuTeisejas] = paskyros;

    // gaunam sutarties adresą
    const diegimoDuomFailas = "ignition/deployments/chain-31337/deployed_addresses.json";   // čia laiko deployed sutarčių adresus
    const diegimoDuomenys = JSON.parse(await readFile(diegimoDuomFailas, "utf-8"));
    const sutartiesAdresas = diegimoDuomenys["PrekiuPirkimasModulis#PrekiuPirkimas"];
    if (!sutartiesAdresas) {
        throw new Error("Nepavyko rasti įdiegtos sutarties adreso");
    }

    // prisijungiam prie įdiegtos sutarties kaip pardavėjas
    const sutartis = await ethers.getContractAt("PrekiuPirkimas", sutartiesAdresas, pardavejas);

    // patikrinam ar sutartis dar nepradėta naudot (demonstracijai reik šviežios)
    const kitasPrekesID = await sutartis.prekesIdSkaitliukas();

    if (kitasPrekesID !== 1n) {
        throw new Error(
            "Prekės jau pridėtos. Norint pradėti iš naujo, reikia iš naujo įdiegti sutartį."
        );
    }

    // ---

    // pridedam pradines prekes
    await (await sutartis.pridetPreke(
        "Klaviatūra",
        ethers.parseEther("0.05"),
        10n
    )).wait();

    await (await sutartis.pridetPreke(
        "Kompiuterio pelė",
        ethers.parseEther("0.02"),
        20n
    )).wait();

    await (await sutartis.pridetPreke(
        "Ausinės",
        ethers.parseEther("0.08"),
        5n
    )).wait();

    // konsolėj rodom demonstravimui skirtą info
    // Parodome demonstravimui skirtą informaciją
    console.log("\n=== Pradinė konfigūracija paruošta ===");
    console.log("Tinklas:", networkName);
    console.log("Sutarties adresas:", sutartiesAdresas);

    console.log("\nDemonstravimo paskyros:");
    console.log("Pardavėjas:       ", await pardavejas.getAddress());
    console.log("Pirkėjas:         ", await pirkejas.getAddress());
    console.log("Kurjeris:         ", await kurjeris.getAddress());
    console.log("Ginčų teisėjas:   ", await gincuTeisejas.getAddress());

    console.log("\nPridėtos 3 pradinės prekės.");
}

// pagaunam klaidą jei pasitaikė
setup().catch((err) => {
    console.error(err);
    process.exitCode = 1;
})