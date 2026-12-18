import { CONFIG } from "./config.js";

export class YandexService {
    constructor() {
        this.ysdk = null;
        this.player = null;
        this.leaderboards = null;
        this.isInitialized = false;
        this.lastInterstitialTime = 0;

        this.onAudioPause = null;
        this.onAudioResume = null;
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
            this.isInitialized = true;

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

    ready() {
        if (this.ysdk && this.ysdk.features && this.ysdk.features.LoadingAPI) {
            this.ysdk.features.LoadingAPI.ready();
        }
    }

    gameplayStart() {
        if (this.ysdk && this.ysdk.features && this.ysdk.features.GameplayAPI) {
            this.ysdk.features.GameplayAPI.start();
        }
    }

    gameplayStop() {
        if (this.ysdk && this.ysdk.features && this.ysdk.features.GameplayAPI) {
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
        if (!this.leaderboards || !CONFIG.YANDEX.LEADERBOARD_NAME) return;

        try {
            await this.leaderboards.setLeaderboardScore(
                CONFIG.YANDEX.LEADERBOARD_NAME,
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
        if (!this.leaderboards || !CONFIG.YANDEX.LEADERBOARD_NAME) {
            // Локальный мок для проверки UI вне Яндекс Игр
            const localBest = Number(
                localStorage.getItem("flappy_lappy_best_score") || 0,
            );
            return [
                {
                    rank: 1,
                    name: "Белка-Генерал",
                    score: Math.max(localBest, 25),
                },
                { rank: 2, name: "Хлебный Барон", score: 15 },
                { rank: 3, name: "Кот в Сапогах", score: 8 },
            ];
        }

        try {
            const res = await this.leaderboards.getLeaderboardEntries(
                CONFIG.YANDEX.LEADERBOARD_NAME,
                {
                    quantityTop: limit,
                    includeUser: true,
                },
            );

            return (res.entries || []).map((entry) => ({
                rank: entry.rank,
                name: entry.player?.publicName || "Анонимная белка",
                score: entry.score || 0,
            }));
        } catch (err) {
            console.warn("[YandexService] Ошибка загрузки лидерборда:", err);
            return [];
        }
    }

    canShowInterstitial() {
        const now = Date.now();
        const cooldownMs = (CONFIG.ADS?.INTERSTITIAL_COOLDOWN_SEC ?? 60) * 1000;
        return now - this.lastInterstitialTime >= cooldownMs;
    }

    showInterstitial() {
        return new Promise((resolve) => {
            if (!this.ysdk || !this.ysdk.adv || !this.canShowInterstitial()) {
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
            if (!this.ysdk || !this.ysdk.adv) {
                // В локальном режиме без SDK даём награду для удобства тестирования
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
