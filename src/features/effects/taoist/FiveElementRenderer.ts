
// Helper: Local implementation since renderUtils is missing
function drawSprite(ctx: CanvasRenderingContext2D, img: HTMLImageElement, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) {
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

// ------------------------------------------------------------------------
// 1. Shader & Material Definitions (模拟)
// ------------------------------------------------------------------------
// 在 Canvas2D 中我们模拟 Shader 的行为
interface TalismanMaterial {
    textureId: number;   // Index in Atlas (0-3)
    tint: string;        // Hex color for paper aging (Earth/Wood influence)
    glowColor: string;   // Hex color for Cinnabar (Fire influence)
    specular: number;    // 0.0 - 1.0 (Metal/Jade influence)
}

// ------------------------------------------------------------------------
// 2. Particle System Definition
// ------------------------------------------------------------------------
interface TalismanParticle {
    id: number;
    // 3D Coordinates in the "Formation Space"
    x: number;
    y: number;
    z: number;

    // Physics
    baseY: number;       // Original Y for floating
    swayPhase: number;   // For wind fluttering
    rotationY: number;   // Facing angle

    // Visuals
    scale: number;
    material: TalismanMaterial;

    // Connection
    neighbors: number[]; // IDs of connected talismans (for Red Strings)
}

export class FiveElementRenderer {
    private particles: TalismanParticle[] = [];
    private atlas: HTMLImageElement | null = null;
    private time: number = 0;

    // Configuration
    private readonly RING_COUNT = 3;
    private readonly TALISMANS_PER_RING = [12, 24, 36];
    private readonly RING_RADIUS = [100, 200, 300];

    // Colors (Five Elements)
    private readonly PALETTE = {
        EARTH_PAPER: ['#F5DEB3', '#D2B48C', '#C19A6B'], // 米黄, 焦褐
        FIRE_INK: '#D32F2F',                            // 朱砂
        METAL_BELL: '#CD7F32',                          // 青铜
        WOOD_JADE: '#2E8B57',                           // 墨玉
        WATER_QI: '#9370DB'                             // 紫气
    };

    private beamCanvas: HTMLCanvasElement;
    private beamCtx: CanvasRenderingContext2D;

    constructor() {
        this.initformation();
        // [FIX] Autoload assets on instantiation
        this.loadAssets('/assets/vfx/taoist/talisman_atlas.png');

        // Init offscreen buffer for beam masking
        this.beamCanvas = document.createElement('canvas');
        this.beamCanvas.width = 600;
        this.beamCanvas.height = 1200;
        this.beamCtx = this.beamCanvas.getContext('2d')!;
    }

    /**
     * Initialize the "Wan Fu Chao Zong" Array
     */
    private initformation() {
        let idCounter = 0;

        this.TALISMANS_PER_RING.forEach((count, ringIndex) => {
            const radius = this.RING_RADIUS[ringIndex];

            for (let i = 0; i < count; i++) {
                const angle = (i / count) * Math.PI * 2;

                // 3D Position (Cylinder mapping)
                const px = Math.cos(angle) * radius;
                const pz = Math.sin(angle) * radius;
                // [FIX] No random height. Start flat, will wave in render.
                const py = 0;

                // Material Randomization (The "Five Element" logic)
                const variant = Math.floor(Math.random() * this.PALETTE.EARTH_PAPER.length);
                const tint = this.PALETTE.EARTH_PAPER[variant];

                this.particles.push({
                    id: idCounter++,
                    x: px,
                    y: py,
                    z: pz,
                    baseY: 0, // Flat base
                    swayPhase: (angle * 4), // [FIX] Wave phase based on angle for "Snake" wave effect
                    rotationY: -angle, // Face outward
                    scale: 1.0,
                    material: {
                        textureId: Math.floor(Math.random() * 4),
                        tint: tint,
                        glowColor: this.PALETTE.FIRE_INK,
                        specular: Math.random() > 0.7 ? 1.0 : 0.0 // 30% chance of Metal/Jade artifact
                    },
                    neighbors: [] // To be populated
                });
            }
        });

        // Build Connections (Red Strings)
        // ... (Logic to connect neighbors in ring)
    }

    public loadAssets(atlasPath: string) {
        console.log('[FiveElementRenderer] Loading Atlas:', atlasPath);
        const img = new Image();
        img.src = atlasPath;
        img.onload = () => {
            console.log('[FiveElementRenderer] Atlas Loaded Successfully');
            this.atlas = img;
        };
        img.onerror = (e) => {
            console.error('[FiveElementRenderer] Failed to load Atlas:', e);
        };
    }

    // State Management via Entity
    // Using simple time-based state for now, passed from wrapper

    /**
     * Renders the Grand Spectacle of "Wan Fu Chao Zong"
     * @param ctx 2D Context
     * @param entity The controller entity (projectile)
     * @param time Global time
     */
    /**
     * Renders the "Preview" wireframe for aiming.
     * 2.5D Perspective Projection.
     */
    /**
     * Helper: Draw a single Bagua Trigram
     * @param ctx Context
     * @param trigram Binary array [Top, Middle, Bottom] (1=Yang/Solid, 0=Yin/Broken)
     * @param size Width of the trigram
     * @param color Fill color
     */
    private drawTrigram(ctx: CanvasRenderingContext2D, trigram: number[], size: number, color: string) {
        const lineH = size * 0.15;
        const gap = size * 0.1;
        const totalH = lineH * 3 + gap * 2;

        ctx.fillStyle = color;
        // Center vertically
        const startY = -totalH / 2;

        for (let i = 0; i < 3; i++) {
            const isYang = trigram[i] === 1;
            const y = startY + i * (lineH + gap);

            if (isYang) {
                // Yang: Solid Line
                ctx.fillRect(-size / 2, y, size, lineH);
            } else {
                // Yin: Broken Line
                const halfW = (size - gap) / 2;
                ctx.fillRect(-size / 2, y, halfW, lineH);
                ctx.fillRect(gap / 2, y, halfW, lineH);
            }
        }
    }

    /**
     * Renders the "Preview" wireframe for aiming.
     * High-fidelity preview that matches the actual skill radius.
     */
    public drawPreview(ctx: CanvasRenderingContext2D, dx: number, dy: number) {
        ctx.save();
        ctx.translate(dx, dy);
        ctx.scale(1, 0.6); // 2.5D Perspective

        const time = Date.now() * 0.001;
        const R = 300;

        // 1. Base Ring (Rotating)
        ctx.save();
        ctx.rotate(time * 0.2);
        ctx.beginPath();
        ctx.arc(0, 0, R, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash([20, 10]);
        ctx.stroke();
        ctx.restore();

        // 2. Bagua Array (Static orientation relative to world, but localized)
        // XianTian Sequence (Top->CCW): Qian, Dui, Li, Zhen, Xun, Kan, Gen, Kun
        const trigrams = [
            [1, 1, 1], // Sky (Qian) - Top
            [1, 1, 0], // Wind (Xun)
            [0, 1, 0], // Water (Kan) - Right
            [1, 0, 0], // Mountain (Gen)
            [0, 0, 0], // Earth (Kun) - Bottom
            [0, 0, 1], // Thunder (Zhen)
            [1, 0, 1], // Fire (Li) - Left
            [0, 1, 1]  // Lake (Dui)
        ];

        ctx.save();
        const baguaR = R * 0.8;
        ctx.globalAlpha = 0.4;
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2 - Math.PI / 2; // Start from top
            const tx = Math.cos(angle) * baguaR;
            const ty = Math.sin(angle) * baguaR;

            ctx.save();
            ctx.translate(tx, ty);
            ctx.rotate(angle + Math.PI / 2); // Rotate to face center
            this.drawTrigram(ctx, trigrams[i], 40, '#fbbf24');
            ctx.restore();
        }
        ctx.restore();

        // 3. Central Axis (The faint beam indicator)
        ctx.restore(); // Undo scale/translate
        ctx.save();
        ctx.translate(dx, dy);
        const beamH = 800;
        const beamGrad = ctx.createLinearGradient(0, 0, 0, -beamH);
        beamGrad.addColorStop(0, 'rgba(250, 204, 21, 0.2)');
        beamGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(-40, -beamH, 80, beamH);
        ctx.restore();
    }

    /**
     * Renders the Grand Spectacle of "Wan Fu Chao Zong"
     * @param ctx 2D Context
     * @param entity The controller entity (projectile)
     * @param time Global time
     */
    public renderSpectacle(ctx: CanvasRenderingContext2D, entity: any, time: number) {
        this.time = time; // [SYC] Sync internal time
        if (this.particles.length === 0) {
            this.initformation();
        }

        const lifeTime = (Date.now() - (entity.creationTime || entity.createdAt || Date.now()));
        const DURATION_RISING = 1000;
        const DURATION_ACTIVE = 3000;
        let state = 'RISING';
        let progress = 0;

        // Easing Helper: Back out for landing weight
        const easeOutBack = (x: number) => {
            const c1 = 1.2; // Slightly tuned for subtle bounce
            const c3 = c1 + 1;
            return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
        };

        if (lifeTime < DURATION_RISING) {
            state = 'RISING';
            progress = lifeTime / DURATION_RISING;
        } else if (lifeTime < DURATION_RISING + DURATION_ACTIVE) {
            state = 'ACTIVE';
            progress = (lifeTime - DURATION_RISING) / DURATION_ACTIVE;
        } else {
            state = 'BURNING';
            progress = (lifeTime - (DURATION_RISING + DURATION_ACTIVE)) / 500;
        }

        const animProgress = state === 'RISING' ? easeOutBack(progress) : progress;
        const centerX = entity.pos.x;
        const centerY = entity.pos.y;

        // --- 1. Atmosphere ---
        const maxDim = 0.85;
        let currentDim = state === 'ACTIVE' ? maxDim : maxDim * progress;
        if (state === 'BURNING') currentDim = maxDim * (1 - progress);
        if (currentDim > 0.01) {
            this.drawVoidAtmosphere(ctx, centerX, centerY, 800 * (state === 'RISING' ? progress : 1), currentDim);
        }

        // --- 1b. Detail: Landing Shockwave ---
        if (state === 'ACTIVE' && progress < 0.2) {
            const splashT = progress / 0.2;
            ctx.save();
            ctx.translate(centerX, centerY);
            ctx.scale(1, 0.6);
            ctx.beginPath();
            ctx.arc(0, 0, 100 + splashT * 400, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(250, 204, 21, ${0.5 * (1 - splashT)})`;
            ctx.lineWidth = 4;
            ctx.stroke();
            ctx.restore();
        }

        // --- 2. Calculate 2.5D Particles (Celestial Orchestra) ---
        const perspective = 0.6;
        const renderList: any[] = [];

        // Ring Config: [Radius, SpeedMultiplier, Direction]
        const RING_CONFIG = [
            { r: 160, s: 2.5, dir: 1 },  // Inner: Fast CW
            { r: 280, s: 1.0, dir: -1 }, // Mid: Medium CCW
            { r: 400, s: 0.5, dir: 1 }   // Outer: Slow CW
        ];

        this.particles.forEach(p => {
            const ringIdx = Math.floor(p.id / 36) % 3;
            const config = RING_CONFIG[ringIdx];

            // 2a. Precision Rotation (Gear-like)
            const speedFactor = state === 'ACTIVE' ? 0.0015 : 0.0005;
            const currentAngle = (p.id * (Math.PI / 18)) + (time * config.s * config.dir * speedFactor);

            // 2b. Expansion & Radius
            let r = config.r;
            let yOffset = 0;

            if (state === 'RISING') {
                r = r * animProgress;
                yOffset = (1 - animProgress) * 300;
            } else if (state === 'BURNING') {
                yOffset = -progress * 200;
                r += Math.sin(time * 0.01 + p.id) * 10;
            } else {
                yOffset = Math.sin(time * 0.002 + ringIdx) * 15;
            }

            const worldX = Math.cos(currentAngle) * r;
            const worldZ = Math.sin(currentAngle) * r;

            const screenX = centerX + worldX;
            const screenY = centerY + (worldZ * perspective) - yOffset - 50;
            const depth = worldZ;
            const scale = 0.6 + ((worldZ + 400) / 1000);

            renderList.push({ p, screenX, screenY, depth, scale: Math.max(0.2, scale), currentAngle, r, yOffset });
        });
        renderList.sort((a, b) => a.depth - b.depth);

        // --- 3. Draw Floor (Back) - "Celestial Mandate" ---
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.scale(1, perspective);
        let floorR = 360 * (state === 'RISING' ? animProgress : 1);

        // 3a. Void Base
        const safeFloorR = Math.max(0.01, floorR || 0); // [FIX] NaN-Proof
        const floorGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, safeFloorR);
        floorGrad.addColorStop(0, 'rgba(15, 5, 30, 0.95)');
        floorGrad.addColorStop(0.5, 'rgba(20, 10, 40, 0.85)');
        floorGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.beginPath();
        ctx.arc(0, 0, safeFloorR, 0, Math.PI * 2);
        ctx.fillStyle = floorGrad;
        ctx.fill();

        if (state !== 'RISING' || progress > 0.5) {
            // 3b. Bagua Trigrams
            const trigrams = [
                [1, 1, 1], [1, 1, 0], [0, 1, 0], [1, 0, 0],
                [0, 0, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1]
            ];
            const baguaAlpha = state === 'BURNING' ? (1 - progress) : Math.min(1, (progress - 0.5) * 2);
            ctx.globalAlpha = baguaAlpha;
            const baguaR = floorR * 0.8;
            ctx.save();
            ctx.rotate(time * 0.0001);

            for (let i = 0; i < 8; i++) {
                const angle = (i / 8) * Math.PI * 2 - Math.PI / 2;
                const tx = Math.cos(angle) * baguaR;
                const ty = Math.sin(angle) * baguaR;
                ctx.save();
                ctx.translate(tx, ty);
                ctx.rotate(angle + Math.PI / 2);
                ctx.shadowBlur = 10;
                ctx.shadowColor = '#fbbf24';
                this.drawTrigram(ctx, trigrams[i], 50, '#fbbf24');
                ctx.restore();
            }
            ctx.restore();

            // 3c. Taiji
            ctx.save();
            ctx.rotate(-time * 0.0003);
            const taijiSize = floorR * 0.25;
            const PI2 = Math.PI * 2;
            ctx.beginPath();
            ctx.arc(0, 0, taijiSize, -Math.PI / 2, Math.PI / 2);
            ctx.arc(0, taijiSize / 2, taijiSize / 2, Math.PI / 2, -Math.PI / 2, true);
            ctx.arc(0, -taijiSize / 2, taijiSize / 2, Math.PI / 2, -Math.PI / 2, false);
            ctx.fillStyle = '#CCA340';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(0, 0, taijiSize, Math.PI / 2, -Math.PI / 2);
            ctx.arc(0, -taijiSize / 2, taijiSize / 2, -Math.PI / 2, Math.PI / 2, true);
            ctx.arc(0, taijiSize / 2, taijiSize / 2, -Math.PI / 2, Math.PI / 2, false);
            ctx.fillStyle = '#1a0a2e';
            ctx.fill();
            ctx.beginPath(); ctx.arc(0, -taijiSize / 2, taijiSize * 0.15, 0, PI2); ctx.fillStyle = '#1a0a2e'; ctx.fill();
            ctx.beginPath(); ctx.arc(0, taijiSize / 2, taijiSize * 0.15, 0, PI2); ctx.fillStyle = '#CCA340'; ctx.fill();
            ctx.restore();
            ctx.shadowBlur = 0;
            ctx.globalAlpha = 1;
        }

        // --- 3d. Detail: Interlocking Energy Arcs (Active Connection) ---
        if (state === 'ACTIVE') {
            const arcPulse = 0.05 + Math.sin(time * 0.005) * 0.05;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(250, 204, 21, ${arcPulse})`;
            ctx.lineWidth = 1;
            // Energy Meridians
            for (let i = 0; i < 16; i++) {
                const angle = (i / 16) * Math.PI * 2 + time * 0.0005;
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(angle) * floorR, Math.sin(angle) * floorR);
            }
            // Pulse Ring
            const ringPos = (time * 0.001) % 1;
            ctx.moveTo(floorR * ringPos, 0);
            ctx.arc(0, 0, floorR * ringPos, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.restore();

        // --- 4. Draw Particles ---
        renderList.forEach(item => {
            this.drawTalismanTrail(ctx, item, centerX, centerY, perspective);
            this.drawTalisman(ctx, item);
        });

        // --- 4b. Continuity Detail: Transition Spark ---
        if (state === 'RISING' && progress > 0.8) {
            ctx.save();
            ctx.translate(centerX, centerY);
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < 5; i++) {
                const py = -Math.random() * 800;
                const px = (Math.random() - 0.5) * 100;
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(px, py, 2, 20);
            }
            ctx.restore();
        }

        // --- 5. Celestial Pillar (Volumetric & Soft) ---
        if (state === 'ACTIVE') {
            ctx.save();
            ctx.translate(centerX, centerY);

            const beamH = 1200; // Taller to go off-screen

            // GLOBAL BLEND: ADDITIVE for "Energy" look
            ctx.globalCompositeOperation = 'lighter';

            // LAYER 1: The "Haze" (Improved: Ultra-soft Volumetric Glow)
            // Multi-stop gradient to eliminate harsh layering
            const hazeBaseW = 550 + Math.sin(time * 0.002) * 50;
            const hazeTopW = 200;
            const hazeGrad = ctx.createLinearGradient(0, 0, 0, -beamH);
            hazeGrad.addColorStop(0, 'rgba(88, 28, 135, 0.2)');   // Deep Purple base
            hazeGrad.addColorStop(0.2, 'rgba(120, 40, 180, 0.08)'); // Softer mid
            hazeGrad.addColorStop(0.5, 'rgba(212, 175, 55, 0.04)'); // Golden transition
            hazeGrad.addColorStop(0.8, 'rgba(212, 175, 55, 0.01)'); // Final fade
            hazeGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

            ctx.fillStyle = hazeGrad;
            ctx.beginPath();
            ctx.moveTo(-hazeBaseW / 2, 0);
            ctx.lineTo(-hazeTopW / 2, -beamH);
            ctx.lineTo(hazeTopW / 2, -beamH);
            ctx.lineTo(hazeBaseW / 2, 0);
            ctx.fill();

            // LAYER 2: The "Containment Field" (Tapered Cylinder)
            const pulse = Math.sin(time * 0.01) * 0.1 + 1;
            const mainBaseW = 140 * pulse;
            const mainTopW = 100 * pulse;
            const mainGrad = ctx.createLinearGradient(0, 0, 0, -beamH);
            mainGrad.addColorStop(0, 'rgba(251, 191, 36, 0.4)'); // Gold
            mainGrad.addColorStop(0.3, 'rgba(251, 191, 36, 0.1)');
            mainGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

            ctx.fillStyle = mainGrad;
            ctx.beginPath();
            ctx.moveTo(-mainBaseW / 2, 0);
            ctx.lineTo(-mainTopW / 2, -beamH);
            ctx.lineTo(mainTopW / 2, -beamH);
            ctx.lineTo(mainBaseW / 2, 0);
            ctx.fill();

            // LAYER 3: The "Holy Core" (Blinding white center - narrowed)
            const flicker = 0.8 + Math.random() * 0.2;
            const coreBaseW = 40 * flicker;
            const coreTopW = 10 * flicker;
            const coreGrad = ctx.createLinearGradient(0, 0, 0, -beamH);
            coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
            coreGrad.addColorStop(0.4, 'rgba(255, 255, 220, 0.4)');
            coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

            ctx.fillStyle = coreGrad;
            ctx.shadowBlur = 15;
            ctx.shadowColor = 'white';
            ctx.beginPath();
            ctx.moveTo(-coreBaseW / 2, 0);
            ctx.lineTo(-coreTopW / 2, -beamH);
            ctx.lineTo(coreTopW / 2, -beamH);
            ctx.lineTo(coreBaseW / 2, 0);
            ctx.fill();
            ctx.shadowBlur = 0;

            // LAYER 4: "Dragon Coils" (Spiraling Energy Ribbons)
            // Two sine waves phase shifted, creating a DNA-like helix
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            const coilCount = 60;
            const coilH = beamH / coilCount;

            // Spiral 1 (Gold - Yang)
            ctx.beginPath();
            for (let i = 0; i <= coilCount; i++) {
                const y = -i * coilH;
                const ratio = i / coilCount;
                // Taper radius as it goes up
                const radius = (70 * pulse) * (1 - ratio * 0.4);
                // Rotate over time
                const angle = (time * 0.004) + (i * 0.3);
                const x = Math.cos(angle) * radius;

                // Perspective Z-flattening simulation for helix
                // We fake it by just drawing the sine wave, but we modulate alpha for depth?
                // Visual style: clean ribbon
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = 'rgba(255, 215, 0, 0.4)';
            ctx.stroke();

            // Spiral 2 (Vermilion - Yin/Fire)
            ctx.lineWidth = 3;
            ctx.beginPath();
            for (let i = 0; i <= coilCount; i++) {
                const y = -i * coilH;
                const ratio = i / coilCount;
                const radius = (70 * pulse) * (1 - ratio * 0.4);
                const angle = (time * 0.004) + (i * 0.3) + Math.PI; // 180 deg offset
                const x = Math.cos(angle) * radius;

                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = 'rgba(255, 69, 0, 0.3)';
            ctx.stroke();

            // LAYER 5: "Mana Updraft" (Fast rising vertical lines/particles)
            // Simulates high-velocity energy flow
            for (let i = 0; i < 15; i++) {
                const speed = 1 + (i % 3);
                const t = (time * 0.001 * speed + i * 0.13) % 1;

                // Only draw in bottom 80% to fade out top
                if (t > 0.8) continue;

                const y = -t * beamH;
                const currentBeamW = mainBaseW * (1 - t) + mainTopW * t;
                const xOffset = (Math.sin(i * 123) * currentBeamW * 0.4); // Respect tapered width
                const h = 80 + Math.sin(i) * 50; // Variable length streak

                ctx.fillStyle = `rgba(255, 255, 255, ${0.4 * (1 - t)})`;
                ctx.fillRect(xOffset, y, 2, h);
            }

            // LAYER 6: Ground Impact (Enhanced Base Glow)
            ctx.save();
            ctx.scale(1, 0.3); // Flatten Y for perspective 
            const safeSplashR = Math.max(0.01, (180 * (0.9 + Math.random() * 0.2)) || 0);
            const splashGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, safeSplashR);
            splashGrad.addColorStop(0, 'rgba(255, 255, 255, 0.85)'); // Hot center
            splashGrad.addColorStop(0.2, 'rgba(251, 191, 36, 0.6)'); // Rich gold
            splashGrad.addColorStop(0.7, 'rgba(239, 68, 68, 0.1)');  // Crimson fade
            splashGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

            ctx.fillStyle = splashGrad;
            ctx.beginPath();
            ctx.arc(0, 0, safeSplashR, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-over';
            ctx.restore();
        }
    }



    // UV Coordinates for Atlas (4x4)
    private readonly UV_MAP = {
        PAPER_NEW: { x: 0, y: 0 },
        PAPER_AGED: { x: 0, y: 1 },
        PAPER_BURNT: { x: 0, y: 2 },
        ACCESSORY_JADE: { x: 0, y: 3 },
        ACCESSORY_BELL: { x: 1, y: 3 },
        ACCESSORY_COIN: { x: 2, y: 3 }
    };

    // [FIX] Dynamic frame size based on actual atlas dimensions (1024x1024 -> 256x256 cells)
    private get frameWidth() { return this.atlas ? this.atlas.naturalWidth / 4 : 64; }
    private get frameHeight() { return this.atlas ? this.atlas.naturalHeight / 4 : 64; }

    /**
     * Detail: Draws a faint "Qi Trail" behind the talisman to show motion direction.
     */
    private drawTalismanTrail(ctx: CanvasRenderingContext2D, item: any, centerX: number, centerY: number, perspective: number) {
        const { currentAngle, r, yOffset, scale } = item;
        const trailSteps = 3;
        const angleStep = 0.04;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        for (let i = 1; i <= trailSteps; i++) {
            const trailAngle = currentAngle - (angleStep * i);
            const tx = centerX + Math.cos(trailAngle) * r;
            const ty = centerY + (Math.sin(trailAngle) * r * perspective) - yOffset - 50;

            ctx.globalAlpha = 0.15 / i;
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.arc(tx, ty, 8 * scale, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    /**
     * Detail: Draws a 3D cylindrical energy enclosure (Arena) around the formation.
     * @param side 'BACK' (Z < 0) or 'FRONT' (Z > 0)
     */
    private drawArenaWalls(ctx: CanvasRenderingContext2D, centerX: number, centerY: number, r: number, h: number, perspective: number, side: 'BACK' | 'FRONT', opacity: number) {
        ctx.save();
        ctx.translate(centerX, centerY);

        const startRad = side === 'BACK' ? Math.PI : 0;
        const endRad = side === 'BACK' ? Math.PI * 2 : Math.PI;
        const steps = 30;
        const stepSize = (endRad - startRad) / steps;

        // Wall Gradient (Vertical Fade)
        const wallGrad = ctx.createLinearGradient(0, 0, 0, -h);
        const baseColor = 'rgba(251, 191, 36,'; // Golden theme
        wallGrad.addColorStop(0, `${baseColor} ${0.15 * opacity})`);
        wallGrad.addColorStop(0.5, `${baseColor} ${0.05 * opacity})`);
        wallGrad.addColorStop(1, `${baseColor} 0)`);

        ctx.fillStyle = wallGrad;
        ctx.globalCompositeOperation = 'lighter';

        // Draw segments to simulate Fresnel glow (thicker at edges)
        for (let i = 0; i < steps; i++) {
            const a1 = startRad + i * stepSize;
            const a2 = a1 + stepSize;

            // Fresnel factor: Higher opacity near the sides (perpendicular to camera)
            const viewAngle = (a1 + a2) / 2;
            const cosVal = Math.cos(viewAngle);
            const edgeFactor = Math.pow(Math.abs(cosVal), 1.5);

            ctx.globalAlpha = (0.1 + 0.4 * edgeFactor) * opacity;

            ctx.beginPath();
            // Bottom points
            ctx.moveTo(Math.cos(a1) * r, Math.sin(a1) * r * perspective);
            ctx.lineTo(Math.cos(a2) * r, Math.sin(a2) * r * perspective);
            // Top points
            ctx.lineTo(Math.cos(a2) * r, (Math.sin(a2) * r * perspective) - h);
            ctx.lineTo(Math.cos(a1) * r, (Math.sin(a1) * r * perspective) - h);
            ctx.fill();
        }

        // Rim Light (Top curve only for cleaner look)
        ctx.beginPath();
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.3 * opacity})`;
        ctx.lineWidth = 1;
        for (let i = 0; i <= steps; i++) {
            const a = startRad + i * stepSize;
            const px = Math.cos(a) * r;
            const py = (Math.sin(a) * r * perspective) - h;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.stroke();

        ctx.restore();
    }

    private drawVoidAtmosphere(ctx: CanvasRenderingContext2D, centerX: number, centerY: number, opacity: number, time: number) {
        ctx.save();

        // A. Cinematic Infinite Void (Multi-stop gradient for depth)
        const baseAlpha = opacity * 0.98;
        const voidGrad = ctx.createRadialGradient(centerX, centerY, 100, centerX, centerY, 2000);
        voidGrad.addColorStop(0, `rgba(15, 8, 35, ${baseAlpha})`); // Deepest Abyss near center
        voidGrad.addColorStop(0.3, `rgba(8, 4, 20, ${baseAlpha})`);  // Mid tone
        voidGrad.addColorStop(1, `rgba(0, 0, 0, ${opacity})`);        // Absolute black outer

        ctx.fillStyle = voidGrad;
        ctx.fillRect(centerX - 5000, centerY - 5000, 10000, 10000);

        // B. Dynamic Soft Vignette (Focuses the action)
        const vignette = ctx.createRadialGradient(centerX, centerY, 200, centerX, centerY, 1500);
        vignette.addColorStop(0, `rgba(0,0,0,0)`);
        vignette.addColorStop(0.5, `rgba(20, 10, 45, ${opacity * 0.3})`); // Subtle purple haze
        vignette.addColorStop(1, `rgba(0, 0, 0, ${opacity * 0.9})`);

        ctx.fillStyle = vignette;
        ctx.fillRect(centerX - 5000, centerY - 5000, 10000, 10000);

        // C. Ambient "Deep Space" Particles (Subtle Sparks)
        // Replaces simple runes with faint, drifting energy motes
        const particleCount = 20;
        for (let i = 0; i < particleCount; i++) {
            const seed = (i * 1234.567 + time * 0.05);
            const x = centerX + Math.cos(seed) * (800 + Math.sin(seed * 0.5) * 300);
            const y = centerY + Math.sin(seed) * (600 + Math.cos(seed * 0.3) * 200) * 0.6;

            const pSize = (Math.sin(seed * 2) * 0.5 + 0.5) * 2 + 1;
            ctx.globalAlpha = (Math.cos(seed * 3) * 0.5 + 0.5) * opacity * 0.3;
            ctx.fillStyle = i % 2 === 0 ? '#fbbf24' : '#8b5cf6';
            ctx.beginPath();
            ctx.arc(x, y, pSize, 0, Math.PI * 2);
            ctx.fill();
        }

        // D. Atmospheric Volumetric Fog (Rising Mists)
        const fogCount = 8;
        for (let j = 0; j < fogCount; j++) {
            const phase = (time * 0.3 + j * 0.8);
            const fogX = centerX + Math.cos(j * 45 + time * 0.1) * 700;
            const fogY = centerY + 300 + Math.sin(phase) * 100;
            const fogSize = 400 + Math.sin(j * 17) * 150;

            const fogGrad = ctx.createRadialGradient(fogX, fogY, 0, fogX, fogY, fogSize);
            fogGrad.addColorStop(0, `rgba(139, 92, 246, ${opacity * 0.07})`); // Soft violet
            fogGrad.addColorStop(0.6, `rgba(46, 16, 101, ${opacity * 0.02})`); // Deep indigo
            fogGrad.addColorStop(1, 'rgba(0,0,0,0)');

            ctx.fillStyle = fogGrad;
            ctx.beginPath();
            ctx.arc(fogX, fogY, fogSize, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    private drawTalisman(ctx: CanvasRenderingContext2D, item: any) {
        // [FIX] Procedural by default if no atlas, or if desired.
        const { p: particle, screenX, screenY, scale } = item; // 'p' is the particle in renderList
        const mat = particle.material;

        ctx.save();
        ctx.translate(screenX, screenY);

        // Target Size: Vertical Strip (32x64)
        const destW = 32 * scale;
        const destH = 64 * scale;

        // 0. Drop Shadow (Grounding)
        const shadowY = destH / 2 + 20 * scale;
        ctx.save();
        ctx.translate(0, shadowY);
        ctx.scale(1, 0.3);
        ctx.globalAlpha = 0.5 * (1 - (particle.state === 'BURNING' ? 1 : 0));
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath();
        ctx.arc(0, 0, 10 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.globalAlpha = 1.0;

        // Flutter & Breathing
        const localTime = this.time || 0;
        const wavePhase = (particle.id * 0.5);
        const breathing = Math.sin(localTime * 1.5 + wavePhase) * 4;

        ctx.save();
        ctx.translate(0, breathing);

        // 3D Rotation Effect
        const rotAngle = localTime * 1.0 + wavePhase;
        const tiltAngle = Math.sin(rotAngle) * 0.2;
        const renderScaleX = Math.cos(rotAngle);

        ctx.rotate(tiltAngle);
        ctx.scale(renderScaleX, 1.0);

        // --- RENDER CONTENT ---
        if (this.atlas) {
            // [ATLAS MODE]
            let uvX = 0, uvY = 0;
            switch (mat.textureId) {
                case 0: { const uv = this.UV_MAP.PAPER_NEW; uvX = uv.x; uvY = uv.y; break; }
                case 1: { const uv = this.UV_MAP.PAPER_AGED; uvX = uv.x; uvY = uv.y; break; }
                case 2: { const uv = this.UV_MAP.PAPER_BURNT; uvX = uv.x; uvY = uv.y; break; }
                default: { const uv = this.UV_MAP.PAPER_NEW; uvX = uv.x; uvY = uv.y; break; }
            }

            const srcW = 100; const srcH = 200;
            const offsetX = (this.frameWidth - srcW) / 2;
            const offsetY = (this.frameHeight - srcH) / 2;
            const uvSrcX = uvX * this.frameWidth + offsetX;
            const uvSrcY = uvY * this.frameHeight + offsetY;

            if (renderScaleX > 0) {
                drawSprite(ctx, this.atlas, uvSrcX, uvSrcY, srcW, srcH, -destW / 2, -destH / 2, destW, destH);
            } else {
                // Backface dark
                drawSprite(ctx, this.atlas, uvSrcX, uvSrcY, srcW, srcH, -destW / 2, -destH / 2, destW, destH);
                ctx.fillStyle = 'rgba(0,0,0,0.3)';
                ctx.fillRect(-destW / 2, -destH / 2, destW, destH);
            }

        } else {
            // [PROCEDURAL MODE]
            const tint = mat.tint || '#F5DEB3';

            // 1. Paper Base
            ctx.fillStyle = tint;
            if (renderScaleX < 0) ctx.fillStyle = '#D2B48C'; // Darker back

            ctx.beginPath();
            ctx.rect(-destW / 2, -destH / 2, destW, destH);
            ctx.fill();

            // Border
            ctx.strokeStyle = '#d4af37';
            ctx.lineWidth = 2;
            ctx.stroke();

            if (renderScaleX > 0) {
                // 2. Rune (Front Only)
                ctx.beginPath();
                ctx.moveTo(-destW * 0.2, -destH * 0.3);
                ctx.bezierCurveTo(destW * 0.5, -destH * 0.1, -destW * 0.5, destH * 0.1, destW * 0.2, destH * 0.3);
                ctx.strokeStyle = '#D32F2F'; // Cinnabar Red
                ctx.lineWidth = 3;
                ctx.stroke();

                // Top Dot
                ctx.fillStyle = '#D32F2F';
                ctx.beginPath(); ctx.arc(0, -destH * 0.35, 3, 0, Math.PI * 2); ctx.fill();

                // Bottom Character "Zen"
                ctx.font = `bold ${12 * scale}px serif`;
                ctx.textAlign = 'center';
                ctx.fillStyle = '#D32F2F';
                ctx.fillText('敕', 0, destH * 0.25);
            }
        }

        // Dynamic Lighting Overlay (Common)
        if (renderScaleX > 0) {
            const light = Math.sin(rotAngle + Math.PI / 4);
            if (light < 0) {
                ctx.fillStyle = `rgba(0,0,0,${Math.abs(light) * 0.3})`;
                ctx.fillRect(-destW / 2, -destH / 2, destW, destH);
            } else {
                ctx.fillStyle = `rgba(255,255,255,${light * 0.1})`; // Shine
                ctx.fillRect(-destW / 2, -destH / 2, destW, destH);
            }
        }

        // Accessories (Dangling)
        // Connected via Red String
        if (renderScaleX > 0 && Math.abs(renderScaleX) > 0.3) {
            ctx.save();
            // Attach point at bottom of talisman
            ctx.translate(0, destH / 2 - 5);
            // Reverse rotation to hang down + sway
            ctx.scale(1 / renderScaleX, 1);
            ctx.rotate(-tiltAngle);

            // Pendulum Physics
            const sway = Math.sin(localTime * 2 + wavePhase) * 5;
            ctx.rotate(sway * 0.05); // Very slight sway in radians

            // Draw String
            const stringLen = 10;
            const stringColor = mat.textureId === 1 ? '#8B4513' : '#B22222'; // Brown or Red

            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, stringLen);
            ctx.strokeStyle = stringColor;
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Draw Knot/Bead
            ctx.fillStyle = stringColor;
            ctx.beginPath();
            ctx.arc(0, stringLen, 1.5, 0, Math.PI * 2);
            ctx.fill();

            // Crop Accessories
            if (this.atlas) {
                let accUVX = 0, accUVY = 0;
                if (mat.specular > 0.5) { // Jade/Metal
                    if (particle.id % 2 === 0) { const uv = this.UV_MAP.ACCESSORY_JADE; accUVX = uv.x; accUVY = uv.y; }
                    else { const uv = this.UV_MAP.ACCESSORY_BELL; accUVX = uv.x; accUVY = uv.y; }
                } else {
                    const uv = this.UV_MAP.ACCESSORY_COIN; accUVX = uv.x; accUVY = uv.y;
                }

                const accSrcW = 100;
                const accSrcH = 100;
                const accOffsetX = (this.frameWidth - accSrcW) / 2;
                const accOffsetY = (this.frameHeight - accSrcH) / 2;

                const accSize = 12;

                drawSprite(
                    ctx,
                    this.atlas,
                    accUVX * this.frameWidth + accOffsetX,
                    accUVY * this.frameHeight + accOffsetY,
                    accSrcW,
                    accSrcH,
                    -accSize / 2, stringLen - 2, accSize, accSize
                );
            } else {
                // Procedural Accessory (Coin/Bead)
                const accSize = 8;
                ctx.fillStyle = mat.specular > 0.5 ? '#10B981' : '#F59E0B'; // Jade or Gold
                ctx.beginPath();
                ctx.arc(0, stringLen + accSize / 2, accSize / 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#FCD34D';
                ctx.stroke();
            }

            ctx.restore();
        }

        ctx.restore(); // Pop Breathing/Rotation
        ctx.restore(); // Pop Iso Position
    }
}

export const fiveElementRenderer = new FiveElementRenderer();
