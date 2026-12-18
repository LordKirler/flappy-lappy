import { CONFIG } from "./config.js";

const SUPPORTED_LANGS = ["ru", "en"];

export class YandexService {
    constructor() {
        this.ysdk = null;
        this.player = null;
        this.leaderboards = null;
        this.isInitialized = false;
        this.lastInterstitialTime = 0;

        this.onAudioPause = null;
        this.onAudioResume = null;
        this.onGamePause = null;
        this.onGameResume = null;
    }

    async init() {
        if (this.isInitialized) return;

        if (typeof window.YaGames === "undefined") {
            console.warn(
                "[YandexService] YaGames SDK не найден. Работаем в локальном режиме.",
            );
            this.isInitialized = true;
            return;
        }

        try {
            this.ysdk = await window.YaGames.init();
            window.ysdk = this.ysdk;
            this.isInitialized = true;

            this._bindLifecycleEvents();

            try {
                this.player = await this.ysdk.getPlayer({ scopes: false });
            } catch (err) {
                console.warn(
                    "[YandexService] Не удалось получить объект игрока:",
                    err,
                );
            }

            try {
                this.leaderboards = await this.ysdk.getLeaderboards();
            } catch (err) {
                console.warn("[YandexService] Лидерборды недоступны:", err);
            }

            // Сообщаем платформе, что игра загрузилась и готова к отображению
            this.ready();
        } catch (err) {
            console.error("[YandexService] Ошибка инициализации SDK:", err);
            this.isInitialized = true;
        }
    }

    _bindLifecycleEvents() {
        if (!this.ysdk || typeof this.ysdk.on !== "function") return;

        try {
            this.ysdk.on("game_api_pause", () => {
                if (this.onAudioPause) this.onAudioPause();
                if (this.onGamePause) this.onGamePause();
            });

            this.ysdk.on("game_api_resume", () => {
                if (this.onAudioResume) this.onAudioResume();
                if (this.onGameResume) this.onGameResume();
            });
        } catch (err) {
            console.warn(
                "[YandexService] Не удалось подписаться на события жизненного цикла:",
                err,
            );
        }
    }

    getLanguage() {
        const raw =
            this.ysdk?.environment?.i18n?.lang || navigator.language || "ru";
        const base = String(raw).toLowerCase().split("-")[0];
        return SUPPORTED_LANGS.includes(base) ? base : "ru";
    }

    ready() {
        if (this.ysdk?.features?.LoadingAPI?.ready) {
            this.ysdk.features.LoadingAPI.ready();
        }
    }

    gameplayStart() {
        if (this.ysdk?.features?.GameplayAPI?.start) {
            this.ysdk.features.GameplayAPI.start();
        }
    }

    gameplayStop() {
        if (this.ysdk?.features?.GameplayAPI?.stop) {
            this.ysdk.features.GameplayAPI.stop();
        }
    }

    async loadBestScore() {
        let localBest = Number(
            localStorage.getItem("flappy_lappy_best_score") || 0,
        );

        if (this.player) {
            try {
                const data = await this.player.getData(["bestScore"]);
                const cloudBest = Number(data?.bestScore || 0);
                const best = Math.max(localBest, cloudBest);
                localStorage.setItem("flappy_lappy_best_score", String(best));
                return best;
            } catch (err) {
                console.warn(
                    "[YandexService] Ошибка чтения прогресса из облака:",
                    err,
                );
            }
        }

        return localBest;
    }

    async saveBestScore(score) {
        const safeScore = Math.max(0, Math.floor(score));
        const currentBest = Number(
            localStorage.getItem("flappy_lappy_best_score") || 0,
        );
        const nextBest = Math.max(currentBest, safeScore);
        localStorage.setItem("flappy_lappy_best_score", String(nextBest));

        if (this.player) {
            try {
                await this.player.setData({ bestScore: nextBest }, true);
            } catch (err) {
                console.warn(
                    "[YandexService] Ошибка сохранения прогресса в облако:",
                    err,
                );
            }
        }

        await this.submitScoreToLeaderboard(nextBest);
        return nextBest;
    }

    async submitScoreToLeaderboard(score) {
        const boardName = CONFIG?.YANDEX?.LEADERBOARD_NAME;
        if (!this.leaderboards || !boardName) return;

        try {
            await this.leaderboards.setLeaderboardScore(
                boardName,
                Math.max(0, Math.floor(score)),
            );
        } catch (err) {
            console.warn(
                "[YandexService] Не удалось отправить результат в лидерборд:",
                err,
            );
        }
    }

    async getLeaderboardEntries(limit = 5) {
        const boardName = CONFIG?.YANDEX?.LEADERBOARD_NAME;
        if (!this.leaderboards || !boardName) {
            const localBest = Number(
                localStorage.getItem("flappy_lappy_best_score") || 0,
            );
            const isEn = this.getLanguage() === "en";
            return [
                {
                    rank: 1,
                    name: isEn ? "General Squirrel" : "Белка-Генерал",
                    score: Math.max(localBest, 25),
                },
                {
                    rank: 2,
                    name: isEn ? "Bread Baron" : "Хлебный Барон",
                    score: 15,
                },
                {
                    rank: 3,
                    name: isEn ? "Puss in Boots" : "Кот в Сапогах",
                    score: 8,
                },
            ];
        }

        try {
            const res = await this.leaderboards.getLeaderboardEntries(
                boardName,
                {
                    quantityTop: limit,
                    includeUser: true,
                },
            );

            const fallbackName =
                this.getLanguage() === "en"
                    ? "Anonymous Squirrel"
                    : "Анонимная белка";

            return (res.entries || []).map((entry) => ({
                rank: entry.rank,
                name: entry.player?.publicName || fallbackName,
                score: entry.score || 0,
            }));
        } catch (err) {
            console.warn("[YandexService] Ошибка загрузки лидерборда:", err);
            return [];
        }
    }

    canShowInterstitial() {
        const now = Date.now();
        const cooldownMs =
            (CONFIG?.ADS?.INTERSTITIAL_COOLDOWN_SEC ?? 60) * 1000;
        return now - this.lastInterstitialTime >= cooldownMs;
    }

    showInterstitial() {
        return new Promise((resolve) => {
            if (!this.ysdk?.adv || !this.canShowInterstitial()) {
                resolve(false);
                return;
            }

            if (this.onAudioPause) this.onAudioPause();

            this.ysdk.adv.showFullscreenAdv({
                callbacks: {
                    onClose: (wasShown) => {
                        if (wasShown) {
                            this.lastInterstitialTime = Date.now();
                        }
                        if (this.onAudioResume) this.onAudioResume();
                        resolve(Boolean(wasShown));
                    },
                    onError: (err) => {
                        console.warn(
                            "[YandexService] Ошибка межстраничной рекламы:",
                            err,
                        );
                        if (this.onAudioResume) this.onAudioResume();
                        resolve(false);
                    },
                },
            });
        });
    }

    showRewardedVideo() {
        return new Promise((resolve) => {
            if (!this.ysdk?.adv) {
                resolve(true);
                return;
            }

            let rewarded = false;
            if (this.onAudioPause) this.onAudioPause();

            this.ysdk.adv.showRewardedVideo({
                callbacks: {
                    onOpen: () => {},
                    onRewarded: () => {
                        rewarded = true;
                    },
                    onClose: () => {
                        if (this.onAudioResume) this.onAudioResume();
                        resolve(rewarded);
                    },
                    onError: (err) => {
                        console.warn(
                            "[YandexService] Ошибка rewarded-рекламы:",
                            err,
                        );
                        if (this.onAudioResume) this.onAudioResume();
                        resolve(false);
                    },
                },
            });
        });
    }
}
