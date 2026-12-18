export class InputHandler {
    constructor(canvas, shootBtn, diveBtn = null) {
        this.canvas = canvas;
        this.shootBtn = shootBtn;
        this.diveBtn = diveBtn;

        this.onFlap = null;
        this.onDive = null;
        this.onShoot = null;
        this.onPause = null;

        this.enabled = true;
        this._bindEvents();
    }

    _bindActionButton(btn, callback) {
        if (!btn) return;

        const clearPress = () => btn.classList.remove("is-pressed");

        btn.addEventListener("pointerdown", (e) => {
            if (!this.enabled) return;
            if (e.pointerType === "mouse" && e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();
            btn.classList.add("is-pressed");
            if (callback) callback();
        });

        btn.addEventListener("pointerup", clearPress);
        btn.addEventListener("pointercancel", clearPress);
        btn.addEventListener("pointerleave", clearPress);
    }

    _bindEvents() {
        window.addEventListener("keydown", (e) => {
            if (!this.enabled) return;

            if (
                e.code === "Space" ||
                e.code === "ArrowUp" ||
                e.code === "KeyW"
            ) {
                e.preventDefault();
                if (!e.repeat && this.onFlap) this.onFlap();
            } else if (e.code === "KeyS" || e.code === "ArrowDown") {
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

        const handlePointerDown = (e) => {
            if (!this.enabled) return;
            if (e.pointerType === "mouse" && e.button !== 0) return;
            if (e.target.closest("button")) return;
            e.preventDefault();
            if (this.onFlap) this.onFlap();
        };

        this.canvas?.addEventListener("pointerdown", handlePointerDown);

        this._bindActionButton(this.diveBtn, () => this.onDive?.());
        this._bindActionButton(this.shootBtn, () => this.onShoot?.());
    }

    setControls({ shootBtn, diveBtn } = {}) {
        if (shootBtn && shootBtn !== this.shootBtn) {
            this.shootBtn = shootBtn;
            this._bindActionButton(this.shootBtn, () => this.onShoot?.());
        }
        if (diveBtn && diveBtn !== this.diveBtn) {
            this.diveBtn = diveBtn;
            this._bindActionButton(this.diveBtn, () => this.onDive?.());
        }
    }

    setEnabled(value) {
        this.enabled = value;
    }
}
