import { CharacterClass } from '../types';

export interface ProTip {
    text: string;
    color: string;
    characterClass?: CharacterClass; // If undefined, it's a general tip
    isSlowTip?: boolean; // [NEW] For special tips that scroll 50% slower
}

// General Tips (shown to all players)
const GENERAL_TIPS: ProTip[] = [
    { text: "🎮 【操作指南】 WASD 移动 | 数字键 1-2-3-4 释放技能 | Shift 闪避", color: '#fbbf24', isSlowTip: true }, // [NEW] Controls Tip
    { text: "🏛️ 经验满级后需前往【圣坛】突破等级! (按M查看地图)", color: '#22d3ee', isSlowTip: true }, // [NEW] Altar Tip
    { text: "💡 设置面板可切换外部BGM播放器，支持自定义歌单!", color: '#60a5fa' },
    { text: "🎰 【勇敢者转盘】 每波结束后出现，消耗生命值抽取强力属性!", color: '#a78bfa' }, // [NEW] Roulette Tip
    { text: "🪓 【探险技能】 按 F 键可开山伐木，开辟捷径或寻找隐藏资源!", color: '#84cc16' }, // [NEW] Interaction Tip
    { text: "👹 清完波次后Boss会在Boss祭坛刷新，靠近交互召唤!", color: '#ef4444' },
    { text: "⬆️ 每两级会解锁技能进化选项，优先选择核心流派!", color: '#facc15' },
    { text: "🚢 击败Boss后会出现幽冥渡船，可前往下一区域", color: '#3b82f6' },
];

// Samurai (剑7) Specific Tips
const SAMURAI_TIPS: ProTip[] = [
    { text: "⚔️ [剑7] 长按2技能可叠加飞剑数量，最多5把!", color: '#22d3ee', characterClass: CharacterClass.SAMURAI },
    { text: "🌀 [剑7] 3技能冲刺有无敌帧，可穿越Boss攻击!", color: '#a78bfa', characterClass: CharacterClass.SAMURAI },
    { text: "💨 [剑7] 4技能(七之太刀)期间完全无敌，用于躲大招!", color: '#f472b6', characterClass: CharacterClass.SAMURAI },
    { text: "🔥 [剑7] 居合蓄力(长按普攻)后释放1技能伤害加倍!", color: '#fbbf24', characterClass: CharacterClass.SAMURAI },
];

// Gunner (西部枪手) Specific Tips
const GUNNER_TIPS: ProTip[] = [
    { text: "🔫 [枪手] 按 R 键可手动换弹，战斗间隙主动换弹!", color: '#f97316', characterClass: CharacterClass.GUNNER },
    { text: "⚡ [枪手] 弹药耗尽时会强制换弹，注意弹药条颜色!", color: '#fcd34d', characterClass: CharacterClass.GUNNER },
    { text: "🎯 [枪手] 4技能(午时已到)会自动锁定全屏敌人!", color: '#ef4444', characterClass: CharacterClass.GUNNER },
    { text: "💥 [枪手] 3技能(TNT)可炸毁Boss触手群!", color: '#fb923c', characterClass: CharacterClass.GUNNER },
];

// Mage (玄士) Specific Tips
const MAGE_TIPS: ProTip[] = [
    { text: "📜 [玄士] 1技能可多次叠加标记，再次按1引爆全部!", color: '#fbbf24', characterClass: CharacterClass.MAGE },
    { text: "🌌 [玄士] 2技能(神罗天征)可吸附敌人，配合3技能!", color: '#8b5cf6', characterClass: CharacterClass.MAGE },
    { text: "🌠 [玄士] 4技能(地爆天星)全局引力，可打断Boss冲撞!", color: '#c4b5fd', characterClass: CharacterClass.MAGE },
    { text: "☯️ [玄士] 普攻符咒会自动追踪敌人，专注走位即可!", color: '#60a5fa', characterClass: CharacterClass.MAGE },
];

/**
 * Get a randomized list of tips for the given character class.
 * Returns a mix of general tips and class-specific tips.
 */
export const getTipsForClass = (charClass: CharacterClass): ProTip[] => {
    let classTips: ProTip[] = [];
    switch (charClass) {
        case CharacterClass.SAMURAI:
            classTips = SAMURAI_TIPS;
            break;
        case CharacterClass.GUNNER:
            classTips = GUNNER_TIPS;
            break;
        case CharacterClass.MAGE:
            classTips = MAGE_TIPS;
            break;
    }

    // [NEW] Always include the controls tip (first item) + 1-2 random general tips
    const controlsTip = GENERAL_TIPS[0]; // 操作指南，始终显示
    const otherGeneralTips = GENERAL_TIPS.slice(1); // 其他通用提示
    const shuffledGeneral = [...otherGeneralTips].sort(() => 0.5 - Math.random()).slice(0, 2);
    const shuffledClass = [...classTips].sort(() => 0.5 - Math.random()).slice(0, 3);

    // 操作指南放在最前面，确保玩家第一时间看到
    return [controlsTip, ...shuffledClass, ...shuffledGeneral];
};
