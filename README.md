# Prekių pirkimo ir pristatymo sistema

**Projekto versija:** v0.1  
**Technologijos:** Solidity, Hardhat 3, Ethers.js, TypeScript

## 1. Projekto aprašymas

Projekto tikslas – sukurti decentralizuotą prekių pirkimo ir pristatymo sistemą, kurioje pirkimo procesą, mokėjimų laikymą ir jų išmokėjimą valdo Ethereum blokų grandinėje įdiegta išmanioji sutartis.

Sistema leidžia pardavėjui skelbti prekes ir jų kainas, pirkėjui įsigyti vieną ar kelias prekes, o kurjeriui patvirtinti užsakymo pristatymą. Pirkėjo sumokėti pinigai perduodami išmaniajai sutarčiai ir joje laikomi iki užsakymo užbaigimo. Pardavėjas gali atsiimti mokėjimą tik įvykdžius nustatytas sąlygas.

Projektas papildomai išplečia įprastą pirkimo ir pristatymo procesą: palaikomi keli nepriklausomi užsakymai, pristatymo ir gavimo patvirtinimo terminai bei ginčų sprendimas.

## 2. Dalyviai ir jų teisės

Sistemoje numatyti keturi pagrindiniai vaidmenys:

| Dalyvis        | Teisės ir atsakomybės                                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Pardavėjas     | Prideda naujas prekes, keičia jų informaciją bei likučius, patvirtina užsakymus, paskiria kurjerius ir atsiima užbaigtų užsakymų mokėjimus. |
| Pirkėjas       | Perka prekes, apmoka užsakymus, gali atšaukti dar nepatvirtintą užsakymą, patvirtina prekių gavimą ir prireikus inicijuoja ginčą.           |
| Kurjeris       | Gali patvirtinti tik jam priskirto užsakymo pristatymą.                                                                                     |
| Ginčų teisėjas | Išnagrinėja inicijuotą ginčą ir priima sprendimą, ar mokėjimas turi būti grąžintas pirkėjui, ar perduotas pardavėjui.                       |

Šioje versijoje naudojamas vienas pardavėjas, kurio adresas nustatomas sutarties diegimo metu. Ginčų teisėjo adresas taip pat perduodamas sutarties konstruktoriui. Pirkėjas ir kurjeris nurodomi atskiriems užsakymams.

## 3. Verslo proceso eiga

### 3.1. Prekių paskelbimas

Pardavėjas gali įtraukti naujas prekes į sistemą, nurodydamas jų pavadinimą, kainą ir turimą kiekį. Taip pat galima atnaujinti jau paskelbtų prekių informaciją.

Kiekvienai prekei suteikiamas unikalus identifikacinis numeris. Prekių likutis sumažinamas pirkėjui pateikus užsakymą.

### 3.2. Užsakymo sukūrimas ir apmokėjimas

Pirkėjas pasirenka vieną ar kelias prekes bei jų kiekius ir pateikia užsakymą. Kiekvienas užsakymas turi unikalų identifikacinį numerį ir yra nepriklausomas nuo kitų užsakymų.

Užsakymo suma apskaičiuojama pagal pasirinktų prekių kiekius ir jų kainas užsakymo sudarymo metu. Pirkėjas privalo pervesti tikslią apskaičiuotą ETH sumą. Mokėjimas saugomas išmaniojoje sutartyje, kol užsakymas bus užbaigtas arba atsiras pagrindas grąžinti pinigus.

### 3.3. Užsakymo patvirtinimas ir pristatymas

Pardavėjas patikrina užsakymą ir jį patvirtina, kartu nurodydamas kurjerio adresą. Nuo patvirtinimo momento pradedamas skaičiuoti 10 dienų pristatymo terminas.

Pristatęs prekes, paskirtas kurjeris iškviečia pristatymo patvirtinimo funkciją. Tuomet užsakymo būsena pakeičiama į „Pristatyta“ ir pradedamas skaičiuoti 2 dienų pirkėjo gavimo patvirtinimo terminas.

Pirkėjas, gavęs prekes, patvirtina jų gavimą. Užsakymo būsena pakeičiama į „Baigta“, o pardavėjui atsiranda galimybė atsiimti už užsakymą sumokėtus pinigus.

Jeigu pirkėjas per nustatytą laiką nepatvirtina gavimo, pardavėjas gali iškviesti funkciją, kuri užbaigia užsakymą pasibaigus terminui. Tai reikalinga tam, kad procesas neužstrigtų vien dėl pirkėjo neveikimo.

### 3.4. Užsakymo atšaukimas ir pinigų grąžinimas

Numatyti du pagrindiniai užsakymo atšaukimo atvejai:

- **Iki pardavėjo patvirtinimo:** pirkėjas gali pats atšaukti užsakymą. Prekių kiekiai grąžinami į likučius, o sumokėti pinigai gali būti susigrąžinti.
- **Nepristačius per nustatytą terminą:** jeigu pardavėjo paskirtas kurjeris nepatvirtina pristatymo per 10 dienų, pirkėjas gali atšaukti užsakymą ir susigrąžinti pinigus.

Atšaukus užsakymą, jo būsena pakeičiama į „Atšaukta“. Pinigų grąžinimas atliekamas atskiru funkcijos iškvietimu.

### 3.5. Ginčų sprendimas

Jeigu pirkėjas nesutinka su pristatymo rezultatu, jis gali inicijuoti ginčą per pirkėjo gavimo patvirtinimo terminą. Inicijuodamas ginčą pirkėjas pateikia įrodymų maišos reikšmę (`bytes32`), kuri gali būti naudojama išorinėje įrodymų saugykloje laikomiems duomenims identifikuoti.

Ginčą nagrinėja iš anksto nurodytas ginčų teisėjas:

- Jeigu sprendimas priimamas pirkėjo naudai, užsakymo būsena pakeičiama į „Ginčas išspręstas pirkėjo naudai“, o pirkėjas gali susigrąžinti mokėjimą.
- Jeigu sprendimas priimamas pardavėjo naudai, užsakymas užbaigiamas ir pardavėjas gali atsiimti mokėjimą.

## 4. Užsakymo būsenos

Kiekvienas užsakymas turi vieną iš šių būsenų:

| Būsena                | Reikšmė                                                                       |
| --------------------- | ----------------------------------------------------------------------------- |
| `Uzsakyta`            | Pirkėjas pateikė ir apmokėjo užsakymą, tačiau pardavėjas jo dar nepatvirtino. |
| `Patvirtinta`         | Pardavėjas patvirtino užsakymą ir paskyrė kurjerį.                            |
| `Pristatyta`          | Kurjeris patvirtino pristatymą, laukiama pirkėjo patvirtinimo arba ginčo.     |
| `Baigta`              | Užsakymas sėkmingai užbaigtas, pardavėjas gali atsiimti mokėjimą.             |
| `Atsaukta`            | Užsakymas atšauktas, pirkėjas gali susigrąžinti mokėjimą.                     |
| `Gince`               | Pirkėjas inicijavo ginčą, laukiama ginčų teisėjo sprendimo.                   |
| `GincasPirkejoNaudai` | Ginčas išspręstas pirkėjo naudai, pirkėjas gali susigrąžinti mokėjimą.        |

## 5. Proceso sekos diagrama

Pagrindinė sėkmingo užsakymo eiga:

```mermaid
sequenceDiagram
    actor P as Pardavėjas
    actor B as Pirkėjas
    actor K as Kurjeris
    participant SC as Išmanioji sutartis

    P->>SC: pridetPreke()
    SC-->>P: Prekė pridėta

    B->>SC: pirktPrekes()
    Note over B,SC: Pirkėjas perveda tikslią užsakymo sumą
    SC-->>B: Užsakymas sukurtas

    P->>SC: patvirtintUzsakyma()
    Note over P,SC: Paskiriamas kurjeris, pradedamas 10 dienų terminas
    SC-->>P: Užsakymas patvirtintas

    K->>SC: patvirtintPristatyma()
    Note over K,SC: Pradedamas 2 dienų gavimo patvirtinimo terminas
    SC-->>K: Pristatymas patvirtintas

    B->>SC: patvirtintGavima()
    SC-->>B: Užsakymas užbaigtas

    P->>SC: igytMokejima()
    SC-->>P: Mokėjimas perduotas pardavėjui
```

Papildomos proceso šakos:

- Pirkėjas gali atšaukti užsakymą iki pardavėjo patvirtinimo.
- Nepristačius prekių per nustatytą terminą, pirkėjas gali atšaukti užsakymą.
- Pirkėjui nepatvirtinus gavimo per nustatytą terminą, užsakymą gali užbaigti pardavėjas.
- Pirkėjas gali inicijuoti ginčą, kurį išsprendžia ginčų teisėjas.

## 6. Prielaidos ir apribojimai

- Sistemoje naudojamas vienas pardavėjas, nustatomas sutarties diegimo metu. Keli pirkėjai ir kurjeriai gali naudotis sistema nepriklausomai vienas nuo kito.
- Išmanioji sutartis negali fiziškai patikrinti, ar prekės buvo išsiųstos arba pristatytos. Ji remiasi pardavėjo, kurjerio ir pirkėjo atliekamais patvirtinimais.
- Ginčų teisėjas yra patikimas trečiasis asmuo, kurio adresas nustatomas diegiant sutartį. Jo sprendimas vykdomas išmaniosios sutarties nustatyta tvarka.
- Įrodymų maiša saugoma blokų grandinėje, tačiau patys įrodymai turi būti laikomi išorinėje saugykloje.
- Blokų grandinė pati nevykdo funkcijų pasibaigus terminui. Tam reikalingas atskiras naudotojo transakcijos iškvietimas.
- Po pristatymo termino atšaukus užsakymą prekių likutis automatiškai neatkuriamas, nes negalima patikimai nustatyti, ar prekės nebuvo išsiųstos.

## 7. Naudojamos technologijos

- Solidity – išmaniosios sutarties programavimui.
- Hardhat 3 – kūrimo aplinkai, vietiniam Ethereum tinklui, testavimui ir sutarties diegimui.
- Ethers.js – sąveikai su išmaniąja sutartimi.
- TypeScript – diegimo, pradinės konfigūracijos ir automatinių testų scenarijams.
- Mocha ir Chai – automatiniams testams.

## 8. Projekto paleidimas

### 8.1. Reikalavimai

Prieš paleidžiant projektą turi būti įdiegta:

- Node.js (v22.13.0 arba naujesnė versija)
- npm

### 8.2. Priklausomybių įdiegimas

Atsisiuntus projektą, pagrindiniame projekto kataloge vykdyti:

```bash
npm install
```

### 8.3. Išmaniosios sutarties kompiliavimas

```bash
npx hardhat compile
```

### 8.4. Automatinių testų paleidimas

```bash
npx hardhat test
```

### 8.5. Vietinio tinklo paleidimas

Pirmajame terminale paleisti vietinį Hardhat tinklą:

```bash
npx hardhat node
```

### 8.6. Išmaniosios sutarties įdiegimas

Atidaryti antrą terminalą projekto kataloge ir vykdyti:

```bash
npx hardhat ignition deploy ./ignition/modules/PrekiuPirkimas.ts --network localhost
```

Diegimo metu ginčų teisėjo adresas perduodamas sutarties konstruktoriui, o pardavėjo adresu tampa sutartį diegianti paskyra.

### 8.7. Pradinės konfigūracijos paleidimas

Po sutarties įdiegimo paleisti:

```bash
npx hardhat run scripts/setup.ts --network localhost
```

Pradinės konfigūracijos scenarijus:

- Prideda kelias demonstracines prekes.
- Priskiria vietinio Hardhat tinklo paskyras demonstravimo vaidmenims.
- Išveda pardavėjo, pirkėjo, kurjerio ir ginčų teisėjo adresus.
- Išveda įdiegtos sutarties adresą.

Demonstravimo paskyrų išdėstymas:

| Hardhat paskyra | Vaidmuo        |
| --------------- | -------------- |
| `Account #0`    | Pardavėjas     |
| `Account #1`    | Pirkėjas       |
| `Account #2`    | Kurjeris       |
| `Account #3`    | Ginčų teisėjas |

Norint pradėti demonstraciją nuo pradinės būsenos, reikia iš naujo paleisti vietinį tinklą, iš naujo įdiegti sutartį ir pakartoti pradinės konfigūracijos scenarijų. Pakartotiniam diegimui naudojamas `--reset` parametras:

```bash
npx hardhat ignition deploy ./ignition/modules/PrekiuPirkimas.ts --network localhost --reset
```

Po diegimo dar kartą paleidžiamas `setup.ts` scenarijus.

## 9. Testavimas

Automatiniai išmaniosios sutarties testai vykdomi naudojant Hardhat ir Mocha / Chai:

```bash
npx hardhat test
```

Testais tikrinami pagrindiniai sistemos scenarijai ir proceso taisyklės. Šiuo metu tikrinama:

- Sėkmingas kelių prekių užsakymo sukūrimas ir apmokėjimas.
- Užsakymo patvirtinimas, kurjerio pristatymo patvirtinimas ir pirkėjo gavimo patvirtinimas.
- Pardavėjo galimybė atsiimti užbaigto užsakymo mokėjimą.
- Neleistini veiksmai, pavyzdžiui, bandymas patvirtinti užsakymą ne pardavėjo paskyra.
- Užsakymo atšaukimas ir pinigų grąžinimas.
- Terminų ir ginčų sprendimo logika.
