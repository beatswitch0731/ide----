import { IEnemyEntity } from "../EnemyRenderer";

/**
 * MistStalkerElite - The Phantom Assassin (Refunded Visuals)
 * 
 * Theme: "Fluid Silk & Neon Shadow"
 * - Void Body: Dark gradient instead of flat black.
 * - Rim Light: Cyan/Purple glow via offset paths.
 * - Silk Streamers: Procedural Bezier curves trailing behind.
 */
export class MistStalkerElite {
    private ctx: CanvasRenderingContext2D;
    private entity: IEnemyEntity;
    private time: number;
    private uniqueOffset: number;

    constructor(ctx: CanvasRenderingContext2D, entity: IEnemyEntity) {
        this.ctx = ctx;
        this.entity = entity;
        this.time = (Date.now() / 1000) * 60; // Frames
        // Simple hash from ID for unique variations
        this.uniqueOffset = (entity.id.charCodeAt(0) || 0) * 100;

        // Ensure entity has state for trails if not already
        if (!(entity as any)._trailState) {
            (entity as any)._trailState = {
                history: [], // For trailing effect
                silkNoise: Math.random() * 1000
            };
        }
    }

    public render() {
        const { x, y } = this.entity.pos;
        this.ctx.save();
        this.ctx.translate(x, y);

        // Facing
        this.ctx.scale(this.entity.facing, 1);

        // Bobbing
        const breathY = Math.sin(this.time * 0.1) * 3;
        this.ctx.translate(0, breathY);

        // 1. SILK STREAMERS (Behind body)
        this.drawSilkStreamers();

        // 2. THE VOID BODY (Neon Rim Light)
        this.drawVoidBody();

        // 3. GLOWING EYES
        this.drawEyes();

        // 4. WEAPONS (Dual Daggers)
        this.drawDaggers();

        this.ctx.restore();
    }

    private drawVoidBody() {
        const ctx = this.ctx;

        // Body Shape Path (Hood + Cape + Limbs combined silhouette)
        const drawSilhouette = () => {
            ctx.beginPath();
            // Hood - Stable, no tilt
            ctx.arc(0, -50, 14, Math.PI, 0);
            // Shoulders
            ctx.lineTo(15, -30);
            ctx.lineTo(10, 0); // Torso right
            // Flowing Cape/Robes bottom
            ctx.quadraticCurveTo(20, 20, 30 + Math.sin(this.time * 0.2) * 5, 10); // Cape tip right
            ctx.lineTo(0, 15); // Bottom center
            ctx.lineTo(-30 + Math.sin(this.time * 0.2 + 1) * 5, 10); // Cape tip left
            ctx.quadraticCurveTo(-20, 20, -10, 0); // Torso left
            ctx.lineTo(-15, -30);
            ctx.closePath();
        };

        // A. NEON RIM LIGHT (Backglow)
        ctx.save();
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#d8b4fe';
        ctx.fillStyle = '#a855f7';
        drawSilhouette();
        ctx.fill();

        // Inner cyan rim hint
        ctx.shadowBlur = 5;
        ctx.shadowColor = '#22d3ee';
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        // B. THE VOID (Main Body)
        const grad = ctx.createLinearGradient(0, -60, 0, 20);
        grad.addColorStop(0, '#1e1b4b'); // Indigo 950
        grad.addColorStop(0.5, '#000000'); // Black
        grad.addColorStop(1, '#312e81'); // Indigo 900 (Cape bottom)

        ctx.fillStyle = grad;
        drawSilhouette();
        ctx.fill();
    }

    private drawSilkStreamers() {
        const ctx = this.ctx;
        const speed = Math.abs(this.entity.velocity.x) + Math.abs(this.entity.velocity.y);
        const isMoving = speed > 1;

        // ATTACK_RECOVERY: Streamers go wild
        const isWild = this.entity.customState === 'ATTACK_RECOVERY';

        const count = 4;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        for (let i = 0; i < count; i++) {
            const seed = i * 1337 + this.uniqueOffset;
            const anchorX = -5;
            const anchorY = -35; // Shoulder

            ctx.beginPath();
            ctx.moveTo(anchorX, anchorY);

            // Procedural Bezier
            const lagX = isMoving ? -30 - speed * 5 : -20;
            // Wild flailing if attacking
            const wildFactor = isWild ? 30 : 0;

            const wave = Math.sin(this.time * 0.15 + seed) * (isMoving ? 10 : 20) + (Math.random() - 0.5) * wildFactor;
            const waveY = Math.cos(this.time * 0.12 + seed) * 10 + (Math.random() - 0.5) * wildFactor;

            const cp1x = anchorX + (lagX * 0.3) + wildFactor;
            const cp1y = anchorY + waveY - 10;
            const cp2x = anchorX + (lagX * 0.7) - wildFactor;
            const cp2y = anchorY + waveY + 10;
            const endX = anchorX + lagX + wave;
            const endY = anchorY + 40 + waveY;

            ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);

            const grad = ctx.createLinearGradient(anchorX, anchorY, endX, endY);
            grad.addColorStop(0, `rgba(34, 211, 238, 0.4)`);
            grad.addColorStop(1, `rgba(168, 85, 247, 0.0)`);

            ctx.lineWidth = 4 + Math.sin(this.time * 0.1 + i) * 2;
            ctx.strokeStyle = grad;
            ctx.stroke();
        }
        ctx.restore();
    }

    // Eyes: Same but check for Glitch
    private drawEyes() {
        const ctx = this.ctx;
        const state = this.entity.customState;

        // Glitch offset during Charge
        let rx = (Math.random() - 0.5) * (state === 'WARNING_PHASE' ? 4 : 0);
        let ry = (Math.random() - 0.5) * (state === 'WARNING_PHASE' ? 4 : 0);

        ctx.save();
        ctx.translate(5 + rx, -50 + ry);

        ctx.shadowBlur = 10;
        ctx.shadowColor = '#ef4444';
        ctx.fillStyle = '#ef4444';

        const speed = Math.abs(this.entity.velocity.x);
        if (speed > 2 || state === 'AMBUSH_STRIKE') {
            ctx.globalAlpha = 0.5;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(-30, 0); // Longer trail
            ctx.lineTo(0, 4);
            ctx.fill();
            ctx.globalAlpha = 1.0;
        }

        ctx.beginPath();
        ctx.ellipse(0, 0, 4, 2, 0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(1, 0, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    private drawDaggers() {
        const ctx = this.ctx;
        const t = this.time * 0.2;
        const state = this.entity.customState;

        const drawBlade = (offsetX: number, offsetY: number, angle: number, flip: boolean = false) => {
            ctx.save();
            ctx.translate(offsetX, offsetY);
            ctx.rotate(angle);
            if (flip) ctx.scale(-1, 1);

            // Handle
            ctx.fillStyle = '#171717';
            ctx.fillRect(-2, -5, 4, 10);

            // Blade - Neon Edge
            ctx.beginPath();
            ctx.moveTo(0, 5);
            ctx.lineTo(3, 8);
            ctx.lineTo(0, 40); // Even Longer Blade
            ctx.lineTo(-3, 8);
            ctx.closePath();

            ctx.fillStyle = '#e2e8f0';
            ctx.fill();

            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = 1;
            ctx.shadowColor = '#a855f7';
            ctx.shadowBlur = 5;
            ctx.stroke();

            ctx.restore();
        };

        // --- POSES REFINED (Upper Body Focus) ---
        if (state === 'WARNING_PHASE') {
            // POSE 1: CHARGE (TIGHT Cross)
            // No body tilt, just arms tight across chest
            drawBlade(-5, -45, Math.PI / 3); // Left arm crossed UP-RIGHT
            drawBlade(15, -45, -Math.PI / 3); // Right arm crossed UP-LEFT
        }
        else if (state === 'ATTACK_RECOVERY' || state === 'AMBUSH_STRIKE') {
            // POSE 2: EXECUTION SLASH (Wide X)
            // Arms flung WAY out
            drawBlade(-35, -40, -Math.PI * 0.6); // Left arm way out
            drawBlade(45, -40, Math.PI * 0.6);   // Right arm way out
        }
        else {
            // IDLE / RUN
            // Left Hand (Back)
            drawBlade(-15, -25 + Math.cos(t) * 2, -0.5 + Math.sin(t) * 0.2);
            // Right Hand (Front)
            drawBlade(20, -25 + Math.sin(t) * 2, 0.5 + Math.cos(t) * 0.2);
        }
    }
}
