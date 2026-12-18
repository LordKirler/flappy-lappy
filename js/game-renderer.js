import { CONFIG } from "./config.js";
import { LOCATION_THEMES } from "./locations/locationThemes.js";
import { SkyRenderer } from "./locations/skyRenderer.js";
import { GroundTileCache } from "./locations/groundTileCache.js";

const TILE_WIDTH = 240;

function mulberry32(seed) {
    let a = seed >>> 0;
    return function rand() {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function snapToDevicePixel(value, scale) {
    const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1;
    return Math.round(value * safeScale) / safeScale;
}

export class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        const angle = Math.random() * Math.PI * 2;
        const speed = 60 + Math.random() * 160;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.radius = 3 + Math.random() * 4;
        this.color = color;
        this.life = 0.35 + Math.random() * 0.2;
        this.maxLife = this.life;
    }

    update(dt) {
        this.life -= dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.vy += 300 * dt;
    }

    draw(ctx) {
        if (this.life <= 0) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

export class GameRenderer {
    constructor(ctx) {
        this.ctx = ctx;
        this._skyStars = this._createSkyStars(36);
        this._cirrusBands = this._createCirrusBands(5);
        this._skyRenderer = new SkyRenderer(this._skyStars, this._cirrusBands);
        this._groundCache = new GroundTileCache(mulberry32);
    }

    setContext(ctx) {
        this.ctx = ctx;
    }

    _createSkyStars(count) {
        const rand = mulberry32(9021077);
        const stars = [];
        for (let i = 0; i < count; i++) {
            stars.push({
                x: rand(),
                y: rand() * 0.48,
                r: 0.7 + rand() * 1.3,
                phase: rand() * Math.PI * 2,
                speed: 0.8 + rand() * 1.6,
            });
        }
        return stars;
    }

    _createCirrusBands(count) {
        const rand = mulberry32(133742);
        const bands = [];
        for (let i = 0; i < count; i++) {
            bands.push({
                yRatio: 0.14 + rand() * 0.38,
                widthRatio: 0.28 + rand() * 0.34,
                height: 8 + rand() * 12,
                speed: 0.015 + rand() * 0.025,
                offset: rand(),
                alpha: 0.08 + rand() * 0.1,
            });
        }
        return bands;
    }

    _buildGroundTile(groundHeight, groundTheme, rand) {
        if (typeof document === "undefined") return null;

        const canvas = document.createElement("canvas");
        canvas.width = TILE_WIDTH;
        canvas.height = groundHeight + 12;
        const g = canvas.getContext("2d");
        if (!g) return null;

        const topOffset = 12;
        const grassHeight = Math.min(26, Math.max(18, groundHeight * 0.26));
        const soilY = topOffset + grassHeight - 4;
        const soilHeight = canvas.height - soilY;

        const soilGrad = g.createLinearGradient(0, soilY, 0, canvas.height);
        soilGrad.addColorStop(0, groundTheme.soilTop);
        soilGrad.addColorStop(0.45, groundTheme.soilMid);
        soilGrad.addColorStop(1, groundTheme.soilBottom);
        g.fillStyle = soilGrad;
        g.fillRect(0, soilY, TILE_WIDTH, soilHeight);

        const subLayerY = soilY + soilHeight * 0.56;
        g.beginPath();
        g.moveTo(0, canvas.height);
        for (let x = 0; x <= TILE_WIDTH; x += 6) {
            const wave =
                Math.sin((x / TILE_WIDTH) * Math.PI * 4) * 4 +
                Math.cos((x / TILE_WIDTH) * Math.PI * 2) * 2.5;
            g.lineTo(x, subLayerY + wave);
        }
        g.lineTo(TILE_WIDTH, canvas.height);
        g.closePath();
        g.fillStyle = "rgba(42, 18, 6, 0.34)";
        g.fill();

        g.strokeStyle = "rgba(235, 198, 152, 0.22)";
        g.lineWidth = 1.25;
        for (let i = 0; i < 10; i++) {
            const startX = rand() * TILE_WIDTH;
            const startY = soilY + 2 + rand() * 8;
            const len = 14 + rand() * 22;
            const dir = rand() > 0.5 ? 1 : -1;

            for (const offset of [-TILE_WIDTH, 0, TILE_WIDTH]) {
                g.beginPath();
                g.moveTo(startX + offset, startY);
                g.quadraticCurveTo(
                    startX + offset + dir * 7,
                    startY + len * 0.55,
                    startX + offset + dir * 3,
                    startY + len,
                );
                g.stroke();
            }
        }

        for (let i = 0; i < 26; i++) {
            const rx = rand() * TILE_WIDTH;
            const ry = soilY + 8 + rand() * Math.max(8, soilHeight - 18);
            const w = 4 + rand() * 9;
            const h = 2.5 + rand() * 5;
            const rot = (rand() - 0.5) * 0.5;
            const tone = rand();

            for (const offset of [-TILE_WIDTH, 0, TILE_WIDTH]) {
                g.save();
                g.translate(rx + offset, ry);
                g.rotate(rot);

                g.fillStyle = "rgba(32, 14, 4, 0.35)";
                g.beginPath();
                g.ellipse(0, 1.8, w * 0.55, h * 0.52, 0, 0, Math.PI * 2);
                g.fill();

                g.fillStyle =
                    tone > 0.65
                        ? "#C89D7C"
                        : tone > 0.3
                          ? groundTheme.soilMid
                          : groundTheme.soilTop;
                g.beginPath();
                g.ellipse(0, 0, w * 0.52, h * 0.48, 0, 0, Math.PI * 2);
                g.fill();
                g.restore();
            }
        }

        const edgeShadow = g.createLinearGradient(0, soilY - 2, 0, soilY + 14);
        edgeShadow.addColorStop(0, "rgba(26, 46, 5, 0.55)");
        edgeShadow.addColorStop(1, "rgba(26, 46, 5, 0)");
        g.fillStyle = edgeShadow;
        g.fillRect(0, soilY - 2, TILE_WIDTH, 16);

        const grassGrad = g.createLinearGradient(
            0,
            topOffset,
            0,
            topOffset + grassHeight,
        );
        grassGrad.addColorStop(0, groundTheme.grassTop);
        grassGrad.addColorStop(0.55, groundTheme.grassMid);
        grassGrad.addColorStop(1, groundTheme.grassBottom);
        g.fillStyle = grassGrad;
        g.beginPath();
        g.moveTo(0, topOffset + grassHeight);
        for (let x = 0; x <= TILE_WIDTH; x += 12) {
            const bump = Math.sin((x / TILE_WIDTH) * Math.PI * 10) * 2.2;
            g.lineTo(x, topOffset + bump);
        }
        g.lineTo(TILE_WIDTH, topOffset + grassHeight);
        g.closePath();
        g.fill();

        g.strokeStyle = groundTheme.grassRim;
        g.lineWidth = 2;
        g.beginPath();
        for (let x = 0; x <= TILE_WIDTH; x += 12) {
            const bump = Math.sin((x / TILE_WIDTH) * Math.PI * 10) * 2.2;
            if (x === 0) g.moveTo(x, topOffset + bump + 1);
            else g.lineTo(x, topOffset + bump + 1);
        }
        g.stroke();

        for (let i = 0; i < 34; i++) {
            const bx = rand() * TILE_WIDTH;
            const bladeH = 5 + rand() * 7;
            const lean = (rand() - 0.5) * 7;
            const isLight = rand() > 0.45;

            for (const offset of [-TILE_WIDTH, 0, TILE_WIDTH]) {
                g.strokeStyle = isLight
                    ? groundTheme.bladeLight
                    : groundTheme.bladeDark;
                g.lineWidth = 1.8;
                g.lineCap = "round";
                g.beginPath();
                g.moveTo(bx + offset, topOffset + 2);
                g.quadraticCurveTo(
                    bx + offset + lean * 0.5,
                    topOffset - bladeH * 0.6,
                    bx + offset + lean,
                    topOffset - bladeH,
                );
                g.stroke();
            }
        }

        const flowers = groundTheme.flowers || ["#FEF08A", "#FFFFFF"];
        for (let i = 0; i < 4; i++) {
            const fx = rand() * TILE_WIDTH;
            const fy = topOffset + 5 + rand() * 6;
            g.fillStyle = flowers[i % flowers.length];
            for (const offset of [-TILE_WIDTH, 0, TILE_WIDTH]) {
                g.beginPath();
                g.arc(fx + offset, fy, 2.2, 0, Math.PI * 2);
                g.fill();
            }
        }

        return canvas;
    }

    drawGround(ctx, width, height, groundHeight, groundScroll, theme) {
        const groundY = height - groundHeight;
        const tile = this._groundCache.getTile(
            theme,
            groundHeight,
            (h, groundTheme, rand) =>
                this._buildGroundTile(h, groundTheme, rand),
        );

        const skyShadow = ctx.createLinearGradient(
            0,
            groundY - 14,
            0,
            groundY + 2,
        );
        skyShadow.addColorStop(0, "rgba(15, 23, 42, 0)");
        skyShadow.addColorStop(1, "rgba(15, 23, 42, 0.16)");
        ctx.fillStyle = skyShadow;
        ctx.fillRect(0, groundY - 14, width, 16);

        if (tile) {
            const transform =
                typeof ctx.getTransform === "function"
                    ? ctx.getTransform()
                    : null;
            const scaleX = transform?.a || 1;
            const scaleY = transform?.d || 1;

            const safeScroll = Number.isFinite(groundScroll) ? groundScroll : 0;
            const scrollMod =
                ((safeScroll % TILE_WIDTH) + TILE_WIDTH) % TILE_WIDTH;
            const drawTop = snapToDevicePixel(groundY - 12, scaleY);
            const tileH = tile.height;
            const tileCount = Math.ceil((width + TILE_WIDTH) / TILE_WIDTH) + 1;

            ctx.save();
            ctx.imageSmoothingEnabled = false;
            for (let i = 0; i < tileCount; i++) {
                const rawX = -scrollMod + i * TILE_WIDTH;
                const x = snapToDevicePixel(rawX, scaleX);
                if (x >= width) break;
                ctx.drawImage(tile, x, drawTop, TILE_WIDTH, tileH);
            }
            ctx.restore();
        }

        const bottomFade = ctx.createLinearGradient(0, height - 18, 0, height);
        bottomFade.addColorStop(0, "rgba(0, 0, 0, 0)");
        bottomFade.addColorStop(1, "rgba(0, 0, 0, 0.28)");
        ctx.fillStyle = bottomFade;
        ctx.fillRect(0, height - 18, width, 18);
    }

    _drawLocationLayer(
        ctx,
        width,
        height,
        groundHeight,
        groundScroll,
        timeSec,
        theme,
        includeClouds,
        cloudManager,
    ) {
        const skyHeight = Math.max(0, height - groundHeight);
        this._skyRenderer.draw(
            ctx,
            width,
            skyHeight,
            groundScroll,
            timeSec,
            theme,
        );
        if (includeClouds && cloudManager) {
            cloudManager.draw(ctx);
        }
        this.drawGround(ctx, width, height, groundHeight, groundScroll, theme);
    }

    drawBackground(
        width,
        height,
        groundScroll,
        cloudManager,
        location = LOCATION_THEMES[0],
        prevLocation = location,
        locationTransition = 0,
    ) {
        const ctx = this.ctx;
        if (!ctx) return;

        const groundHeight = CONFIG.WORLD?.GROUND_HEIGHT ?? 90;
        const timeSec =
            typeof performance !== "undefined" ? performance.now() * 0.001 : 0;

        if (
            locationTransition > 0 &&
            prevLocation &&
            prevLocation !== location
        ) {
            this._drawLocationLayer(
                ctx,
                width,
                height,
                groundHeight,
                groundScroll,
                timeSec,
                prevLocation,
                false,
                null,
            );
            ctx.save();
            ctx.globalAlpha = 1 - Math.min(1, Math.max(0, locationTransition));
            this._drawLocationLayer(
                ctx,
                width,
                height,
                groundHeight,
                groundScroll,
                timeSec,
                location,
                true,
                cloudManager,
            );
            ctx.restore();
            return;
        }

        this._drawLocationLayer(
            ctx,
            width,
            height,
            groundHeight,
            groundScroll,
            timeSec,
            location,
            true,
            cloudManager,
        );
    }

    drawFrame(state) {
        const ctx = this.ctx;
        if (!ctx) return;

        const {
            width,
            height,
            dpr,
            groundScroll,
            cloudManager,
            pipes,
            enemies,
            apples,
            squirrel,
            particles,
            invulnTimer,
            location,
            prevLocation,
            locationTransition,
        } = state;

        ctx.save();
        ctx.scale(dpr, dpr);

        this.drawBackground(
            width,
            height,
            groundScroll,
            cloudManager,
            location,
            prevLocation,
            locationTransition,
        );

        const fenceOptions = {
            location,
            prevLocation,
            locationTransition,
        };

        for (const pipe of pipes) {
            if (typeof pipe.resolveActiveTheme === "function") {
                pipe.draw(ctx, fenceOptions);
            } else {
                pipe.draw(ctx);
            }
        }

        for (const enemy of enemies) {
            enemy.draw(ctx);
        }

        for (const apple of apples) {
            apple.draw(ctx);
        }

        if (invulnTimer <= 0 || Math.floor(invulnTimer * 16) % 2 === 0) {
            squirrel.draw(ctx);
        }

        for (const p of particles) {
            p.draw(ctx);
        }

        ctx.restore();
    }
}
