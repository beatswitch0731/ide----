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

    constructor() {
        this.initformation();
        // [FIX] Autoload assets on instantiation
        this.loadAssets('/assets/vfx/taoist/talisman_atlas.png');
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
                const py = (Math.random() - 0.5) * 40; // Height variation

                // Material Randomization (The "Five Element" logic)
                const variant = Math.floor(Math.random() * this.PALETTE.EARTH_PAPER.length);
                const tint = this.PALETTE.EARTH_PAPER[variant];

                this.particles.push({
                    id: idCounter++,
                    x: px,
                    y: py,
                    z: pz,
                    baseY: py,
                    swayPhase: Math.random() * Math.PI * 2,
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
     * Renders the Grand Spectacle of "Wan Fu Chao Zong"
     * @param ctx 2D Context
     * @param entity The controller entity (projectile)
     * @param time Global time
     */
    public renderSpectacle(ctx: CanvasRenderingContext2D, entity: any, time: number) {
        // [FIX] Do not return early if atlas missing. Allow fallback visuals.
        // if (!this.atlas) return; 

        // [FIX] Lazy Init if particles are missing (HMR Safety)
        if (this.particles.length === 0) {
            console.warn('[FiveElementRenderer] Particles empty! Re-initializing...');
            this.initformation();
        }

        const lifeTime = (Date.now() - (entity.creationTime || entity.createdAt || Date.now()));
        const DURATION_RISING = 1000;
        const DURATION_ACTIVE = 3000; // 3s Channelling
        const TOTAL_DURATION = 4500;

        let state = 'RISING';
        let progress = 0;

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

        const centerX = entity.pos.x;
        const centerY = entity.pos.y;

        // 1. Atmosphere (Dimming)
        // ----------------------------------------------------
        const maxDim = 0.5; // [FIX] reduced from 0.7 for visibility
        let currentDim = 0;
        if (state === 'RISING') currentDim = progress * maxDim;
        else if (state === 'ACTIVE') currentDim = maxDim;
        else currentDim = maxDim * (1 - progress);

        ctx.save();
        ctx.fillStyle = `rgba(15, 5, 20, ${currentDim})`; // Deep Purple-Black
        // Fullscreen rect (assuming camera transform active, need to inverse or draw huge rect)
        ctx.fillRect(centerX - 1000, centerY - 1000, 2000, 2000);

        // 2. Floor Array (Bagua Projection)
        // ----------------------------------------------------
        // Spin slowly, expand during rising
        const scale = state === 'RISING' ? progress : 1.0;
        const baguaRot = time * 0.2;

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.scale(1, 0.5); // Isometric flat
        ctx.rotate(baguaRot);
        ctx.globalAlpha = 0.8; // Increased visibility
        const radius = 250 * scale;

        // Draw Trigrams (Bagua)
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';

        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const trigramX = Math.cos(angle) * radius;
            const trigramY = Math.sin(angle) * radius;

            ctx.save();
            ctx.translate(trigramX, trigramY);
            ctx.rotate(angle + Math.PI / 2); // Face center

            // Draw Trigram Lines (3 rows)
            // Simplified representation: Just solid/broken lines based on index to look cool
            // Real Bagua has specific order, but visual effect is priority
            const isBroken = (row: number) => (i + row) % 2 === 0; // Fake pattern

            ctx.strokeStyle = '#FCD34D'; // Gold
            const w = 40;
            const gap = 10;

            for (let row = 0; row < 3; row++) {
                const yOff = (row - 1) * gap;
                if (isBroken(row)) {
                    // Broken line
                    ctx.beginPath();
                    ctx.moveTo(-w / 2, yOff);
                    ctx.lineTo(-5, yOff);
                    ctx.moveTo(5, yOff);
                    ctx.lineTo(w / 2, yOff);
                    ctx.stroke();
                } else {
                    // Solid line
                    ctx.beginPath();
                    ctx.moveTo(-w / 2, yOff);
                    ctx.lineTo(w / 2, yOff);
                    ctx.stroke();
                }
            }
            ctx.restore();
        }

        // Inner Taiji / Ring
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.85, 0, Math.PI * 2);
        ctx.stroke();

        // Connect vertices for the "Octagon" base
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = '#78350f'; // Darker filling
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();


        // 3. Render Particles (The Talismans)
        // ----------------------------------------------------
        // Sort particles
        const projected = this.particles.map(p => {
            // Logic per state
            let logicY = p.baseY; // Target Height
            let logicRadiusMult = 1.0;

            if (state === 'RISING') {
                // Rise from ground (Y=0) to TargetY
                logicY = p.baseY * Math.pow(progress, 0.5); // Ease out
                logicRadiusMult = 2.0 - progress; // Contract from wide
            } else if (state === 'BURNING') {
                logicY = p.baseY - progress * 50; // Fly up slightly
            }

            // Formation Rotation
            const rotSpeed = state === 'ACTIVE' ? 2.0 : 0.5;
            const currentAngle = Math.atan2(p.z, p.x) + time * rotSpeed;
            const baseRadius = Math.sqrt(p.x * p.x + p.z * p.z);
            const radiusVal = baseRadius * logicRadiusMult;

            const worldX = Math.cos(currentAngle) * radiusVal;
            const worldZ = Math.sin(currentAngle) * radiusVal;

            // Iso Projection
            const isoX = centerX + worldX;
            const isoY = centerY + worldZ * 0.5 + logicY;
            const depth = worldZ;

            return { particle: p, isoX, isoY, depth, state, progress };
        });

        projected.sort((a, b) => a.depth - b.depth);

        // DEBUG: detailed logging once per second
        if (Math.random() < 0.01) {
            console.log(`[FiveElementRenderer] Render Stats: Particles=${projected.length}, State=${state}, Atlas=${this.atlas.naturalWidth}x${this.atlas.naturalHeight}`);
        }

        projected.forEach(item => {
            if (state === 'BURNING' && Math.random() < item.progress) return; // Dissolve effect
            this.drawTalisman(ctx, item); // [FIX] Pass ctx
        });

        // 4. Central Beam (The "Destruction")
        // ----------------------------------------------------
        if (state === 'ACTIVE') {
            // Beam Width fluctuates
            const beamWidth = 80 + Math.sin(time * 20) * 20;
            const beamAlpha = 0.8 + Math.sin(time * 10) * 0.2;

            ctx.save();
            ctx.translate(centerX, centerY);
            ctx.globalCompositeOperation = 'lighter';

            // Core White
            ctx.fillStyle = `rgba(255, 255, 255, ${beamAlpha})`;
            ctx.fillRect(-beamWidth / 2, -1000, beamWidth, 1000); // Shoot up to sky (or down)

            // Edge Gold
            const grad = ctx.createLinearGradient(-beamWidth, 0, beamWidth, 0);
            grad.addColorStop(0, 'rgba(245, 158, 11, 0)');
            grad.addColorStop(0.2, 'rgba(245, 158, 11, 0.6)');
            grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.9)');
            grad.addColorStop(0.8, 'rgba(245, 158, 11, 0.6)');
            grad.addColorStop(1, 'rgba(245, 158, 11, 0)');

            ctx.fillStyle = grad;
            ctx.fillRect(-beamWidth, -1000, beamWidth * 2, 1000);

            // Ground Shockwave circles
            ctx.scale(1, 0.5);
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 5;
            const shockR = (time * 500) % 300;
            ctx.beginPath(); ctx.arc(0, 0, shockR, 0, Math.PI * 2); ctx.stroke();

            ctx.restore();
        }

        ctx.restore();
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

    private drawTalisman(ctx: CanvasRenderingContext2D, item: any) {
        if (!this.atlas) return;
        const { particle, isoX, isoY, flutter } = item;

        ctx.save();
        ctx.translate(isoX, isoY);

        // Target Size: Vertical Strip (Scaled Down)
        const destW = 32;
        const destH = 64;

        // 0. Drop Shadow (Grounding)
        // Draw shadow first (behind/below everything)
        // Isometric shadow: flattened ellipse on the ground
        const shadowY = destH / 2 + 30; // Approx distance to ground
        ctx.save();
        ctx.translate(0, shadowY);
        ctx.scale(1, 0.3); // Flatten to circle->ellipse
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2); // Smaller shadow
        ctx.fill();
        ctx.restore();

        // Flutter & Breathing (Harmonized)
        // Make phase depend on position (approx via ID) to create a wave ring effect
        const localTime = this.time || 0;
        const wavePhase = (particle.id * 0.5); // Organized wave

        // Breathing: Vertical gentle bobbing
        const breathing = Math.sin(localTime * 1.5 + wavePhase) * 4;

        ctx.save();
        ctx.translate(0, breathing); // Apply levitation

        // 3D Rotation Effect (Simulated)
        // Slower, more majestic rotation
        const rotAngle = localTime * 1.0 + wavePhase;

        // Z-axis tilt (Face tilt): Reduced amplitude for stability
        const facingAngle = Math.sin(rotAngle) * 0.2; // -0.2 to 0.2 rad (Subtle)

        ctx.rotate(facingAngle);

        // Y-axis rotation (Perspective turn)
        const turnAngle = Math.sin(rotAngle * 0.5);
        const renderScaleX = Math.cos(turnAngle);

        ctx.scale(Math.abs(renderScaleX), 1.0);

        // 1. Draw Paper Body
        // Determine Texture Row based on material or state
        let uvY = this.UV_MAP.PAPER_NEW.y;
        if (particle.material.textureId === 1) uvY = this.UV_MAP.PAPER_AGED.y;

        // Determine Column (Variation) - simple logic for now, Random column 0-3
        let uvX = particle.id % 4; // Deterministic variation

        // [FIX] Precise Cropping (100x200)
        const srcW = 100;
        const srcH = 200;
        const srcOffsetX = (this.frameWidth - srcW) / 2;
        const srcOffsetY = (this.frameHeight - srcH) / 2;

        try {
            // Draw the Paper Sprite
            drawSprite(
                ctx,
                this.atlas,
                uvX * this.frameWidth + srcOffsetX,
                uvY * this.frameHeight + srcOffsetY,
                srcW,
                srcH,
                -destW / 2,
                -destH / 2,
                destW,
                destH
            );
        } catch (e) { }

        // Dynamic Lighting (Shadows ONLY)
        const lightIntensity = turnAngle;

        if (lightIntensity < 0) {
            // Shadow side
            ctx.fillStyle = 'black';
            ctx.globalAlpha = Math.abs(lightIntensity) * 0.4;
            ctx.globalCompositeOperation = 'source-atop';
            ctx.fillRect(-destW / 2, -destH / 2, destW, destH);
        }

        // Reset Alpha/Composite
        ctx.globalAlpha = 1.0;
        ctx.globalCompositeOperation = 'source-over';

        // 2. Tint Overlay (Simple)
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = particle.material.tint;
        ctx.globalAlpha = 0.2;
        ctx.fillRect(-destW / 2, -destH / 2, destW, destH);

        // 3. Cinnabar Glow
        if (Math.random() > 0.3) {
            ctx.fillStyle = particle.material.glowColor;
            ctx.globalAlpha = 0.15;
            ctx.fillRect(-destW / 2, -destH / 2, destW, destH);
        }

        // Reset Composition
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1.0;
        ctx.shadowBlur = 0;

        // 4. Draw Accessories (Metal/Wood)
        if (particle.material.specular > 0.5) {
            const accessoryType = particle.id % 3; // 0: Jade, 1: Bell, 2: Coin

            let accUVX = 0;
            let accUVY = 3; // Row 4
            let stringColor = '#b45309'; // Default brown rope

            if (accessoryType === 0) {
                accUVX = this.UV_MAP.ACCESSORY_JADE.x;
                stringColor = '#ef4444'; // Red string for Jade
            }
            if (accessoryType === 1) accUVX = this.UV_MAP.ACCESSORY_BELL.x;
            if (accessoryType === 2) accUVX = this.UV_MAP.ACCESSORY_COIN.x;

            // Physics for accessory (Dampened)
            const accSway = Math.sin(localTime * 2 + wavePhase) * 5; // Reduced sway

            ctx.save();
            ctx.translate(0, destH / 2 - 2);

            ctx.rotate(accSway * 0.05);

            // Draw Connecting String
            const stringLen = 10; // Shorter string for smaller scale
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
            const accSrcW = 100;
            const accSrcH = 100;
            const accOffsetX = (this.frameWidth - accSrcW) / 2;
            const accOffsetY = (this.frameHeight - accSrcH) / 2;

            drawSprite(
                ctx,
                this.atlas,
                accUVX * this.frameWidth + accOffsetX,
                accUVY * this.frameHeight + accOffsetY,
                accSrcW,
                accSrcH,
                -10, stringLen - 3, 20, 20 // Smaller accessory
            );

            ctx.restore();
        }

        ctx.restore(); // Pop Breathing/Rotation
        ctx.restore(); // Pop Iso Position
    }
}

export const fiveElementRenderer = new FiveElementRenderer();
