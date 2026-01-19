
// Helper: Local implementation since renderUtils is missing
function drawSprite(ctx: CanvasRenderingContext2D, img: HTMLImageElement, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) {
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

// ------------------------------------------------------------------------
// 1. Shader & Material Definitions
// ------------------------------------------------------------------------
interface TalismanMaterial {
    textureId: number;
    tint: string;
    glowColor: string;
    specular: number;
}

// ------------------------------------------------------------------------
// 2. Particle System Definition
// ------------------------------------------------------------------------
interface TalismanParticle {
    id: number;
    x: number;
    y: number;
    z: number;
    baseY: number;
    swayPhase: number;
    rotationY: number;
    scale: number;
    material: TalismanMaterial;
    neighbors: number[];
}

export class FiveElementRenderer {
    private particles: TalismanParticle[] = [];
    private atlas: HTMLImageElement | null = null;
    private time: number = 0;

    private readonly RING_COUNT = 3;
    private readonly TALISMANS_PER_RING = [12, 24, 36];
    private readonly RING_RADIUS = [100, 200, 300];

    private readonly PALETTE = {
        EARTH_PAPER: ['#F5DEB3', '#D2B48C', '#C19A6B'],
        FIRE_INK: '#D32F2F',
        METAL_BELL: '#CD7F32',
        WOOD_JADE: '#2E8B57',
        WATER_QI: '#9370DB',
        INK_BLACK: '#0a0a0a',
        GOLD_PURE: '#fbbf24'
    };

    private beamCanvas: HTMLCanvasElement;
    private beamCtx: CanvasRenderingContext2D;

    constructor() {
        this.initformation();
        this.loadAssets('/assets/vfx/taoist/talisman_atlas.png');
        this.beamCanvas = document.createElement('canvas');
        this.beamCanvas.width = 600;
        this.beamCanvas.height = 1200;
        this.beamCtx = this.beamCanvas.getContext('2d')!;
    }

    private initformation() {
        let idCounter = 0;
        this.TALISMANS_PER_RING.forEach((count, ringIndex) => {
            const radius = this.RING_RADIUS[ringIndex];
            for (let i = 0; i < count; i++) {
                const angle = (i / count) * Math.PI * 2;
                this.particles.push({
                    id: idCounter++,
                    x: Math.cos(angle) * radius, y: 0, z: Math.sin(angle) * radius,
                    baseY: 0, swayPhase: (angle * 4),
                    rotationY: -angle, scale: 1.0,
                    material: {
                        textureId: Math.floor(Math.random() * 4),
                        tint: this.PALETTE.EARTH_PAPER[Math.floor(Math.random() * 3)],
                        glowColor: this.PALETTE.FIRE_INK,
                        specular: Math.random() > 0.7 ? 1.0 : 0.0
                    },
                    neighbors: []
                });
            }
        });
    }

    public loadAssets(atlasPath: string) {
        const img = new Image();
        img.src = atlasPath;
        img.onload = () => { this.atlas = img; };
    }

    private drawTrigram(ctx: CanvasRenderingContext2D, trigram: number[], size: number, color: string) {
        const lineH = size * 0.15; const gap = size * 0.1; const totalH = lineH * 3 + gap * 2;
        ctx.fillStyle = color; const startY = -totalH / 2;
        for (let i = 0; i < 3; i++) {
            const isYang = trigram[i] === 1; const y = startY + i * (lineH + gap);
            if (isYang) ctx.fillRect(-size / 2, y, size, lineH);
            else { const halfW = (size - gap) / 2; ctx.fillRect(-size / 2, y, halfW, lineH); ctx.fillRect(gap / 2, y, halfW, lineH); }
        }
    }

    public drawPreview(ctx: CanvasRenderingContext2D, dx: number, dy: number) {
        ctx.save(); ctx.translate(dx, dy); ctx.scale(1, 0.6);
        const time = Date.now() * 0.001; const R = 300;
        ctx.save(); ctx.rotate(time * 0.2); ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(250, 204, 21, 0.5)'; ctx.lineWidth = 2; ctx.setLineDash([20, 10]); ctx.stroke(); ctx.restore();
        const trigrams = [[1, 1, 1], [1, 1, 0], [0, 1, 0], [1, 0, 0], [0, 0, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1]];
        ctx.save(); const baguaR = R * 0.8; ctx.globalAlpha = 0.4;
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2 - Math.PI / 2;
            const tx = Math.cos(angle) * baguaR; const ty = Math.sin(angle) * baguaR;
            ctx.save(); ctx.translate(tx, ty); ctx.rotate(angle + Math.PI / 2); this.drawTrigram(ctx, trigrams[i], 40, '#fbbf24'); ctx.restore();
        }
        ctx.restore(); ctx.restore();
        ctx.save(); ctx.translate(dx, dy); const beamH = 800; const beamGrad = ctx.createLinearGradient(0, 0, 0, -beamH);
        beamGrad.addColorStop(0, 'rgba(250, 204, 21, 0.2)'); beamGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = beamGrad; ctx.fillRect(-40, -beamH, 80, beamH); ctx.restore();
    }

    public renderSpectacle(ctx: CanvasRenderingContext2D, entity: any, time: number) {
        this.time = time;
        if (this.particles.length === 0) this.initformation();

        const lifeTime = (Date.now() - (entity.creationTime || entity.createdAt || Date.now()));
        const DURATION_RISING = 1000;
        const DURATION_ACTIVE = 3300;
        let state = 'RISING'; let progress = 0;
        const easeOutBack = (x: number) => { const c1 = 1.2; const c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

        if (lifeTime < DURATION_RISING) { state = 'RISING'; progress = lifeTime / DURATION_RISING; }
        else if (lifeTime < DURATION_RISING + DURATION_ACTIVE) { state = 'ACTIVE'; progress = (lifeTime - DURATION_RISING) / DURATION_ACTIVE; }
        else { state = 'BURNING'; progress = (lifeTime - (DURATION_RISING + DURATION_ACTIVE)) / 800; }

        const animProgress = state === 'RISING' ? easeOutBack(progress) : progress;
        const centerX = entity.pos.x; const centerY = entity.pos.y;

        // [UPGRADE] Gilded Transmutation Logic
        // 0.0 -> 1.0 mapping across state changes
        let globalTransmutation = 0;
        if (state === 'RISING') globalTransmutation = 0;
        else if (state === 'ACTIVE') globalTransmutation = progress;
        else globalTransmutation = 1.0;

        // Fusion Logic (Internal Haze Expansion)
        const FUSION_START_T = 0.6;
        const fusionProgress = state === 'ACTIVE' && progress > FUSION_START_T
            ? (progress - FUSION_START_T) / (1 - FUSION_START_T)
            : (state === 'BURNING' ? 1 : 0);

        // --- 2. Calculate Particles ---
        const perspective = 0.6; const renderList: any[] = [];
        const RING_CONFIG = [{ r: 160, s: 2.5, dir: 1 }, { r: 280, s: 1.0, dir: -1 }, { r: 400, s: 0.5, dir: 1 }];

        let accumulatedRotation = 0;
        if (state === 'ACTIVE' || state === 'BURNING') {
            const activeT = (lifeTime - DURATION_RISING) / 1000;
            accumulatedRotation = 1.5 * activeT + 0.5 * 3.5 * activeT * activeT;
        } else {
            accumulatedRotation = (lifeTime / 1000) * 0.8;
        }

        this.particles.forEach(p => {
            const ringIdx = Math.floor(p.id / 36) % 3; const config = RING_CONFIG[ringIdx];
            const currentAngle = (p.id * (Math.PI / 18)) + (accumulatedRotation * config.s * config.dir);
            let r = config.r; let yOffset = 0;
            if (state === 'RISING') { r = r * animProgress; yOffset = (1 - animProgress) * 300; }
            else if (state === 'BURNING') { yOffset = -progress * 300; r += progress * 150; }
            else { yOffset = Math.sin(time * 0.002 + ringIdx) * 15; }
            const worldZ = Math.sin(currentAngle) * r;
            renderList.push({ p, screenX: centerX + Math.cos(currentAngle) * r, screenY: centerY + (worldZ * perspective) - yOffset - 50, depth: worldZ, scale: Math.max(0.1, (0.6 + ((worldZ + 400) / 1000)) * (state === 'BURNING' ? 1 - progress : 1)), currentAngle, r, yOffset });
        });
        renderList.sort((a, b) => a.depth - b.depth);

        // --- 1. Atmosphere ---
        const maxDim = 0.85; let currentDim = state === 'ACTIVE' ? maxDim : maxDim * progress;
        if (state === 'BURNING') currentDim = maxDim * (1 - progress);
        if (currentDim > 0.01) this.drawVoidAtmosphere(ctx, centerX, centerY, 800 * (state === 'RISING' ? progress : 1), currentDim, globalTransmutation);

        // --- 3. Depth-Splitted Rendering ---
        const floorR = 360 * (state === 'RISING' ? animProgress : 1);
        const arenaRadius = floorR * 1.35; const arenaH = 650 * (state === 'BURNING' ? 1 - progress : animProgress);
        const hazeBaseR = (400 + 150 * fusionProgress) * animProgress;
        const hazeTopR = (150 + 100 * fusionProgress) * animProgress;
        const hazeHeight = 1200;
        const arenaOpacity = state === 'ACTIVE' ? 1.0 : (state === 'RISING' ? progress : 1 - progress);
        const globalAlpha = arenaOpacity * currentDim;

        // A. BACK LAYERS
        if (globalAlpha > 0.05) {
            this.drawArenaWalls(ctx, centerX, centerY, arenaRadius, arenaH, perspective, 'BACK', globalAlpha, time, globalTransmutation);
            this.drawVolumetricHaze(ctx, centerX, centerY, hazeBaseR, hazeTopR, hazeHeight, perspective, 'BACK', globalAlpha, time, globalTransmutation);
        }

        // Ambient Qi
        this.drawAmbientQi(ctx, centerX, centerY, arenaRadius * 0.8, arenaH, perspective, globalAlpha, time, globalTransmutation);

        // B. FLOOR (Ink Pool)
        this.drawInkPool(ctx, centerX, centerY, floorR, perspective, state, progress, time, globalTransmutation);

        // C. FAR PARTICLES -> PILLAR -> NEAR PARTICLES
        renderList.forEach(item => { if (item.depth <= 0) { this.drawTalismanTrail(ctx, item, centerX, centerY, perspective); this.drawTalisman(ctx, item, state === 'BURNING' ? progress : 0); } });
        if (state === 'ACTIVE' || state === 'BURNING') { ctx.save(); ctx.translate(centerX, centerY); this.drawCelestialPillarCore(ctx, time, state === 'BURNING' ? progress : 0); ctx.restore(); }
        renderList.forEach(item => { if (item.depth > 0) { this.drawTalismanTrail(ctx, item, centerX, centerY, perspective); this.drawTalisman(ctx, item, state === 'BURNING' ? progress : 0); } });

        // D. FRONT LAYERS
        if (globalAlpha > 0.05) {
            this.drawVolumetricHaze(ctx, centerX, centerY, hazeBaseR, hazeTopR, hazeHeight, perspective, 'FRONT', globalAlpha, time, globalTransmutation);
            this.drawArenaWalls(ctx, centerX, centerY, arenaRadius, arenaH, perspective, 'FRONT', globalAlpha, time, globalTransmutation);
        }

        // Ripple Effect
        if (state === 'BURNING' && progress < 0.5) {
            ctx.save(); ctx.translate(centerX, centerY); ctx.scale(1, perspective);
            const rippleR = 400 + progress * 1000;
            ctx.beginPath(); ctx.arc(0, 0, rippleR, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 215, 0, ${(1 - progress * 2) * 0.3})`;
            ctx.lineWidth = 10; ctx.stroke(); ctx.restore();
        }
    }

    private drawInkPool(ctx: CanvasRenderingContext2D, centerX: number, centerY: number, r: number, perspective: number, state: string, progress: number, time: number, transmutation: number) {
        ctx.save(); ctx.translate(centerX, centerY); ctx.scale(1, perspective);
        const safeR = Math.max(0.1, r || 0);

        // [UPGRADE] Ink Ripples Logic
        ctx.save();
        const poolGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, safeR);
        const inkAlpha = 0.95 * (1 - transmutation * 0.8); // Ink fades as gold takes over
        poolGrad.addColorStop(0, `rgba(10, 5, 20, ${inkAlpha})`);
        poolGrad.addColorStop(0.6, `rgba(20, 10, 40, ${inkAlpha * 0.8})`);
        poolGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = poolGrad;
        ctx.beginPath(); ctx.arc(0, 0, safeR, 0, Math.PI * 2); ctx.fill();

        // Ripples in the ink
        if (state === 'RISING') {
            for (let i = 0; i < 3; i++) {
                const rippleProgress = (time * 0.001 + i * 0.3) % 1.0;
                const rippleR = safeR * rippleProgress;
                ctx.strokeStyle = `rgba(251, 191, 36, ${0.1 * (1 - rippleProgress)})`;
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(0, 0, rippleR, 0, Math.PI * 2); ctx.stroke();
            }
        }
        ctx.restore();

        // [UPGRADE] Gilded Transmutation (Liquid Gold)
        if (transmutation > 0.1) {
            const goldR = safeR * transmutation;
            const goldGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, goldR);
            goldGrad.addColorStop(0, `rgba(251, 191, 36, ${0.4 * transmutation})`);
            goldGrad.addColorStop(1, `rgba(180, 120, 30, 0)`);
            ctx.fillStyle = goldGrad;
            ctx.beginPath(); ctx.arc(0, 0, goldR, 0, Math.PI * 2); ctx.fill();
        }

        // Bagua & Taiji (Unified style)
        if (state !== 'RISING' || progress > 0.5) {
            const trigrams = [[1, 1, 1], [1, 1, 0], [0, 1, 0], [1, 0, 0], [0, 0, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1]];
            const baguaAlpha = state === 'BURNING' ? (1 - progress) : Math.min(1, (progress - 0.5) * 2);
            ctx.globalAlpha = baguaAlpha; const baguaR = r * 0.8;

            ctx.save(); ctx.rotate(time * 0.0001);
            for (let i = 0; i < 8; i++) {
                const angle = (i / 8) * Math.PI * 2 - Math.PI / 2; ctx.save(); ctx.translate(Math.cos(angle) * baguaR, Math.sin(angle) * baguaR); ctx.rotate(angle + Math.PI / 2);
                // Color shifts from gold to burning red during transmutation
                const trigramColor = transmutation > 0.5 ? '#f59e0b' : '#fbbf24';
                ctx.shadowBlur = 10 + transmutation * 20; ctx.shadowColor = trigramColor;
                this.drawTrigram(ctx, trigrams[i], 50, trigramColor); ctx.restore();
            }
            ctx.restore();

            ctx.save(); ctx.rotate(-time * 0.0003); const taijiSize = r * 0.25;
            const darkColor = transmutation > 0.5 ? '#2d1b4d' : '#1a0a2e';
            const lightColor = transmutation > 0.5 ? '#fcd34d' : '#CCA340';

            ctx.beginPath(); ctx.arc(0, 0, taijiSize, -Math.PI / 2, Math.PI / 2); ctx.arc(0, taijiSize / 2, taijiSize / 2, Math.PI / 2, -Math.PI / 2, true); ctx.arc(0, -taijiSize / 2, taijiSize / 2, Math.PI / 2, -Math.PI / 2, false); ctx.fillStyle = lightColor; ctx.fill();
            ctx.beginPath(); ctx.arc(0, 0, taijiSize, Math.PI / 2, -Math.PI / 2); ctx.arc(0, -taijiSize / 2, taijiSize / 2, -Math.PI / 2, Math.PI / 2, true); ctx.arc(0, taijiSize / 2, taijiSize / 2, -Math.PI / 2, Math.PI / 2, false); ctx.fillStyle = darkColor; ctx.fill();
            ctx.beginPath(); ctx.arc(0, -taijiSize / 2, taijiSize * 0.15, 0, Math.PI * 2); ctx.fillStyle = darkColor; ctx.fill();
            ctx.beginPath(); ctx.arc(0, taijiSize / 2, taijiSize * 0.15, 0, Math.PI * 2); ctx.fillStyle = lightColor; ctx.fill();
            ctx.restore();
        }
        ctx.restore();
    }

    private drawCelestialPillarCore(ctx: CanvasRenderingContext2D, time: number, burnProgress: number) {
        const beamH = 1200 * (1 - burnProgress); if (beamH < 10) return;
        ctx.globalCompositeOperation = 'lighter';
        const pulse = Math.sin(time * 0.01) * 0.1 + 1; const mainBaseW = 140 * pulse; const mainTopW = 100 * pulse;
        const mainGrad = ctx.createLinearGradient(0, 0, 0, -beamH); mainGrad.addColorStop(0, 'rgba(251, 191, 36, 0.4)'); mainGrad.addColorStop(0.3, 'rgba(251, 191, 36, 0.1)'); mainGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = mainGrad; ctx.beginPath(); ctx.moveTo(-mainBaseW / 2, 0); ctx.lineTo(-mainTopW / 2, -beamH); ctx.lineTo(mainTopW / 2, -beamH); ctx.lineTo(mainBaseW / 2, 0); ctx.fill();
        const flicker = 0.8 + Math.random() * 0.2; const coreBaseW = 40 * flicker; const coreTopW = 10 * flicker;
        const coreGrad = ctx.createLinearGradient(0, 0, 0, -beamH); coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0.9)'); coreGrad.addColorStop(0.4, 'rgba(255, 255, 220, 0.4)'); coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = coreGrad; ctx.shadowBlur = 15; ctx.shadowColor = 'white'; ctx.beginPath(); ctx.moveTo(-coreBaseW / 2, 0); ctx.lineTo(-coreTopW / 2, -beamH); ctx.lineTo(coreTopW / 2, -beamH); ctx.lineTo(coreBaseW / 2, 0); ctx.fill(); ctx.shadowBlur = 0;
        ctx.lineWidth = 4; ctx.lineCap = 'round'; const coilCount = 40; const coilH = beamH / coilCount;
        ctx.beginPath(); for (let i = 0; i <= coilCount; i++) { const y = -i * coilH; const radius = (70 * pulse) * (1 - (i / coilCount) * 0.4); const x = Math.cos((time * 0.004) + (i * 0.3)) * radius; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.strokeStyle = 'rgba(255, 215, 0, 0.4)'; ctx.stroke();
        ctx.beginPath(); for (let i = 0; i <= coilCount; i++) { const y = -i * coilH; const radius = (70 * pulse) * (1 - (i / coilCount) * 0.4); const x = Math.cos((time * 0.004) + (i * 0.3) + Math.PI) * radius; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.strokeStyle = 'rgba(255, 69, 0, 0.3)'; ctx.stroke();
        ctx.save(); ctx.scale(1, 0.3); const splashR = 180 * (0.9 + Math.random() * 0.2) * (1 - burnProgress); const splashGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(0.1, splashR)); splashGrad.addColorStop(0, 'rgba(255, 255, 255, 0.9)'); splashGrad.addColorStop(0.3, 'rgba(251, 191, 36, 0.7)'); splashGrad.addColorStop(0.7, 'rgba(239, 68, 68, 0.2)'); splashGrad.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = splashGrad; ctx.beginPath(); ctx.arc(0, 0, splashR, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.globalCompositeOperation = 'source-over';
    }

    private drawVolumetricHaze(ctx: CanvasRenderingContext2D, centerX: number, centerY: number, baseR: number, topR: number, h: number, perspective: number, side: 'BACK' | 'FRONT', opacity: number, time: number, transmutation: number) {
        ctx.save(); ctx.translate(centerX, centerY);
        const startRad = side === 'BACK' ? Math.PI : 0; const endRad = side === 'BACK' ? Math.PI * 2 : Math.PI;
        const steps = 30; const stepSize = (endRad - startRad) / steps;
        ctx.globalCompositeOperation = 'lighter';

        for (let j = 0; j < 2; j++) {
            const layerOffset = j * 20; const hazeGrad = ctx.createLinearGradient(0, 0, 0, -h);
            const rVal = j === 0 ? 88 + transmutation * 167 : 139 + transmutation * 117; // Shift to gold
            const gVal = j === 0 ? 28 + transmutation * 163 : 92 + transmutation * 99;
            const bVal = j === 0 ? 135 - transmutation * 135 : 246 - transmutation * 246;
            const tint = `rgba(${rVal}, ${gVal}, ${bVal},`;
            hazeGrad.addColorStop(0, `${tint} ${0.5 + transmutation * 0.3})`); hazeGrad.addColorStop(0.4, `${tint} 0.2)`); hazeGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = hazeGrad;

            for (let i = 0; i < steps; i++) {
                const a1 = startRad + i * stepSize; const a2 = a1 + stepSize; const midA = (a1 + a2) / 2;
                const edgeFactor = Math.pow(Math.abs(Math.cos(midA)), 1.2);
                const waver = Math.sin(time * 0.003 + i * 0.4) * 15;
                const r1 = baseR + layerOffset + waver;
                const r2 = topR + layerOffset + waver * 0.5;
                const hWaver = h + Math.cos(time * 0.002 + i * 0.3) * 30;
                ctx.globalAlpha = (0.05 + 0.35 * edgeFactor) * opacity;
                ctx.beginPath(); ctx.moveTo(Math.cos(a1) * r1, Math.sin(a1) * r1 * perspective); ctx.lineTo(Math.cos(a2) * r1, Math.sin(a2) * r1 * perspective); ctx.lineTo(Math.cos(a2) * r2, (Math.sin(a2) * r2 * perspective) - hWaver); ctx.lineTo(Math.cos(a1) * r2, (Math.sin(a1) * r2 * perspective) - hWaver); ctx.fill();
            }
        }
        ctx.restore();
    }

    private drawArenaWalls(ctx: CanvasRenderingContext2D, centerX: number, centerY: number, r: number, h: number, perspective: number, side: 'BACK' | 'FRONT', opacity: number, time: number, transmutation: number) {
        ctx.save(); ctx.translate(centerX, centerY);
        const startRad = side === 'BACK' ? Math.PI : 0; const endRad = side === 'BACK' ? Math.PI * 2 : Math.PI; const steps = 60; const stepSize = (endRad - startRad) / steps;
        ctx.globalCompositeOperation = 'lighter';

        // [UPGRADE] Calligraphic Brush-Stroke Rendering
        for (let j = 0; j < 2; j++) {
            const wallGrad = ctx.createLinearGradient(0, 0, 0, -h);
            const rVal = 251 * transmutation + 15 * (1 - transmutation); // Shift from dark ink to gold
            const gVal = 191 * transmutation + 8 * (1 - transmutation);
            const bVal = 36 * transmutation + 35 * (1 - transmutation);

            wallGrad.addColorStop(0, `rgba(${rVal}, ${gVal}, ${bVal}, ${0.3 * opacity})`);
            wallGrad.addColorStop(0.5, `rgba(${rVal}, ${gVal}, ${bVal}, ${0.1 * opacity})`);
            wallGrad.addColorStop(1, `rgba(${rVal}, ${gVal}, ${bVal}, 0)`);
            ctx.fillStyle = wallGrad;

            for (let i = 0; i < steps; i++) {
                const a1 = startRad + i * stepSize; const a2 = a1 + stepSize;
                const midA = (a1 + a2) / 2;
                const edgeFactor = Math.pow(Math.abs(Math.cos(midA)), 1.5);

                // [UPGRADE] Brush Stroke Noise (Calligraphic edges)
                const brushDistort = Math.sin(i * 1.2 + time * 0.001) * 10;
                const strokeH = h * (0.8 + Math.sin(i * 2.5) * 0.2); // Variable height strokes

                const waverR = Math.cos(time * 0.001 + i * 0.5) * 15 * (1 - transmutation);
                const rWaver = r + waverR + brushDistort;

                const grain = (Math.sin(time * 0.01 + i * 1.5) * 0.1 + 0.95);
                ctx.globalAlpha = (0.2 + 0.6 * edgeFactor * grain) * opacity;

                ctx.beginPath();
                ctx.moveTo(Math.cos(a1) * rWaver, Math.sin(a1) * rWaver * perspective);
                ctx.lineTo(Math.cos(a2) * rWaver, Math.sin(a2) * rWaver * perspective);
                ctx.lineTo(Math.cos(a2) * rWaver, (Math.sin(a2) * rWaver * perspective) - strokeH);
                ctx.lineTo(Math.cos(a1) * rWaver, (Math.sin(a1) * rWaver * perspective) - strokeH);
                ctx.fill();

                // HDR Highlight
                if (edgeFactor > 0.9) {
                    ctx.globalAlpha = (edgeFactor - 0.9) * 5 * opacity * transmutation;
                    ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.fillStyle = wallGrad;
                }
            }
        }

        // Golden Silk Fusion
        if (transmutation > 0.5) {
            const fusion = (transmutation - 0.5) * 2;
            ctx.lineWidth = 1; ctx.strokeStyle = `rgba(251, 191, 36, ${0.4 * fusion * opacity})`;
            for (let i = 0; i < 15; i++) {
                const angle = startRad + (i / 15) * (endRad - startRad); const px = Math.cos(angle) * r; const py = Math.sin(angle) * r * perspective;
                ctx.beginPath(); ctx.moveTo(px, py); ctx.bezierCurveTo(px * 0.8, py - h / 3, px * 1.2, py - h * 0.6, px * 0.5, py - h); ctx.stroke();
            }
        }

        ctx.restore();
    }

    private drawAmbientQi(ctx: CanvasRenderingContext2D, centerX: number, centerY: number, r: number, h: number, perspective: number, opacity: number, time: number, transmutation: number) {
        ctx.save(); ctx.translate(centerX, centerY); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 60; i++) {
            const seed = (i * 23.45 + time * 0.0005);
            const dist = r * (0.2 + 0.8 * Math.abs(Math.sin(seed * 0.2)));
            const angle = seed * 3.14 + (i * 0.1);
            const px = Math.cos(angle) * dist;
            const py = Math.sin(angle) * dist * perspective;
            const yOff = -(i * 123.45 + time * 0.1) % (h * 1.5);

            const flicker = Math.sin(time * 0.01 + i) * 0.5 + 0.5;
            ctx.globalAlpha = 0.15 * flicker * opacity;
            // Shift from ink droplets to golden embers
            ctx.fillStyle = transmutation > 0.5 ? (i % 2 === 0 ? '#fbbf24' : '#ffffff') : (i % 2 === 0 ? '#1a0a2e' : '#331a4d');
            ctx.beginPath(); ctx.arc(px, py + yOff, transmutation > 0.5 ? 1.5 : 2.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    private drawVoidAtmosphere(ctx: CanvasRenderingContext2D, centerX: number, centerY: number, opacity: number, time: number, transmutation: number) {
        ctx.save();
        const baseAlpha = opacity * 0.98;
        // Background shifts to deeper void
        const voidGrad = ctx.createRadialGradient(centerX, centerY, 100, centerX, centerY, 2000);
        const r1 = 15 * (1 - transmutation); const g1 = 8 * (1 - transmutation); const b1 = 35 * (1 - transmutation);
        voidGrad.addColorStop(0, `rgba(${r1 + 15}, ${g1 + 15}, ${b1 + 20}, ${baseAlpha})`);
        voidGrad.addColorStop(0.3, `rgba(${r1}, ${g1}, ${b1}, ${baseAlpha})`);
        voidGrad.addColorStop(1, `rgba(0, 0, 0, ${opacity})`);
        ctx.fillStyle = voidGrad; ctx.fillRect(centerX - 5000, centerY - 5000, 10000, 10000);

        // Vignette with ink wisps
        for (let i = 0; i < 10; i++) {
            const seed = time * 0.0002 + i;
            const x = centerX + Math.cos(seed * 1.5) * 600;
            const y = centerY + Math.sin(seed * 2.1) * 400;
            const inkGrad = ctx.createRadialGradient(x, y, 0, x, y, 400);
            inkGrad.addColorStop(0, `rgba(5, 2, 12, ${0.2 * opacity * (1 - transmutation)})`);
            inkGrad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = inkGrad; ctx.fillRect(x - 400, y - 400, 800, 800);
        }
        ctx.restore();
    }

    private drawTalisman(ctx: CanvasRenderingContext2D, item: any, burn: number) {
        const { p: particle, screenX, screenY, scale } = item; const mat = particle.material;
        if (burn > 0.8) return;
        ctx.save(); ctx.translate(screenX, screenY); const destW = 32 * scale; const destH = 64 * scale;
        const localTime = this.time || 0; const breathing = Math.sin(localTime * 1.5 + (particle.id * 0.5)) * 4;
        ctx.save(); ctx.translate(0, breathing); const rotAngle = localTime * 1.0 + (particle.id * 0.5); const renderScaleX = Math.cos(rotAngle);
        ctx.rotate(Math.sin(rotAngle) * 0.2); ctx.scale(renderScaleX, 1.0);
        if (burn > 0.1) { ctx.globalAlpha = 1 - (burn - 0.1) / 0.9; ctx.translate((Math.random() - 0.5) * burn * 50, -burn * 200); ctx.rotate(burn * 5); }
        if (this.atlas) {
            let uvX = 0, uvY = 1; if (mat.textureId === 1) uvY = 1; else if (mat.textureId === 2) uvY = 2;
            drawSprite(ctx, this.atlas, uvX * this.frameWidth + (this.frameWidth - 100) / 2, uvY * this.frameHeight + (this.frameHeight - 200) / 2, 100, 200, -destW / 2, -destH / 2, destW, destH);
            if (renderScaleX < 0) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(-destW / 2, -destH / 2, destW, destH); }
        } else {
            ctx.fillStyle = renderScaleX > 0 ? mat.tint : '#D2B48C'; ctx.beginPath(); ctx.rect(-destW / 2, -destH / 2, destW, destH); ctx.fill(); ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 2; ctx.stroke();
            if (renderScaleX > 0) { ctx.beginPath(); ctx.moveTo(-destW * 0.2, -destH * 0.3); ctx.bezierCurveTo(destW * 0.5, -destH * 0.1, -destW * 0.5, destH * 0.1, destW * 0.2, destH * 0.3); ctx.strokeStyle = '#D32F2F'; ctx.lineWidth = 3; ctx.stroke(); ctx.font = `bold ${12 * scale}px serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#D32F2F'; ctx.fillText('敕', 0, destH * 0.25); }
        }
        ctx.restore(); ctx.restore();
    }
    private drawTalismanTrail(ctx: CanvasRenderingContext2D, item: any, centerX: number, centerY: number, perspective: number) {
        const { currentAngle, r, yOffset, scale } = item; ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 1; i <= 3; i++) {
            const trailAngle = currentAngle - (0.04 * i); const tx = centerX + Math.cos(trailAngle) * r; const ty = centerY + (Math.sin(trailAngle) * r * perspective) - yOffset - 50;
            ctx.globalAlpha = 0.1 / i; ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(tx, ty, 6 * scale, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }
    private get frameWidth() { return this.atlas ? this.atlas.naturalWidth / 4 : 256; }
    private get frameHeight() { return this.atlas ? this.atlas.naturalHeight / 4 : 256; }
}

export const fiveElementRenderer = new FiveElementRenderer();
