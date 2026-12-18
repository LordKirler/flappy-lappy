import { CONFIG } from "../config.js";

const WALL_THEMES = [
    {
        id: "monolith",
        bodyDark: "#1E293B",
        bodyLight: "#334155",
        trim: "#F59E0B",
        glow: "rgba(245, 158, 11, 0.35)",
        border: "#0F172A",
        accent: "#FDE68A",
    },
    {
        id: "reactor",
        bodyDark: "#0F172A",
        bodyLight: "#1E3A5F",
        trim: "#22D3EE",
        glow: "rgba(34, 211, 238, 0.35)",
        border: "#082F49",
        accent: "#A5F3FC",
    },
    {
        id: "hazard",
        bodyDark: "#27272A",
        bodyLight: "#3F3F46",
        trim: "#FB7185",
        glow: "rgba(251, 113, 133, 0.32)",
        border: "#18181B",
        accent: "#FECDD3",
    },
];

export class Pipe {
    constructor(x, gapY, canvasHeight, variant = null) {
        this.x = x;
        this.gapY = gapY;
        this.canvasHeight = canvasHeight;
        this.width = CONFIG.PIPE.WIDTH;
        this.gap = CONFIG.PIPE.GAP;
        this.passed = false;

        const seed = Math.abs(Math.round(x * 13 + gapY * 7));
        this.variant = variant ?? WALL_THEMES[seed % WALL_THEMES.length].id;
        this.theme =
            WALL_THEMES.find((t) => t.id === this.variant) ?? WALL_THEMES[0];

        this.pulseTime = (seed % 100) * 0.1;
        this.notchSeed = seed % 5;
    }

    update(dt, speed) {
        this.x -= speed * dt;
        this.pulseTime += dt * 3.2;
    }

    isOffScreen() {
        return this.x + this.width < -24;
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

    // Опционально: более честные хитбоксы без учёта декоративных скосов
    getHitboxes() {
        const top = this.getTopRect();
        const bottom = this.getBottomRect();
        const inset = 2;

        return [
            {
                x: top.x + inset,
                y: top.y,
                width: Math.max(0, top.width - inset * 2),
                height: Math.max(0, top.height - inset),
            },
            {
                x: bottom.x + inset,
                y: bottom.y + inset,
                width: Math.max(0, bottom.width - inset * 2),
                height: Math.max(0, bottom.height - inset),
            },
        ];
    }

    draw(ctx) {
        const topRect = this.getTopRect();
        const bottomRect = this.getBottomRect();

        if (topRect.height > 0) {
            this.#drawWallSegment(ctx, topRect, "top");
        }
        if (bottomRect.height > 0) {
            this.#drawWallSegment(ctx, bottomRect, "bottom");
        }
    }

    #drawWallSegment(ctx, rect, orientation) {
        const { x, y, width, height } = rect;
        const chamfer = Math.min(14, width * 0.25, height * 0.35);
        const isTop = orientation === "top";
        const pulse = 0.65 + 0.35 * Math.sin(this.pulseTime);

        ctx.save();

        // Контур стены со скосом со стороны проёма
        ctx.beginPath();
        if (isTop) {
            ctx.moveTo(x, y);
            ctx.lineTo(x + width, y);
            ctx.lineTo(x + width, y + height - chamfer);
            ctx.lineTo(x + width - chamfer, y + height);
            ctx.lineTo(x + chamfer, y + height);
            ctx.lineTo(x, y + height - chamfer);
        } else {
            ctx.moveTo(x + chamfer, y);
            ctx.lineTo(x + width - chamfer, y);
            ctx.lineTo(x + width, y + chamfer);
            ctx.lineTo(x + width, y + height);
            ctx.lineTo(x, y + height);
            ctx.lineTo(x, y + chamfer);
        }
        ctx.closePath();

        // Градиент корпуса
        const grad = ctx.createLinearGradient(x, y, x + width, y);
        grad.addColorStop(0, this.theme.bodyDark);
        grad.addColorStop(0.5, this.theme.bodyLight);
        grad.addColorStop(1, this.theme.bodyDark);
        ctx.fillStyle = grad;
        ctx.fill();

        // Отсекаем внутреннюю отделку по форме стены
        ctx.clip();

        // Внутренние секции и детали в зависимости от темы
        if (this.theme.id === "hazard") {
            this.#drawHazardStripes(ctx, x, y, width, height);
        } else if (this.theme.id === "reactor") {
            this.#drawReactorCore(ctx, x, y, width, height, pulse);
        } else {
            this.#drawMonolithPlates(ctx, x, y, width, height);
        }

        // Светящаяся кромка у проёма
        const edgeY = isTop ? y + height - 5 : y;
        ctx.fillStyle = this.theme.trim;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x, edgeY, width, 5);

        ctx.globalAlpha = pulse * 0.45;
        ctx.fillStyle = this.theme.glow;
        ctx.fillRect(x, isTop ? y + height - 16 : y + 5, width, 11);

        ctx.restore();

        // Внешняя обводка
        ctx.save();
        ctx.beginPath();
        if (isTop) {
            ctx.moveTo(x, y);
            ctx.lineTo(x + width, y);
            ctx.lineTo(x + width, y + height - chamfer);
            ctx.lineTo(x + width - chamfer, y + height);
            ctx.lineTo(x + chamfer, y + height);
            ctx.lineTo(x, y + height - chamfer);
        } else {
            ctx.moveTo(x + chamfer, y);
            ctx.lineTo(x + width - chamfer, y);
            ctx.lineTo(x + width, y + chamfer);
            ctx.lineTo(x + width, y + height);
            ctx.lineTo(x, y + height);
            ctx.lineTo(x, y + chamfer);
        }
        ctx.closePath();
        ctx.strokeStyle = this.theme.border;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
    }

    #drawMonolithPlates(ctx, x, y, width, height) {
        const step = 36;
        ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
        ctx.lineWidth = 2;

        for (let py = y + step; py < y + height - 8; py += step) {
            ctx.beginPath();
            ctx.moveTo(x + 4, py);
            ctx.lineTo(x + width - 4, py);
            ctx.stroke();

            // Заклёпки по краям плиты
            ctx.fillStyle = this.theme.accent;
            ctx.globalAlpha = 0.65;
            ctx.fillRect(x + 8, py - 12, 3, 3);
            ctx.fillRect(x + width - 11, py - 12, 3, 3);
            ctx.globalAlpha = 1;
        }
    }

    #drawReactorCore(ctx, x, y, width, height, pulse) {
        const coreWidth = Math.max(8, width * 0.22);
        const coreX = x + (width - coreWidth) / 2;

        ctx.fillStyle = this.theme.trim;
        ctx.globalAlpha = 0.2 + pulse * 0.35;
        ctx.fillRect(coreX, y, coreWidth, height);

        ctx.globalAlpha = 0.9;
        ctx.fillStyle = this.theme.accent;
        const segmentStep = 24;
        const offset = (this.pulseTime * 10) % segmentStep;

        for (let py = y + offset; py < y + height; py += segmentStep) {
            ctx.fillRect(coreX + 2, py, coreWidth - 4, 4);
        }
        ctx.globalAlpha = 1;
    }

    #drawHazardStripes(ctx, x, y, width, height) {
        const stripeHeight = 14;
        const bandHeight = Math.min(height, 44 + this.notchSeed * 6);
        const startY = y + Math.max(0, height - bandHeight - 10);

        ctx.save();
        ctx.beginPath();
        ctx.rect(x, startY, width, bandHeight);
        ctx.clip();

        for (
            let sy = startY - width;
            sy < startY + bandHeight + width;
            sy += stripeHeight * 2
        ) {
            ctx.fillStyle = this.theme.trim;
            ctx.globalAlpha = 0.78;
            ctx.beginPath();
            ctx.moveTo(x, sy);
            ctx.lineTo(x + width, sy + width * 0.65);
            ctx.lineTo(x + width, sy + width * 0.65 + stripeHeight);
            ctx.lineTo(x, sy + stripeHeight);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }
}
