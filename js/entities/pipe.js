import { CONFIG } from "../config.js";
import {
    createRng,
    pickFenceTheme,
    getFenceThemeForLocation,
    blendFenceThemes,
} from "./fenceThemes.js";
import { FenceRenderer } from "./fenceRenderer.js";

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
        location = null,
        wallSide = "both", // "both" | "top" | "bottom"
    }) {
        this.x = x;
        this.gapY = gapY;
        this.canvasHeight = canvasHeight;
        this.pattern = pattern;
        this.gap = gapSize;
        this.width = pattern === "horizontal_corridor" ? corridorLength : width;
        this.wallSide =
            pattern === "horizontal_corridor"
                ? "both"
                : ["both", "top", "bottom"].includes(wallSide)
                  ? wallSide
                  : "both";
        this.passed = false;
        this.time = Math.random() * 10;

        const seed = Math.floor(Math.random() * 1_000_000);
        this.rng = createRng(seed);
        this.theme =
            getFenceThemeForLocation(location) ||
            pickFenceTheme(this.rng, themeId);
        this.variant = this.theme.id;

        this.blocks = this.#buildBlocks();
    }

    #createPost({
        x,
        y,
        width,
        height,
        capSide = null,
        pickets = false,
        collidable = true,
    }) {
        return {
            x,
            y,
            width,
            height,
            orientation: "vertical",
            pickets,
            capSide,
            collidable,
        };
    }

    #attachSplitPosts(
        blocks,
        horizontalWidth,
        {
            postWidth = 22,
            gapTop,
            gapBottom,
            topY = 0,
            bottomY = this.canvasHeight,
            pickets = false,
        } = {},
    ) {
        const clampedPostWidth = Math.min(postWidth, horizontalWidth * 0.5);
        const leftX = 0;
        const rightX = horizontalWidth - clampedPostWidth;

        const upperHeight = Math.max(0, gapTop - topY);
        const lowerHeight = Math.max(0, bottomY - gapBottom);

        for (const px of [leftX, rightX]) {
            if (upperHeight > 0) {
                blocks.push(
                    this.#createPost({
                        x: px,
                        y: topY,
                        width: clampedPostWidth,
                        height: upperHeight,
                        pickets,
                        collidable: true,
                    }),
                );
            }
            if (lowerHeight > 0) {
                blocks.push(
                    this.#createPost({
                        x: px,
                        y: gapBottom,
                        width: clampedPostWidth,
                        height: lowerHeight,
                        pickets,
                        collidable: true,
                    }),
                );
            }
        }
    }

    #buildBlocks() {
        const blocks = [];
        const halfGap = this.gap / 2;
        const topH = Math.max(0, this.gapY - halfGap);
        const bottomY = this.gapY + halfGap;
        const bottomH = Math.max(0, this.canvasHeight - bottomY);
        const usePickets =
            this.rng() < CONFIG.OBSTACLES.FENCE_STYLE.PICKET_CHANCE;

        if (this.pattern === "horizontal_corridor") {
            const {
                THICKNESS: t,
                GAP: corrGap,
                MIN_CENTER_Y,
            } = CONFIG.OBSTACLES.CORRIDOR;
            const minSealH = 28;
            const requestedGap = Number.isFinite(this.gap) ? this.gap : corrGap;
            const maxAllowedGap = Math.max(
                96,
                this.canvasHeight - (minSealH + t) * 2,
            );
            const safeCorrGap = Math.round(
                Math.min(maxAllowedGap, Math.max(96, requestedGap)),
            );

            const edgeLimit = minSealH + t + safeCorrGap / 2;
            let minCenter = Math.max(MIN_CENTER_Y ?? 120, edgeLimit);
            let maxCenter = this.canvasHeight - edgeLimit;

            if (maxCenter < minCenter) {
                minCenter = this.canvasHeight / 2;
                maxCenter = this.canvasHeight / 2;
            }

            const centerY = Math.min(maxCenter, Math.max(minCenter, this.gapY));

            const gapTop = Math.round(centerY - safeCorrGap / 2);
            const gapBottom = gapTop + safeCorrGap;
            const upperY = gapTop - t;
            const lowerY = gapBottom;
            const lowerSealY = lowerY + t;
            const lowerSealH = Math.max(0, this.canvasHeight - lowerSealY);
            const postWidth = Math.min(28, Math.max(18, t));

            this.gap = safeCorrGap;
            this.gapY = (gapTop + gapBottom) / 2;

            if (upperY > 0) {
                blocks.push({
                    x: 0,
                    y: 0,
                    width: this.width,
                    height: upperY,
                    orientation: "vertical",
                    pickets: usePickets,
                    capSide: "bottom",
                    collidable: true,
                });
            }

            if (lowerSealH > 0) {
                blocks.push({
                    x: 0,
                    y: lowerSealY,
                    width: this.width,
                    height: lowerSealH,
                    orientation: "vertical",
                    pickets: usePickets,
                    capSide: "top",
                    collidable: true,
                });
            }

            blocks.push(
                {
                    x: 0,
                    y: upperY,
                    width: this.width,
                    height: t,
                    orientation: "horizontal",
                    pickets: false,
                    collidable: true,
                },
                {
                    x: 0,
                    y: lowerY,
                    width: this.width,
                    height: t,
                    orientation: "horizontal",
                    pickets: false,
                    collidable: true,
                },
            );

            // Торцевые столбы разделены выше и ниже прохода,
            // чтобы не блокировать вход и выход коридора.
            this.#attachSplitPosts(blocks, this.width, {
                postWidth,
                gapTop,
                gapBottom,
                topY: 0,
                bottomY: this.canvasHeight,
                pickets: false,
            });

            return blocks;
        }

        // Все обычные стены (включая fallback для устаревших шаблонов
        // staggered_barricade и split_gate) всегда выровнены по x = 0,
        // не имеют внутренних перегородок и поддерживают режим одиночной стены.
        const hasTop = this.wallSide !== "bottom";
        const hasBottom = this.wallSide !== "top";

        if (hasTop && topH > 0) {
            blocks.push(
                this.#createPost({
                    x: 0,
                    y: 0,
                    width: this.width,
                    height: topH,
                    pickets: true,
                    capSide: "bottom",
                }),
            );
        }

        if (hasBottom && bottomH > 0) {
            blocks.push(
                this.#createPost({
                    x: 0,
                    y: bottomY,
                    width: this.width,
                    height: bottomH,
                    pickets: true,
                    capSide: "top",
                }),
            );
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

    getGapBounds() {
        const half = this.gap * 0.5;
        return {
            top: this.gapY - half,
            bottom: this.gapY + half,
        };
    }

    getTopRect() {
        if (this.wallSide === "bottom") {
            return { x: this.x, y: 0, width: 0, height: 0 };
        }
        const { top } = this.getGapBounds();
        const height = Math.max(0, top);
        return height > 0
            ? { x: this.x, y: 0, width: this.width, height }
            : { x: this.x, y: 0, width: 0, height: 0 };
    }

    getBottomRect() {
        if (this.wallSide === "top") {
            return { x: this.x, y: 0, width: 0, height: 0 };
        }
        const { bottom } = this.getGapBounds();
        const y = Math.min(this.canvasHeight, Math.max(0, bottom));
        const height = Math.max(0, this.canvasHeight - y);
        return height > 0
            ? { x: this.x, y, width: this.width, height }
            : { x: this.x, y: 0, width: 0, height: 0 };
    }

    getHitboxes() {
        const insetX = CONFIG.OBSTACLES.HITBOX_INSET_X;
        const insetY = CONFIG.OBSTACLES.HITBOX_INSET_Y;

        return this.blocks
            .filter((b) => b.collidable !== false)
            .map((b) => ({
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
    resolveActiveTheme({
        location,
        prevLocation,
        locationTransition = 0,
    } = {}) {
        if (!location) return this.theme;

        const targetTheme = getFenceThemeForLocation(location) || this.theme;
        if (!prevLocation || locationTransition <= 0) {
            return targetTheme;
        }

        const fromTheme = getFenceThemeForLocation(prevLocation) || this.theme;
        const progress = 1 - Math.max(0, Math.min(1, locationTransition));
        return blendFenceThemes(fromTheme, targetTheme, progress);
    }

    draw(ctx, options = {}) {
        const activeTheme = this.resolveActiveTheme(options);
        const blockRng = createRng(
            activeTheme.id.length * 997 + Math.round(this.gapY),
        );
        for (const block of this.blocks) {
            FenceRenderer.drawBlock(
                ctx,
                { ...block, x: this.x + block.x },
                activeTheme,
                blockRng,
                this.time,
            );
        }
    }
}

export class Pipe extends Obstacle {
    constructor(
        x,
        gapY,
        canvasHeight,
        variant = null,
        wallSide = "both",
        location = null,
    ) {
        super({
            x,
            gapY,
            canvasHeight,
            themeId: variant,
            wallSide,
            location,
        });
    }
}
