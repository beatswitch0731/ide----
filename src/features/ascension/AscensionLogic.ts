import { Entity, DecorationType, MapType } from '@/types';
import { ASCENSION_CONFIG } from '@/constants';

// Helper: Easing easeOutQuart
// Copied from GameCanvas.tsx for modularity without creating a separate utils file yet
const easeOutQuart = (x: number): number => {
    return 1 - Math.pow(1 - x, 4);
};

// Define State Interfaces (extracted from GameCanvas usage)
export interface LandingState {
    active: boolean;
    timer: number;
    duration: number;
    startY: number;
    targetY: number;
    dustSpawned: boolean;
    windParticles: { x: number; y: number; speed: number; len: number }[];
}

export interface DepartureState {
    active: boolean;
    phase: 'CHANNEL' | 'LAUNCH' | 'WHITEOUT'; // Updated to match GameCanvas: 'CHANNEL' is initial state
    timer: number;
}

export interface AscensionContext {
    player: Entity;
    landingState: LandingState;
    departureState: DepartureState;
    props: Entity[]; // Changed from Decoration[] to Entity[] to match GameCanvas propsRef
    particles: any[]; // Specific particle type
    triggerShake: (intensity: number, duration: number) => void;
    audioManager: any;
    setTransition: (t: any) => void; // Replace with specific type
    performMapTransition: (map: MapType, pos: { x: number, y: number }, delay: number, silent: boolean) => void;
    scoreManager: any;
    stats: any;
}

/**
 * Updates the Player Landing Sequence (Arrival)
 */
export function updateLanding(ctx: AscensionContext, timeScale: number = 16) {
    const ls = ctx.landingState;
    if (!ls.active) return;

    ls.timer += timeScale;

    // [FIX] Find Reception Altar to center physics/spawns
    let landingCenterX = ctx.player.pos.x;
    const receptionAltar = ctx.props.find(p => p.subtype === DecorationType.RECEPTION_ALTAR);
    if (receptionAltar) {
        landingCenterX = receptionAltar.pos.x;
    }

    if (ls.timer < ls.duration) {
        const progress = Math.min(1, ls.timer / ls.duration);
        const eased = easeOutQuart(progress);

        // Lock X to Altar during descent (Physics)
        if (receptionAltar) {
            ctx.player.pos.x = landingCenterX;
        }
        // Interpolate Y
        ctx.player.pos.y = ls.startY + (ls.targetY - ls.startY) * eased;

        // Wind Logic
        ls.windParticles.forEach(p => {
            p.y -= p.speed;
            if (p.y < 0) {
                p.y = 600;
                p.x = (Math.random() - 0.5) * 100;
            }
        });

    } else if (!ls.dustSpawned) {
        // IMPACT PHASE: 2.8s reached
        ls.dustSpawned = true;
        ls.active = false; // Release control

        // Snap player to final center (if Altar exists)
        if (receptionAltar) {
            ctx.player.pos.x = landingCenterX;
            ctx.player.pos.y = receptionAltar.pos.y;
        }

        // 1. Spawn Impact Sparks (Subtle)
        const impactX = ctx.player.pos.x;
        const impactY = ctx.player.pos.y;

        for (let i = 0; i < 8; i++) {
            ctx.particles.push({
                id: `spark_${Date.now()}_${i}`,
                type: 'particle',
                particleType: 'DEBRIS', // Reusing debris or creating generic spark
                pos: { x: impactX, y: impactY },
                velocity: { x: (Math.random() - 0.5) * 10, y: (Math.random() - 1) * 10 },
                color: '#ffffff',
                radius: 1,
                hp: 1, maxHp: 1,
                duration: 20 + Math.random() * 20,
                alpha: 1
            });
        }

        // 2. Spawn Flying Leaves (Wind Gust) - Follow Character
        for (let i = 0; i < 15; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 4 + Math.random() * 6;
            ctx.particles.push({
                id: `leaf_impact_${Date.now()}_${i}`,
                type: 'particle',
                particleType: 'LEAF',
                leafType: 'ORBIT',
                // [FIX] Follow Character (User Request)
                pos: { x: ctx.player.pos.x + Math.cos(angle) * 10, y: ctx.player.pos.y + Math.sin(angle) * 10 },
                velocity: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed - 5 },
                radius: 3,
                color: Math.random() > 0.5 ? '#fcd34d' : '#fbbf24',
                hp: 0, maxHp: 0,
                duration: 50 + Math.random() * 20,
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: 0.2
            });
        }

        // 3. Heavy Stutter Impact
        ctx.triggerShake(40, 150);
        ctx.audioManager.playEarthRupture();
    }
}

/**
 * Updates the Departure (Ascension) Sequence
 */
export function updateDeparture(ctx: AscensionContext, timeScale: number = 16) {
    const dr = ctx.departureState;
    if (!dr.active) return;

    dr.timer += timeScale;

    if (dr.phase === 'LAUNCH') {
        // Lock player velocity
        ctx.player.velocity = { x: 0, y: 0 };
        // Fly Up Physics (Accelerate faster)
        const speed = 15 + (dr.timer / 500) * 50;
        ctx.player.pos.y -= speed;

        // Trigger Whiteout
        if (dr.timer > 600) {
            dr.phase = 'WHITEOUT';
            dr.timer = 0;
            ctx.setTransition({ active: true, opacity: 0, text: '', variant: 'CELESTIAL' });
        }
    }
    else if (dr.phase === 'WHITEOUT') {
        // Fade to White
        const opacity = Math.min(1, dr.timer / 300);
        ctx.setTransition((prev: any) => ({ ...prev, opacity }));

        // Switch Map
        if (dr.timer > 400) {
            dr.active = false;

            const level = ctx.stats.level || 1;
            ctx.scoreManager.reset(level > 1 ? Math.floor(level / 5) + 1 : 1);

            ctx.performMapTransition(MapType.GRASSLAND, { x: 0, y: 0 }, 100, true);
        }
    }
}
