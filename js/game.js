import { CONFIG } from "./config.js";
import { InputHandler } from "./input.js";
import { Goose } from "./entities/goose.js";
import { Apple } from "./entities/apple.js";
import { Spawner } from "./spawner.js";
import { SoundManager } from "./sound.js";
import { UIManager } from "./ui.js";
import { YandexService } from "./yandex.js";

const STATE = {
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    GAMEOVER: "GAMEOVER",
};

function rectsOverlap(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

class Cloud {
    constructor(x, y, scale, speedFactor, alpha) {
        this.x = x;
        this.y = y;
        this.scale = scale;
        this.speedFactor = speedFactor;
        this.alpha = alpha;
    }

    update(dt, worldSpeed) {
        this.x -= worldSpeed * this.speedFactor * dt;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(this.scale, this.scale);
        ctx.fillStyle = `rgba(255, 255, 255, ${this.alpha})`;

        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.arc(24, -8, 34, 0, Math.PI * 2);
        ctx.arc(52, 2, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    isOffScreen() {
        return this.x + 90 * this.scale < 0;
    }
}

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        const angle = Math.random() * Math.PI * 2;
        const speed = 60 + Math.random() * 160;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.radius = 3 + Math.random() * 4;
        this.color = color;
        this.life = 0.35 + Math.random() * 0.2;
        this.maxLife = this.life;
    }

    update(dt) {
        this.life -= dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.vy += 300 * dt;
    }

    draw(ctx) {
        if (this.life <= 0) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

export class FlappyLappyGame {
    constructor() {
        this.canvas = document.getElementById("game-canvas");
        this.ctx = this.canvas.getContext("2d");

        this.width = 480;
        this.height = 800;
        this.dpr = 1;

        this.ui = new UIManager();
        this.sound = new SoundManager();
        this.yandex = new YandexService();
        this.input = new InputHandler(this.canvas, this.ui.shootBtn);

        const groundHeight = CONFIG.WORLD?.GROUND_HEIGHT ?? 90;
        this.spawner = new Spawner(this.height, groundHeight);

        this.state = STATE.MENU;
        this.score = 0;
        this.bestScore = 0;
        this.hasUsedRevive = false;
        this.invulnTimer = 0;

        this.worldSpeed = CONFIG.WORLD?.BASE_SPEED ?? 190;
        this.groundScroll = 0;
        this.lastTime = 0;

        this.goose = new Goose(this.width * 0.26, this.height * 0.45);
        this.pipes = [];
        this.apples = [];
        this.enemies = [];
        this.particles = [];
        this.clouds = [];
        this.cloudSpawnTimer = 0;

        this._initClouds();
        this._resizeCanvas();
        this._bindEvents();
        this._bootstrap();
    }

    _randomCloudY() {
        const groundHeight = CONFIG.WORLD?.GROUND_HEIGHT ?? 90;
        const minY = 65;
        const maxY = Math.max(minY + 40, this.height - groundHeight - 230);
        return minY + Math.random() * (maxY - minY);
    }

    _randomCloudInterval() {
        return 1.1 + Math.random() * 2.2;
    }

    _spawnCloud(x = this.width + 90) {
        const scale = 0.7 + Math.random() * 0.65;
        const speedFactor = 0.22 + Math.random() * 0.28;
        const alpha = 0.55 + Math.random() * 0.3;
        this.clouds.push(
            new Cloud(x, this._randomCloudY(), scale, speedFactor, alpha),
        );
    }

    _initClouds() {
        this.clouds = [];
        const initialCount = 4;
        for (let i = 0; i < initialCount; i++) {
            const x =
                (this.width / initialCount) * i +
                Math.random() * (this.width / initialCount) * 0.6;
            this._spawnCloud(x);
        }
        this.cloudSpawnTimer = this._randomCloudInterval();
    }

    _updateClouds(dt, speed) {
        this.cloudSpawnTimer -= dt;
        if (this.cloudSpawnTimer <= 0) {
            this._spawnCloud();
            this.cloudSpawnTimer = this._randomCloudInterval();
        }

        for (const cloud of this.clouds) {
            cloud.update(dt, speed);
        }
        this.clouds = this.clouds.filter((c) => !c.isOffScreen());
    }

    async _bootstrap() {
        this.yandex.onAudioPause = () => this.sound.setAdPaused(true);
        this.yandex.onAudioResume = () => this.sound.setAdPaused(false);

        await this.yandex.init();
        this.bestScore = await this.yandex.loadBestScore();
        this.ui.updateScore(0, this.bestScore);

        const entries = await this.yandex.getLeaderboardEntries(5);
        this.ui.renderLeaderboard(entries);

        this.ui.showScreen("menu");
        requestAnimationFrame((t) => this._loop(t));
    }

    _resizeCanvas() {
        const rect = this.canvas.getBoundingClientRect();
        const cssWidth = Math.max(320, rect.width || window.innerWidth);
        const cssHeight = Math.max(480, rect.height || window.innerHeight);

        // Фиксируем логическую высоту для стабильной физики, ширину адаптируем под экран
        this.height = 800;
        this.width = Math.max(
            360,
            Math.min(900, Math.round((cssWidth / cssHeight) * this.height)),
        );

        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.canvas.width = Math.round(this.width * this.dpr);
        this.canvas.height = Math.round(this.height * this.dpr);

        if (this.spawner) {
            const groundHeight = CONFIG.WORLD?.GROUND_HEIGHT ?? 90;
            this.spawner.setDimensions(this.height, groundHeight);
        }

        if (this.goose && this.state === STATE.MENU) {
            this.goose.x = this.width * 0.26;
            this.goose.y = this.height * 0.45;
        }
    }

    _bindEvents() {
        window.addEventListener("resize", () => this._resizeCanvas());

        document.addEventListener("visibilitychange", () => {
            if (document.hidden && this.state === STATE.PLAYING) {
                this.pauseGame();
            }
        });

        this.input.onFlap = () => {
            if (this.state === STATE.PLAYING) {
                this.goose.flap();
                this.sound.playFlap();
            }
        };

        this.input.onShoot = () => {
            if (this.state === STATE.PLAYING && this.goose.canShoot()) {
                const spawn = this.goose.triggerShoot();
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
        this.spawner.reset();

        this.pipes = [];
        this.apples = [];
        this.enemies = [];
        this.particles = [];
        this._initClouds();

        this.goose.reset(this.width * 0.26, this.height * 0.45);
        this.goose.flap();
        this.sound.playFlap();

        this.ui.updateScore(this.score, this.bestScore);
        this.ui.showScreen("hud");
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
        this.pipes = [];
        this.apples = [];
        this.enemies = [];
        this.particles = [];
        this._initClouds();
        this.goose.reset(this.width * 0.26, this.height * 0.45);
        this.ui.updateScore(0, this.bestScore);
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

        // Показываем межстраничную рекламу с учётом кулдауна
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

        // Убираем ближайших врагов и трубы рядом с гусем, чтобы дать безопасный старт
        this.enemies = this.enemies.filter((e) => e.x > this.goose.x + 180);
        this.pipes = this.pipes.filter(
            (p) =>
                p.x > this.goose.x + 140 || p.x + p.width < this.goose.x - 40,
        );

        this.goose.reset(
            this.width * 0.26,
            Math.max(120, Math.min(this.height - 200, this.goose.y)),
        );
        this.goose.flap();

        this.state = STATE.PLAYING;
        this.lastTime = performance.now();
        this.ui.showScreen("hud");
        this.yandex.gameplayStart();
    }

    _addScore(pts = 1) {
        this.score += pts;
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
        }
        this.ui.updateScore(this.score, this.bestScore);
    }

    _spawnBurst(x, y, color, count = 10) {
        for (let i = 0; i < count; i++) {
            this.particles.push(new Particle(x, y, color));
        }
    }

    _update(dt) {
        const groundHeight = CONFIG.WORLD?.GROUND_HEIGHT ?? 90;

        if (this.state === STATE.MENU) {
            this.groundScroll =
                (this.groundScroll + this.worldSpeed * 0.6 * dt) % 48;
            this._updateClouds(dt, this.worldSpeed * 0.6);
            this.goose.y =
                this.height * 0.45 + Math.sin(performance.now() * 0.004) * 10;
            return;
        }

        if (this.state !== STATE.PLAYING) return;

        // Плавный рост скорости с увеличением счёта
        const maxSpeed = CONFIG.WORLD?.MAX_SPEED ?? 340;
        const baseSpeed = CONFIG.WORLD?.BASE_SPEED ?? 190;
        this.worldSpeed = Math.min(maxSpeed, baseSpeed + this.score * 2.5);
        this.groundScroll = (this.groundScroll + this.worldSpeed * dt) % 48;
        this._updateClouds(dt, this.worldSpeed);

        if (this.invulnTimer > 0) {
            this.invulnTimer -= dt;
        }

        // Гусь
        this.goose.update(dt);

        // Потолок и земля
        if (this.goose.y - this.goose.height * 0.35 < 0) {
            this.goose.y = this.goose.height * 0.35;
            this.goose.vy = 0;
        }

        if (
            this.goose.y + this.goose.height * 0.35 >=
            this.height - groundHeight
        ) {
            this.goose.y =
                this.height - groundHeight - this.goose.height * 0.35;
            this.gameOver();
            return;
        }

        // Спавн труб, котов и хлеба
        const { spawnedPipes, spawnedEnemies } = this.spawner.update(
            dt,
            this.width + 40,
            this.score,
        );
        if (spawnedPipes.length) this.pipes.push(...spawnedPipes);
        if (spawnedEnemies.length) this.enemies.push(...spawnedEnemies);

        const gooseBox = this.goose.getHitbox();

        // Обновление труб
        for (const pipe of this.pipes) {
            pipe.update(dt, this.worldSpeed);

            if (!pipe.passed && pipe.x + pipe.width < this.goose.x) {
                pipe.passed = true;
                this._addScore(1);
                this.sound.playScore();
            }

            if (this.invulnTimer <= 0) {
                if (
                    rectsOverlap(gooseBox, pipe.getTopRect()) ||
                    rectsOverlap(gooseBox, pipe.getBottomRect())
                ) {
                    this.gameOver();
                    return;
                }
            }
        }
        this.pipes = this.pipes.filter((p) => !p.isOffScreen());

        // Обновление яблок
        for (const apple of this.apples) {
            apple.update(dt);
        }

        // Обновление врагов и попадания яблоками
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
                rectsOverlap(gooseBox, enemyBox)
            ) {
                this.gameOver();
                return;
            }
        }

        this.apples = this.apples.filter((a) => !a.isOffScreen(this.width));
        this.enemies = this.enemies.filter((e) => !e.isOffScreen());

        // Частицы
        for (const p of this.particles) {
            p.update(dt);
        }
        this.particles = this.particles.filter((p) => p.life > 0);
    }

    _drawBackground() {
        const groundHeight = CONFIG.WORLD?.GROUND_HEIGHT ?? 90;

        // Небо
        const skyGrad = this.ctx.createLinearGradient(
            0,
            0,
            0,
            this.height - groundHeight,
        );
        skyGrad.addColorStop(0, "#38BDF8");
        skyGrad.addColorStop(1, "#BAE6FD");
        this.ctx.fillStyle = skyGrad;
        this.ctx.fillRect(0, 0, this.width, this.height - groundHeight);

        // Облака
        for (const cloud of this.clouds) {
            cloud.draw(this.ctx);
        }

        // Земля
        const groundY = this.height - groundHeight;
        this.ctx.fillStyle = "#84CC16";
        this.ctx.fillRect(0, groundY, this.width, 18);

        this.ctx.fillStyle = "#B45309";
        this.ctx.fillRect(0, groundY + 18, this.width, groundHeight - 18);

        // Полосы движения по земле
        this.ctx.fillStyle = "#65A30D";
        for (let x = -this.groundScroll; x < this.width + 48; x += 48) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, groundY);
            this.ctx.lineTo(x + 20, groundY);
            this.ctx.lineTo(x + 8, groundY + 18);
            this.ctx.lineTo(x - 12, groundY + 18);
            this.ctx.closePath();
            this.ctx.fill();
        }
    }

    _draw() {
        this.ctx.save();
        this.ctx.scale(this.dpr, this.dpr);

        this._drawBackground();

        for (const pipe of this.pipes) {
            pipe.draw(this.ctx);
        }

        for (const enemy of this.enemies) {
            enemy.draw(this.ctx);
        }

        for (const apple of this.apples) {
            apple.draw(this.ctx);
        }

        // Мигание при неуязвимости (после ревайва или старта)
        if (
            this.invulnTimer <= 0 ||
            Math.floor(this.invulnTimer * 16) % 2 === 0
        ) {
            this.goose.draw(this.ctx);
        }

        for (const p of this.particles) {
            p.draw(this.ctx);
        }

        this.ctx.restore();
    }

    _loop(timestamp) {
        if (!this.lastTime) this.lastTime = timestamp;
        const rawDt = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;

        // Ограничиваем dt, чтобы при переключении вкладок не было гигантского прыжка
        const dt = Math.min(rawDt, 0.05);

        this._update(dt);
        this._draw();

        requestAnimationFrame((t) => this._loop(t));
    }
}
/*[cite: 1]

### Что изменилось
* **Плавное движение:** каждое облако хранит свою координату `x`, масштаб и множитель скорости, двигается непрерывно по `dt` и удаляется только после полного выхода за левый край экрана[cite: 1].
* **Случайная высота:** `_randomCloudY()` выбирает высоту в диапазоне от верхнего края неба до зоны полёта/земли[cite: 1].
* **Случайная частота:** таймер спавна сбрасывается через `_randomCloudInterval()` (`1.1`–`3.3` сек), поэтому облака появляются неравномерно[cite: 1].

Если нужно сделать интервалы появления более редкими или частыми, можно подправить числа в `_randomCloudInterval()` (`1.1 + Math.random() * 2.2`).
*/
