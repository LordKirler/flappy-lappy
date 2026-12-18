export class SoundManager {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.compressor = null;
        this.delaySend = null;
        this.noiseBuffer = null;
        this.userMuted = false;
        this.adPaused = false;
        this.lastScoreTime = 0;
        this.scoreStreak = 0;
    }

    _ensureContext() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return null;

            const ctx = new AudioCtx();
            this.ctx = ctx;

            // Динамика, чтобы частые эффекты не перегружали выход
            const compressor = ctx.createDynamicsCompressor();
            compressor.threshold.setValueAtTime(-18, ctx.currentTime);
            compressor.knee.setValueAtTime(24, ctx.currentTime);
            compressor.ratio.setValueAtTime(6, ctx.currentTime);
            compressor.attack.setValueAtTime(0.004, ctx.currentTime);
            compressor.release.setValueAtTime(0.14, ctx.currentTime);

            const masterGain = ctx.createGain();
            masterGain.gain.setValueAtTime(0.85, ctx.currentTime);

            // Лёгкий пространственный хвост (короткое эхо с затуханием)
            const delay = ctx.createDelay(0.5);
            delay.delayTime.setValueAtTime(0.085, ctx.currentTime);

            const feedback = ctx.createGain();
            feedback.gain.setValueAtTime(0.22, ctx.currentTime);

            const wetFilter = ctx.createBiquadFilter();
            wetFilter.type = "lowpass";
            wetFilter.frequency.setValueAtTime(2200, ctx.currentTime);

            const wetGain = ctx.createGain();
            wetGain.gain.setValueAtTime(0.28, ctx.currentTime);

            const delaySend = ctx.createGain();
            delaySend.gain.setValueAtTime(0.35, ctx.currentTime);

            delaySend.connect(delay);
            delay.connect(wetFilter);
            wetFilter.connect(feedback);
            feedback.connect(delay);
            wetFilter.connect(wetGain);
            wetGain.connect(compressor);

            masterGain.connect(compressor);
            masterGain.connect(delaySend);
            compressor.connect(ctx.destination);

            this.compressor = compressor;
            this.masterGain = masterGain;
            this.delaySend = delaySend;
            this.noiseBuffer = this._createNoiseBuffer(ctx);
        }

        if (this.ctx && this.ctx.state === "suspended" && !this.isMuted()) {
            this.ctx.resume().catch(() => {});
        }
        return this.ctx;
    }

    _createNoiseBuffer(ctx) {
        const length = Math.floor(ctx.sampleRate * 1.0);
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        return buffer;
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

    _jitter(amount = 0.03) {
        return 1 + (Math.random() * 2 - 1) * amount;
    }

    _playTone({
        freqStart,
        freqEnd,
        duration = 0.12,
        attack = 0.006,
        type = "sine",
        volume = 0.12,
        filterType = "lowpass",
        filterStart = 6000,
        filterEnd = 1800,
        detune = 0,
        delay = 0,
        sendWet = 0.25,
    }) {
        if (this.isMuted()) return;
        const ctx = this._ensureContext();
        if (!ctx || !this.masterGain) return;

        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        const wet = ctx.createGain();

        osc.type = type;
        osc.detune.setValueAtTime(detune, now);
        osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
        if (freqEnd !== undefined) {
            osc.frequency.exponentialRampToValueAtTime(
                Math.max(20, freqEnd),
                now + duration,
            );
        }

        filter.type = filterType;
        filter.frequency.setValueAtTime(Math.max(40, filterStart), now);
        filter.frequency.exponentialRampToValueAtTime(
            Math.max(40, filterEnd),
            now + duration,
        );

        const peak = Math.max(0.0015, volume);
        gain.gain.setValueAtTime(0.0008, now);
        gain.gain.linearRampToValueAtTime(
            peak,
            now + Math.min(attack, duration * 0.5),
        );
        gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        if (this.delaySend && sendWet > 0) {
            wet.gain.setValueAtTime(sendWet, now);
            gain.connect(wet);
            wet.connect(this.delaySend);
        }

        osc.start(now);
        osc.stop(now + duration + 0.02);
    }

    _playNoise({
        duration = 0.1,
        attack = 0.004,
        volume = 0.08,
        filterType = "bandpass",
        freqStart = 1200,
        freqEnd = 400,
        q = 1.2,
        delay = 0,
        sendWet = 0.2,
    }) {
        if (this.isMuted()) return;
        const ctx = this._ensureContext();
        if (!ctx || !this.masterGain || !this.noiseBuffer) return;

        const now = ctx.currentTime + delay;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const filter = ctx.createBiquadFilter();
        filter.type = filterType;
        filter.Q.setValueAtTime(q, now);
        filter.frequency.setValueAtTime(Math.max(40, freqStart), now);
        filter.frequency.exponentialRampToValueAtTime(
            Math.max(40, freqEnd),
            now + duration,
        );

        const gain = ctx.createGain();
        const peak = Math.max(0.0015, volume);
        gain.gain.setValueAtTime(0.0008, now);
        gain.gain.linearRampToValueAtTime(
            peak,
            now + Math.min(attack, duration * 0.5),
        );
        gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        if (this.delaySend && sendWet > 0) {
            const wet = ctx.createGain();
            wet.gain.setValueAtTime(sendWet, now);
            gain.connect(wet);
            wet.connect(this.delaySend);
        }

        src.start(now, Math.random() * 0.6, duration + 0.02);
    }

    playFlap() {
        const j = this._jitter(0.04);
        this._playTone({
            freqStart: 210 * j,
            freqEnd: 460 * j,
            duration: 0.11,
            attack: 0.008,
            type: "triangle",
            volume: 0.11,
            filterStart: 1900,
            filterEnd: 950,
            sendWet: 0.15,
        });
        this._playNoise({
            duration: 0.07,
            volume: 0.045,
            filterType: "bandpass",
            freqStart: 900,
            freqEnd: 1800,
            q: 0.9,
            sendWet: 0.1,
        });
    }

    playShoot() {
        const j = this._jitter(0.035);
        // Тело выстрела
        this._playTone({
            freqStart: 780 * j,
            freqEnd: 190 * j,
            duration: 0.095,
            attack: 0.003,
            type: "triangle",
            volume: 0.1,
            filterStart: 4200,
            filterEnd: 700,
            sendWet: 0.12,
        });
        // Короткий «щелчок» импульса
        this._playNoise({
            duration: 0.045,
            attack: 0.002,
            volume: 0.055,
            filterType: "highpass",
            freqStart: 2400,
            freqEnd: 1100,
            q: 0.8,
            sendWet: 0.05,
        });
    }

    playHitEnemy(destroyed = false) {
        const j = this._jitter(0.03);
        if (destroyed) {
            // Хруст + звонкий подъём + низкий удар
            this._playNoise({
                duration: 0.19,
                attack: 0.003,
                volume: 0.11,
                filterType: "bandpass",
                freqStart: 2200,
                freqEnd: 380,
                q: 0.75,
                sendWet: 0.4,
            });
            this._playTone({
                freqStart: 130 * j,
                freqEnd: 46 * j,
                duration: 0.2,
                attack: 0.004,
                type: "sine",
                volume: 0.14,
                filterStart: 400,
                filterEnd: 120,
                sendWet: 0.15,
            });
            this._playTone({
                freqStart: 440 * j,
                freqEnd: 880 * j,
                duration: 0.14,
                attack: 0.006,
                type: "triangle",
                volume: 0.075,
                detune: 6,
                delay: 0.02,
                sendWet: 0.45,
            });
        } else {
            // Мягкий металлический отклик брони
            this._playTone({
                freqStart: 310 * j,
                freqEnd: 175 * j,
                duration: 0.075,
                attack: 0.003,
                type: "triangle",
                volume: 0.09,
                filterStart: 2200,
                filterEnd: 650,
                sendWet: 0.18,
            });
            this._playNoise({
                duration: 0.04,
                volume: 0.035,
                filterType: "highpass",
                freqStart: 1800,
                freqEnd: 900,
                sendWet: 0.1,
            });
        }
    }

    playScore() {
        if (this.isMuted()) return;
        const ctx = this._ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const elapsed = now - this.lastScoreTime;

        // Защита от наложения при частых очках
        if (elapsed < 0.45) return;

        // Сброс серии, если очки были давно
        this.scoreStreak =
            elapsed < 1.8 ? Math.min(this.scoreStreak + 1, 5) : 0;
        this.lastScoreTime = now;

        // Мягкая пентатоника (D5, E5, F#5, A5, B5, D6) без резкого «динь-динь»
        const notes = [587.33, 659.25, 739.99, 880, 987.77, 1174.66];
        const baseFreq = notes[this.scoreStreak];
        const streakAttenuation = 1 - this.scoreStreak * 0.1;

        this._playTone({
            freqStart: baseFreq,
            freqEnd: baseFreq * 1.03,
            duration: 0.085,
            attack: 0.012,
            type: "sine",
            volume: 0.042 * streakAttenuation,
            filterStart: 2400,
            filterEnd: 1100,
            sendWet: 0.14,
        });
    }

    playCrash() {
        // Глубокий удар + фильтрованный взрыв + затухающий гул
        this._playTone({
            freqStart: 150,
            freqEnd: 36,
            duration: 0.42,
            attack: 0.004,
            type: "sine",
            volume: 0.2,
            filterStart: 520,
            filterEnd: 95,
            sendWet: 0.2,
        });
        this._playTone({
            freqStart: 120,
            freqEnd: 52,
            duration: 0.28,
            attack: 0.006,
            type: "triangle",
            volume: 0.1,
            detune: -9,
            filterStart: 900,
            filterEnd: 180,
            sendWet: 0.3,
        });
        this._playNoise({
            duration: 0.48,
            attack: 0.005,
            volume: 0.16,
            filterType: "lowpass",
            freqStart: 2600,
            freqEnd: 210,
            q: 0.7,
            sendWet: 0.45,
        });
    }

    dispose() {
        if (this.ctx) {
            this.ctx.close().catch(() => {});
            this.ctx = null;
            this.masterGain = null;
            this.compressor = null;
            this.delaySend = null;
            this.noiseBuffer = null;
        }
    }
}
