import { CONFIG } from "./config.js";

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
        this._groundTile = null;
        this._groundTileHeight = 0;
        this._skyStars = this._createSkyStars(36);
        this._cirrusBands = this._createCirrusBands(5);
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

    _drawSky(ctx, width, skyHeight, groundScroll, timeSec) {
        // 1. Глубокий атмосферный градиент от зенита к тёплому горизонту
        const skyGrad = ctx.createLinearGradient(0, 0, 0, skyHeight);
        skyGrad.addColorStop(0, "#0F3D8A");
        skyGrad.addColorStop(0.28, "#1D6FD8");
        skyGrad.addColorStop(0.62, "#5CC2F2");
        skyGrad.addColorStop(0.86, "#CBEFFE");
        skyGrad.addColorStop(1, "#FFF3D6");
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, skyHeight);

        // 2. Тёплое боковое свечение атмосферы
        const horizonGlow = ctx.createRadialGradient(
            width * 0.78,
            skyHeight * 0.92,
            10,
            width * 0.78,
            skyHeight * 0.92,
            Math.max(width, skyHeight) * 0.75,
        );
        horizonGlow.addColorStop(0, "rgba(255, 224, 163, 0.52)");
        horizonGlow.addColorStop(0.45, "rgba(255, 244, 214, 0.18)");
        horizonGlow.addColorStop(1, "rgba(255, 244, 214, 0)");
        ctx.fillStyle = horizonGlow;
        ctx.fillRect(0, 0, width, skyHeight);

        // 3. Лёгкие звёздочки / высотный блеск в верхнем слое
        ctx.save();
        for (const star of this._skyStars) {
            const twinkle =
                0.5 + 0.5 * Math.sin(timeSec * star.speed + star.phase);
            const alpha = (1 - star.y / 0.48) * 0.24 * twinkle;
            if (alpha <= 0.01) continue;
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(star.x * width, star.y * skyHeight, star.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        // 4. Солнце, ореол и медленно вращающиеся лучи
        const sunX = width * 0.78;
        const sunY = Math.max(76, skyHeight * 0.23);
        const sunRadius = Math.max(24, Math.min(44, width * 0.042));

        ctx.save();
        const outerCorona = ctx.createRadialGradient(
            sunX,
            sunY,
            sunRadius * 0.4,
            sunX,
            sunY,
            sunRadius * 5.2,
        );
        outerCorona.addColorStop(0, "rgba(255, 250, 224, 0.85)");
        outerCorona.addColorStop(0.22, "rgba(255, 226, 148, 0.34)");
        outerCorona.addColorStop(0.6, "rgba(254, 240, 199, 0.1)");
        outerCorona.addColorStop(1, "rgba(254, 240, 199, 0)");
        ctx.fillStyle = outerCorona;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunRadius * 5.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(sunX, sunY);
        ctx.rotate(timeSec * 0.04);
        const rayCount = 12;
        for (let i = 0; i < rayCount; i++) {
            const angle = (i / rayCount) * Math.PI * 2;
            ctx.save();
            ctx.rotate(angle);
            const rayGrad = ctx.createLinearGradient(0, 0, sunRadius * 4.2, 0);
            rayGrad.addColorStop(0, "rgba(255, 248, 214, 0.22)");
            rayGrad.addColorStop(1, "rgba(255, 248, 214, 0)");
            ctx.fillStyle = rayGrad;
            ctx.beginPath();
            ctx.moveTo(sunRadius * 0.9, -4.5);
            ctx.lineTo(sunRadius * 4.2, -1.2);
            ctx.lineTo(sunRadius * 4.2, 1.2);
            ctx.lineTo(sunRadius * 0.9, 4.5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
        ctx.restore();

        ctx.save();
        const sunDisc = ctx.createRadialGradient(
            sunX - sunRadius * 0.2,
            sunY - sunRadius * 0.2,
            sunRadius * 0.1,
            sunX,
            sunY,
            sunRadius,
        );
        sunDisc.addColorStop(0, "#FFFFFF");
        sunDisc.addColorStop(0.65, "#FEF08A");
        sunDisc.addColorStop(1, "#FBBF24");
        ctx.fillStyle = sunDisc;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 5. Тонкие перистые облака на заднем плане
        const safeScroll = Number.isFinite(groundScroll) ? groundScroll : 0;
        ctx.save();
        for (const band of this._cirrusBands) {
            const span = width + 240;
            const drift =
                (timeSec * band.speed * 180 + safeScroll * 0.03) % span;
            const x =
                ((((band.offset * span - drift) % span) + span) % span) - 120;
            const y = skyHeight * band.yRatio;
            const w = width * band.widthRatio;

            const grad = ctx.createLinearGradient(x, y, x + w, y);
            grad.addColorStop(0, "rgba(255, 255, 255, 0)");
            grad.addColorStop(0.3, `rgba(255, 255, 255, ${band.alpha})`);
            grad.addColorStop(0.7, `rgba(255, 248, 235, ${band.alpha * 1.15})`);
            grad.addColorStop(1, "rgba(255, 255, 255, 0)");

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(
                x + w * 0.5,
                y,
                w * 0.5,
                band.height * 0.5,
                0,
                0,
                Math.PI * 2,
            );
            ctx.fill();
        }
        ctx.restore();

        // 6. Дальние горы с воздушной перспективой (параллакс)
        this._drawMountainLayer(ctx, width, skyHeight, safeScroll * 0.08, {
            baseHeight: Math.max(58, skyHeight * 0.22),
            amp1: 28,
            amp2: 14,
            freq1: 0.0045,
            freq2: 0.011,
            colorTop: "rgba(125, 178, 219, 0.55)",
            colorBottom: "rgba(186, 224, 242, 0.72)",
        });

        this._drawMountainLayer(ctx, width, skyHeight, safeScroll * 0.16, {
            baseHeight: Math.max(36, skyHeight * 0.14),
            amp1: 18,
            amp2: 9,
            freq1: 0.007,
            freq2: 0.016,
            colorTop: "rgba(88, 152, 168, 0.52)",
            colorBottom: "rgba(167, 214, 198, 0.78)",
        });

        // 7. Мягкая приземная дымка для плавного стыка с дёрном
        const mistGrad = ctx.createLinearGradient(
            0,
            skyHeight - 36,
            0,
            skyHeight,
        );
        mistGrad.addColorStop(0, "rgba(255, 250, 235, 0)");
        mistGrad.addColorStop(1, "rgba(255, 248, 225, 0.42)");
        ctx.fillStyle = mistGrad;
        ctx.fillRect(0, skyHeight - 36, width, 36);
    }

    _drawMountainLayer(ctx, width, skyHeight, scrollOffset, opts) {
        const step = 12;
        const baseY = skyHeight - opts.baseHeight;

        const grad = ctx.createLinearGradient(
            0,
            baseY - opts.amp1,
            0,
            skyHeight,
        );
        grad.addColorStop(0, opts.colorTop);
        grad.addColorStop(1, opts.colorBottom);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, skyHeight);
        for (let x = 0; x <= width + step; x += step) {
            const worldX = x + scrollOffset;
            const h =
                Math.sin(worldX * opts.freq1) * opts.amp1 +
                Math.cos(worldX * opts.freq2 + 1.4) * opts.amp2;
            ctx.lineTo(x, baseY - h);
        }
        ctx.lineTo(width, skyHeight);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();
    }

    _buildGroundTile(groundHeight) {
        if (typeof document === "undefined") return null;

        const canvas = document.createElement("canvas");
        canvas.width = TILE_WIDTH;
        canvas.height = groundHeight + 12; // небольшой запас для выступающих травинок
        const g = canvas.getContext("2d");
        if (!g) return null;

        const rand = mulberry32(48151623);
        const topOffset = 12;
        const grassHeight = Math.min(26, Math.max(18, groundHeight * 0.26));
        const soilY = topOffset + grassHeight - 4;
        const soilHeight = canvas.height - soilY;

        // 1. Глубокая почва с градиентом
        const soilGrad = g.createLinearGradient(0, soilY, 0, canvas.height);
        soilGrad.addColorStop(0, "#A15822");
        soilGrad.addColorStop(0.45, "#854418");
        soilGrad.addColorStop(1, "#5A2C0E");
        g.fillStyle = soilGrad;
        g.fillRect(0, soilY, TILE_WIDTH, soilHeight);

        // 2. Волнистый нижний пласт земли (бесшовный по синусоиде)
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

        // 3. Тонкие корешки под дёрном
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

        // 4. Галька и комки земли с объёмом (с обёрткой по краям тайла)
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
                          ? "#7A4624"
                          : "#9E6337";
                g.beginPath();
                g.ellipse(0, 0, w * 0.52, h * 0.48, 0, 0, Math.PI * 2);
                g.fill();

                g.fillStyle = "rgba(255, 245, 230, 0.25)";
                g.beginPath();
                g.ellipse(
                    -w * 0.1,
                    -h * 0.18,
                    w * 0.25,
                    h * 0.15,
                    0,
                    0,
                    Math.PI * 2,
                );
                g.fill();
                g.restore();
            }
        }

        // 5. Тёплая тень от дёрна на почве
        const edgeShadow = g.createLinearGradient(0, soilY - 2, 0, soilY + 14);
        edgeShadow.addColorStop(0, "rgba(26, 46, 5, 0.55)");
        edgeShadow.addColorStop(1, "rgba(26, 46, 5, 0)");
        g.fillStyle = edgeShadow;
        g.fillRect(0, soilY - 2, TILE_WIDTH, 16);

        // 6. Основная полоса травы / дёрна
        const grassGrad = g.createLinearGradient(
            0,
            topOffset,
            0,
            topOffset + grassHeight,
        );
        grassGrad.addColorStop(0, "#A3E635");
        grassGrad.addColorStop(0.55, "#65A30D");
        grassGrad.addColorStop(1, "#3F6212");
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

        // 7. Диагональные ленты оттенков внутри дёрна
        g.save();
        g.beginPath();
        g.rect(0, topOffset, TILE_WIDTH, grassHeight - 2);
        g.clip();
        g.fillStyle = "rgba(217, 249, 157, 0.22)";
        for (let x = -48; x < TILE_WIDTH + 48; x += 48) {
            g.beginPath();
            g.moveTo(x, topOffset);
            g.lineTo(x + 18, topOffset);
            g.lineTo(x + 6, topOffset + grassHeight);
            g.lineTo(x - 12, topOffset + grassHeight);
            g.closePath();
            g.fill();
        }
        g.restore();

        // 8. Яркий верхний кант травы
        g.strokeStyle = "#ECFCCB";
        g.lineWidth = 2;
        g.beginPath();
        for (let x = 0; x <= TILE_WIDTH; x += 12) {
            const bump = Math.sin((x / TILE_WIDTH) * Math.PI * 10) * 2.2;
            if (x === 0) g.moveTo(x, topOffset + bump + 1);
            else g.lineTo(x, topOffset + bump + 1);
        }
        g.stroke();

        // 9. Торчащие травинки (с обёрткой по краям тайла)
        for (let i = 0; i < 34; i++) {
            const bx = rand() * TILE_WIDTH;
            const bladeH = 5 + rand() * 7;
            const lean = (rand() - 0.5) * 7;
            const isLight = rand() > 0.45;

            for (const offset of [-TILE_WIDTH, 0, TILE_WIDTH]) {
                g.strokeStyle = isLight ? "#BEF264" : "#4D7C0F";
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

        // Несколько мелких цветочков на траве (с обёрткой по краям тайла)
        const flowerColors = ["#FEF08A", "#FFFFFF", "#FDE047"];
        for (let i = 0; i < 4; i++) {
            const fx = rand() * TILE_WIDTH;
            const fy = topOffset + 5 + rand() * 6;
            g.fillStyle = flowerColors[i % flowerColors.length];
            for (const offset of [-TILE_WIDTH, 0, TILE_WIDTH]) {
                g.beginPath();
                g.arc(fx + offset, fy, 2.2, 0, Math.PI * 2);
                g.fill();
            }
        }

        return canvas;
    }

    drawGround(ctx, width, height, groundHeight, groundScroll) {
        const groundY = height - groundHeight;

        if (!this._groundTile || this._groundTileHeight !== groundHeight) {
            this._groundTile = this._buildGroundTile(groundHeight);
            this._groundTileHeight = groundHeight;
        }

        // Контактная тень от земли вверх в небо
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

        if (this._groundTile) {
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
            const tileH = this._groundTile.height;
            const tileCount = Math.ceil((width + TILE_WIDTH) / TILE_WIDTH) + 1;

            ctx.save();
            ctx.imageSmoothingEnabled = false;
            for (let i = 0; i < tileCount; i++) {
                const rawX = -scrollMod + i * TILE_WIDTH;
                const x = snapToDevicePixel(rawX, scaleX);
                if (x >= width) break;
                ctx.drawImage(this._groundTile, x, drawTop, TILE_WIDTH, tileH);
            }
            ctx.restore();
        } else {
            const fallbackGrad = ctx.createLinearGradient(
                0,
                groundY,
                0,
                height,
            );
            fallbackGrad.addColorStop(0, "#65A30D");
            fallbackGrad.addColorStop(0.25, "#854418");
            fallbackGrad.addColorStop(1, "#5A2C0E");
            ctx.fillStyle = fallbackGrad;
            ctx.fillRect(0, groundY, width, groundHeight);
        }

        // Лёгкое затемнение у самого низа экрана для глубины
        const bottomFade = ctx.createLinearGradient(0, height - 18, 0, height);
        bottomFade.addColorStop(0, "rgba(0, 0, 0, 0)");
        bottomFade.addColorStop(1, "rgba(0, 0, 0, 0.28)");
        ctx.fillStyle = bottomFade;
        ctx.fillRect(0, height - 18, width, 18);
    }

    drawBackground(width, height, groundScroll, cloudManager) {
        const ctx = this.ctx;
        if (!ctx) return;

        const groundHeight = CONFIG.WORLD?.GROUND_HEIGHT ?? 90;
        const skyHeight = Math.max(0, height - groundHeight);
        const timeSec =
            typeof performance !== "undefined" ? performance.now() * 0.001 : 0;

        this._drawSky(ctx, width, skyHeight, groundScroll, timeSec);

        cloudManager.draw(ctx);

        this.drawGround(ctx, width, height, groundHeight, groundScroll);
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
        } = state;

        ctx.save();
        ctx.scale(dpr, dpr);

        this.drawBackground(width, height, groundScroll, cloudManager);

        for (const pipe of pipes) {
            pipe.draw(ctx);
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
