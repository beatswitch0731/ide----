/**
 * Audio System - Unified Entry Point
 * 音频系统 - 统一入口
 * 
 * ## 使用方式
 * 
 * ```typescript
 * // 推荐 - 统一入口
 * import { audio } from '../services/audio';
 * audio.bgm.startComfortableBGM();
 * audio.sfx.playShoot('GUN');
 * 
 * // 兼容 - 直接导入
 * import NewAudioManager from '../services/audio';
 * import { audioManager } from '../services/audio';
 * ```
 */

// 导入原有系统
import AudioManager from '../AudioManager';
import { audioManager, AudioSystem } from '../audioSystem';

// ==================== 统一音频接口 ====================

/**
 * Unified Audio Interface
 * 统一音频接口
 */
export const audio = {
    /**
     * BGM System (Background Music)
     * 背景音乐系统
     */
    bgm: AudioManager,

    /**
     * SFX System (Sound Effects)
     * 音效系统 - 单例实例
     */
    sfx: audioManager,

    /**
     * Initialize both audio systems
     */
    init() {
        AudioManager.init();
        audioManager.init();
    },

    /**
     * Set muted state for both systems
     */
    setMuted(muted: boolean) {
        AudioManager.setMuted(muted);
        audioManager.setMuted(muted);
    },

    /**
     * Set SFX volume for both systems
     */
    setSfxVolume(volume: number) {
        AudioManager.setSfxVolume(volume);
        audioManager.setSfxVolume(volume);
    },

    /**
     * Set BGM volume
     */
    setBgmVolume(volume: number) {
        AudioManager.setBgmVolume(volume);
    }
};

// ==================== 兼容性导出 ====================

// AudioManager (BGM)
export { default as NewAudioManager } from '../AudioManager';
export { default } from '../AudioManager';

// AudioSystem (SFX)
export { audioManager, AudioSystem } from '../audioSystem';

// 类型
export * from './types';
