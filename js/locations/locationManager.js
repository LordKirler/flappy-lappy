import { LOCATION_THEMES } from "./locationThemes.js";

export class LocationManager {
    constructor(themes = LOCATION_THEMES, stepIncrement = 5) {
        this.themes =
            Array.isArray(themes) && themes.length > 0
                ? themes
                : LOCATION_THEMES;
        this.stepIncrement = stepIncrement;
        this.transitionDuration = 1.2;
        this.stageThresholds = this._buildStageThresholds();
        this.reset();
    }

    _buildStageThresholds() {
        const thresholds = [0];
        const firstSpan = Math.max(
            1,
            (this.themes[1]?.minScore ?? 15) - (this.themes[0]?.minScore ?? 0),
        );

        let currentSpan = firstSpan;
        // Генерируем запас этапов на много кругов вперёд
        const maxStages = this.themes.length * 50;

        for (let stage = 1; stage <= maxStages; stage++) {
            const prev = thresholds[stage - 1];
            thresholds.push(prev + currentSpan);
            currentSpan += this.stepIncrement;
        }

        return thresholds;
    }

    _getStageIndex(score) {
        let stage = 0;
        for (let i = this.stageThresholds.length - 1; i >= 0; i--) {
            if (score >= this.stageThresholds[i]) {
                stage = i;
                break;
            }
        }
        return stage;
    }

    reset() {
        this.stage = 0;
        this.index = 0;
        this.current = this.themes[0];
        this.previous = this.themes[0];
        this.transition = 0;
    }

    update(dt, score) {
        const safeScore = Number.isFinite(score) ? Math.max(0, score) : 0;
        const targetStage = this._getStageIndex(safeScore);
        const targetIndex = targetStage % this.themes.length;

        let changed = false;
        if (targetStage !== this.stage) {
            this.previous = this.current;
            this.stage = targetStage;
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

    getProgress(score) {
        const safeScore = Number.isFinite(score) ? Math.max(0, score) : 0;
        const stage = this._getStageIndex(safeScore);
        const currentTheme = this.themes[stage % this.themes.length];
        const nextTheme = this.themes[(stage + 1) % this.themes.length];

        const startScore = this.stageThresholds[stage] ?? 0;
        const targetScore = this.stageThresholds[stage + 1] ?? startScore + 15;
        const total = Math.max(1, targetScore - startScore);
        const passed = Math.max(0, safeScore - startScore);
        const percent = Math.min(100, Math.round((passed / total) * 100));
        const remaining = Math.max(0, targetScore - safeScore);

        return {
            percent,
            remaining,
            nextName: nextTheme.name,
            currentName: currentTheme?.name ?? "",
            isMax: false,
        };
    }
}
