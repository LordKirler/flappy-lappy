import { CONFIG } from "./config.js";
import { InputHandler } from "./input.js";
import { Squirrel } from "./entities/squirrel.js";
import { Apple } from "./entities/apple.js";
import { CloudManager } from "./entities/cloud.js";
import { Spawner } from "./spawner.js";
import { SoundManager } from "./sound.js";
import { UIManager } from "./ui.js";
import { YandexService } from "./yandex.js";
import { GameRenderer, Particle } from "./game-renderer.js";
import { LocationManager } from "./locations/locationManager.js";

const STATE = {
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    GAMEOVER: "GAMEOVER",
};

const GROUND_TILE_WIDTH = 240;
const GROUND_WRAP_PERIOD = GROUND_TILE_WIDTH * 1000;

function rectsOverlap(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

export class FlappyLappyGame {
    constructor() {
        this.canvas = document.getElementById("game-canvas");
        this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
        this.renderer = new GameRenderer(this.ctx);
        this.locations = new LocationManager();

        this.locProgressFill = document.getElementById(
            "location-progress-fill",
        );
        this.locProgressLabel = document.getElementById(
            "location-progress-label",
        );

        this.width = CONFIG.WIDTH ?? 480;
        this.height = CONFIG.HEIGHT ?? 800;
        this.dpr = 1;

        this.ui = new UIManager();
        this.sound = new SoundManager();
        this.yandex = new YandexService();
        this.input = new InputHandler(
            this.canvas,
            this.ui.shootBtn,
            this.ui.diveBtn,
        );

        const groundHeight = CONFIG.WORLD?.GROUND_HEIGHT ?? 90;
        this.spawner = new Spawner(this.height, groundHeight);
        this.cloudManager = new CloudManager(this.width, this.height);

        this.state = STATE.MENU;
        this.score = 0;
        this.bestScore = 0;
        this.hasUsedRevive = false;
        this.invulnTimer = 0;

        this.worldSpeed = CONFIG.WORLD?.BASE_SPEED ?? 190;
        this.groundScroll = 0;
        this.lastTime = 0;
        this.rafId = null;

        this.squirrel = new Squirrel(this.width * 0.26, this.height * 0.45);
        this.pipes = [];
        this.apples = [];
        this.enemies = [];
        this.particles = [];

        if (!this.canvas || !this.ctx) {
            console.error("Canvas #game-canvas not found");
            return;
        }

        this._resizeCanvas();
        this._bindEvents();
        this._bootstrap();
    }

    async _bootstrap() {
        this.yandex.onAudioPause = () => this.sound.setAdPaused(true);
        this.yandex.onAudioResume = () => this.sound.setAdPaused(false);
        this.yandex.onGamePause = () => {
            if (this.state === STATE.PLAYING) {
                this.pauseGame();
            }
        };
        this.yandex.onGameResume = () => {
            if (this.state === STATE.PLAYING) {
                this.lastTime = performance.now();
                this.yandex.gameplayStart();
            }
        };

        await this.yandex.init();

        if (!localStorage.getItem("flappy_lappy_lang")) {
            window.setGameLanguage?.(this.yandex.getLanguage());
        }

        this.bestScore = await this.yandex.loadBestScore();
        this.ui.updateScore(0, this.bestScore);
        this._updateLocationProgress();

        const entries = await this.yandex.getLeaderboardEntries(5);
        this.ui.renderLeaderboard(entries);

        this.ui.showScreen("menu");
        this.rafId = requestAnimationFrame((t) => this._loop(t));
    }

    _resizeCanvas() {
        if (!this.canvas) return;

        const rect = this.canvas.getBoundingClientRect();
        const cssWidth = Math.max(320, rect.width || window.innerWidth);
        const cssHeight = Math.max(480, rect.height || window.innerHeight);

        this.height = CONFIG.HEIGHT ?? 800;
        this.width = Math.max(
            360,
            Math.min(900, Math.round((cssWidth / cssHeight) * this.height)),
        );

        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.canvas.width = Math.round(this.width * this.dpr);
        this.canvas.height = Math.round(this.height * this.dpr);

        if (this.renderer) {
            this.renderer.setContext(this.ctx);
        }

        if (this.spawner) {
            const groundHeight = CONFIG.WORLD?.GROUND_HEIGHT ?? 90;
            this.spawner.setDimensions(this.height, groundHeight);
        }

        if (this.cloudManager) {
            this.cloudManager.setDimensions(this.width, this.height);
        }

        if (this.squirrel && this.state === STATE.MENU) {
            this.squirrel.x = this.width * 0.26;
            this.squirrel.y = this.height * 0.45;
        }
    }

    _bindEvents() {
        window.addEventListener("resize", () => this._resizeCanvas());

        window.addEventListener("languagechange:app", () => {
            this._updateLocationProgress();
            if (this.state === STATE.GAMEOVER) {
                this.ui.showGameOver(
                    this.score,
                    this.bestScore,
                    !this.hasUsedRevive,
                );
            }
        });

        document.addEventListener("visibilitychange", () => {
            if (document.hidden && this.state === STATE.PLAYING) {
                this.pauseGame();
            }
        });

        this.input.onFlap = () => {
            if (this.state === STATE.PLAYING) {
                this.squirrel.flap();
                this.sound.playFlap();
            }
        };

        this.input.onDive = () => {
            if (this.state === STATE.PLAYING) {
                this.squirrel.dive();
                (this.sound.playDive ?? this.sound.playFlap)?.call(this.sound);
            }
        };

        this.input.onShoot = () => {
            if (this.state === STATE.PLAYING && this.squirrel.canShoot()) {
                const spawn = this.squirrel.triggerShoot();
                this.apples.push(new Apple(spawn.x, spawn.y));
                this.sound.playShoot();
            }
        };

        this.input.onPause = () => {
            if (this.state === STATE.PLAYING) {
                this.pauseGame();
            } else if (this.state === STATE.PAUSED) {
                this.resumeGame();
            }
        };

        this.ui.onStart = () => this.startNewRun();
        this.ui.onRestart = () => this.startNewRun();
        this.ui.onRevive = () => this.reviveWithAd();
        this.ui.onPause = () => this.pauseGame();
        this.ui.onResume = () => this.resumeGame();
        this.ui.onGoMenu = () => this.goToMenu();

        this.ui.onToggleSound = () => {
            const muted = this.sound.toggleMute();
            this.ui.updateSoundButton(muted);
        };
    }

    startNewRun() {
        this.score = 0;
        this.hasUsedRevive = false;
        this.invulnTimer = 0.5;
        this.worldSpeed = CONFIG.WORLD?.BASE_SPEED ?? 190;
        this.locations.reset();
        this.spawner.reset();
        this.spawner.setLocation?.(this.locations.current);

        this.pipes = [];
        this.apples = [];
        this.enemies = [];
        this.particles = [];
        this.cloudManager.init();

        this.squirrel.reset(this.width * 0.26, this.height * 0.45);
        this.squirrel.flap();
        this.sound.playFlap();

        this.ui.updateScore(this.score, this.bestScore);
        this._updateLocationProgress();
        this.ui.showScreen("hud");
        this.lastTime = performance.now();
        this.state = STATE.PLAYING;
        this.yandex.gameplayStart();
    }

    pauseGame() {
        if (this.state !== STATE.PLAYING) return;
        this.state = STATE.PAUSED;
        this.ui.showScreen("pause");
        this.yandex.gameplayStop();
    }

    resumeGame() {
        if (this.state !== STATE.PAUSED) return;
        this.state = STATE.PLAYING;
        this.lastTime = performance.now();
        this.ui.showScreen("hud");
        this.yandex.gameplayStart();
    }

    goToMenu() {
        this.state = STATE.MENU;
        this.locations.reset();
        this.spawner.setLocation?.(this.locations.current);
        this.pipes = [];
        this.apples = [];
        this.enemies = [];
        this.particles = [];
        this.cloudManager.init();
        this.squirrel.reset(this.width * 0.26, this.height * 0.45);
        this.ui.updateScore(0, this.bestScore);
        this._updateLocationProgress();
        this.ui.showScreen("menu");
        this.yandex.gameplayStop();
    }

    async gameOver() {
        if (this.state === STATE.GAMEOVER) return;
        this.state = STATE.GAMEOVER;
        this.sound.playCrash();
        this.yandex.gameplayStop();

        this.bestScore = await this.yandex.saveBestScore(this.score);
        this.ui.updateScore(this.score, this.bestScore);
        this.ui.showGameOver(this.score, this.bestScore, !this.hasUsedRevive);

        const entries = await this.yandex.getLeaderboardEntries(5);
        this.ui.renderLeaderboard(entries);

        await this.yandex.showInterstitial();
    }

    async reviveWithAd() {
        if (this.hasUsedRevive || this.state !== STATE.GAMEOVER) return;

        this.ui.setReviveLoading(true);
        const rewarded = await this.yandex.showRewardedVideo();
        this.ui.setReviveLoading(false);

        if (!rewarded) {
            this.ui.showGameOver(
                this.score,
                this.bestScore,
                !this.hasUsedRevive,
            );
            return;
        }

        this.hasUsedRevive = true;
        this.invulnTimer = 1.6;

        this.enemies = this.enemies.filter((e) => e.x > this.squirrel.x + 180);
        this.pipes = this.pipes.filter((p) => {
            const overlapsSafeZone =
                p.x + p.width > this.squirrel.x - 60 &&
                p.x < this.squirrel.x + 260;
            return !overlapsSafeZone;
        });

        this.squirrel.reset(
            this.width * 0.26,
            Math.max(120, Math.min(this.height - 200, this.squirrel.y)),
        );
        this.squirrel.flap();

        this.state = STATE.PLAYING;
        this.lastTime = performance.now();
        this.ui.showScreen("hud");
        this.yandex.gameplayStart();
    }

    _updateLocationProgress() {
        if (!this.locProgressFill) return;

        const progress = this.locations.getProgress(this.score);
        this.locProgressFill.style.width = `${progress.percent}%`;

        if (this.locProgressLabel) {
            this.locProgressLabel.textContent = "";
        }
    }

    _addScore(pts = 1) {
        this.score += pts;
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
        }
        this.ui.updateScore(this.score, this.bestScore);
        this._updateLocationProgress();
    }

    _spawnBurst(x, y, color, count = 10) {
        for (let i = 0; i < count; i++) {
            this.particles.push(new Particle(x, y, color));
        }
    }

    _getObstacleHitboxes(obstacle) {
        if (typeof obstacle.getHitboxes === "function") {
            return obstacle.getHitboxes();
        }
        return [obstacle.getTopRect(), obstacle.getBottomRect()].filter(
            (r) => r && r.width > 0 && r.height > 0,
        );
    }

    _advanceGroundScroll(delta) {
        this.groundScroll += delta;
        if (this.groundScroll >= GROUND_WRAP_PERIOD) {
            this.groundScroll %= GROUND_TILE_WIDTH;
        }
    }

    _update(dt) {
        const groundHeight = CONFIG.WORLD?.GROUND_HEIGHT ?? 90;

        if (this.state === STATE.MENU) {
            this._advanceGroundScroll(this.worldSpeed * 0.6 * dt);
            this.cloudManager.update(dt, this.worldSpeed * 0.6);
            this.squirrel.y =
                this.height * 0.45 + Math.sin(performance.now() * 0.004) * 10;
            return;
        }

        if (this.state !== STATE.PLAYING) return;

        const { changed, location } = this.locations.update(dt, this.score);
        if (changed) {
            this.ui.showLocationBanner?.(location.name);
            this._updateLocationProgress();
        }
        this.spawner.setLocation?.(location);

        const maxSpeed = CONFIG.WORLD?.MAX_SPEED ?? 340;
        const baseSpeed = CONFIG.WORLD?.BASE_SPEED ?? 190;
        const speedBonus = location?.speedBonus ?? 0;
        this.worldSpeed = Math.min(
            maxSpeed,
            baseSpeed + this.score * 2.5 + speedBonus,
        );
        this._advanceGroundScroll(this.worldSpeed * dt);
        this.cloudManager.update(dt, this.worldSpeed);

        if (this.invulnTimer > 0) {
            this.invulnTimer -= dt;
        }

        this.squirrel.update(dt);

        if (this.squirrel.y - this.squirrel.height * 0.35 < 0) {
            this.squirrel.y = this.squirrel.height * 0.35;
            this.squirrel.vy = 0;
        }

        if (
            this.squirrel.y + this.squirrel.height * 0.35 >=
            this.height - groundHeight
        ) {
            this.squirrel.y =
                this.height - groundHeight - this.squirrel.height * 0.35;
            this.gameOver();
            return;
        }

        const { spawnedPipes, spawnedEnemies } = this.spawner.update(
            dt,
            this.width + 40,
            this.score,
            this.worldSpeed,
            location,
        );
        if (spawnedPipes.length) {
            for (const pipe of spawnedPipes) {
                if (!pipe.location && location) {
                    pipe.location = location;
                }
            }
            this.pipes.push(...spawnedPipes);
        }
        if (spawnedEnemies.length) this.enemies.push(...spawnedEnemies);

        const squirrelBox = this.squirrel.getHitbox();

        for (const pipe of this.pipes) {
            pipe.update(dt, this.worldSpeed);

            if (!pipe.passed && pipe.x + pipe.width < this.squirrel.x) {
                pipe.passed = true;
                const bonus = pipe.pattern === "horizontal_corridor" ? 2 : 1;
                this._addScore(bonus);
                this.sound.playScore();
            }

            if (this.invulnTimer <= 0) {
                const hitboxes = this._getObstacleHitboxes(pipe);
                if (hitboxes.some((box) => rectsOverlap(squirrelBox, box))) {
                    this.gameOver();
                    return;
                }
            }
        }
        this.pipes = this.pipes.filter((p) => !p.isOffScreen());

        for (const apple of this.apples) {
            apple.update(dt);
        }

        for (const enemy of this.enemies) {
            enemy.update(dt, this.worldSpeed);
            const enemyBox = enemy.getHitbox();

            for (const apple of this.apples) {
                if (!apple.active) continue;
                if (rectsOverlap(apple.getHitbox(), enemyBox)) {
                    apple.active = false;
                    const destroyed = enemy.takeDamage(1);
                    this.sound.playHitEnemy(destroyed);
                    this._spawnBurst(
                        enemy.x,
                        enemy.y,
                        enemy.type === "cat" ? "#F59E0B" : "#FDE68A",
                        destroyed ? 14 : 6,
                    );
                    if (destroyed) {
                        this._addScore(enemy.points || 2);
                    }
                    break;
                }
            }

            if (
                enemy.active &&
                this.invulnTimer <= 0 &&
                rectsOverlap(squirrelBox, enemyBox)
            ) {
                this.gameOver();
                return;
            }
        }

        this.apples = this.apples.filter((a) => !a.isOffScreen(this.width));
        this.enemies = this.enemies.filter((e) => !e.isOffScreen());

        for (const p of this.particles) {
            p.update(dt);
        }
        this.particles = this.particles.filter((p) => p.life > 0);
    }

    _draw() {
        this.renderer.drawFrame({
            width: this.width,
            height: this.height,
            dpr: this.dpr,
            groundScroll: this.groundScroll,
            cloudManager: this.cloudManager,
            pipes: this.pipes,
            enemies: this.enemies,
            apples: this.apples,
            squirrel: this.squirrel,
            particles: this.particles,
            invulnTimer: this.invulnTimer,
            location: this.locations.current,
            prevLocation: this.locations.previous,
            locationTransition: this.locations.transition,
        });
    }

    _loop(timestamp) {
        if (!this.lastTime) this.lastTime = timestamp;
        const rawDt = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;

        const dt = Math.min(rawDt, 0.05);

        this._update(dt);
        this._draw();

        this.rafId = requestAnimationFrame((t) => this._loop(t));
    }
}
