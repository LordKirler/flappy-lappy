import { CONFIG } from "../config.js";

function randRange(min, max) {
    return min + Math.random() * (max - min);
}

function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
}

export class Enemy {
    constructor(x, y, type = "cat") {
        this.type = type; // 'cat' | 'bread'
        this.x = x;
        this.baseY = y;
        this.y = y;

        const cfg = type === "cat" ? CONFIG.ENEMY.CAT : CONFIG.ENEMY.BREAD;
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
        this.rotation =
            this.type === "bread" ? this.appearance.initialRotation : 0;
    }

    _initAppearance() {
        const scale = randRange(0.92, 1.08);

        if (this.type === "cat") {
            const coats = [
                {
                    base: "#F59E0B",
                    light: "#FBBF24",
                    dark: "#B45309",
                    stroke: "#451A03",
                    stripe: "#92400E",
                    patch: "#FEF3C7",
                    earInner: "#FDA4AF",
                    nose: "#FB7185",
                },
                {
                    base: "#64748B",
                    light: "#94A3B8",
                    dark: "#334155",
                    stroke: "#0F172A",
                    stripe: "#1E293B",
                    patch: "#CBD5E1",
                    earInner: "#F9A8D4",
                    nose: "#F472B6",
                },
                {
                    base: "#27272A",
                    light: "#52525B",
                    dark: "#09090B",
                    stroke: "#09090B",
                    stripe: "#18181B",
                    patch: "#A1A1AA",
                    earInner: "#FB7185",
                    nose: "#EC4899",
                },
                {
                    base: "#E7C697",
                    light: "#F5DEB3",
                    dark: "#C29B61",
                    stroke: "#5C3A21",
                    stripe: "#A67B44",
                    patch: "#FFFBEB",
                    earInner: "#FDA4AF",
                    nose: "#FB7185",
                },
                {
                    base: "#F8FAFC",
                    light: "#FFFFFF",
                    dark: "#CBD5E1",
                    stroke: "#334155",
                    stripe: "#94A3B8",
                    patch: "#F59E0B",
                    earInner: "#FDA4AF",
                    nose: "#FB7185",
                },
            ];

            const eyeColors = ["#FACC15", "#4ADE80", "#FBBF24", "#A3E635"];
            const hasPatch = Math.random() < 0.55;
            const patchSide = Math.random() < 0.5 ? -1 : 1;
            const tailDir = Math.random() < 0.5 ? -1 : 1;

            return {
                scale,
                coat: pickRandom(coats),
                eyeColor: pickRandom(eyeColors),
                hasStripes: Math.random() < 0.75,
                hasPatch,
                patchSide,
                patchRadiusX: randRange(0.14, 0.22),
                patchRadiusY: randRange(0.12, 0.18),
                whiskerDroop: randRange(-0.03, 0.05),
                blinkPhase: randRange(0, Math.PI * 2),
                blinkSpeed: randRange(1.2, 2.4),
                tailDir,
                tailLength: randRange(0.55, 0.78),
                tailThickness: randRange(0.11, 0.15),
                tailWagSpeed: randRange(6.5, 11.0),
                tailWagAmp: randRange(0.28, 0.52),
                tailPhase: randRange(0, Math.PI * 2),
                hasTailTip: Math.random() < 0.45,
            };
        }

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

        if (this.type === "cat") {
            const amp = CONFIG.ENEMY.CAT.WAVE_AMPLITUDE ?? 32;
            const freq = CONFIG.ENEMY.CAT.WAVE_FREQUENCY ?? 4;
            this.y = this.baseY + Math.sin(this.time * freq) * amp;
            this.rotation = Math.sin(this.time * freq) * 0.15;
        } else {
            const b = this.appearance;
            const pulse =
                Math.sin(this.time * b.spinPulseFreq) * b.spinPulseAmp;
            this.rotation += (b.spinSpeed + pulse) * dt;
        }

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

        if (this.type === "cat") {
            this._drawCat(ctx);
        } else {
            this._drawBread(ctx);
        }

        ctx.restore();
    }

    _drawCatTail(ctx, w, h, a, bodyGrad, isFlashing) {
        const coat = a.coat;
        const dir = a.tailDir;
        const wag =
            Math.sin(this.time * a.tailWagSpeed + a.tailPhase) * a.tailWagAmp;
        const curl =
            Math.cos(this.time * a.tailWagSpeed * 0.75 + a.tailPhase) * 0.16;

        // Хвост выходит сбоку-снизу и красиво изгибается вверх дугой
        const rootX = dir * w * 0.36;
        const rootY = h * 0.24;

        const len = Math.max(w, h) * a.tailLength;
        const midX = rootX + dir * len * 0.48;
        const midY = rootY - len * (0.42 + wag * 0.45);

        const tipX = rootX + dir * len * 0.78 + wag * w * 0.22;
        const tipY = rootY - len * (0.86 + curl);

        const ctrl1X = rootX + dir * len * 0.32;
        const ctrl1Y = rootY - len * (0.12 + wag * 0.25);

        const ctrl2X = midX + dir * len * 0.26;
        const ctrl2Y = midY - len * (0.34 + wag * 0.35);

        const thickness = Math.max(4.5, h * a.tailThickness);

        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Обводка хвоста
        ctx.strokeStyle = isFlashing ? "#CBD5E1" : coat.stroke;
        ctx.lineWidth = thickness + 4.2;
        ctx.beginPath();
        ctx.moveTo(rootX, rootY);
        ctx.bezierCurveTo(ctrl1X, ctrl1Y, ctrl2X, ctrl2Y, tipX, tipY);
        ctx.stroke();

        // Основной цвет хвоста
        ctx.strokeStyle = isFlashing ? "#FFFFFF" : bodyGrad;
        ctx.lineWidth = thickness;
        ctx.beginPath();
        ctx.moveTo(rootX, rootY);
        ctx.bezierCurveTo(ctrl1X, ctrl1Y, ctrl2X, ctrl2Y, tipX, tipY);
        ctx.stroke();

        // Светлый или контрастный кончик хвостика
        if (!isFlashing && a.hasTailTip) {
            ctx.strokeStyle = coat.patch;
            ctx.lineWidth = Math.max(3, thickness * 0.72);
            ctx.beginPath();
            ctx.moveTo(ctrl2X, ctrl2Y);
            ctx.quadraticCurveTo(
                (ctrl2X + tipX) * 0.5 + dir * 2,
                (ctrl2Y + tipY) * 0.5 - 2,
                tipX,
                tipY,
            );
            ctx.stroke();
        }

        ctx.restore();
    }

    _drawCat(ctx) {
        const w = this.width;
        const h = this.height;
        const a = this.appearance;
        const coat = a.coat;
        const isFlashing = this.hitFlash > 0;

        const bodyGrad = ctx.createLinearGradient(0, -h * 0.45, 0, h * 0.42);
        if (isFlashing) {
            bodyGrad.addColorStop(0, "#FFFFFF");
            bodyGrad.addColorStop(1, "#F1F5F9");
        } else {
            bodyGrad.addColorStop(0, coat.light);
            bodyGrad.addColorStop(0.55, coat.base);
            bodyGrad.addColorStop(1, coat.dark);
        }

        // Хвост рисуем позади головы/мордочки
        this._drawCatTail(ctx, w, h, a, bodyGrad, isFlashing);

        ctx.fillStyle = bodyGrad;
        ctx.strokeStyle = isFlashing ? "#CBD5E1" : coat.stroke;
        ctx.lineWidth = 2.2;

        // Левое ухо
        ctx.beginPath();
        ctx.moveTo(-w * 0.36, -h * 0.22);
        ctx.quadraticCurveTo(-w * 0.32, -h * 0.56, -w * 0.2, -h * 0.58);
        ctx.quadraticCurveTo(-w * 0.1, -h * 0.46, -w * 0.06, -h * 0.31);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Правое ухо
        ctx.beginPath();
        ctx.moveTo(w * 0.06, -h * 0.31);
        ctx.quadraticCurveTo(w * 0.1, -h * 0.46, w * 0.2, -h * 0.58);
        ctx.quadraticCurveTo(w * 0.32, -h * 0.56, w * 0.36, -h * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (!isFlashing) {
            // Внутренняя часть ушек
            ctx.fillStyle = coat.earInner;
            ctx.beginPath();
            ctx.moveTo(-w * 0.29, -h * 0.27);
            ctx.lineTo(-w * 0.2, -h * 0.48);
            ctx.lineTo(-w * 0.12, -h * 0.32);
            ctx.closePath();
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(w * 0.12, -h * 0.32);
            ctx.lineTo(w * 0.2, -h * 0.48);
            ctx.lineTo(w * 0.29, -h * 0.27);
            ctx.closePath();
            ctx.fill();
        }

        // Голова кота с лёгкой полнотой щёк
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(0, -h * 0.36);
        ctx.bezierCurveTo(
            w * 0.38,
            -h * 0.36,
            w * 0.48,
            -h * 0.06,
            w * 0.42,
            h * 0.18,
        );
        ctx.bezierCurveTo(w * 0.34, h * 0.38, w * 0.12, h * 0.4, 0, h * 0.37);
        ctx.bezierCurveTo(
            -w * 0.12,
            h * 0.4,
            -w * 0.34,
            h * 0.38,
            -w * 0.42,
            h * 0.18,
        );
        ctx.bezierCurveTo(
            -w * 0.48,
            -h * 0.06,
            -w * 0.38,
            -h * 0.36,
            0,
            -h * 0.36,
        );
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (!isFlashing) {
            // Пятно на мордочке (если выпало в рандоме)
            if (a.hasPatch) {
                ctx.save();
                ctx.beginPath();
                ctx.ellipse(
                    a.patchSide * w * 0.18,
                    h * 0.06,
                    w * a.patchRadiusX,
                    h * a.patchRadiusY,
                    a.patchSide * 0.25,
                    0,
                    Math.PI * 2,
                );
                ctx.fillStyle = coat.patch;
                ctx.globalAlpha = 0.72;
                ctx.fill();
                ctx.restore();
            }

            // Полоски на лбу
            if (a.hasStripes) {
                ctx.strokeStyle = coat.stripe;
                ctx.lineWidth = 2;
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.moveTo(-w * 0.07, -h * 0.34);
                ctx.lineTo(-w * 0.06, -h * 0.21);
                ctx.moveTo(0, -h * 0.35);
                ctx.lineTo(0, -h * 0.19);
                ctx.moveTo(w * 0.07, -h * 0.34);
                ctx.lineTo(w * 0.06, -h * 0.21);
                ctx.stroke();
            }
        }

        // Глаза (с редким морганием и вертикальным зрачком)
        const blinkWave = Math.sin(this.time * a.blinkSpeed + a.blinkPhase);
        const isBlinking = !isFlashing && blinkWave > 0.96;
        const eyePositions = [
            { x: -w * 0.16, y: -h * 0.05 },
            { x: w * 0.14, y: -h * 0.05 },
        ];

        for (const pos of eyePositions) {
            if (isBlinking) {
                ctx.strokeStyle = coat.stroke;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(pos.x - w * 0.07, pos.y);
                ctx.lineTo(pos.x + w * 0.07, pos.y);
                ctx.stroke();
                continue;
            }

            ctx.fillStyle = isFlashing ? "#FFFFFF" : a.eyeColor;
            ctx.strokeStyle = coat.stroke;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(pos.x, pos.y, w * 0.085, h * 0.1, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Вертикальный зрачок
            ctx.fillStyle = "#090D16";
            ctx.beginPath();
            ctx.ellipse(pos.x, pos.y, w * 0.026, h * 0.075, 0, 0, Math.PI * 2);
            ctx.fill();

            // Блик в глазу
            ctx.fillStyle = "#FFFFFF";
            ctx.beginPath();
            ctx.arc(
                pos.x - w * 0.028,
                pos.y - h * 0.032,
                Math.max(1.4, w * 0.022),
                0,
                Math.PI * 2,
            );
            ctx.fill();
        }

        // Нос
        const noseX = -w * 0.01;
        const noseY = h * 0.07;
        ctx.fillStyle = isFlashing ? "#FFFFFF" : coat.nose;
        ctx.beginPath();
        ctx.moveTo(noseX - w * 0.05, noseY - h * 0.025);
        ctx.lineTo(noseX + w * 0.05, noseY - h * 0.025);
        ctx.quadraticCurveTo(noseX, noseY + h * 0.05, noseX, noseY + h * 0.045);
        ctx.quadraticCurveTo(
            noseX,
            noseY + h * 0.05,
            noseX - w * 0.05,
            noseY - h * 0.025,
        );
        ctx.fill();

        // Рот / мордочка
        ctx.strokeStyle = coat.stroke;
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(noseX, noseY + h * 0.045);
        ctx.lineTo(noseX, noseY + h * 0.09);
        ctx.quadraticCurveTo(
            noseX - w * 0.055,
            noseY + h * 0.135,
            noseX - w * 0.1,
            noseY + h * 0.095,
        );
        ctx.moveTo(noseX, noseY + h * 0.09);
        ctx.quadraticCurveTo(
            noseX + w * 0.055,
            noseY + h * 0.135,
            noseX + w * 0.1,
            noseY + h * 0.095,
        );
        ctx.stroke();

        // Усы
        ctx.strokeStyle = isFlashing ? "#CBD5E1" : coat.stroke;
        ctx.lineWidth = 1.4;
        const droop = h * a.whiskerDroop;
        ctx.beginPath();
        // Левые усы
        ctx.moveTo(-w * 0.16, h * 0.08);
        ctx.quadraticCurveTo(
            -w * 0.32,
            h * 0.04 + droop,
            -w * 0.48,
            h * 0.01 + droop,
        );
        ctx.moveTo(-w * 0.16, h * 0.13);
        ctx.quadraticCurveTo(
            -w * 0.32,
            h * 0.14 + droop,
            -w * 0.47,
            h * 0.16 + droop,
        );
        // Правые усы
        ctx.moveTo(w * 0.14, h * 0.08);
        ctx.quadraticCurveTo(
            w * 0.3,
            h * 0.04 + droop,
            w * 0.46,
            h * 0.01 + droop,
        );
        ctx.moveTo(w * 0.14, h * 0.13);
        ctx.quadraticCurveTo(
            w * 0.3,
            h * 0.14 + droop,
            w * 0.45,
            h * 0.16 + droop,
        );
        ctx.stroke();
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
