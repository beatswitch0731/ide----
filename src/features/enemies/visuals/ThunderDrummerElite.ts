import { IEnemyEntity } from "../EnemyRenderer";

/**
 * ThunderDrummerElite - The Abyssal Thunder God
 * 
 * Visual Style: "Mist Stalker Quality" - High fidelity, gradients, neon glow.
 * Theme: Dark Robes, Floating Raijin Drums, Lightning Aura.
 */
export class ThunderDrummerElite {
    private ctx: CanvasRenderingContext2D;
    private entity: IEnemyEntity;
    private time: number;

    constructor(ctx: CanvasRenderingContext2D, entity: IEnemyEntity) {
        this.ctx = ctx;
        this.entity = entity;
        this.time = Date.now();
    }

    public render() {
        this.ctx.save();
        this.ctx.translate(this.entity.pos.x, this.entity.pos.y);

        // Facing
        this.ctx.scale(this.entity.facing, 1);

        // Float Animation (Heavier than Mist Stalker)
        const floatY = Math.sin(this.time * 0.004) * 4;
        this.ctx.translate(0, floatY);

        // Draw Layers
        this.drawLightningAura();
        this.drawFloatingDrums(); // Behind
        this.drawRobes();
        this.drawHead();
        this.drawHands(); // Playing drums

        this.ctx.restore();
    }

    /**
     * Skill 1/3 Effect: Subtle Lightning energy around body
     */
    private drawLightningAura() {
        const { ctx, time } = this;
        // Random lightning crackles
        if (Math.random() < 0.1) {
            ctx.save();
            ctx.strokeStyle = '#22d3ee'; // Neon Cyan
            ctx.lineWidth = 2;
            ctx.shadowColor = '#06b6d4';
            ctx.shadowBlur = 10;

            ctx.beginPath();
            const startAngle = Math.random() * Math.PI * 2;
            const r = 40;
            let x = Math.cos(startAngle) * r;
            let y = Math.sin(startAngle) * r;
            ctx.moveTo(x, y);

            // Jagged line
            for (let i = 0; i < 3; i++) {
                x += (Math.random() - 0.5) * 20;
                y += (Math.random() - 0.5) * 20;
                ctx.lineTo(x, y);
            }
            ctx.stroke();
            ctx.restore();
        }

        // Inner Glow
        const pulse = Math.sin(time * 0.005) * 0.5 + 0.5;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = `rgba(34, 211, 238, ${0.1 * pulse})`;
        ctx.beginPath();
        ctx.arc(0, 0, 50, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    /**
     * Floating Drums (Raijin Arc)
     */
    private drawFloatingDrums() {
        const { ctx, time } = this;
        const drumCount = 3;
        const radius = 50;

        ctx.save();
        // Slow rotation of the drum arc
        const sway = Math.sin(time * 0.002) * 0.2;
        ctx.rotate(sway);

        for (let i = 0; i < drumCount; i++) {
            // Arc distribution: -60 deg to +60 deg
            const angle = (i - 1) * (Math.PI / 4) - Math.PI / 2; // Top arc
            const dx = Math.cos(angle) * radius;
            const dy = Math.sin(angle) * radius + 10; // Slightly lower

            this.drawSingleDrum(dx, dy);
        }
        ctx.restore();
    }

    private drawSingleDrum(x: number, y: number) {
        const { ctx } = this;
        const r = 12;

        ctx.save();
        ctx.translate(x, y);

        // Drum Body (Gold/Dark)
        const grad = ctx.createRadialGradient(-5, -5, 0, 0, 0, r);
        grad.addColorStop(0, '#fcd34d'); // Light Gold
        grad.addColorStop(0.5, '#b45309'); // Dark Gold
        grad.addColorStop(1, '#1e1b4b'); // Shadow

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        // Rim
        ctx.strokeStyle = '#fffbeb';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Tomoe Symbol / Rune (Neon)
        ctx.fillStyle = '#22d3ee';
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    /**
     * Body: Voluminous Dark Robes (Mist Stalker Style gradients)
     */
    private drawRobes() {
        const { ctx } = this;

        // Main Robe Body
        ctx.beginPath();
        ctx.moveTo(-15, -20); // Neck L
        ctx.lineTo(15, -20);  // Neck R
        ctx.lineTo(25, 10);   // Shoulder R
        ctx.lineTo(20, 40);   // Hem R
        ctx.lineTo(0, 45);    // Hem Center (Pointy)
        ctx.lineTo(-20, 40);  // Hem L
        ctx.lineTo(-25, 10);  // Shoulder L
        ctx.closePath();

        // Deep Abyssal Gradient
        const grad = ctx.createLinearGradient(0, -20, 0, 40);
        grad.addColorStop(0, '#312e81'); // Indigo 900
        grad.addColorStop(1, '#0f172a'); // Slate 900
        ctx.fillStyle = grad;
        ctx.fill();

        // Rim Light (Neon)
        ctx.strokeStyle = '#6366f1'; // Indigo 500
        ctx.lineWidth = 1;
        ctx.shadowColor = '#818cf8';
        ctx.shadowBlur = 8;
        ctx.stroke();
        ctx.shadowBlur = 0; // Reset

        // Inner sash/details
        ctx.fillStyle = '#1e1b4b';
        ctx.beginPath();
        ctx.moveTo(-5, -20);
        ctx.lineTo(5, -20);
        ctx.lineTo(8, 43);
        ctx.lineTo(-8, 43);
        ctx.fill();
    }

    /**
     * Head: Hidden in hood/helmet, glowing eyes
     */
    private drawHead() {
        const { ctx } = this;
        ctx.save();
        ctx.translate(0, -25);

        // Helmet/Hood Shape
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(-12, -15); // Wide top
        ctx.quadraticCurveTo(0, -20, 12, -15);
        ctx.lineTo(10, 0);
        ctx.lineTo(0, 5); // Chin
        ctx.closePath();

        ctx.fillStyle = '#0f172a'; // Dark
        ctx.fill();
        ctx.strokeStyle = '#fbbf24'; // Gold Trim
        ctx.lineWidth = 1;
        ctx.stroke();

        // Glowing Eyes
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#e0f2fe';

        ctx.beginPath();
        ctx.moveTo(-5, -5); ctx.lineTo(-2, -3); ctx.lineTo(-6, -2); ctx.fill(); // L
        ctx.beginPath();
        ctx.moveTo(5, -5); ctx.lineTo(2, -3); ctx.lineTo(6, -2); ctx.fill(); // R

        ctx.restore();
    }

    private drawHands() {
        const { ctx, time } = this;
        const beat = Math.sin(time * 0.01) * 5;

        // Hands holding drumsticks
        const drawHand = (x: number, y: number, angle: number) => {
            ctx.save();
            ctx.translate(x, y + beat);
            ctx.rotate(angle);

            // Stick
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, -20);
            ctx.stroke();

            // Hand
            ctx.fillStyle = '#475569';
            ctx.beginPath();
            ctx.arc(0, 0, 4, 0, Math.PI * 2);
            ctx.fill();

            // Tip Glow
            ctx.shadowColor = '#22d3ee';
            ctx.shadowBlur = 5;
            ctx.fillStyle = '#22d3ee';
            ctx.beginPath();
            ctx.arc(0, -20, 2, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        };

        drawHand(-20, 0, -0.5);
        drawHand(20, 0, 0.5);
    }
}
