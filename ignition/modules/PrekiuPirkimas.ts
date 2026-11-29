import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("PrekiuPirkimasModulis", (m) => {
    const pardavejas = m.getAccount(0);
    const gincuTeisejas = m.getAccount(3);  // 
    const prekiuPirkimas = m.contract(
        "PrekiuPirkimas",
        [gincuTeisejas],
        { from: pardavejas }
    );
    return { prekiuPirkimas };
});