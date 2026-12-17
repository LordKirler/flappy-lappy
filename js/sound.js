export class SoundManager {
    constructor() {
        this.ctx = null;
        this.userMuted = false;
        this.adPaused = false;
    }

    _ensureContext() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.ctx = new AudioCtx();
            }
        }
        if (this.ctx && this.ctx.state === "suspended" && !this.isMuted()) {
            this.ctx.resume().catch(() => {});
        }
        return this.ctx;
    }

    isMuted() {
        return this.userMuted || this.adPaused;
    }

    toggleMute() {
        this.userMuted = !this.userMuted;
        if (!this.userMuted && this.ctx && this.ctx.state === "suspended") {
            this.ctx.resume().catch(() => {});
        }
        return this.userMuted;
    }

    setAdPaused(paused) {
        this.adPaused = Boolean(paused);
        if (!this.ctx) return;
        if (this.adPaused) {
            this.ctx.suspend().catch(() => {});
        } else if (!this.userMuted) {
            this.ctx.resume().catch(() => {});
        }
    }

    _playTone({
        freqStart,
        freqEnd,
        duration = 0.12,
        type = "sine",
        volume = 0.12,
    }) {
        if (this.isMuted()) return;
        const ctx = this._ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freqStart, now);
        if (freqEnd !== undefined) {
            osc.frequency.exponentialRampToValueAtTime(
                Math.max(20, freqEnd),
                now + duration,
            );
        }

        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + duration);
    }

    playFlap() {
        this._playTone({
            freqStart: 240,
            freqEnd: 480,
            duration: 0.1,
            type: "triangle",
            volume: 0.12,
        });
    }

    playShoot() {
        this._playTone({
            freqStart: 560,
            freqEnd: 260,
            duration: 0.09,
            type: "sine",
            volume: 0.11,
        });
    }

    playHitEnemy(destroyed = false) {
        if (destroyed) {
            this._playTone({
                freqStart: 320,
                freqEnd: 740,
                duration: 0.16,
                type: "square",
                volume: 0.09,
            });
        } else {
            this._playTone({
                freqStart: 220,
                freqEnd: 150,
                duration: 0.08,
                type: "triangle",
                volume: 0.1,
            });
        }
    }

    playScore() {
        this._playTone({
            freqStart: 587.33,
            freqEnd: 880,
            duration: 0.12,
            type: "sine",
            volume: 0.11,
        });
    }

    playCrash() {
        this._playTone({
            freqStart: 190,
            freqEnd: 55,
            duration: 0.28,
            type: "sawtooth",
            volume: 0.14,
        });
    }
}
