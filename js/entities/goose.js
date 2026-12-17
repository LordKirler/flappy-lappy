import { CONFIG } from "../config.js";

export class Goose {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = CONFIG.GOOSE.WIDTH;
        this.height = CONFIG.GOOSE.HEIGHT;

        this.vy = 0;
        this.rotation = 0;
        this.wingTimer = 0;
        this.wingFrame = 0; // 0: вниз, 1: ровно, 2: вверх

        this.shootCooldown = 0;
        this.mouthOpenTimer = 0;
    }

    reset(x, y) {
        this.x = x;
        this.y = y;
        this.vy = 0;
        this.rotation = 0;
        this.shootCooldown = 0;
        this.mouthOpenTimer = 0;
    }

    flap() {
        this.vy = CONFIG.GOOSE.JUMP_FORCE;
        this.wingFrame = 0;
    }

    canShoot() {
        return this.shootCooldown <= 0;
    }

    triggerShoot() {
        this.shootCooldown = CONFIG.GOOSE.SHOOT_COOLDOWN;
        this.mouthOpenTimer = 0.2;
        return {
            x: this.x + this.width * 0.6,
            y: this.y - this.height * 0.1,
        };
    }

    update(dt) {
        // Гравитация
        this.vy += CONFIG.GOOSE.GRAVITY * dt;
        if (this.vy > CONFIG.GOOSE.MAX_FALL_SPEED) {
            this.vy = CONFIG.GOOSE.MAX_FALL_SPEED;
        }
        this.y += this.vy * dt;

        // Плавный наклон корпуса
        const targetRotation = Math.max(-0.45, Math.min(1.1, this.vy / 600));
        this.rotation +=
            (targetRotation - this.rotation) * Math.min(1, dt * 10);

        // Анимация крыла
        this.wingTimer += dt;
        if (this.wingTimer >= 0.09) {
            this.wingTimer = 0;
            this.wingFrame = (this.wingFrame + 1) % 3;
        }

        // Кулдаун плевка
        if (this.shootCooldown > 0) this.shootCooldown -= dt;
        if (this.mouthOpenTimer > 0) this.mouthOpenTimer -= dt;
    }

    getHitbox() {
        // Хитбокс чуть меньше спрайта, чтобы игра ощущалась честной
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
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);

        // Тело гуся
        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = "#1E293B";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(
            0,
            0,
            this.width * 0.45,
            this.height * 0.38,
            0,
            0,
            Math.PI * 2,
        );
        ctx.fill();
        ctx.stroke();

        // Шея и голова
        ctx.beginPath();
        ctx.ellipse(
            this.width * 0.32,
            -this.height * 0.2,
            this.width * 0.2,
            this.height * 0.22,
            0.2,
            0,
            Math.PI * 2,
        );
        ctx.fill();
        ctx.stroke();

        // Крыло
        const wingOffsets = [6, 0, -8];
        const wingY = wingOffsets[this.wingFrame];
        ctx.fillStyle = "#E2E8F0";
        ctx.beginPath();
        ctx.ellipse(
            -4,
            wingY,
            this.width * 0.26,
            this.height * 0.16,
            -0.2,
            0,
            Math.PI * 2,
        );
        ctx.fill();
        ctx.stroke();

        // Клюв (открывается при плевке яблоком)
        ctx.fillStyle = "#F97316";
        ctx.beginPath();
        const beakOpen = this.mouthOpenTimer > 0 ? 5 : 0;
        ctx.moveTo(this.width * 0.48, -this.height * 0.24);
        ctx.lineTo(this.width * 0.72, -this.height * 0.18 - beakOpen);
        ctx.lineTo(this.width * 0.48, -this.height * 0.12 + beakOpen);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Глаз
        ctx.fillStyle = "#0F172A";
        ctx.beginPath();
        ctx.arc(this.width * 0.38, -this.height * 0.25, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}
