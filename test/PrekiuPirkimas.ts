import { expect } from "chai";
import hre from "hardhat";

const { ethers, networkHelpers } = await hre.network.create();

const Busena = {
    Uzsakyta: 0n,
    Patvirtinta: 1n,
    Pristatyta: 2n,
    Baigta: 3n,
    Atsaukta: 4n,
    Gince: 5n,
    GincasPirkejoNaudai: 6n
};

describe("PrekiuPirkimas", function () {

    async function parengtiSutarti() {
        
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
            [
                await kurjeris.getAddress(),
                await gincuTeisejas.getAddress()
            ]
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

    describe("Prekių valdymas", function () {

        it("Pardavėjas gali pridėti naują prekę", async function () {
            const { sutartis, kainaA } =
                await networkHelpers.loadFixture(parengtiSutarti);

            await sutartis.pridetPreke("Monitorius", kainaA, 5n);

            const preke = await sutartis.prekes(3n);

            expect(preke[0]).to.equal("Monitorius");
            expect(preke[1]).to.equal(kainaA);
            expect(preke[2]).to.equal(5n);
            expect(await sutartis.prekesIdSkaitliukas()).to.equal(4n);
        });

        it("Kitas naudotojas negali pridėti prekės", async function () {
            const { sutartis, kitas } =
                await networkHelpers.loadFixture(parengtiSutarti);

            await expect(
                sutartis.connect(kitas).pridetPreke("Monitorius", 100n, 5n)
            ).to.revert(ethers);
        });

        it("Pardavėjas gali atnaujinti prekės duomenis", async function () {
            const { sutartis, kainaA } =
                await networkHelpers.loadFixture(parengtiSutarti);

            await sutartis.atnaujintPreke(1n, "Nauja klaviatūra", kainaA * 2n, 15n);

            const preke = await sutartis.prekes(1n);

            expect(preke[0]).to.equal("Nauja klaviatūra");
            expect(preke[1]).to.equal(kainaA * 2n);
            expect(preke[2]).to.equal(15n);
        });

        it("Negalima pridėti prekės su netinkamais duomenimis", async function () {
            const { sutartis } =
                await networkHelpers.loadFixture(parengtiSutarti);

            await expect(
                sutartis.pridetPreke("", 100n, 5n)
            ).to.revert(ethers);

            await expect(
                sutartis.pridetPreke("Monitorius", 0n, 5n)
            ).to.revert(ethers);
        });
    });

    //

    describe("Užsakymų kūrimas", function () {

        it("Galima sukurti užsakymą su keliomis skirtingomis prekėmis", async function () {
            const {
                sutartis,
                pirkejas,
                kainaA,
                kainaB
            } = await networkHelpers.loadFixture(parengtiSutarti);

            const suma = kainaA * 2n + kainaB * 3n;

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n, 2n],
                [2n, 3n],
                { value: suma }
            );

            const duomenys = await sutartis.gautUzsakymoDuomenis(1n);
            const pozicijos = await sutartis.gautUzsakymoPozicijas(1n);

            expect(duomenys[0]).to.equal(await pirkejas.getAddress());
            expect(duomenys[2]).to.equal(suma);
            expect(duomenys[3]).to.equal(suma);
            expect(duomenys[4]).to.equal(Busena.Uzsakyta);
            expect(duomenys[10]).to.equal(2n);

            // 1-a pozicija: 2 klaviatūros
            expect(pozicijos[0][0]).to.equal(1n);
            expect(pozicijos[0][1]).to.equal(2n);
            expect(pozicijos[0][2]).to.equal(kainaA);

            // 2-a pozicija: 3 pelės
            expect(pozicijos[1][0]).to.equal(2n);
            expect(pozicijos[1][1]).to.equal(3n);
            expect(pozicijos[1][2]).to.equal(kainaB);

            // patikrinam prekių likučius (turėjo sumažėt)
            expect((await sutartis.prekes(1n))[2]).to.equal(8n);
            expect((await sutartis.prekes(2n))[2]).to.equal(17n);
        });

        it("Ginčų teisėjas negali pirkti prekių", async function () {
            const { sutartis, gincuTeisejas, kainaA } =
                await networkHelpers.loadFixture(parengtiSutarti);

            await expect(
                sutartis.connect(gincuTeisejas).pirktPrekes(
                    [1n],
                    [1n],
                    { value: kainaA }
                )
            ).to.revert(ethers);
        });

        it("Patvirtintas kurjeris negali pirkti prekių", async function () {
            const { sutartis, kurjeris, kainaA } =
                await networkHelpers.loadFixture(parengtiSutarti);

            await expect(
                sutartis.connect(kurjeris).pirktPrekes(
                    [1n],
                    [1n],
                    { value: kainaA }
                )
            ).to.revert(ethers);
        });

        it("Galima sukurti kelis nepriklausomus užsakymus", async function () {
            const {
                sutartis,
                pirkejas,
                pirkejas2,
                kainaA,
                kainaB
            } = await networkHelpers.loadFixture(parengtiSutarti);

            const suma1 = kainaA * 2n + kainaB;
            const suma2 = kainaA * 3n;

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n, 2n],
                [2n, 1n],
                { value: suma1 }
            );

            await sutartis.connect(pirkejas2).pirktPrekes(
                [1n],
                [3n],
                { value: suma2 }
            );

            const uzsakymas1 = await sutartis.gautUzsakymoDuomenis(1n);
            const uzsakymas2 = await sutartis.gautUzsakymoDuomenis(2n);

            expect(await sutartis.uzsakymoIdSkaitliukas()).to.equal(3n);

            expect(uzsakymas1[0]).to.equal(await pirkejas.getAddress());
            expect(uzsakymas1[2]).to.equal(suma1);
            expect(uzsakymas1[10]).to.equal(2n);

            expect(uzsakymas2[0]).to.equal(await pirkejas2.getAddress());
            expect(uzsakymas2[2]).to.equal(suma2);
            expect(uzsakymas2[10]).to.equal(1n);

            // bendros sutarty laikomos lėšos turi sutapt su abiejų užsakymų sumom
            expect(
                await ethers.provider.getBalance(await sutartis.getAddress())
            ).to.equal(suma1 + suma2);

            // KAS JEI ATŠAUKSIM — patikrinam nepriklausomumą

            // atšaukiam pirmą užsakymą
            await sutartis.connect(pirkejas).atsauktUzsakyma(1n);

            const uzsakymas1PoAtsaukimo =
                await sutartis.gautUzsakymoDuomenis(1n);

            const uzsakymas2PoAtsaukimo =
                await sutartis.gautUzsakymoDuomenis(2n);

            // pirmasai užsakymas atšauktas, antrasai atliko nepakeistas
            expect(uzsakymas1PoAtsaukimo[4]).to.equal(Busena.Atsaukta);
            expect(uzsakymas2PoAtsaukimo[4]).to.equal(Busena.Uzsakyta);
        });

        it("Netinkama mokėjimo suma neleidžia sukurti užsakymo", async function () {
            const {
                sutartis,
                pirkejas
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await expect(
                sutartis.connect(pirkejas).pirktPrekes(
                    [1n],
                    [2n],
                    { value: 1n }
                )
            ).to.revert(ethers);

            // patikrinam, kad po nesėkmingos transakcijos pakeitimai nebuvo išsaugoti
            expect((await sutartis.prekes(1n))[2]).to.equal(10n);
            expect(await sutartis.uzsakymoIdSkaitliukas()).to.equal(1n);
        });

        it("Negalima užsakyti neegzistuojančios prekės ar netinkamo kiekio", async function () {
            const {
                sutartis,
                pirkejas,
                kainaA
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await expect(
                sutartis.connect(pirkejas).pirktPrekes(
                    [99n],
                    [1n],
                    { value: kainaA }
                )
            ).to.revert(ethers);

            await expect(
                sutartis.connect(pirkejas).pirktPrekes(
                    [1n],
                    [0n],
                    { value: 0n }
                )
            ).to.revert(ethers);

            await expect(
                sutartis.connect(pirkejas).pirktPrekes(
                    [1n],
                    [11n],
                    { value: kainaA * 11n }
                )
            ).to.revert(ethers);
        });

        it("Pardavėjas negali pats pirkti prekių", async function () {
            const {
                sutartis,
                pardavejas,
                kainaA
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await expect(
                sutartis.pirktPrekes(
                    [1n],
                    [1n],
                    { value: kainaA }
                )
            ).to.revert(ethers);
        });
    });

    //

    describe("Užsakymų atšaukimas ir pinigų grąžinimas", function () {

        it("Pirkėjas gali atšaukti nepatvirtintą užsakymą ir atkurti prekių likučius", async function () {
            const {
                sutartis,
                pirkejas,
                kainaA,
                kainaB
            } = await networkHelpers.loadFixture(parengtiSutarti);

            const suma = kainaA * 2n + kainaB * 3n;

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n, 2n],
                [2n, 3n],
                { value: suma }
            );

            await sutartis.connect(pirkejas).atsauktUzsakyma(1n);

            const duomenys = await sutartis.gautUzsakymoDuomenis(1n);

            expect(duomenys[4]).to.equal(Busena.Atsaukta);

            // likučiai turi būt atkurti
            expect((await sutartis.prekes(1n))[2]).to.equal(10n);
            expect((await sutartis.prekes(2n))[2]).to.equal(20n);

            // pirkėjo lėšos dar laikomos sutarty, ligi kol jis jų neatsiima
            expect(duomenys[3]).to.equal(suma);

            await expect(
                sutartis.connect(pirkejas).grazintMokejima(1n)
            ).to.emit(sutartis, "GrazinimasIvykdytas")
                .withArgs(1n, await pirkejas.getAddress(), suma);

            expect(
                await ethers.provider.getBalance(await sutartis.getAddress())
            ).to.equal(0n);

            expect(
                (await sutartis.gautUzsakymoDuomenis(1n))[3]
            ).to.equal(0n);
        });

        it("Kitas naudotojas negali atšaukti užsakymo ar atsiimti pirkėjo lėšų", async function () {
            const {
                sutartis,
                pirkejas,
                kitas,
                kainaA
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n],
                [1n],
                { value: kainaA }
            );

            await expect(
                sutartis.connect(kitas).atsauktUzsakyma(1n)
            ).to.revert(ethers);

            await sutartis.connect(pirkejas).atsauktUzsakyma(1n);

            await expect(
                sutartis.connect(kitas).grazintMokejima(1n)
            ).to.revert(ethers);
        });

        it("Pirkėjas negali antrą kartą atsiimti tų pačių lėšų", async function () {
            const {
                sutartis,
                pirkejas,
                kainaA
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n],
                [1n],
                { value: kainaA }
            );

            await sutartis.connect(pirkejas).atsauktUzsakyma(1n);
            await sutartis.connect(pirkejas).grazintMokejima(1n);

            await expect(
                sutartis.connect(pirkejas).grazintMokejima(1n)
            ).to.revert(ethers);
        });

        it("Negalima įprastai atšaukti jau patvirtinto užsakymo", async function () {
            const {
                sutartis,
                pirkejas,
                kurjeris,
                kainaA
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n],
                [1n],
                { value: kainaA }
            );

            await sutartis.patvirtintUzsakyma(
                1n,
                await kurjeris.getAddress()
            );

            await expect(
                sutartis.connect(pirkejas).atsauktUzsakyma(1n)
            ).to.revert(ethers);
        });
    });

    // ========== PAGR UŽSAKYMO PROCESO TESTAVIMAS ==========

    describe("Pagrindinis užsakymo procesas", function () {

        it("Užsakymas sėkmingai įvykdomas nuo pirkimo iki mokėjimo pardavėjui", async function () {
            const {
                sutartis,
                pardavejas,
                pirkejas,
                kurjeris,
                kurjeris2,
                kainaA,
                kainaB
            } = await networkHelpers.loadFixture(parengtiSutarti);

            const suma = kainaA * 2n + kainaB * 3n;

            // 1. pirkėjas sukuria užsakymą
            await sutartis.connect(pirkejas).pirktPrekes(
                [1n, 2n],
                [2n, 3n],
                { value: suma }
            );

            // 2. pardavėjas patvirtina užsakymą ir paskiria kurjerį
            await sutartis.patvirtintUzsakyma(
                1n,
                await kurjeris.getAddress()
            );

            let duomenys = await sutartis.gautUzsakymoDuomenis(1n);

            expect(duomenys[1]).to.equal(await kurjeris.getAddress());
            expect(duomenys[4]).to.equal(Busena.Patvirtinta);
            expect(duomenys[6]).to.be.greaterThan(0n);

            // kitas kurjeris negali patvirtint pristatymo
            await expect(
                sutartis.connect(kurjeris2).patvirtintPristatyma(1n)
            ).to.revert(ethers);

            // 3. paskirtas kurjeris patvirtina pristatymą
            await sutartis.connect(kurjeris).patvirtintPristatyma(1n);

            duomenys = await sutartis.gautUzsakymoDuomenis(1n);

            expect(duomenys[4]).to.equal(Busena.Pristatyta);
            expect(duomenys[7]).to.be.greaterThan(0n);

            // 4. pirkėjas patvirtina prekių gavimą
            await sutartis.connect(pirkejas).patvirtintGavima(1n);

            duomenys = await sutartis.gautUzsakymoDuomenis(1n);

            expect(duomenys[4]).to.equal(Busena.Baigta);

            // 5. tik dabar pardavėjas gali atsiimti mokėjimą
            await expect(
                sutartis.igytMokejima(1n)
            ).to.emit(sutartis, "MokejimasIvykdytas")
                .withArgs(1n, suma);

            expect(
                await ethers.provider.getBalance(await sutartis.getAddress())
            ).to.equal(0n);

            // patikrinam ar mokėjimo nebegalima atsiimt antrąkart
            duomenys = await sutartis.gautUzsakymoDuomenis(1n);
            expect(duomenys[3]).to.equal(0n);

            await expect(
                sutartis.igytMokejima(1n)
            ).to.revert(ethers);

            // dīgi patikrinam, ar kitam užsakymui nėr netyčiom priskirtų lėšų
            expect(await sutartis.uzsakymoIdSkaitliukas()).to.equal(2n);

            // pardavėjo adresas turi būt tas, kuris įdiegė kontraktą
            expect(await sutartis.pardavejas()).to.equal(
                await pardavejas.getAddress()
            );
        });

        it("Negalima atsiimti mokėjimo, kol užsakymas nėra baigtas", async function () {
            const {
                sutartis,
                pirkejas,
                kainaA
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n],
                [1n],
                { value: kainaA }
            );

            await expect(
                sutartis.igytMokejima(1n)
            ).to.revert(ethers);
        });

        it("Pardavėjas negali patvirtinti jau patvirtinto užsakymo antrą kartą", async function () {
            const {
                sutartis,
                pirkejas,
                kurjeris,
                kainaA
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n],
                [1n],
                { value: kainaA }
            );

            await sutartis.patvirtintUzsakyma(
                1n,
                await kurjeris.getAddress()
            );

            await expect(
                sutartis.patvirtintUzsakyma(1n, await kurjeris.getAddress())
            ).to.revert(ethers);
        });

        it("Pardavėjas gali priskirti tik patvirtintą kurjerį", async function () {
            const {
                sutartis,
                pirkejas,
                kurjeris2,
                kainaA
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n],
                [1n],
                { value: kainaA }
            );

            await expect(
                sutartis.patvirtintUzsakyma(1n, await kurjeris2.getAddress())
            ).to.revert(ethers);
        });

        it("Negalima patvirtinti neegzistuojančio užsakymo", async function () {
            const { sutartis, kurjeris } =
                await networkHelpers.loadFixture(parengtiSutarti);

            await expect(
                sutartis.patvirtintUzsakyma(99n, await kurjeris.getAddress())
            ).to.revert(ethers);
        });

        it("Kitas naudotojas negali patvirtinti užsakymo", async function () {
            const {
                sutartis,
                pirkejas,
                kitas,
                kurjeris,
                kainaA
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n],
                [1n],
                { value: kainaA }
            );

            await expect(
                sutartis.connect(kitas).patvirtintUzsakyma(
                    1n,
                    await kurjeris.getAddress()
                )
            ).to.revert(ethers);
        });
    });

    // ========== TERMINŲ TESTAVIMAS ==========

    describe("Užsakymų terminai", function () {

        it("Pirkėjas negali atšaukti nepristatyto užsakymo iki pristatymo termino pabaigos", async function () {
            const {
                sutartis,
                pirkejas,
                kurjeris,
                kainaA
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n],
                [1n],
                { value: kainaA }
            );

            await sutartis.patvirtintUzsakyma(
                1n,
                await kurjeris.getAddress()
            );

            // paankstinam laiką bet paliekam 60 s lig termino
            await networkHelpers.time.increase(10 * 24 * 60 * 60 - 60);

            await expect(
                sutartis.connect(pirkejas).atsauktNepristatytaUzsakyma(1n)
            ).to.revert(ethers);
        });

        it("Pirkėjas gali atšaukti nepristatytą užsakymą pasibaigus terminui", async function () {
            const {
                sutartis,
                pirkejas,
                kurjeris,
                kainaA
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n],
                [1n],
                { value: kainaA }
            );

            await sutartis.patvirtintUzsakyma(
                1n,
                await kurjeris.getAddress()
            );

            await networkHelpers.time.increase(10 * 24 * 60 * 60 + 60);

            await sutartis.connect(pirkejas).atsauktNepristatytaUzsakyma(1n);

            const duomenys = await sutartis.gautUzsakymoDuomenis(1n);

            expect(duomenys[4]).to.equal(Busena.Atsaukta);

            // lėšos dar turi būt sutarty ligi kol pirkėjas jų neatsiėmė
            expect(duomenys[3]).to.equal(kainaA);

            await sutartis.connect(pirkejas).grazintMokejima(1n);

            expect(
                await ethers.provider.getBalance(await sutartis.getAddress())
            ).to.equal(0n);
        });

        it("Užsakymas negali būti automatiškai užbaigtas iki gavimo patvirtinimo termino pabaigos", async function () {
            const {
                sutartis,
                pirkejas,
                pardavejas,
                kurjeris,
                kainaA
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n],
                [1n],
                { value: kainaA }
            );

            await sutartis.patvirtintUzsakyma(
                1n,
                await kurjeris.getAddress()
            );

            await sutartis.connect(kurjeris).patvirtintPristatyma(1n);

            await networkHelpers.time.increase(2 * 24 * 60 * 60 - 60);

            await expect(
                sutartis.connect(pardavejas).uzbaigtPasibaigusGavimoPatvirtinimoTerminui(1n)
            ).to.revert(ethers);
        });

        it("Užsakymą gali užbaigti tik pardavėjas pasibaigus gavimo patvirtinimo terminui", async function () {
            const {
                sutartis,
                pirkejas,
                pardavejas,
                kurjeris,
                kitas,
                kainaA
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n],
                [1n],
                { value: kainaA }
            );

            await sutartis.patvirtintUzsakyma(
                1n,
                await kurjeris.getAddress()
            );

            await sutartis.connect(kurjeris).patvirtintPristatyma(1n);

            await networkHelpers.time.increase(2 * 24 * 60 * 60 + 60);

            await expect(
                sutartis.connect(kitas)
                    .uzbaigtPasibaigusGavimoPatvirtinimoTerminui(1n)
            ).to.revert(ethers);

            await sutartis.connect(pardavejas)
                .uzbaigtPasibaigusGavimoPatvirtinimoTerminui(1n);

            const duomenys = await sutartis.gautUzsakymoDuomenis(1n);

            expect(duomenys[4]).to.equal(Busena.Baigta);

            // po užbaigimo pardavėjas gali atsiimt mokėjimą
            await sutartis.igytMokejima(1n);

            expect(
                await ethers.provider.getBalance(await sutartis.getAddress())
            ).to.equal(0n);
        });
    });

    // ========== GINČŲ SPRENDIMO TESTAVIMAS ==========

    describe("Ginčų sprendimas", function () {

        it("Pirkėjas gali pradėti ginčą po pristatymo patvirtinimo", async function () {
            const {
                sutartis,
                pirkejas,
                kurjeris,
                kainaA
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n],
                [1n],
                { value: kainaA }
            );

            await sutartis.patvirtintUzsakyma(
                1n,
                await kurjeris.getAddress()
            );

            await sutartis.connect(kurjeris).patvirtintPristatyma(1n);

            const irodymuMaisa = ethers.keccak256(
                ethers.toUtf8Bytes("Pirkėjo pateikti įrodymai")
            );

            await sutartis.connect(pirkejas).pradetGinca(
                1n,
                irodymuMaisa
            );

            const duomenys = await sutartis.gautUzsakymoDuomenis(1n);

            expect(duomenys[4]).to.equal(Busena.Gince);
            expect(duomenys[8]).to.equal(irodymuMaisa);
        });

        it("Ginčą gali išspręsti tik ginčų teisėjas", async function () {
            const {
                sutartis,
                pirkejas,
                kurjeris,
                kitas,
                gincuTeisejas,
                kainaA
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n],
                [1n],
                { value: kainaA }
            );

            await sutartis.patvirtintUzsakyma(
                1n,
                await kurjeris.getAddress()
            );

            await sutartis.connect(kurjeris).patvirtintPristatyma(1n);

            const irodymuMaisa = ethers.keccak256(
                ethers.toUtf8Bytes("Įrodymai")
            );

            await sutartis.connect(pirkejas).pradetGinca(
                1n,
                irodymuMaisa
            );

            await expect(
                sutartis.connect(kitas).issprestGinca(1n, true)
            ).to.revert(ethers);
        });

        it("Jeigu ginčas išsprendžiamas pirkėjo naudai, pirkėjas gali atgauti pinigus", async function () {
            const {
                sutartis,
                pirkejas,
                kurjeris,
                gincuTeisejas,
                kainaA
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n],
                [1n],
                { value: kainaA }
            );

            await sutartis.patvirtintUzsakyma(
                1n,
                await kurjeris.getAddress()
            );

            await sutartis.connect(kurjeris).patvirtintPristatyma(1n);

            const irodymuMaisa = ethers.keccak256(
                ethers.toUtf8Bytes("Pirkėjo įrodymai")
            );

            await sutartis.connect(pirkejas).pradetGinca(
                1n,
                irodymuMaisa
            );

            await sutartis.connect(gincuTeisejas).issprestGinca(1n, true);

            const duomenys = await sutartis.gautUzsakymoDuomenis(1n);

            expect(duomenys[4]).to.equal(Busena.GincasPirkejoNaudai);

            await sutartis.connect(pirkejas).grazintMokejima(1n);

            expect(
                await ethers.provider.getBalance(await sutartis.getAddress())
            ).to.equal(0n);
        });

        it("Jeigu ginčas išsprendžiamas pardavėjo naudai, pardavėjas gali atsiimti pinigus", async function () {
            const {
                sutartis,
                pirkejas,
                kurjeris,
                gincuTeisejas,
                kainaA
            } = await networkHelpers.loadFixture(parengtiSutarti);

            await sutartis.connect(pirkejas).pirktPrekes(
                [1n],
                [1n],
                { value: kainaA }
            );

            await sutartis.patvirtintUzsakyma(
                1n,
                await kurjeris.getAddress()
            );

            await sutartis.connect(kurjeris).patvirtintPristatyma(1n);

            const irodymuMaisa = ethers.keccak256(
                ethers.toUtf8Bytes("Pirkėjo įrodymai")
            );

            await sutartis.connect(pirkejas).pradetGinca(
                1n,
                irodymuMaisa
            );

            await sutartis.connect(gincuTeisejas).issprestGinca(1n, false);

            const duomenys = await sutartis.gautUzsakymoDuomenis(1n);

            expect(duomenys[4]).to.equal(Busena.Baigta);

            await sutartis.igytMokejima(1n);

            expect(
                await ethers.provider.getBalance(await sutartis.getAddress())
            ).to.equal(0n);
        });
    });

});