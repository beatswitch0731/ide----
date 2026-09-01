/**
 * Spine Runtime Canvas Simulator (轻量级 Spine 2D 骨骼/序列帧动画 Canvas 模拟器)
 * 零第三方依赖，通过解析标准 Spine .json 动画与 .atlas 图集描述，实现 Canvas 2D 上的高保真渲染。
 */

export interface AtlasFrame {
    x: number;
    y: number;
    w: number;
    h: number;
    offsetX: number;
    offsetY: number;
    origW: number;
    origH: number;
    rotate: boolean;
}

export interface SpineAnimationKeyframe {
    time: number;
    name: string;
}

export interface SpineAssetInstance {
    id: string;
    image: HTMLImageElement;
    atlas: Map<string, AtlasFrame>;
    animations: Map<string, SpineAnimationKeyframe[]>;
    totalDuration: number; // 动画总时长 (秒)
}

/**
 * 极简 .atlas 格式解析器
 */
export const parseSpineAtlas = (atlasText: string): Map<string, AtlasFrame> => {
    const frames = new Map<string, AtlasFrame>();
    const lines = atlasText.split(/\r?\n/);
    
    let currentFrameName: string | null = null;
    let currentFrame: Partial<AtlasFrame> = {};

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        // 如果是不带冒号的一行，且不是以png结尾，说明是帧名称
        if (!line.includes(':') && !line.endsWith('.png')) {
            if (currentFrameName && currentFrame.w !== undefined) {
                frames.set(currentFrameName, currentFrame as AtlasFrame);
            }
            currentFrameName = line;
            currentFrame = { rotate: false, offsetX: 0, offsetY: 0 };
            continue;
        }

        if (line.startsWith('rotate:')) {
            currentFrame.rotate = line.split(':')[1].trim() === 'true';
        } else if (line.startsWith('xy:')) {
            const parts = line.split(':')[1].split(',').map(p => parseInt(p.trim()));
            currentFrame.x = parts[0];
            currentFrame.y = parts[1];
        } else if (line.startsWith('size:')) {
            const parts = line.split(':')[1].split(',').map(p => parseInt(p.trim()));
            currentFrame.w = parts[0];
            currentFrame.h = parts[1];
        } else if (line.startsWith('orig:')) {
            const parts = line.split(':')[1].split(',').map(p => parseInt(p.trim()));
            currentFrame.origW = parts[0];
            currentFrame.origH = parts[1];
        } else if (line.startsWith('offset:')) {
            const parts = line.split(':')[1].split(',').map(p => parseInt(p.trim()));
            currentFrame.offsetX = parts[0];
            currentFrame.offsetY = parts[1];
        }
    }

    // 保存最后一帧
    if (currentFrameName && currentFrame.w !== undefined) {
        frames.set(currentFrameName, currentFrame as AtlasFrame);
    }

    return frames;
};

/**
 * 极简 Spine JSON 骨骼文件解析器 (提取 attachment 序列轴动画)
 */
export const parseSpineJson = (jsonText: string): { animations: Map<string, SpineAnimationKeyframe[]>; maxTime: number } => {
    const animationMap = new Map<string, SpineAnimationKeyframe[]>();
    let maxTime = 0.5; // 默认 0.5 秒

    try {
        const data = JSON.parse(jsonText);
        if (data.animations) {
            for (const [animName, animData] of Object.entries(data.animations)) {
                const keyframes: SpineAnimationKeyframe[] = [];
                const slots = (animData as any).slots;
                
                if (slots) {
                    // 提取第一个有 attachment 关键帧的插槽
                    for (const [_, slotData] of Object.entries(slots)) {
                        const attachments = (slotData as any).attachment;
                        if (attachments && Array.isArray(attachments)) {
                            attachments.forEach((k: any) => {
                                keyframes.push({
                                    time: parseFloat(k.time) || 0,
                                    name: k.name || ''
                                });
                                if (parseFloat(k.time) > maxTime) {
                                    maxTime = parseFloat(k.time);
                                }
                            });
                            break; // 仅需要关键帧轨
                        }
                    }
                }
                
                // 按时间从早到晚排序
                keyframes.sort((a, b) => a.time - b.time);
                animationMap.set(animName, keyframes);
            }
        }
    } catch (e) {
        console.error("[SpineRuntimeLoader] Failed to parse Spine JSON:", e);
    }

    return { animations: animationMap, maxTime };
};

/**
 * 绘制 Spine 动画实例到 Canvas 上
 */
export const drawSpineVfx = (
    ctx: CanvasRenderingContext2D,
    asset: SpineAssetInstance,
    x: number,
    y: number,
    angle: number,
    scale: number,
    progress: number, // 动画进度: 0.0 到 1.0
    blendMode?: GlobalCompositeOperation,
    anchorX = 0,
    anchorY = 0
) => {
    const animationName = 'active'; // 默认播放 active 动作
    const keyframes = asset.animations.get(animationName) || asset.animations.get(Array.from(asset.animations.keys())[0]);
    if (!keyframes || keyframes.length === 0) return;

    // 根据进度换算当前动画时间
    const currentTime = progress * asset.totalDuration;

    // 线性查寻对应的 attachment frame 名称
    let activeFrameName = keyframes[0].name;
    for (let i = 0; i < keyframes.length; i++) {
        if (currentTime >= keyframes[i].time) {
            activeFrameName = keyframes[i].name;
        } else {
            break;
        }
    }

    const frame = asset.atlas.get(activeFrameName);
    if (!frame) return;

    // 执行 Canvas 2D 绘图
    ctx.save();
    ctx.translate(x + anchorX, y + anchorY); // 应用偏置偏移
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    if (blendMode) {
        ctx.globalCompositeOperation = blendMode;
    }

    // 计算绘制原点偏置，使其对齐重心 (Anchor)
    const dw = frame.w;
    const dh = frame.h;
    const dx = -dw / 2 + frame.offsetX;
    const dy = -dh / 2 + frame.offsetY;

    if (frame.rotate) {
        // 如果 Spine 纹理集对其进行了 90 度顺时针旋转，需作反向旋转绘制
        ctx.rotate(-Math.PI / 2);
        ctx.drawImage(
            asset.image,
            frame.x, frame.y, frame.h, frame.w, // 注意宽高互换
            dy, -dx - dw, frame.h, frame.w
        );
    } else {
        ctx.drawImage(
            asset.image,
            frame.x, frame.y, frame.w, frame.h,
            dx, dy, dw, dh
        );
    }

    ctx.restore();
};
