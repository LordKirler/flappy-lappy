export const FENCE_THEMES = [
    {
        id: "pine",
        name: "Светлая сосна",
        plankDark: "#A67C52",
        plankMid: "#C69B6D",
        plankLight: "#D9B68C",
        railDark: "#87603B",
        railLight: "#B38A5E",
        outline: "#4D3520",
        nail: "#A8A29E",
        moss: "#5B6E47",
    },
    {
        id: "aged_oak",
        name: "Старый дуб",
        plankDark: "#523F31",
        plankMid: "#6E5644",
        plankLight: "#8A6F5A",
        railDark: "#3B2D22",
        railLight: "#5E4838",
        outline: "#261C15",
        nail: "#78716C",
        moss: "#4A593D",
    },
    {
        id: "barnwood",
        name: "Амбарная доска",
        plankDark: "#6E4740",
        plankMid: "#8C5E54",
        plankLight: "#A6786D",
        railDark: "#52342E",
        railLight: "#785048",
        outline: "#33201C",
        nail: "#B8B2A8",
        moss: "#63704C",
    },
    {
        id: "birch_paint",
        name: "Крашеный штакетник",
        plankDark: "#C7C3BA",
        plankMid: "#DDD9CF",
        plankLight: "#ECE9E2",
        railDark: "#9E998E",
        railLight: "#C2BEB4",
        outline: "#57534E",
        nail: "#6B665F",
        moss: "#5E7354",
    },
    {
        id: "charred",
        name: "Обожжённый ясень",
        plankDark: "#2B2624",
        plankMid: "#3E3734",
        plankLight: "#544B47",
        railDark: "#1C1817",
        railLight: "#36302D",
        outline: "#141110",
        nail: "#8C7A65",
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
