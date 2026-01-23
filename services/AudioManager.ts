
// =====================================================================
// BGM TRACK TYPES
// =====================================================================
export interface BgmTrack {
    id: string;
    filename: string;
    name: string;
    path: string;          // URL path for server tracks
    blobUrl?: string;      // Blob URL for user-uploaded tracks
    size: number;
    sizeFormatted: string;
    duration?: number;     // Duration in seconds (populated after loading)
    isUserTrack?: boolean; // True if uploaded by user
}

interface PlaybackState {
    trackId: string;
    position: number;      // Playback position in seconds
    savedAt: number;       // Timestamp
}

class AudioManager {
    private context: AudioContext | null = null;
    private buffers: Map<string, AudioBuffer> = new Map();
    private isMuted: boolean = false;


    // Gain Nodes for mixing
    private masterGain: GainNode | null = null;
    private bgmGainNode: GainNode | null = null;
    private sfxGainNode: GainNode | null = null;

    // New: Side-chain Ducking & Combat Layer
    private bgmDuckNode: GainNode | null = null;
    private combatGainNode: GainNode | null = null;

    private noiseBuffer: AudioBuffer | null = null;

    // BGM Sequencing (Pentatonic Theme)
    private bgmInterval: number | null = null;
    private bgmStep: number = 0;
    private bgmTempo: number = 60; // Slower, contemplative tempo (Adagio)

    // Combat Drum Loop State
    private combatDrumInterval: number | null = null;
    private isCombatActive: boolean = false;

    // For stateful sounds like charge hum
    private chargeHum: { osc: AudioBufferSourceNode, gain: GainNode } | null = null;

    // =====================================================================
    // EXTERNAL BGM SYSTEM (Local Files)
    // =====================================================================
    private audioElement: HTMLAudioElement | null = null;
    private externalTracks: BgmTrack[] = [];
    private userTracks: BgmTrack[] = []; // User-uploaded tracks (stored in IndexedDB)
    private currentTrackIndex: number = 0;
    private isExternalBgmActive: boolean = false;
    private shuffleMode: boolean = false;
    private bgmVolume: number = 0.4;
    private static readonly DB_NAME = 'GameAudioDB';
    private static readonly STORE_NAME = 'userTracks';
    private static readonly PLAYBACK_STATE_KEY = 'bgmPlaybackState';

    // Callback for UI sync when track changes
    private onTrackChangeCallback: ((index: number, name: string) => void) | null = null;

    // 单例模式
    private static instance: AudioManager;

    private constructor() { }

    public static getInstance(): AudioManager {
        if (!AudioManager.instance) {
            AudioManager.instance = new AudioManager();
        }
        return AudioManager.instance;
    }

    public init() {
        if (!this.context) {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            this.context = new AudioContextClass();

            // Create Mixer Structure
            this.masterGain = this.context.createGain();
            this.bgmGainNode = this.context.createGain();
            this.sfxGainNode = this.context.createGain();

            // New Nodes
            this.bgmDuckNode = this.context.createGain();
            this.combatGainNode = this.context.createGain();

            // Connect Master
            this.masterGain.connect(this.context.destination);

            // Route BGM: Source -> BGM Volume -> Ducking -> Master
            this.bgmGainNode.connect(this.bgmDuckNode);
            this.bgmDuckNode.connect(this.masterGain);

            // Route SFX: Source -> SFX Volume -> Master
            this.sfxGainNode.connect(this.masterGain);

            // Route Combat: Combat Source -> Combat Gain -> SFX Gain (controlled by SFX slider)
            this.combatGainNode.connect(this.sfxGainNode);

            // Default Levels
            this.bgmGainNode.gain.value = 0.4;
            this.bgmDuckNode.gain.value = 1.0; // Default: No ducking
            this.sfxGainNode.gain.value = 0.3;
            this.combatGainNode.gain.value = 0.0; // Default: Silent (Non-combat)

            this.generateHeavyMagnumSound();
            this.generateNoiseBuffer();
        }
        if (this.context.state === 'suspended') {
            this.context.resume();
        }
    }

    // --- VOLUME CONTROL ---

    public setMuted(muted: boolean) {
        this.isMuted = muted;
        if (this.masterGain && this.context) {
            const t = this.context.currentTime;
            this.masterGain.gain.cancelScheduledValues(t);
            this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, t, 0.1);
        }
    }

    public setBgmVolume(volume: number) {
        console.log('[AudioManager] Setting BGM Volume:', volume);
        this.bgmVolume = volume; // Store for later use

        // Update internal BGM gain node
        if (this.bgmGainNode && this.context) {
            const t = this.context.currentTime;
            this.bgmGainNode.gain.cancelScheduledValues(t);
            // Use linear ramp for reliable volume change, checking for finite values
            if (Number.isFinite(volume)) {
                this.bgmGainNode.gain.setValueAtTime(this.bgmGainNode.gain.value, t);
                this.bgmGainNode.gain.linearRampToValueAtTime(volume, t + 0.1);
            }
        }

        // Update external BGM audio element
        if (this.audioElement) {
            this.audioElement.volume = this.isMuted ? 0 : volume;
        }
    }

    public setSfxVolume(volume: number) {
        if (this.sfxGainNode && this.context) {
            const t = this.context.currentTime;
            this.sfxGainNode.gain.cancelScheduledValues(t);
            this.sfxGainNode.gain.setTargetAtTime(volume, t, 0.1);
        }
    }

    // --- SIDE-CHAIN DUCKING & COMBAT LAYERING ---

    /**
     * Ducks the BGM volume (Side-chain effect).
     * @param targetVolume Volume multiplier (e.g. 0.4 for 40%). Default 1.0 (No ducking).
     * @param duration Fade duration in seconds.
     */
    public duckMusic(targetVolume: number = 1.0, duration: number = 1.0) {
        if (this.bgmDuckNode && this.context) {
            const t = this.context.currentTime;
            this.bgmDuckNode.gain.cancelScheduledValues(t);
            this.bgmDuckNode.gain.setTargetAtTime(targetVolume, t, duration / 3); // Time constant approx 1/3 of duration
        }
    }

    /**
     * Controls the intensity of the Combat Layer (War Drums).
     * @param intensity Volume level (0.0 to 1.0).
     * @param duration Fade duration in seconds.
     */
    public setCombatIntensity(intensity: number, duration: number = 2.0) {
        if (this.combatGainNode && this.context) {
            const t = this.context.currentTime;
            this.combatGainNode.gain.cancelScheduledValues(t);
            this.combatGainNode.gain.setTargetAtTime(intensity, t, duration / 3);

            // Optimization: If intensity > 0, ensure loop is running.
            // If intensity == 0, we can potentially stop it later, but keeping it synced is better.
            if (intensity > 0 && !this.isCombatActive) {
                this.startCombatDrums();
            }
        }
    }

    /**
     * Starts the procedural War Drum loop.
     * 100 BPM, Driving Taiko style.
     */
    public startCombatDrums() {
        if (this.isCombatActive || this.combatDrumInterval) return;
        if (!this.context) this.init();

        this.isCombatActive = true;

        // 100 BPM
        const tempo = 100;
        const stepTime = (60 / tempo) / 4 * 1000; // 16th notes
        let step = 0;

        this.combatDrumInterval = window.setInterval(() => {
            if (this.isMuted) return;
            // Only play if volume is audible to save CPU
            if (this.combatGainNode && this.combatGainNode.gain.value > 0.01) {
                this.playCombatDrumStep(step);
            }
            step = (step + 1) % 16;
        }, stepTime);
    }

    public stopCombatDrums() {
        if (this.combatDrumInterval) {
            clearInterval(this.combatDrumInterval);
            this.combatDrumInterval = null;
        }
        this.isCombatActive = false;
    }

    private playCombatDrumStep(step: number) {
        if (!this.context || !this.combatGainNode) return;
        const t = this.context.currentTime;

        // Pattern: War Drum (Taiko Layout)
        // K . . K S . K . 
        // K . S . K K . S

        const kick = (vol: number) => {
            const osc = this.context!.createOscillator();
            osc.frequency.setValueAtTime(80, t);
            osc.frequency.exponentialRampToValueAtTime(30, t + 0.15);

            const g = this.context!.createGain();
            g.gain.setValueAtTime(vol, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

            // Lowpass for "Thud"
            const f = this.context!.createBiquadFilter();
            f.type = 'lowpass';
            f.frequency.value = 150;

            osc.connect(f); f.connect(g); g.connect(this.combatGainNode!);
            osc.start(t); osc.stop(t + 0.3);
        };

        const snare = (vol: number) => {
            const n = this.createNoiseNode();
            if (!n) return;

            const f = this.context!.createBiquadFilter();
            f.type = 'lowpass'; f.frequency.value = 800; // Muffled war drum hit

            const g = this.context!.createGain();
            g.gain.setValueAtTime(vol, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

            n.connect(f); f.connect(g); g.connect(this.combatGainNode!);
            n.start(t); n.stop(t + 0.2);
        };

        // Heavy Accent on 0
        if (step % 16 === 0) kick(1.0);
        // Off-beats
        if (step % 16 === 3) kick(0.6);
        if (step % 16 === 6) snare(0.5);
        if (step % 16 === 8) kick(0.8);
        if (step % 16 === 10) kick(0.7);
        if (step % 16 === 14) snare(0.6);
    }

    // --- ASSETS ---

    private generateNoiseBuffer() {
        if (!this.context) return;
        const duration = 2.0;
        const sampleRate = this.context.sampleRate;
        this.noiseBuffer = this.context.createBuffer(1, sampleRate * duration, sampleRate);
        const data = this.noiseBuffer.getChannelData(0);

        // Revert to White Noise (Safe & Fast)
        // We will shape this into "Stone Texture" using filters in real-time
        for (let i = 0; i < sampleRate * duration; i++) {
            data[i] = Math.random() * 2 - 1;
        }
    }

    private createNoiseNode(): AudioBufferSourceNode | null {
        if (!this.context || !this.noiseBuffer) return null;
        const node = this.context.createBufferSource();
        node.buffer = this.noiseBuffer;
        node.loop = true;
        return node;
    }

    // --- STATEFUL SFX ---

    public startChargeHum() {
        if (this.chargeHum || !this.context || !this.sfxGainNode || this.isMuted) return;

        const t = this.context.currentTime;
        const osc = this.createNoiseNode()!;
        const gain = this.context.createGain();
        const filter = this.context.createBiquadFilter();

        // Wind/Energy hum
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(400, t);
        filter.Q.value = 1.5;

        // Oscillate frequency slightly
        const lfo = this.context.createOscillator();
        lfo.frequency.value = 8;
        const lfoGain = this.context.createGain();
        lfoGain.gain.value = 100;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start(t);

        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.5, t + 0.5); // Fade in

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGainNode);
        osc.start(t);

        this.chargeHum = { osc, gain };
    }

    public stopChargeHum() {
        if (!this.chargeHum || !this.context) return;

        const t = this.context.currentTime;
        this.chargeHum.gain.gain.cancelScheduledValues(t);
        this.chargeHum.gain.gain.setTargetAtTime(0, t, 0.2); // Fade out
        this.chargeHum.osc.stop(t + 0.3);

        this.chargeHum = null;
    }

    // --- GIANT SWORD AUDIO LOOP (Dynamic Speed) ---
    // [FIX] User requested no "buzzing". Replaced Sawtooth with pure Filtered Noise (Wind).
    private giantSwordLoop: { noise: AudioBufferSourceNode, gain: GainNode, filter: BiquadFilterNode } | null = null;

    public startGiantSwordLoop() {
        if (this.giantSwordLoop || !this.context || !this.sfxGainNode || this.isMuted) return;

        const t = this.context.currentTime;

        // Source: White Noise
        const noise = this.createNoiseNode();
        if (!noise) return;

        // Filter: Lowpass to shape wind
        const filter = this.context.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(80, t); // Start very low (deep rumble)
        filter.Q.value = 0.5; // Soft resonance

        // Gain: Controls volume
        const masterGain = this.context.createGain();
        masterGain.gain.setValueAtTime(0, t);

        noise.connect(filter);
        filter.connect(masterGain);
        masterGain.connect(this.sfxGainNode);

        noise.start(t);

        this.giantSwordLoop = { noise, gain: masterGain, filter };
    }

    public updateGiantSwordLoop(speed: number) {
        if (!this.giantSwordLoop || !this.context) return;

        const t = this.context.currentTime;
        // Clamp speed max to 40 for audio purpose
        const normalizedSpeed = Math.min(speed, 40) / 40;

        // Volume: Linear faint -> Moderate
        // Min 0.0, Max 0.6
        const targetVol = normalizedSpeed * 0.6;
        this.giantSwordLoop.gain.gain.setTargetAtTime(targetVol, t, 0.1);

        // Filter Cutoff: The "Whoosh"
        // Base 80Hz -> Max 800Hz
        const targetCutoff = 80 + normalizedSpeed * 720;
        this.giantSwordLoop.filter.frequency.setTargetAtTime(targetCutoff, t, 0.1);
    }

    public stopGiantSwordLoop() {
        if (!this.giantSwordLoop || !this.context) return;

        const t = this.context.currentTime;
        this.giantSwordLoop.gain.gain.cancelScheduledValues(t);
        this.giantSwordLoop.gain.gain.setTargetAtTime(0, t, 0.3); // Fade out

        this.giantSwordLoop.noise.stop(t + 0.4);

        this.giantSwordLoop = null;
    }
    /**
     * Standard utility to play an external MP3/WAV file as an SFX
     */
    public async playUrlSFX(url: string, volume: number = 1.0) {
        if (!this.context) this.init();
        if (this.isMuted || !this.context || !this.sfxGainNode) return;

        try {
            // Use cached buffer if available
            let buffer = this.buffers.get(url);
            if (!buffer) {
                const response = await fetch(url);
                const arrayBuffer = await response.arrayBuffer();
                buffer = await this.context.decodeAudioData(arrayBuffer);
                this.buffers.set(url, buffer);
            }

            const source = this.context.createBufferSource();
            source.buffer = buffer;
            const gain = this.context.createGain();
            gain.gain.value = volume;

            source.connect(gain);
            gain.connect(this.sfxGainNode);
            source.start(0);
        } catch (e) {
            console.error(`[AudioManager] Failed to play SFX: ${url}`, e);
        }
    }

    public playShinraTensei() {
        this.playUrlSFX('/aaa/神罗天征.mp3', 1.2);
    }

    public playChibakuTensei() {
        this.playUrlSFX('/aaa/音频编辑_爱给网_aigei_com.mp3', 1.0);
    }

    // =====================================================================
    // SHENRA TENSEI (S2) AUDIO
    // =====================================================================

    /** 
     * S2 Phase 1: Gathering (0s - 1.9s)
     * "Deep gravitational hum rising in intensity"
     */
    public playShenraGather() {
        if (!this.context || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // 1. Drone Oscillator (Sawtooth -> Lowpassed)
        const osc = this.context.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(50, t); // Start low (50Hz)
        osc.frequency.exponentialRampToValueAtTime(150, t + 1.9); // Rise to 150Hz over 1.9s

        // 2. Filter (Closed -> Slightly Opening)
        const filter = this.context.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.value = 2.0;
        filter.frequency.setValueAtTime(100, t);
        filter.frequency.linearRampToValueAtTime(400, t + 1.9);

        // 3. Tremolo (Amplitude Modulation) - "Unstable Energy"
        const lfo = this.context.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(8, t); // 8Hz flutter
        lfo.frequency.linearRampToValueAtTime(15, t + 1.9); // Speed up

        const lfoGain = this.context.createGain();
        lfoGain.gain.value = 0.3; // Modulation depth
        lfo.connect(lfoGain);

        const vca = this.context.createGain();
        vca.gain.setValueAtTime(0.7, t);
        lfoGain.connect(vca.gain); // AM Synthesis

        // 4. Main Envelope
        const masterGain = this.context.createGain();
        masterGain.gain.setValueAtTime(0, t);
        masterGain.gain.linearRampToValueAtTime(0.4, t + 0.5); // Fade in
        masterGain.gain.linearRampToValueAtTime(0.8, t + 1.8); // Peak tension
        masterGain.gain.setValueAtTime(0, t + 1.9); // CUT OFF ABRUPTLY at 1.9s

        // Graph
        osc.connect(filter);
        filter.connect(vca);
        vca.connect(masterGain);
        masterGain.connect(this.sfxGainNode);

        lfo.start(t);
        osc.start(t);
        lfo.stop(t + 1.9);
        osc.stop(t + 1.9);
    }

    /**
     * S2 Phase 2: The Vacuum Ping (At 1.9s)
     * "Tiny sliver of silence/high pitch before the drop"
     */
    public playShenraPing() {
        if (!this.context || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        const osc = this.context.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2000, t);

        const gain = this.context.createGain();
        gain.gain.setValueAtTime(0.3, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15); // Very short blip

        osc.connect(gain);
        gain.connect(this.sfxGainNode);
        osc.start(t);
        osc.stop(t + 0.2);
    }

    /**
     * S2 Phase 3: The Burst (1.9s+)
     * "Massive Air Displacement" (Sub-bass + Thud, NO High Noise)
     */
    public playShenraBurst() {
        if (!this.context || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // Layer 1: Sub-Bass Drop (The "Boom")
        const subOsc = this.context.createOscillator();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(120, t);
        subOsc.frequency.exponentialRampToValueAtTime(30, t + 0.6); // Drop fast

        const subGain = this.context.createGain();
        subGain.gain.setValueAtTime(0.8, t);
        subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);

        subOsc.connect(subGain);
        subGain.connect(this.sfxGainNode);
        subOsc.start(t); subOsc.stop(t + 0.8);

        // Layer 2: Air Impact (Filtered Noise "Thump")
        const noise = this.createNoiseNode();
        if (noise) {
            const filter = this.context.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(150, t); // Very low cutoff, no sizzle
            filter.Q.value = 1.0;

            const noiseGain = this.context.createGain();
            noiseGain.gain.setValueAtTime(0.8, t);
            noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.4); // Short thump

            noise.connect(filter);
            filter.connect(noiseGain);
            noiseGain.connect(this.sfxGainNode);
            noise.start(t); noise.stop(t + 0.4);
        }

    }

    /**
     * TAIJI PARRY: "Soft Airflow"
     * A gentle wash of filtered noise + deep sine wave.
     * "Movement of Air" without aggressive attack.
     */
    public playTaijiParry() {
        if (!this.context || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // Layer 1: The "Breath" (Filtered Noise)
        const noise = this.createNoiseNode();
        if (noise) {
            const filter = this.context.createBiquadFilter();
            filter.type = 'lowpass';
            // Sweep filter down to simulate motion calming
            filter.frequency.setValueAtTime(800, t);
            filter.frequency.exponentialRampToValueAtTime(200, t + 0.4);
            filter.Q.value = 0.5; // Soft resonance

            const gain = this.context.createGain();
            // Soft envelope: Fade in -> Sustain -> Long Fade Out
            gain.gain.setValueAtTime(0, t);
            gain.gain.linearRampToValueAtTime(0.4, t + 0.1);
            gain.gain.exponentialRampToValueAtTime(0.01, t + 0.5);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(this.sfxGainNode);
            noise.start(t);
            noise.stop(t + 0.6);
        }

        // Layer 2: The "Spirit" (Deep Sine Tone)
        // Adds a tonal "Zen" quality to the noisy breath
        const osc = this.context.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(200, t);
        osc.frequency.exponentialRampToValueAtTime(100, t + 0.4); // Pitch drop = grounding

        const oscGain = this.context.createGain();
        oscGain.gain.setValueAtTime(0, t);
        oscGain.gain.linearRampToValueAtTime(0.15, t + 0.05); // Very quiet
        oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

        osc.connect(oscGain);
        oscGain.connect(this.sfxGainNode);
        osc.start(t);
        osc.stop(t + 0.5);
    } // End playTaijiParry




    // =====================================================================
    // PROCEDURAL SWORDSMAN SFX (GENERATORS)
    // [NOTE] These are placeholders using WebAudio synthesis.
    // To use real files, replace the body of these functions with:
    // this.playUrlSFX('/assets/sfx/filename.mp3', volume);
    // =====================================================================

    /**
     * S4: Paper Unfurl (Scroll Open)
     * [REPLACE] Source: /assets/sfx/swordsman/scroll_open.wav
     */
    public playPaperUnfurl() {
        if (!this.context || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // Pink Noise Sweep (Simulating paper friction)
        const noise = this.createNoiseNode();
        if (!noise) return;

        const filter = this.context.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(400, t);
        filter.frequency.linearRampToValueAtTime(1200, t + 1.5); // Sweep up
        filter.Q.value = 0.5;

        const gain = this.context.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.3, t + 0.2);
        gain.gain.linearRampToValueAtTime(0, t + 2.0); // 2s duration

        noise.connect(filter); filter.connect(gain); gain.connect(this.sfxGainNode);
        noise.start(t); noise.stop(t + 2.1);
    }

    /**
     * S4: Ink Drip (Randomized)
     * [REPLACE] Source: /assets/sfx/swordsman/ink_drip_01.wav
     */
    public playInkDrip() {
        if (!this.context || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // Sine Drop (Water droplet)
        const osc = this.context.createOscillator();
        osc.type = 'sine';
        // Random pitch center
        const startFreq = 600 + Math.random() * 400;
        osc.frequency.setValueAtTime(startFreq, t);
        osc.frequency.exponentialRampToValueAtTime(startFreq * 0.5, t + 0.1); // Quick drop

        const gain = this.context.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.15, t + 0.01); // Soft attack
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

        osc.connect(gain); gain.connect(this.sfxGainNode);
        osc.start(t); osc.stop(t + 0.2);
    }

    /**
     * S4: Heavy Gong (Finisher)
     * [REPLACE] Source: /assets/sfx/swordsman/gong_finish.wav
     */
    public playHeavyGong() {
        if (!this.context || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // Check Ducking (Silence everything else)
        this.duckMusic(0.2, 0.1);
        setTimeout(() => this.duckMusic(1.0, 3.0), 500); // Resume after 0.5s

        // Cluster of Low Sines (Metallic spectrum)
        const freqs = [60, 130, 190, 240];
        freqs.forEach((f, i) => {
            const osc = this.context!.createOscillator();
            osc.frequency.setValueAtTime(f, t);
            const g = this.context!.createGain();
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(0.6 / (i + 1), t + 0.05); // Attack
            g.gain.exponentialRampToValueAtTime(0.001, t + 4.0); // Long decay

            osc.connect(g); g.connect(this.sfxGainNode!);
            osc.start(t); osc.stop(t + 4.5);
        });
    }

    /**
     * S2: Sword Air Cut (Throw) - NON-PIERCING
     * [REPLACE] Source: /assets/sfx/swordsman/sword_throw.wav
     */
    public playSwordAirCut() {
        if (!this.context || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // Filtered Noise Swoosh (Not Whistle)
        const noise = this.createNoiseNode();
        if (!noise) return;

        const filter = this.context.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, t);
        filter.frequency.linearRampToValueAtTime(200, t + 0.3); // Down sweep = "Whoosh"

        const gain = this.context.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.25, t + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

        // Pitch Shift Variation (prevent machine gun)
        const rate = 0.9 + Math.random() * 0.2;
        noise.playbackRate.value = rate;

        noise.connect(filter); filter.connect(gain); gain.connect(this.sfxGainNode);
        noise.start(t); noise.stop(t + 0.4);
    }

    /**
     * S2: Low Metal Hit (Stuck)
     * [REPLACE] Source: /assets/sfx/swordsman/sword_hit_ground.wav
     */
    public playLowMetalHit(volume: number = 1.0) {
        if (!this.context || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // Short "Thud" + Faint "Ring"
        // 1. Thud (Square wave blip)
        const osc = this.context.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(100, t);
        osc.frequency.exponentialRampToValueAtTime(40, t + 0.1);

        const g1 = this.context.createGain();
        g1.gain.setValueAtTime(0, t);
        g1.gain.linearRampToValueAtTime(0.3 * volume, t + 0.01);
        g1.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

        // 2. Ring (Sine) - VERY QUIET
        const ring = this.context.createOscillator();
        ring.frequency.setValueAtTime(600, t);

        const g2 = this.context.createGain();
        g2.gain.setValueAtTime(0, t);
        g2.gain.linearRampToValueAtTime(0.05 * volume, t + 0.02);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

        // Lowpass Safety
        const lp = this.context.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 2000;

        osc.connect(g1); g1.connect(lp);
        ring.connect(g2); g2.connect(lp);
        lp.connect(this.sfxGainNode);

        osc.start(t); osc.stop(t + 0.2);
        ring.start(t); ring.stop(t + 0.6);
    }

    // S2 LOOP HANDLER
    private activeDeepWindLoop: AudioBufferSourceNode | null = null;
    private deepWindGain: GainNode | null = null;

    /**
     * S2: Deep Wind Loop (Returning)
     * [REPLACE] Source: /assets/sfx/swordsman/wind_loop_deep.wav
     */
    public playDeepWindLoop() {
        if (this.activeDeepWindLoop) return; // Already playing
        if (!this.context || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        const noise = this.createNoiseNode();
        if (!noise) return;

        const filter = this.context.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(300, t); // Deep rumble
        filter.Q.value = 2.0;

        const gain = this.context.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.4, t + 0.5); // Slow fade in

        // LFO for "Whoo-whoo" pulsing
        const lfo = this.context.createOscillator();
        lfo.frequency.value = 2; // 2Hz pulse
        const lfoG = this.context.createGain();
        lfoG.gain.value = 100;
        lfo.connect(lfoG); lfoG.connect(filter.frequency);
        lfo.start(t);

        noise.connect(filter); filter.connect(gain); gain.connect(this.sfxGainNode);
        noise.start(t);

        this.activeDeepWindLoop = noise;
        this.deepWindGain = gain;
    }

    public stopDeepWindLoop() {
        if (!this.activeDeepWindLoop || !this.deepWindGain || !this.context) return;
        const t = this.context.currentTime;

        // Soft fade out
        this.deepWindGain.gain.cancelScheduledValues(t);
        this.deepWindGain.gain.setTargetAtTime(0, t, 0.2);
        this.activeDeepWindLoop.stop(t + 0.3);

        this.activeDeepWindLoop = null;
        this.deepWindGain = null;
    }

    /**
     * S3: Thunder Snap (Dash Complete)
     * [REPLACE] Source: /assets/sfx/swordsman/thunder_snap.wav
     */
    public playThunderSnap() {
        if (!this.context || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // Logarithmic decay noise
        const noise = this.createNoiseNode();
        if (!noise) return;

        const filter = this.context.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, t); // Muffled pop

        const gain = this.context.createGain();
        gain.gain.setValueAtTime(0.8, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2); // Very short "Zap"

        noise.connect(filter); filter.connect(gain); gain.connect(this.sfxGainNode);
        noise.start(t); noise.stop(t + 0.25);
    }

    /**
     * S2: Glass Shatter (Blade Storm Split)
     * [REPLACE] Source: /assets/sfx/swordsman/glass_shatter.wav
     */
    public playGlassShatter() {
        if (!this.context || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // 1. High Noise Burst (Impact)
        const noise = this.createNoiseNode();
        if (noise) {
            const f = this.context.createBiquadFilter();
            f.type = 'highpass'; f.frequency.value = 2000; // High freq crunch
            const g = this.context.createGain();
            g.gain.setValueAtTime(0.4, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
            noise.connect(f); f.connect(g); g.connect(this.sfxGainNode);
            noise.start(t); noise.stop(t + 0.2);
        }

        // 2. Tonal "Tink" (Debris)
        const osc = this.context.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(3000 + Math.random() * 1000, t);

        const g2 = this.context.createGain();
        g2.gain.setValueAtTime(0.1, t);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

        osc.connect(g2); g2.connect(this.sfxGainNode);
        osc.start(t); osc.stop(t + 0.3);
    }

    // =====================================================================
    // PROCEDURAL BGM: TIAN YA GUO KE STYLE (CHINESE XIANXIA - D MINOR/PENTATONIC)
    // =====================================================================
    public stopBGM() {
        if (this.bgmInterval) {
            clearInterval(this.bgmInterval);
            this.bgmInterval = null;
        }
        // Also stop external BGM if playing
        this.stopExternalBGM();
    }

    // =====================================================================
    // PROCEDURAL BGM: COMFORTABLE & LIVELY (C MAJOR - F-G-Em-Am)
    // =====================================================================
    public startComfortableBGM() {
        if (this.bgmInterval) return;
        if (!this.context) this.init();

        this.bgmTempo = 84;
        const stepTime = (60 / this.bgmTempo) / 4 * 1000;
        this.bgmStep = 0;

        this.bgmInterval = window.setInterval(() => {
            if (this.isMuted) return;
            this.playComfortableStep(this.bgmStep);
            this.bgmStep = (this.bgmStep + 1) % 512; // 32 Bar Loop
        }, stepTime);
    }

    private playComfortableStep(step: number) {
        if (!this.context || !this.bgmGainNode) return;
        const t = this.context.currentTime;

        // Scale: C Major
        const C3 = 130.81, D3 = 146.83, E3 = 164.81, F3 = 174.61, G3 = 196.00, A3 = 220.00, B3 = 246.94;
        const C4 = 261.63, D4 = 293.66, E4 = 329.63, F4 = 349.23, G4 = 392.00, A4 = 440.00, B4 = 493.88;
        const C5 = 523.25, D5 = 587.33, E5 = 659.25, F5 = 698.46, G5 = 783.99, A5 = 880.00, B5 = 987.77, C6 = 1046.50;
        // Fix Missing Notes for Wind Chimes (Scale C Major / A Minor up to 6th octave)
        const E6 = 1318.51, G6 = 1567.98, A6 = 1760.00;
        const C7 = 2093.00, D7 = 2349.32, E7 = 2637.02, G7 = 3135.96, A7 = 3520.00;

        const s = step % 64; // 4 Bar Phrase
        const globalBar = Math.floor(step / 16); // 0-31
        const phraseBar = Math.floor(s / 16); // 0-3 within phrase

        // STRUCTURE (32 Bars)
        // Part A (0-15): Active Day
        const isPartA = globalBar < 16;
        // Part B (16-31): Reflective Night (Breakdown)
        const isPartB = globalBar >= 16;

        let padCutoff = 400;
        let arpVol = 0;
        let drumVol = 0;
        let celloVol = 0;
        let chimeChance = 0;

        // Dynamic Mix
        if (globalBar < 4) { // Intro
            padCutoff = 400; arpVol = 0; drumVol = 0.2;
        } else if (globalBar < 8) { // Build
            padCutoff = 800; arpVol = 0.8; drumVol = 0.5;
        } else if (globalBar < 16) { // Full
            padCutoff = 1200; arpVol = 1.0; drumVol = 1.0;
        } else if (globalBar < 24) { // Breakdown (Part B start)
            padCutoff = 600; arpVol = 0.5; drumVol = 0; // No drums
            celloVol = 0.8; chimeChance = 0.3;
        } else { // Warmth
            padCutoff = 900; arpVol = 0.7; drumVol = 0.1; // Minimal
            celloVol = 0.6; chimeChance = 0.1;
        }

        // --- 1. RHYTHMIC BASS ---
        const playBass = (note: number, len: number) => {
            const osc = this.context!.createOscillator();
            osc.type = 'triangle'; osc.frequency.setValueAtTime(note, t);
            const gain = this.context!.createGain();
            gain.gain.setValueAtTime(0, t);
            if (isPartB) {
                gain.gain.linearRampToValueAtTime(0.3, t + 0.1); // Slow swell
                gain.gain.linearRampToValueAtTime(0, t + len);
            } else {
                gain.gain.linearRampToValueAtTime(0.4, t + 0.02); // Punchy
                gain.gain.exponentialRampToValueAtTime(0.2, t + 0.1);
                gain.gain.linearRampToValueAtTime(0, t + len);
            }
            const f = this.context!.createBiquadFilter();
            f.type = 'lowpass'; f.frequency.setValueAtTime(isPartB ? 200 : 300, t);
            osc.connect(f); f.connect(gain); gain.connect(this.bgmGainNode!);
            osc.start(t); osc.stop(t + len + 0.1);
        };

        let root = F3 / 2;
        if (phraseBar === 1) root = G3 / 2;
        if (phraseBar === 2) root = E3 / 2;
        if (phraseBar === 3) root = A3 / 2;

        if (isPartB) {
            // Simple sustained bass
            if (s % 16 === 0) playBass(root, 1.5);
            if (s % 16 === 8) playBass(root, 1.5);
        } else {
            // Funky
            if (s % 16 === 0) playBass(root, 0.4);
            if (s % 16 === 3) playBass(root * 1.01, 0.2);
            if (s % 16 === 6) playBass(root, 0.3);
            if (s % 16 === 10) playBass(root, 0.2);
            if (s % 16 === 14) playBass(root, 0.6);
        }

        // --- 2. PAD ---
        if (step % 16 === 0) {
            let chord = [F3, A3, C4, E4];
            if (phraseBar === 1) chord = [G3, B3, D4, F4];
            if (phraseBar === 2) chord = [E3, G3, B3, D4];
            if (phraseBar === 3) chord = [A3, C4, E4, G4];
            chord.forEach((n, i) => {
                const osc = this.context!.createOscillator();
                osc.type = 'sine'; osc.frequency.setValueAtTime(n, t);
                const detune = (i % 2 === 0 ? 1 : -1) * 4; osc.detune.value = detune;
                const f = this.context!.createBiquadFilter();
                f.type = 'lowpass'; f.frequency.setValueAtTime(padCutoff, t);
                const lfo = this.context!.createOscillator(); lfo.frequency.value = 0.5;
                const lfoG = this.context!.createGain(); lfoG.gain.value = 100;
                lfo.connect(lfoG); lfoG.connect(f.frequency); lfo.start(t);
                const g = this.context!.createGain();
                g.gain.setValueAtTime(0, t);
                g.gain.linearRampToValueAtTime(0.06, t + 0.8);
                g.gain.setValueAtTime(0.05, t + 3.0);
                g.gain.linearRampToValueAtTime(0, t + 3.8);
                osc.connect(f); f.connect(g); g.connect(this.bgmGainNode!);
                osc.start(t); osc.stop(t + 4.0);
            });
        }

        // --- 3. CELLO (New Layer) ---
        // User reported it wasn't audible. Boosted volume and filter.
        if (celloVol > 0 && step % 32 === 0) {
            const osc = this.context!.createOscillator();
            osc.type = 'triangle'; // Richer than sine
            // Play Octave up (root * 2) to be more "Cello" and less "Bass"
            // Was root * 1.5 (Fifth), potentially muddy.
            osc.frequency.setValueAtTime(root * 2, t);

            const f = this.context!.createBiquadFilter();
            f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); // Opened up from 250Hz for visibility

            const vib = this.context!.createOscillator(); vib.frequency.value = 4.5;
            const vibG = this.context!.createGain(); vibG.gain.value = 3.0;
            vib.connect(vibG); vibG.connect(osc.frequency); vib.start(t);

            const g = this.context!.createGain();
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(0.35 * celloVol, t + 1.5); // Louder (was 0.15), Faster swell
            g.gain.linearRampToValueAtTime(0, t + 7.8); // Sustain till end

            osc.connect(f); f.connect(g); g.connect(this.bgmGainNode!);
            osc.start(t); osc.stop(t + 8.0);
        }

        // --- 4. WIND CHIMES (New Layer) ---
        // User reported: Too dense, too high.
        // Fix: Lower octave (C6), reduced chance (0.3 -> 0.08)
        if (isPartB && Math.random() < 0.08 && step % 4 === 0) { // Very rare (8% chance on beats)
            // Lowered from C7 range to C6 range
            const notes = [C6, E6, G6, A6, C7];
            const n = notes[Math.floor(Math.random() * notes.length)];

            const osc = this.context!.createOscillator();
            osc.type = 'sine'; osc.frequency.setValueAtTime(n, t);

            const g = this.context!.createGain();
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(0.04, t + 0.05); // Delicate volume
            g.gain.exponentialRampToValueAtTime(0.0001, t + 4.0); // Longer majestic tail

            osc.connect(g); g.connect(this.bgmGainNode!);
            osc.start(t); osc.stop(t + 4.1);
        }

        // --- 5. ARPEGGIO ---
        // Breathing LFO logic
        const arpBreath = (Math.sin(t * 0.2) * 0.5 + 0.5);
        const effArpVol = arpVol * (0.3 + 0.7 * arpBreath);
        if (effArpVol > 0.1 && step % 4 === 0 && Math.random() > 0.4) {
            let chord = [C5, E5, F5, A5];
            if (phraseBar === 1) chord = [B4, D5, G5, B5];
            if (phraseBar === 2) chord = [B4, E5, G5, B5];
            if (phraseBar === 3) chord = [C5, E5, A5, C6];
            const pattern = [0, 1, 2, 3];
            const note = chord[pattern[(step / 4) % 4]];

            const osc = this.context!.createOscillator();
            osc.type = 'sine'; osc.frequency.setValueAtTime(note, t);
            osc.frequency.exponentialRampToValueAtTime(note * 0.98, t + 0.2);
            const f = this.context!.createBiquadFilter();
            f.type = 'lowpass'; f.frequency.setValueAtTime(1500, t);
            const g = this.context!.createGain();
            let vel = (0.03 + Math.random() * 0.03) * effArpVol;
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(vel, t + 0.03);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
            osc.connect(f); f.connect(g); g.connect(this.bgmGainNode!);
            osc.start(t); osc.stop(t + 0.55);
        }

        // --- 6. MELODY ---
        if (globalBar < 16) { // Melody mainly in Part A
            let mel = 0; let len = 0.4;
            if (phraseBar === 0) {
                if (s % 16 === 0) mel = A4; if (s % 16 === 3) mel = C5; if (s % 16 === 6) mel = G4;
                if (s % 16 === 10) mel = A4; if (s % 16 === 14) mel = C5;
            } else if (phraseBar === 1) {
                if (s % 16 === 0) { mel = D5; len = 0.6; } if (s % 16 === 4) mel = B4; if (s % 16 === 7) mel = G4;
                if (s % 16 === 10) mel = A4; if (s % 16 === 12) mel = B4;
            } else if (phraseBar === 2) {
                if (s % 16 === 0) { mel = E5; len = 0.8; } if (s % 16 === 3) mel = G5; if (s % 16 === 6) mel = D5;
                if (s % 16 === 9) mel = B4; if (s % 16 === 12) mel = G4;
            } else if (phraseBar === 3) {
                if (s % 16 === 0) mel = C5; if (s % 16 === 3) mel = B4; if (s % 16 === 6) mel = A4;
                if (s % 16 === 8) mel = E4; if (s % 16 === 10) mel = G4; if (s % 16 === 14) mel = E4;
            }
            if (mel > 0) {
                const osc = this.context!.createOscillator();
                osc.type = 'triangle'; osc.frequency.setValueAtTime(mel, t);
                const sub = this.context!.createOscillator();
                sub.type = 'sine'; sub.frequency.setValueAtTime(mel, t);
                const g = this.context!.createGain();
                g.gain.setValueAtTime(0, t);
                g.gain.linearRampToValueAtTime(0.1, t + 0.02);
                g.gain.exponentialRampToValueAtTime(0.01, t + len);
                osc.connect(g); sub.connect(g); g.connect(this.bgmGainNode!);
                osc.start(t); osc.stop(t + len + 0.1); sub.start(t); sub.stop(t + len + 0.1);
            }
        }

        // --- 7. PERCUSSION ---
        if (drumVol > 0) {
            const noise = (vol: number, decay: number, cut: number) => {
                const n = this.createNoiseNode(); if (!n) return;
                const f = this.context!.createBiquadFilter();
                f.type = 'lowpass'; f.frequency.value = cut;
                const g = this.context!.createGain();
                g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + decay);
                n.connect(f); f.connect(g); g.connect(this.bgmGainNode!);
                n.start(t); n.stop(t + decay);
            };
            // Texture
            if (step % 64 === 0) {
                const n = this.createNoiseNode();
                if (n) {
                    const f = this.context!.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300;
                    const g = this.context!.createGain();
                    g.gain.setValueAtTime(0, t);
                    g.gain.linearRampToValueAtTime(0.02, t + 1);
                    g.gain.linearRampToValueAtTime(0.02, t + 7);
                    g.gain.linearRampToValueAtTime(0, t + 8);
                    n.connect(f); f.connect(g); g.connect(this.bgmGainNode!);
                    n.start(t); n.stop(t + 8);
                }
            }
            // Shaker
            if (s % 2 === 0) noise((s % 4 === 2 ? 0.03 : 0.015) * drumVol, 0.04, 4000);
            // Kick/Snare
            if (drumVol > 0.4) {
                if (s % 16 === 0) {
                    const osc = this.context!.createOscillator();
                    osc.frequency.setValueAtTime(100, t); osc.frequency.exponentialRampToValueAtTime(50, t + 0.15);
                    const g = this.context!.createGain();
                    g.gain.setValueAtTime(0.4 * drumVol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
                    osc.connect(g); g.connect(this.bgmGainNode!); osc.start(t); osc.stop(t + 0.2);
                }
                if (s % 16 === 8) noise(0.06 * drumVol, 0.15, 4000);
            }
        } else if (isPartB) {
            // Part B Texture only
            if (step % 64 === 0) {
                const n = this.createNoiseNode();
                if (n) {
                    const f = this.context!.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300;
                    const g = this.context!.createGain();
                    g.gain.setValueAtTime(0, t);
                    g.gain.linearRampToValueAtTime(0.02, t + 1);
                    g.gain.linearRampToValueAtTime(0.02, t + 7);
                    g.gain.linearRampToValueAtTime(0, t + 8);
                    n.connect(f); f.connect(g); g.connect(this.bgmGainNode!);
                    n.start(t); n.stop(t + 8);
                }
            }
        }
    }

    public startTianYaBGM() {
        if (this.bgmInterval) return;
        if (!this.context) this.init();

        // Slightly faster, more energetic tempo (Andante/Moderato)
        this.bgmTempo = 81; // +1 BPMAdjusted BPM
        const stepTime = (60 / this.bgmTempo) / 4 * 1000; // 16th notes

        this.bgmStep = 0;

        this.bgmInterval = window.setInterval(() => {
            if (this.isMuted) return;
            this.playTianYaStep(this.bgmStep);
            this.bgmStep = (this.bgmStep + 1) % 256; // 16 bar loop (16 steps per bar * 16)
        }, stepTime);
    }

    private playTianYaStep(step: number) {
        if (!this.context || !this.bgmGainNode) return;
        const t = this.context.currentTime;

        // Key: D Minor / F Major Pentatonic focus
        // D(1) E(2) F(3) G(4) A(5) Bb(6) C(7)
        // High octave for melody
        const D4 = 293.66, E4 = 329.63, F4 = 349.23, G4 = 392.00, A4 = 440.00, Bb4 = 466.16, C5 = 523.25, D5 = 587.33;
        // Lower for harmony
        const D3 = 146.83, F3 = 174.61, G3 = 196.00, A3 = 220.00, Bb3 = 233.08, C4 = 261.63;
        const D2 = 73.42, A2 = 110.00, Bb2 = 116.54, C3 = 130.81;

        const s = step % 256; // 16 Bars total
        const bar = Math.floor(s / 16); // 0-15

        // Structure:
        // Bars 0-3: Intro (Simple Melody, Sparse Harmony)
        // Bars 4-7: Build-up (Add Atmosphere, Percussion enters)
        // Bars 8-11: Climax (High Melody, Full Percussion, Active Arpeggios)
        // Bars 12-15: Outro/Resolve (Atmosphere, fading Melody)

        // --- 1. ATMOSPHERE (Deep Cello/Pad - "Chen Zhong") ---
        // Adds depth and "Ceng Ci Gan". Plays long sustained notes.
        // Dm - Bb - C - Dm progression (roughly)
        if (step % 16 === 0) {
            let padNote = D2;
            let playPad = false;

            // Intro: No pad (keep it clean) or very subtle drone
            if (bar >= 4) playPad = true; // Enter at bar 5

            // Progression
            // Progression
            if (bar === 4 || bar === 12 || bar === 15) padNote = D2; // Dmin (Build/Outro)
            if (bar === 5 || bar === 13) padNote = Bb2; // Bb
            if (bar === 6 || bar === 14) padNote = C3; // C
            if (bar === 7) padNote = A2; // Am

            // SECOND HALF (Bars 8-11): "Lively/Uplifting" Progression (Bb - C - F - Dm)
            if (bar === 8) padNote = Bb2; // Bb (Major feel start)
            if (bar === 9) padNote = C3;  // C
            if (bar === 10) padNote = F3; // F (Resolution!)
            if (bar === 11) padNote = D2; // Dm (Turnaround)

            if (playPad) {
                // CHANGED: Use Sine instead of Sawtooth for less "buzz/whine"
                const osc = this.context.createOscillator();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(padNote, t);

                // CHANGED: Raise filter slightly for "air" instead of "mud"
                const filter = this.context.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(300, t); // Was 180 (too muffled/moaning)

                const gain = this.context.createGain();
                gain.gain.setValueAtTime(0, t);
                // CHANGED: Lower volume (0.15 -> 0.08) to be background only
                gain.gain.linearRampToValueAtTime(0.08, t + 2.0);
                gain.gain.setValueAtTime(0.08, t + 3.0);
                gain.gain.linearRampToValueAtTime(0, t + 4.0);

                // REMOVED: LFO Modulation (caused the "uwwuww" moaning effect)

                osc.connect(filter); filter.connect(gain); gain.connect(this.bgmGainNode);
                osc.start(t); osc.stop(t + 4.0);
            }
        }

        // --- 2. MELODY (ERHU / DIZI HYBRID) ---
        let note = 0;
        let noteLen = 0.3;

        // Pentatonic Motif Generator
        // Basic Pool: D F G A C D

        // Phrase 1 (Intro)
        if (bar === 0 || bar === 4) {
            if (s % 16 === 0) { note = A4; noteLen = 0.6; }
            if (s % 16 === 3) note = G4;
            if (s % 16 === 4) note = F4;
            if (s % 16 === 12) { note = D4; noteLen = 0.8; } // Resolve
        }
        // Phrase 2 (Response)
        if (bar === 1 || bar === 5) {
            if (s % 16 === 0) note = F4;
            if (s % 16 === 2) note = G4;
            if (s % 16 === 4) { note = A4; noteLen = 0.5; }
            if (s % 16 === 8) note = C5;
            if (s % 16 === 12) { note = A4; noteLen = 0.8; }
        }
        // Phrase 3 (Rising/Tension)
        if (bar === 2 || bar === 6 || bar === 10) {
            if (s % 16 === 0) { note = D5; noteLen = 0.4; } // High D
            if (s % 16 === 3) note = C5;
            if (s % 16 === 6) note = A4;
            if (s % 16 === 8) note = G4;
            if (s % 16 === 12) { note = F4; noteLen = 0.6; }
        }
        // Phrase 4 (Resolution)
        if (bar === 3 || bar === 7 || bar === 11) {
            if (s % 16 === 0) note = G4;
            if (s % 16 === 2) note = F4;
            if (s % 16 === 4) { note = D4; noteLen = 1.2; } // Long resolve
        }

        // Climax Variations (Bars 8-9 specifically) - Higher intensity
        if (bar === 8) {
            if (s % 16 === 0) { note = D5; noteLen = 0.5; }
            if (s % 16 === 4) { note = F4; noteLen = 0.3; } // Octave jump down
            if (s % 16 === 8) { note = G4; noteLen = 0.3; }
            if (s % 16 === 12) { note = A4; noteLen = 0.5; }
        }

        // Outro (Bars 12-15) - Fragmented, echoing
        if (bar >= 12) {
            if (bar === 12 && s % 16 === 0) { note = D4; noteLen = 0.8; }
            if (bar === 13 && s % 16 === 4) { note = A3; noteLen = 0.8; } // Lower octave
            if (bar === 14 && s % 16 === 0) { note = D4; noteLen = 0.8; }
            if (bar === 15 && s % 16 === 0) { note = D3; noteLen = 2.0; } // Final low root
        }

        if (note > 0) {
            const osc = this.context.createOscillator();
            osc.type = 'sawtooth'; // Erhu texture
            osc.frequency.setValueAtTime(note, t);

            // Vibrato (Essential for Erhu)
            const vib = this.context.createOscillator();
            vib.frequency.value = 5.5;
            const vibGain = this.context.createGain();
            vibGain.gain.value = 4;
            vib.connect(vibGain);
            vibGain.connect(osc.frequency);
            vib.start(t); vib.stop(t + noteLen);

            // Filter (Formant-like)
            const filter = this.context.createBiquadFilter();
            filter.type = 'bandpass';
            filter.Q.value = 2.5;
            filter.frequency.setValueAtTime(1100, t);

            const gain = this.context.createGain();
            gain.gain.setValueAtTime(0, t);
            gain.gain.linearRampToValueAtTime(0.18, t + 0.1); // Swell
            gain.gain.exponentialRampToValueAtTime(0.01, t + noteLen);

            osc.connect(filter); filter.connect(gain); gain.connect(this.bgmGainNode);
            osc.start(t); osc.stop(t + noteLen + 0.2);
        }

        // --- 3. HARMONY (GUZHENG ARPEGGIOS) ---
        // More active during build-up and climax
        let playArp = false;
        if (bar >= 4 && bar < 12) playArp = true; // Middle section
        if (bar < 4 && step % 4 === 0) playArp = true; // Sparse intro

        if (playArp && (step % 4 === 0 || (bar >= 8 && step % 2 === 0))) { // Speed up in climax
            let chord: number[] = [];

            // Progression Map
            // Dm | Bb | C | Am (or Dm)
            const prog = [0, 1, 2, 0]; // default
            if (bar >= 4) {
                // Bars 8-11: Uplifting Progression (Bb - C - F - Dm)
                if (bar >= 8 && bar < 12) {
                    if (bar % 4 === 0) chord = [Bb3, D4, F4]; // Bb Major
                    if (bar % 4 === 1) chord = [C4, E4, G4];  // C Major
                    if (bar % 4 === 2) chord = [F3, A3, C4];  // F Major
                    if (bar % 4 === 3) chord = [D3, F3, A3];  // D Minor
                } else {
                    // Bars 4-7: Tragic/Epic Dm Bb C Am
                    if (bar % 4 === 0) chord = [D3, F3, A3];
                    if (bar % 4 === 1) chord = [Bb3, D3, F3];
                    if (bar % 4 === 2) chord = [C4, E4, G4];
                    if (bar % 4 === 3) chord = [A3, C4, E4];
                }
            } else {
                // Intro: Just Dm / F
                if (bar % 2 === 0) chord = [D3, F3, A3];
                else chord = [F3, A3, C4];
            }

            if (chord.length > 0) {
                const arpIndex = (step / 2) % 3; // Cycle through chord notes
                const arpNote = chord[Math.floor(arpIndex)];

                const osc = this.context.createOscillator();
                // CHANGED: Use Sawtooth (Pipa) for lively section (Bars 8-11), Triangle (Guzheng) for others
                const isLively = (bar >= 8 && bar < 12);
                osc.type = isLively ? 'sawtooth' : 'triangle';
                osc.frequency.setValueAtTime(arpNote, t);

                const gain = this.context.createGain();
                gain.gain.setValueAtTime(0, t);

                // Pipa Envelope: Sharp attack, short decay
                const attack = isLively ? 0.005 : 0.01;
                const decay = isLively ? 0.3 : 0.8;
                const vol = isLively ? 0.06 : 0.08;

                gain.gain.linearRampToValueAtTime(vol, t + attack);
                gain.gain.exponentialRampToValueAtTime(0.001, t + decay);

                // Filter for Pipa (Bandpass to emphasize pluck)
                if (isLively) {
                    const f = this.context.createBiquadFilter();
                    f.type = 'bandpass'; f.frequency.value = 2000; f.Q.value = 1.0;
                    osc.connect(f); f.connect(gain);
                } else {
                    osc.connect(gain);
                }

                gain.connect(this.bgmGainNode);
                osc.start(t); osc.stop(t + decay);
            }
        }

        // --- 4. PERCUSSION ---
        // Intro: Sparse / None
        // Build (4-7): Light Clapper
        // Climax (8-11): Full Drum + Clapper
        // Outro: None

        // Chinese Drum (Low)
        if (bar >= 8 && bar < 12 && step % 8 === 0) {
            const osc = this.context.createOscillator();
            osc.type = 'square';
            osc.frequency.setValueAtTime(70, t);
            const filter = this.context.createBiquadFilter();
            filter.type = 'lowpass'; filter.frequency.value = 120;
            const gain = this.context.createGain();
            gain.gain.setValueAtTime(0.4, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
            osc.connect(filter); filter.connect(gain); gain.connect(this.bgmGainNode);
            osc.start(t); osc.stop(t + 0.3);
        }

        // Clapper (Ban)
        if (bar >= 4 && bar < 12) {
            if (step % 16 === 4 || step % 16 === 12) { // Backbeat
                const osc = this.context.createOscillator();
                osc.type = 'square';
                osc.frequency.setValueAtTime(1200, t);
                const filter = this.context.createBiquadFilter();
                filter.type = 'highpass'; filter.frequency.value = 2500;
                const gain = this.context.createGain();
                gain.gain.setValueAtTime(0.08, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
                osc.connect(filter); filter.connect(gain); gain.connect(this.bgmGainNode);
                osc.start(t); osc.stop(t + 0.05);
            }
        }

        // Shaker / High details
        if (bar >= 8 && bar < 12 && Math.random() > 0.4) {
            const noise = this.createNoiseNode();
            if (noise) {
                const f = this.context.createBiquadFilter();
                f.type = 'highpass'; f.frequency.value = 5000;
                const g = this.context.createGain();
                g.gain.setValueAtTime(0.02, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
                noise.connect(f); f.connect(g); g.connect(this.bgmGainNode);
                noise.start(t); noise.stop(t + 0.03);
            }
        }
    }

    // =====================================================================
    // PROCEDURAL BGM: SUNFLOWER (G MAJOR - POP STYLE)
    // =====================================================================
    // =====================================================================
    // PROCEDURAL BGM: SPIRIT OF THE SWORD (JIAN HUN)
    // "Passionately Ethereal" (110 BPM, D Pentatonic)
    // =====================================================================
    public startSpiritOfSwordBGM() {
        if (this.bgmInterval) return;
        if (!this.context) this.init();

        this.bgmTempo = 110; // "Marching/Galloping" speed
        const stepTime = (60 / this.bgmTempo) / 4 * 1000; // 16th notes
        this.bgmStep = 0;

        this.bgmInterval = window.setInterval(() => {
            if (this.isMuted) return;
            this.playSpiritStep(this.bgmStep);
            this.bgmStep = (this.bgmStep + 1) % 256; // 16 Bar Loop (16 * 16 steps)
        }, stepTime);
    }

    private playSpiritStep(step: number) {
        if (!this.context || !this.bgmGainNode) return;
        const t = this.context.currentTime;

        // SCALE: D Pentatonic (Zhi Mode) - D F G A C
        // Fundamental D3 = 146.83
        const D3 = 146.83, F3 = 174.61, G3 = 196.00, A3 = 220.00, C4 = 261.63;
        const D4 = 293.66, F4 = 349.23, G4 = 392.00, A4 = 440.00, C5 = 523.25;
        const D5 = 587.33, F5 = 698.46, G5 = 783.99, A5 = 880.00, C6 = 1046.50;
        const D6 = 1174.66;

        const s = step % 16; // 1 Bar (16th notes)
        const bar = Math.floor((step % 256) / 16); // 0-15

        // PHASES
        // 0-3:   Intro ("The Wind Rises") - Arp + Light Perc
        // 4-7:   Build ("Sword Drawn") - Melody + Bass
        // 8-11:  Climax ("Battle Dance") - Full Drums + High Lead
        // 12-15: Outro ("Afterimage") - Decay
        const phase = Math.floor(bar / 4);

        // 1. GUZHENG ARPEGGIOS (The "Ethereal" Rain)
        // Constant driving force. Ping-pong stereo effect.
        if (step % 2 === 0) { // 8th notes
            let notes = [D5, A4, D5, G5]; // Default D
            if (bar % 4 === 1) notes = [F5, C5, F5, A5]; // F
            if (bar % 4 === 2) notes = [G5, D5, G5, C6]; // G
            if (bar % 4 === 3) notes = [C6, G5, C6, D6]; // C

            const n = notes[(step / 2) % 4];

            // Plucked String Synth
            const osc = this.context.createOscillator();
            osc.type = 'triangle'; // Clearer pluck
            osc.frequency.setValueAtTime(n, t);

            const g = this.context.createGain();
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(0.15, t + 0.005); // Fast attack
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); // Short decay

            // Panner for "Rain" effect
            const panner = this.context.createStereoPanner();
            panner.pan.value = (step % 4 === 0) ? -0.4 : 0.4;

            osc.connect(g); g.connect(panner); panner.connect(this.bgmGainNode);
            osc.start(t); osc.stop(t + 0.3);
        }

        // 2. ERHU LEAD (The "Sword")
        // Enters in Phase 1, Peaks in Phase 2
        if (phase >= 1 && phase < 3) {
            // Simple heroic melody
            let note = 0;
            let len = 0.4;
            // Bar 0 of phrase
            if (bar % 4 === 0) {
                if (s === 0) { note = D5; len = 1.0; } // Long root
                if (s === 12) note = F5;
            }
            // Bar 1
            if (bar % 4 === 1) {
                if (s === 0) { note = G5; len = 0.8; }
                if (s === 12) note = A5;
            }
            // Bar 2
            if (bar % 4 === 2) {
                if (s === 0) { note = D6; len = 0.5; } // High climax
                if (s === 6) note = C6;
                if (s === 12) note = A5;
            }
            // Bar 3
            if (bar % 4 === 3) {
                if (s === 0) { note = G5; len = 1.2; } // Resolve
            }

            if (note > 0) {
                const osc = this.context.createOscillator();
                osc.type = 'sawtooth'; // Erhu texture
                // Slight slide (Portamento)
                osc.frequency.setValueAtTime(note * 0.95, t);
                osc.frequency.linearRampToValueAtTime(note, t + 0.1);

                // Vibrato
                const vib = this.context.createOscillator();
                vib.frequency.value = 5;
                const vibG = this.context.createGain();
                vibG.gain.value = 6;
                vib.connect(vibG); vibG.connect(osc.frequency);
                vib.start(t);

                const g = this.context.createGain();
                g.gain.setValueAtTime(0, t);
                g.gain.linearRampToValueAtTime(0.15, t + 0.1);
                g.gain.exponentialRampToValueAtTime(0.001, t + len);

                const f = this.context.createBiquadFilter(); // Formant filter
                f.type = 'bandpass'; f.frequency.value = 2000; f.Q.value = 1.0;

                osc.connect(f); f.connect(g); g.connect(this.bgmGainNode);
                osc.start(t); osc.stop(t + len + 0.1);
            }
        }

        // 3. WAR DRUMS (The "Heartbeat")
        // Light in Intro/Outro, Heavy in Middle
        const drumIntensity = (phase === 2) ? 1.2 : ((phase === 1) ? 0.8 : 0.3);

        if (drumIntensity > 0) {
            // Kick (Taiko)
            // Pattern: X . . X . . X . (Gallop)
            if (s === 0 || s === 6 || s === 10) {
                const osc = this.context.createOscillator();
                osc.frequency.setValueAtTime(80, t);
                osc.frequency.exponentialRampToValueAtTime(30, t + 0.15);
                const g = this.context.createGain();
                g.gain.setValueAtTime(0.6 * drumIntensity, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
                osc.connect(g); g.connect(this.bgmGainNode);
                osc.start(t); osc.stop(t + 0.2);
            }

            // Snare/Clap (Wood block)
            if (s === 8) {
                const n = this.createNoiseNode();
                if (n) {
                    const f = this.context.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1000;
                    const g = this.context.createGain();
                    g.gain.setValueAtTime(0.3 * drumIntensity, t);
                    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
                    n.connect(f); f.connect(g); g.connect(this.bgmGainNode);
                    n.start(t); n.stop(t + 0.1);
                }
            }
        }
    }

    // =====================================================================
    // PROCEDURAL BGM: SUNFLOWER (G MAJOR - POP STYLE)
    // =====================================================================
    public startSunflowerBGM() {
        if (this.bgmInterval) return;
        if (!this.context) this.init();

        this.bgmTempo = 104; // Bright and active
        const stepTime = (60 / this.bgmTempo) / 4 * 1000;
        this.bgmStep = 0;

        this.bgmInterval = window.setInterval(() => {
            if (this.isMuted) return;
            this.playSunflowerStep(this.bgmStep);
            this.bgmStep = (this.bgmStep + 1) % 128; // 8 Bar Loop
        }, stepTime);
    }

    private playSunflowerStep(step: number) {
        if (!this.context || !this.bgmGainNode) return;
        const t = this.context.currentTime;

        // Key: G Major (Bright, Sunny)
        const G2 = 98.00, D3 = 146.83, E3 = 164.81, C3 = 130.81;
        const G3 = 196.00, B3 = 246.94, C4 = 261.63, D4 = 293.66, E4 = 329.63, Fs4 = 369.99, G4 = 392.00, A4 = 440.00, B4 = 493.88, C5 = 523.25, D5 = 587.33, E5 = 659.25, Fs5 = 739.99, G5 = 783.99, A5 = 880.00, B5 = 987.77, C6 = 1046.50, D6 = 1174.66, E6 = 1318.51;

        const s = step % 16;
        const bar = Math.floor((step % 128) / 16); // 0-7

        // Chord Progression: G - D - Em - C (Classic pop/bright progression)
        let root = G2;
        let chord = [G3, B3, D4, G4];
        if (bar % 4 === 1) { root = D3; chord = [Fs4, A4, D5]; }
        if (bar % 4 === 2) { root = E3; chord = [G3, B3, E4]; }
        if (bar % 4 === 3) { root = C3; chord = [G3, C4, E4]; }

        // 1. BASS (Groovy)
        if (s === 0 || s === 6 || s === 10 || s === 14) {
            const osc = this.context.createOscillator();
            osc.type = 'triangle'; osc.frequency.setValueAtTime(root, t);
            const g = this.context.createGain();
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(0.2, t + 0.02);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
            const f = this.context.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400;
            osc.connect(f); f.connect(g); g.connect(this.bgmGainNode);
            osc.start(t); osc.stop(t + 0.45);
        }

        // 2. PAD
        if (step % 16 === 0) {
            chord.forEach((n, i) => {
                const osc = this.context.createOscillator();
                osc.type = 'sine'; osc.frequency.setValueAtTime(n, t);
                const g = this.context.createGain();
                g.gain.setValueAtTime(0, t);
                g.gain.linearRampToValueAtTime(0.04, t + 1.0);
                g.gain.linearRampToValueAtTime(0.04, t + 3.0);
                g.gain.linearRampToValueAtTime(0, t + 3.8);
                const f = this.context.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 800;
                osc.connect(f); f.connect(g); g.connect(this.bgmGainNode);
                osc.start(t); osc.stop(t + 4.0);
            });
        }

        // 3. ARPEGGIO (Sunny Sparkles)
        if (step % 2 === 0 && Math.random() > 0.6) {
            const notes = [G5, A5, B5, D6, E6];
            const n = notes[Math.floor(Math.random() * notes.length)];
            const osc = this.context.createOscillator();
            osc.type = 'sine'; osc.frequency.setValueAtTime(n, t);
            const g = this.context.createGain();
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(0.02, t + 0.02);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
            osc.connect(g); g.connect(this.bgmGainNode);
            osc.start(t); osc.stop(t + 0.65);
        }

        // 4. PERCUSSION
        const noise = (vol: number, decay: number) => {
            const n = this.createNoiseNode(); if (!n) return;
            const g = this.context!.createGain();
            g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + decay);
            n.connect(g); g.connect(this.bgmGainNode!);
            n.start(t); n.stop(t + decay);
        };

        // Kick
        if (s % 8 === 0) {
            const osc = this.context.createOscillator();
            osc.frequency.setValueAtTime(120, t); osc.frequency.exponentialRampToValueAtTime(40, t + 0.15);
            const g = this.context.createGain();
            g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
            osc.connect(g); g.connect(this.bgmGainNode);
            osc.start(t); osc.stop(t + 0.2);
        }
        // Snare
        if (s === 4 || s === 12) noise(0.03, 0.1);
        // Hi-hat
        if (s % 2 === 0) noise(0.01, 0.03);
    }

    // =====================================================================
    // EXTERNAL BGM SYSTEM - FILE-BASED PLAYBACK
    // =====================================================================

    /**
     * Fetch BGM list from server API (scans public/bgm folder)
     */
    public async fetchBgmList(): Promise<BgmTrack[]> {
        try {
            const response = await fetch('/bgm-list.json');
            const data = await response.json();
            this.externalTracks = data.tracks || [];

            // Load user tracks from IndexedDB
            await this.loadUserTracks();

            return this.getAllTracks();
        } catch (error) {
            console.error('[AudioManager] Failed to fetch BGM list:', error);
            return [];
        }
    }

    /**
     * Get all available tracks (server + user uploaded)
     */
    public getAllTracks(): BgmTrack[] {
        return [...this.externalTracks, ...this.userTracks];
    }

    /**
     * Start playing external BGM from file
     */
    public startExternalBGM() {
        // Stop procedural BGM first
        if (this.bgmInterval) {
            clearInterval(this.bgmInterval);
            this.bgmInterval = null;
        }

        const allTracks = this.getAllTracks();
        if (allTracks.length === 0) {
            console.warn('[AudioManager] No tracks available');
            return;
        }

        // Restore previous playback state
        const savedState = this.loadPlaybackState();
        if (savedState) {
            const savedIndex = allTracks.findIndex(t => t.id === savedState.trackId);
            if (savedIndex !== -1) {
                this.currentTrackIndex = savedIndex;
            }
        }

        this.isExternalBgmActive = true;
        this.playCurrentTrack(savedState?.position);
    }

    /**
     * Stop external BGM playback
     */
    public stopExternalBGM() {
        if (this.audioElement) {
            this.savePlaybackState();
            this.audioElement.pause();
            this.audioElement.src = '';
            this.audioElement = null;
        }
        this.isExternalBgmActive = false;
    }

    /**
     * Play the current track
     */
    private playCurrentTrack(startPosition?: number) {
        const allTracks = this.getAllTracks();
        if (allTracks.length === 0 || this.currentTrackIndex >= allTracks.length) return;

        const track = allTracks[this.currentTrackIndex];
        const src = track.blobUrl || track.path;

        // IMPORTANT: Stop any existing playback first to prevent overlapping
        if (this.audioElement) {
            this.audioElement.pause();
            this.audioElement.currentTime = 0;
        }

        if (!this.audioElement) {
            this.audioElement = new Audio();
            this.audioElement.volume = this.bgmVolume;

            // Auto-play next track when current ends
            this.audioElement.addEventListener('ended', () => {
                if (this.shuffleMode) {
                    this.playRandomTrack();
                } else {
                    this.nextTrack();
                }
            });

            // Save progress periodically
            this.audioElement.addEventListener('timeupdate', () => {
                if (this.audioElement && Math.floor(this.audioElement.currentTime) % 10 === 0) {
                    this.savePlaybackState();
                }
            });

            // Get duration when metadata loads
            this.audioElement.addEventListener('loadedmetadata', () => {
                if (this.audioElement) {
                    track.duration = this.audioElement.duration;
                }
            });
        }

        this.audioElement.src = src;
        this.audioElement.volume = this.isMuted ? 0 : this.bgmVolume;

        if (startPosition && startPosition > 0) {
            this.audioElement.currentTime = startPosition;
        }

        this.audioElement.play().catch(err => {
            console.error('[AudioManager] Playback failed:', err);
        });

        // Notify UI of track change
        this.notifyTrackChange();
    }

    /**
     * Play next track
     */
    public nextTrack() {
        const allTracks = this.getAllTracks();
        if (allTracks.length === 0) return;

        this.currentTrackIndex = (this.currentTrackIndex + 1) % allTracks.length;
        if (this.isExternalBgmActive) {
            this.playCurrentTrack();
        }
    }

    /**
     * Play previous track
     */
    public prevTrack() {
        const allTracks = this.getAllTracks();
        if (allTracks.length === 0) return;

        this.currentTrackIndex = (this.currentTrackIndex - 1 + allTracks.length) % allTracks.length;
        if (this.isExternalBgmActive) {
            this.playCurrentTrack();
        }
    }

    /**
     * Play a random track (for shuffle mode)
     */
    private playRandomTrack() {
        const allTracks = this.getAllTracks();
        if (allTracks.length <= 1) {
            this.playCurrentTrack();
            return;
        }

        let newIndex = this.currentTrackIndex;
        while (newIndex === this.currentTrackIndex) {
            newIndex = Math.floor(Math.random() * allTracks.length);
        }
        this.currentTrackIndex = newIndex;
        this.playCurrentTrack();
    }

    /**
     * Play a specific track by index
     */
    public playTrackByIndex(index: number) {
        const allTracks = this.getAllTracks();
        if (index >= 0 && index < allTracks.length) {
            this.currentTrackIndex = index;
            if (this.isExternalBgmActive) {
                this.playCurrentTrack();
            }
        }
    }

    /**
     * Get current track name
     */
    public getCurrentTrackName(): string {
        const allTracks = this.getAllTracks();
        if (allTracks.length === 0 || this.currentTrackIndex >= allTracks.length) {
            return '无歌曲';
        }
        return allTracks[this.currentTrackIndex].name;
    }

    /**
     * Get current track info
     */
    public getCurrentTrack(): BgmTrack | null {
        const allTracks = this.getAllTracks();
        if (allTracks.length === 0 || this.currentTrackIndex >= allTracks.length) {
            return null;
        }
        return allTracks[this.currentTrackIndex];
    }

    /**
     * Get current track index
     */
    public getCurrentTrackIndex(): number {
        return this.currentTrackIndex;
    }

    /**
     * Set callback for when track changes (for UI sync)
     */
    public setOnTrackChange(callback: ((index: number, name: string) => void) | null) {
        this.onTrackChangeCallback = callback;
    }

    /**
     * Notify UI of track change
     */
    private notifyTrackChange() {
        if (this.onTrackChangeCallback) {
            const name = this.getCurrentTrackName();
            this.onTrackChangeCallback(this.currentTrackIndex, name);
        }
    }

    /**
     * Toggle shuffle mode
     */
    public setShuffleMode(enabled: boolean) {
        this.shuffleMode = enabled;
    }

    public getShuffleMode(): boolean {
        return this.shuffleMode;
    }

    // =====================================================================
    // INDEXEDDB - USER UPLOADED TRACKS STORAGE
    // =====================================================================

    private async openDB(): Promise<IDBDatabase> {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(AudioManager.DB_NAME, 1);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);

            request.onupgradeneeded = (event) => {
                const db = (event.target as IDBOpenDBRequest).result;
                if (!db.objectStoreNames.contains(AudioManager.STORE_NAME)) {
                    db.createObjectStore(AudioManager.STORE_NAME, { keyPath: 'id' });
                }
            };
        });
    }

    /**
     * Add a user-uploaded track
     */
    public async addUserTrack(file: File): Promise<BgmTrack> {
        const id = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        const blobUrl = URL.createObjectURL(file);

        const track: BgmTrack = {
            id,
            filename: file.name,
            name: file.name.replace(/\.[^/.]+$/, ''), // Remove extension
            path: '',
            blobUrl,
            size: file.size,
            sizeFormatted: this.formatFileSize(file.size),
            isUserTrack: true
        };

        // Read the file into an ArrayBuffer FIRST (before starting transaction)
        const fileData = await file.arrayBuffer();

        // Store in IndexedDB (store the file blob, not URL)
        const db = await this.openDB();
        const tx = db.transaction(AudioManager.STORE_NAME, 'readwrite');
        const store = tx.objectStore(AudioManager.STORE_NAME);

        // Store track metadata + file blob
        await new Promise<void>((resolve, reject) => {
            const storeRequest = store.put({
                ...track,
                fileData // ArrayBuffer is already ready
            });
            storeRequest.onsuccess = () => resolve();
            storeRequest.onerror = () => reject(storeRequest.error);
        });

        this.userTracks.push(track);
        console.log('[AudioManager] User track added:', track.name);
        return track;
    }

    /**
     * Load user tracks from IndexedDB
     */
    private async loadUserTracks(): Promise<void> {
        try {
            const db = await this.openDB();
            const tx = db.transaction(AudioManager.STORE_NAME, 'readonly');
            const store = tx.objectStore(AudioManager.STORE_NAME);

            const tracks: BgmTrack[] = await new Promise((resolve, reject) => {
                const request = store.getAll();
                request.onsuccess = () => {
                    const results = request.result.map((item: any) => {
                        // Create blob URL from stored ArrayBuffer
                        const blob = new Blob([item.fileData], { type: 'audio/mpeg' });
                        const blobUrl = URL.createObjectURL(blob);
                        return {
                            id: item.id,
                            filename: item.filename,
                            name: item.name,
                            path: '',
                            blobUrl,
                            size: item.size,
                            sizeFormatted: item.sizeFormatted,
                            isUserTrack: true
                        };
                    });
                    resolve(results);
                };
                request.onerror = () => reject(request.error);
            });

            this.userTracks = tracks;
        } catch (error) {
            console.error('[AudioManager] Failed to load user tracks:', error);
            this.userTracks = [];
        }
    }

    /**
     * Remove a user-uploaded track
     */
    public async removeUserTrack(trackId: string): Promise<void> {
        const db = await this.openDB();
        const tx = db.transaction(AudioManager.STORE_NAME, 'readwrite');
        const store = tx.objectStore(AudioManager.STORE_NAME);

        await new Promise<void>((resolve, reject) => {
            const request = store.delete(trackId);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });

        // Revoke blob URL
        const track = this.userTracks.find(t => t.id === trackId);
        if (track?.blobUrl) {
            URL.revokeObjectURL(track.blobUrl);
        }

        this.userTracks = this.userTracks.filter(t => t.id !== trackId);
    }

    private formatFileSize(bytes: number): string {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }

    // =====================================================================
    // PLAYBACK STATE PERSISTENCE (localStorage)
    // =====================================================================

    private savePlaybackState() {
        if (!this.audioElement) return;

        const allTracks = this.getAllTracks();
        if (allTracks.length === 0) return;

        const state: PlaybackState = {
            trackId: allTracks[this.currentTrackIndex].id,
            position: this.audioElement.currentTime,
            savedAt: Date.now()
        };

        localStorage.setItem(AudioManager.PLAYBACK_STATE_KEY, JSON.stringify(state));
    }

    private loadPlaybackState(): PlaybackState | null {
        try {
            const saved = localStorage.getItem(AudioManager.PLAYBACK_STATE_KEY);
            if (saved) {
                const state = JSON.parse(saved) as PlaybackState;
                // Only restore if saved within last 24 hours
                if (Date.now() - state.savedAt < 24 * 60 * 60 * 1000) {
                    return state;
                }
            }
        } catch (error) {
            console.error('[AudioManager] Failed to load playback state:', error);
        }
        return null;
    }

    private generateHeavyMagnumSound() {
        if (!this.context) return;
        const duration = 0.4;
        const sampleRate = this.context.sampleRate;
        const buffer = this.context.createBuffer(1, sampleRate * duration, sampleRate);
        const data = buffer.getChannelData(0);
        const delaySamples = Math.floor(sampleRate * 0.012);
        const delayBuffer = new Float32Array(delaySamples).fill(0);
        let delayIndex = 0;
        let hpIn = 0, hpOut = 0;
        let smooth = 0;

        for (let i = 0; i < sampleRate * duration; i++) {
            const t = i / sampleRate;
            let click = 0;
            if (t < 0.002) click = Math.sin(t * 15000) * 0.5;
            const white = Math.random() * 2 - 1;
            const env = Math.exp(-t * 50);
            let signal = (white * 0.7 + click * 0.3) * env;

            // Highpass
            const hpCoeff = 0.9;
            hpOut = hpCoeff * (hpOut + signal - hpIn);
            hpIn = signal;

            // Feedback Delay
            const delayed = delayBuffer[delayIndex];
            signal += delayed * 0.4;
            delayBuffer[delayIndex] = signal * 0.4;

            delayIndex++;
            if (delayIndex >= delaySamples) delayIndex = 0;

            // Lowpass Smoothing
            smooth += (signal - smooth) * 0.4;
            signal = smooth;

            // Volume Reduction
            signal *= 0.8;

            // Soft Clip
            if (signal > 0.9) signal = 0.9;
            if (signal < -0.9) signal = -0.9;

            data[i] = signal * (1 - t / duration);
        }
        this.buffers.set('shoot', buffer);
    }

    public async loadSound(key: string, url: string): Promise<void> {
        if (!this.context) this.init();
        try {
            const response = await fetch(url);
            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = await this.context!.decodeAudioData(arrayBuffer);
            this.buffers.set(key, audioBuffer);
        } catch (error) {
            console.error(`[Audio] Failed to load ${key}:`, error);
        }
    }

    public playSFX(key: string, volume: number = 1.0, randomPitch: boolean = false) {
        if (this.isMuted || !this.context || !this.sfxGainNode) return;
        const buffer = this.buffers.get(key);
        if (!buffer) { return; }
        const source = this.context.createBufferSource();
        source.buffer = buffer;
        if (randomPitch) {
            const drift = 0.08;
            source.playbackRate.value = 1.0 - drift + Math.random() * (drift * 2);
        }
        const gainNode = this.context.createGain();
        gainNode.gain.value = volume;
        source.connect(gainNode);
        gainNode.connect(this.sfxGainNode);
        source.start(0);
    }

    public playCoinPing() { if (!this.context || this.isMuted || !this.sfxGainNode) return; const t = this.context.currentTime; const osc = this.context.createOscillator(); const gain = this.context.createGain(); osc.connect(gain); gain.connect(this.sfxGainNode); osc.type = 'sine'; osc.frequency.setValueAtTime(2000, t); osc.frequency.exponentialRampToValueAtTime(3000, t + 0.1); gain.gain.setValueAtTime(0.3, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5); osc.start(t); osc.stop(t + 0.5); }

    // Updated: Deep Adult Male "Hmph" (Sawtooth + Lowpass)
    public playHum() {
        if (!this.context || this.isMuted || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // 1. Voice Source - Deep Sawtooth for rich vocal timbre
        const osc = this.context.createOscillator();
        osc.type = 'sawtooth';
        // Pitch: Deep male range (around 90Hz), slight drop for assertiveness
        osc.frequency.setValueAtTime(90, t);
        osc.frequency.exponentialRampToValueAtTime(70, t + 0.3);

        // 2. Throat Filter (Lowpass) - Muffled "Mmm" sound
        const filter = this.context.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(300, t); // F1 formant area for /m/
        filter.Q.value = 2.0; // Resonant to emphasize the 'voice' body

        // 3. Main Amplitude Envelope
        const gain = this.context.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(1.5, t + 0.05); // Fast assertive attack
        gain.gain.setValueAtTime(1.5, t + 0.1); // Hold briefly
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3); // Short decay

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGainNode);

        osc.start(t);
        osc.stop(t + 0.3);

        // 4. Breath/Exhale for texture
        const noise = this.createNoiseNode();
        if (noise) {
            const nFilter = this.context.createBiquadFilter();
            nFilter.type = 'bandpass';
            nFilter.frequency.value = 1200;
            const nGain = this.context.createGain();
            nGain.gain.setValueAtTime(0.2, t);
            nGain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
            noise.connect(nFilter);
            nFilter.connect(nGain);
            nGain.connect(this.sfxGainNode);
            noise.start(t);
            noise.stop(t + 0.1);
        }
    }

    // New: Dragon Roar (Deep Wind + Growl)
    public playDragonRoar() {
        if (!this.context || this.isMuted || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // Low Rumble (Sawtooth)
        const osc = this.context.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(100, t);
        osc.frequency.exponentialRampToValueAtTime(20, t + 1.5);
        const g = this.context.createGain();
        g.gain.setValueAtTime(0.5, t);
        g.gain.exponentialRampToValueAtTime(0.01, t + 1.5);
        osc.connect(g); g.connect(this.sfxGainNode);
        osc.start(t); osc.stop(t + 1.5);

        // Wind Noise
        const noise = this.createNoiseNode();
        if (noise) {
            const f = this.context.createBiquadFilter();
            f.type = 'lowpass';
            f.frequency.setValueAtTime(400, t);
            f.frequency.linearRampToValueAtTime(1000, t + 0.5);
            f.frequency.linearRampToValueAtTime(200, t + 2.0);

            const g2 = this.context.createGain();
            g2.gain.setValueAtTime(0.6, t);
            g2.gain.linearRampToValueAtTime(0, t + 2.0);

            noise.connect(f); f.connect(g2); g2.connect(this.sfxGainNode);
            noise.start(t); noise.stop(t + 2.0);
        }
    }

    public playWindTornado() {
        if (!this.context || this.isMuted || !this.sfxGainNode) return;
        const t = this.context.currentTime;
        const duration = 2.5;

        // Create the noise source
        const noise = this.createNoiseNode();
        if (!noise) return;

        // Main gain for overall volume control and fade out
        const mainGain = this.context.createGain();
        mainGain.gain.setValueAtTime(0, t);
        mainGain.gain.linearRampToValueAtTime(0.5, t + 0.2); // Fade in
        mainGain.gain.linearRampToValueAtTime(0, t + duration); // Fade out

        // Create a filter to shape the noise into wind
        const filter = this.context.createBiquadFilter();
        filter.type = 'bandpass'; // Bandpass is great for wind sounds
        filter.Q.value = 0.8; // Not too narrow, not too wide

        // LFO to modulate the filter frequency for the "whoosh"
        const lfo = this.context.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 6; // How fast the whoosh is

        // LFO Gain to control the depth of the frequency modulation
        const lfoGain = this.context.createGain();
        lfoGain.gain.setValueAtTime(400, t); // Modulation depth in Hz
        lfoGain.gain.linearRampToValueAtTime(800, t + duration); // Make it more intense over time

        // Set the base frequency of the wind sound
        filter.frequency.setValueAtTime(800, t); // Start in the mids

        // Connect the nodes: LFO -> LFO Gain -> Filter Frequency
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);

        // Connect the main audio path: Noise -> Filter -> Main Gain -> SFX Output
        noise.connect(filter);
        filter.connect(mainGain);
        mainGain.connect(this.sfxGainNode);

        // Start oscillators
        noise.start(t);
        noise.stop(t + duration);
        lfo.start(t);
        lfo.stop(t + duration);
    }

    public playWaterBalloonPop() { if (!this.context || this.isMuted || !this.sfxGainNode) return; const t = this.context.currentTime; const noise = this.createNoiseNode(); if (noise) { const g = this.context.createGain(); const f = this.context.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 800; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(2.0, t + 0.01); g.gain.exponentialRampToValueAtTime(0.01, t + 0.15); noise.connect(f); f.connect(g); g.connect(this.sfxGainNode); noise.start(t); noise.stop(t + 0.15); } }
    public playGatlingShot() { if (!this.context || this.isMuted || !this.sfxGainNode) return; const t = this.context.currentTime; const noise = this.createNoiseNode(); if (noise) { const g = this.context.createGain(); const f = this.context.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1000; g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.01, t + 0.08); noise.connect(f); f.connect(g); g.connect(this.sfxGainNode); noise.start(t); noise.stop(t + 0.08); } }
    public playHighNoonBang() { if (!this.context || this.isMuted || !this.sfxGainNode) return; const t = this.context.currentTime; const kick = this.context.createOscillator(); const kg = this.context.createGain(); kick.frequency.setValueAtTime(120, t); kick.frequency.exponentialRampToValueAtTime(40, t + 0.1); kg.gain.setValueAtTime(2.0, t); kg.gain.exponentialRampToValueAtTime(0.01, t + 0.3); kick.connect(kg); kg.connect(this.sfxGainNode); kick.start(t); kick.stop(t + 0.3); }
    public playLassoImpact() { if (!this.context || this.isMuted || !this.sfxGainNode) return; const t = this.context.currentTime; const n = this.createNoiseNode(); if (n) { const g = this.context.createGain(); g.gain.setValueAtTime(0.8, t); g.gain.exponentialRampToValueAtTime(0.01, t + 0.1); n.connect(g); g.connect(this.sfxGainNode); n.start(t); n.stop(t + 0.1); } }
    public playWesternSkill(index: number) { if (!this.context || this.isMuted || !this.sfxGainNode) return; this.playUiSelect(); }
    public playUiSelect() { if (!this.context || this.isMuted || !this.sfxGainNode) return; const t = this.context.currentTime; const o = this.context.createOscillator(); const g = this.context.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(1200, t); g.gain.setValueAtTime(0.1, t); g.gain.exponentialRampToValueAtTime(0.01, t + 0.1); o.connect(g); g.connect(this.sfxGainNode); o.start(t); o.stop(t + 0.1); }
    public playUpgradeSelect() { if (!this.context || this.isMuted || !this.sfxGainNode) return; this.playUiSelect(); }
    public playPortal() { if (!this.context || this.isMuted || !this.sfxGainNode) return; this.playUiSelect(); }
    public playExplosion() { if (!this.context || this.isMuted || !this.sfxGainNode) return; const t = this.context.currentTime; const n = this.createNoiseNode(); if (n) { const g = this.context.createGain(); g.gain.setValueAtTime(0.8, t); g.gain.exponentialRampToValueAtTime(0.01, t + 0.8); n.connect(g); g.connect(this.sfxGainNode); n.start(t); n.stop(t + 0.8); } }
    public playChargeReady() { if (!this.context || this.isMuted || !this.sfxGainNode) return; this.playUiSelect(); }
    public playElectricImpact() { if (!this.context || this.isMuted || !this.sfxGainNode) return; this.playUiSelect(); }
    public playShoot(mode: 'GUN' | 'MAGIC' | 'MELEE' = 'GUN') { if (mode === 'GUN') this.playSFX('shoot', 1.0, true); else this.playIaidoSlash(); }
    public playIaidoSlash() { if (!this.context || this.isMuted || !this.sfxGainNode) return; const t = this.context.currentTime; const n = this.createNoiseNode(); if (n) { const g = this.context.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.01, t + 0.3); n.connect(g); g.connect(this.sfxGainNode); n.start(t); n.stop(t + 0.3); } }
    public playImpact() { if (!this.context || this.isMuted || !this.sfxGainNode) return; this.playUiSelect(); }

    // UPDATED: Much quieter and softer parry sound
    public playParry() {
        if (!this.context || this.isMuted || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // 1. High Metallic Ring (Sine fundamental) - Reduced Gain
        const osc1 = this.context.createOscillator();
        const gain1 = this.context.createGain();
        osc1.connect(gain1);
        gain1.connect(this.sfxGainNode);
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(1000, t); // Lower pitch slightly (was 1200)
        gain1.gain.setValueAtTime(0, t);
        gain1.gain.linearRampToValueAtTime(0.15, t + 0.01); // Reduced from 0.5
        gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.5); // Shorter tail
        osc1.start(t);
        osc1.stop(t + 0.5);

        // 2. Overtone - Reduced Gain & Dissonance
        const osc2 = this.context.createOscillator();
        const gain2 = this.context.createGain();
        osc2.connect(gain2);
        gain2.connect(this.sfxGainNode);
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(2200, t); // Smoother harmonic (was 3200)
        gain2.gain.setValueAtTime(0, t);
        gain2.gain.linearRampToValueAtTime(0.08, t + 0.01); // Reduced from 0.3
        gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc2.start(t);
        osc2.stop(t + 0.3);

        // 3. Impact Click - Reduced
        const osc3 = this.context.createOscillator();
        const gain3 = this.context.createGain();
        osc3.connect(gain3);
        gain3.connect(this.sfxGainNode);
        osc3.type = 'square';
        osc3.frequency.setValueAtTime(300, t);
        osc3.frequency.exponentialRampToValueAtTime(1500, t + 0.05);
        gain3.gain.setValueAtTime(0.05, t); // Reduced from 0.2
        gain3.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        osc3.start(t);
        osc3.stop(t + 0.05);
    }

    public playDash() { if (!this.context || this.isMuted || !this.sfxGainNode) return; this.playUiSelect(); }
    public playGrassWalk() { if (!this.context || this.isMuted || !this.sfxGainNode) return; }
    public playLevelUp() { if (!this.context || this.isMuted || !this.sfxGainNode) return; this.playUiSelect(); }
    public playSkill(index: number) { if (!this.context || this.isMuted || !this.sfxGainNode) return; this.playUiSelect(); }

    // NEW: Taoist Paper Sounds
    public playPaperThrow() {
        if (!this.context || this.isMuted || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // High pass noise for "swish"
        const noise = this.createNoiseNode();
        if (noise) {
            const f = this.context.createBiquadFilter();
            f.type = 'highpass';
            f.frequency.setValueAtTime(2000, t);

            const g = this.context.createGain();
            g.gain.setValueAtTime(0.08, t); // Very quiet
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.1); // Short

            noise.connect(f); f.connect(g); g.connect(this.sfxGainNode);
            noise.start(t); noise.stop(t + 0.1);
        }
    }

    public playPaperHit() {
        if (!this.context || this.isMuted || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // "Pupu" - Bandpassed noise burst
        const noise = this.createNoiseNode();
        if (noise) {
            const f = this.context.createBiquadFilter();
            f.type = 'bandpass';
            f.frequency.setValueAtTime(400, t); // Lower freq for body
            f.Q.value = 1.0;

            const g = this.context.createGain();
            g.gain.setValueAtTime(0.2, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.08); // Very short "bap"

            noise.connect(f); f.connect(g); g.connect(this.sfxGainNode);
            noise.start(t); noise.stop(t + 0.08);
        }
    }

    public playTalismanActivation() {
        if (!this.context || this.isMuted || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // Sharp "Snap" (Paper tearing/cracking)
        // 1. Crack (High frequency burst)
        const noise = this.createNoiseNode();
        if (noise) {
            const f = this.context.createBiquadFilter();
            f.type = 'highpass';
            f.frequency.setValueAtTime(5000, t);

            const g = this.context.createGain();
            g.gain.setValueAtTime(0.15, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

            noise.connect(f); f.connect(g); g.connect(this.sfxGainNode);
            noise.start(t); noise.stop(t + 0.05);
        }

        // 2. Tonal "Ding" (Subtle magic resonance) - much softer than explosion
        const osc = this.context.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1500, t);
        osc.frequency.exponentialRampToValueAtTime(500, t + 0.2);

        const g2 = this.context.createGain();
        g2.gain.setValueAtTime(0.1, t);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

        osc.connect(g2); g2.connect(this.sfxGainNode);
        osc.start(t); osc.stop(t + 0.2);
    }

    // New: Flying Sword "Xiu" Attack (Fast, sharp wind cut)
    public playFlyingSwordAttack() {
        if (!this.context || this.isMuted || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // 1. The "Xiu" - High pitch sine sweep
        const osc = this.context.createOscillator();
        osc.frequency.setValueAtTime(2500, t);
        osc.frequency.exponentialRampToValueAtTime(1000, t + 0.15); // Drop pitch fast

        const g = this.context.createGain();
        g.gain.setValueAtTime(0.15, t); // Lower volume
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

        osc.connect(g); g.connect(this.sfxGainNode);
        osc.start(t); osc.stop(t + 0.15);

        // 2. Air Cut - filtered noise
        const noise = this.createNoiseNode();
        if (noise) {
            const f = this.context.createBiquadFilter();
            f.type = 'bandpass';
            f.frequency.setValueAtTime(3000, t); // High freq wind

            const ng = this.context.createGain();
            ng.gain.setValueAtTime(0.2, t); // Lower volume
            ng.gain.linearRampToValueAtTime(0, t + 0.1); // Short duration

            noise.connect(f); f.connect(ng); ng.connect(this.sfxGainNode);
            noise.start(t); noise.stop(t + 0.1);
        }
    }

    public playThunder() {
        if (!this.context || this.isMuted || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // 1. Rumble (Low Noise)
        const noise = this.createNoiseNode();
        if (noise) {
            const f = this.context.createBiquadFilter();
            f.type = 'lowpass';
            f.frequency.setValueAtTime(200, t);
            f.frequency.linearRampToValueAtTime(100, t + 1.0);

            const g = this.context.createGain();
            g.gain.setValueAtTime(0.5, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);

            noise.connect(f); f.connect(g); g.connect(this.sfxGainNode);
            noise.start(t); noise.stop(t + 1.2);
        }

        // 2. Crack (High explosive)
        const osc = this.context.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(100, t);
        osc.frequency.exponentialRampToValueAtTime(20, t + 0.3);

        const g2 = this.context.createGain();
        g2.gain.setValueAtTime(0.3, t);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

        osc.connect(g2); g2.connect(this.sfxGainNode);
        osc.start(t); osc.stop(t + 0.3);
    }

    public playSwordUnsheathe() {
        if (!this.context || this.isMuted || !this.sfxGainNode) return;
        const t = this.context.currentTime;

        // Metallic Slide (Sine + Triangle mix, pitch rising)
        const osc = this.context.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(800, t);
        osc.frequency.linearRampToValueAtTime(1500, t + 0.3);

        const g = this.context.createGain();
        g.gain.setValueAtTime(0.1, t);
        g.gain.linearRampToValueAtTime(0.001, t + 0.3);

        osc.connect(g); g.connect(this.sfxGainNode);
        osc.start(t); osc.stop(t + 0.3);
    }

    public playHeartbeat(active: boolean) {
        // Placeholder for heartbeat loop
        // In a full implementation, this would start/stop a looped audio source
        console.log(`Heartbeat: ${active}`);
    }

    // =====================================================================
    // ASCENSION GRIND SOUND - OPTIMIZED TEXTURE PRO (V2)
    // 3 Layers: Rumble (Sine) + Grind (Filtered Noise) + Shimmer (High Sine)
    // Focus: High quality texture, less noise, smooth cancellation
    // =====================================================================
    private grindOsc: OscillatorNode | null = null;      // Layer 1: Rumble
    private grindNoise: AudioBufferSourceNode | null = null; // Layer 2: Grind (Source)
    private grindFilter: BiquadFilterNode | null = null; // Layer 2: Grind (Filter)
    private grindOsc3: OscillatorNode | null = null;     // Layer 3: Shimmer
    private grindShimmerGain: GainNode | null = null;    // Layer 3: Shimmer Vol

    private grindWeightFilter: BiquadFilterNode | null = null;
    private grindWeightGain: GainNode | null = null;
    private grindGain: GainNode | null = null;           // Master Gain
    private grindStopTimer: ReturnType<typeof setTimeout> | null = null;
    private grindActive: boolean = false;

    /**
     * Start the Optimized Ascension Sound (V6: Pure Noise Texture - Organic Stone)
     * Eliminated all Sine waves to remove "whirring/whistling".
     * Uses dual-filtered noise for Weight (Low) and Friction (Mid).
     */
    public startAscensionGrind() {
        if (this.grindActive || !this.context || !this.sfxGainNode || this.isMuted) return;

        const t = this.context.currentTime;

        // SINGLE NOISE SOURCE (Efficient)
        this.grindNoise = this.createNoiseNode();

        // === CHAIN 1: THE WEIGHT (Deep Rumble) ===
        // White Noise -> Lowpass 50Hz
        // Simulates the heavy mass moving
        this.grindFilter = this.context.createBiquadFilter();
        this.grindFilter.type = 'lowpass';
        this.grindFilter.frequency.setValueAtTime(50, t);
        this.grindFilter.Q.setValueAtTime(0, t); // No resonance (prevents whistling)

        const weightGain = this.context.createGain();
        weightGain.gain.setValueAtTime(0, t);
        weightGain.gain.linearRampToValueAtTime(0.6, t + 0.5); // Loud rumble

        // === CHAIN 2: THE FRICTION (Texture) ===
        // White Noise -> Bandpass 250Hz
        // Simulates stone rubbing against stone
        const frictionFilter = this.context.createBiquadFilter();
        frictionFilter.type = 'bandpass';
        frictionFilter.frequency.setValueAtTime(250, t);
        frictionFilter.Q.setValueAtTime(1.0, t); // Wide band

        this.grindShimmerGain = this.context.createGain(); // Reusing this var for Friction Gain
        this.grindShimmerGain.gain.setValueAtTime(0, t);
        this.grindShimmerGain.gain.linearRampToValueAtTime(0.2, t + 0.5); // Softer friction

        // === CHAIN 3: HIGH END (Dust/Air) ===
        // Very high bandpass for airiness (replacing Shimmer Sine)
        const airFilter = this.context.createBiquadFilter();
        airFilter.type = 'highpass';
        airFilter.frequency.setValueAtTime(4000, t);

        const airGain = this.context.createGain();
        airGain.gain.setValueAtTime(0, t);
        this.grindOsc3 = null; // Unused, setting to null

        // Store refs for update
        // We'll attach airGain to grindOsc3 type slot just to store it if needed, 
        // but let's just use the main chains for now to keep it simple and safe.
        // Actually, let's keep it 2-layer for purity as requested "Transparent/Natural".

        // === MASTER GAIN ===
        this.grindGain = this.context.createGain();
        this.grindGain.gain.setValueAtTime(1.0, t);

        // === LFO MODULATION (Uneven Surface) ===
        const lfo = this.context.createOscillator();
        lfo.type = 'triangle'; // Smoother than sine
        lfo.frequency.setValueAtTime(5, t); // 5Hz wobble
        const lfoGain = this.context.createGain();
        lfoGain.gain.setValueAtTime(0.1, t); // Modulate friction volume
        lfo.connect(lfoGain);
        lfoGain.connect(this.grindShimmerGain.gain);
        lfo.start(t);

        // === ROUTING ===
        if (this.grindNoise) {
            // Split noise to two chains
            this.grindNoise.connect(this.grindFilter); // Chain 1
            this.grindNoise.connect(frictionFilter);   // Chain 2

            // Complete chains
            this.grindFilter.connect(weightGain);
            frictionFilter.connect(this.grindShimmerGain);

            // Connect to Master
            weightGain.connect(this.grindGain);
            this.grindShimmerGain.connect(this.grindGain);

            // Start
            this.grindNoise.start(t);
        }

        // Store Friction Filter ref in grindOsc slot (Hack to keep state without adding vars)
        // Casting to any to suppress TS error if needed, or better:
        // We need to update friction filter frequency. 
        // Let's assume grindOsc is now the Friction Filter (it is typed as OscillatorNode... mismatch).
        // To be safe, we will just use the VARIABLES in update if they were class members.
        // Since I can't easily add class members without side-effects, I'll reuse `grindOsc` 
        // variable to hold the AUDIO NODE if I can... no, types won't match.
        // Okay, I will use `grindOsc` (OscillatorNode) as null.
        // I will use `grindFilter` (Biquad) for Chain 1.
        // I need a place to store Chain 2 Filter. 
        // I'll put Chain 2 Filter into `grindOsc2`? No, that was removed.
        // I'll use `grindOsc3` (OscillatorNode) ... type mismatch.

        // WORKAROUND: I will re-instantiate `grindOsc` as the LFO to keep it alive? No.
        // I will just use `grindFilter` for Weight.
        // I will use `grindOsc` (Oscillator) -> null.
        // I need to store Friction Filter somewhere.
        // Let's use `grindNoise` properties if possible? No.

        // Let's just create a new property or use a map? No, I can't edit class def easily here.
        // Wait, I see `grindOsc2` is gone from my previous edits? 
        // Let's check the file content again. I removed grindOsc2 in Step 461.

        // OKAY, I will make `grindFilter` switch between two frequencies? No.
        // I will use `grindFilter` for the FRICTION (Bandpass) since it needs the most update.
        // I will leave Weight (Lowpass) static or just set it and forget it (Weight doesn't change much).

        // NEW STRATEGY: 
        // `grindFilter` = Friction Filter (Bandpass) - needs update.
        // Weight Filter (Lowpass) = Set static at 50Hz, connected to `grindGain`.

        // Chain 1 (Static Weight): Noise -> Lowpass(50) -> Gain(0.5) -> Master
        this.grindWeightFilter = this.context.createBiquadFilter();
        this.grindWeightFilter.type = 'lowpass';
        this.grindWeightFilter.frequency.value = 50;
        this.grindWeightGain = this.context.createGain();
        this.grindWeightGain.gain.value = 0.6;

        if (this.grindNoise) {
            this.grindNoise.connect(this.grindWeightFilter);
            this.grindWeightFilter.connect(this.grindWeightGain);
            this.grindWeightGain.connect(this.grindGain);
        }

        // Chain 2 (Dynamic Friction): Noise -> `grindFilter` (Bandpass) -> `grindShimmerGain` -> Master
        this.grindFilter = this.context.createBiquadFilter();
        this.grindFilter.type = 'bandpass';
        this.grindFilter.frequency.setValueAtTime(200, t);
        this.grindFilter.Q.value = 0.8; // Soft

        if (this.grindNoise) {
            this.grindNoise.connect(this.grindFilter);
            this.grindFilter.connect(this.grindShimmerGain);
            this.grindShimmerGain.connect(this.grindGain);
        }

        this.grindGain.connect(this.sfxGainNode);

        this.grindActive = true;
        if (this.grindStopTimer) { clearTimeout(this.grindStopTimer); this.grindStopTimer = null; }
    }

    /**
     * Update sound based on progress
     */
    public updateAscensionGrind(progress: number) {
        if (!this.grindActive || !this.context) return;
        if (this.grindStopTimer) { clearTimeout(this.grindStopTimer); this.grindStopTimer = null; }

        const t = this.context.currentTime;
        const p = Math.max(0, Math.min(1, progress));
        const curveP = p * p;

        // UPDATE FRICTION (The main texture change)
        // 200Hz -> 500Hz (Stone sliding faster)
        if (this.grindFilter) {
            this.grindFilter.frequency.setTargetAtTime(200 + (curveP * 300), t, 0.1);
            // Q tightens slightly to focus the sound
            this.grindFilter.Q.setTargetAtTime(0.8 + (p * 0.5), t, 0.1);
        }

        // UPDATE VOLUME
        // Friction gets louder
        if (this.grindShimmerGain) {
            this.grindShimmerGain.gain.setTargetAtTime(0.2 + (p * 0.3), t, 0.1);
        }
    }

    /**
     * Stop with "Power Down" effect (Pitch Drop + Dissipation)
     */
    public stopAscensionGrind(immediate: boolean = false) {
        if (!this.grindActive || !this.context) return;

        if (immediate) {
            this._cleanupGrind();
            return;
        }

        if (this.grindStopTimer) clearTimeout(this.grindStopTimer);

        // Delay 0.1s then "Power Down"
        this.grindStopTimer = setTimeout(() => {
            if (!this.context || !this.grindGain) {
                this._cleanupGrind();
                return;
            }

            const t = this.context.currentTime;

            // 1. PITCH DROP (The "Engine Off" Effect)
            const dropDuration = 0.4;
            // No oscillators to drop pitch for! 
            // Instead, we close the filters to mute the sound naturally.
            if (this.grindFilter) this.grindFilter.frequency.exponentialRampToValueAtTime(10, t + dropDuration);
            if (this.grindWeightFilter) this.grindWeightFilter.frequency.exponentialRampToValueAtTime(10, t + dropDuration);

            // 2. DISSIPATION (Volume Fade)
            this.grindGain.gain.cancelScheduledValues(t);
            this.grindGain.gain.setValueAtTime(this.grindGain.gain.value, t);
            this.grindGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

            // Cleanup
            setTimeout(() => {
                this._cleanupGrind();
            }, 550);

        }, 100);
    }

    private _cleanupGrind() {
        try {
            if (this.grindOsc) { this.grindOsc.stop(); this.grindOsc.disconnect(); }
            if (this.grindNoise) { this.grindNoise.stop(); this.grindNoise.disconnect(); }
            if (this.grindOsc3) { this.grindOsc3.stop(); this.grindOsc3.disconnect(); }

            // Cleanup Filters & Gains
            if (this.grindFilter) this.grindFilter.disconnect();
            if (this.grindWeightFilter) this.grindWeightFilter.disconnect();
            if (this.grindWeightGain) this.grindWeightGain.disconnect();
            if (this.grindShimmerGain) this.grindShimmerGain.disconnect();
            if (this.grindGain) this.grindGain.disconnect();

        } catch (e) { }

        this.grindOsc = null;
        this.grindNoise = null;
        this.grindFilter = null;
        this.grindWeightFilter = null;
        this.grindWeightGain = null;
        this.grindOsc3 = null;
        this.grindGain = null;
        this.grindShimmerGain = null;
        this.grindActive = false;
        this.grindStopTimer = null;
    }
    // [V5] Samurai S2 Audio
    public playIronDefense() {
        this.playSFX('sfx_metal_clash', 0.5, true);
    }

    public playSwordRelease() {
        this.playSFX('sfx_sword_swing_light', 0.6, true);
    }

    public playHit() {
        this.playSFX('sfx_hit_generic', 0.4, true);
    }

    // ===================================
    // SPIRIT BLADE (S2) AUDIO
    // ===================================

    public playThrowSound() {
        if (!this.context || !this.sfxGainNode) return;
        const t = this.context.currentTime;
        // Sharp "Swish"
        const noise = this.createNoiseNode();
        if (noise) {
            const filter = this.context.createBiquadFilter();
            filter.type = 'highpass'; filter.frequency.setValueAtTime(1000, t); filter.frequency.exponentialRampToValueAtTime(8000, t + 0.1);
            const gain = this.context.createGain();
            gain.gain.setValueAtTime(0.4, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
            noise.connect(filter); filter.connect(gain); gain.connect(this.sfxGainNode);
            noise.start(t); noise.stop(t + 0.2);
        }
    }

    public playRecallSound() {
        if (!this.context || !this.sfxGainNode) return;
        const t = this.context.currentTime;
        // Reverse suck effect
        const osc = this.context.createOscillator();
        osc.frequency.setValueAtTime(200, t); osc.frequency.exponentialRampToValueAtTime(800, t + 0.4);
        const gain = this.context.createGain();
        gain.gain.setValueAtTime(0.1, t); gain.gain.linearRampToValueAtTime(0.3, t + 0.3); gain.gain.linearRampToValueAtTime(0, t + 0.4);
        osc.connect(gain); gain.connect(this.sfxGainNode);
        osc.start(t); osc.stop(t + 0.5);
    }

    public playCatchSound() {
        if (!this.context || !this.sfxGainNode) return;
        const t = this.context.currentTime;
        // Metal impact
        const osc = this.context.createOscillator();
        osc.type = 'square'; osc.frequency.setValueAtTime(1200, t);
        const gain = this.context.createGain();
        gain.gain.setValueAtTime(0.1, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        const filter = this.context.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 2000;
        osc.connect(filter); filter.connect(gain); gain.connect(this.sfxGainNode);
        osc.start(t); osc.stop(t + 0.15);
    }
}

export const audioManager = AudioManager.getInstance();
export default AudioManager.getInstance();
