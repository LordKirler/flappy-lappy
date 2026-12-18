import { CONFIG } from "../config.js";

/**
 * Рендерер деревянных стен, горизонтальных балок коридора и заборов.
 */
export class FenceRenderer {
    static drawBlock(ctx, block, theme, rng, time = 0) {
        const {
            x,
            y,
            width,
            height,
            orientation = "vertical",
            pickets = false,
        } = block;
        if (width <= 2 || height <= 2) return;

        ctx.save();

        // Базовый корпус
        const grad =
            orientation === "horizontal"
                ? ctx.createLinearGradient(0, y, 0, y + height)
                : ctx.createLinearGradient(x, 0, x + width, 0);

        grad.addColorStop(0, theme.plankDark);
        grad.addColorStop(0.5, theme.plankMid);
        grad.addColorStop(1, theme.plankDark);

        ctx.fillStyle = grad;
        ctx.fillRect(x, y, width, height);

        // Доски внутри блока
        if (orientation === "horizontal") {
            this.#drawHorizontalPlanks(ctx, block, theme, rng);
            this.#drawVerticalStruts(ctx, block, theme);
        } else {
            this.#drawVerticalPlanks(ctx, block, theme, rng);
            this.#drawHorizontalRails(ctx, block, theme);
        }

        // Штакетник / заострённые концы у проёма
        if (pickets) {
            this.#drawPickets(ctx, block, theme);
        }

        // Мох на краях
        if (theme.moss && rng() < CONFIG.OBSTACLES.FENCE_STYLE.MOSS_CHANCE) {
            this.#drawMossEdge(ctx, block, theme, time);
        }

        // Контур
        ctx.strokeStyle = theme.outline;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x, y, width, height);

        ctx.restore();
    }

    static #drawVerticalPlanks(ctx, block, theme, rng) {
        const { x, y, width, height } = block;
        const plankCount = Math.max(2, Math.round(width / 16));
        const plankW = width / plankCount;

        for (let i = 0; i < plankCount; i++) {
            const px = x + i * plankW;
            const toneShift = (rng() - 0.5) * 0.22;

            ctx.fillStyle = toneShift > 0 ? theme.plankLight : theme.plankDark;
            ctx.globalAlpha = Math.min(0.35, Math.abs(toneShift));
            ctx.fillRect(px, y, plankW, height);
            ctx.globalAlpha = 1;

            // Щель между досками
            ctx.strokeStyle = theme.outline;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(px, y);
            ctx.lineTo(px, y + height);
            ctx.stroke();

            // Прожилки дерева
            ctx.strokeStyle = "rgba(0, 0, 0, 0.16)";
            ctx.lineWidth = 1;
            const grainX = px + plankW * (0.3 + rng() * 0.4);
            ctx.beginPath();
            ctx.moveTo(grainX, y + 4);
            ctx.lineTo(grainX + (rng() - 0.5) * 6, y + height - 4);
            ctx.stroke();

            // Сучок
            if (
                height > 48 &&
                rng() < CONFIG.OBSTACLES.FENCE_STYLE.KNOT_CHANCE
            ) {
                const ky = y + 18 + rng() * (height - 36);
                ctx.strokeStyle = theme.outline;
                ctx.beginPath();
                ctx.ellipse(px + plankW * 0.5, ky, 3.5, 6, 0.2, 0, Math.PI * 2);
                ctx.stroke();
            }
        }
    }

    static #drawHorizontalPlanks(ctx, block, theme, rng) {
        const { x, y, width, height } = block;
        const minH = CONFIG.OBSTACLES.FENCE_STYLE.PLANK_MIN_H;
        const maxH = CONFIG.OBSTACLES.FENCE_STYLE.PLANK_MAX_H;

        let cy = y;
        let idx = 0;
        while (cy < y + height - 4) {
            const h = Math.min(y + height - cy, minH + rng() * (maxH - minH));
            ctx.fillStyle = idx % 2 === 0 ? theme.plankMid : theme.plankLight;
            ctx.globalAlpha = 0.22;
            ctx.fillRect(x, cy, width, h);
            ctx.globalAlpha = 1;

            ctx.strokeStyle = theme.outline;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x, cy);
            ctx.lineTo(x + width, cy);
            ctx.stroke();

            // Гвозди по краям доски
            if (rng() < CONFIG.OBSTACLES.FENCE_STYLE.NAIL_CHANCE) {
                ctx.fillStyle = theme.nail;
                const ny = cy + h * 0.5;
                for (const nx of [x + 10, x + width - 10]) {
                    ctx.beginPath();
                    ctx.arc(nx, ny, 2.1, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            cy += h;
            idx++;
        }
    }

    static #drawHorizontalRails(ctx, block, theme) {
        const { x, y, width, height } = block;
        const railH = Math.min(12, Math.max(7, height * 0.12));
        const positions = [y + 10, y + height - railH - 10];

        for (const ry of positions) {
            if (ry <= y || ry + railH >= y + height) continue;
            ctx.fillStyle = theme.railDark;
            ctx.fillRect(x - 2, ry, width + 4, railH);
            ctx.strokeStyle = theme.outline;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x - 2, ry, width + 4, railH);
        }
    }

    static #drawVerticalStruts(ctx, block, theme) {
        const { x, y, width, height } = block;
        const step = 72;
        for (let sx = x + 24; sx < x + width - 12; sx += step) {
            ctx.fillStyle = theme.railLight;
            ctx.globalAlpha = 0.45;
            ctx.fillRect(sx, y, 10, height);
            ctx.globalAlpha = 1;
            ctx.strokeStyle = theme.outline;
            ctx.strokeRect(sx, y, 10, height);
        }
    }

    static #drawPickets(ctx, block, theme) {
        const { x, y, width, height, capSide = "both" } = block;
        const step = 14;

        ctx.fillStyle = theme.plankLight;
        ctx.strokeStyle = theme.outline;
        ctx.lineWidth = 1.4;

        for (let px = x; px < x + width - 4; px += step) {
            const pw = Math.min(step - 2, x + width - px);
            if (capSide === "bottom" || capSide === "both") {
                ctx.beginPath();
                ctx.moveTo(px, y + height);
                ctx.lineTo(px + pw * 0.5, y + height + 9);
                ctx.lineTo(px + pw, y + height);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }
            if (capSide === "top" || capSide === "both") {
                ctx.beginPath();
                ctx.moveTo(px, y);
                ctx.lineTo(px + pw * 0.5, y - 9);
                ctx.lineTo(px + pw, y);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }
        }
    }

    static #drawMossEdge(ctx, block, theme, time) {
        const { x, y, width, height } = block;
        const sway = Math.sin(time * 2.2) * 2;
        ctx.fillStyle = theme.moss;
        ctx.globalAlpha = 0.78;
        const count = Math.max(2, Math.floor(width / 26));
        for (let i = 0; i < count; i++) {
            const mx =
                x + 12 + (i / Math.max(1, count - 1)) * Math.max(1, width - 24);
            ctx.beginPath();
            ctx.ellipse(
                mx + sway * 0.4,
                y + Math.min(8, height * 0.2),
                9,
                4,
                0,
                0,
                Math.PI * 2,
            );
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }
}
