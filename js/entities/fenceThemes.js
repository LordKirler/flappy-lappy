export const FENCE_THEMES = [
    {
        id: "pine",
        name: "Светлая сосна",
        plankDark: "#8C5A2B",
        plankMid: "#B67A3D",
        plankLight: "#D49B5A",
        railDark: "#69411D",
        railLight: "#9E6836",
        outline: "#3B220E",
        nail: "#CBD5E1",
        moss: "#65A30D",
    },
    {
        id: "aged_oak",
        name: "Старый дуб",
        plankDark: "#4A3222",
        plankMid: "#6B4932",
        plankLight: "#8A6144",
        railDark: "#362317",
        railLight: "#5C3E2A",
        outline: "#21140C",
        nail: "#94A3B8",
        moss: "#4D7C0F",
    },
    {
        id: "barnwood",
        name: "Амбарная доска",
        plankDark: "#5C2B29",
        plankMid: "#873E3A",
        plankLight: "#A85650",
        railDark: "#42211F",
        railLight: "#6E3A37",
        outline: "#291211",
        nail: "#E2E8F0",
        moss: "#84CC16",
    },
    {
        id: "birch_paint",
        name: "Крашеный штакетник",
        plankDark: "#94A3B8",
        plankMid: "#CBD5E1",
        plankLight: "#E2E8F0",
        railDark: "#64748B",
        railLight: "#94A3B8",
        outline: "#334155",
        nail: "#475569",
        moss: "#22C55E",
    },
    {
        id: "charred",
        name: "Обожжённый ясень",
        plankDark: "#272322",
        plankMid: "#3F3836",
        plankLight: "#594F4C",
        railDark: "#1A1716",
        railLight: "#36302E",
        outline: "#110E0D",
        nail: "#F59E0B",
        moss: null,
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
