export class UIManager {
    constructor() {
        this.screens = {
            menu: document.getElementById("menu-screen"),
            hud: document.getElementById("hud-screen"),
            pause: document.getElementById("pause-screen"),
            gameover: document.getElementById("gameover-screen"),
        };

        this.scoreValueEl = document.getElementById("score-value");
        this.bestValueEl = document.getElementById("best-value");
        this.menuBestScoreEl = document.getElementById("menu-best-score");
        this.finalScoreEl = document.getElementById("final-score");
        this.finalBestScoreEl = document.getElementById("final-best-score");
        this.leaderboardPanelEl = document.getElementById("leaderboard-panel");
        this.leaderboardListEl = document.getElementById("leaderboard-list");

        this.startBtn = document.getElementById("start-btn");
        this.leaderboardBtn = document.getElementById("leaderboard-btn");
        this.restartBtn = document.getElementById("restart-btn");
        this.reviveBtn = document.getElementById("revive-btn");
        this.pauseBtn = document.getElementById("pause-btn");
        this.resumeBtn = document.getElementById("resume-btn");
        this.menuFromPauseBtn = document.getElementById("menu-from-pause-btn");
        this.shootBtn = document.getElementById("shoot-btn");
        this.soundBtn = document.getElementById("sound-btn");

        this.onStart = null;
        this.onRestart = null;
        this.onRevive = null;
        this.onPause = null;
        this.onResume = null;
        this.onGoMenu = null;
        this.onToggleSound = null;

        this._bindButtons();
    }

    _bindButtons() {
        this.startBtn?.addEventListener("click", () => {
            if (this.onStart) this.onStart();
        });

        this.leaderboardBtn?.addEventListener("click", () => {
            this.toggleLeaderboard();
        });

        this.restartBtn?.addEventListener("click", () => {
            if (this.onRestart) this.onRestart();
        });

        this.reviveBtn?.addEventListener("click", () => {
            if (this.onRevive) this.onRevive();
        });

        this.pauseBtn?.addEventListener("click", (e) => {
            e.stopPropagation();
            if (this.onPause) this.onPause();
        });

        this.resumeBtn?.addEventListener("click", () => {
            if (this.onResume) this.onResume();
        });

        this.menuFromPauseBtn?.addEventListener("click", () => {
            if (this.onGoMenu) this.onGoMenu();
        });

        this.soundBtn?.addEventListener("click", (e) => {
            e.stopPropagation();
            if (this.onToggleSound) this.onToggleSound();
        });
    }

    showScreen(name) {
        Object.entries(this.screens).forEach(([key, el]) => {
            if (!el) return;
            el.classList.toggle("hidden", key !== name);
        });

        if (this.shootBtn) {
            this.shootBtn.classList.toggle("hidden", name !== "hud");
        }
    }

    toggleLeaderboard() {
        this.leaderboardPanelEl?.classList.toggle("hidden");
    }

    updateScore(score, bestScore) {
        const s = String(score);
        const b = String(bestScore);
        if (this.scoreValueEl) this.scoreValueEl.textContent = s;
        if (this.bestValueEl) this.bestValueEl.textContent = b;
        if (this.menuBestScoreEl) this.menuBestScoreEl.textContent = b;
    }

    showGameOver(score, bestScore, canRevive = true) {
        if (this.finalScoreEl) this.finalScoreEl.textContent = String(score);
        if (this.finalBestScoreEl) {
            this.finalBestScoreEl.textContent = String(bestScore);
        }
        if (this.reviveBtn) {
            this.reviveBtn.hidden = !canRevive;
            this.reviveBtn.disabled = !canRevive;
            this.reviveBtn.textContent = "❤️ Возродиться (реклама)";
        }
        this.showScreen("gameover");
    }

    setReviveLoading(isLoading) {
        if (!this.reviveBtn) return;
        this.reviveBtn.disabled = isLoading;
        this.reviveBtn.textContent = isLoading
            ? "Загрузка рекламы..."
            : "❤️ Возродиться (реклама)";
    }

    renderLeaderboard(entries = []) {
        if (!this.leaderboardListEl) return;
        this.leaderboardListEl.innerHTML = "";

        if (!entries.length) {
            const li = document.createElement("li");
            li.textContent = "Пока нет записей в лидерборде";
            this.leaderboardListEl.appendChild(li);
            return;
        }

        entries.forEach((item) => {
            const li = document.createElement("li");
            const rank = document.createElement("span");
            rank.className = "lb-rank";
            rank.textContent = `#${item.rank}`;

            const name = document.createElement("span");
            name.className = "lb-name";
            name.textContent = item.name;

            const score = document.createElement("span");
            score.className = "lb-score";
            score.textContent = String(item.score);

            li.append(rank, name, score);
            this.leaderboardListEl.appendChild(li);
        });
    }

    updateSoundButton(isMuted) {
        if (!this.soundBtn) return;
        this.soundBtn.textContent = isMuted ? "🔇" : "🔊";
        this.soundBtn.setAttribute(
            "aria-label",
            isMuted ? "Включить звук" : "Выключить звук",
        );
    }
}
