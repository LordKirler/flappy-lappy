export class GroundTileCache {
    constructor(randFactory) {
        this.randFactory = randFactory;
        this.cache = new Map();
    }

    getTile(theme, groundHeight, buildFn) {
        const key = `${theme.id}:${groundHeight}`;
        if (!this.cache.has(key)) {
            const rand = this.randFactory(theme.ground.seed);
            this.cache.set(key, buildFn(groundHeight, theme.ground, rand));
        }
        return this.cache.get(key);
    }
}
