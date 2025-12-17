
// systems/storyMapSystem.ts

let maskData: Uint8ClampedArray | null = null;
let maskWidth = 0;
let maskHeight = 0;
let isMaskLoaded = false;

// 初始化碰撞图
export function initCollisionMask(maskUrl: string) {
  isMaskLoaded = false;
  maskData = null;
  
  const img = new Image();
  img.src = maskUrl;
  img.onload = () => {
    // 创建一个看不见的 Canvas 来读取像素
    const maskCanvas = document.createElement('canvas');
    maskWidth = img.width;
    maskHeight = img.height;
    maskCanvas.width = maskWidth;
    maskCanvas.height = maskHeight;
    
    const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
    
    if (maskCtx) {
      maskCtx.drawImage(img, 0, 0);
      try {
          // 一次性读取所有像素数据到内存，避免每帧调用 getImageData 造成性能损耗
          const imageData = maskCtx.getImageData(0, 0, maskWidth, maskHeight);
          maskData = imageData.data;
          isMaskLoaded = true;
          console.log(`[StoryMap] Collision Mask Loaded! Size: ${maskWidth}x${maskHeight}`);
      } catch (e) {
          console.error("[StoryMap] Failed to read mask data (CORS or Error):", e);
      }
    }
  };
  img.onerror = (e) => {
      console.error("[StoryMap] Failed to load mask image:", maskUrl, e);
  };
}

/**
 * 核心检查函数
 * @param x 世界坐标 x
 * @param y 世界坐标 y
 * @returns true = 可以走 (白色), false = 撞墙 (黑色)
 */
export function canWalk(x: number, y: number): boolean {
  if (!isMaskLoaded || !maskData) return true; // 如果图还没加载好，默认允许通过

  const px = Math.floor(x);
  const py = Math.floor(y);

  // 边界检查
  if (px < 0 || px >= maskWidth || py < 0 || py >= maskHeight) {
      return false; // 超出地图边界视为撞墙
  }

  // 计算像素在数组中的索引 (RGBA 4个通道)
  const index = (py * maskWidth + px) * 4;

  // 获取红色通道 (R)。黑白图中，白色是 255，黑色是 0。
  const r = maskData[index];
  
  // 阈值判断：大于 100 算白色（可行走），小于等于 100 算黑色（障碍）
  return r > 100; 
}
