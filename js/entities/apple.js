import { CONFIG } from "../config.js";

export class Apple {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = CONFIG.APPLE.RADIUS;
        this.speed = CONFIG.APPLE.SPEED;
        this.rotation = 0;
        this.active = true;
    }

    update(dt) {
        this.x += this.speed * dt;
        this.rotation += dt * 10;
    }

    isOffScreen(canvasWidth) {
        return !this.active || this.x - this.radius > canvasWidth + 20;
    }

    getHitbox() {
        return {
            x: this.x - this.radius,
            y: this.y - this.radius,
            width: this.radius * 2,
            height: this.radius * 2,
        };
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);

        // Яблоко
        ctx.fillStyle = "#EF4444";
        ctx.strokeStyle = "#7F1D1D";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        //vvv
        // Блик
        ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
        ctx.beginPath();
        ctx.arc(
            -this.radius * 0.3,
            -this.radius * 0.3,
            this.radius * 0.28,
            0,
            Math.PI * 2,
        );
        ctx.fill();

        // Черенок
        ctx.strokeStyle = "#78350F";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -this.radius + 1);
        ctx.lineTo(2, -this.radius - 6);
        ctx.stroke();

        // Листик
        ctx.fillStyle = "#22C55E";
        ctx.beginPath();
        ctx.ellipse(5, -this.radius - 3, 5, 2.5, -0.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}
