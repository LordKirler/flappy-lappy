import { CONFIG } from "../config.js";

export class Cloud {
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

export class CloudManager {
    constructor(viewWidth, viewHeight) {
        this.viewWidth = viewWidth;
        this.viewHeight = viewHeight;
        this.clouds = [];
        this.spawnTimer = 0;
        this.init();
    }

    setDimensions(viewWidth, viewHeight) {
        this.viewWidth = viewWidth;
        this.viewHeight = viewHeight;
    }

    _randomY() {
        const groundHeight = CONFIG.WORLD?.GROUND_HEIGHT ?? 90;
        const minY = 65;
        const maxY = Math.max(minY + 40, this.viewHeight - groundHeight - 230);
        return minY + Math.random() * (maxY - minY);
    }

    _randomInterval() {
        return 1.1 + Math.random() * 2.2;
    }

    spawn(x = this.viewWidth + 90) {
        const scale = 0.7 + Math.random() * 0.65;
        const speedFactor = 0.22 + Math.random() * 0.28;
        const alpha = 0.55 + Math.random() * 0.3;
        this.clouds.push(
            new Cloud(x, this._randomY(), scale, speedFactor, alpha),
        );
    }

    init(initialCount = 4) {
        this.clouds = [];
        for (let i = 0; i < initialCount; i++) {
            const x =
                (this.viewWidth / initialCount) * i +
                Math.random() * (this.viewWidth / initialCount) * 0.6;
            this.spawn(x);
        }
        this.spawnTimer = this._randomInterval();
    }

    update(dt, worldSpeed) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
            this.spawn();
            this.spawnTimer = this._randomInterval();
        }

        for (const cloud of this.clouds) {
            cloud.update(dt, worldSpeed);
        }
        this.clouds = this.clouds.filter((c) => !c.isOffScreen());
    }

    draw(ctx) {
        for (const cloud of this.clouds) {
            cloud.draw(ctx);
        }
    }
}
