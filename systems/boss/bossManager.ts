/**
 * Boss Manager - 兼容层
 * 
 * 此文件从新位置重导出所有函数，保持旧导入路径可用
 * @deprecated 请使用 '../src/features/bosses/core' 导入
 */

export type { BossManagerState } from '../../src/features/bosses/core/BossManager';

export {
    createBossManagerState,
    checkPropActivation,
    canInteractWithProp,
    startBossIntro,
    updateBossIntro,
    findSafeSpawnPosition,
    spawnBoss,
    updateBoss,
    spawnBossReward,
    renderBossIntro
} from '../../src/features/bosses/core/BossManager';
