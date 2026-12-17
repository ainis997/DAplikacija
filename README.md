# Prekių pirkimo ir pristatymo sistema

**Projekto versija:** v0.2
**Technologijos:** Solidity, Hardhat 3, Ethers.js, TypeScript, React, Vite, MetaMask

## 1. Projekto aprašymas

Projektas – decentralizuota prekių pirkimo ir pristatymo sistema. Pirkimo procesą, mokėjimų laikymą bei jų išmokėjimą valdo testinėje Ethereum blokų grandinėje įdiegta išmanioji sutartis, o su ja sąveikaujama per React naudotojo sąsają ir MetaMask piniginę.

Sąsajoje galima peržiūrėti ir redaguoti (tik pardavėjui) prekes, sudėti jas į paskyrai skirtą pirkinių krepšelį, sukurti apmokėtą užsakymą ir atlikti užsakymo veiksmus pagal prijungtos paskyros vaidmenį. Pirkėjo sumokėti pinigai laikomi sutartyje iki užsakymo užbaigimo arba grąžinimo.

Projektas palaiko kelis nepriklausomus užsakymus, pristatymo ir gavimo patvirtinimo terminus, lėšų grąžinimą bei ginčų sprendimą.

## 2. Dalyviai ir jų teisės

Sistemoje numatyti keturi pagrindiniai vaidmenys:

| Dalyvis        | Teisės ir atsakomybės                                                                                                                                 |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pardavėjas     | Prideda naujas prekes, keičia jų informaciją bei likučius, patvirtina užsakymus, paskiria patvirtintą kurjerį ir atsiima užbaigtų užsakymų mokėjimus. |
| Pirkėjas       | Perka prekes, apmoka užsakymus, gali atšaukti dar nepatvirtintą užsakymą, patvirtina prekių gavimą ir prireikus inicijuoja ginčą.                     |
| Kurjeris       | Gali patvirtinti tik jam priskirto užsakymo pristatymą.                                                                                               |
| Ginčų teisėjas | Išnagrinėja inicijuotą ginčą ir priima sprendimą, ar mokėjimas turi būti grąžintas pirkėjui, ar perduotas pardavėjui.                                 |

Šioje versijoje naudojamas vienas pardavėjas, kurio adresas nustatomas sutarties diegimo metu. Patvirtinto kurjerio ir ginčų teisėjo adresai taip pat perduodami konstruktoriui. Kiekvienam užsakymui pardavėjas gali priskirti tik šį patvirtintą kurjerį.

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

Jeigu pirkėjas nesutinka su pristatymo rezultatu, jis gali inicijuoti ginčą per pirkėjo gavimo patvirtinimo terminą. Įvedamo įrodymo teksto `keccak256` maiša (`bytes32`) įrašoma į sutartį.

v0.2 sąsajoje ginčo pradėjimas, pardavėjo atsakymas ir sprendimas atliekami užsakymo kortelėje, skiltyje „Užsakymai“. Įrodymo tekstas saugomas jį įvedusios naršyklės `localStorage`; jis neįkeliamas į atskirą ar bendrą saugyklą. Išvalius naršyklės duomenis, teksto atkurti nepavyks.

Ginčą nagrinėja sutarties diegimo metu nurodytas ginčų teisėjas:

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
- Įrodymų maišos saugomos blokų grandinėje, o įrodymų tekstas – tik juos įvedusios naršyklės `localStorage`; v0.2 nenaudoja bendros išorinės įrodymų saugyklos.
- Blokų grandinė pati nevykdo funkcijų pasibaigus terminui. Tam reikalingas atskiras naudotojo transakcijos iškvietimas.
- Po pristatymo termino atšaukus užsakymą prekių likutis automatiškai neatkuriamas, nes negalima patikimai nustatyti, ar prekės nebuvo išsiųstos.

## 7. Naudojamos technologijos

- Solidity 0.8.34 – išmaniajai sutarčiai (versija nustatyta `hardhat.config.ts`).
- Hardhat 3.22.0 ir Hardhat Ignition 3.1.10 – kompiliavimui, vietiniam tinklui, testams ir diegimui.
- Ethers.js 6.17.0 – sąveikai su sutartimi.
- TypeScript 6.0.3 (sutarties projektas), TypeScript 7.0.2 (sąsaja).
- React 19.3.1 ir Vite 8.4.2 – interneto sąsajai.
- Mocha 12.0.3 ir Chai 6.3.0 – automatiniams sutarties testams.

## 8. Projekto paleidimas

### 8.1. Reikalavimai

Patikrinta aplinka: Node.js v26.13.1 ir npm 11.20.0. Projektui reikia Node.js v22.13.0 arba naujesnės versijos ir npm. Sutarties bei sąsajos dalys turi atskirus `package-lock.json` failus.

### 8.2. Priklausomybių įdiegimas

Atsisiuntus projektą, pagrindiniame projekto kataloge įdiegti sutarties projekto priklausomybes:

```bash
npm ci
```

Sąsajos priklausomybes įdiegti iš pagrindinio katalogo:

```bash
npm ci --prefix frontend
```

### 8.3. Sutarties kompiliavimas ir testai

```bash
npx hardhat compile
npx hardhat test
```

Testai vykdomi atskirame laikinos būsenos Hardhat tinkle; jiems nereikia paleisti `npx hardhat node`.

### 8.4. Vietinio tinklo paleidimas

Pirmajame terminale, projekto pagrindiniame kataloge, paleisti vietinį tinklą:

```bash
npx hardhat node
```

Tinklo RPC adresas – `http://127.0.0.1:8545`, `chain ID` – `31337` (`0x7a69`). Palikti šį terminalą veikti.

### 8.5. Sutarties diegimas ir pradinė būsena

Antrajame terminale, projekto pagrindiniame kataloge, kompiliuoti sutartį, įdiegti ją į vietinį tinklą ir paruošti demonstracinę pradinę būseną:

```bash
npx hardhat compile
npx hardhat ignition deploy ./ignition/modules/PrekiuPirkimas.ts --network localhost --reset
npx hardhat run scripts/setup.ts --network localhost
npx hardhat run scripts/export_frontend_config.ts
```

Ignition modulis sutartį diegia iš `Account #0` (pardavėjas), `Account #2` adresą perduoda konstruktoriui kaip patvirtintą kurjerį, o `Account #3` – kaip ginčų teisėją. `setup.ts` patikrina, kad sutartyje dar nėra prekių, ir įkelia tris demonstracines prekes:

- Klaviatūra – 0,05 ETH, likutis 10.
- Kompiuterio pelė – 0,02 ETH, likutis 20.
- Ausinės – 0,08 ETH, likutis 5.

Scenarijus išveda sutarties ir dalyvių adresus. `export_frontend_config.ts` paima sutarties adresą iš `ignition/deployments/chain-31337/deployed_addresses.json`, ABI – iš Hardhat sugeneruoto artefakto, sugeneruoja unikalų diegimo ID ir atnaujina `frontend/src/contracts/deployment.json`. Sąsaja šį failą importuoja; vietiniai ginčo įrodymai saugomi pagal diegimo ID, todėl po naujo diegimo ankstesni įrodymai nepriskiriami naujiems užsakymams net jei jų ID kartojasi. Eksporto komandą reikia pakartoti po kiekvieno sutarties diegimo.

Vietinis Hardhat tinklas pateikia iš anksto finansuotas paskyras. MetaMask įtraukite demonstravimui reikalingas paskyras importuodami jų privačius raktus iš `hardhat node` terminalo išvesties:

| Hardhat paskyra | Vaidmuo        |
| --------------- | -------------- |
| `Account #0`    | Pardavėjas     |
| `Account #1`    | Pirkėjas       |
| `Account #2`    | Kurjeris       |
| `Account #3`    | Ginčų teisėjas |

MetaMask pasirinkite arba pridėkite vietinį tinklą su RPC `http://127.0.0.1:8545` ir `chain ID 31337`. Naudokite tik vietinio Hardhat tinklo paskyras ir jų privačius raktus – neimportuokite jų į tikrą tinklą ir nenaudokite realių lėšų paskyrų demonstravimui.

### 8.6. Interneto sąsajos paleidimas

Po diegimo, pradinės būsenos paruošimo ir konfigūracijos eksporto paleiskite sąsają iš pagrindinio katalogo:

```bash
npm --prefix frontend run dev -- --host 127.0.0.1
```

Atverkite Vite terminale nurodytą vietinį adresą (paprastai `http://127.0.0.1:5173`), prijunkite MetaMask ir pasirinkite Hardhat Local tinklą bei demonstravimo vaidmeniui skirtą paskyrą.

### 8.7. Demonstracijos grąžinimas į pradinę būseną

Norint pradėti demonstraciją su tuščiu užsakymų sąrašu, vietinio tinklo nestabdykite. Palikus `npx hardhat node` veikti, iš naujo įdiekite sutartį, paruoškite pradinę būseną ir atnaujinkite sąsajos konfigūraciją:

```bash
npx hardhat ignition deploy ./ignition/modules/PrekiuPirkimas.ts --network localhost --reset
npx hardhat run scripts/setup.ts --network localhost
npx hardhat run scripts/export_frontend_config.ts
```

`--reset` nurodo Ignition iš naujo atlikti diegimą. Nauja sutartis turi tuščią būseną, o veikiančiame tinkle paskyrų nonce lieka nuoseklūs, todėl MetaMask nereikia iš naujo nustatyti. `setup.ts` atkuria pradines prekes. Sąsajos Vite serverį galima palikti veikiantį; atnaujinus konfigūracijos failą, naršyklėje perkraukite puslapį.

Visą vietinę grandinę paleiskite iš naujo tik tada, kai reikia atkurti ir tinklo paskyrų būseną. Kadangi po paleidimo naudojamas tas pats `chain ID 31337`, MetaMask gali turėti ankstesnės grandinės veiklos įrašų; tokiu atveju išvalykite vietinio tinklo paskyros veiklos duomenis MetaMask arba naudokite kitą `chain ID`.

## 9. Testavimas

Automatinius išmaniosios sutarties testus paleiskite projekto pagrindiniame kataloge:

```bash
npx hardhat test
```

Testai apima prekių valdymą, kelių ir atskirų užsakymų kūrimą, mokėjimus bei grąžinimus, vaidmenų teises, terminus ir ginčų sprendimą.

Patikros:

- `npx hardhat compile` – sėkmingai.
- `npx hardhat test` – visi 29 testai sėkmingi.
- `npm --prefix frontend run build` – sėkmingai.

### Testavimo rezultatai

Žemiau pateikti testavimo `npx hardhat test` rezultatai.

```
PrekiuPirkimas
    Prekių valdymas
      ✔ Pardavėjas gali pridėti naują prekę (74ms)
      ✔ Kitas naudotojas negali pridėti prekės
      ✔ Pardavėjas gali atnaujinti prekės duomenis
      ✔ Negalima pridėti prekės su netinkamais duomenimis
    Užsakymų kūrimas
      ✔ Galima sukurti užsakymą su keliomis skirtingomis prekėmis
      ✔ Ginčų teisėjas negali pirkti prekių
      ✔ Patvirtintas kurjeris negali pirkti prekių
      ✔ Galima sukurti kelis nepriklausomus užsakymus
      ✔ Netinkama mokėjimo suma neleidžia sukurti užsakymo
      ✔ Negalima užsakyti neegzistuojančios prekės ar netinkamo kiekio
      ✔ Pardavėjas negali pats pirkti prekių
    Užsakymų atšaukimas ir pinigų grąžinimas
      ✔ Pirkėjas gali atšaukti nepatvirtintą užsakymą ir atkurti prekių likučius
      ✔ Kitas naudotojas negali atšaukti užsakymo ar atsiimti pirkėjo lėšų
      ✔ Pirkėjas negali antrą kartą atsiimti tų pačių lėšų
      ✔ Negalima įprastai atšaukti jau patvirtinto užsakymo
    Pagrindinis užsakymo procesas
      ✔ Užsakymas sėkmingai įvykdomas nuo pirkimo iki mokėjimo pardavėjui
      ✔ Negalima atsiimti mokėjimo, kol užsakymas nėra baigtas
      ✔ Pardavėjas negali patvirtinti jau patvirtinto užsakymo antrą kartą
      ✔ Pardavėjas gali priskirti tik patvirtintą kurjerį
      ✔ Negalima patvirtinti neegzistuojančio užsakymo
      ✔ Kitas naudotojas negali patvirtinti užsakymo
    Užsakymų terminai
      ✔ Pirkėjas negali atšaukti nepristatyto užsakymo iki pristatymo termino pabaigos
      ✔ Pirkėjas gali atšaukti nepristatytą užsakymą pasibaigus terminui
      ✔ Užsakymas negali būti automatiškai užbaigtas iki gavimo patvirtinimo termino pabaigos
      ✔ Užsakymą gali užbaigti tik pardavėjas pasibaigus gavimo patvirtinimo terminui
    Ginčų sprendimas
      ✔ Pirkėjas gali pradėti ginčą po pristatymo patvirtinimo
      ✔ Ginčą gali išspręsti tik ginčų teisėjas
      ✔ Jeigu ginčas išsprendžiamas pirkėjo naudai, pirkėjas gali atgauti pinigus
      ✔ Jeigu ginčas išsprendžiamas pardavėjo naudai, pardavėjas gali atsiimti pinigus


  29 passing (294ms)


29 passing (29 mocha)
```

## 10. Skirtumai tarp v0.3 ir v0.2

v0.3 su DI pagalba buvo įgyvendinti kelių sistemos aspektų patobulinimai:

- Naudotojų teisės

  - Pirkėjai mato tik savo užsakymus, o pardavėjas, kurjeris, ginčų teisėjas – visus.
  - Uždrausta kurjeriams ir ginčų teisėjams bandyti pirkti prekes.
  - Įtvirtinti sutartyje patvirtinti kurjeriai, užsakymus pristatyti gali tik jie.

- Kodo struktūros tvarkymas

  - Pagerinta naudotojo sąsajos (React) komponentų, hook'ų, klaidų kodo struktūra.

- Pranešimų rodymo tobulinimai
  - Pagerintas klaidų ir kitų pranešimų turinys.
  - Įgyvendintas paprastų būsenos pranešimų laikinas rodymas.

## 11. Aplikacijos grafinė sąsaja

Šiame skyrelyje pateikiama aplikacijos grafinės sąsajos ekranvaizdžių.

Svetainės prekių puslapis su MetaMask plėtinio langu dešinėje (prijungta paskyra: pirkėjo).

![alt text](images/image.png)

Pirkėjo krepšelio puslapis. Mygtukas "Pirkti visas prekes" iškvies išmaniojo kontrakto funkciją `pirktPrekes`, jei tokia transakcija bus patvirtinta MetaMask.

![alt text](images/image-1.png)

Krepšelio pirkimo procesas:

![alt text](images/image-2.png)

Užsakymų puslapyje matomas naujasis užsakymas. Užsakymo lango apačioje matomas mygtukas "Atšaukti užsakymą", kuris vykdytų išmaniosios sutarties funkciją `atsauktUzsakyma`.

![alt text](images/image-3.png)

Tas pats užsakymas pardavėjo užsakymų puslapio rodinyje. Mygtukas "Patvirtinti užsakymą" – sutarties `patvirtintUzsakyma`.

![alt text](images/image-4.png)

Patvirtinto užsakymo (su nustatytu kurjeriu) rodinys kurjeriui. Mygtukas "Patvirtinti pristatymą" – sutarties `patvirtintPristatyma`.

![alt text](images/image-5.png)

Patvirtinto pristatymo užsakymo rodinys pirkėjui. Pirkėjas gali patvirtinti prekių gavimą arba pradėti ginčą pardavėjo atžvilgiu jei pirkėjas turi tam tikrų pretenzijų. Mygtukas "Patvirtinti gavimą" – sutarties `patvirtintGavima`. Mygtukas "Pradėti ginčą" – sutarties `pradetGinca`.

![alt text](images/image-6.png)

Ginče esančio užsakymo rodinys pardavėjui. Pateikiamas teksto laukelis pardavėjui atsakyti į pirkėjo ginčą ir pateikti savo įrodymus. Mygtukas "Pateikti įrodymus" – sutarties `pateiktPardavejoIrodymuMaisa`.

![alt text](images/image-7.png)

Ginčų teisėjo matomas ginče esančio užsakymo rodinys. Teisėjas, susipažinęs su pirkėjo ir pardavimo įrodymais gali nuspręsti ginčo laimėtoją. Ginčo laimėtojo pasirinkimas iškvies išmaniosios sutarties funkciją `issprestGinca`.

![alt text](images/image-8.png)

Ginčą laimėjęs pirkėjas turi galimybę susigrąžinti savo mokėjimą. Pralaimėjęs pardavėjas nebegali gauti užsakymo mokėjimo. Mygtukas "Susigrąžinti mokėjimą" – sutarties `grazintMokejima`.

![alt text](images/image-9.png)

Sėkmingai gauto užsakymo ar pardavėjo laimėto ginčo atveju pardavėjas gali gauti priklausantį mokėjimą. Mygtukas "Gauti mokėjimą" – sutarties `igytMokejima`.

![alt text](images/image-10.png)

## 12. DI naudojimas

Projekto kūrime dalinai naudotas DI. DI naudotas v0.3 patobulinimams, testams, aplikacijos grafinės sąsajos stiliams (CSS), taip pat dalinai naudotas dokumentacijai (README.md), grafinės sąsajos kodui, konfigūracijų sąrankai, klaidoms rasti, įvairiems patarimams bei pasiūlymams.
