
import { WorldTime } from "../types";

const DAY_LENGTH_REAL_SECONDS = 600; // 10 minutes = 1 game day
const GAME_MINUTES_PER_REAL_SECOND = (24 * 60) / DAY_LENGTH_REAL_SECONDS;

class WorldTimeService {
    private time: WorldTime = { day: 1, hour: 8, minute: 0 }; // Start at 8 AM
    private accumulator = 0;

    update(dt: number): boolean {
        // dt is in seconds (timeScale applied in game loop, passed as seconds here usually, or MS)
        // Assuming dt is timeScale unit ~ 1/60s roughly if 1.0
        // Let's standardise: dt here is "seconds passed"
        
        this.accumulator += dt * GAME_MINUTES_PER_REAL_SECOND;
        
        let hourChanged = false;
        
        while (this.accumulator >= 1) {
            this.time.minute++;
            this.accumulator -= 1;
            
            if (this.time.minute >= 60) {
                this.time.minute = 0;
                this.time.hour++;
                hourChanged = true;
                
                if (this.time.hour >= 24) {
                    this.time.hour = 0;
                    this.time.day++;
                }
            }
        }
        return hourChanged;
    }

    getTime(): WorldTime {
        return { ...this.time };
    }

    getTimeString(): string {
        const h = this.time.hour.toString().padStart(2, '0');
        const m = this.time.minute.toString().padStart(2, '0');
        return `${h}:${m}`;
    }

    getDayPhase(): 'MORNING' | 'DAY' | 'EVENING' | 'NIGHT' {
        const h = this.time.hour;
        if (h >= 5 && h < 9) return 'MORNING';
        if (h >= 9 && h < 17) return 'DAY';
        if (h >= 17 && h < 21) return 'EVENING';
        return 'NIGHT';
    }
    
    // Xianxia Time Format (Zi, Chou, Yin...)
    getChineseTime(): string {
        const h = this.time.hour;
        const stems = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
        // 23-1 = Zi (0), 1-3 = Chou (1)...
        // Formula: (h + 1) / 2 floor % 12
        const idx = Math.floor((h + 1) / 2) % 12;
        return `${stems[idx]}时`;
    }
}

export const worldTime = new WorldTimeService();
