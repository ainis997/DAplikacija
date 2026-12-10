export async function uzkrautPrekes(kontraktas: any) {
    const sekantisId = await kontraktas.prekesIdSkaitliukas();

    const prekes = [];

    for (let id = 1n; id < sekantisId; id++) {
        const preke = await kontraktas.prekes(id);

        prekes.push({
            id,
            pav: preke[0],
            kaina: preke[1],
            likutis: preke[2]
        });
    }

    return prekes;
}