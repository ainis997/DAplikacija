// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

struct Preke {
    string pav;
    uint kaina;
    uint likutis;
}

// pozicija čia = item
struct Pozicija {
    uint prekesID;
    uint kiekis;
    uint vntKaina;
}

// užsakymo būsena
enum Busena {
    Uzsakyta,
    Patvirtinta,
    Pristatyta, // kurjerio pristatymo patvirtinimas
    Baigta, // kai klientas patvirtina gavimą
    Atsaukta,
    Gince,
    GincasPirkejoNaudai // atskira būsena, kuriai atsiradus pirkėjas gali atgaut pinigus, bet pardavėjas prekių neatgauna (sk. nei Atsaukta)
}

struct Uzsakymas {
    address pirkejas;
    address kurjeris;
    Pozicija[] pozicijos;
    uint suma; // bendra užsakymo suma
    uint sumoketaSuma;
    Busena busena;
    uint sukurimoData;
    // terminai
    uint pristatytIki;
    uint patvirtintGavimaIki;
    // ginčų sprendimo duomenys
    bytes32 pirkejoIrodymuMaisa; // pačius įrodymus laikyt kontrakte - per brangu
    bytes32 pardavejoIrodymuMaisa; // dėl to čia laikom tik jų maišas, o pačius įrodymus paliekam išorėj
}

contract PrekiuPirkimas {
    mapping(uint => Preke) public prekes; // pardavėjo visų prekių sąrašas (bus)
    mapping(uint => Uzsakymas) private uzsakymai; // visi esami užsakymai

    uint public prekesIdSkaitliukas = 1; // skaičiuosma nuo 1; 0 gali reikšt neesamą įrašą
    uint public uzsakymoIdSkaitliukas = 1; // skaičiuosma nuo 1; 0 gali reikšt neesamą įrašą

    address public pardavejas; // = kontrakto savininkas

    // užsakymo žingsnių terminų konstantos
    uint public constant PRISTATYMO_TERMINAS = 10 days;
    uint public constant GAVIMO_PATVIRTINIMO_TERMINAS = 2 days;

    address public patvirtintasKurjeris;
    address public gincuTeisejas; // ginčų sprendėjo adresas

    // vykdomas diegiant kontraktą blockchainan
    constructor(address _kurjeris, address _gincuTeisejas) {
        require(
            _kurjeris != address(0) &&
                _kurjeris != msg.sender &&
                _kurjeris != _gincuTeisejas,
            unicode"Netinkamas patvirtintas kurjeris"
        );

        pardavejas = msg.sender;
        patvirtintasKurjeris = _kurjeris;
        gincuTeisejas = _gincuTeisejas;
    }

    // ĮVYKIAI

    event PrekePrideta(uint indexed prekesID);
    event PrekeAtnaujinta(uint indexed prekesID);

    event UzsakymasSukurtas(
        uint indexed uzsakymoID,
        address indexed pirkejas,
        uint suma
    );
    event UzsakymasPatvirtintas(
        uint indexed uzsakymoID,
        address indexed kurjeris
    );
    event PristatymasPatvirtintas(uint indexed uzsakymoID);
    event UzsakymasUzbaigtas(uint indexed uzsakymoID);
    event UzsakymasAtsauktas(uint indexed uzsakymoID);
    event MokejimasIvykdytas(uint indexed uzsakymoID, uint suma);
    event GrazinimasIvykdytas(
        uint indexed uzsakymoID,
        address indexed pirkejas,
        uint suma
    );

    event GincasPradetas(
        uint indexed uzsakymoID,
        address indexed pirkejas,
        bytes32 irodymuMaisa
    );
    event GincasIssprestas(uint indexed uzsakymoID, bool arPirkejoNaudai);

    // MODIFIERIAI

    modifier TikPardavejas() {
        require(
            msg.sender == pardavejas,
            unicode"Funkciją gali kviesti tik pardavėjas"
        );
        _; // čia reiškia, kad nuo čia toliau eis modifikuotos fjos kodas (jei viskas ok)
    }

    modifier TikGincuTeisejas() {
        require(
            msg.sender == gincuTeisejas,
            unicode"Funkciją gali kviesti tik ginčų teisėjas"
        );
        _;
    }

    modifier UzsakymasEgzistuoja(uint uzsakymoID) {
        // tikrinam tokiu būdu (jis tinkamas, nes ir atšauktas užsakymas yra laikomas), nors teor. galima būtų tikrint užsakymų mappingą, bet sudėtinga
        require(
            uzsakymoID > 0 && uzsakymoID < uzsakymoIdSkaitliukas,
            unicode"Užsakymas neegzistuoja"
        );
        _;
    }

    // FUNKCIJOS

    // PREKIŲ VALDYMAS

    function pridetPreke(
        string memory pav,
        uint kaina,
        uint likutis
    ) external TikPardavejas returns (uint) {
        require(bytes(pav).length > 0, unicode"Nenurodytas prekės pavadinimas");
        require(kaina > 0, unicode"Kaina turi būti teigiama");
        // likutis gali būt ir 0

        uint id = prekesIdSkaitliukas++;

        prekes[id] = Preke(pav, kaina, likutis); // pridedam prekę

        emit PrekePrideta(id);

        return id;
    }

    function atnaujintPreke(
        uint prekesID,
        string memory pav,
        uint kaina,
        uint likutis
    ) external TikPardavejas {
        require(
            prekesID > 0 && prekesID < prekesIdSkaitliukas,
            unicode"Prekė neegzistuoja"
        );
        require(bytes(pav).length > 0, unicode"Nenurodytas prekės pavadinimas");
        require(kaina > 0, unicode"Kaina turi būti teigiama");

        Preke storage p = prekes[prekesID]; // su storage gaunam, kad p — nuoroda tan mappingo elementan (prekėn)
        p.pav = pav;
        p.kaina = kaina;
        p.likutis = likutis;

        emit PrekeAtnaujinta(prekesID);
    }

    // užsakymo sukūrimas

    function pirktPrekes(
        uint[] calldata prekiuID,
        uint[] calldata kiekiai
    ) external payable {
        require(msg.sender != pardavejas, unicode"Pardavėjas pirkti negali");
        require(
            msg.sender != gincuTeisejas,
            unicode"Ginčų teisėjas pirkti negali"
        );
        require(
            msg.sender != patvirtintasKurjeris,
            unicode"Kurjeris pirkti negali"
        );
        require(prekiuID.length > 0, unicode"Tuščias užsakymas");
        require(
            prekiuID.length == kiekiai.length,
            unicode"Nesutampa prekių ID ir kiekių masyvų ilgiai"
        );

        uint id = uzsakymoIdSkaitliukas++;
        Uzsakymas storage u = uzsakymai[id]; // naujas užsakymas

        u.pirkejas = msg.sender;
        u.busena = Busena.Uzsakyta;
        u.sukurimoData = block.timestamp; // = bloko timestampas sekundėm nuo Unix epochos pradžios

        uint bendraSuma = 0; // čia dėl u.suma

        // dėl u.pozicijos
        for (uint i = 0; i < prekiuID.length; i++) {
            uint prekesID = prekiuID[i];
            uint kiekis = kiekiai[i];

            require(
                prekesID > 0 && prekesID < prekesIdSkaitliukas,
                unicode"Prekė neegzistuoja"
            );
            require(kiekis > 0, unicode"Kiekis turi būti teigiamas");

            Preke storage p = prekes[prekesID]; // pointeris ton prekėn prekių mappinge

            // tikrinam likutį
            require(p.likutis >= kiekis, unicode"Nepakanka prekių likučio");

            uint vntKaina = p.kaina;
            bendraSuma += vntKaina * kiekis;

            // sumažinam prekės likutį (JEI UŽSAKYMAS KAIP NORS ANULIUOSIS, SUGRĄŽINSIM)
            p.likutis -= kiekis;

            // išsaugom pozicijos duomenis
            u.pozicijos.push(Pozicija(prekesID, kiekis, vntKaina));
        }

        // tikrinam ar mokėjimas tinkamas
        require(msg.value == bendraSuma, unicode"Neatitinkanti mokėjimo suma");

        u.suma = bendraSuma;
        u.sumoketaSuma = msg.value;

        emit UzsakymasSukurtas(id, msg.sender, bendraSuma);
    }

    function patvirtintUzsakyma(
        uint uzsakymoID,
        address kurjeris
    ) external TikPardavejas UzsakymasEgzistuoja(uzsakymoID) {
        Uzsakymas storage u = uzsakymai[uzsakymoID];

        require(u.busena == Busena.Uzsakyta, unicode"Negalima užsakymo būsena");
        require(
            kurjeris == patvirtintasKurjeris &&
                kurjeris != u.pirkejas &&
                kurjeris != pardavejas,
            unicode"Galima priskirti tik patvirtintą kurjerį"
        );

        u.kurjeris = kurjeris;
        u.busena = Busena.Patvirtinta;
        u.pristatytIki = block.timestamp + PRISTATYMO_TERMINAS;

        emit UzsakymasPatvirtintas(uzsakymoID, kurjeris);
    }

    function patvirtintPristatyma(
        uint uzsakymoID
    ) external UzsakymasEgzistuoja(uzsakymoID) {
        Uzsakymas storage u = uzsakymai[uzsakymoID];

        require(
            msg.sender == u.kurjeris,
            unicode"Tik kurjeris gali patvirtinti pristatymą"
        );
        require(u.busena == Busena.Patvirtinta, unicode"Negalima būsena");

        u.busena = Busena.Pristatyta;
        u.patvirtintGavimaIki = block.timestamp + GAVIMO_PATVIRTINIMO_TERMINAS;

        emit PristatymasPatvirtintas(uzsakymoID);
    }

    function patvirtintGavima(
        uint uzsakymoID
    ) external UzsakymasEgzistuoja(uzsakymoID) {
        Uzsakymas storage u = uzsakymai[uzsakymoID];

        require(
            msg.sender == u.pirkejas,
            unicode"Tik pirkėjas gali patvirtinti gavimą"
        );
        require(u.busena == Busena.Pristatyta, unicode"Prekės nepristatytos");

        u.busena = Busena.Baigta;

        emit UzsakymasUzbaigtas(uzsakymoID);
    }

    function atsauktUzsakyma(
        uint uzsakymoID
    ) external UzsakymasEgzistuoja(uzsakymoID) {
        Uzsakymas storage u = uzsakymai[uzsakymoID];

        require(msg.sender == u.pirkejas, unicode"Tik pirkėjas gali atšaukti");
        require(
            u.busena == Busena.Uzsakyta,
            unicode"Negalima atšaukti užsakymo"
        );

        // grąžinam atšauktino užsakymo prekių likučius (atrezervuojam)
        for (uint i = 0; i < u.pozicijos.length; i++) {
            Pozicija storage p = u.pozicijos[i];
            prekes[p.prekesID].likutis += p.kiekis;
        }

        u.busena = Busena.Atsaukta;

        emit UzsakymasAtsauktas(uzsakymoID);
    }

    function atsauktNepristatytaUzsakyma(
        uint uzsakymoID
    ) external UzsakymasEgzistuoja(uzsakymoID) {
        Uzsakymas storage u = uzsakymai[uzsakymoID];

        require(msg.sender == u.pirkejas, unicode"Tik pirkėjas gali atšaukti");
        require(
            u.busena == Busena.Patvirtinta,
            unicode"Negalima užsakymo būsena"
        );
        require(
            block.timestamp >= u.pristatytIki,
            unicode"Pristatymo terminas dar nepasibaigė"
        );

        // nietwartinnamai perdāsan līkins, beggi stans perdāsans jāu niturrimai

        u.busena = Busena.Atsaukta;

        emit UzsakymasAtsauktas(uzsakymoID);
    }

    // jeigu pirkėjas nepatvirtino gavimo per terminą
    function uzbaigtPasibaigusGavimoPatvirtinimoTerminui(
        uint uzsakymoID
    ) external TikPardavejas UzsakymasEgzistuoja(uzsakymoID) {
        Uzsakymas storage u = uzsakymai[uzsakymoID];

        require(
            u.busena == Busena.Pristatyta,
            unicode"Negalima užsakymo būsena"
        );
        require(
            block.timestamp >= u.patvirtintGavimaIki,
            unicode"Gavimo patvirtinimo terminas dar nesibaigė"
        );

        u.busena = Busena.Baigta;

        emit UzsakymasUzbaigtas(uzsakymoID);
    }

    // MOKĖJIMO VALDYMO FUNKCIJOS (stans wakē subs zmūnents (perdāiniks/kāupants))

    function igytMokejima(
        uint uzsakymoID
    ) external TikPardavejas UzsakymasEgzistuoja(uzsakymoID) {
        Uzsakymas storage u = uzsakymai[uzsakymoID];

        require(u.busena == Busena.Baigta, unicode"Užsakymas dar nebaigtas");
        require(u.sumoketaSuma > 0, unicode"Nėra įgyjamo mokėjimo");

        uint pasiimtinaSuma = u.sumoketaSuma;
        u.sumoketaSuma = 0; // nunulinam, kad pardavėjas negalėtų darkart pasiimt pinigų

        (bool arPavyko, ) = payable(pardavejas).call{value: pasiimtinaSuma}("");
        require(arPavyko, unicode"Mokėjimas nepavyko");

        emit MokejimasIvykdytas(uzsakymoID, pasiimtinaSuma);
    }

    function grazintMokejima(
        uint uzsakymoID
    ) external UzsakymasEgzistuoja(uzsakymoID) {
        Uzsakymas storage u = uzsakymai[uzsakymoID];

        require(
            msg.sender == u.pirkejas,
            unicode"Tik pirkėjas gali atsiimti lėšas"
        );
        require(
            u.busena == Busena.Atsaukta ||
                u.busena == Busena.GincasPirkejoNaudai, // jei ginčą laimėjo pirkėjas, gali susigrąžint pinigus
            unicode"Susigrąžinti pinigų negalima"
        );
        require(u.sumoketaSuma > 0, unicode"Nėra ką grąžinti");

        uint grazintinaSuma = u.sumoketaSuma;
        u.sumoketaSuma = 0; // nunulinam, kad pirkėjas negalėtų darkart pasgrųžint pinigų

        (bool arPavyko, ) = payable(u.pirkejas).call{value: grazintinaSuma}("");
        require(arPavyko, unicode"Lėšų grąžinimas nepavyko");

        emit GrazinimasIvykdytas(uzsakymoID, u.pirkejas, grazintinaSuma);
    }

    // GINČŲ FUNKCIJOS

    function pradetGinca(
        uint uzsakymoID,
        bytes32 irodymuMaisa
    ) external UzsakymasEgzistuoja(uzsakymoID) {
        Uzsakymas storage u = uzsakymai[uzsakymoID];

        require(
            msg.sender == u.pirkejas,
            unicode"Ginčą gali pradėti tik pirkėjas"
        );
        // vvv ginčai leidžiami tik po kurjerio pristatymo patvirtinimo (iki tol — tai kurjerio atsakomybė)
        require(u.busena == Busena.Pristatyta, unicode"Negalima būsena");
        // vvv ginčai leidžiami tik iki gavimo patvirtinimo termino pabaigos (pvz. 2 dienos), po to — užsakymas automatu baigiamas
        require(
            block.timestamp < u.patvirtintGavimaIki,
            unicode"Terminas pasibaigė"
        );
        require(irodymuMaisa != bytes32(0), unicode"Nėra pateiktų įrodymų");

        u.pirkejoIrodymuMaisa = irodymuMaisa;
        u.busena = Busena.Gince;

        emit GincasPradetas(uzsakymoID, u.pirkejas, irodymuMaisa);
    }

    // pirkėjo įrodymų maiša pateikiama pradedant ginčą
    function pateiktPardavejoIrodymuMaisa(
        uint uzsakymoID,
        bytes32 irodymuMaisa
    ) external TikPardavejas UzsakymasEgzistuoja(uzsakymoID) {
        Uzsakymas storage u = uzsakymai[uzsakymoID];

        require(u.busena == Busena.Gince, unicode"Nėra vykstančio ginčo");
        require(irodymuMaisa != bytes32(0), unicode"Nėra pateiktų įrodymų");
        require(
            u.pardavejoIrodymuMaisa == bytes32(0),
            unicode"Pardavėjo įrodymai jau pateikti"
        );

        u.pardavejoIrodymuMaisa = irodymuMaisa;
    }

    function issprestGinca(
        uint uzsakymoID,
        bool arPirkejoNaudai
    ) external TikGincuTeisejas UzsakymasEgzistuoja(uzsakymoID) {
        Uzsakymas storage u = uzsakymai[uzsakymoID];

        require(u.busena == Busena.Gince, unicode"Nėra vykstančio ginčo");

        if (arPirkejoNaudai) {
            u.busena = Busena.GincasPirkejoNaudai; // naudojam spec būseną (kitos esamos netinka)
        } else {
            u.busena = Busena.Baigta;
        }

        emit GincasIssprestas(uzsakymoID, arPirkejoNaudai);
    }

    // ========== DUOMENŲ GAVIMO FUNKCIJOS

    function gautUzsakymoDuomenis(
        uint uzsakymoID
    )
        external
        view
        UzsakymasEgzistuoja(uzsakymoID)
        returns (
            address pirkejas,
            address kurjeris,
            uint suma, // bendra užsakymo suma
            uint sumoketaSuma,
            Busena busena,
            uint sukurimoData,
            // terminai
            uint pristatytIki,
            uint patvirtintGavimaIki,
            // ginčų sprendimo duomenys
            bytes32 pirkejoIrodymuMaisa,
            bytes32 pardavejoIrodymuMaisa,
            uint pozicijuSk // pačių pozicijų šia funkcija negrąžinam, tik jų sk.
        )
    {
        Uzsakymas storage u = uzsakymai[uzsakymoID];

        return (
            u.pirkejas,
            u.kurjeris,
            u.suma,
            u.sumoketaSuma,
            u.busena,
            u.sukurimoData,
            u.pristatytIki,
            u.patvirtintGavimaIki,
            u.pirkejoIrodymuMaisa,
            u.pardavejoIrodymuMaisa,
            u.pozicijos.length
        );
    }

    function gautUzsakymoPozicijas(
        uint uzsakymoID
    )
        external
        view
        UzsakymasEgzistuoja(uzsakymoID)
        returns (Pozicija[] memory)
    {
        return uzsakymai[uzsakymoID].pozicijos;
    }
}
