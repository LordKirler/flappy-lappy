import { FlappyLappyGame } from "./game.js";

function bootstrapGame() {
    window.addEventListener("error", (event) => {
        console.error(
            "[FlappyLappy] Ошибка выполнения:",
            event.error || event.message,
        );
    });

    window.addEventListener("unhandledrejection", (event) => {
        console.error("[FlappyLappy] Необработанный промис:", event.reason);
    });

    window.flappyLappy = new FlappyLappyGame();
}

if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", bootstrapGame, { once: true });
} else {
    bootstrapGame();
}
