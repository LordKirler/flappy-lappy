import { CONFIG } from "./config.js";
import { Obstacle } from "./entities/pipe.js";
import { CatEnemy } from "./entities/catEnemy.js";
import { BreadEnemy } from "./entities/breadEnemy.js";

const DEFAULT_CHAINS = {
    staircase_up: {
        unlockScore: 0,
        weight: 0.35,
        steps: [
            { pattern: "classic_fence", y: 0.66, gapScale: 1.02 },
            { pattern: "picket_wall", y: 0.48, gapScale: 0.98 },
            { pattern: "classic_fence", y: 0.32, gapScale: 0.96 },
        ],
    },
    staircase_down: {
        unlockScore: 0,
        weight: 0.35,
        steps: [
            { pattern: "classic_fence", y: 0.32, gapScale: 1.02 },
            { pattern: "picket_wall", y: 0.5, gapScale: 0.98 },
            { pattern: "classic_fence", y: 0.68, gapScale: 0.98 },
        ],
    },
    corridor_funnel: {
        unlockScore: 2,
        weight: 0.3,
        steps: [
            {
                pattern: "split_gate",
                y: 0.5,
                gapScale: 1.06,
                intervalScale: 0.85,
            },
            {
                pattern: "horizontal_corridor",
                y: 0.5,
                gapScale: 1.0,
                intervalScale: 1.15,
            },
        ],
    },
};

export class Spawner {
    constructor(worldHeight, groundHeight) {
        this.worldHeight = worldHeight;
        this.groundHeight = groundHeight;

        this.pipeTimer = 0;
        this.enemyTimer = 0;

        this.queue = [];
        this.activeChainName = null;
        this.lastPattern = null;
        this.lastGapY = null;
        this.lastSpawnTime = 0;
    }

    setDimensions(worldHeight, groundHeight) {
        this.worldHeight = worldHeight;
        this.groundHeight = groundHeight;
    }

    reset() {
        const pipeInterval =
            CONFIG.OBSTACLES?.SPAWN_INTERVAL ??
            CONFIG.PIPE?.SPAWN_INTERVAL ??
            1.85;
        const enemyInterval = CONFIG.ENEMY?.SPAWN_INTERVAL ?? 2.3;

        this.pipeTimer = pipeInterval * 0.7;
        this.enemyTimer = enemyInterval * 0.6;

        this.queue = [];
        this.activeChainName = null;
        this.lastPattern = null;
        this.lastGapY = null;
        this.lastSpawnTime = 0;
    }

    update(dt, spawnX, score = 0) {
        const spawnedPipes = [];
        const spawnedEnemies = [];

        const speedFactor = Math.min(1.45, 1 + score * 0.01);

        this.pipeTimer -= dt;
        if (this.pipeTimer <= 0) {
            const { obstacle, intervalScale } = this._createNextFromChain(
                spawnX,
                score,
            );
            spawnedPipes.push(obstacle);

            const baseInterval =
                CONFIG.OBSTACLES?.SPAWN_INTERVAL ??
                CONFIG.PIPE?.SPAWN_INTERVAL ??
                1.85;
            const corridorBonus =
                obstacle.pattern === "horizontal_corridor"
                    ? obstacle.width / (CONFIG.WORLD?.BASE_SPEED ?? 190)
                    : 0;

            const tempo = Math.min(1.24, 1 + score * 0.005);
            this.pipeTimer = Math.max(
                0.75,
                ((baseInterval + corridorBonus * 0.55) * intervalScale) / tempo,
            );
        }

        this.enemyTimer -= dt * speedFactor;
        if (this.enemyTimer <= 0) {
            spawnedEnemies.push(this._createEnemy(spawnX, spawnedPipes));
            this.enemyTimer = CONFIG.ENEMY?.SPAWN_INTERVAL ?? 2.3;
        }

        return { spawnedPipes, spawnedEnemies };
    }

    _pickChain(score) {
        const chains = CONFIG.OBSTACLES?.CHAINS ?? DEFAULT_CHAINS;
        const candidates = Object.entries(chains).filter(([, cfg]) => {
            if (score < (cfg.unlockScore ?? 0)) return false;
            return Array.isArray(cfg.steps) && cfg.steps.length > 0;
        });

        if (!candidates.length) {
            return ["staircase_up", DEFAULT_CHAINS.staircase_up];
        }

        // Избегаем мгновенного повтора той же цепочки
        const filtered =
            candidates.length > 1
                ? candidates.filter(([name]) => name !== this.activeChainName)
                : candidates;

        const total = filtered.reduce(
            (sum, [, cfg]) => sum + (cfg.weight ?? 1),
            0,
        );
        let roll = Math.random() * total;

        for (const [name, cfg] of filtered) {
            roll -= cfg.weight ?? 1;
            if (roll <= 0) return [name, cfg];
        }
        return filtered[0];
    }

    _enqueueChain(score) {
        const [name, cfg] = this._pickChain(score);
        this.activeChainName = name;

        // Небольшой джиттер высоты, чтобы цепочка не ощущалась как заскриптованный робот
        const jitter = (Math.random() - 0.5) * 0.08;
        const flipY =
            name.startsWith("staircase_") || name === "wave_slalom"
                ? Math.random() < 0.35
                : false;

        for (const step of cfg.steps) {
            const rawY = flipY ? 1 - step.y : step.y;
            this.queue.push({
                pattern: step.pattern,
                yRatio: Math.min(0.82, Math.max(0.18, rawY + jitter)),
                gapScale: step.gapScale ?? 1,
                intervalScale: step.intervalScale ?? 1,
            });
        }
    }

    _clampReachableGapY(targetY, playableHeight, pattern) {
        const { MIN_EDGE_MARGIN } = CONFIG.OBSTACLES.GAP;
        const minCenter = Math.max(
            MIN_EDGE_MARGIN,
            (CONFIG.OBSTACLES.CORRIDOR?.MIN_CENTER_Y ?? 170) * 0.72,
        );
        const maxCenter = Math.max(
            minCenter + 40,
            playableHeight - MIN_EDGE_MARGIN,
        );

        let clamped = Math.min(maxCenter, Math.max(minCenter, targetY));

        if (this.lastGapY !== null) {
            const baseMaxStep = CONFIG.OBSTACLES.MAX_STEP_Y ?? 165;
            // Коридору и барьеру нужен более плавный вход
            const maxStep =
                pattern === "horizontal_corridor"
                    ? baseMaxStep * 0.65
                    : baseMaxStep;

            const delta = clamped - this.lastGapY;
            if (Math.abs(delta) > maxStep) {
                clamped = this.lastGapY + Math.sign(delta) * maxStep;
            }
        }

        return Math.min(maxCenter, Math.max(minCenter, clamped));
    }

    _createNextFromChain(x, score) {
        if (this.queue.length === 0) {
            this._enqueueChain(score);
        }

        const step = this.queue.shift();
        const playableHeight = this.worldHeight - this.groundHeight;

        const unlocks = CONFIG.OBSTACLES.UNLOCK_SCORE ?? {};
        const pattern =
            score >= (unlocks[step.pattern] ?? 0)
                ? step.pattern
                : "classic_fence";

        const { MIN, MAX } = CONFIG.OBSTACLES.GAP;
        const baseGap = MIN + Math.random() * (MAX - MIN);
        const gapSize = Math.max(
            MIN * 0.88,
            Math.min(MAX * 1.12, baseGap * step.gapScale),
        );

        const desiredGapY = step.yRatio * playableHeight;
        const gapY = this._clampReachableGapY(
            desiredGapY,
            playableHeight,
            pattern,
        );

        const { MIN_LENGTH, MAX_LENGTH } = CONFIG.OBSTACLES.CORRIDOR;
        const corridorLength =
            MIN_LENGTH + Math.random() * (MAX_LENGTH - MIN_LENGTH);

        const obstacle = new Obstacle({
            x,
            gapY,
            canvasHeight: playableHeight,
            pattern,
            gapSize,
            corridorLength,
        });

        this.lastPattern = pattern;
        this.lastGapY = gapY;

        return {
            obstacle,
            intervalScale: step.intervalScale,
        };
    }

    _createEnemy(x, spawnedPipes = []) {
        const minY = 90;
        const maxY = Math.max(
            minY + 40,
            this.worldHeight - this.groundHeight - 90,
        );
        let y = minY + Math.random() * (maxY - minY);

        // Стараемся не ставить врага ровно в центр окна свежего препятствия
        const lastObs = spawnedPipes[spawnedPipes.length - 1];
        if (lastObs && Math.abs(y - lastObs.gapY) < lastObs.gap * 0.35) {
            y = lastObs.gapY < maxY * 0.5 ? maxY - 12 : minY + 12;
        }

        return Math.random() < 0.55 ? new CatEnemy(x, y) : new BreadEnemy(x, y);
    }
}
