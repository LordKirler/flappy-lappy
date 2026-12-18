import { CONFIG } from "../config.js";

const CLOUD_STYLE = {
    minPuffs: 3,
    maxPuffs: 5,
    dynamicRatio: 0.45,
    baseLineOffset: 16,
    minSpawnY: 65,
    groundClearance: 230,
    minSpawnInterval: 1.1,
    maxSpawnInterval: 2.2,
    spawnMarginX: 160,
    offscreenMarginX: 110,
    spriteRedrawInterval: 0.1,
};

function randRange(min, max) {
    return min + Math.random() * (max - min);
}

export class Cloud {
    constructor(x, y, scale, speedFactor, alpha) {
        this.x = x;
        this.y = y;
        this.baseY = y;
        this.scale = scale;
        this.currentScale = scale;
        this.speedFactor = speedFactor;
        this.alpha = alpha;

        this.puffs = this._createPuffs();
        this.bounds = this._calculateBounds();

        this.isDynamic = Math.random() < CLOUD_STYLE.dynamicRatio;
        this.time = randRange(0, 100);
        this.bobSpeed = randRange(0.45, 0.95);
        this.bobAmp = randRange(2.0, 5.0);
        this.scalePulse = randRange(0.01, 0.025);

        this.palette = this._createPalette();
        this.softBlur = randRange(5, 8);

        this._sprite = null;
        this._spriteOriginX = 0;
        this._spriteOriginY = 0;
        this._spriteDirty = true;
        this._redrawTimer = 0;
    }

    _createPuffs() {
        const count =
            CLOUD_STYLE.minPuffs +
            Math.floor(
                Math.random() *
                    (CLOUD_STYLE.maxPuffs - CLOUD_STYLE.minPuffs + 1),
            );

        const puffs = [];
        let currentX = 0;
        const phaseOffset = randRange(0, Math.PI * 2);

        for (let i = 0; i < count; i++) {
            const wave = Math.sin(i * 1.45 + phaseOffset) * 0.5 + 0.5;
            const radius = randRange(32, 46) + wave * randRange(8, 18);
            const offsetY = -wave * randRange(6, 14) + randRange(-2, 2);

            puffs.push({
                x: currentX,
                y: offsetY,
                baseY: offsetY,
                r: radius,
                baseR: radius,
                rxScale: randRange(1.12, 1.32),
                ryScale: randRange(0.82, 0.96),
                phase: randRange(0, Math.PI * 2),
                speed: randRange(0.5, 1.1),
            });

            if (i < count - 1) {
                currentX += radius * randRange(0.75, 0.98);
            }
        }

        return puffs;
    }

    _calculateBounds() {
        const first = this.puffs[0];
        const last = this.puffs[this.puffs.length - 1];
        const left = first.x - first.r * first.rxScale * 1.3;
        const right = last.x + last.r * last.rxScale * 1.3;
        const top = Math.min(
            ...this.puffs.map((p) => p.y - p.r * p.ryScale * 1.25),
        );
        const bottom = CLOUD_STYLE.baseLineOffset + 18;

        return {
            left,
            right,
            top,
            bottom,
            width: right - left,
        };
    }

    _createPalette() {
        const isWarm = Math.random() < 0.3;
        const a = this.alpha;

        if (isWarm) {
            return {
                highlight: `rgba(255, 253, 250, ${Math.min(1, a * 1.05)})`,
                body: `rgba(250, 244, 238, ${a * 0.92})`,
                shadow: `rgba(214, 218, 234, ${a * 0.78})`,
                edgeFade: `rgba(255, 252, 248, 0)`,
            };
        }

        return {
            highlight: `rgba(255, 255, 255, ${Math.min(1, a * 1.05)})`,
            body: `rgba(244, 249, 255, ${a * 0.92})`,
            shadow: `rgba(198, 216, 240, ${a * 0.76})`,
            edgeFade: `rgba(248, 251, 255, 0)`,
        };
    }

    update(dt, worldSpeed) {
        this.x -= worldSpeed * this.speedFactor * dt;

        if (!this.isDynamic) return;

        this.time += dt;
        this.y = this.baseY + Math.sin(this.time * this.bobSpeed) * this.bobAmp;
        this.currentScale =
            this.scale *
            (1 + Math.sin(this.time * this.bobSpeed * 0.6) * this.scalePulse);

        for (const p of this.puffs) {
            p.y = p.baseY + Math.sin(this.time * p.speed + p.phase) * 1.2;
            p.r =
                p.baseR *
                (1 + Math.cos(this.time * p.speed * 0.7 + p.phase) * 0.02);
        }

        this._redrawTimer += dt;
        if (this._redrawTimer >= CLOUD_STYLE.spriteRedrawInterval) {
            this._redrawTimer = 0;
            this._spriteDirty = true;
        }
    }

    _traceCloudMassPath(ctx) {
        const first = this.puffs[0];
        const last = this.puffs[this.puffs.length - 1];
        const leftX = first.x - first.r * first.rxScale * 0.85;
        const rightX = last.x + last.r * last.rxScale * 0.85;
        const baseY = CLOUD_STYLE.baseLineOffset;

        ctx.beginPath();
        ctx.roundRect(leftX, baseY - 12, rightX - leftX, 22, 11);

        for (const p of this.puffs) {
            const rx = p.r * p.rxScale;
            const ry = p.r * p.ryScale;
            ctx.moveTo(p.x + rx, p.y);
            ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
        }
    }

    _ensureSprite() {
        if (this._sprite && !this._spriteDirty) return;

        const pad = Math.ceil(this.softBlur * 3.5) + 16;
        const minX = this.bounds.left - pad;
        const maxX = this.bounds.right + pad;
        const minY = this.bounds.top - pad;
        const maxY = this.bounds.bottom + pad;

        const width = Math.max(1, Math.ceil(maxX - minX));
        const height = Math.max(1, Math.ceil(maxY - minY));

        const canvas = this._sprite ?? document.createElement("canvas");
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;

        const sctx = canvas.getContext("2d");
        sctx.setTransform(1, 0, 0, 1, 0, 0);
        sctx.clearRect(0, 0, width, height);
        sctx.translate(-minX, -minY);

        // 1. Мягкий общий силуэт с запасом под blur (без clip по краю)
        sctx.save();
        if ("filter" in sctx) {
            sctx.filter = `blur(${this.softBlur}px)`;
        }
        this._traceCloudMassPath(sctx);

        const baseGrad = sctx.createLinearGradient(
            0,
            this.bounds.top,
            0,
            this.bounds.bottom,
        );
        baseGrad.addColorStop(0, this.palette.highlight);
        baseGrad.addColorStop(0.62, this.palette.body);
        baseGrad.addColorStop(1, this.palette.shadow);

        sctx.fillStyle = baseGrad;
        sctx.fill();
        sctx.restore();

        // 2. Объёмные сегменты внутри силуэта без ctx.filter на fillRect
        sctx.save();
        this._traceCloudMassPath(sctx);
        sctx.clip();

        for (const p of this.puffs) {
            const rx = p.r * p.rxScale;
            const ry = p.r * p.ryScale;
            const puffGrad = sctx.createRadialGradient(
                p.x - rx * 0.15,
                p.y - ry * 0.35,
                p.r * 0.12,
                p.x,
                p.y,
                Math.max(rx, ry) * 1.15,
            );
            puffGrad.addColorStop(0, this.palette.highlight);
            puffGrad.addColorStop(0.65, this.palette.body);
            puffGrad.addColorStop(1, this.palette.edgeFade);

            sctx.fillStyle = puffGrad;
            sctx.beginPath();
            sctx.ellipse(p.x, p.y, rx * 1.12, ry * 1.12, 0, 0, Math.PI * 2);
            sctx.fill();
        }

        const shadowTop = CLOUD_STYLE.baseLineOffset - 10;
        const bottomShadow = sctx.createLinearGradient(
            0,
            shadowTop,
            0,
            this.bounds.bottom,
        );
        bottomShadow.addColorStop(0, "rgba(180, 200, 228, 0)");
        bottomShadow.addColorStop(1, this.palette.shadow);
        sctx.fillStyle = bottomShadow;
        sctx.fillRect(
            minX,
            shadowTop,
            width,
            this.bounds.bottom - shadowTop + pad,
        );

        sctx.restore();

        this._sprite = canvas;
        this._spriteOriginX = minX;
        this._spriteOriginY = minY;
        this._spriteDirty = false;
    }

    draw(ctx) {
        this._ensureSprite();

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(this.currentScale, this.currentScale);
        ctx.drawImage(this._sprite, this._spriteOriginX, this._spriteOriginY);
        ctx.restore();
    }

    isOffScreen() {
        return (
            this.x + this.bounds.right * this.currentScale <
            -CLOUD_STYLE.offscreenMarginX
        );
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
        const minY = CLOUD_STYLE.minSpawnY;
        const maxY = Math.max(
            minY + 40,
            this.viewHeight - groundHeight - CLOUD_STYLE.groundClearance,
        );
        return randRange(minY, maxY);
    }

    _randomInterval() {
        return randRange(
            CLOUD_STYLE.minSpawnInterval,
            CLOUD_STYLE.maxSpawnInterval,
        );
    }

    spawn(x = this.viewWidth + CLOUD_STYLE.spawnMarginX) {
        const scale = randRange(0.65, 1.35);
        const speedFactor = randRange(0.2, 0.5);
        const alpha = randRange(0.65, 0.92);

        this.clouds.push(
            new Cloud(x, this._randomY(), scale, speedFactor, alpha),
        );
    }

    init(initialCount = 5) {
        this.clouds = [];
        const segmentWidth = this.viewWidth / Math.max(1, initialCount);

        for (let i = 0; i < initialCount; i++) {
            const x = segmentWidth * i + randRange(0, segmentWidth * 0.6);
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
