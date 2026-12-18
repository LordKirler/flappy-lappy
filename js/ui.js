const UI_TEXT = {
    ru: {
        revive: "❤️ Возродиться (реклама)",
        reviveLoading: "Загрузка рекламы...",
        leaderboardEmpty: "Пока нет записей в лидерборде",
        soundMute: "Выключить звук",
        soundUnmute: "Включить звук",
    },
    en: {
        revive: "❤️ Revive (Ad)",
        reviveLoading: "Loading ad...",
        leaderboardEmpty: "No leaderboard entries yet",
        soundMute: "Mute sound",
        soundUnmute: "Unmute sound",
    },
};

function getCurrentLang() {
    const htmlLang = document.documentElement.lang;
    const savedLang = localStorage.getItem("flappy_lappy_lang");
    const raw = (htmlLang || savedLang || "ru").toLowerCase().split("-")[0];
    return raw === "en" ? "en" : "ru";
}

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
        this.diveBtn = document.getElementById("dive-btn");
        this.shootBtn = document.getElementById("shoot-btn");
        this.soundBtn = document.getElementById("sound-btn");

        this.onStart = null;
        this.onRestart = null;
        this.onRevive = null;
        this.onPause = null;
        this.onResume = null;
        this.onGoMenu = null;
        this.onToggleSound = null;

        this._lastEntries = null;
        this._isMuted = false;
        this._isReviveLoading = false;
        this._canRevive = true;

        this._bindButtons();
        this._bindLanguageEvents();
    }

    _t() {
        return UI_TEXT[getCurrentLang()] || UI_TEXT.ru;
    }

    _bindInstantButton(btn, handler) {
        if (!btn) return;
        let handledByPointer = false;

        btn.addEventListener("pointerdown", (e) => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();
            handledByPointer = true;
            btn.classList.add("is-pressed");
            handler(e);
        });

        const clearPress = () => btn.classList.remove("is-pressed");
        btn.addEventListener("pointerup", clearPress);
        btn.addEventListener("pointercancel", clearPress);
        btn.addEventListener("pointerleave", clearPress);

        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (handledByPointer) {
                handledByPointer = false;
                return;
            }
            handler(e);
        });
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

        this._bindInstantButton(this.pauseBtn, () => {
            if (this.onPause) this.onPause();
        });

        this.resumeBtn?.addEventListener("click", () => {
            if (this.onResume) this.onResume();
        });

        this.menuFromPauseBtn?.addEventListener("click", () => {
            if (this.onGoMenu) this.onGoMenu();
        });

        this._bindInstantButton(this.soundBtn, () => {
            if (this.onToggleSound) this.onToggleSound();
        });
    }

    _bindLanguageEvents() {
        window.addEventListener("languagechange:app", () => {
            this._syncReviveButton();
            this.updateSoundButton(this._isMuted);
            if (this._lastEntries !== null) {
                this.renderLeaderboard(this._lastEntries);
            }
        });
    }

    _syncReviveButton() {
        if (!this.reviveBtn) return;
        const dict = this._t();
        this.reviveBtn.hidden = !this._canRevive;
        this.reviveBtn.disabled = !this._canRevive || this._isReviveLoading;
        this.reviveBtn.textContent = this._isReviveLoading
            ? dict.reviveLoading
            : dict.revive;
    }

    showScreen(name) {
        Object.entries(this.screens).forEach(([key, el]) => {
            if (!el) return;
            el.classList.toggle("hidden", key !== name);
        });

        const isHud = name === "hud";
        if (this.shootBtn) {
            this.shootBtn.classList.toggle("hidden", !isHud);
        }
        if (this.diveBtn) {
            this.diveBtn.classList.toggle("hidden", !isHud);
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
        this._canRevive = Boolean(canRevive);
        this._isReviveLoading = false;
        this._syncReviveButton();
        this.showScreen("gameover");
    }

    setReviveLoading(isLoading) {
        this._isReviveLoading = Boolean(isLoading);
        this._syncReviveButton();
    }

    renderLeaderboard(entries = []) {
        this._lastEntries = Array.isArray(entries) ? entries : [];
        if (!this.leaderboardListEl) return;
        this.leaderboardListEl.innerHTML = "";

        if (!this._lastEntries.length) {
            const li = document.createElement("li");
            li.textContent = this._t().leaderboardEmpty;
            this.leaderboardListEl.appendChild(li);
            return;
        }

        this._lastEntries.forEach((item) => {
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
        this._isMuted = Boolean(isMuted);
        if (!this.soundBtn) return;
        const dict = this._t();
        this.soundBtn.textContent = this._isMuted ? "🔇" : "🔊";
        this.soundBtn.setAttribute(
            "aria-label",
            this._isMuted ? dict.soundUnmute : dict.soundMute,
        );
    }
}
