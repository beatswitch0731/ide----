
import { AssetManager } from '@/services/AssetManager';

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
    ringIndex: number;
    baseAngle: number;
    x: number;
    y: number;
    z: number;
    swayPhase: number;
    rotationY: number;
    scale: number;
    material: TalismanMaterial;
}

interface ScriptureParticle {
    x: number;
    y: number;
    char: string;
    opacity: number;
    speed: number;
    size: number;
}

interface VoidSparkle {
    x: number;
    y: number;
    size: number;
    phase: number;
    speed: number;
}

interface QiMote {
    x: number;
    y: number;
    size: number;
    speedY: number;
    opacity: number;
    phase: number;
}

export class FiveElementRenderer {
    private particles: TalismanParticle[] = [];
    private scriptures: ScriptureParticle[] = [];
    private sparkles: VoidSparkle[] = [];
    private qiMotes: QiMote[] = [];
    private atlas: HTMLImageElement | null = null;
    private time: number = 0;

    private readonly TALISMANS_PER_RING = [12, 24, 36];
    private readonly PALETTE = {
        PAPER: ['#F5DEB3', '#D2B48C', '#C19A6B'],
        VERMILION: '#D32F2F',
        GOLD: {
            LIGHT: '#FCD34D', // Amber 300
            BASE: '#F59E0B',  // Amber 500
            DARK: '#B45309',  // Amber 700
            GLOW: 'rgba(251, 191, 36, 1.0)' // Amber 400
        },
        VOID: {
            DEEP: '#0F051E',
            MID: '#2E1065',
            LIGHT: '#7C3AED'
        },
        PURE_WHITE: '#FFFFFF'
    };

    constructor() {
        this.initformation();
        // AssetManager handles loading
        this.loadAssets();
        this.initSparkles();
        this.initQiMotes();
    }

    private initformation() {
        this.particles = [];
        let idCounter = 0;
        this.TALISMANS_PER_RING.forEach((count, ringIndex) => {
            for (let i = 0; i < count; i++) {
                const angle = (i / count) * Math.PI * 2;
                this.particles.push({
                    id: idCounter++,
                    ringIndex: ringIndex,
                    baseAngle: angle,
                    x: 0, y: 0, z: 0,
                    swayPhase: (Math.random() * Math.PI * 2),
                    rotationY: -angle, scale: 0.1,
                    material: {
                        textureId: Math.floor(Math.random() * 4),
                        tint: this.PALETTE.PAPER[Math.floor(Math.random() * 3)],
                        glowColor: this.PALETTE.VERMILION,
                        specular: Math.random() > 0.7 ? 1.0 : 0.0
                    }
                });
            }
        });
    }

    private initSparkles() {
        for (let i = 0; i < 50; i++) {
            this.sparkles.push({
                x: (Math.random() - 0.5) * 2000,
                y: (Math.random() - 0.5) * 2000,
                size: Math.random() * 3 + 1,
                phase: Math.random() * Math.PI * 2,
                speed: 0.02 + Math.random() * 0.05
            });
        }
    }

    private initQiMotes() {
        for (let i = 0; i < 40; i++) {
            this.qiMotes.push({
                x: (Math.random() - 0.5) * 240, // Within pillar width
                y: -(Math.random() * 1600),
                size: Math.random() * 2 + 0.5,
                speedY: 2 + Math.random() * 3,
                opacity: Math.random(),
                phase: Math.random() * Math.PI * 2
            });
        }
    }

    public loadAssets(atlasPath?: string) {
        if (!this.atlas) {
            // [FIX] Runtime dynamically get atlas to handle async loading issues
            this.atlas = AssetManager.get('VFX_TAOIST_ATLAS') as HTMLImageElement;
        }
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
        ctx.save(); ctx.translate(dx, dy);
        const r = 40;
        ctx.shadowBlur = 10; ctx.shadowColor = this.PALETTE.GOLD.BASE;
        const grad = ctx.createLinearGradient(-r, -r, r, r);
        grad.addColorStop(0, this.PALETTE.GOLD.LIGHT); grad.addColorStop(1, this.PALETTE.GOLD.DARK);
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    public renderSpectacle(ctx: CanvasRenderingContext2D, entity: any, time: number) {
        this.time = time;
        // [FIX] Ensure atlas is fetched if missed during constructor due to async load
        this.loadAssets();

        if (this.particles.length === 0) this.initformation();

        const lifeTime = (Date.now() - (entity.creationTime || entity.createdAt || Date.now()));
        const DURATION_RISING = 1000;
        const DURATION_ACTIVE = 3000;
        const DURATION_BURNING = 500;
        const DURATION_ENDING = 800;

        let state = 'RISING'; let progress = 0;

        if (lifeTime < DURATION_RISING) { state = 'RISING'; progress = lifeTime / DURATION_RISING; }
        else if (lifeTime < DURATION_RISING + DURATION_ACTIVE) { state = 'ACTIVE'; progress = (lifeTime - DURATION_RISING) / DURATION_ACTIVE; }
        else if (lifeTime < DURATION_RISING + DURATION_ACTIVE + DURATION_BURNING) { state = 'BURNING'; progress = (lifeTime - (DURATION_RISING + DURATION_ACTIVE)) / DURATION_BURNING; }
        else { state = 'ENDING'; progress = Math.min(1, (lifeTime - (DURATION_RISING + DURATION_ACTIVE + DURATION_BURNING)) / DURATION_ENDING); }

        const centerX = entity.pos.x; const centerY = entity.pos.y;
        const globalTransmutation = state === 'RISING' ? 0 : (state === 'ACTIVE' ? progress : 1.0);

        const powerFlicker = 0.9 + Math.sin(time * 0.08) * 0.1 + Math.random() * 0.05;

        // Render Order: Void -> Sparkles -> Nebula -> Particles -> Floor -> Pillar -> Front Particles
        this.drawVoidAtmosphere(ctx, centerX, centerY);
        this.drawVoidSparkles(ctx, centerX, centerY, time);
        this.drawQiNebula(ctx, centerX, centerY, time);

        // Rotation Speed Control 
        let rotationAcc = state === 'RISING'
            ? Math.pow(progress, 3) * 4.0
            : (state === 'ACTIVE' ? 4.0 + progress * 8.0 : 12.0 * (1 - progress));
        const rotationAngleBase = (lifeTime / 1000) * rotationAcc;

        const perspective = 0.6; const renderList: any[] = [];

        // Phase 31: Harmonic Velocity Configuration
        const ringConfigs = [
            { id: 0, r: 160, speed: 1.0, delay: 0.0, spiralH: 500, breathAmp: 3.0 },
            { id: 1, r: 280, speed: 0.6, delay: 0.12, spiralH: 600, breathAmp: 6.0 },
            { id: 2, r: 400, speed: 0.35, delay: 0.24, spiralH: 700, breathAmp: 9.0 }
        ];

        // --- Calculate Particles ---
        this.particles.forEach(p => {
            const config = ringConfigs[p.ringIndex];
            const currentAngle = p.baseAngle + (rotationAngleBase * config.speed * (p.ringIndex % 2 === 1 ? -1 : 1));

            let r = 0; let yOffset = 0; let alpha = 1; let pScale = 1.0; let birthFlash = 0;

            if (state === 'RISING') {
                const localProgress = Math.min(1, Math.max(0, (progress - config.delay) * 2.5));
                const t = 1 - Math.pow(1 - localProgress, 5);
                const recoil = localProgress > 0.9 ? Math.sin((localProgress - 0.9) * Math.PI * 5) * 8 * (1 - localProgress) : 0;

                r = config.r * t + recoil;
                yOffset = (1 - t) * config.spiralH;
                alpha = Math.min(1, localProgress * 8);
                pScale = 0.2 + 0.8 * t;
                birthFlash = localProgress > 0 && localProgress < 0.2 ? Math.sin(localProgress * Math.PI / 0.2) : 0;
            } else if (state === 'BURNING') {
                r = config.r + progress * 250;
                yOffset = -progress * 500;
                alpha = 1.0;
            } else if (state === 'ENDING') {
                // The Shattering: violent outward scatter and spin out of control
                const scatterSpeed = 600 + p.swayPhase * 200; // varying escape velocity
                r = config.r + 250 + Math.pow(progress, 1.5) * scatterSpeed;
                yOffset = -500 - progress * (400 + p.swayPhase * 100);
                alpha = 1.0 - progress; // Fade to nothing
                pScale = 1.0 + progress * 0.5; // Slight expansion before disappearing
            } else {
                r = config.r;
                const swayX = Math.sin(time * 0.002 + p.swayPhase) * (config.breathAmp * 0.6);
                const swayY = Math.sin(time * 0.003 + p.swayPhase * 1.5) * config.breathAmp;
                yOffset = swayY;
                r += swayX;
            }

            if (alpha <= 0.01) return;

            const worldZ = Math.sin(currentAngle) * r;
            let finalRotation = rotationAngleBase * 0.5 + p.id;
            if (state === 'ENDING') {
                // Add wild tumbling rotation dynamically in ENDING phase
                finalRotation += progress * p.swayPhase * 15;
            }

            renderList.push({
                p,
                screenX: centerX + Math.cos(currentAngle) * r,
                screenY: centerY + (worldZ * perspective) - yOffset - 50,
                depth: worldZ,
                scale: Math.max(0.1, (0.7 + ((worldZ + 400) / 1000)) * pScale),
                alpha, birthFlash, rotationAngle: finalRotation, r, yOffset, currentAngle
            });
        });
        renderList.sort((a, b) => a.depth - b.depth);

        // --- Render Floor ---
        const floorR = 420 * (state === 'RISING' ? Math.min(1, Math.pow(progress, 0.5) * 1.5) : 1);
        this.drawInkPool(ctx, centerX, centerY, floorR, perspective, state, progress, time, globalTransmutation, powerFlicker);

        // TALISMANS (Back)
        renderList.forEach(item => { if (item.depth <= 0) this.drawTalisman(ctx, item, rotationAcc); });

        // CORE PILLAR
        if (state === 'ACTIVE' || state === 'BURNING' || state === 'ENDING' || Math.max(0, (progress - 0.3) * 1.5) > 0) {
            ctx.save(); ctx.translate(centerX, centerY);

            let pillarOpacity = 0;
            if (state === 'RISING') {
                pillarOpacity = Math.max(0, (progress - 0.3) * 1.5);
            } else if (state === 'ACTIVE') {
                pillarOpacity = 1.0;
            } else if (state === 'BURNING') {
                pillarOpacity = 1.0; // 维持或者可以更亮
            } else if (state === 'ENDING') {
                pillarOpacity = 1.0 - progress; // 平滑衰减消失
            }
            pillarOpacity = Math.min(1, Math.max(0, pillarOpacity));

            this.updateScriptures(time);
            this.drawCelestialPillarHighDef(ctx, time, pillarOpacity * powerFlicker);
            ctx.restore();
        }

        // TALISMANS (Front)
        renderList.forEach(item => { if (item.depth > 0) this.drawTalisman(ctx, item, rotationAcc); });
    }

    private updateScriptures(time: number) {
        if (Math.random() < 0.25) {
            this.scriptures.push({
                x: (Math.random() - 0.5) * 200,
                y: 0,
                char: "道法自然天地同寿乾坤借法万象更新"[Math.floor(Math.random() * 14)],
                opacity: 0.0,
                speed: 3 + Math.random() * 4,
                size: 20 + Math.random() * 12
            });
        }
        for (let i = this.scriptures.length - 1; i >= 0; i--) {
            const p = this.scriptures[i];
            p.y -= p.speed;
            if (p.y > -200) p.opacity = Math.min(1, p.opacity + 0.1);
            else if (p.y < -1200) p.opacity -= 0.02;
            else p.opacity = Math.min(1, 1 - ((-p.y - 200) / 1000) * 0.5);

            if (p.opacity <= 0) {
                this.scriptures.splice(i, 1);
            }
        }
    }

    private drawVoidAtmosphere(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
        ctx.save();
        const grad = ctx.createRadialGradient(cx, cy, 200, cx, cy, 1600);
        grad.addColorStop(0, 'rgba(46, 16, 101, 0.4)');
        grad.addColorStop(0.5, 'rgba(15, 5, 30, 0.8)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 1.0)');
        ctx.fillStyle = grad;
        ctx.fillRect(cx - 2000, cy - 2000, 4000, 4000);
        ctx.restore();
    }

    private drawVoidSparkles(ctx: CanvasRenderingContext2D, cx: number, cy: number, time: number) {
        ctx.save(); ctx.translate(cx, cy);
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowBlur = 5; ctx.shadowColor = '#FFFFFF';
        this.sparkles.forEach(s => {
            const opacity = 0.3 + 0.7 * Math.sin(time * s.speed + s.phase);
            if (opacity > 0) {
                ctx.globalAlpha = opacity;
                ctx.beginPath(); ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2); ctx.fill();
            }
        });
        ctx.restore();
    }

    private drawQiNebula(ctx: CanvasRenderingContext2D, cx: number, cy: number, time: number) {
        ctx.save(); ctx.translate(cx, cy);
        ctx.globalCompositeOperation = 'lighter';

        const colors = [
            { start: 'rgba(124, 58, 237, 0)', mid: 'rgba(139, 92, 246, 0.2)', end: 'rgba(0,0,0,0)', scale: 1.0 },
            { start: 'rgba(245, 158, 11, 0)', mid: 'rgba(251, 191, 36, 0.15)', end: 'rgba(0,0,0,0)', scale: 0.8 },
            { start: 'rgba(16, 185, 129, 0)', mid: 'rgba(52, 211, 153, 0.1)', end: 'rgba(0,0,0,0)', scale: 1.2 }
        ];

        for (let i = 0; i < 3; i++) {
            const rot = time * 0.00015 * (i + 1) * (i % 2 === 0 ? 1 : -1);
            const breath = Math.sin(time * 0.0008 + i) * 1.5;

            ctx.save();
            ctx.rotate(rot);
            ctx.scale(1 + breath * 0.15, 1 - breath * 0.15);

            const grad = ctx.createRadialGradient(0, 0, 50, 0, 0, 900 + i * 200);
            grad.addColorStop(0, colors[i].start);
            grad.addColorStop(0.4, colors[i].mid);
            grad.addColorStop(1, colors[i].end);

            ctx.fillStyle = grad;
            ctx.beginPath(); ctx.arc(0, 0, 1200, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }
        ctx.restore();
    }

    private drawInkPool(ctx: CanvasRenderingContext2D, centerX: number, centerY: number, r: number, perspective: number, state: string, progress: number, time: number, transmutation: number, pulseMultiplier: number) {
        ctx.save(); ctx.translate(centerX, centerY); ctx.scale(1, perspective);
        const safeR = Math.max(0.1, r || 0);

        // 1. Deep Void Portal Base
        ctx.beginPath(); ctx.arc(0, 0, safeR, 0, Math.PI * 2);
        const voidGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, safeR);
        voidGrad.addColorStop(0, '#000000');
        voidGrad.addColorStop(0.85, 'rgba(20, 10, 30, 0.95)');
        voidGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = voidGrad; ctx.fill();

        if (state !== 'RISING' || progress > 0.25) {
            const animT = state === 'RISING' ? (progress - 0.25) * 1.5 : (state === 'ENDING' ? 1.0 - progress : 1.0);
            const globalAlpha = Math.max(0, animT);
            const expandScale = state === 'ENDING' ? 1.0 + Math.pow(progress, 2) * 1.5 : 1.0;
            const trigramColor = transmutation > 0.5 ? '#f59e0b' : '#fbbf24';

            const glowIntensity = 10 + (pulseMultiplier - 0.9) * 100;

            const drawRingLayer = (yOffset: number, alphaMult: number) => {
                ctx.save(); ctx.translate(0, yOffset);
                ctx.scale(expandScale, expandScale); // 溃散时的爆裂放大
                ctx.globalAlpha = Math.max(0, globalAlpha * alphaMult);

                // A. Outer Bagua (Slow Clockwise)
                ctx.save();
                ctx.rotate(time * 0.0002);
                const baguaR = r * 0.9;
                const trigrams = [[1, 1, 1], [1, 1, 0], [0, 1, 0], [1, 0, 0], [0, 0, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1]];
                ctx.shadowBlur = glowIntensity; ctx.shadowColor = 'rgba(245, 158, 11, 0.5)';
                for (let i = 0; i < 8; i++) {
                    const angle = (i / 8) * Math.PI * 2;
                    ctx.save(); ctx.translate(Math.cos(angle) * baguaR, Math.sin(angle) * baguaR);
                    ctx.rotate(angle + Math.PI / 2);
                    this.drawTrigram(ctx, trigrams[i], 62, trigramColor);
                    ctx.restore();
                }
                ctx.restore();

                // B. Middle Scripture Ring (Medium Counter-Clockwise)
                ctx.save();
                ctx.rotate(-time * 0.00035);
                ctx.font = `italic bold 32px serif`; ctx.fillStyle = trigramColor;
                const scripture = "道可道非常道名可名非常名无名天地之始有名万物之母";
                ctx.shadowBlur = glowIntensity * 0.5;
                for (let i = 0; i < scripture.length; i++) {
                    const charAngle = (i / scripture.length) * Math.PI * 2;
                    ctx.save();
                    ctx.translate(Math.cos(charAngle) * r * 0.62, Math.sin(charAngle) * r * 0.62);
                    ctx.rotate(charAngle + Math.PI / 2);
                    ctx.fillText(scripture[i], -16, 0);
                    ctx.restore();
                }
                ctx.restore();

                // C. Core "Master Taiji Ball"
                ctx.save();
                const taijiR = r * 0.32;
                ctx.rotate(time * 0.001);
                ctx.scale(1, 1);

                // Yang (Gold)
                ctx.beginPath(); ctx.arc(0, 0, taijiR, -Math.PI / 2, Math.PI / 2); ctx.arc(0, taijiR / 2, taijiR / 2, Math.PI / 2, -Math.PI / 2, true); ctx.arc(0, -taijiR / 2, taijiR / 2, Math.PI / 2, -Math.PI / 2, false);
                const yangGrad = ctx.createRadialGradient(-taijiR * 0.2, -taijiR * 0.2, 0, 0, 0, taijiR * 1.2);
                yangGrad.addColorStop(0, '#FFFBEB');
                yangGrad.addColorStop(0.3, '#FCD34D');
                yangGrad.addColorStop(1, '#B45309');
                ctx.fillStyle = yangGrad; ctx.fill();

                // Yin (Dark Obsidian)
                ctx.beginPath(); ctx.arc(0, 0, taijiR, Math.PI / 2, -Math.PI / 2); ctx.arc(0, -taijiR / 2, taijiR / 2, -Math.PI / 2, Math.PI / 2, true); ctx.arc(0, taijiR / 2, taijiR / 2, -Math.PI / 2, Math.PI / 2, false);
                const yinGrad = ctx.createRadialGradient(-taijiR * 0.2, taijiR * 0.2, 0, 0, 0, taijiR * 1.2);
                yinGrad.addColorStop(0, '#4B5563');
                yinGrad.addColorStop(0.3, '#1F2937');
                yinGrad.addColorStop(1, '#000000');
                ctx.fillStyle = yinGrad; ctx.fill();

                // Dots
                ctx.shadowBlur = 10; ctx.shadowColor = '#FFFFFF';
                ctx.beginPath(); ctx.arc(0, -taijiR / 2, taijiR * 0.12, 0, Math.PI * 2); ctx.fillStyle = '#111827'; ctx.fill();
                ctx.beginPath(); ctx.arc(0, taijiR / 2, taijiR * 0.12, 0, Math.PI * 2); ctx.fillStyle = '#FEF3C7'; ctx.fill();

                ctx.restore();

                ctx.restore();
            };

            drawRingLayer(12, 0.4);
            drawRingLayer(0, 1.0);
        }
        ctx.restore();
    }

    // [UPGRADE] Phase 33: True 3D Cylinder
    private drawCelestialPillarHighDef(ctx: CanvasRenderingContext2D, time: number, opacity: number) {
        if (opacity <= 0.01) return;
        const w = 260;
        const h = 1600;
        const capPerspective = 0.35; // Cylinder Top/Bottom curvature
        const rx = w / 2;
        const ry = rx * capPerspective;

        ctx.save();
        ctx.globalAlpha = opacity;
        ctx.globalCompositeOperation = 'lighter';

        // --- 0. 准备全局组 ---
        // 为了使用全局遮罩 (destination-in) 而不影响底下已经画好的内容（地表/符纸），
        // 最好在一个局部隔离的空间中作画。但当前 context 是连续的。
        // 用一个聪明的方法：我们可以先画一个带有 Alpha Fade 遮罩的矩形，然后使用 source-in 把光柱内容涂上去；
        // 为了最完美的性能，Canvas 2D 支持先画所有内容，然后盖一个 destination-in 的渐变。
        // 但为了防止切断底部更早画的内容，我们需要将整个柱子装在一个离屏层或者单独保存的状态里。
        // 不过由于我们在使用 lighter 模式，更简单的完美柔和做法是恢复我们之前的 cylinderGrad 并在 Y 轴施加透明度：

        // 1. Bottom Cap (Base) & Radial Glow Pool (消除硬底边)
        ctx.save();
        ctx.translate(0, 0); // Ground zero
        ctx.scale(1, capPerspective);

        // 渲染与硬边融合的高光晕池 (Radial Glow Decal) - 增加幅度和亮度匹配
        ctx.save();
        ctx.globalAlpha = opacity; // 使用传递进来的整体护盘透明度
        const glowR = rx * 2.5;
        const groundGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, glowR);
        groundGlow.addColorStop(0, 'rgba(255, 255, 255, 1.0)');  // 绝对核心爆亮
        groundGlow.addColorStop(0.15, 'rgba(251, 191, 36, 0.9)'); // 琥珀强光扩展
        groundGlow.addColorStop(0.4, 'rgba(245, 158, 11, 0.3)'); // 柔和过渡
        groundGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');          // 完全消散的边缘

        ctx.beginPath();
        ctx.arc(0, 0, glowR, 0, Math.PI * 2);
        ctx.fillStyle = groundGlow;
        ctx.fill();
        ctx.restore();

        ctx.restore(); // [FIX] Restores the ctx.scale(1, capPerspective) from Line 500

        // --- 开启柱体独立层，准备应用完美 Alpha Mask ---
        // 在新规范下，为了支持高级的 destination-in 遮罩而且不抹黑背景，
        // 我们利用一个临时的 offscreen canvas（或者现代 context filter，不过兼容性起见使用 offscreen 最稳妥。但这里为了不引入复杂性，我们在绘制所有零件时，使用全局渐变填充而不是单色）
        // 更好的办法是向整个 ctx group 应用 globalAlpha。但针对特定深度的渐变，我们回到最纯正的 2D 做法：修改 fillStyle 为带有垂直透明衰减的渐变！


        // 2. Cylinder Body (Straight & Structured)
        const fadeRatio = 180 / h; // 距离底部的羽化比例

        // [Organic Bloom Pass] - 浅浅的外扩发光，增加柔和体积
        ctx.save();
        ctx.globalAlpha = opacity * 0.6; // 稍微提升以保持神秘感
        ctx.filter = 'blur(16px)';
        const bloomGrad = ctx.createLinearGradient(0, -h, 0, 0);
        bloomGrad.addColorStop(0, 'rgba(251, 191, 36, 0.2)');
        bloomGrad.addColorStop(1 - fadeRatio, 'rgba(251, 191, 36, 0.4)');
        bloomGrad.addColorStop(1, 'rgba(251, 191, 36, 0)'); // 底部彻底消散
        ctx.fillStyle = bloomGrad;
        ctx.fillRect(-w / 2 - 20, -h, w + 40, h);
        ctx.restore();

        // [Main Pillar Volume with Pure Vertical Depth Fade]
        // 让光柱回归直白。不再使用分片重叠，而是使用多层直线矩形和垂直衰减营造中心高亮的三维观感

        ctx.save();
        ctx.globalAlpha = opacity;

        // --- Layer A: Ambient outer volume (Amber rim) ---
        const outerGrad = ctx.createLinearGradient(0, -h, 0, 0);
        outerGrad.addColorStop(0, 'rgba(251, 191, 36, 0.1)');
        outerGrad.addColorStop(1 - fadeRatio, 'rgba(251, 191, 36, 0.25)');
        outerGrad.addColorStop(1, 'rgba(251, 191, 36, 0.0)'); // 强制触底平滑消散
        ctx.fillStyle = outerGrad;
        ctx.fillRect(-w / 2, -h, w, h);

        // --- Layer B: Core Highlight (White/Gold mix) ---
        // 压暗原本的巨无霸白心，改为内敛的通透核心，并且两边加上模糊让它融合进外壳
        ctx.save();
        ctx.filter = 'blur(20px)';
        const coreGrad = ctx.createLinearGradient(0, -h, 0, 0);
        coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0.15)');
        coreGrad.addColorStop(1 - fadeRatio, 'rgba(255, 255, 255, 0.35)');
        coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)'); // 强制底平滑消散
        ctx.fillStyle = coreGrad;
        ctx.fillRect(-w * 0.3, -h, w * 0.6, h);
        ctx.restore();

        // --- Layer C: Sharp Edge Trim ---
        // 为了维持“圆柱网格边缘清晰”的质感，特地描边，但同样执行垂直透明消散
        const edgeGrad = ctx.createLinearGradient(0, -h, 0, 0);
        edgeGrad.addColorStop(0, 'rgba(251, 191, 36, 0.3)');
        edgeGrad.addColorStop(1 - fadeRatio, 'rgba(251, 191, 36, 0.6)');
        edgeGrad.addColorStop(1, 'rgba(251, 191, 36, 0.0)'); // 极底消亡
        ctx.strokeStyle = edgeGrad;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-w / 2, -h); ctx.lineTo(-w / 2, 0);
        ctx.moveTo(w / 2, -h); ctx.lineTo(w / 2, 0);
        ctx.stroke();

        ctx.restore();

        // 3. Top Cap (Perspective Top) - Fade out
        ctx.save();
        ctx.translate(0, -h);
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        const topGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        topGrad.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
        topGrad.addColorStop(1, 'rgba(251, 191, 36, 0.0)');
        ctx.fillStyle = topGrad;
        ctx.fill();
        ctx.restore();

        // 4. Internal Scripture Stream (Clipped to Cylinder)
        ctx.save();
        ctx.beginPath();
        // Clip area strictly to cylinder projection
        ctx.rect(-w / 2 + 10, -h, w - 20, h);
        ctx.clip();

        // A. 精巧能量流束 (Energy Streamers)
        // 使用直线光束取代无规则能量，表现仪式阵法的秩序感
        ctx.save();
        ctx.lineWidth = 1.5;
        const flowSpeed = time * 0.6;
        for (let offset = -110; offset <= 110; offset += 15) {
            ctx.beginPath();
            ctx.moveTo(offset, 0);
            ctx.lineTo(offset, -h);

            // 越靠近中心亮度越高，边缘越透明 
            const distRatio = Math.abs(offset) / (w / 2);
            const baseAlpha = (1.0 - distRatio * 0.8) * 0.5; // 控制整体亮度，留出透气感

            const streamGrad = ctx.createLinearGradient(0, -h, 0, 0);
            const isGlitch = time % (offset * 10 || 1) < 20;
            const rgb = isGlitch ? '255,255,255' : '251,191,36';
            streamGrad.addColorStop(0, `rgba(${rgb}, ${baseAlpha * 0.5})`);
            streamGrad.addColorStop(1 - fadeRatio, `rgba(${rgb}, ${baseAlpha * 1.5})`); // 靠近底面汇集高光
            streamGrad.addColorStop(1, `rgba(${rgb}, 0)`); // 绝不跨越地表

            // 不同的虚线样式和错落的速度
            const dashLength = 60 + Math.random() * 80;
            const spaceLength = 40 + Math.random() * 60;
            ctx.setLineDash([dashLength, spaceLength]);
            ctx.lineDashOffset = -flowSpeed * (1 + (offset % 3) * 0.5);
            ctx.strokeStyle = streamGrad;
            ctx.stroke();
        }
        ctx.restore();

        // B. Ascending Golden Scriptures
        ctx.save();
        ctx.font = 'bold 24px serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = this.PALETTE.GOLD.LIGHT;
        this.scriptures.forEach(s => {
            const distFromG = -s.y;
            let yFade = 1.0;
            if (distFromG < 180 && distFromG >= 0) {
                const t = Math.max(0, distFromG / 180);
                yFade = t * t * (3 - 2 * t);
            } else if (distFromG < 0) {
                yFade = 0;
            }
            ctx.globalAlpha = opacity * s.opacity * yFade;
            ctx.fillText(s.char, s.x, s.y);
        });
        ctx.restore();

        // C. Qi Motes (Chaotic Energy)
        this.drawQiActiveMotes(ctx, time, opacity);

        ctx.restore();

        // 5. Holographic Rings (Around Pillar)
        const ringCount = 3;
        for (let i = 0; i < ringCount; i++) {
            const yPos = -h * 0.2 - (h * 0.3 * i) + Math.sin(time * 0.002 + i) * 50;
            const ringW = w * 0.8;
            const ringH = ringW * capPerspective; // Match cylinder perspective
            ctx.save(); ctx.translate(0, yPos);
            ctx.rotate(time * 0.001 * (i % 2 ? -1 : 1));
            ctx.beginPath(); ctx.ellipse(0, 0, ringW, ringH, 0, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(251, 191, 36, ${0.4 + Math.sin(time * 0.005 + i) * 0.2})`;
            ctx.lineWidth = 3; ctx.stroke();
            ctx.restore();
        }

        // 6. Atmospheric Spiral Clouds
        const cloudLayers = 4;
        for (let i = 0; i < cloudLayers; i++) {
            const yScroll = -h * ((time * 0.00015 + i * 0.25) % 1);
            const spiralW = w * (1.8 + Math.sin(time * 0.003 + i) * 0.4);

            ctx.save();
            ctx.translate(0, yScroll);
            ctx.scale(1, 0.25);

            // 同样为云雾施加针对底部的消失羽化，避免在边缘突然截断
            const cloudDist = -yScroll;
            let cloudAlpha = 1.0;
            if (cloudDist < 200) {
                cloudAlpha = Math.max(0, cloudDist / 200);
            }
            ctx.globalAlpha = opacity * cloudAlpha;

            const cloudGrad = ctx.createRadialGradient(0, 0, spiralW * 0.4, 0, 0, spiralW / 2);
            cloudGrad.addColorStop(0, 'rgba(251, 191, 36, 0)');
            cloudGrad.addColorStop(0.5, 'rgba(253, 186, 116, 0.3)');
            cloudGrad.addColorStop(1, 'rgba(0,0,0,0)');

            ctx.fillStyle = cloudGrad;
            ctx.beginPath(); ctx.arc(0, 0, spiralW / 2, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        ctx.restore();
    }

    private drawTalisman(ctx: CanvasRenderingContext2D, item: any, rotationSpeed: number) {
        const { p: particle, screenX, screenY, scale, alpha, birthFlash, rotationAngle } = item;
        const mat = particle.material;
        if (alpha <= 0.01) return;

        ctx.save(); ctx.translate(screenX, screenY); ctx.globalAlpha = alpha;
        const destW = 32 * scale; const destH = 64 * scale;

        const localTime = this.time || 0;
        const breathing = Math.sin(localTime * 1.8 + particle.swayPhase) * 6;
        const swayTilt = Math.cos(localTime * 1.3 + particle.id) * 0.2;

        ctx.save(); ctx.translate(0, breathing); ctx.rotate(swayTilt);
        const renderScaleX = Math.cos(rotationAngle);
        ctx.scale(renderScaleX, 1.0);

        if (birthFlash > 0.05) {
            ctx.shadowBlur = 45 * birthFlash; ctx.shadowColor = '#FFFFFF';
            if (this.atlas) {
                ctx.globalCompositeOperation = 'lighter';
                ctx.fillStyle = `rgba(255, 255, 255, ${birthFlash * 0.95})`;
                ctx.fillRect(-destW / 2, -destH / 2, destW, destH);
                ctx.globalCompositeOperation = 'source-over';
            }
        }

        if (this.atlas) {
            let uvX = 0, uvY = 1; if (mat.textureId === 1) uvY = 1; else if (mat.textureId === 2) uvY = 2;
            drawSprite(ctx, this.atlas, uvX * this.frameWidth + (this.frameWidth - 100) / 2, uvY * this.frameHeight + (this.frameHeight - 200) / 2, 100, 200, -destW / 2, -destH / 2, destW, destH);
            if (renderScaleX < 0) { ctx.fillStyle = 'rgba(10,5,20,0.5)'; ctx.fillRect(-destW / 2, -destH / 2, destW, destH); }
        } else {
            // [FIX增强 fallback] 如果因为不可控原因图集未加载成功，不再是画纯色块，而是手工绘制带符文的符纸
            ctx.fillStyle = renderScaleX > 0 ? '#facc15' : '#ca8a04';
            ctx.fillRect(-destW / 2, -destH / 2, destW, destH);

            // 绘制描边
            ctx.strokeStyle = '#b45309';
            ctx.lineWidth = Math.max(1, 2 * scale);
            ctx.strokeRect(-destW / 2, -destH / 2, destW, destH);

            // 如果是在正面，绘制敕字
            if (renderScaleX > 0) {
                ctx.fillStyle = '#ef4444'; // 红色符文
                ctx.globalAlpha = alpha * 0.8;
                ctx.font = `bold ${Math.max(10, 24 * scale)}px serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('敕', 0, 0);
            }
            if (renderScaleX < 0) { ctx.fillStyle = 'rgba(10,5,20,0.5)'; ctx.fillRect(-destW / 2, -destH / 2, destW, destH); }
        }
        ctx.restore(); ctx.restore();
    }

    private drawQiActiveMotes(ctx: CanvasRenderingContext2D, time: number, masterOpacity: number) {
        ctx.fillStyle = this.PALETTE.PURE_WHITE;
        ctx.shadowBlur = 4; ctx.shadowColor = this.PALETTE.GOLD.LIGHT;

        this.qiMotes.forEach(p => {
            // Update
            p.y -= p.speedY;
            if (p.y < -1600) { p.y = 0; p.x = (Math.random() - 0.5) * 240; }

            // Render
            const flicker = Math.sin(time * 0.01 + p.phase);
            const alpha = p.opacity * (0.5 + 0.5 * flicker) * masterOpacity;

            if (alpha > 0.01) {
                ctx.globalAlpha = alpha;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
        });
    }

    private get frameWidth() { return this.atlas ? this.atlas.naturalWidth / 4 : 256; }
    private get frameHeight() { return this.atlas ? this.atlas.naturalHeight / 4 : 256; }
}

export const fiveElementRenderer = new FiveElementRenderer();
