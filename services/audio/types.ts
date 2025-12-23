/**
 * Audio Types
 * 音频系统类型定义
 */

/**
 * BGM Track Definition
 * BGM 曲目定义
 */
export interface BgmTrack {
    id: string;
    filename: string;
    name: string;
    path: string;
    blobUrl?: string;
    size: number;
    sizeFormatted: string;
    duration?: number;
    isUserTrack?: boolean;
}

/**
 * Playback State for External BGM
 * 外部 BGM 播放状态
 */
export interface PlaybackState {
    trackId: string;
    position: number;
    savedAt: number;
}

/**
 * Audio Playback Mode
 * 音频播放模式
 */
export type AudioPlaybackMode = 'PROCEDURAL' | 'EXTERNAL';

/**
 * BGM Style for Procedural Music
 * 程序化音乐风格
 */
export type BgmStyle = 'COMFORTABLE' | 'SPIRIT' | 'SUNFLOWER' | 'TIANYA';

/**
 * SFX Categories
 * 音效类别
 */
export type SfxCategory =
    | 'SHOOT'
    | 'IMPACT'
    | 'SKILL'
    | 'UI'
    | 'AMBIENT'
    | 'VOICE';
