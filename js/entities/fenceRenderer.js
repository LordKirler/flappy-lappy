/**
 * Рендерер деревянных стен, горизонтальных балок коридора и заборов
 * с реалистичной текстурой древесины, фасками, сучками и объёмными гвоздями.
 */
import { CONFIG } from "../config.js";

export class FenceRenderer {
    static drawBlock(ctx, block, theme, rng, time = 0) {
        const { x, y, width, height, orientation = "vertical" } = block;
        if (width <= 2 || height <= 2) return;

        ctx.save();

        // Ограничиваем отрисовку границами блока, чтобы волокна и тени не вылезали
        ctx.beginPath();
        ctx.rect(x, y, width, height);
        ctx.clip();

        // Базовый объёмный градиент древесины
        const grad =
            orientation === "horizontal"
                ? ctx.createLinearGradient(0, y, 0, y + height)
                : ctx.createLinearGradient(x, 0, x + width, 0);

        grad.addColorStop(0, theme.plankDark);
        grad.addColorStop(0.25, theme.plankMid);
        grad.addColorStop(0.7, theme.plankLight);
        grad.addColorStop(1, theme.plankDark);

        ctx.fillStyle = grad;
        ctx.fillRect(x, y, width, height);

        // Доски и направляющие внутри блока
        if (orientation === "horizontal") {
            this.#drawHorizontalPlanks(ctx, block, theme, rng);
            this.#drawVerticalStruts(ctx, block, theme);
        } else {
            this.#drawVerticalPlanks(ctx, block, theme, rng);
            this.#drawHorizontalRails(ctx, block, theme, rng);
        }

        // Торцевая планка / фаска у проёма
        this.#drawEndTrim(ctx, block, theme);

        // Мох на верхнем крае
        if (theme.moss && rng() < CONFIG.OBSTACLES.FENCE_STYLE.MOSS_CHANCE) {
            this.#drawMossEdge(ctx, block, theme, time, rng);
        }

        ctx.restore();

        // Внешний тёмный контур
        ctx.save();
        ctx.strokeStyle = theme.outline;
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, width, height);
        ctx.restore();
    }

    static #drawVerticalPlanks(ctx, block, theme, rng) {
        const { x, y, width, height } = block;
        const targetPlankW = 20;
        const plankCount = Math.max(2, Math.round(width / targetPlankW));
        const plankW = width / plankCount;

        for (let i = 0; i < plankCount; i++) {
            const px = x + i * plankW;

            // Индивидуальный оттенок каждой доски
            const toneRoll = rng();
            if (toneRoll < 0.35) {
                ctx.fillStyle = theme.plankDark;
                ctx.globalAlpha = 0.12 + rng() * 0.1;
            } else if (toneRoll > 0.65) {
                ctx.fillStyle = theme.highlight;
                ctx.globalAlpha = 0.08 + rng() * 0.08;
            } else {
                ctx.fillStyle = theme.plankMid;
                ctx.globalAlpha = 0.08;
            }
            ctx.fillRect(px, y, plankW, height);
            ctx.globalAlpha = 1;

            // Лёгкий градиент объёма на самой доске
            const pGrad = ctx.createLinearGradient(px, 0, px + plankW, 0);
            pGrad.addColorStop(0, "rgba(255,235,210,0.12)");
            pGrad.addColorStop(0.18, "rgba(255,235,210,0)");
            pGrad.addColorStop(0.8, "rgba(0,0,0,0)");
            pGrad.addColorStop(1, "rgba(0,0,0,0.22)");
            ctx.fillStyle = pGrad;
            ctx.fillRect(px, y, plankW, height);

            // Продольные волокна древесины
            this.#drawWoodGrainVertical(ctx, px, y, plankW, height, theme, rng);

            // Сучок с концентрическими кольцами
            if (
                height > 55 &&
                rng() < CONFIG.OBSTACLES.FENCE_STYLE.KNOT_CHANCE
            ) {
                const kx = px + plankW * (0.3 + rng() * 0.4);
                const ky = y + 22 + rng() * (height - 44);
                this.#drawKnot(
                    ctx,
                    kx,
                    ky,
                    2.5 + rng() * 1.5,
                    4.5 + rng() * 3,
                    0,
                    theme,
                );
            }

            // Небольшая продольная трещина
            if (height > 50 && rng() < 0.25) {
                const cx = px + plankW * (0.25 + rng() * 0.5);
                const cy = y + rng() * (height * 0.6);
                const clen = 18 + rng() * 30;
                ctx.strokeStyle = theme.outline;
                ctx.globalAlpha = 0.42;
                ctx.lineWidth = 0.8;
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(
                    cx + (rng() - 0.5) * 1.8,
                    Math.min(y + height - 2, cy + clen),
                );
                ctx.stroke();
                ctx.globalAlpha = 1;
            }

            // Глубокий стык между досками + блик на кромке следующей
            if (i > 0) {
                ctx.strokeStyle = theme.outline;
                ctx.globalAlpha = 0.78;
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(px, y);
                ctx.lineTo(px, y + height);
                ctx.stroke();

                ctx.strokeStyle = theme.highlight;
                ctx.globalAlpha = 0.25;
                ctx.lineWidth = 0.8;
                ctx.beginPath();
                ctx.moveTo(px + 1, y);
                ctx.lineTo(px + 1, y + height);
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

            // Оттенок доски
            ctx.fillStyle = idx % 2 === 0 ? theme.plankDark : theme.highlight;
            ctx.globalAlpha = idx % 2 === 0 ? 0.1 : 0.08;
            ctx.fillRect(x, cy, width, h);
            ctx.globalAlpha = 1;

            // Объём (сверху светлее, снизу тень)
            const pGrad = ctx.createLinearGradient(0, cy, 0, cy + h);
            pGrad.addColorStop(0, "rgba(255,235,210,0.14)");
            pGrad.addColorStop(0.25, "rgba(255,235,210,0)");
            pGrad.addColorStop(0.75, "rgba(0,0,0,0)");
            pGrad.addColorStop(1, "rgba(0,0,0,0.24)");
            ctx.fillStyle = pGrad;
            ctx.fillRect(x, cy, width, h);

            // Горизонтальные волокна
            this.#drawWoodGrainHorizontal(ctx, x, cy, width, h, theme, rng);

            // Стык между досками
            if (idx > 0) {
                ctx.strokeStyle = theme.outline;
                ctx.globalAlpha = 0.75;
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(x, cy);
                ctx.lineTo(x + width, cy);
                ctx.stroke();

                ctx.strokeStyle = theme.highlight;
                ctx.globalAlpha = 0.22;
                ctx.lineWidth = 0.8;
                ctx.beginPath();
                ctx.moveTo(x, cy + 1);
                ctx.lineTo(x + width, cy + 1);
                ctx.stroke();
                ctx.globalAlpha = 1;
            }

            // Гвозди по краям
            if (h >= 11 && rng() < CONFIG.OBSTACLES.FENCE_STYLE.NAIL_CHANCE) {
                const ny = cy + h * 0.5;
                const inset = Math.min(9, width * 0.14);
                for (const nx of [x + inset, x + width - inset]) {
                    if (nx <= x + 2 || nx >= x + width - 2) continue;
                    this.#drawNail(ctx, nx, ny, theme);
                }
            }

            cy += h;
            idx++;
        }
    }

    static #drawWoodGrainVertical(ctx, px, y, plankW, height, theme, rng) {
        const lineCount = 3 + Math.floor(rng() * 3);
        ctx.lineWidth = 0.85;

        for (let g = 0; g < lineCount; g++) {
            const baseX =
                px +
                plankW * (0.14 + (g / lineCount) * 0.72 + (rng() - 0.5) * 0.08);
            const sway = (rng() - 0.5) * 4.5;
            const isLight = rng() < 0.28;

            ctx.strokeStyle = isLight ? theme.highlight : theme.grain;
            ctx.globalAlpha = isLight ? 0.14 : 0.22 + rng() * 0.18;

            ctx.beginPath();
            ctx.moveTo(baseX, y);
            const segs = Math.max(2, Math.floor(height / 45));
            const segH = height / segs;
            for (let s = 1; s <= segs; s++) {
                const ny = y + s * segH;
                const wave = Math.sin(s * 1.4 + g) * sway;
                ctx.quadraticCurveTo(
                    baseX + wave * 0.7,
                    ny - segH * 0.5,
                    baseX + wave * 0.3,
                    ny,
                );
            }
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
    }

    static #drawWoodGrainHorizontal(ctx, x, cy, width, h, theme, rng) {
        const lineCount = 2 + Math.floor(rng() * 2);
        ctx.lineWidth = 0.8;

        for (let g = 0; g < lineCount; g++) {
            const baseY =
                cy + h * (0.2 + (g / lineCount) * 0.6 + (rng() - 0.5) * 0.1);
            const sway = (rng() - 0.5) * 2.2;
            const isLight = rng() < 0.25;

            ctx.strokeStyle = isLight ? theme.highlight : theme.grain;
            ctx.globalAlpha = isLight ? 0.15 : 0.22 + rng() * 0.16;

            ctx.beginPath();
            ctx.moveTo(x, baseY);
            const segs = Math.max(2, Math.floor(width / 55));
            const segW = width / segs;
            for (let s = 1; s <= segs; s++) {
                const nx = x + s * segW;
                const wave = Math.sin(s * 1.3 + g) * sway;
                ctx.quadraticCurveTo(
                    nx - segW * 0.5,
                    baseY + wave,
                    nx,
                    baseY + wave * 0.3,
                );
            }
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
    }

    static #drawKnot(ctx, kx, ky, rx, ry, angle, theme) {
        // Внешнее кольцо
        ctx.strokeStyle = theme.grain;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(kx, ky, rx * 1.5, ry * 1.4, angle, 0, Math.PI * 2);
        ctx.stroke();

        // Сердцевина сучка
        ctx.fillStyle = theme.outline;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.ellipse(kx, ky, rx, ry, angle, 0, Math.PI * 2);
        ctx.fill();

        // Маленький блик внутри
        ctx.fillStyle = theme.plankDark;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.ellipse(
            kx - 0.5,
            ky - 0.5,
            rx * 0.45,
            ry * 0.45,
            angle,
            0,
            Math.PI * 2,
        );
        ctx.fill();

        ctx.globalAlpha = 1;
    }

    static #drawNail(ctx, nx, ny, theme) {
        // Тень под шляпкой
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.beginPath();
        ctx.arc(nx + 0.6, ny + 0.8, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // Металлическая шляпка
        ctx.fillStyle = theme.nail;
        ctx.beginPath();
        ctx.arc(nx, ny, 1.6, 0, Math.PI * 2);
        ctx.fill();

        // Блик
        ctx.fillStyle = theme.nailHighlight || "#B5AFA6";
        ctx.beginPath();
        ctx.arc(nx - 0.45, ny - 0.45, 0.55, 0, Math.PI * 2);
        ctx.fill();
    }

    static #drawHorizontalRails(ctx, block, theme, rng) {
        const { x, y, width, height } = block;
        if (height < 42) return;

        const railH = Math.min(9, Math.max(6, height * 0.08));
        const margin = Math.min(14, height * 0.14);
        const positions = [y + margin, y + height - railH - margin];

        for (const ry of positions) {
            if (ry <= y + 2 || ry + railH >= y + height - 2) continue;

            // Падающая тень под рейкой
            ctx.fillStyle = "rgba(0,0,0,0.28)";
            ctx.fillRect(x, ry + railH, width, 3);

            // Сама рейка с объёмом
            const rGrad = ctx.createLinearGradient(0, ry, 0, ry + railH);
            rGrad.addColorStop(0, theme.railLight);
            rGrad.addColorStop(0.45, theme.railMid || theme.plankMid);
            rGrad.addColorStop(1, theme.railDark);
            ctx.fillStyle = rGrad;
            ctx.fillRect(x, ry, width, railH);

            // Верхний блик на рейке
            ctx.fillStyle = theme.highlight;
            ctx.globalAlpha = 0.28;
            ctx.fillRect(x, ry, width, 1.2);
            ctx.globalAlpha = 1;

            // Контур рейки
            ctx.strokeStyle = theme.outline;
            ctx.globalAlpha = 0.78;
            ctx.lineWidth = 1;
            ctx.strokeRect(x, ry, width, railH);
            ctx.globalAlpha = 1;

            // Гвозди на каждой доске вдоль рейки
            const plankCount = Math.max(2, Math.round(width / 20));
            const plankW = width / plankCount;
            for (let i = 0; i < plankCount; i++) {
                const nx = x + i * plankW + plankW * 0.5;
                if (rng() < 0.85) {
                    this.#drawNail(ctx, nx, ry + railH * 0.5, theme);
                }
            }
        }
    }

    static #drawVerticalStruts(ctx, block, theme) {
        const { x, y, width, height } = block;
        if (width < 48) return;

        const step = 84;
        const strutW = 7;
        for (let sx = x + 24; sx < x + width - 16; sx += step) {
            // Тень справа от стойки
            ctx.fillStyle = "rgba(0,0,0,0.22)";
            ctx.fillRect(sx + strutW, y, 2.5, height);

            const sGrad = ctx.createLinearGradient(sx, 0, sx + strutW, 0);
            sGrad.addColorStop(0, theme.railLight);
            sGrad.addColorStop(1, theme.railDark);
            ctx.fillStyle = sGrad;
            ctx.globalAlpha = 0.85;
            ctx.fillRect(sx, y, strutW, height);

            ctx.strokeStyle = theme.outline;
            ctx.globalAlpha = 0.65;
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
        const trim = 6;

        if (orientation === "vertical") {
            if (capSide === "top" || capSide === "both") {
                const h = Math.min(trim, height);
                ctx.fillStyle = theme.railDark;
                ctx.fillRect(x, y, width, h);
                ctx.fillStyle = theme.highlight;
                ctx.globalAlpha = 0.3;
                ctx.fillRect(x, y, width, 1.5);
                ctx.globalAlpha = 1;
                ctx.strokeStyle = theme.outline;
                ctx.lineWidth = 1;
                ctx.strokeRect(x, y, width, h);
            }
            if (capSide === "bottom" || capSide === "both") {
                const h = Math.min(trim, height);
                const ty = y + Math.max(0, height - h);
                ctx.fillStyle = theme.railDark;
                ctx.fillRect(x, ty, width, h);
                ctx.fillStyle = theme.highlight;
                ctx.globalAlpha = 0.25;
                ctx.fillRect(x, ty, width, 1.2);
                ctx.globalAlpha = 1;
                ctx.strokeStyle = theme.outline;
                ctx.lineWidth = 1;
                ctx.strokeRect(x, ty, width, h);
            }
        } else {
            const w = Math.min(trim, width);
            ctx.fillStyle = theme.railDark;
            ctx.fillRect(x, y, w, height);
            ctx.fillRect(x + Math.max(0, width - w), y, w, height);
        }
    }

    static #drawMossEdge(ctx, block, theme, time, rng) {
        const { x, y, width, height } = block;
        if (width < 24 || height < 10) return;

        const sway = Math.sin(time * 2.0) * 1.1;
        const count = Math.max(1, Math.floor(width / 34));
        for (let i = 0; i < count; i++) {
            const mx = x + 10 + ((i + 0.5) / count) * Math.max(1, width - 20);
            const rx = 5 + rng() * 4;
            const ry = 2 + rng() * 1.8;

            ctx.fillStyle = theme.moss;
            ctx.globalAlpha = 0.65;
            ctx.beginPath();
            ctx.ellipse(mx + sway * 0.3, y + 2, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();

            // Светлая верхушка мха
            ctx.fillStyle = "#7B9455";
            ctx.globalAlpha = 0.45;
            ctx.beginPath();
            ctx.ellipse(
                mx + sway * 0.25,
                y + 1.2,
                rx * 0.6,
                ry * 0.5,
                0,
                0,
                Math.PI * 2,
            );
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }
}
