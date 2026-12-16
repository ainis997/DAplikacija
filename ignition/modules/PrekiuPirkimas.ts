import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("PrekiuPirkimasModulis", (m) => {
    const pardavejas = m.getAccount(0);
    const kurjeris = m.getAccount(2);
    const gincuTeisejas = m.getAccount(3);
    const prekiuPirkimas = m.contract(
        "PrekiuPirkimas",
        [kurjeris, gincuTeisejas],
        { from: pardavejas }
    );
    return { prekiuPirkimas };
});