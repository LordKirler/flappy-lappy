import { CONFIG } from "../config.js";

function randRange(min, max) {
    return min + Math.random() * (max - min);
}

function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
}

export class BreadEnemy {
    constructor(x, y) {
        this.type = "bread";
        this.x = x;
        this.baseY = y;
        this.y = y;

        const cfg = CONFIG.ENEMY.BREAD;
        this.width = cfg.WIDTH;
        this.height = cfg.HEIGHT;
        this.speed = cfg.SPEED;
        this.hp = cfg.HP;
        this.points = cfg.SCORE;

        this.time = Math.random() * Math.PI * 2;
        this.active = true;
        this.hitFlash = 0;

        this.appearance = this._initAppearance();
        this.scale = this.appearance.scale;
        this.rotation = this.appearance.initialRotation;
    }

    _initAppearance() {
        const scale = randRange(0.92, 1.08);
        const breads = [
            {
                crustLight: "#F59E0B",
                crustBase: "#D97706",
                crustDark: "#92400E",
                stroke: "#5C2609",
                crumbLight: "#FEF3C7",
                crumbDark: "#FDE68A",
                scoreEdge: "#78350F",
            },
            {
                crustLight: "#9A5B32",
                crustBase: "#6F3B1B",
                crustDark: "#3E1E0B",
                stroke: "#271105",
                crumbLight: "#C69C72",
                crumbDark: "#9C6F44",
                scoreEdge: "#2E1406",
            },
            {
                crustLight: "#FBBF24",
                crustBase: "#E59824",
                crustDark: "#B45309",
                stroke: "#6B2D0C",
                crumbLight: "#FFFBEB",
                crumbDark: "#FEF08A",
                scoreEdge: "#853A0E",
            },
        ];

        const slashCount = Math.floor(randRange(2, 4.99));
        const slashes = [];
        for (let i = 0; i < slashCount; i++) {
            const t = slashCount === 1 ? 0 : i / (slashCount - 1) - 0.5;
            slashes.push({
                xOffset: t * 0.56 + randRange(-0.03, 0.03),
                tilt: randRange(-0.14, 0.14),
                length: randRange(0.34, 0.46),
            });
        }

        const hasSeeds = Math.random() < 0.65;
        const seedCount = hasSeeds ? Math.floor(randRange(6, 13)) : 0;
        const seeds = [];
        for (let i = 0; i < seedCount; i++) {
            seeds.push({
                x: randRange(-0.36, 0.36),
                y: randRange(-0.2, 0.2),
                rx: randRange(1.6, 2.4),
                ry: randRange(0.9, 1.3),
                angle: randRange(0, Math.PI),
            });
        }

        const spinDir = Math.random() < 0.5 ? -1 : 1;

        return {
            scale,
            bread: pickRandom(breads),
            slashes,
            seeds,
            cornerRadius: randRange(0.26, 0.36),
            initialRotation: randRange(0, Math.PI * 2),
            spinSpeed: randRange(6.5, 13.5) * spinDir,
            spinPulseAmp: randRange(0.8, 2.4),
            spinPulseFreq: randRange(3.0, 6.0),
        };
    }

    update(dt, worldSpeed) {
        this.time += dt;
        this.x -= (worldSpeed + this.speed) * dt;

        const b = this.appearance;
        const pulse = Math.sin(this.time * b.spinPulseFreq) * b.spinPulseAmp;
        this.rotation += (b.spinSpeed + pulse) * dt;

        if (this.hitFlash > 0) this.hitFlash -= dt;
    }

    takeDamage(amount = 1) {
        this.hp -= amount;
        this.hitFlash = 0.12;
        if (this.hp <= 0) {
            this.active = false;
            return true;
        }
        return false;
    }

    isOffScreen() {
        return !this.active || this.x + this.width < -50;
    }

    getHitbox() {
        const pad = 4;
        return {
            x: this.x - this.width / 2 + pad,
            y: this.y - this.height / 2 + pad,
            width: this.width - pad * 2,
            height: this.height - pad * 2,
        };
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(this.scale, this.scale);
        ctx.rotate(this.rotation);

        this._drawBread(ctx);

        ctx.restore();
    }

    _drawBread(ctx) {
        const w = this.width;
        const h = this.height;
        const a = this.appearance;
        const b = a.bread;
        const isFlashing = this.hitFlash > 0;

        const boxX = -w * 0.48;
        const boxY = -h * 0.34;
        const boxW = w * 0.96;
        const boxH = h * 0.68;
        const radius = h * a.cornerRadius;

        // Градиент корочки
        const crustGrad = ctx.createLinearGradient(0, boxY, 0, boxY + boxH);
        if (isFlashing) {
            crustGrad.addColorStop(0, "#FFFFFF");
            crustGrad.addColorStop(1, "#E2E8F0");
        } else {
            crustGrad.addColorStop(0, b.crustLight);
            crustGrad.addColorStop(0.55, b.crustBase);
            crustGrad.addColorStop(1, b.crustDark);
        }

        ctx.fillStyle = crustGrad;
        ctx.strokeStyle = isFlashing ? "#CBD5E1" : b.stroke;
        ctx.lineWidth = 2.4;

        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, radius);
        ctx.fill();
        ctx.stroke();

        if (!isFlashing) {
            // Верхний глянцевый блик корочки
            const shineGrad = ctx.createLinearGradient(
                0,
                boxY,
                0,
                boxY + boxH * 0.35,
            );
            shineGrad.addColorStop(0, "rgba(255, 255, 255, 0.28)");
            shineGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
            ctx.fillStyle = shineGrad;
            ctx.beginPath();
            ctx.roundRect(
                boxX + 3,
                boxY + 2,
                boxW - 6,
                boxH * 0.32,
                Math.max(4, radius * 0.6),
            );
            ctx.fill();
        }

        // Надрезы на батоне (с тёмным краем корочки и светлым мякишем)
        ctx.lineCap = "round";
        for (const slash of a.slashes) {
            const cx = slash.xOffset * w;
            const halfLen = h * slash.length * 0.5;
            const dx = Math.sin(slash.tilt) * halfLen;
            const dy = Math.cos(slash.tilt) * halfLen;

            // Тёмный край надреза
            ctx.strokeStyle = isFlashing ? "#CBD5E1" : b.scoreEdge;
            ctx.lineWidth = 4.6;
            ctx.beginPath();
            ctx.moveTo(cx - dx, -dy);
            ctx.quadraticCurveTo(cx + 2, 0, cx + dx, dy);
            ctx.stroke();

            // Светлый мякиш внутри надреза
            ctx.strokeStyle = isFlashing ? "#FFFFFF" : b.crumbLight;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(cx - dx + 0.5, -dy + 1);
            ctx.quadraticCurveTo(cx + 2, 0, cx + dx - 0.5, dy - 1);
            ctx.stroke();
        }

        // Кунжут / зёрнышки
        if (!isFlashing && a.seeds.length > 0) {
            ctx.fillStyle = b.crumbDark;
            ctx.strokeStyle = b.scoreEdge;
            ctx.lineWidth = 0.8;
            for (const seed of a.seeds) {
                ctx.save();
                ctx.translate(seed.x * w, seed.y * h);
                ctx.rotate(seed.angle);
                ctx.beginPath();
                ctx.ellipse(0, 0, seed.rx, seed.ry, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            }
        }
    }
}
