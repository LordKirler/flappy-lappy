import { CONFIG } from "./config.js";
import { Obstacle } from "./entities/pipe.js";
import { CatEnemy } from "./entities/catEnemy.js";
import { BreadEnemy } from "./entities/breadEnemy.js";

export class Spawner {
    constructor(worldHeight, groundHeight) {
        this.worldHeight = worldHeight;
        this.groundHeight = groundHeight;

        this.pipeTimer = 0;
        this.enemyTimer = 0;
        this.lastPattern = null;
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
        this.lastPattern = null;
    }

    update(dt, spawnX, score = 0) {
        const spawnedPipes = [];
        const spawnedEnemies = [];

        const speedFactor = Math.min(1.45, 1 + score * 0.01);

        this.pipeTimer -= dt;
        if (this.pipeTimer <= 0) {
            const obstacle = this._createObstacle(spawnX, score);
            spawnedPipes.push(obstacle);

            const baseInterval =
                CONFIG.OBSTACLES?.SPAWN_INTERVAL ??
                CONFIG.PIPE?.SPAWN_INTERVAL ??
                1.85;
            const corridorBonus =
                obstacle.pattern === "horizontal_corridor"
                    ? obstacle.width / (CONFIG.WORLD?.BASE_SPEED ?? 190)
                    : 0;

            this.pipeTimer =
                (baseInterval + corridorBonus * 0.55) /
                Math.min(1.22, 1 + score * 0.005);
        }

        this.enemyTimer -= dt * speedFactor;
        if (this.enemyTimer <= 0) {
            spawnedEnemies.push(this._createEnemy(spawnX));
            this.enemyTimer = CONFIG.ENEMY?.SPAWN_INTERVAL ?? 2.3;
        }

        return { spawnedPipes, spawnedEnemies };
    }

    _pickPattern(score) {
        const weights = CONFIG.OBSTACLES.PATTERN_WEIGHTS;
        const unlocks = CONFIG.OBSTACLES.UNLOCK_SCORE;

        const candidates = Object.entries(weights).filter(
            ([key]) => score >= (unlocks[key] ?? 0),
        );

        const pool = candidates.length ? candidates : [["classic_fence", 1]];
        const total = pool.reduce((acc, [, w]) => acc + w, 0);
        let roll = Math.random() * total;

        for (const [pattern, weight] of pool) {
            roll -= weight;
            if (roll <= 0) {
                if (
                    pattern === "horizontal_corridor" &&
                    this.lastPattern === "horizontal_corridor"
                ) {
                    return "classic_fence";
                }
                return pattern;
            }
        }
        return "classic_fence";
    }

    _createObstacle(x, score) {
        const playableHeight = this.worldHeight - this.groundHeight;
        const pattern = this._pickPattern(score);
        this.lastPattern = pattern;

        const { MIN, MAX, MIN_EDGE_MARGIN } = CONFIG.OBSTACLES.GAP;
        const gapSize = MIN + Math.random() * (MAX - MIN);

        const minCenter = Math.max(
            MIN_EDGE_MARGIN,
            CONFIG.OBSTACLES.CORRIDOR.MIN_CENTER_Y * 0.75,
        );
        const maxCenter = Math.max(
            minCenter + 40,
            playableHeight - MIN_EDGE_MARGIN,
        );
        const gapY = minCenter + Math.random() * (maxCenter - minCenter);

        const { MIN_LENGTH, MAX_LENGTH } = CONFIG.OBSTACLES.CORRIDOR;
        const corridorLength =
            MIN_LENGTH + Math.random() * (MAX_LENGTH - MIN_LENGTH);

        return new Obstacle({
            x,
            gapY,
            canvasHeight: playableHeight,
            pattern,
            gapSize,
            corridorLength,
        });
    }

    _createEnemy(x) {
        const minY = 90;
        const maxY = Math.max(
            minY + 40,
            this.worldHeight - this.groundHeight - 90,
        );
        const y = minY + Math.random() * (maxY - minY);

        return Math.random() < 0.55 ? new CatEnemy(x, y) : new BreadEnemy(x, y);
    }
}
