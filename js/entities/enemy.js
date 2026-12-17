import { CONFIG } from "../config.js";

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
        this.rotation = 0;
        this.active = true;
        this.hitFlash = 0;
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
            this.rotation += dt * 1.8;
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
        return !this.active || this.x + this.width < -30;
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
        ctx.rotate(this.rotation);

        if (this.type === "cat") {
            this._drawCat(ctx);
        } else {
            this._drawBread(ctx);
        }

        ctx.restore();
    }

    _drawCat(ctx) {
        const w = this.width;
        const h = this.height;
        ctx.fillStyle = this.hitFlash > 0 ? "#FFFFFF" : "#F59E0B";
        ctx.strokeStyle = "#451A03";
        ctx.lineWidth = 2.5;

        // Ушки
        ctx.beginPath();
        ctx.moveTo(-w * 0.35, -h * 0.25);
        ctx.lineTo(-w * 0.22, -h * 0.55);
        ctx.lineTo(-w * 0.05, -h * 0.32);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(w * 0.05, -h * 0.32);
        ctx.lineTo(w * 0.22, -h * 0.55);
        ctx.lineTo(w * 0.35, -h * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Голова кота
        ctx.beginPath();
        ctx.ellipse(0, 0, w * 0.45, h * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Мордочка (сердитые глаза)
        ctx.fillStyle = "#0F172A";
        ctx.beginPath();
        ctx.arc(-w * 0.16, -h * 0.06, 3.5, 0, Math.PI * 2);
        ctx.arc(w * 0.12, -h * 0.06, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Нос
        ctx.fillStyle = "#EC4899";
        ctx.beginPath();
        ctx.arc(-w * 0.02, h * 0.06, 3, 0, Math.PI * 2);
        ctx.fill();

        // Усы
        ctx.strokeStyle = "#451A03";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-w * 0.18, h * 0.06);
        ctx.lineTo(-w * 0.45, h * 0.0);
        ctx.moveTo(-w * 0.18, h * 0.12);
        ctx.lineTo(-w * 0.45, h * 0.16);
        ctx.moveTo(w * 0.14, h * 0.06);
        ctx.lineTo(w * 0.42, h * 0.0);
        ctx.moveTo(w * 0.14, h * 0.12);
        ctx.lineTo(w * 0.42, h * 0.16);
        ctx.stroke();
    }

    _drawBread(ctx) {
        const w = this.width;
        const h = this.height;
        ctx.fillStyle = this.hitFlash > 0 ? "#FFFFFF" : "#D97706";
        ctx.strokeStyle = "#78350F";
        ctx.lineWidth = 2.5;

        // Батон хлеба
        ctx.beginPath();
        ctx.roundRect(-w * 0.48, -h * 0.34, w * 0.96, h * 0.68, h * 0.3);
        ctx.fill();
        ctx.stroke();

        // Надрезы на батоне
        ctx.strokeStyle = "#FDE68A";
        ctx.lineWidth = 3;
        for (let i = -1; i <= 1; i++) {
            ctx.beginPath();
            ctx.moveTo(i * w * 0.2 - 5, -h * 0.22);
            ctx.lineTo(i * w * 0.2 + 5, h * 0.18);
            ctx.stroke();
        }
    }
}
