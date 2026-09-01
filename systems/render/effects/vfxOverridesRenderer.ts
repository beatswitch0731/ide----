import { drawSpineVfx } from '../../../utils/SpineRuntimeLoader';
import { Entity } from '../../../types';

/**
 * 内存态序列帧/Spine特效拦截重写渲染 (V2.1 解耦版)
 * 
 * @returns boolean - 是否拦截成功
 */
export function tryRenderVfxOverride(
  ctx: CanvasRenderingContext2D,
  p: Entity
): boolean {
  const overrides = (globalThis as any).tempVfxOverrides;
  if (!overrides || !p.projectileType || !overrides.has(p.projectileType)) {
    return false;
  }

  const vfx = overrides.get(p.projectileType);
  
  // 计算当前生命周期进度
  const duration = p.duration !== undefined ? p.duration : 60;
  const maxDuration = p.maxDuration || 60;
  const progress = Math.min(1.0, Math.max(0.0, (maxDuration - duration) / maxDuration));
  
  // 计算角度
  let angle = 0;
  if (p.velocity && (Math.abs(p.velocity.x) > 0.01 || Math.abs(p.velocity.y) > 0.01)) {
    angle = Math.atan2(p.velocity.y, p.velocity.x);
  } else if (p.facing !== undefined) {
    angle = p.facing;
  }

  if (vfx.isSpine && vfx.spineAsset) {
    // Spine 骨骼动画分支绘制
    drawSpineVfx(
      ctx,
      vfx.spineAsset,
      p.pos.x,
      p.pos.y,
      angle,
      vfx.scale || 1.0,
      progress,
      vfx.blendMode,
      vfx.anchorX || 0,
      vfx.anchorY || 0
    );
  } else if (vfx.frames && vfx.frames.length > 0) {
    // 传统序列帧分支绘制
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    if (vfx.blendMode) {
      ctx.globalCompositeOperation = vfx.blendMode;
    }
    ctx.rotate(angle);
    const scale = vfx.scale || 1.0;
    ctx.scale(scale, scale);

    const totalFrames = vfx.totalFrames || vfx.frames.length;
    const frameIndex = Math.floor(progress * totalFrames) % totalFrames;
    const frameCanvas = vfx.frames[frameIndex];

    if (frameCanvas) {
      const w = frameCanvas.width;
      const h = frameCanvas.height;
      const ax = vfx.anchorX !== undefined ? vfx.anchorX : 0;
      const ay = vfx.anchorY !== undefined ? vfx.anchorY : 0;
      ctx.drawImage(frameCanvas, -w / 2 + ax, -h / 2 + ay);
    }
    ctx.restore();
  }
  
  return true;
}
