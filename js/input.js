export class InputHandler {
    constructor(canvas, shootBtn) {
        this.canvas = canvas;
        this.shootBtn = shootBtn;

        this.onFlap = null;
        this.onDive = null;
        this.onShoot = null;
        this.onPause = null;

        this.enabled = true;
        this._bindEvents();
    }

    _bindEvents() {
        // Клавиатура: Пробел / W / Стрелка вверх — прыжок; S — прыжок вниз; F / D / Enter / Shift — плевок яблоком; P / Esc — пауза
        window.addEventListener("keydown", (e) => {
            if (!this.enabled) return;

            if (
                e.code === "Space" ||
                e.code === "ArrowUp" ||
                e.code === "KeyW"
            ) {
                e.preventDefault();
                if (!e.repeat && this.onFlap) this.onFlap();
            } else if (e.code === "KeyS") {
                e.preventDefault();
                if (!e.repeat && this.onDive) this.onDive();
            } else if (
                e.code === "KeyF" ||
                e.code === "KeyD" ||
                e.code === "Enter" ||
                e.code === "ShiftLeft" ||
                e.code === "ShiftRight"
            ) {
                e.preventDefault();
                if (!e.repeat && this.onShoot) this.onShoot();
            } else if (e.code === "KeyP" || e.code === "Escape") {
                e.preventDefault();
                if (!e.repeat && this.onPause) this.onPause();
            }
        });

        // Тап / клик по игровому полю — прыжок
        const handlePointerDown = (e) => {
            if (!this.enabled) return;
            // Не триггерим прыжок, если нажали на кнопку интерфейса
            if (e.target.closest("button")) return;
            e.preventDefault();
            if (this.onFlap) this.onFlap();
        };

        this.canvas.addEventListener("pointerdown", handlePointerDown);

        // Кнопка плевка яблоком (для мобилок и мыши)
        if (this.shootBtn) {
            this.shootBtn.addEventListener("pointerdown", (e) => {
                if (!this.enabled) return;
                e.preventDefault();
                e.stopPropagation();
                if (this.onShoot) this.onShoot();
            });
        }
    }

    setEnabled(value) {
        this.enabled = value;
    }
}
