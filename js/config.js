/**
 * Централизованные настройки баланса игры Flappy Lappy.
 * Меняй значения здесь, чтобы настроить физику, скорость и сложность.
 */
export const CONFIG = {
    // Логический размер игрового поля
    WIDTH: 480,
    HEIGHT: 800,
    GROUND_HEIGHT: 90,

    WORLD: {
        GROUND_HEIGHT: 90,
        BASE_SPEED: 190,
        MAX_SPEED: 340,
    },

    // Параметры белки
    SQUIRREL: {
        START_X: 110,
        START_Y: 320,
        WIDTH: 46,
        HEIGHT: 36,
        GRAVITY: 1450, // px/s²
        JUMP_FORCE: -430, // px/s
        MAX_FALL_SPEED: 720, // px/s
        SHOOT_COOLDOWN: 0.28, // секунды между плевками яблоками
    },

    // Параметры труб (препятствий)
    PIPE: {
        WIDTH: 74,
        GAP: 185, // проём между верхней и нижней трубой
        SPEED: 190, // px/s
        SPAWN_INTERVAL: 1.75, // секунды
        MIN_TOP_HEIGHT: 70,
    },

    // Параметры снарядов (яблок)
    APPLE: {
        RADIUS: 9,
        SPEED: 540, // px/s
    },

    // Параметры врагов (коты и хлеб)
    ENEMY: {
        SPAWN_INTERVAL: 2.3, // секунды
        CAT: {
            WIDTH: 44,
            HEIGHT: 38,
            SPEED: 250,
            HP: 1,
            SCORE: 3,
            WAVE_AMPLITUDE: 45, // полёт по синусоиде
            WAVE_FREQUENCY: 4,
        },
        BREAD: {
            WIDTH: 48,
            HEIGHT: 30,
            SPEED: 215,
            HP: 2, // хлеб покрепче — нужно 2 яблока
            SCORE: 5,
        },
    },

    ADS: {
        INTERSTITIAL_COOLDOWN_SEC: 60,
    },

    // Настройки интеграции с Яндекс Играми
    YANDEX: {
        LEADERBOARD_NAME: "main_leaderboard",
        AD_COOLDOWN_MS: 60000, // не чаще 1 межстраничной рекламы в минуту
    },
};
