import { CONFIG } from "../config.js";
import { createRng, pickFenceTheme } from "./fenceThemes.js";
import { FenceRenderer } from "./fenceRenderer.js";

/**
 * Препятствие нового типа: поддерживает классические заборы,
 * горизонтальные коридоры, ступенчатые баррикады, расщеплённые ворота и частокол.
 */
export class Obstacle {
    constructor({
        x,
        gapY,
        canvasHeight,
        pattern = "classic_fence",
        gapSize = CONFIG.PIPE.GAP,
        width = CONFIG.PIPE.WIDTH,
        corridorLength = CONFIG.OBSTACLES.CORRIDOR.MIN_LENGTH,
        themeId = null,
    }) {
        this.x = x;
        this.gapY = gapY;
        this.canvasHeight = canvasHeight;
        this.pattern = pattern;
        this.gap = gapSize;
        this.width = pattern === "horizontal_corridor" ? corridorLength : width;
        this.passed = false;
        this.time = Math.random() * 10;

        const seed = Math.floor(Math.random() * 1_000_000);
        this.rng = createRng(seed);
        this.theme = pickFenceTheme(this.rng, themeId);
        this.variant = this.theme.id;

        this.blocks = this.#buildBlocks();
    }

    #buildBlocks() {
        const blocks = [];
        const halfGap = this.gap / 2;
        const topH = Math.max(0, this.gapY - halfGap);
        const bottomY = this.gapY + halfGap;
        const bottomH = Math.max(0, this.canvasHeight - bottomY);
        const usePickets =
            this.rng() < CONFIG.OBSTACLES.FENCE_STYLE.PICKET_CHANCE;

        switch (this.pattern) {
            case "horizontal_corridor": {
                const t = CONFIG.OBSTACLES.CORRIDOR.THICKNESS;
                const corrGap = CONFIG.OBSTACLES.CORRIDOR.GAP;
                const upperY = Math.max(24, this.gapY - corrGap / 2 - t);
                const lowerY = Math.min(
                    this.canvasHeight - t - 12,
                    this.gapY + corrGap / 2,
                );

                // Верхняя и нижняя горизонтальные балки коридора
                blocks.push({
                    x: 0,
                    y: upperY,
                    width: this.width,
                    height: t,
                    orientation: "horizontal",
                    pickets: false,
                });
                blocks.push({
                    x: 0,
                    y: lowerY,
                    width: this.width,
                    height: t,
                    orientation: "horizontal",
                    pickets: false,
                });
                break;
            }

            case "staggered_barricade": {
                const { BLOCK_WIDTH, BLOCK_HEIGHT, STEP_X } =
                    CONFIG.OBSTACLES.BARRICADE;
                if (topH > 0) {
                    blocks.push({
                        x: 0,
                        y: 0,
                        width: BLOCK_WIDTH,
                        height: topH,
                        orientation: "vertical",
                        pickets: usePickets,
                        capSide: "bottom",
                    });
                }
                // Смещённый центральный/нижний заборный щит
                const midY =
                    this.rng() > 0.5
                        ? Math.max(30, this.gapY - BLOCK_HEIGHT * 0.5)
                        : Math.min(
                              this.canvasHeight - BLOCK_HEIGHT - 20,
                              this.gapY + 12,
                          );
                blocks.push({
                    x: STEP_X,
                    y: midY,
                    width: BLOCK_WIDTH,
                    height: Math.min(BLOCK_HEIGHT, this.canvasHeight - midY),
                    orientation: "vertical",
                    pickets: false,
                });
                if (bottomH > 0) {
                    blocks.push({
                        x: STEP_X * 1.6,
                        y: bottomY,
                        width: BLOCK_WIDTH,
                        height: bottomH,
                        orientation: "vertical",
                        pickets: usePickets,
                        capSide: "top",
                    });
                }
                this.width = STEP_X * 1.6 + BLOCK_WIDTH;
                break;
            }

            case "split_gate": {
                const barH = 26;
                const upperClearance = Math.max(76, this.gap * 0.46);
                const lowerClearance = Math.max(76, this.gap * 0.46);

                const upperBlockH = Math.max(
                    36,
                    this.gapY - upperClearance - barH * 0.5,
                );
                const lowerBlockY = Math.min(
                    this.canvasHeight - 36,
                    this.gapY + lowerClearance + barH * 0.5,
                );

                if (upperBlockH > 36) {
                    blocks.push({
                        x: 0,
                        y: 0,
                        width: this.width,
                        height: upperBlockH,
                        orientation: "vertical",
                        pickets: usePickets,
                        capSide: "bottom",
                    });
                }

                // Смещённая перемычка создаёт два читаемых окна вместо одного заблокированного
                const shift = (this.rng() - 0.5) * 44;
                blocks.push({
                    x: -4,
                    y: Math.max(
                        upperBlockH + 28,
                        Math.min(
                            lowerBlockY - barH - 28,
                            this.gapY + shift - barH * 0.5,
                        ),
                    ),
                    width: this.width + 8,
                    height: barH,
                    orientation: "horizontal",
                    pickets: false,
                });

                if (this.canvasHeight - lowerBlockY > 36) {
                    blocks.push({
                        x: 0,
                        y: lowerBlockY,
                        width: this.width,
                        height: this.canvasHeight - lowerBlockY,
                        orientation: "vertical",
                        pickets: usePickets,
                        capSide: "top",
                    });
                }
                break;
            }

            case "picket_wall":
            case "classic_fence":
            default: {
                if (topH > 0) {
                    blocks.push({
                        x: 0,
                        y: 0,
                        width: this.width,
                        height: topH,
                        orientation: "vertical",
                        pickets: true,
                        capSide: "bottom",
                    });
                }
                if (bottomH > 0) {
                    blocks.push({
                        x: 0,
                        y: bottomY,
                        width: this.width,
                        height: bottomH,
                        orientation: "vertical",
                        pickets: true,
                        capSide: "top",
                    });
                }
                break;
            }
        }

        return blocks;
    }

    update(dt, speed) {
        this.x -= speed * dt;
        this.time += dt;
    }

    isOffScreen() {
        return this.x + this.width < -60;
    }

    getTopRect() {
        const b = this.blocks[0];
        return b
            ? { x: this.x + b.x, y: b.y, width: b.width, height: b.height }
            : { x: this.x, y: 0, width: 0, height: 0 };
    }

    getBottomRect() {
        const b = this.blocks[1];
        return b
            ? { x: this.x + b.x, y: b.y, width: b.width, height: b.height }
            : { x: this.x, y: 0, width: 0, height: 0 };
    }

    getHitboxes() {
        const insetX = CONFIG.OBSTACLES.HITBOX_INSET_X;
        const insetY = CONFIG.OBSTACLES.HITBOX_INSET_Y;

        return this.blocks.map((b) => ({
            x: this.x + b.x + insetX,
            y: b.y + insetY,
            width: Math.max(0, b.width - insetX * 2),
            height: Math.max(0, b.height - insetY * 2),
        }));
    }

    draw(ctx) {
        const blockRng = createRng(
            this.theme.id.length * 997 + Math.round(this.gapY),
        );
        for (const block of this.blocks) {
            FenceRenderer.drawBlock(
                ctx,
                { ...block, x: this.x + block.x },
                this.theme,
                blockRng,
                this.time,
            );
        }
    }
}

// Сохранённый алиас для импортов вида `import { Pipe } from "./entities/pipe.js"`
export class Pipe extends Obstacle {
    constructor(x, gapY, canvasHeight, variant = null) {
        super({ x, gapY, canvasHeight, themeId: variant });
    }
}
