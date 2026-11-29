import { expect } from "chai";
import hre from "hardhat";

const { ethers, networkHelpers } = await hre.network.create();

const Busena = {
    Uzsakyta: 1n,
    Patvirtinta: 2n,
    Pristatyta: 3n,
    Baigta: 4n,
    Atsaukta: 5n,
    Gince: 6n,
    GincasPirkejoNaudai: 7n
};

describe("PrekiuPirkimas", function () {

    async function parengtSutarti() {
        
        const [
            pardavejas,
            pirkejas,
            pirkejas2,
            kurjeris,
            kurjeris2,
            gincuTeisejas,
            kitas
        ] = await ethers.getSigners();

        const sutartis = await ethers.deployContract(
            "PrekiuPirkimas",
            [await gincuTeisejas.getAddress()]
        );

        await sutartis.waitForDeployment();

        const kainaA = ethers.parseEther("0.1");
        const kainaB = ethers.parseEther("0.25");

        // sukuriam dvi pradines prekes
        await sutartis.pridetPreke("Klaviatūra", kainaA, 10n);
        await sutartis.pridetPreke("Pelė", kainaB, 20n);

        return {
            sutartis,
            pardavejas,
            pirkejas,
            pirkejas2,
            kurjeris,
            kurjeris2,
            gincuTeisejas,
            kitas,
            kainaA,
            kainaB
        };
    }

    // testai...
});