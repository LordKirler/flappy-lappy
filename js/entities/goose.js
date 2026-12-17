import { CONFIG } from "../config.js";

export class Goose {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = CONFIG.GOOSE.WIDTH;
        this.height = CONFIG.GOOSE.HEIGHT;

        this.vy = 0;
        this.rotation = 0;

        // Плавная анимация полёта
        this.animTime = 0;
        this.wingPhase = 0; // непрерывная фаза взмаха (в радианах)
        this.flapBoost = 0; // импульс крыла и тела после прыжка (0..1)
        this.scaleX = 1;
        this.scaleY = 1;

        // Стрельба / плевок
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
        this.wingPhase = 0;
        this.flapBoost = 0;
        this.scaleX = 1;
        this.scaleY = 1;
        this.shootCooldown = 0;
        this.mouthOpenTimer = 0;
        this.recoil = 0;
    }

    flap() {
        this.vy = CONFIG.GOOSE.JUMP_FORCE;
        this.flapBoost = 1;
        this.wingPhase = 0.2; // сразу запускаем мощный взмах вниз
        // Лёгкое вытягивание вверх при толчке
        this.scaleX = 0.88;
        this.scaleY = 1.14;
    }

    canShoot() {
        return this.shootCooldown <= 0;
    }

    triggerShoot() {
        this.shootCooldown = CONFIG.GOOSE.SHOOT_COOLDOWN;
        this.mouthOpenTimer = 0.22;
        this.recoil = 1;
        return {
            x: this.x + this.width * 0.65,
            y: this.y - this.height * 0.16,
        };
    }

    update(dt) {
        this.animTime += dt;

        // Гравитация
        this.vy += CONFIG.GOOSE.GRAVITY * dt;
        if (this.vy > CONFIG.GOOSE.MAX_FALL_SPEED) {
            this.vy = CONFIG.GOOSE.MAX_FALL_SPEED;
        }
        this.y += this.vy * dt;

        // Плавный наклон корпуса в зависимости от скорости
        const targetRotation = Math.max(-0.48, Math.min(1.05, this.vy / 580));
        this.rotation +=
            (targetRotation - this.rotation) * Math.min(1, dt * 11);

        // Затухание импульса взмаха и отдачи
        if (this.flapBoost > 0) {
            this.flapBoost = Math.max(0, this.flapBoost - dt * 3.8);
        }
        if (this.recoil > 0) {
            this.recoil = Math.max(0, this.recoil - dt * 6);
        }

        // Непрерывный взмах крыла: быстрее при прыжке, спокойнее при падении
        const flapSpeed = 10 + this.flapBoost * 16 + (this.vy < 0 ? 4 : 0);
        this.wingPhase += dt * flapSpeed;

        // Плавный возврат масштаба (squash & stretch)
        const fallStretch = Math.min(0.08, Math.max(0, this.vy / 4500));
        const targetScaleX = 1 - fallStretch;
        const targetScaleY = 1 + fallStretch;
        const spring = Math.min(1, dt * 14);
        this.scaleX += (targetScaleX - this.scaleX) * spring;
        this.scaleY += (targetScaleY - this.scaleY) * spring;

        // Кулдаун плевка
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

        // Вспомогательные значения анимации
        const wingSin = Math.sin(this.wingPhase);
        const wingAngle = -0.35 + wingSin * (0.52 + this.flapBoost * 0.35);
        const tailWag = Math.sin(this.animTime * 9) * 0.08 - this.vy / 2500;
        const headBob = Math.sin(this.wingPhase - 0.8) * h * 0.025;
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

        // 1. ДАЛЬНЕЕ КРЫЛО (немного темнее, даёт объём)
        ctx.save();
        ctx.translate(-w * 0.02, -h * 0.06);
        ctx.rotate(wingAngle * 0.85 - 0.25);
        this._drawWing(ctx, w * 0.48, h * 0.28, "#CBD5E1", "#94A3B8");
        ctx.restore();

        // 2. ЛАПКИ (поджаты назад в полёте)
        ctx.save();
        ctx.translate(-w * 0.26, h * 0.24);
        ctx.rotate(0.2 + Math.sin(this.animTime * 11) * 0.06);
        ctx.fillStyle = "#EA580C";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-w * 0.16, h * 0.08);
        ctx.lineTo(-w * 0.11, h * 0.14);
        ctx.lineTo(-w * 0.04, h * 0.08);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // 3. ХВОСТ
        ctx.save();
        ctx.translate(-w * 0.36, -h * 0.04);
        ctx.rotate(tailWag);
        ctx.fillStyle = "#F1F5F9";
        ctx.beginPath();
        ctx.moveTo(0, -h * 0.08);
        ctx.quadraticCurveTo(-w * 0.22, -h * 0.2, -w * 0.2, -h * 0.02);
        ctx.quadraticCurveTo(-w * 0.26, h * 0.08, -w * 0.08, h * 0.1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // 4. КОРПУС + ШЕЯ + ГОЛОВА (единый плавный силуэт)
        const bodyGrad = ctx.createLinearGradient(0, -h * 0.45, 0, h * 0.42);
        bodyGrad.addColorStop(0, "#FFFFFF");
        bodyGrad.addColorStop(0.68, "#F8FAFC");
        bodyGrad.addColorStop(1, "#CBD5E1");

        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        // Начинаем со спины
        ctx.moveTo(-w * 0.38, -h * 0.04);
        // Спина и основание шеи
        ctx.bezierCurveTo(
            -w * 0.32,
            -h * 0.36,
            w * 0.04,
            -h * 0.38,
            w * 0.18,
            -h * 0.18,
        );
        // Плавный переход к затылку
        ctx.bezierCurveTo(
            w * 0.25 + recoilX,
            -h * 0.36 + headBob,
            w * 0.24 + recoilX,
            -h * 0.44 + headBob,
            w * 0.38 + recoilX,
            -h * 0.42 + headBob,
        );
        // Лоб и передняя часть головы
        ctx.bezierCurveTo(
            w * 0.52 + recoilX,
            -h * 0.41 + headBob,
            w * 0.54 + recoilX,
            -h * 0.24 + headBob,
            w * 0.48 + recoilX,
            -h * 0.12 + headBob,
        );
        // Передняя часть шеи и грудь
        ctx.bezierCurveTo(
            w * 0.42 + recoilX * 0.4,
            h * 0.06,
            w * 0.32,
            h * 0.34,
            w * 0.02,
            h * 0.36,
        );
        // Живот к хвосту
        ctx.bezierCurveTo(
            -w * 0.26,
            h * 0.36,
            -w * 0.42,
            h * 0.16,
            -w * 0.38,
            -h * 0.04,
        );
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Мягкий блик на макушке
        ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
        ctx.beginPath();
        ctx.ellipse(
            w * 0.34 + recoilX,
            -h * 0.35 + headBob,
            w * 0.09,
            h * 0.035,
            -0.2,
            0,
            Math.PI * 2,
        );
        ctx.fill();

        // 5. КЛЮВ (две половинки + язык при плевке)
        const beakX = w * 0.48 + recoilX;
        const beakY = -h * 0.22 + headBob;
        const openAngle = mouthOpen * 0.5;

        // Внутренняя часть рта и язык (видны только при открытии)
        if (mouthOpen > 0.08) {
            ctx.fillStyle = "#991B1B";
            ctx.beginPath();
            ctx.moveTo(beakX, beakY - h * 0.02);
            ctx.lineTo(beakX + w * 0.18, beakY - openAngle * h * 0.12);
            ctx.lineTo(
                beakX + w * 0.16,
                beakY + h * 0.06 + openAngle * h * 0.14,
            );
            ctx.lineTo(beakX, beakY + h * 0.06);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = "#FB7185";
            ctx.beginPath();
            ctx.ellipse(
                beakX + w * 0.09,
                beakY + h * 0.03 + openAngle * h * 0.05,
                w * 0.055,
                h * 0.028,
                0.25,
                0,
                Math.PI * 2,
            );
            ctx.fill();
        }

        // Верхняя часть клюва
        ctx.save();
        ctx.translate(beakX, beakY - h * 0.02);
        ctx.rotate(-openAngle);
        const beakGrad = ctx.createLinearGradient(
            0,
            -h * 0.06,
            w * 0.28,
            h * 0.05,
        );
        beakGrad.addColorStop(0, "#FB923C");
        beakGrad.addColorStop(1, "#EA580C");
        ctx.fillStyle = beakGrad;
        ctx.beginPath();
        ctx.moveTo(0, -h * 0.05);
        ctx.quadraticCurveTo(w * 0.2, -h * 0.08, w * 0.28, 0);
        ctx.quadraticCurveTo(w * 0.18, h * 0.04, 0, h * 0.02);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Ноздря
        ctx.fillStyle = "#7C2D12";
        ctx.beginPath();
        ctx.ellipse(
            w * 0.09,
            -h * 0.02,
            w * 0.018,
            h * 0.01,
            0.2,
            0,
            Math.PI * 2,
        );
        ctx.fill();
        ctx.restore();

        // Нижняя часть клюва
        ctx.save();
        ctx.translate(beakX, beakY + h * 0.02);
        ctx.rotate(openAngle * 0.9);
        ctx.fillStyle = "#EA580C";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(w * 0.16, h * 0.01, w * 0.22, h * 0.04);
        ctx.quadraticCurveTo(w * 0.14, h * 0.09, 0, h * 0.06);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // 6. ГЛАЗ, БРОВЬ И РУМЯНЕЦ
        const eyeX = w * 0.39 + recoilX;
        const eyeY = -h * 0.28 + headBob;

        // Румянец на щеке
        ctx.fillStyle = "rgba(251, 113, 133, 0.35)";
        ctx.beginPath();
        ctx.ellipse(
            eyeX + w * 0.02,
            eyeY + h * 0.08,
            w * 0.045,
            h * 0.025,
            0,
            0,
            Math.PI * 2,
        );
        ctx.fill();

        // Глаз (чуть прищуривается при плевке)
        if (mouthOpen > 0.35) {
            ctx.beginPath();
            ctx.moveTo(eyeX - w * 0.035, eyeY - h * 0.02);
            ctx.lineTo(eyeX + w * 0.03, eyeY);
            ctx.lineTo(eyeX - w * 0.035, eyeY + h * 0.025);
            ctx.stroke();
        } else {
            ctx.fillStyle = "#0F172A";
            ctx.beginPath();
            ctx.arc(eyeX, eyeY, Math.max(2.6, w * 0.042), 0, Math.PI * 2);
            ctx.fill();

            // Блик
            ctx.fillStyle = "#FFFFFF";
            ctx.beginPath();
            ctx.arc(
                eyeX + w * 0.014,
                eyeY - h * 0.016,
                Math.max(1.1, w * 0.016),
                0,
                Math.PI * 2,
            );
            ctx.fill();
        }

        // Выразительная гусиная бровь
        ctx.beginPath();
        ctx.moveTo(
            eyeX - w * 0.045,
            eyeY - h * 0.06 - this.flapBoost * h * 0.015,
        );
        ctx.lineTo(eyeX + w * 0.035, eyeY - h * 0.045);
        ctx.stroke();

        // 7. БЛИЖНЕЕ КРЫЛО (детализированное, с перьями)
        ctx.save();
        ctx.translate(-w * 0.06, h * 0.02);
        ctx.rotate(wingAngle);
        this._drawWing(ctx, w * 0.54, h * 0.32, "#FFFFFF", "#CBD5E1");
        ctx.restore();

        ctx.restore();
    }

    _drawWing(ctx, length, thickness, topColor, bottomColor) {
        const grad = ctx.createLinearGradient(
            0,
            -thickness * 0.6,
            -length * 0.6,
            thickness * 0.8,
        );
        grad.addColorStop(0, topColor);
        grad.addColorStop(1, bottomColor);

        ctx.fillStyle = grad;
        ctx.beginPath();
        // Верхняя кромка крыла
        ctx.moveTo(length * 0.14, -thickness * 0.1);
        ctx.bezierCurveTo(
            length * 0.1,
            -thickness * 0.65,
            -length * 0.45,
            -thickness * 0.65,
            -length * 0.9,
            -thickness * 0.15,
        );
        // Маховые перья (три мягких фестона)
        ctx.quadraticCurveTo(
            -length * 0.96,
            thickness * 0.15,
            -length * 0.72,
            thickness * 0.2,
        );
        ctx.quadraticCurveTo(
            -length * 0.7,
            thickness * 0.46,
            -length * 0.46,
            thickness * 0.36,
        );
        ctx.quadraticCurveTo(
            -length * 0.38,
            thickness * 0.6,
            -length * 0.14,
            thickness * 0.42,
        );
        ctx.quadraticCurveTo(
            length * 0.1,
            thickness * 0.36,
            length * 0.14,
            -thickness * 0.1,
        );
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Лёгкая внутренняя линия перьев для глубины
        ctx.save();
        ctx.strokeStyle = "rgba(100, 116, 139, 0.55)";
        ctx.lineWidth = Math.max(1.2, ctx.lineWidth * 0.6);
        ctx.beginPath();
        ctx.moveTo(-length * 0.15, -thickness * 0.05);
        ctx.quadraticCurveTo(
            -length * 0.35,
            thickness * 0.12,
            -length * 0.62,
            thickness * 0.12,
        );
        ctx.stroke();
        ctx.restore();
    }
}
