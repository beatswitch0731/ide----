/**
 * Combat Renderer - 战斗渲染模块
 * 
 * 职责: 渲染战斗相关效果（伤害数字、血条、技能指示器等）
 */

/**
 * 渲染伤害数字
 */
export const renderDamageNumber = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    damage: number,
    isCritical: boolean = false,
    progress: number = 0
): void => {
    ctx.save();

    const yOffset = -30 - progress * 50;
    const alpha = 1 - progress;

    ctx.translate(pos.x, pos.y + yOffset);
    ctx.globalAlpha = alpha;

    // 缩放效果 (暴击更大)
    const scale = isCritical ? 1.5 : 1;
    ctx.scale(scale, scale);

    // 阴影
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(damage.toString(), 2, 2);

    // 主文字
    ctx.fillStyle = isCritical ? '#ef4444' : '#ffffff';
    ctx.fillText(damage.toString(), 0, 0);

    ctx.globalAlpha = 1;
    ctx.restore();
};

/**
 * 渲染血条
 */
export const renderHealthBar = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    currentHp: number,
    maxHp: number,
    width: number = 40,
    height: number = 6
): void => {
    ctx.save();
    ctx.translate(pos.x - width / 2, pos.y - 30);

    const ratio = Math.max(0, currentHp / maxHp);

    // 背景
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, 0, width, height);

    // 血量
    const hpColor = ratio > 0.5 ? '#22c55e' : ratio > 0.25 ? '#f59e0b' : '#ef4444';
    ctx.fillStyle = hpColor;
    ctx.fillRect(1, 1, (width - 2) * ratio, height - 2);

    // 边框
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, width, height);

    ctx.restore();
};

/**
 * 渲染技能冷却指示器
 */
export const renderCooldownIndicator = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    cooldownRatio: number,
    size: number = 30
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);

    // 背景圆
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fill();

    // 冷却扇形遮罩
    if (cooldownRatio > 0) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, size, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cooldownRatio);
        ctx.closePath();
        ctx.fill();
    }

    ctx.restore();
};

/**
 * 渲染瞄准线
 */
export const renderAimLine = (
    ctx: CanvasRenderingContext2D,
    from: { x: number; y: number },
    to: { x: number; y: number },
    color: string = '#ef4444',
    dashed: boolean = true
): void => {
    ctx.save();

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.6;

    if (dashed) {
        ctx.setLineDash([10, 5]);
    }

    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    // 终点标记
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(to.x, to.y, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.restore();
};
