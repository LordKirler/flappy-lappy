export class SkyRenderer {
    constructor(stars, cirrusBands) {
        this.stars = stars;
        this.cirrusBands = cirrusBands;
    }

    draw(ctx, width, skyHeight, groundScroll, timeSec, theme) {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, skyHeight);
        for (const [stop, color] of theme.skyStops) {
            skyGrad.addColorStop(stop, color);
        }
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, skyHeight);

        const horizonGlow = ctx.createRadialGradient(
            width * 0.78,
            skyHeight * 0.92,
            10,
            width * 0.78,
            skyHeight * 0.92,
            Math.max(width, skyHeight) * 0.75,
        );
        horizonGlow.addColorStop(0, theme.horizonGlow);
        horizonGlow.addColorStop(1, "rgba(255, 244, 214, 0)");
        ctx.fillStyle = horizonGlow;
        ctx.fillRect(0, 0, width, skyHeight);

        ctx.save();
        for (const star of this.stars) {
            const twinkle =
                0.5 + 0.5 * Math.sin(timeSec * star.speed + star.phase);
            const alpha = (1 - star.y / 0.48) * theme.starMaxAlpha * twinkle;
            if (alpha <= 0.01) continue;
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(star.x * width, star.y * skyHeight, star.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        const sunX = width * 0.78;
        const sunY = Math.max(76, skyHeight * 0.23);
        const sunRadius = Math.max(24, Math.min(44, width * 0.042));

        ctx.save();
        const corona = ctx.createRadialGradient(
            sunX,
            sunY,
            sunRadius * 0.4,
            sunX,
            sunY,
            sunRadius * 5.2,
        );
        corona.addColorStop(0, theme.sun.coronaInner);
        corona.addColorStop(1, "rgba(254, 240, 199, 0)");
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunRadius * 5.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(sunX, sunY);
        ctx.rotate(timeSec * 0.04);
        for (let i = 0; i < 12; i++) {
            ctx.save();
            ctx.rotate((i / 12) * Math.PI * 2);
            const rayGrad = ctx.createLinearGradient(0, 0, sunRadius * 4.2, 0);
            rayGrad.addColorStop(0, theme.sun.rayColor);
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
        sunDisc.addColorStop(0, theme.sun.core);
        sunDisc.addColorStop(0.65, theme.sun.mid);
        sunDisc.addColorStop(1, theme.sun.edge);
        ctx.fillStyle = sunDisc;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const safeScroll = Number.isFinite(groundScroll) ? groundScroll : 0;
        ctx.save();
        for (const band of this.cirrusBands) {
            const span = width + 240;
            const drift =
                (timeSec * band.speed * 180 + safeScroll * 0.03) % span;
            const x =
                ((((band.offset * span - drift) % span) + span) % span) - 120;
            const y = skyHeight * band.yRatio;
            const w = width * band.widthRatio;
            ctx.fillStyle = `rgba(255, 255, 255, ${band.alpha})`;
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

        for (const layer of theme.mountains) {
            this._drawMountainLayer(
                ctx,
                width,
                skyHeight,
                safeScroll * layer.scrollFactor,
                layer,
            );
        }

        const mistGrad = ctx.createLinearGradient(
            0,
            skyHeight - 36,
            0,
            skyHeight,
        );
        mistGrad.addColorStop(0, "rgba(255, 250, 235, 0)");
        mistGrad.addColorStop(1, "rgba(255, 248, 225, 0.32)");
        ctx.fillStyle = mistGrad;
        ctx.fillRect(0, skyHeight - 36, width, 36);
    }

    _drawMountainLayer(ctx, width, skyHeight, scrollOffset, opts) {
        const step = 12;
        const baseY =
            skyHeight - Math.max(opts.minHeight, skyHeight * opts.baseRatio);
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
}
