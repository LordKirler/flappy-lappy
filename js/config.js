/**
 * Централизованные настройки баланса игры Flappy Lappy.
 */
export const CONFIG = {
    WIDTH: 480,
    HEIGHT: 800,
    GROUND_HEIGHT: 90,

    WORLD: {
        GROUND_HEIGHT: 90,
        BASE_SPEED: 190,
        MAX_SPEED: 340,
    },

    SQUIRREL: {
        START_X: 110,
        START_Y: 320,
        WIDTH: 46,
        HEIGHT: 36,
        GRAVITY: 1450,
        JUMP_FORCE: -430,
        MAX_FALL_SPEED: 720,
        SHOOT_COOLDOWN: 0.28,
    },

    // Сохранённые ключи для обратной совместимости
    PIPE: {
        WIDTH: 74,
        GAP: 185,
        SPEED: 190,
        SPAWN_INTERVAL: 1.75,
        MIN_TOP_HEIGHT: 70,
    },

    // Новое централизованное управление стенами, заборами и коридорами
    OBSTACLES: {
        SPAWN_INTERVAL: 1.85,
        MIN_CLEARANCE_X: 210, // минимальная горизонтальная дистанция между препятствиями
        HITBOX_INSET_X: 4,
        HITBOX_INSET_Y: 3,

        GAP: {
            MIN: 168,
            MAX: 205,
            MIN_EDGE_MARGIN: 95,
        },

        CORRIDOR: {
            MIN_LENGTH: 220,
            MAX_LENGTH: 360,
            THICKNESS: 34,
            GAP: 162,
            MIN_CENTER_Y: 170,
        },

        BARRICADE: {
            BLOCK_WIDTH: 68,
            BLOCK_HEIGHT: 92,
            STEP_X: 115,
        },

        FENCE_STYLE: {
            PLANK_MIN_H: 22,
            PLANK_MAX_H: 38,
            NAIL_CHANCE: 0.85,
            KNOT_CHANCE: 0.55,
            MOSS_CHANCE: 0.45,
            PICKET_CHANCE: 0.5,
        },

        // Веса паттернов (можно менять на лету под баланс)
        PATTERN_WEIGHTS: {
            classic_fence: 0.3,
            horizontal_corridor: 0.24,
            staggered_barricade: 0.18,
            split_gate: 0.14,
            picket_wall: 0.14,
        },

        // Ограничение: принудительно разрешить сложные паттерны после N очков
        UNLOCK_SCORE: {
            horizontal_corridor: 2,
            staggered_barricade: 4,
            split_gate: 6,
            picket_wall: 1,
        },
    },

    APPLE: {
        RADIUS: 9,
        SPEED: 540,
    },

    ENEMY: {
        SPAWN_INTERVAL: 2.3,
        CAT: {
            WIDTH: 44,
            HEIGHT: 38,
            SPEED: 250,
            HP: 1,
            SCORE: 3,
            WAVE_AMPLITUDE: 45,
            WAVE_FREQUENCY: 4,
        },
        BREAD: {
            WIDTH: 48,
            HEIGHT: 30,
            SPEED: 215,
            HP: 2,
            SCORE: 5,
        },
    },

    ADS: {
        INTERSTITIAL_COOLDOWN_SEC: 60,
    },

    YANDEX: {
        LEADERBOARD_NAME: "main_leaderboard",
        AD_COOLDOWN_MS: 60000,
    },
};
