import { Entity, Vector2 } from '@/types';

/**
 * DummyRenderer
 * Renders a Target Dummy (演武人偶) for Training Mode.
 * Designed to look like a traditional Chinese training post (木人桩).
 */
export const DummyRenderer = {
    draw: (ctx: CanvasRenderingContext2D, dummy: Entity, time: number) => {
        const { pos, radius } = dummy;

        ctx.save();
        ctx.translate(pos.x, pos.y);

        // 1. Shadow
        ctx.beginPath();
        ctx.ellipse(0, radius - 5, radius * 1.2, radius * 0.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fill();

        // 2. Base (Floor attachment)
        ctx.fillStyle = '#451a03'; // Dark wood
        ctx.fillRect(-radius, radius - 8, radius * 2, 12);

        // 3. Main Post
        const postWidth = radius * 0.8;
        const postHeight = radius * 3;
        const gradient = ctx.createLinearGradient(-postWidth / 2, 0, postWidth / 2, 0);
        gradient.addColorStop(0, '#78350f');
        gradient.addColorStop(0.5, '#92400e');
        gradient.addColorStop(1, '#78350f');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(-postWidth / 2, -postHeight + radius, postWidth, postHeight, 4);
        ctx.fill();

        // 4. Arms (Wooden pegs)
        ctx.fillStyle = '#b45309';
        // Left arm
        ctx.beginPath();
        const armAngle = -0.2 + Math.sin(time * 0.05) * 0.02;
        ctx.rotate(armAngle);
        ctx.roundRect(-postWidth / 2 - radius * 1.5, -postHeight * 0.7, radius * 1.6, 12, 4);
        ctx.fill();
        ctx.setTransform(1, 0, 0, 1, 0, 0); // Reset for next arm
        ctx.translate(pos.x, pos.y);

        // Right arm
        ctx.beginPath();
        ctx.rotate(0.5);
        ctx.roundRect(postWidth / 2 - 5, -postHeight * 0.5, radius * 1.4, 10, 4);
        ctx.fill();

        // 5. Hit Flash Overlay
        if (dummy.hitFlash && dummy.hitFlash > 0) {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.translate(pos.x, pos.y);
            ctx.globalAlpha = Math.min(1.0, dummy.hitFlash / 10);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.roundRect(-postWidth / 2 - 2, -postHeight + radius - 2, postWidth + 4, postHeight + 4, 6);
            ctx.fill();
        }

        ctx.restore();
    }
};
