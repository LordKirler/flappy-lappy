/**
 * Рендерер деревянных стен, горизонтальных балок коридора и заборов
 * с ровными досками без шипов и аккуратными пропорциями.
 */
import { CONFIG } from "../config.js";

export class FenceRenderer {
    static drawBlock(ctx, block, theme, rng, time = 0) {
        const { x, y, width, height, orientation = "vertical" } = block;
        if (width <= 2 || height <= 2) return;

        ctx.save();

        // Базовый градиент корпуса
        const grad =
            orientation === "horizontal"
                ? ctx.createLinearGradient(0, y, 0, y + height)
                : ctx.createLinearGradient(x, 0, x + width, 0);

        grad.addColorStop(0, theme.plankDark);
        grad.addColorStop(0.5, theme.plankMid);
        grad.addColorStop(1, theme.plankDark);

        ctx.fillStyle = grad;
        ctx.fillRect(x, y, width, height);

        // Доски и направляющие внутри блока
        if (orientation === "horizontal") {
            this.#drawHorizontalPlanks(ctx, block, theme, rng);
            this.#drawVerticalStruts(ctx, block, theme);
        } else {
            this.#drawVerticalPlanks(ctx, block, theme, rng);
            this.#drawHorizontalRails(ctx, block, theme);
        }

        // Аккуратная торцевая планка у проёма вместо шипов
        this.#drawEndTrim(ctx, block, theme);

        // Мох на верхнем крае
        if (theme.moss && rng() < CONFIG.OBSTACLES.FENCE_STYLE.MOSS_CHANCE) {
            this.#drawMossEdge(ctx, block, theme, time);
        }

        // Тонкий внешний контур
        ctx.strokeStyle = theme.outline;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(x, y, width, height);

        ctx.restore();
    }

    static #drawVerticalPlanks(ctx, block, theme, rng) {
        const { x, y, width, height } = block;
        const targetPlankW = 22;
        const plankCount = Math.max(2, Math.round(width / targetPlankW));
        const plankW = width / plankCount;

        for (let i = 0; i < plankCount; i++) {
            const px = x + i * plankW;
            const toneShift = (rng() - 0.5) * 0.14;

            ctx.fillStyle = toneShift > 0 ? theme.plankLight : theme.plankDark;
            ctx.globalAlpha = Math.min(0.18, Math.abs(toneShift));
            ctx.fillRect(px, y, plankW, height);
            ctx.globalAlpha = 1;

            // Тонкий стык между досками
            if (i > 0) {
                ctx.strokeStyle = theme.outline;
                ctx.globalAlpha = 0.55;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(px, y);
                ctx.lineTo(px, y + height);
                ctx.stroke();
                ctx.globalAlpha = 1;
            }

            // Мягкая текстура волокон в тоне самой древесины
            ctx.strokeStyle = theme.plankDark;
            ctx.globalAlpha = 0.28;
            ctx.lineWidth = 0.8;
            const grainX = px + plankW * (0.28 + rng() * 0.44);
            ctx.beginPath();
            ctx.moveTo(grainX, y + 3);
            ctx.lineTo(grainX + (rng() - 0.5) * 3, y + height - 3);
            ctx.stroke();
            ctx.globalAlpha = 1;

            // Редкий небольшой сучок
            if (
                height > 60 &&
                rng() < CONFIG.OBSTACLES.FENCE_STYLE.KNOT_CHANCE
            ) {
                const ky = y + 20 + rng() * (height - 40);
                ctx.strokeStyle = theme.plankDark;
                ctx.globalAlpha = 0.45;
                ctx.lineWidth = 0.9;
                ctx.beginPath();
                ctx.ellipse(
                    px + plankW * 0.5,
                    ky,
                    2.2,
                    4.2,
                    0.15,
                    0,
                    Math.PI * 2,
                );
                ctx.stroke();
                ctx.globalAlpha = 1;
            }
        }
    }

    static #drawHorizontalPlanks(ctx, block, theme, rng) {
        const { x, y, width, height } = block;
        const minH = CONFIG.OBSTACLES.FENCE_STYLE.PLANK_MIN_H;
        const maxH = CONFIG.OBSTACLES.FENCE_STYLE.PLANK_MAX_H;

        let cy = y;
        let idx = 0;
        while (cy < y + height - 2) {
            const h = Math.min(y + height - cy, minH + rng() * (maxH - minH));
            ctx.fillStyle = idx % 2 === 0 ? theme.plankMid : theme.plankLight;
            ctx.globalAlpha = 0.14;
            ctx.fillRect(x, cy, width, h);
            ctx.globalAlpha = 1;

            if (idx > 0) {
                ctx.strokeStyle = theme.outline;
                ctx.globalAlpha = 0.55;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(x, cy);
                ctx.lineTo(x + width, cy);
                ctx.stroke();
                ctx.globalAlpha = 1;
            }

            // Аккуратные гвозди по краям
            if (h >= 12 && rng() < CONFIG.OBSTACLES.FENCE_STYLE.NAIL_CHANCE) {
                ctx.fillStyle = theme.nail;
                ctx.globalAlpha = 0.85;
                const ny = cy + h * 0.5;
                const inset = Math.min(8, width * 0.15);
                for (const nx of [x + inset, x + width - inset]) {
                    if (nx <= x || nx >= x + width) continue;
                    ctx.beginPath();
                    ctx.arc(nx, ny, 1.4, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.globalAlpha = 1;
            }

            cy += h;
            idx++;
        }
    }

    static #drawHorizontalRails(ctx, block, theme) {
        const { x, y, width, height } = block;
        if (height < 36) return;

        const railH = Math.min(7, Math.max(4, height * 0.08));
        const margin = Math.min(10, height * 0.14);
        const positions = [y + margin, y + height - railH - margin];

        for (const ry of positions) {
            if (ry <= y + 1 || ry + railH >= y + height - 1) continue;
            ctx.fillStyle = theme.railDark;
            ctx.globalAlpha = 0.78;
            ctx.fillRect(x, ry, width, railH);
            ctx.strokeStyle = theme.outline;
            ctx.globalAlpha = 0.65;
            ctx.lineWidth = 1;
            ctx.strokeRect(x, ry, width, railH);
            ctx.globalAlpha = 1;
        }
    }

    static #drawVerticalStruts(ctx, block, theme) {
        const { x, y, width, height } = block;
        if (width < 48) return;

        const step = 84;
        const strutW = 6;
        for (let sx = x + 24; sx < x + width - 16; sx += step) {
            ctx.fillStyle = theme.railLight;
            ctx.globalAlpha = 0.28;
            ctx.fillRect(sx, y, strutW, height);
            ctx.globalAlpha = 0.55;
            ctx.strokeStyle = theme.outline;
            ctx.lineWidth = 1;
            ctx.strokeRect(sx, y, strutW, height);
            ctx.globalAlpha = 1;
        }
    }

    static #drawEndTrim(ctx, block, theme) {
        const {
            x,
            y,
            width,
            height,
            orientation = "vertical",
            capSide = "both",
        } = block;
        const trim = 4;

        ctx.fillStyle = theme.railDark;
        ctx.globalAlpha = 0.45;

        if (orientation === "vertical") {
            if (capSide === "top" || capSide === "both") {
                ctx.fillRect(x, y, width, Math.min(trim, height));
            }
            if (capSide === "bottom" || capSide === "both") {
                ctx.fillRect(
                    x,
                    y + Math.max(0, height - trim),
                    width,
                    Math.min(trim, height),
                );
            }
        } else {
            ctx.fillRect(x, y, Math.min(trim, width), height);
            ctx.fillRect(
                x + Math.max(0, width - trim),
                y,
                Math.min(trim, width),
                height,
            );
        }

        ctx.globalAlpha = 1;
    }

    static #drawMossEdge(ctx, block, theme, time) {
        const { x, y, width, height } = block;
        if (width < 24 || height < 10) return;

        const sway = Math.sin(time * 2.0) * 1.2;
        ctx.fillStyle = theme.moss;
        ctx.globalAlpha = 0.55;

        const count = Math.max(1, Math.floor(width / 36));
        for (let i = 0; i < count; i++) {
            const mx = x + 10 + ((i + 0.5) / count) * Math.max(1, width - 20);
            ctx.beginPath();
            ctx.ellipse(mx + sway * 0.3, y + 2.5, 6, 2.2, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }
}
