/**
 * HUD Renderer - 界面渲染模块
 * 
 * 职责: 渲染游戏内 HUD（血条、冷却指示器、小地图标记等）
 */

/**
 * 渲染玩家血条 (屏幕顶部)
 */
export const renderPlayerHealthBar = (
    ctx: CanvasRenderingContext2D,
    currentHp: number,
    maxHp: number,
    x: number,
    y: number,
    width: number = 200,
    height: number = 20
): void => {
    ctx.save();

    const ratio = Math.max(0, currentHp / maxHp);
    const borderRadius = 4;

    // 背景
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, borderRadius);
    ctx.fill();

    // 血量填充
    if (ratio > 0) {
        const hpColor = ratio > 0.5 ? '#22c55e' : ratio > 0.25 ? '#f59e0b' : '#ef4444';
        ctx.fillStyle = hpColor;
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, (width - 4) * ratio, height - 4, borderRadius - 1);
        ctx.fill();
    }

    // 边框
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, borderRadius);
    ctx.stroke();

    // 文字
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.floor(currentHp)} / ${maxHp}`, x + width / 2, y + height / 2);

    ctx.restore();
};

/**
 * 渲染技能槽
 */
export const renderSkillSlot = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    cooldownRatio: number,
    keyLabel: string,
    iconColor: string = '#3b82f6'
): void => {
    ctx.save();

    // 背景
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(x, y, size, size);

    // 技能图标区域
    ctx.fillStyle = iconColor;
    ctx.fillRect(x + 4, y + 4, size - 8, size - 8);

    // 冷却遮罩
    if (cooldownRatio > 0) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        const maskHeight = (size - 8) * cooldownRatio;
        ctx.fillRect(x + 4, y + 4, size - 8, maskHeight);
    }

    // 边框
    ctx.strokeStyle = cooldownRatio > 0 ? '#6b7280' : '#f59e0b';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, size, size);

    // 按键标签
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(keyLabel, x + size / 2, y + size - 2);

    ctx.restore();
};

/**
 * 渲染经验条
 */
export const renderExpBar = (
    ctx: CanvasRenderingContext2D,
    currentExp: number,
    maxExp: number,
    x: number,
    y: number,
    width: number = 300,
    height: number = 8
): void => {
    ctx.save();

    const ratio = Math.min(1, currentExp / maxExp);

    // 背景
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(x, y, width, height);

    // 经验填充
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(x + 1, y + 1, (width - 2) * ratio, height - 2);

    // 发光效果
    if (ratio > 0) {
        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 10;
        ctx.fillRect(x + 1, y + 1, (width - 2) * ratio, height - 2);
        ctx.shadowBlur = 0;
    }

    ctx.restore();
};

/**
 * 渲染等级指示器
 */
export const renderLevelIndicator = (
    ctx: CanvasRenderingContext2D,
    level: number,
    x: number,
    y: number,
    radius: number = 20
): void => {
    ctx.save();

    // 光环
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#1e1b4b';
    ctx.fill();
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 等级数字
    ctx.fillStyle = '#f5f3ff';
    ctx.font = 'bold 16px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(level.toString(), x, y);

    ctx.restore();
};

/**
 * 渲染 Buff 状态栏 (LoL 风格)
 * 显示在经验条上方
 */
export const renderBuffIcons = (
    ctx: CanvasRenderingContext2D,
    activeBuffs: Partial<Record<string, number>>, // Key is BuffType string
    centerX: number,
    yBottom: number
): void => {
    if (!activeBuffs) return;

    // Config
    const iconSize = 24;
    const padding = 12; // Space between icons
    const barHeight = 3;

    // Get active buffs
    const buffs = Object.entries(activeBuffs).filter(([_, duration]) => duration > 0);
    if (buffs.length === 0) return;

    // Calculate total width to center
    const totalWidth = buffs.length * iconSize + (buffs.length - 1) * padding;
    let startX = centerX - totalWidth / 2;

    ctx.save();

    // Font setup
    ctx.font = 'bold 10px Arial';
    ctx.textAlign = 'center';

    buffs.forEach(([type, duration], index) => {
        const x = startX + index * (iconSize + padding);
        const y = yBottom - iconSize - 5; // Above XP bar

        // 1. Icon Circle Background
        ctx.beginPath();
        ctx.arc(x + iconSize / 2, y + iconSize / 2, iconSize / 2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();

        // 2. Icon (Emoji or Color Code placeholder)
        // In real impl, draw Image. Here use Emoji text based on type
        let emoji = '?';
        let color = '#fff';
        let maxDuration = 60000;

        switch (type) {
            case 'POISON': emoji = '☠️'; color = '#ef4444'; maxDuration = 30000; break;
            case 'MIRE': emoji = '🐌'; color = '#78350f'; maxDuration = 30000; break;
            case 'VITALITY': emoji = '❤️'; color = '#10b981'; maxDuration = 60000; break;
            case 'VIOLENCE': emoji = '⚔️'; color = '#f59e0b'; maxDuration = 60000; break;
            case 'POLYMORPH': emoji = '🐔'; color = '#d946ef'; maxDuration = 45000; break;
            case 'GOLD_RUSH': emoji = '💰'; color = '#facc15'; maxDuration = 45000; break;
        }

        ctx.fillStyle = '#fff';
        ctx.textBaseline = 'middle';
        ctx.fillText(emoji, x + iconSize / 2, y + iconSize / 2 + 1);

        // 3. Duration Bar (Tiny arc or line under)
        const ratio = Math.max(0, Math.min(1, duration / maxDuration));

        // Circular border progress or line? "Small, refined progress bar"
        // Let's do a line under the circle
        ctx.fillStyle = '#374151';
        ctx.fillRect(x, y + iconSize + 2, iconSize, barHeight); // Bg

        ctx.fillStyle = color;
        ctx.fillRect(x, y + iconSize + 2, iconSize * ratio, barHeight); // Progress

        // 4. Timer Text (Stack count style or just let bar show it)
        // LoL places timer text inside or below. Let's keep it clean with just bar.
    });

    ctx.restore();
};
