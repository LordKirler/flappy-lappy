import { CONFIG } from "../config.js";

function randRange(min, max) {
    return min + Math.random() * (max - min);
}

function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
}

export class CatEnemy {
    constructor(x, y) {
        this.type = "cat";
        this.x = x;
        this.baseY = y;
        this.y = y;

        const cfg = CONFIG.ENEMY.CAT;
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
        this.rotation = 0;
    }

    _initAppearance() {
        const scale = randRange(0.92, 1.08);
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
            tailDir: 1, // Хвост всегда направлен вправо
            tailLength: randRange(0.68, 0.92),
            tailThickness: randRange(0.15, 0.2),
            tailWagSpeed: randRange(5.5, 8.5),
            tailWagAmp: randRange(0.55, 0.95),
            tailPhase: randRange(0, Math.PI * 2),
            hasTailTip: Math.random() < 0.55,
        };
    }

    update(dt, worldSpeed) {
        this.time += dt;
        this.x -= (worldSpeed + this.speed) * dt;

        const amp = CONFIG.ENEMY.CAT.WAVE_AMPLITUDE ?? 32;
        const freq = CONFIG.ENEMY.CAT.WAVE_FREQUENCY ?? 4;
        this.y = this.baseY + Math.sin(this.time * freq) * amp;
        this.rotation = Math.sin(this.time * freq) * 0.15;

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

        this._drawCat(ctx);

        ctx.restore();
    }

    _sampleBaseSpine(t, p0, p1, p2, p3) {
        const u = 1 - t;
        const tt = t * t;
        const uu = u * u;
        const uuu = uu * u;
        const ttt = tt * t;

        return {
            x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
            y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
        };
    }

    _getTailSpinePoint(t, geom) {
        const { p0, p1, p2, p3, tWave, waveAmp, curlAmp, len } = geom;
        const basePt = this._sampleBaseSpine(t, p0, p1, p2, p3);

        // Касательная базовой дуги для получения нормали
        const dt = 0.02;
        const prevBase = this._sampleBaseSpine(
            Math.max(0, t - dt),
            p0,
            p1,
            p2,
            p3,
        );
        const nextBase = this._sampleBaseSpine(
            Math.min(1, t + dt),
            p0,
            p1,
            p2,
            p3,
        );
        const tx = nextBase.x - prevBase.x;
        const ty = nextBase.y - prevBase.y;
        const tLen = Math.hypot(tx, ty) || 1;
        const nx = -ty / tLen;
        const ny = tx / tLen;

        // Бегущая волна вдоль хвоста + спиральный загиб к кончику в обе стороны
        const env = Math.pow(t, 0.72); // у корня закреплено, дальше гнётся сильнее
        const wave = Math.sin(tWave - t * 4.4) * waveAmp * len * 0.24 * env;
        const spiral =
            Math.sin(tWave * 0.85 - t * 6.2) *
            curlAmp *
            len *
            0.16 *
            Math.pow(t, 1.35);

        const offset = wave + spiral;

        return {
            x: basePt.x + nx * offset,
            y: basePt.y + ny * offset,
        };
    }

    _getTailHalfWidth(t, baseThickness) {
        // Не сужается в иголку: от 1.0 у основания до ~0.65 на кончике
        const thickProfile = 1 - 0.35 * Math.pow(t, 0.85);
        return baseThickness * 0.5 * thickProfile;
    }

    _drawCatTail(ctx, w, h, a, bodyGrad, isFlashing) {
        const coat = a.coat;
        const dir = 1; // Строго направо
        const tWave = this.time * a.tailWagSpeed + a.tailPhase;

        const len = Math.max(w, h) * a.tailLength;
        const baseThickness = Math.max(8, h * a.tailThickness);

        // Корень хвоста справа сзади
        const p0 = {
            x: dir * w * 0.34,
            y: h * 0.22,
        };

        // Спокойная, выразительная дуга спиральки/вопросительного знака
        const p1 = {
            x: p0.x + dir * len * 0.55,
            y: p0.y + len * 0.06,
        };
        const p2 = {
            x: p0.x + dir * len * 0.96,
            y: p0.y - len * 0.42,
        };
        const p3 = {
            x: p0.x + dir * len * 0.72,
            y: p0.y - len * 0.88,
        };

        const geom = {
            p0,
            p1,
            p2,
            p3,
            tWave,
            waveAmp: a.tailWagAmp,
            curlAmp: 0.65 + 0.35 * Math.cos(tWave * 0.6),
            len,
        };

        const steps = 32;
        const spine = [];
        const leftPts = [];
        const rightPts = [];

        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const pt = this._getTailSpinePoint(t, geom);
            spine.push(pt);
        }

        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const pt = spine[i];
            const prev = spine[Math.max(0, i - 1)];
            const next = spine[Math.min(steps, i + 1)];

            const dx = next.x - prev.x;
            const dy = next.y - prev.y;
            const segLen = Math.hypot(dx, dy) || 1;
            const nx = -dy / segLen;
            const ny = dx / segLen;

            const halfW = this._getTailHalfWidth(t, baseThickness);

            leftPts.push({ x: pt.x + nx * halfW, y: pt.y + ny * halfW });
            rightPts.push({ x: pt.x - nx * halfW, y: pt.y - ny * halfW });
        }

        const tipPt = spine[steps];
        const preTipPt = spine[steps - 1];
        const tipAngle = Math.atan2(tipPt.y - preTipPt.y, tipPt.x - preTipPt.x);
        const tipRadius = this._getTailHalfWidth(1, baseThickness);

        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Замкнутый силуэт хвоста с полноценным полукруглым кончиком
        ctx.beginPath();
        ctx.moveTo(leftPts[0].x, leftPts[0].y);
        for (let i = 1; i < leftPts.length; i++) {
            ctx.lineTo(leftPts[i].x, leftPts[i].y);
        }
        ctx.arc(
            tipPt.x,
            tipPt.y,
            tipRadius,
            tipAngle - Math.PI / 2,
            tipAngle + Math.PI / 2,
            false,
        );
        for (let i = rightPts.length - 1; i >= 0; i--) {
            ctx.lineTo(rightPts[i].x, rightPts[i].y);
        }
        ctx.closePath();

        ctx.fillStyle = isFlashing ? "#FFFFFF" : bodyGrad;
        ctx.fill();

        if (!isFlashing) {
            ctx.save();
            ctx.clip();

            // Полоски поперёк текущей оси хвоста
            if (a.hasStripes) {
                ctx.strokeStyle = coat.stripe;
                ctx.lineWidth = Math.max(2.4, baseThickness * 0.24);
                ctx.globalAlpha = 0.75;

                for (const s of [0.24, 0.48, 0.72]) {
                    const idx = Math.min(
                        steps - 1,
                        Math.max(1, Math.round(s * steps)),
                    );
                    const cPt = spine[idx];
                    const nPt = spine[Math.min(steps, idx + 1)];
                    const pPt = spine[Math.max(0, idx - 1)];

                    const dx = nPt.x - pPt.x;
                    const dy = nPt.y - pPt.y;
                    const l = Math.hypot(dx, dy) || 1;
                    const nx = -dy / l;
                    const ny = dx / l;
                    const r = this._getTailHalfWidth(s, baseThickness) * 1.25;

                    ctx.beginPath();
                    ctx.moveTo(cPt.x - nx * r, cPt.y - ny * r);
                    ctx.lineTo(cPt.x + nx * r, cPt.y + ny * r);
                    ctx.stroke();
                }
                ctx.globalAlpha = 1;
            }

            // Светлый кончик хвоста
            if (a.hasTailTip) {
                ctx.fillStyle = coat.patch;
                ctx.beginPath();
                ctx.arc(tipPt.x, tipPt.y, tipRadius * 1.35, 0, Math.PI * 2);
                ctx.fill();
            }

            // Мягкий блик вдоль одной стороны
            ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
            ctx.lineWidth = Math.max(1.4, baseThickness * 0.14);
            ctx.beginPath();
            for (let i = 0; i < leftPts.length; i++) {
                if (i === 0) ctx.moveTo(leftPts[i].x, leftPts[i].y);
                else ctx.lineTo(leftPts[i].x, leftPts[i].y);
            }
            ctx.stroke();

            ctx.restore();
        }

        // Чёткая обводка хвоста
        ctx.strokeStyle = isFlashing ? "#CBD5E1" : coat.stroke;
        ctx.lineWidth = 2.2;
        ctx.stroke();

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
}
