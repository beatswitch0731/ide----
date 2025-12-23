

export class AudioSystem {
    private ctx: AudioContext | null = null;
    private masterGain: GainNode | null = null;
    private isMuted: boolean = false;
    private noiseBuffer: AudioBuffer | null = null;
    private sfxVolume: number = 0.3; // 默认音效音量 30%

    init() {
        if (this.ctx) {
            if (this.ctx.state === 'suspended') {
                this.ctx.resume().catch(e => console.warn("Audio resume failed", e));
            }
            return;
        }

        try {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            this.ctx = new AudioContextClass();

            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = this.sfxVolume; // 使用存储的音量
            this.masterGain.connect(this.ctx.destination);

            const duration = 2.0;
            const bufferSize = this.ctx.sampleRate * duration;
            this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = this.noiseBuffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
        } catch (e) {
            console.error("Web Audio API not supported", e);
        }
    }

    setMuted(muted: boolean) {
        this.isMuted = muted;
        if (this.masterGain && this.ctx) {
            const t = this.ctx.currentTime;
            this.masterGain.gain.cancelScheduledValues(t);
            this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, t);
            // 静音归零，否则恢复到设定音量
            this.masterGain.gain.linearRampToValueAtTime(muted ? 0 : this.sfxVolume, t + 0.1);
        }
    }

    // 新增：单独设置音效音量
    setSfxVolume(volume: number) {
        this.sfxVolume = volume;
        if (this.masterGain && this.ctx && !this.isMuted) {
            const t = this.ctx.currentTime;
            this.masterGain.gain.cancelScheduledValues(t);
            this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, t);
            this.masterGain.gain.linearRampToValueAtTime(volume, t + 0.1);
        }
    }

    private createNoiseNode(): AudioBufferSourceNode | null {
        if (!this.ctx || !this.noiseBuffer) return null;
        const node = this.ctx.createBufferSource();
        node.buffer = this.noiseBuffer;
        node.loop = true;
        return node;
    }

    // 修改：草地行走音效 (ASMR / Natural Texture)
    // 核心目标：自然、扎实 (Solid & Grounded)，去除刺耳高频
    // 调整：整体音量降低 50%
    playGrassWalk() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const noise = this.createNoiseNode();
        if (!noise) return;

        const gain = this.ctx.createGain();

        // 概率分布：50% 柔和, 30% 摩擦, 20% 顿挫
        const rand = Math.random();
        let type: 'SOFT' | 'BRUSH' | 'THUD';
        if (rand < 0.5) type = 'SOFT';
        else if (rand < 0.8) type = 'BRUSH';
        else type = 'THUD';

        // --- 滤波器链 ---
        // Filter 1: 塑形 (Shaping)
        // Filter 2: 驯化 (Taming) - 全局去噪
        const shapeFilter = this.ctx.createBiquadFilter();
        const tamingFilter = this.ctx.createBiquadFilter();

        // UPDATED: 降低到 900Hz 以彻底消除刺耳高频 (原 2200Hz)
        tamingFilter.type = 'lowpass';
        tamingFilter.frequency.setValueAtTime(900, t);
        tamingFilter.Q.value = 0.5;

        noise.connect(shapeFilter);
        shapeFilter.connect(tamingFilter);
        tamingFilter.connect(gain);
        gain.connect(this.masterGain!);

        // 通用随机微调
        const pitchJitter = (Math.random() - 0.5) * 0.1;

        if (type === 'SOFT') {
            // 变体 A: "踏" (基础步)
            noise.playbackRate.value = 0.5 + pitchJitter;

            // 保持低沉
            shapeFilter.type = 'lowpass';
            shapeFilter.frequency.setValueAtTime(500, t);

            // 包络 (降低音量: 0.125 -> 0.06)
            gain.gain.setValueAtTime(0, t);
            gain.gain.linearRampToValueAtTime(0.06, t + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);

            noise.start(t);
            noise.stop(t + 0.3);

        } else if (type === 'BRUSH') {
            // 变体 B: "沙" (草叶摩擦)
            noise.playbackRate.value = 0.7 + pitchJitter;

            // 带通：中频摩擦声 (降低频率 1200 -> 700)
            shapeFilter.type = 'bandpass';
            shapeFilter.frequency.setValueAtTime(700 + Math.random() * 100, t);
            shapeFilter.Q.value = 0.8;

            // 包络 (降低音量: 0.1 -> 0.05)
            gain.gain.setValueAtTime(0, t);
            gain.gain.linearRampToValueAtTime(0.05, t + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.01, t + 0.25);

            noise.start(t);
            noise.stop(t + 0.25);

        } else {
            // 变体 C: "顿" 
            noise.playbackRate.value = 0.4 + pitchJitter;

            // 峰值滤波器：强调中低频 (500Hz)
            shapeFilter.type = 'peaking';
            shapeFilter.frequency.setValueAtTime(500, t);
            shapeFilter.gain.value = 4;
            shapeFilter.Q.value = 1.0;

            // 包络 (降低音量: 0.15 -> 0.075)
            gain.gain.setValueAtTime(0, t);
            gain.gain.linearRampToValueAtTime(0.075, t + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);

            noise.start(t);
            noise.stop(t + 0.2);
        }
    }

    // 新增：居合蓄力完成的风声
    playChargeReady() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;

        const noise = this.createNoiseNode();
        if (!noise) return;

        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        // 模拟风声：使用带通滤波器扫频
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(400, t); // 起始频率
        filter.frequency.exponentialRampToValueAtTime(1200, t + 0.5); // 快速上升
        filter.Q.value = 1.0; // 宽带通

        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.6, t + 0.2); // 淡入
        gain.gain.linearRampToValueAtTime(0, t + 0.8); // 淡出

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain!);

        noise.start(t);
        noise.stop(t + 0.8);
    }

    // Add electromagnetic sound for Funnel impacts
    playElectricImpact() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;

        // 1. Zap sound (Sawtooth drop)
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(800, t);
        osc.frequency.exponentialRampToValueAtTime(100, t + 0.1);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);

        // 2. Static Burst (High freq noise)
        const noise = this.createNoiseNode();
        if (noise) {
            const nGain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.value = 3000;
            noise.connect(filter);
            filter.connect(nGain);
            nGain.connect(this.masterGain!);
            nGain.gain.setValueAtTime(0.1, t);
            nGain.gain.exponentialRampToValueAtTime(0.01, t + 0.05);
            noise.start(t);
            noise.stop(t + 0.05);
        }
    }

    playShoot(mode: 'GUN' | 'MAGIC' | 'MELEE' = 'GUN') {
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') { this.ctx.resume().catch(() => { }); }
        if (this.isMuted) return;

        const t = this.ctx.currentTime;

        if (mode === 'GUN') {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.masterGain!);
            osc.type = 'square';
            osc.frequency.setValueAtTime(880, t);
            osc.frequency.exponentialRampToValueAtTime(110, t + 0.15);
            gain.gain.setValueAtTime(0.3, t);
            gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
            osc.start(t);
            osc.stop(t + 0.15);

            const noise = this.createNoiseNode();
            if (noise) {
                const noiseGain = this.ctx.createGain();
                noise.connect(noiseGain);
                noiseGain.connect(this.masterGain!);
                noiseGain.gain.setValueAtTime(0.4, t);
                noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.05);
                noise.start(t);
                noise.stop(t + 0.05);
            }

        } else if (mode === 'MAGIC') {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.masterGain!);
            osc.type = 'sine';
            osc.frequency.setValueAtTime(400, t);
            osc.frequency.linearRampToValueAtTime(1200, t + 0.2);
            gain.gain.setValueAtTime(0.3, t);
            gain.gain.linearRampToValueAtTime(0, t + 0.2);
            osc.start(t);
            osc.stop(t + 0.2);

            const osc2 = this.ctx.createOscillator();
            const gain2 = this.ctx.createGain();
            osc2.connect(gain2);
            gain2.connect(this.masterGain!);
            osc2.type = 'triangle';
            osc2.frequency.setValueAtTime(1500, t);
            gain2.gain.setValueAtTime(0.1, t);
            gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
            osc2.start(t);
            osc2.stop(t + 0.3);

        } else {
            // SAMURAI - "Bamboo Cut" - Crisp, High-Frequency Snap

            // 1. The "Blade Air" (High Hiss)
            // Emphasizes the sharpness of the edge moving through air/target
            // High-pass filter > 3000Hz to remove all mud
            const hiss = this.createNoiseNode();
            if (hiss) {
                const hissGain = this.ctx.createGain();
                const hissFilter = this.ctx.createBiquadFilter();

                hiss.connect(hissFilter);
                hissFilter.connect(hissGain);
                hissGain.connect(this.masterGain!);

                hissFilter.type = 'highpass';
                hissFilter.frequency.setValueAtTime(3000, t);

                hissGain.gain.setValueAtTime(0, t);
                hissGain.gain.linearRampToValueAtTime(0.5, t + 0.005);
                hissGain.gain.exponentialRampToValueAtTime(0.01, t + 0.12);

                hiss.start(t);
                hiss.stop(t + 0.12);
            }

            // 2. The "Snap" (Fast Frequency Sweep)
            // Simulates the material breaking/cutting instantly
            // Ultra fast sine drop (5000Hz -> 500Hz in 30ms) = Sharp Tick
            const snapOsc = this.ctx.createOscillator();
            const snapGain = this.ctx.createGain();
            snapOsc.connect(snapGain);
            snapGain.connect(this.masterGain!);

            snapOsc.type = 'sine';
            snapOsc.frequency.setValueAtTime(5000, t); // Start extremely high
            snapOsc.frequency.exponentialRampToValueAtTime(500, t + 0.03);

            snapGain.gain.setValueAtTime(0, t);
            snapGain.gain.linearRampToValueAtTime(0.6, t + 0.002);
            snapGain.gain.exponentialRampToValueAtTime(0.01, t + 0.03);

            snapOsc.start(t);
            snapOsc.stop(t + 0.03);
        }
    }

    playIaidoSlash() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;

        // 1. Heavy Low Boom (Wind Pressure)
        const boomOsc = this.ctx.createOscillator();
        const boomGain = this.ctx.createGain();
        boomOsc.connect(boomGain);
        boomGain.connect(this.masterGain!);
        boomOsc.type = 'triangle';
        boomOsc.frequency.setValueAtTime(150, t);
        boomOsc.frequency.exponentialRampToValueAtTime(30, t + 0.3);
        boomGain.gain.setValueAtTime(0.6, t);
        boomGain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
        boomOsc.start(t);
        boomOsc.stop(t + 0.3);

        // 2. Sharp "Shing" (Blade)
        const bladeOsc = this.ctx.createOscillator();
        const bladeGain = this.ctx.createGain();
        bladeOsc.connect(bladeGain);
        bladeGain.connect(this.masterGain!);
        bladeOsc.type = 'sawtooth';
        bladeOsc.frequency.setValueAtTime(2000, t);
        bladeOsc.frequency.linearRampToValueAtTime(500, t + 0.1); // Pitch drop for 'cut'
        bladeGain.gain.setValueAtTime(0.2, t);
        bladeGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        bladeOsc.start(t);
        bladeOsc.stop(t + 0.15);

        // 3. Extended Noise (Wind Rush)
        const noise = this.createNoiseNode();
        if (noise) {
            const noiseGain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();
            noise.connect(filter);
            filter.connect(noiseGain);
            noiseGain.connect(this.masterGain!);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(300, t);
            filter.frequency.linearRampToValueAtTime(1500, t + 0.1); // Filter sweep
            filter.frequency.linearRampToValueAtTime(100, t + 0.4);

            noiseGain.gain.setValueAtTime(0.6, t);
            noiseGain.gain.linearRampToValueAtTime(0, t + 0.4);

            noise.start(t);
            noise.stop(t + 0.4);
        }
    }

    playImpact() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, t);
        osc.frequency.exponentialRampToValueAtTime(50, t + 0.1);
        gain.gain.setValueAtTime(0.5, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
    }

    playUiConfirm() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600, t);
        osc.frequency.linearRampToValueAtTime(1000, t + 0.1);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
    }

    // =====================================================================
    // SHENRA TENSEI (S2) AUDIO
    // =====================================================================
    private chargeHum: { osc: OscillatorNode, gain: GainNode } | null = null;

    /** 
     * S2 Phase 1: Gathering (0s - 1.9s)
     * "Deep gravitational hum rising in intensity"
     */
    public playShenraGather() {
        if (!this.ctx || !this.masterGain) return;
        const t = this.ctx.currentTime;

        // 1. Drone Oscillator
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(50, t);
        osc.frequency.exponentialRampToValueAtTime(150, t + 1.9);

        // 2. Filter
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.value = 2.0;
        filter.frequency.setValueAtTime(100, t);
        filter.frequency.linearRampToValueAtTime(400, t + 1.9);

        // 3. Tremolo
        const lfo = this.ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(8, t);
        lfo.frequency.linearRampToValueAtTime(15, t + 1.9);

        const lfoGain = this.ctx.createGain();
        lfoGain.gain.value = 0.3;
        lfo.connect(lfoGain);

        const vca = this.ctx.createGain();
        vca.gain.setValueAtTime(0.7, t);
        lfoGain.connect(vca.gain);

        // 4. Main Envelope
        const masterGain = this.ctx.createGain();
        masterGain.gain.setValueAtTime(0, t);
        masterGain.gain.linearRampToValueAtTime(0.4, t + 0.5);
        masterGain.gain.linearRampToValueAtTime(0.8, t + 1.8);
        masterGain.gain.setValueAtTime(0, t + 1.9);

        osc.connect(filter);
        filter.connect(vca);
        vca.connect(masterGain);
        masterGain.connect(this.masterGain);

        lfo.start(t);
        osc.start(t);
        lfo.stop(t + 1.9);
        osc.stop(t + 1.9);
    }

    /**
     * S2 Phase 2: The Vacuum Ping (At 1.9s)
     */
    public playShenraPing() {
        if (!this.ctx || !this.masterGain) return;
        const t = this.ctx.currentTime;

        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2000, t);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.3, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.2);
    }

    /**
     * S2 Phase 3: The Burst (1.9s+)
     */
    public playShenraBurst() {
        if (!this.ctx || !this.masterGain) return;
        const t = this.ctx.currentTime;

        // Layer 1: Sub-Bass Drop
        const subOsc = this.ctx.createOscillator();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(120, t);
        subOsc.frequency.exponentialRampToValueAtTime(30, t + 0.6);

        const subGain = this.ctx.createGain();
        subGain.gain.setValueAtTime(0.8, t);
        subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);

        subOsc.connect(subGain);
        subGain.connect(this.masterGain);
        subOsc.start(t); subOsc.stop(t + 0.8);

        // Layer 2: Air Impact
        const noise = this.createNoiseNode();
        if (noise) {
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(150, t);
            filter.Q.value = 1.0;

            const noiseGain = this.ctx.createGain();
            noiseGain.gain.setValueAtTime(0.8, t);
            noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

            noise.connect(filter);
            filter.connect(noiseGain);
            noiseGain.connect(this.masterGain);
            noise.start(t); noise.stop(t + 0.4);
        }
    }

    // =====================================================================
    // VOID RIFT (S3) AUDIO
    // =====================================================================

    /**
     * S3 Phase 1: The Rift Opens (Instant)
     * "Tearing the fabric of space"
     */
    public playVoidOpen() {
        console.log('[AUDIO DEBUG] playVoidOpen called, ctx:', !!this.ctx, 'masterGain:', !!this.masterGain);
        if (!this.ctx || !this.masterGain) return;
        const t = this.ctx.currentTime;

        // 1. Tearing Noise (Filtered Pink Noise)
        const noise = this.createNoiseNode();
        if (noise) {
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.setValueAtTime(8000, t); // Start very high (thin)
            filter.frequency.exponentialRampToValueAtTime(500, t + 0.4); // Sweep down (tearing open)

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.6, t);
            gain.gain.exponentialRampToValueAtTime(0.01, t + 0.5);

            // Stereo Widening (Optional simple delay trick)
            const panner = this.ctx.createStereoPanner();
            panner.pan.setValueAtTime(0, t);
            // Randomly pan slightly to suggest location
            panner.pan.value = (Math.random() * 2 - 1) * 0.3;

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(panner);
            panner.connect(this.masterGain);
            noise.start(t); noise.stop(t + 0.5);
        }

        // 2. Sharp "Crack" (Sine Sweep)
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(4000, t);
        osc.frequency.exponentialRampToValueAtTime(100, t + 0.1); // Zip down

        const oscGain = this.ctx.createGain();
        oscGain.gain.setValueAtTime(0.3, t);
        oscGain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);

        osc.connect(oscGain);
        oscGain.connect(this.masterGain);
        osc.start(t); osc.stop(t + 0.1);
    }

    /**
     * S3 Phase 2: The Hand Descends (Loop/Long)
     * "Divine Pressure & Static"
     */
    public playVoidGrasp() {
        if (!this.ctx || !this.masterGain) return;
        const t = this.ctx.currentTime;
        const duration = 1.2; // Typical flight time

        // 1. Detuned Drone (Beating Effect)
        // Oscillator A
        const osc1 = this.ctx.createOscillator();
        osc1.type = 'triangle';
        osc1.frequency.setValueAtTime(65, t); // Low C

        // Oscillator B (Detuned)
        const osc2 = this.ctx.createOscillator();
        osc2.type = 'sawtooth';
        osc2.frequency.setValueAtTime(70, t); // 5Hz difference = 5 beats/sec

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.4, t + 0.2); // Fade in
        gain.gain.linearRampToValueAtTime(0, t + duration); // Fade out

        // Lowpass to smooth the sawtooth
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 300;

        osc1.connect(gain);
        osc2.connect(filter); filter.connect(gain);
        gain.connect(this.masterGain);

        osc1.start(t); osc1.stop(t + duration);
        osc2.start(t); osc2.stop(t + duration);
    }

    /**
     * S3 Phase 3: The Impact (Celestial Gong)
     * "Massive Bell/Gong resonance"
     */
    public playVoidImpact() {
        console.log('[AUDIO DEBUG] playVoidImpact called, ctx:', !!this.ctx, 'masterGain:', !!this.masterGain);
        if (!this.ctx || !this.masterGain) return;
        const t = this.ctx.currentTime;

        // 1. FM Gong Setup
        const carrier = this.ctx.createOscillator();
        const modulator = this.ctx.createOscillator();
        const modGain = this.ctx.createGain();
        const master = this.ctx.createGain();

        // Ratios: C = Freq, M = Freq * Ratio
        // Ratio 1:1.41 creates discordant metallic sounds
        const freq = 150;
        carrier.frequency.value = freq;
        modulator.frequency.value = freq * 1.45; // slightly inharmonic

        // Modulation Intensity Envelope
        modGain.gain.setValueAtTime(800, t); // High modulation index (Crash)
        modGain.gain.exponentialRampToValueAtTime(100, t + 2.0); // Ringing out

        modulator.connect(modGain);
        modGain.connect(carrier.frequency); // FM Synthesis

        carrier.connect(master);
        master.connect(this.masterGain);

        // Amplitude Envelope (Long tail)
        master.gain.setValueAtTime(0.8, t);
        master.gain.exponentialRampToValueAtTime(0.01, t + 3.0); // 3s decay

        carrier.start(t); carrier.stop(t + 3.0);
        modulator.start(t); modulator.stop(t + 3.0);

        // 2. Sub-Bass Thud (Physical Impact)
        const sub = this.ctx.createOscillator();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(80, t);
        sub.frequency.exponentialRampToValueAtTime(20, t + 0.5);

        const subGain = this.ctx.createGain();
        subGain.gain.setValueAtTime(1.0, t); // Heavy impact
        subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

        sub.connect(subGain);
        subGain.connect(this.masterGain);
        sub.start(t); sub.stop(t + 0.5);
    }

    playParry() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;

        // 1. High Metallic Ring (Sine fundamental)
        const osc1 = this.ctx.createOscillator();
        const gain1 = this.ctx.createGain();
        osc1.connect(gain1);
        gain1.connect(this.masterGain!);
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(1200, t);
        gain1.gain.setValueAtTime(0, t);
        gain1.gain.linearRampToValueAtTime(0.5, t + 0.01);
        gain1.gain.exponentialRampToValueAtTime(0.001, t + 1.2); // Long tail ring
        osc1.start(t);
        osc1.stop(t + 1.2);

        // 2. Overtone (Discordant high pitch for metal texture)
        const osc2 = this.ctx.createOscillator();
        const gain2 = this.ctx.createGain();
        osc2.connect(gain2);
        gain2.connect(this.masterGain!);
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(3200, t);
        gain2.gain.setValueAtTime(0, t);
        gain2.gain.linearRampToValueAtTime(0.3, t + 0.01);
        gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
        osc2.start(t);
        osc2.stop(t + 0.6);

        // 3. Impact Click (Sharp attack)
        const osc3 = this.ctx.createOscillator();
        const gain3 = this.ctx.createGain();
        osc3.connect(gain3);
        gain3.connect(this.masterGain!);
        osc3.type = 'square';
        osc3.frequency.setValueAtTime(500, t);
        osc3.frequency.exponentialRampToValueAtTime(5000, t + 0.05); // Zip up
        gain3.gain.setValueAtTime(0.2, t);
        gain3.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        osc3.start(t);
        osc3.stop(t + 0.05);
    }

    playDash() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const noise = this.createNoiseNode();
        if (!noise) return;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, t);
        filter.frequency.linearRampToValueAtTime(100, t + 0.3);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.4, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.3);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain!);
        noise.start(t);
        noise.stop(t + 0.3);
    }



    playLevelUp() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const playNote = (freq: number, offset: number) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.connect(gain);
            gain.connect(this.masterGain!);
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, t + offset);
            gain.gain.setValueAtTime(0.15, t + offset);
            gain.gain.exponentialRampToValueAtTime(0.01, t + offset + 0.2);
            osc.start(t + offset);
            osc.stop(t + offset + 0.2);
        };
        playNote(523.25, 0);
        playNote(659.25, 0.1);
        playNote(783.99, 0.2);
        playNote(1046.50, 0.3);
    }

    playCoinPing() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2000, t);
        osc.frequency.exponentialRampToValueAtTime(3000, t + 0.1);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        osc.start(t);
        osc.stop(t + 0.5);
    }

    playSkill(index: number) {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        if (index === 3) {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.masterGain!);
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(100, t);
            osc.frequency.linearRampToValueAtTime(50, t + 1.5);
            gain.gain.setValueAtTime(0.5, t);
            gain.gain.linearRampToValueAtTime(0, t + 1.5);
            osc.start(t);
            osc.stop(t + 1.5);
        } else {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.masterGain!);
            osc.type = 'square';
            osc.frequency.setValueAtTime(440 + index * 100, t);
            osc.frequency.exponentialRampToValueAtTime(880 + index * 100, t + 0.1);
            gain.gain.setValueAtTime(0.2, t);
            gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
            osc.start(t);
            osc.stop(t + 0.1);
        }
    }

    // NEW: Taoist Paper Sounds (Sync with AudioManager)
    public playPaperThrow() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;

        // High pass noise for "swish"
        const noise = this.createNoiseNode();
        if (noise) {
            const f = this.ctx.createBiquadFilter();
            f.type = 'highpass';
            f.frequency.setValueAtTime(2000, t);

            const g = this.ctx.createGain();
            // Using masterGain for output
            f.connect(g); g.connect(this.masterGain!);
            noise.connect(f);

            g.gain.setValueAtTime(0.08, t); // Very quiet
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.1); // Short

            noise.start(t); noise.stop(t + 0.1);
        }
    }

    public playPaperHit() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;

        // "Pupu" - Bandpassed noise burst
        const noise = this.createNoiseNode();
        if (noise) {
            const f = this.ctx.createBiquadFilter();
            f.type = 'bandpass';
            f.frequency.setValueAtTime(400, t); // Lower freq for body
            f.Q.value = 1.0;

            const g = this.ctx.createGain();
            f.connect(g); g.connect(this.masterGain!);
            noise.connect(f);

            g.gain.setValueAtTime(0.2, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.08); // Very short "bap"

            noise.start(t); noise.stop(t + 0.08);
        }
    }

    public playTalismanActivation() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;

        // Sharp "Snap" (Paper tearing/cracking)
        // 1. Crack (High frequency burst)
        const noise = this.createNoiseNode();
        if (noise) {
            const f = this.ctx.createBiquadFilter();
            f.type = 'highpass';
            f.frequency.setValueAtTime(5000, t);

            const g = this.ctx.createGain();
            f.connect(g); g.connect(this.masterGain!);
            noise.connect(f);

            g.gain.setValueAtTime(0.15, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

            noise.start(t); noise.stop(t + 0.05);
        }

        // 2. Tonal "Ding" (Subtle magic resonance)
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1500, t);
        osc.frequency.exponentialRampToValueAtTime(500, t + 0.2);

        const g2 = this.ctx.createGain();
        osc.connect(g2); g2.connect(this.masterGain!);

        g2.gain.setValueAtTime(0.1, t);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

        osc.start(t); osc.stop(t + 0.2);
    }

    // New: Crisp, Heavy Single Shot for High Noon
    // INCREASED VOLUME as requested
    playHighNoonBang() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;

        // 1. The Kick (Low Boom)
        const kickOsc = this.ctx.createOscillator();
        const kickGain = this.ctx.createGain();
        kickOsc.connect(kickGain);
        kickGain.connect(this.masterGain!);

        kickOsc.frequency.setValueAtTime(120, t);
        kickOsc.frequency.exponentialRampToValueAtTime(40, t + 0.1);

        // Volume Boosted
        kickGain.gain.setValueAtTime(2.0, t);
        kickGain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);

        kickOsc.start(t);
        kickOsc.stop(t + 0.3);

        // 2. The Crack (High Burst Noise)
        const noise = this.createNoiseNode();
        if (noise) {
            const nGain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();

            // Highpass to ensure crispness
            filter.type = 'highpass';
            filter.frequency.setValueAtTime(1200, t);

            // Volume Boosted
            nGain.gain.setValueAtTime(1.5, t);
            nGain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);

            noise.connect(filter);
            filter.connect(nGain);
            nGain.connect(this.masterGain!);
            noise.start(t);
            noise.stop(t + 0.15);
        }
    }

    // New: Lasso Impact - "Pa!" + Sizzle
    playLassoImpact() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;

        // 1. "Pa!" - Sharp Snap/Pop
        // White Noise burst with tight envelope
        const noise = this.createNoiseNode();
        if (noise) {
            const gain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();

            // Highpass/Bandpass to get the "snap" character
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(2000, t);
            filter.Q.value = 0.5;

            gain.gain.setValueAtTime(0, t);
            gain.gain.linearRampToValueAtTime(0.8, t + 0.005); // Super fast attack
            gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1); // Short decay

            noise.connect(filter); filter.connect(gain); gain.connect(this.masterGain!);
            noise.start(t); noise.stop(t + 0.1);
        }

        // 2. Sizzle - Electric Current
        const sizzle = this.createNoiseNode();
        if (sizzle) {
            const sGain = this.ctx.createGain();
            const sFilter = this.ctx.createBiquadFilter();

            sFilter.type = 'highpass';
            sFilter.frequency.setValueAtTime(3000, t);

            sGain.gain.setValueAtTime(0.3, t);
            sGain.gain.exponentialRampToValueAtTime(0.01, t + 0.5);

            sizzle.connect(sFilter); sFilter.connect(sGain); sGain.connect(this.masterGain!);
            sizzle.start(t); sizzle.stop(t + 0.5);
        }
    }

    // New Western/Gunner specific SFX
    playWesternSkill(index: number) {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;

        if (index === 0) {
            // ELECTRO-LASSO: Throw sound (Whoosh)
            const noise = this.createNoiseNode();
            if (noise) {
                const gain = this.ctx.createGain();
                const filter = this.ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(400, t);
                filter.frequency.linearRampToValueAtTime(1200, t + 0.2);

                gain.gain.setValueAtTime(0.4, t);
                gain.gain.linearRampToValueAtTime(0, t + 0.3);

                noise.connect(filter); filter.connect(gain); gain.connect(this.masterGain!);
                noise.start(t); noise.stop(t + 0.3);
            }

        } else if (index === 1) {
            // FAN THE HAMMER: Rapid fire
            // Burst of 5 quick shots
            for (let i = 0; i < 6; i++) {
                const st = t + i * 0.05;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'square';
                osc.frequency.setValueAtTime(600, st);
                osc.frequency.exponentialRampToValueAtTime(100, st + 0.04);
                gain.gain.setValueAtTime(0.2, st);
                gain.gain.exponentialRampToValueAtTime(0.01, st + 0.04);
                osc.connect(gain); gain.connect(this.masterGain!);
                osc.start(st); osc.stop(st + 0.04);
            }

        } else if (index === 2) {
            // TNT: Fuse Hiss -> Boom
            // Hiss
            const noise = this.createNoiseNode();
            if (noise) {
                const gain = this.ctx.createGain();
                const filter = this.ctx.createBiquadFilter();
                filter.type = 'bandpass'; filter.frequency.value = 2000;
                gain.gain.setValueAtTime(0.1, t);
                gain.gain.linearRampToValueAtTime(0, t + 0.5);
                noise.connect(filter); filter.connect(gain); gain.connect(this.masterGain!);
                noise.start(t); noise.stop(t + 0.5);
            }
            // Boom (Delayed)
            setTimeout(() => this.playExplosion(), 500);

        } else if (index === 3) {
            // HIGH NOON: Bell (Buildup only)
            // Removed Eagle Screech

            // 2. Bell (FM Synth)
            const carrier = this.ctx.createOscillator();
            const modulator = this.ctx.createOscillator();
            const modGain = this.ctx.createGain();
            const master = this.ctx.createGain();

            carrier.frequency.value = 440; // A4
            modulator.frequency.value = 600; // Bell overtone
            modGain.gain.value = 1000;

            modulator.connect(modGain);
            modGain.connect(carrier.frequency);
            carrier.connect(master);
            master.connect(this.masterGain!);

            master.gain.setValueAtTime(0, t);
            master.gain.linearRampToValueAtTime(0.5, t + 0.02);
            master.gain.exponentialRampToValueAtTime(0.001, t + 2.5);

            carrier.start(t); carrier.stop(t + 2.5);
            modulator.start(t); modulator.stop(t + 2.5);
        }
    }

    playUiSelect() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, t);
        osc.frequency.exponentialRampToValueAtTime(600, t + 0.1);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
    }

    playUpgradeSelect() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const freqs = [880, 1108, 1318, 1760];
        freqs.forEach((f, i) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.connect(gain);
            gain.connect(this.masterGain!);
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, t + i * 0.05);
            const startTime = t + i * 0.05;
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.15, startTime + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.4);
            osc.start(startTime);
            osc.stop(startTime + 0.4);
        });
    }

    playPortal() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(200, t);
        osc.frequency.linearRampToValueAtTime(800, t + 2.0);
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        lfo.frequency.value = 10;
        lfo.connect(lfoGain);
        lfoGain.connect(gain.gain);
        gain.gain.setValueAtTime(0.3, t);
        gain.gain.linearRampToValueAtTime(0, t + 2.0);
        osc.start(t);
        lfo.start(t); // FIX: Must start before stop
        osc.stop(t + 2.0);
        lfo.stop(t + 2.0);
    }

    // S4: CHIBAKU TENSEI (Impact)
    playExplosion() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const noise = this.createNoiseNode();
        if (!noise) return;
        const gain = this.ctx.createGain();

        // 1. Core Sub-bass
        osc.frequency.setValueAtTime(50, t);
        osc.frequency.exponentialRampToValueAtTime(10, t + 0.8);
        osc.type = 'sine';

        // 2. Noise debris
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, t);
        filter.frequency.linearRampToValueAtTime(100, t + 1.0);

        osc.connect(gain);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain!);

        gain.gain.setValueAtTime(0.5, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 1.0);

        osc.start(t);
        noise.start(t);
        osc.stop(t + 1.0);
        noise.stop(t + 1.0);
    }

    // Boss Temple - Toxic Reactor
    playSludgeBubble() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.frequency.setValueAtTime(120, t);
        osc.frequency.exponentialRampToValueAtTime(80, t + 0.3);
        osc.frequency.linearRampToValueAtTime(200, t + 0.5); // Bubble pop
        osc.type = 'triangle';
        osc.connect(gain);
        gain.connect(this.masterGain!);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.1, t + 0.2);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.5);
        osc.start(t);
        osc.stop(t + 0.5);
    }

    // Boss Temple - Shogun Shrine
    playGhostWhisper() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const noise = this.createNoiseNode();
        if (!noise) return;
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(800, t);
        filter.Q.value = 2; // Resonant wind

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain!);

        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.08, t + 0.5);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 1.5);

        noise.start(t);
        noise.stop(t + 1.5);
    }

    // Boss Temple - Hellfire Totem
    playLavaHiss() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const noise = this.createNoiseNode();
        if (!noise) return;
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        filter.type = 'highpass';
        filter.frequency.setValueAtTime(1000, t);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain!);

        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.8);

        noise.start(t);
        noise.stop(t + 0.8);
    }

    // Deep Earth Rumble for Tectonic Rupture
    public playEarthRupture() {
        if (!this.ctx || this.isMuted || !this.masterGain) return;
        const t = this.ctx.currentTime;

        // 1. Sub-bass Rumble (Oscillator)
        const osc = this.ctx.createOscillator();
        const oscGain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(60, t);
        osc.frequency.exponentialRampToValueAtTime(30, t + 0.8);

        // Lowpass to make it a rumble not a buzz
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(150, t);

        const noise = this.createNoiseNode();
        const noiseGain = this.ctx.createGain();

        // Connect graph
        osc.connect(filter);
        filter.connect(oscGain);
        oscGain.connect(this.masterGain);

        oscGain.gain.setValueAtTime(0.5, t);
        oscGain.gain.exponentialRampToValueAtTime(0.01, t + 0.8);

        if (noise) {
            const noiseFilter = this.ctx.createBiquadFilter();
            noiseFilter.type = 'bandpass';
            noiseFilter.frequency.setValueAtTime(400, t);

            noise.connect(noiseFilter);
            noiseFilter.connect(noiseGain);
            noiseGain.connect(this.masterGain);

            noiseGain.gain.setValueAtTime(0, t);
            noiseGain.gain.linearRampToValueAtTime(0.4 * this.sfxVolume, t + 0.1);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.6);

            noise.start(t);
            noise.stop(t + 0.8);
        }

        osc.start(t);
        osc.stop(t + 0.8);
    }

    playThunder() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;
        const noise = this.createNoiseNode();
        if (!noise) return;

        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(400, t);
        filter.frequency.exponentialRampToValueAtTime(40, t + 0.8);

        gain.gain.setValueAtTime(0.5, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 1.0);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain!);
        noise.start(t);
        noise.stop(t + 1.0);
    }

    playWaterBalloonPop() {
        if (!this.ctx || this.isMuted) return;
        const t = this.ctx.currentTime;

        // High frequency snap
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, t);
        osc.frequency.exponentialRampToValueAtTime(200, t + 0.05);
        gain.gain.setValueAtTime(0.3, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(t); osc.stop(t + 0.05);

        // Low thud
        const thud = this.ctx.createOscillator();
        const tGain = this.ctx.createGain();
        thud.type = 'triangle';
        thud.frequency.setValueAtTime(80, t);
        thud.frequency.exponentialRampToValueAtTime(20, t + 0.2);
        tGain.gain.setValueAtTime(0.4, t);
        tGain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        thud.connect(tGain);
        tGain.connect(this.masterGain!);
        thud.start(t); thud.stop(t + 0.2);
    }
}

// Singleton instance
export const audioManager = new AudioSystem();
export default audioManager;