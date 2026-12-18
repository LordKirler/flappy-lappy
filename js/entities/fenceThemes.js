export const FENCE_THEMES = [
    {
        id: "natural_oak",
        name: "Натуральный дуб",
        plankDark: "#5C3D24",
        plankMid: "#7E5634",
        plankLight: "#9E7147",
        grain: "#3F2816",
        highlight: "#B88B5E",
        railDark: "#4A301B",
        railMid: "#694629",
        railLight: "#875E3B",
        outline: "#2B1A0D",
        nail: "#5E5A54",
        nailHighlight: "#A8A29A",
        moss: "#4E6139",
    },
    {
        id: "warm_pine",
        name: "Тёплая сосна",
        plankDark: "#8A5A2F",
        plankMid: "#AD7642",
        plankLight: "#C9935B",
        grain: "#69411E",
        highlight: "#DEAE78",
        railDark: "#6E4623",
        railMid: "#946235",
        railLight: "#B57E4B",
        outline: "#3D2511",
        nail: "#635E58",
        nailHighlight: "#B5AFA6",
        moss: "#586B3E",
    },
    {
        id: "walnut",
        name: "Тёмный орех",
        plankDark: "#3E291B",
        plankMid: "#573B28",
        plankLight: "#704E36",
        grain: "#26180F",
        highlight: "#8A654A",
        railDark: "#2E1E13",
        railMid: "#473020",
        railLight: "#61422D",
        outline: "#1C110A",
        nail: "#57504A",
        nailHighlight: "#998F85",
        moss: "#3F5230",
    },
    {
        id: "cedar",
        name: "Красный кедр",
        plankDark: "#6E3B28",
        plankMid: "#8F5138",
        plankLight: "#AD6A4C",
        grain: "#4D2618",
        highlight: "#C78465",
        railDark: "#542B1C",
        railMid: "#753F2B",
        railLight: "#96563D",
        outline: "#30170E",
        nail: "#615A54",
        nailHighlight: "#ADA49B",
        moss: "#54663B",
    },
    {
        id: "weathered_wood",
        name: "Старая доска",
        plankDark: "#544132",
        plankMid: "#705946",
        plankLight: "#8A715C",
        grain: "#382B20",
        highlight: "#A38B75",
        railDark: "#403125",
        railMid: "#594636",
        railLight: "#735C49",
        outline: "#241B14",
        nail: "#4F4B46",
        nailHighlight: "#918A82",
        moss: "#4C5E3C",
    },
];

export function createRng(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

export function pickFenceTheme(rng, preferredId = null) {
    if (preferredId) {
        const found = FENCE_THEMES.find((t) => t.id === preferredId);
        if (found) return found;
    }
    return FENCE_THEMES[Math.floor(rng() * FENCE_THEMES.length)];
}
