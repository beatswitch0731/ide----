import { Entity, PropType } from '@/types';

export const drawProp = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    if (p.propType === PropType.BARREL) {
        const sway = Math.sin(time * 0.05) * 0.1;
        ctx.rotate(sway);

        const tasselSway = Math.sin(time * 0.1 + 1) * 3;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(0, 15);
        ctx.lineTo(0 + tasselSway, 30);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#b91c1c';
        ctx.stroke();

        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.arc(0 + tasselSway, 30, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0 + tasselSway, 30);
        ctx.lineTo(-3 + tasselSway * 1.2, 40);
        ctx.lineTo(3 + tasselSway * 1.2, 40);
        ctx.fill();

        const pulse = Math.sin(time * 0.1) * 0.5 + 0.5;
        const glowGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 16);
        glowGrad.addColorStop(0, '#facc15');
        glowGrad.addColorStop(0.6, '#ef4444');
        glowGrad.addColorStop(1, '#991b1b');

        ctx.fillStyle = glowGrad;
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 10 + pulse * 10;

        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = 'rgba(69, 10, 10, 0.3)';
        ctx.lineWidth = 1;

        ctx.beginPath();
        ctx.ellipse(0, -8, 11, 3, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, 8, 11, 3, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#451a03';
        ctx.fillRect(-8, -19, 16, 4);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-6, -20, 12, 2);

        ctx.fillStyle = '#451a03';
        ctx.fillRect(-6, 16, 12, 3);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-4, 18, 8, 2);

        ctx.fillStyle = '#fef08a';
        ctx.globalAlpha = 0.8 + pulse * 0.2;
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;

        if (pulse > 0.8) {
            ctx.strokeStyle = 'rgba(254, 202, 202, 0.3)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(0, 0, 18, 0, Math.PI * 2);
            ctx.stroke();
        }

    }
    else if (p.propType === PropType.CHEST) {
        const wobble = p.propActive ? Math.sin(time * 0.05) * 1.5 : 0;
        ctx.translate(0, wobble);

        const width = 36;
        const height = 24;
        const depth = 8;

        ctx.fillStyle = '#78350f';
        ctx.fillRect(-width / 2, -height / 2, width, height);

        ctx.fillStyle = '#451a03';
        ctx.fillRect(-width / 2, -5, width, 1);
        ctx.fillRect(-width / 2, 5, width, 1);

        ctx.fillStyle = '#f59e0b';
        const cSize = 4;
        ctx.fillRect(-width / 2, -height / 2, cSize, height);
        ctx.fillRect(width / 2 - cSize, -height / 2, cSize, height);

        const lidGrad = ctx.createLinearGradient(0, -height / 2 - depth, 0, -height / 2);
        lidGrad.addColorStop(0, '#a16207');
        lidGrad.addColorStop(1, '#713f12');
        ctx.fillStyle = lidGrad;
        ctx.beginPath();
        ctx.arc(0, -height / 2, width / 2, Math.PI, 0);
        ctx.fill();

        ctx.fillStyle = '#fcd34d';
        ctx.fillRect(-4, -height / 2 - depth + 2, 8, height + depth - 2);

        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(0, -2, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(0, -2, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(0, -3, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, -3); ctx.lineTo(1.5, 1); ctx.lineTo(-1.5, 1);
        ctx.fill();

        if (p.propActive && Math.random() > 0.92) {
            ctx.fillStyle = '#fff';
            const sx = (Math.random() - 0.5) * width * 1.2;
            const sy = (Math.random() - 0.5) * height * 1.5 - 10;
            ctx.beginPath();
            ctx.moveTo(sx, sy - 2); ctx.lineTo(sx + 1, sy); ctx.lineTo(sx, sy + 2); ctx.lineTo(sx - 1, sy);
            ctx.fill();
        }
    }

    ctx.restore();
};
