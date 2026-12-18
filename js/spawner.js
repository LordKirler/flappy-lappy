import { CONFIG } from "./config.js";
import { Pipe } from "./entities/pipe.js";
import { CatEnemy } from "./entities/catEnemy.js";
import { BreadEnemy } from "./entities/breadEnemy.js";

export class Spawner {
    constructor(worldHeight, groundHeight) {
        this.worldHeight = worldHeight;
        this.groundHeight = groundHeight;

        this.pipeTimer = 0;
        this.enemyTimer = 0;
    }

    setDimensions(worldHeight, groundHeight) {
        this.worldHeight = worldHeight;
        this.groundHeight = groundHeight;
    }

    reset() {
        const pipeInterval = CONFIG.PIPE?.SPAWN_INTERVAL ?? 1.65;
        const enemyInterval = CONFIG.ENEMY?.SPAWN_INTERVAL ?? 1.85;

        this.pipeTimer = pipeInterval * 0.7;
        this.enemyTimer = enemyInterval * 0.6;
    }

    update(dt, spawnX, score = 0) {
        const spawnedPipes = [];
        const spawnedEnemies = [];

        // Небольшое ускорение спавна врагов по мере роста счёта
        const speedFactor = Math.min(1.45, 1 + score * 0.01);

        this.pipeTimer -= dt;
        if (this.pipeTimer <= 0) {
            spawnedPipes.push(this._createPipe(spawnX));
            this.pipeTimer =
                (CONFIG.PIPE?.SPAWN_INTERVAL ?? 1.65) /
                Math.min(1.2, 1 + score * 0.005);
        }

        this.enemyTimer -= dt * speedFactor;
        if (this.enemyTimer <= 0) {
            spawnedEnemies.push(this._createEnemy(spawnX));
            this.enemyTimer = CONFIG.ENEMY?.SPAWN_INTERVAL ?? 1.85;
        }

        return { spawnedPipes, spawnedEnemies };
    }

    _createPipe(x) {
        const playableHeight = this.worldHeight - this.groundHeight;
        const minCenter = 130;
        const maxCenter = Math.max(minCenter + 40, playableHeight - 130);
        const gapY = minCenter + Math.random() * (maxCenter - minCenter);

        return new Pipe(x, gapY, playableHeight);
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
