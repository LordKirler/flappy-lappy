import { CONFIG } from "../config.js";

const CLOUD_STYLE = {
    minPuffs: 5,
    maxPuffs: 9,
    dynamicRatio: 0.45,
    baseLineOffset: 12,
    minSpawnY: 65,
    groundClearance: 230,
    minSpawnInterval: 1.1,
    maxSpawnInterval: 2.2,
    spawnMarginX: 140,
    offscreenMarginX: 90,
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
        this.softBlur = randRange(4, 8);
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

        for (let i = 0; i < count; i++) {
            const t = count > 1 ? i / (count - 1) : 0.5;
            // Куполообразный профиль: крупнее и выше в центре, ниже по краям
            const dome = Math.sin(t * Math.PI);
            const radius = randRange(18, 30) + dome * randRange(10, 20);
            const offsetY = -dome * randRange(10, 22) + randRange(-3, 3);

            puffs.push({
                x: currentX,
                y: offsetY,
                baseY: offsetY,
                r: radius,
                baseR: radius,
                phase: randRange(0, Math.PI * 2),
                speed: randRange(0.5, 1.2),
            });

            if (i < count - 1) {
                // Сильное перекрытие убирает острые провалы между шапками
                currentX += radius * randRange(0.48, 0.68);
            }
        }

        return puffs;
    }

    _calculateBounds() {
        const first = this.puffs[0];
        const last = this.puffs[this.puffs.length - 1];
        const left = first.x - first.r * 1.4;
        const right = last.x + last.r * 1.4;
        const top = Math.min(...this.puffs.map((p) => p.y - p.r * 1.3));
        const bottom = CLOUD_STYLE.baseLineOffset + 14;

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
            p.y = p.baseY + Math.sin(this.time * p.speed + p.phase) * 1.4;
            p.r =
                p.baseR *
                (1 + Math.cos(this.time * p.speed * 0.7 + p.phase) * 0.025);
        }
    }

    _traceOrganicSilhouette(ctx) {
        const first = this.puffs[0];
        const last = this.puffs[this.puffs.length - 1];
        const baseY = CLOUD_STYLE.baseLineOffset;

        // Строим набор точек по верхнему краю, правому краю, плоскому/мягкому низу и левому краю
        const pts = [];

        // Левый край и подъём к первой шапке
        pts.push({ x: first.x - first.r * 1.05, y: baseY - 2 });
        pts.push({ x: first.x - first.r * 0.95, y: first.y + first.r * 0.15 });

        // Верхние вершины
        for (const p of this.puffs) {
            pts.push({ x: p.x - p.r * 0.45, y: p.y - p.r * 0.78 });
            pts.push({ x: p.x, y: p.y - p.r * 0.92 });
            pts.push({ x: p.x + p.r * 0.45, y: p.y - p.r * 0.78 });
        }

        // Правый край и спуск к основанию
        pts.push({ x: last.x + last.r * 0.95, y: last.y + last.r * 0.15 });
        pts.push({ x: last.x + last.r * 1.05, y: baseY - 2 });

        // Мягкое основание облака (кучевые облака снизу более ровные и приглушённые)
        const midX = (first.x + last.x) * 0.5;
        pts.push({ x: last.x + last.r * 0.35, y: baseY + 4 });
        pts.push({ x: midX, y: baseY + 5 });
        pts.push({ x: first.x - last.r * 0.35, y: baseY + 4 });

        ctx.beginPath();
        const firstMidX = (pts[pts.length - 1].x + pts[0].x) * 0.5;
        const firstMidY = (pts[pts.length - 1].y + pts[0].y) * 0.5;
        ctx.moveTo(firstMidX, firstMidY);

        for (let i = 0; i < pts.length; i++) {
            const curr = pts[i];
            const next = pts[(i + 1) % pts.length];
            const midXNext = (curr.x + next.x) * 0.5;
            const midYNext = (curr.y + next.y) * 0.5;
            ctx.quadraticCurveTo(curr.x, curr.y, midXNext, midYNext);
        }

        ctx.closePath();
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(this.currentScale, this.currentScale);

        // 1. Базовый мягкий силуэт
        ctx.save();
        if ("filter" in ctx) {
            ctx.filter = `blur(${this.softBlur}px)`;
        }
        this._traceOrganicSilhouette(ctx);

        const baseGrad = ctx.createLinearGradient(
            0,
            this.bounds.top,
            0,
            this.bounds.bottom,
        );
        baseGrad.addColorStop(0, this.palette.highlight);
        baseGrad.addColorStop(0.58, this.palette.body);
        baseGrad.addColorStop(1, this.palette.shadow);

        ctx.fillStyle = baseGrad;
        ctx.fill();
        ctx.restore();

        // 2. Объёмные радиальные «шапки» внутри силуэта для глубины
        ctx.save();
        this._traceOrganicSilhouette(ctx);
        ctx.clip();

        if ("filter" in ctx) {
            ctx.filter = `blur(${Math.max(2, this.softBlur * 0.65)}px)`;
        }

        for (const p of this.puffs) {
            const puffGrad = ctx.createRadialGradient(
                p.x - p.r * 0.2,
                p.y - p.r * 0.35,
                p.r * 0.1,
                p.x,
                p.y,
                p.r * 1.15,
            );
            puffGrad.addColorStop(0, this.palette.highlight);
            puffGrad.addColorStop(0.65, this.palette.body);
            puffGrad.addColorStop(1, this.palette.edgeFade);

            ctx.fillStyle = puffGrad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 1.15, 0, Math.PI * 2);
            ctx.fill();
        }

        // Лёгкая притенённая полоса внизу для реалистичного веса
        const bottomShadow = ctx.createLinearGradient(
            0,
            CLOUD_STYLE.baseLineOffset - 8,
            0,
            this.bounds.bottom,
        );
        bottomShadow.addColorStop(0, "rgba(180, 200, 228, 0)");
        bottomShadow.addColorStop(1, this.palette.shadow);
        ctx.fillStyle = bottomShadow;
        ctx.fillRect(
            this.bounds.left,
            CLOUD_STYLE.baseLineOffset - 8,
            this.bounds.width,
            this.bounds.bottom - (CLOUD_STYLE.baseLineOffset - 8),
        );

        ctx.restore();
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
