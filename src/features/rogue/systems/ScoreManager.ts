// src/features/rogue/systems/ScoreManager.ts

export type EnemyType = 'normal' | 'elite' | 'boss';

export interface ScoreConfig {
    loop: number;
    threshold: number;
    killValues: Record<EnemyType, number>;
}

export class ScoreManager {
    private static instance: ScoreManager;

    // State
    private currentScore: number = 0;
    private killCount: number = 0;
    private currentLoop: number = 1;
    private isAscensionReady: boolean = false;

    // Config
    private config: ScoreConfig = {
        loop: 1,
        // Default Logic: Loop 1 = 1000 Score to Ascend
        // With 1 point per kill, that's roughly 1000 kills, or fewer if Elites/Bosses appear.
        threshold: 1000,
        killValues: {
            'normal': 1,
            'elite': 10,
            'boss': 500
        }
    };

    // Listeners
    private listeners: ((score: number, ready: boolean) => void)[] = [];

    private constructor() { }

    public static getInstance(): ScoreManager {
        if (!ScoreManager.instance) {
            ScoreManager.instance = new ScoreManager();
        }
        return ScoreManager.instance;
    }

    public reset(loopLevel: number = 1) {
        this.currentScore = 0;
        this.killCount = 0;
        this.currentLoop = loopLevel;
        this.isAscensionReady = false;

        // Scale threshold: 1000, 2000, 3000...
        this.config.threshold = 1000 * Math.pow(1.5, loopLevel - 1); // Exponential or Linear? Design said +500/loop roughly.
        // Let's stick closer to user design: 
        // Design Table: L1=300 kills (pure kills). 
        // But here we definitely track SCORE. 
        // Let's approximate: 300 kills * 1 = 300 Score.
        // Let's update default Threshold to match Design v7.0 Loop 1 = 300 Kill Count.
        // If we use Score, let's say 300 Score.
        this.config.threshold = 300 + (loopLevel - 1) * 300;

        console.log(`[ScoreManager] Reset for Loop ${loopLevel}. Target Score: ${this.config.threshold}`);
        this.notify();
    }

    public addKill(type: EnemyType) {
        if (this.isAscensionReady) return; // Cap score after ready? Or keep going? Usually keep going for high score.

        const value = this.config.killValues[type];
        this.currentScore += value;
        this.killCount++;

        this.checkThreshold();
        this.notify();
    }

    public addScore(amount: number) {
        if (this.isAscensionReady) return;
        this.currentScore += amount;
        this.checkThreshold();
        this.notify();
    }

    private checkThreshold() {
        if (!this.isAscensionReady && this.currentScore >= this.config.threshold) {
            this.isAscensionReady = true;
            console.log(`[ScoreManager] ASCENSION READY! Score: ${this.currentScore}/${this.config.threshold}`);
            // TODO: Trigger Ascension Platform Spawn Event here
        }
    }

    public getProgress() {
        return {
            score: this.currentScore,
            threshold: this.config.threshold,
            killCount: this.killCount,
            loop: this.currentLoop,
            isReady: this.isAscensionReady,
            percent: Math.min(1.0, this.currentScore / this.config.threshold)
        };
    }

    public subscribe(callback: (score: number, ready: boolean) => void) {
        this.listeners.push(callback);
        // Immediate callback
        callback(this.currentScore, this.isAscensionReady);
    }

    public unsubscribe(callback: (score: number, ready: boolean) => void) {
        this.listeners = this.listeners.filter(cb => cb !== callback);
    }

    private notify() {
        this.listeners.forEach(cb => cb(this.currentScore, this.isAscensionReady));
    }
}

export const scoreManager = ScoreManager.getInstance();
