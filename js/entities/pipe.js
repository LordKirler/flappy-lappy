import { CONFIG } from "../config.js";
import { createRng, pickFenceTheme } from "./fenceThemes.js";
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

    #attachPostsToHorizontal(
        blocks,
        horizontalBlock,
        {
            postWidth = 22,
            topY = null,
            bottomY = null,
            includeCenterPost = false,
            pickets = false,
            collidable = true,
        } = {},
    ) {
        const spanTop = topY ?? horizontalBlock.y;
        const spanBottom =
            bottomY ?? horizontalBlock.y + horizontalBlock.height;
        const spanHeight = Math.max(
            horizontalBlock.height,
            spanBottom - spanTop,
        );

        const clampedPostWidth = Math.min(
            postWidth,
            horizontalBlock.width * 0.5,
        );
        const leftX = horizontalBlock.x;
        const rightX =
            horizontalBlock.x + horizontalBlock.width - clampedPostWidth;

        blocks.push(
            this.#createPost({
                x: leftX,
                y: spanTop,
                width: clampedPostWidth,
                height: spanHeight,
                pickets,
                collidable,
            }),
            this.#createPost({
                x: rightX,
                y: spanTop,
                width: clampedPostWidth,
                height: spanHeight,
                pickets,
                collidable,
            }),
        );

        if (
            includeCenterPost &&
            horizontalBlock.width >= clampedPostWidth * 5
        ) {
            const centerX =
                horizontalBlock.x +
                (horizontalBlock.width - clampedPostWidth) * 0.5;
            blocks.push(
                this.#createPost({
                    x: centerX,
                    y: spanTop,
                    width: clampedPostWidth,
                    height: spanHeight,
                    pickets,
                    collidable,
                }),
            );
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

        switch (this.pattern) {
            case "horizontal_corridor": {
                const {
                    THICKNESS: t,
                    GAP: corrGap,
                    MIN_CENTER_Y,
                } = CONFIG.OBSTACLES.CORRIDOR;
                const minSealH = 28;
                const requestedGap = Number.isFinite(this.gap)
                    ? this.gap
                    : corrGap;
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

                const centerY = Math.min(
                    maxCenter,
                    Math.max(minCenter, this.gapY),
                );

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

                const upperBeam = {
                    x: 0,
                    y: upperY,
                    width: this.width,
                    height: t,
                    orientation: "horizontal",
                    pickets: false,
                    collidable: true,
                };
                const lowerBeam = {
                    x: 0,
                    y: lowerY,
                    width: this.width,
                    height: t,
                    orientation: "horizontal",
                    pickets: false,
                    collidable: true,
                };
                blocks.push(upperBeam, lowerBeam);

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
                break;
            }

            case "staggered_barricade": {
                const { BLOCK_WIDTH, BLOCK_HEIGHT, STEP_X } =
                    CONFIG.OBSTACLES.BARRICADE;
                if (topH > 0) {
                    blocks.push(
                        this.#createPost({
                            x: 0,
                            y: 0,
                            width: BLOCK_WIDTH,
                            height: topH,
                            pickets: usePickets,
                            capSide: "bottom",
                        }),
                    );
                }
                const midY =
                    this.rng() > 0.5
                        ? Math.max(30, this.gapY - BLOCK_HEIGHT * 0.5)
                        : Math.min(
                              this.canvasHeight - BLOCK_HEIGHT - 20,
                              this.gapY + 12,
                          );
                blocks.push(
                    this.#createPost({
                        x: STEP_X,
                        y: midY,
                        width: BLOCK_WIDTH,
                        height: Math.min(
                            BLOCK_HEIGHT,
                            this.canvasHeight - midY,
                        ),
                        pickets: false,
                    }),
                );
                if (bottomH > 0) {
                    blocks.push(
                        this.#createPost({
                            x: STEP_X * 1.6,
                            y: bottomY,
                            width: BLOCK_WIDTH,
                            height: bottomH,
                            pickets: usePickets,
                            capSide: "top",
                        }),
                    );
                }
                this.width = STEP_X * 1.6 + BLOCK_WIDTH;
                break;
            }

            case "split_gate": {
                const barH = 26;
                const postWidth = Math.min(
                    26,
                    Math.max(16, Math.round(this.width * 0.24)),
                );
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

                const hasTop = upperBlockH > 36;
                const hasBottom = this.canvasHeight - lowerBlockY > 36;

                if (hasTop) {
                    blocks.push(
                        this.#createPost({
                            x: 0,
                            y: 0,
                            width: this.width,
                            height: upperBlockH,
                            pickets: usePickets,
                            capSide: "bottom",
                        }),
                    );
                }

                const shift = (this.rng() - 0.5) * 44;
                const barY = Math.max(
                    upperBlockH + 28,
                    Math.min(
                        lowerBlockY - barH - 28,
                        this.gapY + shift - barH * 0.5,
                    ),
                );
                const crossbar = {
                    x: 0,
                    y: barY,
                    width: this.width,
                    height: barH,
                    orientation: "horizontal",
                    pickets: false,
                    collidable: true,
                };
                blocks.push(crossbar);

                // Опоры для центральной перекладины декоративны (collidable: false),
                // чтобы не перекрывать верхний и нижний проходы ворот.
                this.#attachPostsToHorizontal(blocks, crossbar, {
                    postWidth,
                    topY: hasTop ? Math.max(0, upperBlockH - 6) : barY,
                    bottomY: hasBottom
                        ? Math.min(this.canvasHeight, lowerBlockY + 6)
                        : barY + barH,
                    pickets: false,
                    collidable: false,
                });

                if (hasBottom) {
                    blocks.push(
                        this.#createPost({
                            x: 0,
                            y: lowerBlockY,
                            width: this.width,
                            height: this.canvasHeight - lowerBlockY,
                            pickets: usePickets,
                            capSide: "top",
                        }),
                    );
                }
                break;
            }

            case "picket_wall":
            case "classic_fence":
            default: {
                if (topH > 0) {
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
                if (bottomH > 0) {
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

    getGapBounds() {
        const half = this.gap * 0.5;
        return {
            top: this.gapY - half,
            bottom: this.gapY + half,
        };
    }

    getTopRect() {
        const { top } = this.getGapBounds();
        const height = Math.max(0, top);
        return height > 0
            ? { x: this.x, y: 0, width: this.width, height }
            : { x: this.x, y: 0, width: 0, height: 0 };
    }

    getBottomRect() {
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
}

export class Pipe extends Obstacle {
    constructor(x, gapY, canvasHeight, variant = null) {
        super({ x, gapY, canvasHeight, themeId: variant });
    }
}
