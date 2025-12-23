import { IEnemyEntity } from "../EnemyRenderer";

/**
 * MistStalkerElite - The Phantom Assassin
 * 
 * Visual Style: High speed, blurry borders, dark mystical theme.
 * Theme: Ninja/Assassin, Scarf, Dual Blades, Smoke effects.
 */
export class MistStalkerElite {
    private ctx: CanvasRenderingContext2D;
    private entity: IEnemyEntity;
    private time: number;

    constructor(ctx: CanvasRenderingContext2D, entity: IEnemyEntity) {
        this.ctx = ctx;
        this.entity = entity;
        this.time = (Date.now() / 1000) * 60; // Approximate frames
    }

    public render() {
        this.ctx.save();
        this.ctx.translate(this.entity.pos.x, this.entity.pos.y);

        // Facing
        this.ctx.scale(this.entity.facing, 1);

        // Breathing/Idle Animation
        const breath = Math.sin(this.time * 0.1) * 2;
        this.ctx.translate(0, breath);

        // Special State: Blur when moving fast or attacking
        if (this.entity.velocity && (Math.abs(this.entity.velocity.x) > 2 || Math.abs(this.entity.velocity.y) > 2)) {
            this.ctx.shadowColor = '#a855f7'; // Purple glow
            this.ctx.shadowBlur = 10;
        }

        this.drawCape();
        this.drawBody();
        this.drawHead();
        this.drawWeapons();

        this.ctx.restore();
    }

    private drawCape() {
        // Flowing long scarf/cape
        this.ctx.save();
        this.ctx.fillStyle = '#4c1d95'; // Violet 900
        this.ctx.beginPath();
        this.ctx.moveTo(10, -30);

        // Bezier for wind effect
        const wind = Math.sin(this.time * 0.2) * 10;
        this.ctx.quadraticCurveTo(40 + wind, -20, 50 + wind * 1.5, -50 + breath(this.time));
        this.ctx.lineTo(45 + wind, -10);
        this.ctx.quadraticCurveTo(20, 0, 10, -10);
        this.ctx.fill();
        this.ctx.restore();
    }

    private drawBody() {
        // Torso - Slim, armored
        this.ctx.fillStyle = '#171717'; // Neutral 900
        this.ctx.beginPath();
        this.ctx.ellipse(0, -20, 15, 25, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // Highlights/Armor
        this.ctx.fillStyle = '#262626';
        this.ctx.beginPath();
        this.ctx.arc(0, -30, 10, 0, Math.PI * 2); // Chest plate
        this.ctx.fill();
    }

    private drawHead() {
        // Hooded Head
        this.ctx.fillStyle = '#0f172a'; // Slate 900
        this.ctx.beginPath();
        this.ctx.arc(0, -45, 12, 0, Math.PI * 2);
        this.ctx.fill();

        // Glowing Eyes
        this.ctx.fillStyle = '#d8b4fe'; // Purple 300
        this.ctx.shadowColor = '#d8b4fe';
        this.ctx.shadowBlur = 5;
        this.ctx.beginPath();
        this.ctx.ellipse(4, -45, 3, 1.5, 0.2, 0, Math.PI * 2);
        this.ctx.fill();

        // Remove glow for rest
        this.ctx.shadowBlur = 0;
    }

    private drawWeapons() {
        // Dual daggers
        this.ctx.save();

        // Back Hand
        this.ctx.translate(-15, -20);
        this.ctx.rotate(Math.sin(this.time * 0.1) * 0.2);
        this.drawDagger();

        this.ctx.restore();

        this.ctx.save();
        // Front Hand
        this.ctx.translate(15, -20);
        this.ctx.rotate(-Math.sin(this.time * 0.1) * 0.2);
        this.drawDagger();
        this.ctx.restore();
    }

    private drawDagger() {
        this.ctx.fillStyle = '#e2e8f0'; // Silver
        this.ctx.beginPath();
        this.ctx.moveTo(0, 0);
        this.ctx.lineTo(5, 5);
        this.ctx.lineTo(2, 20); // Blade tip
        this.ctx.lineTo(0, 5);
        this.ctx.fill();
    }
}

function breath(t: number): number {
    return Math.sin(t * 0.1) * 2;
}
