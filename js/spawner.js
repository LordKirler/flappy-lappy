import { CONFIG } from "./config.js";
import { Obstacle } from "./entities/pipe.js";
import { CatEnemy } from "./entities/catEnemy.js";
import { BreadEnemy } from "./entities/breadEnemy.js";

const CHAIN_BLUEPRINTS = {
    corridor_bridge: {
        minScore: 2,
        weight: 1.15,
        nodes: [
            {
                role: "entry",
                pattern: "classic_fence",
                y: 0.5,
                gap: 1.0,
                spacing: 0.95,
                lockHeight: true,
            },
            {
                role: "mid",
                pattern: "horizontal_corridor",
                y: 0.5,
                gap: 1.0,
                spacing: 0.85,
                lockHeight: true,
            },
            {
                role: "exit",
                pattern: "picket_wall",
                y: 0.5,
                gap: 1.0,
                spacing: 0.85,
                lockHeight: true,
            },
        ],
    },
    serpent_weave: {
        minScore: 0,
        weight: 1.3,
        nodes: [
            {
                role: "entry",
                pattern: "classic_fence",
                y: 0.62,
                gap: 1.04,
                spacing: 1.05,
            },
            {
                role: "mid",
                pattern: "picket_wall",
                y: 0.34,
                gap: 0.96,
                spacing: 0.92,
            },
            {
                role: "mid",
                pattern: "classic_fence",
                y: 0.68,
                gap: 0.94,
                spacing: 0.92,
            },
            {
                role: "exit",
                pattern: "picket_wall",
                y: 0.42,
                gap: 1.0,
                spacing: 1.12,
            },
        ],
    },
    sawtooth_climb: {
        minScore: 1,
        weight: 1.15,
        nodes: [
            {
                role: "entry",
                pattern: "classic_fence",
                y: 0.72,
                gap: 1.05,
                spacing: 1.0,
            },
            {
                role: "mid",
                pattern: "picket_wall",
                y: 0.54,
                gap: 0.95,
                spacing: 0.84,
            },
            {
                role: "mid",
                pattern: "classic_fence",
                y: 0.36,
                gap: 0.92,
                spacing: 0.84,
            },
            {
                role: "exit",
                pattern: "split_gate",
                y: 0.5,
                gap: 0.98,
                spacing: 1.18,
            },
        ],
    },
    funnel_chute: {
        minScore: 2,
        weight: 1.0,
        nodes: [
            {
                role: "entry",
                pattern: "split_gate",
                y: 0.48,
                gap: 1.05,
                spacing: 0.95,
                lockHeight: true,
            },
            {
                role: "mid",
                pattern: "horizontal_corridor",
                y: 0.48,
                gap: 1.0,
                spacing: 0.9,
                lockHeight: true,
            },
            {
                role: "exit",
                pattern: "classic_fence",
                y: 0.48,
                gap: 1.0,
                spacing: 0.9,
                lockHeight: true,
            },
        ],
    },
    needle_gauntlet: {
        minScore: 5,
        weight: 0.85,
        nodes: [
            {
                role: "entry",
                pattern: "classic_fence",
                y: 0.28,
                gap: 1.0,
                spacing: 0.95,
            },
            {
                role: "mid",
                pattern: "staggered_barricade",
                y: 0.68,
                gap: 0.92,
                spacing: 0.9,
            },
            {
                role: "mid",
                pattern: "split_gate",
                y: 0.36,
                gap: 0.9,
                spacing: 0.9,
            },
            {
                role: "exit",
                pattern: "horizontal_corridor",
                y: 0.54,
                gap: 0.94,
                spacing: 1.22,
            },
        ],
    },
    pendulum_lock: {
        minScore: 7,
        weight: 0.75,
        nodes: [
            {
                role: "entry",
                pattern: "picket_wall",
                y: 0.3,
                gap: 0.98,
                spacing: 0.88,
            },
            {
                role: "mid",
                pattern: "staggered_barricade",
                y: 0.66,
                gap: 0.92,
                spacing: 0.85,
            },
            {
                role: "mid",
                pattern: "picket_wall",
                y: 0.33,
                gap: 0.9,
                spacing: 0.85,
            },
            {
                role: "mid",
                pattern: "split_gate",
                y: 0.65,
                gap: 0.9,
                spacing: 0.88,
            },
            {
                role: "exit",
                pattern: "classic_fence",
                y: 0.5,
                gap: 1.02,
                spacing: 1.2,
            },
        ],
    },
};

export class Spawner {
    constructor(worldHeight, groundHeight) {
        this.worldHeight = worldHeight;
        this.groundHeight = groundHeight;

        this.enemyTimer = 0;
        this.queue = [];
        this.lastChainName = null;
        this.lastGapY = null;
        this.lastGapSize = null;
        this.lastObstacleEndX = null;
        this.lastObstacleWidth = 0;
        this.lastPattern = null;
        this.pendingBridgeSpacing = 1;
        this.chainCounter = 0;
    }

    setDimensions(worldHeight, groundHeight) {
        this.worldHeight = worldHeight;
        this.groundHeight = groundHeight;
    }

    reset() {
        const enemyInterval = CONFIG.ENEMY?.SPAWN_INTERVAL ?? 2.3;
        this.enemyTimer = enemyInterval * 0.65;

        this.queue = [];
        this.lastChainName = null;
        this.lastGapY = null;
        this.lastGapSize = null;
        this.lastObstacleEndX = null;
        this.lastObstacleWidth = 0;
        this.lastPattern = null;
        this.pendingBridgeSpacing = 1;
        this.chainCounter = 0;
    }

    update(dt, spawnX, score = 0, currentSpeed = null, activeObstacles = []) {
        const spawnedPipes = [];
        const spawnedEnemies = [];

        const speed = Math.max(
            120,
            currentSpeed ?? CONFIG.WORLD?.BASE_SPEED ?? 190,
        );
        const speedFactor = Math.min(1.45, 1 + score * 0.01);

        if (this.lastObstacleEndX !== null) {
            this.lastObstacleEndX -= speed * dt;
        }

        if (this.#shouldSpawnNext(spawnX, speed, score)) {
            const obstacle = this.#spawnChainedObstacle(spawnX, score, speed);
            spawnedPipes.push(obstacle);
            this.lastObstacleEndX = obstacle.x + obstacle.width;
            this.lastObstacleWidth = obstacle.width;
        }

        this.enemyTimer -= dt * speedFactor;
        if (this.enemyTimer <= 0) {
            const candidates = [...activeObstacles, ...spawnedPipes];
            spawnedEnemies.push(this.#createEnemy(spawnX, candidates));
            this.enemyTimer = CONFIG.ENEMY?.SPAWN_INTERVAL ?? 2.3;
        }

        return { spawnedPipes, spawnedEnemies };
    }

    #shouldSpawnNext(spawnX, speed, score) {
        if (this.lastObstacleEndX === null) return true;

        const currentNode = this.queue[0];
        const spacingScale =
            (currentNode?.spacing ?? 1) * this.pendingBridgeSpacing;
        const difficultyTighten = Math.max(
            0.85,
            1 - Math.min(score, 40) * 0.004,
        );

        const baseClearance = CONFIG.OBSTACLES?.MIN_CLEARANCE_X ?? 170;
        const speedBonus = (speed - 190) * 0.32;
        const prevCorridorPenalty =
            this.lastPattern === "horizontal_corridor" ? 45 : 0;

        const minFloor = Math.max(135, baseClearance * 0.8);
        const requiredGapX = Math.max(
            minFloor,
            (baseClearance + speedBonus) * spacingScale * difficultyTighten +
                prevCorridorPenalty,
        );

        return spawnX - this.lastObstacleEndX >= requiredGapX;
    }

    #pickChain(score) {
        const customChains = CONFIG.OBSTACLES?.CHAINS;
        const source =
            customChains && Object.keys(customChains).length > 0
                ? customChains
                : CHAIN_BLUEPRINTS;

        const eligible = Object.entries(source).filter(([, cfg]) => {
            const minScore = cfg.minScore ?? cfg.unlockScore ?? 0;
            const nodes = cfg.nodes ?? cfg.steps;
            return (
                score >= minScore && Array.isArray(nodes) && nodes.length > 0
            );
        });

        const pool = eligible.length
            ? eligible
            : [["serpent_weave", CHAIN_BLUEPRINTS.serpent_weave]];

        const noRepeat =
            pool.length > 1
                ? pool.filter(([name]) => name !== this.lastChainName)
                : pool;

        const totalWeight = noRepeat.reduce(
            (acc, [, cfg]) => acc + (cfg.weight ?? 1),
            0,
        );
        let roll = Math.random() * totalWeight;

        for (const [name, cfg] of noRepeat) {
            roll -= cfg.weight ?? 1;
            if (roll <= 0) return [name, cfg];
        }
        return noRepeat[0];
    }

    #buildChainQueue(score) {
        const [name, cfg] = this.#pickChain(score);
        this.lastChainName = name;
        this.chainCounter += 1;

        const rawNodes = cfg.nodes ?? cfg.steps;
        const flipVertical = Math.random() < 0.45;
        const phaseShift = (Math.random() - 0.5) * 0.1;

        let lockedGroupY = null;

        const nodes = rawNodes.map((n, idx) => {
            const baseY = n.y ?? 0.5;
            const mirroredY = flipVertical ? 1 - baseY : baseY;
            const isLocked = Boolean(n.lockHeight || cfg.lockHeight);

            let yRatio;
            if (isLocked) {
                if (lockedGroupY === null) {
                    lockedGroupY = Math.min(
                        0.76,
                        Math.max(0.24, mirroredY + phaseShift),
                    );
                }
                yRatio = lockedGroupY;
            } else {
                lockedGroupY = null;
                const microDrift = (Math.random() - 0.5) * 0.06;
                yRatio = Math.min(
                    0.82,
                    Math.max(0.18, mirroredY + phaseShift + microDrift),
                );
            }

            const prevLocked =
                idx > 0 &&
                Boolean(rawNodes[idx - 1].lockHeight || cfg.lockHeight);

            return {
                pattern: n.pattern ?? "classic_fence",
                yRatio,
                gap: n.gap ?? n.gapScale ?? 1,
                spacing: n.spacing ?? n.intervalScale ?? 1,
                lockHeight: isLocked && prevLocked,
                groupLock: isLocked,
                isBridge:
                    idx === rawNodes.length - 1 && this.chainCounter % 3 === 0,
            };
        });

        this.queue.push(...nodes);
    }

    #resolvePattern(requested, score) {
        const unlocks = CONFIG.OBSTACLES?.UNLOCK_SCORE ?? {};
        if (score >= (unlocks[requested] ?? 0)) return requested;
        if (requested === "staggered_barricade" && score >= 1)
            return "picket_wall";
        return "classic_fence";
    }

    #computeReachableGapY(targetY, playableHeight, distancePx, speed) {
        const margin = CONFIG.OBSTACLES?.GAP?.MIN_EDGE_MARGIN ?? 92;
        const minY = margin;
        const maxY = Math.max(minY + 50, playableHeight - margin);

        let y = Math.min(maxY, Math.max(minY, targetY));
        if (this.lastGapY === null) return y;

        const travelTime = Math.max(0.25, distancePx / speed);
        const jumpImpulse = Math.abs(CONFIG.SQUIRREL?.JUMP_FORCE ?? 430);
        const gravity = CONFIG.SQUIRREL?.GRAVITY ?? 1450;
        const maxClimb = Math.min(230, jumpImpulse * travelTime * 0.68);
        const maxDrop = Math.min(
            260,
            gravity * travelTime * travelTime * 0.45 + 95,
        );

        const delta = y - this.lastGapY;
        if (delta < -maxClimb) y = this.lastGapY - maxClimb;
        if (delta > maxDrop) y = this.lastGapY + maxDrop;

        return Math.min(maxY, Math.max(minY, y));
    }

    #clampCorridorCenterY(y, playableHeight, gapSize) {
        const { THICKNESS: t, MIN_CENTER_Y } = CONFIG.OBSTACLES.CORRIDOR;
        const minSealH = 28;
        const edgeLimit = minSealH + t + gapSize / 2;
        let minCenter = Math.max(MIN_CENTER_Y ?? 120, edgeLimit);
        let maxCenter = playableHeight - edgeLimit;

        if (maxCenter < minCenter) {
            return playableHeight / 2;
        }
        return Math.min(maxCenter, Math.max(minCenter, y));
    }

    #spawnChainedObstacle(spawnX, score, speed) {
        if (this.queue.length === 0) {
            this.#buildChainQueue(score);
        }

        const node = this.queue.shift();
        this.pendingBridgeSpacing = node.isBridge ? 1.25 : 1;

        const playableHeight = Math.max(
            240,
            this.worldHeight - this.groundHeight,
        );
        const pattern = this.#resolvePattern(node.pattern, score);

        const { MIN, MAX } = CONFIG.OBSTACLES.GAP;
        const corridorGap = CONFIG.OBSTACLES.CORRIDOR.GAP;
        const difficultyFactor = Math.max(
            0.84,
            1 - Math.min(score, 50) * 0.003,
        );

        let gapSize;
        if (pattern === "horizontal_corridor" || node.groupLock) {
            const rawCorrGap = corridorGap * (node.gap ?? 1);
            gapSize = Math.max(
                CONFIG.SQUIRREL.HEIGHT * 3.5,
                Math.min(MAX * 1.08, rawCorrGap),
            );
        } else {
            const baseGap =
                (MIN + Math.random() * (MAX - MIN)) * difficultyFactor;
            const bridgeBonus = node.isBridge ? 1.08 : 1;
            const rawGap = baseGap * node.gap * bridgeBonus;
            gapSize = Math.max(
                CONFIG.SQUIRREL.HEIGHT * 3.1,
                Math.min(MAX * 1.15, rawGap),
            );
        }

        const distancePx =
            this.lastObstacleEndX === null
                ? 220
                : Math.max(120, spawnX - this.lastObstacleEndX);

        let gapY;
        if (node.lockHeight && this.lastGapY !== null) {
            // Соединяемые столбы и коридор сохраняют строго одинаковую высоту
            gapY = this.lastGapY;
        } else {
            const desiredY = node.yRatio * playableHeight;
            gapY = this.#computeReachableGapY(
                desiredY,
                playableHeight,
                distancePx,
                speed,
            );
        }

        // Для начала группы с коридором или самого коридора
        // заранее приводим gapY к безопасным границам коридора
        if (pattern === "horizontal_corridor" || node.groupLock) {
            gapY = this.#clampCorridorCenterY(gapY, playableHeight, gapSize);
        }

        const { MIN_LENGTH, MAX_LENGTH } = CONFIG.OBSTACLES.CORRIDOR;
        const corridorLength =
            MIN_LENGTH + Math.random() * (MAX_LENGTH - MIN_LENGTH);

        const obstacle = new Obstacle({
            x: spawnX,
            gapY,
            canvasHeight: playableHeight,
            pattern,
            gapSize,
            corridorLength,
        });

        this.lastGapY = obstacle.gapY;
        this.lastGapSize = obstacle.gap;
        this.lastPattern = pattern;

        return obstacle;
    }

    #createEnemy(x, obstacles = []) {
        const minY = 90;
        const maxY = Math.max(
            minY + 40,
            this.worldHeight - this.groundHeight - 90,
        );
        let y = minY + Math.random() * (maxY - minY);

        const clearanceX = CONFIG.ENEMY?.SPAWN_CLEARANCE_X ?? 90;
        const overlappingObs = obstacles.find(
            (obs) =>
                obs &&
                x + clearanceX >= obs.x &&
                x - clearanceX <= obs.x + obs.width,
        );

        if (overlappingObs) {
            const halfGap = (overlappingObs.gap ?? 160) * 0.5;
            const beamPad =
                overlappingObs.pattern === "horizontal_corridor"
                    ? (CONFIG.OBSTACLES.CORRIDOR.THICKNESS ?? 22) + 8
                    : 0;
            const gapTop = overlappingObs.gapY - halfGap - beamPad;
            const gapBottom = overlappingObs.gapY + halfGap + beamPad;

            if (y > gapTop && y < gapBottom) {
                const mid = playableMid(minY, maxY);
                y = overlappingObs.gapY < mid ? maxY - 16 : minY + 16;
            }
        }

        return Math.random() < 0.55 ? new CatEnemy(x, y) : new BreadEnemy(x, y);
    }
}

function playableMid(minY, maxY) {
    return (minY + maxY) * 0.5;
}
