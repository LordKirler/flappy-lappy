import { LOCATION_THEMES } from "./locationThemes.js";

export class LocationManager {
    constructor(themes = LOCATION_THEMES) {
        this.themes =
            Array.isArray(themes) && themes.length > 0
                ? themes
                : LOCATION_THEMES;
        this.transitionDuration = 1.2;
        this.reset();
    }

    reset() {
        this.index = 0;
        this.current = this.themes[0];
        this.previous = this.themes[0];
        this.transition = 0;
    }

    update(dt, score) {
        const safeScore = Number.isFinite(score) ? score : 0;
        let targetIndex = 0;

        for (let i = this.themes.length - 1; i >= 0; i--) {
            if (safeScore >= (this.themes[i].minScore ?? 0)) {
                targetIndex = i;
                break;
            }
        }

        let changed = false;
        if (targetIndex !== this.index) {
            this.previous = this.current;
            this.index = targetIndex;
            this.current = this.themes[targetIndex];
            this.transition = 1;
            changed = true;
        }

        if (this.transition > 0) {
            const step = dt / this.transitionDuration;
            this.transition = Math.max(0, this.transition - step);
            if (this.transition === 0) {
                this.previous = this.current;
            }
        }

        return { changed, location: this.current };
    }
}
