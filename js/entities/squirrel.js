import { CONFIG } from "../config.js";

const PLAYER_CONFIG = CONFIG.SQUIRREL ?? CONFIG.GOOSE;

export class Squirrel {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = PLAYER_CONFIG.WIDTH;
        this.height = PLAYER_CONFIG.HEIGHT;

        this.vy = 0;
        this.rotation = 0;

        // Плавная анимация полёта / прыжка
        this.animTime = 0;
        this.pawPhase = 0; // непрерывная фаза движения лапок (в радианах)
        this.flapBoost = 0; // импульс после прыжка (0..1)
        this.scaleX = 1;
        this.scaleY = 1;

        // Стрельба / плевок (например, жёлудем)
        this.shootCooldown = 0;
        this.mouthOpenTimer = 0;
        this.recoil = 0; // отдача головы при выстреле
    }

    reset(x, y) {
        this.x = x;
        this.y = y;
        this.vy = 0;
        this.rotation = 0;
        this.animTime = 0;
        this.pawPhase = 0;
        this.flapBoost = 0;
        this.scaleX = 1;
        this.scaleY = 1;
        this.shootCooldown = 0;
        this.mouthOpenTimer = 0;
        this.recoil = 0;
    }

    flap() {
        this.vy = PLAYER_CONFIG.JUMP_FORCE;
        this.flapBoost = 1;
        this.pawPhase = 0.25;
        // Лёгкое вытягивание вверх при толчке
        this.scaleX = 0.88;
        this.scaleY = 1.14;
    }

    dive() {
        const diveForce =
            PLAYER_CONFIG.DIVE_FORCE ??
            Math.max(
                Math.abs(PLAYER_CONFIG.JUMP_FORCE) * 1.05,
                PLAYER_CONFIG.MAX_FALL_SPEED * 0.85,
            );
        this.vy = Math.min(
            PLAYER_CONFIG.MAX_FALL_SPEED,
            Math.max(this.vy, diveForce),
        );
        this.flapBoost = 0.65;
        this.pawPhase = 0.25;
        // Лёгкое вытягивание вниз при нырке
        this.scaleX = 0.9;
        this.scaleY = 1.12;
    }

    canShoot() {
        return this.shootCooldown <= 0;
    }

    triggerShoot() {
        this.shootCooldown = PLAYER_CONFIG.SHOOT_COOLDOWN;
        this.mouthOpenTimer = 0.22;
        this.recoil = 1;
        return {
            x: this.x + this.width * 0.56,
            y: this.y - this.height * 0.14,
        };
    }

    update(dt) {
        this.animTime += dt;

        // Гравитация
        this.vy += PLAYER_CONFIG.GRAVITY * dt;
        if (this.vy > PLAYER_CONFIG.MAX_FALL_SPEED) {
            this.vy = PLAYER_CONFIG.MAX_FALL_SPEED;
        }
        this.y += this.vy * dt;

        // Плавный наклон корпуса в зависимости от скорости
        const targetRotation = Math.max(-0.48, Math.min(1.05, this.vy / 580));
        this.rotation +=
            (targetRotation - this.rotation) * Math.min(1, dt * 11);

        // Затухание импульса и отдачи
        if (this.flapBoost > 0) {
            this.flapBoost = Math.max(0, this.flapBoost - dt * 3.8);
        }
        if (this.recoil > 0) {
            this.recoil = Math.max(0, this.recoil - dt * 6);
        }

        // Анимация лапок и хвоста
        const moveSpeed = 10 + this.flapBoost * 15 + (this.vy < 0 ? 4 : 0);
        this.pawPhase += dt * moveSpeed;

        // Плавный возврат масштаба (squash & stretch)
        const fallStretch = Math.min(0.08, Math.max(0, this.vy / 4500));
        const targetScaleX = 1 - fallStretch;
        const targetScaleY = 1 + fallStretch;
        const spring = Math.min(1, dt * 14);
        this.scaleX += (targetScaleX - this.scaleX) * spring;
        this.scaleY += (targetScaleY - this.scaleY) * spring;

        // Кулдаун выстрела
        if (this.shootCooldown > 0) this.shootCooldown -= dt;
        if (this.mouthOpenTimer > 0) this.mouthOpenTimer -= dt;
    }

    getHitbox() {
        const padX = this.width * 0.18;
        const padY = this.height * 0.2;
        return {
            x: this.x - this.width / 2 + padX,
            y: this.y - this.height / 2 + padY,
            width: this.width - padX * 2,
            height: this.height - padY * 2,
        };
    }

    draw(ctx) {
        const w = this.width;
        const h = this.height;

        const pawSin = Math.sin(this.pawPhase);
        const tailWave =
            Math.sin(this.animTime * 7.5) * 0.12 -
            this.flapBoost * 0.22 -
            this.vy / 2800;
        const headBob = Math.sin(this.pawPhase - 0.7) * h * 0.022;
        const recoilX = -this.recoil * w * 0.08;
        const mouthOpen =
            this.mouthOpenTimer > 0
                ? Math.sin((this.mouthOpenTimer / 0.22) * Math.PI)
                : 0;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.scale(this.scaleX, this.scaleY);

        const outline = "#1E293B";
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.strokeStyle = outline;
        ctx.lineWidth = Math.max(2, Math.min(3, w * 0.04));

        // 1. ПУШИСТЫЙ ХВОСТ (за спиной, объёмный)
        ctx.save();
        ctx.translate(-w * 0.22, -h * 0.04);
        ctx.rotate(tailWave);
        this._drawTail(ctx, w, h);
        ctx.restore();

        // 2. ДАЛЬНЯЯ ЗАДНЯЯ ЛАПКА
        ctx.save();
        ctx.translate(-w * 0.18, h * 0.22);
        ctx.rotate(-0.35 + pawSin * 0.25);
        this._drawPaw(ctx, w * 0.18, h * 0.11, "#9A3412");
        ctx.restore();

        // 3. ДАЛЬНЕЕ УШКО (с кисточкой)
        ctx.save();
        ctx.translate(w * 0.16 + recoilX, -h * 0.34 + headBob);
        ctx.rotate(-0.22 - this.flapBoost * 0.08);
        this._drawEar(ctx, w, h, true);
        ctx.restore();

        // 4. КОРПУС И ГОЛОВА
        const furGrad = ctx.createLinearGradient(0, -h * 0.45, 0, h * 0.42);
        furGrad.addColorStop(0, "#F97316");
        furGrad.addColorStop(0.65, "#EA580C");
        furGrad.addColorStop(1, "#C2410C");

        ctx.fillStyle = furGrad;
        ctx.beginPath();
        // Спина от хвоста к голове
        ctx.moveTo(-w * 0.34, h * 0.04);
        ctx.bezierCurveTo(
            -w * 0.34,
            -h * 0.24,
            -w * 0.06,
            -h * 0.3,
            w * 0.12 + recoilX * 0.5,
            -h * 0.22 + headBob * 0.5,
        );
        // Голова
        ctx.bezierCurveTo(
            w * 0.16 + recoilX,
            -h * 0.44 + headBob,
            w * 0.46 + recoilX,
            -h * 0.44 + headBob,
            w * 0.5 + recoilX,
            -h * 0.22 + headBob,
        );
        // Мордочка
        ctx.bezierCurveTo(
            w * 0.58 + recoilX,
            -h * 0.16 + headBob,
            w * 0.56 + recoilX,
            -h * 0.02 + headBob,
            w * 0.42 + recoilX,
            h * 0.02 + headBob,
        );
        // Грудь и живот
        ctx.bezierCurveTo(
            w * 0.34,
            h * 0.32,
            w * 0.04,
            h * 0.38,
            -w * 0.24,
            h * 0.31,
        );
        ctx.bezierCurveTo(
            -w * 0.36,
            h * 0.25,
            -w * 0.36,
            h * 0.12,
            -w * 0.34,
            h * 0.04,
        );
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Светлое брюшко и грудка
        ctx.save();
        ctx.fillStyle = "#FEF3C7";
        ctx.beginPath();
        ctx.ellipse(
            w * 0.14 + recoilX * 0.25,
            h * 0.16,
            w * 0.2,
            h * 0.15,
            -0.25,
            0,
            Math.PI * 2,
        );
        ctx.fill();
        ctx.restore();

        // Блик на макушке
        ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
        ctx.beginPath();
        ctx.ellipse(
            w * 0.3 + recoilX,
            -h * 0.35 + headBob,
            w * 0.1,
            h * 0.035,
            -0.12,
            0,
            Math.PI * 2,
        );
        ctx.fill();

        // 5. БЛИЖНЕЕ УШКО (с кисточкой)
        ctx.save();
        ctx.translate(w * 0.28 + recoilX, -h * 0.36 + headBob);
        ctx.rotate(0.14 + this.flapBoost * 0.1);
        this._drawEar(ctx, w, h, false);
        ctx.restore();

        // 6. РОТ И ЯЗЫК (при выстреле)
        const mouthX = w * 0.45 + recoilX;
        const mouthY = -h * 0.08 + headBob;
        const openAmt = mouthOpen * 0.9;

        if (mouthOpen > 0.08) {
            ctx.fillStyle = "#7F1D1D";
            ctx.beginPath();
            ctx.ellipse(
                mouthX + w * 0.04,
                mouthY + openAmt * h * 0.03,
                w * 0.075,
                h * (0.03 + openAmt * 0.055),
                0.1,
                0,
                Math.PI * 2,
            );
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#FB7185";
            ctx.beginPath();
            ctx.ellipse(
                mouthX + w * 0.04,
                mouthY + h * 0.02 + openAmt * h * 0.03,
                w * 0.045,
                h * 0.025,
                0.1,
                0,
                Math.PI * 2,
            );
            ctx.fill();
        } else {
            // Улыбка белки
            ctx.beginPath();
            ctx.moveTo(mouthX - w * 0.02, mouthY);
            ctx.quadraticCurveTo(
                mouthX + w * 0.04,
                mouthY + h * 0.03,
                mouthX + w * 0.09,
                mouthY - h * 0.01,
            );
            ctx.stroke();
        }

        // Носик
        ctx.fillStyle = "#1E293B";
        ctx.beginPath();
        ctx.ellipse(
            w * 0.54 + recoilX,
            -h * 0.15 + headBob,
            w * 0.042,
            h * 0.032,
            0.1,
            0,
            Math.PI * 2,
        );
        ctx.fill();

        // Усики
        ctx.save();
        ctx.strokeStyle = "rgba(30, 41, 59, 0.75)";
        ctx.lineWidth = Math.max(1.2, ctx.lineWidth * 0.55);
        for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(w * 0.48 + recoilX, -h * 0.11 + headBob);
            ctx.lineTo(
                w * 0.62 + recoilX,
                -h * 0.11 + headBob + dir * h * 0.045,
            );
            ctx.stroke();
        }
        ctx.restore();

        // 7. ГЛАЗ, БРОВЬ И РУМЯНЕЦ
        const eyeX = w * 0.37 + recoilX;
        const eyeY = -h * 0.23 + headBob;

        ctx.fillStyle = "rgba(251, 113, 133, 0.35)";
        ctx.beginPath();
        ctx.ellipse(
            eyeX + w * 0.03,
            eyeY + h * 0.09,
            w * 0.05,
            h * 0.026,
            0,
            0,
            Math.PI * 2,
        );
        ctx.fill();

        if (mouthOpen > 0.35) {
            ctx.beginPath();
            ctx.moveTo(eyeX - w * 0.035, eyeY - h * 0.02);
            ctx.lineTo(eyeX + w * 0.03, eyeY);
            ctx.lineTo(eyeX - w * 0.035, eyeY + h * 0.025);
            ctx.stroke();
        } else {
            ctx.fillStyle = "#0F172A";
            ctx.beginPath();
            ctx.arc(eyeX, eyeY, Math.max(3, w * 0.052), 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#FFFFFF";
            ctx.beginPath();
            ctx.arc(
                eyeX + w * 0.018,
                eyeY - h * 0.02,
                Math.max(1.2, w * 0.02),
                0,
                Math.PI * 2,
            );
            ctx.fill();
        }

        // Бровь
        ctx.beginPath();
        ctx.moveTo(
            eyeX - w * 0.05,
            eyeY - h * 0.075 - this.flapBoost * h * 0.015,
        );
        ctx.lineTo(eyeX + w * 0.045, eyeY - h * 0.06);
        ctx.stroke();

        // 8. ПЕРЕДНЯЯ ЛАПКА (двигается при прыжке и отдаче)
        ctx.save();
        ctx.translate(w * 0.25 + recoilX * 0.5, h * 0.12);
        ctx.rotate(0.45 - pawSin * 0.45 - this.recoil * 0.35);
        this._drawPaw(ctx, w * 0.18, h * 0.1, "#F97316");
        ctx.restore();

        // 9. БЛИЖНЯЯ ЗАДНЯЯ ЛАПКА
        ctx.save();
        ctx.translate(-w * 0.12, h * 0.26);
        ctx.rotate(-0.2 - pawSin * 0.35);
        this._drawPaw(ctx, w * 0.22, h * 0.13, "#EA580C");
        ctx.restore();

        ctx.restore();
    }

    _drawTail(ctx, w, h) {
        const tailGrad = ctx.createLinearGradient(
            0,
            h * 0.2,
            -w * 0.45,
            -h * 0.55,
        );
        tailGrad.addColorStop(0, "#C2410C");
        tailGrad.addColorStop(0.55, "#F97316");
        tailGrad.addColorStop(1, "#FDBA74");

        ctx.fillStyle = tailGrad;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.16);
        ctx.bezierCurveTo(
            -w * 0.32,
            h * 0.26,
            -w * 0.56,
            -h * 0.06,
            -w * 0.42,
            -h * 0.38,
        );
        ctx.bezierCurveTo(
            -w * 0.3,
            -h * 0.64,
            w * 0.06,
            -h * 0.64,
            w * 0.1,
            -h * 0.34,
        );
        ctx.bezierCurveTo(
            w * 0.12,
            -h * 0.12,
            -w * 0.02,
            h * 0.04,
            0,
            h * 0.16,
        );
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Светлый акцент на кончике хвоста
        ctx.fillStyle = "rgba(254, 243, 199, 0.55)";
        ctx.beginPath();
        ctx.ellipse(
            -w * 0.22,
            -h * 0.42,
            w * 0.11,
            h * 0.08,
            -0.5,
            0,
            Math.PI * 2,
        );
        ctx.fill();
    }

    _drawEar(ctx, w, h, isBack) {
        ctx.fillStyle = isBack ? "#C2410C" : "#F97316";
        ctx.beginPath();
        ctx.moveTo(-w * 0.05, h * 0.04);
        ctx.quadraticCurveTo(-w * 0.04, -h * 0.14, w * 0.02, -h * 0.18);
        ctx.quadraticCurveTo(w * 0.08, -h * 0.12, w * 0.06, h * 0.04);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Кисточка
        ctx.fillStyle = "#7C2D12";
        ctx.beginPath();
        ctx.ellipse(
            w * 0.02,
            -h * 0.19,
            w * 0.026,
            h * 0.042,
            0.15,
            0,
            Math.PI * 2,
        );
        ctx.fill();
    }

    _drawPaw(ctx, length, thickness, color) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(
            length * 0.45,
            0,
            length * 0.55,
            thickness * 0.5,
            0,
            0,
            Math.PI * 2,
        );
        ctx.fill();
        ctx.stroke();
    }
}
