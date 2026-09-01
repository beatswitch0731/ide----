/**
 * VFX Live Overrides Configuration (持久化热设计特效覆盖配置)
 * 由 Mulerun 专属开发引擎自动生成和维护，记录所有被重写的 Spine 骨骼及序列帧特效物理偏移与动画数据。
 */

export interface LiveOverrideData {
    vfxId: string;
    vfxMode: 'SPRITE' | 'SPINE';
    scale: number;
    anchorX: number;
    anchorY: number;
    blendMode: string;
    fps?: number;
    // 序列帧配置
    rows?: number;
    cols?: number;
    imageSrc?: string; // 大图相对路径或 DataURL
    // Spine 配置
    spineJsonText?: string;
    spineAtlasText?: string;
    spineImageSrc?: string;
}

export const VFX_LIVE_OVERRIDES: Record<string, LiveOverrideData> = {
    // 默认空，由特效工坊微调持久化回写注入
};
