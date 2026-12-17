import { CONFIG } from "../config.js";

export class Pipe {
    constructor(x, gapY, canvasHeight) {
        this.x = x;
        this.gapY = gapY;
        this.canvasHeight = canvasHeight;
        this.width = CONFIG.PIPE.WIDTH;
        this.gap = CONFIG.PIPE.GAP;
        this.passed = false;
    }

    update(dt, speed) {
        this.x -= speed * dt;
    }

    isOffScreen() {
        return this.x + this.width < -10;
    }

    getTopRect() {
        return {
            x: this.x,
            y: 0,
            width: this.width,
            height: Math.max(0, this.gapY - this.gap / 2),
        };
    }

    getBottomRect() {
        const top = this.gapY + this.gap / 2;
        return {
            x: this.x,
            y: top,
            width: this.width,
            height: Math.max(0, this.canvasHeight - top),
        };
    }

    draw(ctx) {
        const topRect = this.getTopRect();
        const bottomRect = this.getBottomRect();
        const capHeight = 26;
        const capOverhang = 6;

        ctx.fillStyle = "#22C55E";
        ctx.strokeStyle = "#14532D";
        ctx.lineWidth = 3;

        // Верхняя труба
        ctx.fillRect(topRect.x, topRect.y, topRect.width, topRect.height);
        ctx.strokeRect(topRect.x, topRect.y, topRect.width, topRect.height);
        ctx.fillRect(
            topRect.x - capOverhang,
            topRect.height - capHeight,
            topRect.width + capOverhang * 2,
            capHeight,
        );
        ctx.strokeRect(
            topRect.x - capOverhang,
            topRect.height - capHeight,
            topRect.width + capOverhang * 2,
            capHeight,
        );

        // Нижняя труба
        ctx.fillRect(
            bottomRect.x,
            bottomRect.y,
            bottomRect.width,
            bottomRect.height,
        );
        ctx.strokeRect(
            bottomRect.x,
            bottomRect.y,
            bottomRect.width,
            bottomRect.height,
        );
        ctx.fillRect(
            bottomRect.x - capOverhang,
            bottomRect.y,
            bottomRect.width + capOverhang * 2,
            capHeight,
        );
        ctx.strokeRect(
            bottomRect.x - capOverhang,
            bottomRect.y,
            bottomRect.width + capOverhang * 2,
            capHeight,
        );
    }
}
