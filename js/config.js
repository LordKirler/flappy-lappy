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

    PIPE: {
        WIDTH: 74,
        GAP: 185,
        SPEED: 190,
        SPAWN_INTERVAL: 1.75,
        MIN_TOP_HEIGHT: 70,
    },

    OBSTACLES: {
        SPAWN_INTERVAL: 1.85,
        MIN_CLEARANCE_X: 170,
        HITBOX_INSET_X: 4,
        HITBOX_INSET_Y: 3,

        MAX_STEP_Y: 165,

        GAP: {
            MIN: 168,
            MAX: 205,
            MIN_EDGE_MARGIN: 95,
        },

        CORRIDOR: {
            MIN_LENGTH: 220,
            MAX_LENGTH: 360,
            THICKNESS: 22,
            GAP: 172,
            MIN_CENTER_Y: 170,
        },

        BARRICADE: {
            BLOCK_WIDTH: 52,
            BLOCK_HEIGHT: 92,
            STEP_X: 115,
        },

        FENCE_STYLE: {
            PLANK_MIN_H: 14,
            PLANK_MAX_H: 22,
            NAIL_CHANCE: 0.45,
            KNOT_CHANCE: 0.22,
            MOSS_CHANCE: 0.35,
            PICKET_CHANCE: 0,
        },

        PATTERN_WEIGHTS: {
            classic_fence: 0.3,
            horizontal_corridor: 0.24,
            staggered_barricade: 0.18,
            split_gate: 0.14,
            picket_wall: 0.14,
        },

        UNLOCK_SCORE: {
            horizontal_corridor: 2,
            staggered_barricade: 4,
            split_gate: 6,
            picket_wall: 1,
        },

        CHAINS: {
            corridor_bridge: {
                unlockScore: 2,
                weight: 0.2,
                lockHeight: true,
                steps: [
                    {
                        pattern: "classic_fence",
                        y: 0.5,
                        gapScale: 1.0,
                        intervalScale: 0.95,
                    },
                    {
                        pattern: "horizontal_corridor",
                        y: 0.5,
                        gapScale: 1.0,
                        intervalScale: 0.85,
                    },
                    {
                        pattern: "picket_wall",
                        y: 0.5,
                        gapScale: 1.0,
                        intervalScale: 0.85,
                    },
                ],
            },
            staircase_up: {
                unlockScore: 1,
                weight: 0.18,
                steps: [
                    { pattern: "classic_fence", y: 0.68, gapScale: 1.02 },
                    { pattern: "picket_wall", y: 0.5, gapScale: 0.98 },
                    { pattern: "classic_fence", y: 0.32, gapScale: 0.96 },
                ],
            },
            staircase_down: {
                unlockScore: 1,
                weight: 0.16,
                steps: [
                    { pattern: "classic_fence", y: 0.3, gapScale: 1.02 },
                    { pattern: "picket_wall", y: 0.49, gapScale: 0.98 },
                    { pattern: "staggered_barricade", y: 0.68, gapScale: 0.96 },
                ],
            },
            wave_slalom: {
                unlockScore: 3,
                weight: 0.16,
                steps: [
                    { pattern: "picket_wall", y: 0.34, gapScale: 1.0 },
                    { pattern: "classic_fence", y: 0.66, gapScale: 0.97 },
                    { pattern: "picket_wall", y: 0.36, gapScale: 0.95 },
                    { pattern: "classic_fence", y: 0.62, gapScale: 1.0 },
                ],
            },
            corridor_funnel: {
                unlockScore: 4,
                weight: 0.14,
                lockHeight: true,
                steps: [
                    {
                        pattern: "split_gate",
                        y: 0.48,
                        gapScale: 1.0,
                        intervalScale: 0.9,
                    },
                    {
                        pattern: "horizontal_corridor",
                        y: 0.48,
                        gapScale: 1.0,
                        intervalScale: 0.9,
                    },
                    {
                        pattern: "classic_fence",
                        y: 0.48,
                        gapScale: 1.0,
                        intervalScale: 0.9,
                    },
                ],
            },
            feint_gate: {
                unlockScore: 6,
                weight: 0.08,
                steps: [
                    { pattern: "classic_fence", y: 0.28, gapScale: 0.98 },
                    { pattern: "split_gate", y: 0.68, gapScale: 0.94 },
                    { pattern: "classic_fence", y: 0.46, gapScale: 1.02 },
                ],
            },
            barricade_gauntlet: {
                unlockScore: 8,
                weight: 0.08,
                steps: [
                    {
                        pattern: "staggered_barricade",
                        y: 0.38,
                        gapScale: 0.94,
                        intervalScale: 0.92,
                    },
                    {
                        pattern: "classic_fence",
                        y: 0.5,
                        gapScale: 1.0,
                        intervalScale: 0.92,
                        lockHeight: true,
                    },
                    {
                        pattern: "horizontal_corridor",
                        y: 0.5,
                        gapScale: 1.0,
                        intervalScale: 0.95,
                        lockHeight: true,
                    },
                ],
            },
        },
    },

    APPLE: {
        RADIUS: 9,
        SPEED: 540,
    },

    ENEMY: {
        SPAWN_INTERVAL: 2.3,
        SPAWN_CLEARANCE_X: 90,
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
