/**
 * Mage (玄门) Skills Configuration
 * 兼容旧 UI/战斗入口的轻量配置。
 *
 * 职业定位、技能阶段、进化分支与制图资产合同统一维护在
 * src/features/characters/mage/MageSkillSystem.ts。
 */

import { Skill } from '../../types';
import { MAGE_SKILL_SYSTEM } from '../../src/features/characters/mage/MageSkillSystem';

export const MAGE_SKILLS: Skill[] = MAGE_SKILL_SYSTEM.map(skill => ({
    id: skill.id,
    name: skill.name,
    description: skill.description,
    cooldown: skill.cooldownMs,
    unlockLevel: skill.unlockLevel,
    icon: skill.icon,
}));
