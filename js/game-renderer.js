import { CONFIG } from "./config.js";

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
    }

    setContext(ctx) {
        this.ctx = ctx;
    }

    drawBackground(width, height, groundScroll, cloudManager) {
        const ctx = this.ctx;
        if (!ctx) return;

        const groundHeight = CONFIG.WORLD?.GROUND_HEIGHT ?? 90;

        const skyGrad = ctx.createLinearGradient(
            0,
            0,
            0,
            height - groundHeight,
        );
        skyGrad.addColorStop(0, "#38BDF8");
        skyGrad.addColorStop(1, "#BAE6FD");
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, height - groundHeight);

        cloudManager.draw(ctx);

        const groundY = height - groundHeight;
        ctx.fillStyle = "#84CC16";
        ctx.fillRect(0, groundY, width, 18);

        ctx.fillStyle = "#B45309";
        ctx.fillRect(0, groundY + 18, width, groundHeight - 18);

        ctx.fillStyle = "#65A30D";
        for (let x = -groundScroll; x < width + 48; x += 48) {
            ctx.beginPath();
            ctx.moveTo(x, groundY);
            ctx.lineTo(x + 20, groundY);
            ctx.lineTo(x + 8, groundY + 18);
            ctx.lineTo(x - 12, groundY + 18);
            ctx.closePath();
            ctx.fill();
        }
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
