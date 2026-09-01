import React, { useState, useRef, useEffect } from 'react';
import { Upload, Play, Pause, RefreshCw, X, Pipette, Move, Check, HelpCircle } from 'lucide-react';
import { parseSpineAtlas, parseSpineJson, SpineAssetInstance, drawSpineVfx } from '../utils/SpineRuntimeLoader';
import {
    getMageVfxDefinitionForSource,
    getNextMageVfxSource,
    MAGE_VFX_STUDIO_PRESETS,
    type MageVfxStudioPreset,
} from '../src/features/characters/mage/MageVfxManifest';

interface VfxStudioProps {
    onClose: () => void;
    characterClass: string;
}

// 预设的游戏子弹/技能投射物类型及其关联的局内进化修饰符 (用于一键热绑定与符文模拟)
const VFX_TARGETS = [
    { id: 'SLASH_WAVE', name: '墨流·剑气斩 (Samurai S1 - 基础)', modifier: null },
    { id: 'SHADOW_ECHO', name: '影·双生 (Samurai S1 - 影子分支)', modifier: 'shadowEcho' },
    { id: 'INK_RIDER', name: '墨·踏浪 (Samurai S1 - 冲刺分支)', modifier: 'inkRider' },
    
    { id: 'DRAGON', name: '风雷天龙破 (Samurai S2 - 基础)', modifier: null },
    { id: 'SPIRIT_BLADE_V2', name: '御剑·流光随心 (Samurai S2 - 飞剑分支)', modifier: 'mindBlade' },
    
    { id: 'WIND_DRAGON', name: '风神腿·飓风 (Samurai S3 - 基础)', modifier: null },
    { id: 'TORNADO', name: '秘剑·风神 (Samurai S3 - 风神风卷分支)', modifier: 'windGod' },
    
    { id: 'HEAVEN_EXECUTION', name: '绝景·天剑降临 (Samurai S4 - 天剑分支)', modifier: 'heavenlySword' },
    
    { id: 'BULLET', name: '神机·加特林子弹 (Gunner Normal)', modifier: null },
    { id: 'TNT_BARREL', name: '神机·爆破火药桶 (Gunner S1)', modifier: null },
    { id: 'BIO_MISSILE', name: '神机·生化飞弹 (Gunner S2)', modifier: null },
    { id: 'SPIRIT_TALISMAN', name: '玄士·灵炁符 (普通攻击)', modifier: null },
    { id: 'MAGE_TALISMAN_IMPACT', name: '玄士·灵炁落印 (普攻命中)', modifier: null },
    { id: 'MAGE_SOUL_EDICT_IMPACT', name: '玄士·御符·镇魂敕 (技能 1)', modifier: null },
    { id: 'GRAVITY_VORTEX', name: '玄士·两仪·御气阵 (技能 2)', modifier: null },
    { id: 'VOID_RIFT', name: '玄士·北斗·镇星符阵 (技能 3)', modifier: null },
    { id: 'TIANGANG_ARRAY', name: '玄士·天罡·万符朝宗 (技能 4)', modifier: null },
];

type SpritePreset = MageVfxStudioPreset;
const XUANSHI_FORMAL_PRESETS = MAGE_VFX_STUDIO_PRESETS;

const MOCK_SPINE_PNG = '/aaapick/static_clean.png';
const MOCK_SPINE_ATLAS = `static_clean.png
size: 256,256
format: RGBA8888
filter: Linear,Linear
repeat: none
frame1
  rotate: false
  xy: 0, 0
  size: 128, 128
  orig: 128, 128
  offset: 0, 0
  index: -1
frame2
  rotate: false
  xy: 128, 0
  size: 128, 128
  orig: 128, 128
  offset: 0, 0
  index: -1
frame3
  rotate: false
  xy: 0, 128
  size: 128, 128
  orig: 128, 128
  offset: 0, 0
  index: -1
frame4
  rotate: false
  xy: 128, 128
  size: 128, 128
  orig: 128, 128
  offset: 0, 0
  index: -1`;

const MOCK_SPINE_JSON = `{
  "skeleton": { "spine": "3.8.75" },
  "animations": {
    "active": {
      "slots": {
        "vfx_slot": {
          "attachment": [
            { "time": 0.0, "name": "frame1" },
            { "time": 0.1, "name": "frame2" },
            { "time": 0.2, "name": "frame3" },
            { "time": 0.3, "name": "frame4" }
          ]
        }
      }
    }
  }
}`;

const VfxStudio: React.FC<VfxStudioProps> = ({ onClose, characterClass }) => {
    const isMageStudio = String(characterClass || '').toUpperCase().includes('MAGE');
    const visibleVfxTargets = isMageStudio
        ? VFX_TARGETS.filter((target) => target.name.startsWith('玄士·'))
        : VFX_TARGETS;

    // --- 状态控制 ---
    const [imageSrc, setImageSrc] = useState<string | null>(null);
    const [rows, setRows] = useState<number>(1);
    const [cols, setCols] = useState<number>(4);
    const [fps, setFps] = useState<number>(12);
    const [scale, setScale] = useState<number>(1.5);
    const [anchorX, setAnchorX] = useState<number>(0);
    const [anchorY, setAnchorY] = useState<number>(0);
    const [blendMode, setBlendMode] = useState<GlobalCompositeOperation>('source-over');
    const [targetVfxId, setTargetVfxId] = useState<string>('SLASH_WAVE');

    // Spine 生态状态与文件读取
    const [vfxMode, setVfxMode] = useState<'SPRITE' | 'SPINE'>('SPRITE');
    const [spineJsonText, setSpineJsonText] = useState<string | null>(null);
    const [spineAtlasText, setSpineAtlasText] = useState<string | null>(null);
    const [spineImageSrc, setSpineImageSrc] = useState<string | null>(null);
    const [spineAssetInstance, setSpineAssetInstance] = useState<any>(null);
    const [isSimulateRune, setIsSimulateRune] = useState<boolean>(true); // 默认开启符文进化模拟

    // 局内符文双向绑定状态
    const [runeState, setRuneState] = useState<Record<string, boolean>>({
        shadowEcho: false,
        inkRider: false,
        mindBlade: false,
        windGod: false,
        heavenlySword: false
    });

    // Spine Refs
    const spineJsonInputRef = useRef<HTMLInputElement>(null);
    const spineAtlasInputRef = useRef<HTMLInputElement>(null);
    const spinePngInputRef = useRef<HTMLInputElement>(null);

    // 一旦切换到 Spine 模式且资产为空，自动加载 Mock 骨骼
    useEffect(() => {
        if (vfxMode === 'SPINE' && !spineJsonText && !spineAtlasText && !spineImageSrc) {
            setSpineJsonText(MOCK_SPINE_JSON);
            setSpineAtlasText(MOCK_SPINE_ATLAS);
            setSpineImageSrc(MOCK_SPINE_PNG);
            console.log("[VfxStudio] Loaded default mock Spine asset");
        }
    }, [vfxMode, spineJsonText, spineAtlasText, spineImageSrc]);

    // 同步局内玩家当前的修饰符状态到工坊本地
    useEffect(() => {
        if ((globalThis as any).activePlayerRef?.current?.modifiers) {
            const mods = (globalThis as any).activePlayerRef.current.modifiers;
            setRuneState({
                shadowEcho: !!mods.shadowEcho,
                inkRider: !!mods.inkRider,
                mindBlade: !!mods.mindBlade,
                windGod: !!mods.windGod,
                heavenlySword: !!mods.heavenlySword
            });
        }
    }, [targetVfxId]);

    // 监听 Spine 上传，自动合装编译 Spine 资产
    useEffect(() => {
        if (!spineJsonText || !spineAtlasText || !spineImageSrc) return;

        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            try {
                const atlasMap = parseSpineAtlas(spineAtlasText);
                const { animations, maxTime } = parseSpineJson(spineJsonText);
                
                const asset: SpineAssetInstance = {
                    id: targetVfxId,
                    image: img,
                    atlas: atlasMap,
                    animations: animations,
                    totalDuration: maxTime
                };
                setSpineAssetInstance(asset);
                console.log("[VfxStudio] Spine Asset parsed & loaded successfully!", asset);
            } catch (e) {
                console.error("[VfxStudio] Failed to load Spine asset:", e);
                alert("Spine 配置文件解析失败，请检查文件格式！");
            }
        };
        img.src = spineImageSrc;
    }, [spineJsonText, spineAtlasText, spineImageSrc, targetVfxId]);

    // ChromaKey (去色) 控制
    const [chromaKeyColor, setChromaKeyColor] = useState<{ r: number; g: number; b: number } | null>(null);
    const [tolerance, setTolerance] = useState<number>(40);
    const [smoothness, setSmoothness] = useState<number>(15);
    const [isPipetteActive, setIsPipetteActive] = useState<boolean>(false);

    // 播放控制
    const [isPlaying, setIsPlaying] = useState<boolean>(true);
    const [currentFrame, setCurrentFrame] = useState<number>(0);
    const [previewFrameIndices, setPreviewFrameIndices] = useState<readonly number[] | null>(null);
    const [selectedMagePresetId, setSelectedMagePresetId] = useState<string | null>(null);

    // --- DOM Refs ---
    const fileInputRef = useRef<HTMLInputElement>(null);
    const sourceCanvasRef = useRef<HTMLCanvasElement>(null);
    const previewCanvasRef = useRef<HTMLCanvasElement>(null);
    const imageRef = useRef<HTMLImageElement | null>(null);
    const animationFrameRef = useRef<number | null>(null);

    // 缓存裁切出来的帧 (Canvas Element 数组)
    const framesCacheRef = useRef<HTMLCanvasElement[]>([]);

    // 1. 初始化 tempVfxOverrides
    useEffect(() => {
        if (!(globalThis as any).tempVfxOverrides) {
            (globalThis as any).tempVfxOverrides = new Map<string, any>();
        }
    }, []);

    const applySpritePreset = (preset: SpritePreset) => {
        setVfxMode('SPRITE');
        setImageSrc(preset.imageSrc);
        setRows(preset.rows);
        setCols(preset.cols);
        setFps(preset.fps);
        setScale(preset.scale);
        setAnchorX(preset.anchorX);
        setAnchorY(preset.anchorY);
        setBlendMode(preset.blendMode);
        setTargetVfxId(preset.targetVfxId);
        setPreviewFrameIndices(preset.frames);
        setSelectedMagePresetId(preset.id);
        setChromaKeyColor(null);
        setCurrentFrame(0);
        setIsPlaying(true);
    };

    // 2. 玄士进入工坊时直接加载正式 12 帧普攻；其他职业保留旧测试图。
    useEffect(() => {
        if (isMageStudio) {
            applySpritePreset(XUANSHI_FORMAL_PRESETS[0]);
            return;
        }
        setImageSrc('/aaapick/static_clean.png');
        setPreviewFrameIndices(null);
        setSelectedMagePresetId(null);
    }, [characterClass]);

    // 3. 处理图片源加载与渲染
    useEffect(() => {
        if (!imageSrc) return;

        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            imageRef.current = img;
            processAndRenderSource();
        };
        img.onerror = () => {
            const fallbackSource = getNextMageVfxSource(imageSrc);
            if (fallbackSource) setImageSrc(fallbackSource);
        };
        img.src = imageSrc;
    }, [imageSrc, rows, cols, chromaKeyColor, tolerance, smoothness]);

    useEffect(() => {
        if (!selectedMagePresetId || !imageSrc) return;
        const preset = XUANSHI_FORMAL_PRESETS.find(
            (candidate) => candidate.id === selectedMagePresetId,
        );
        if (!preset) return;
        const definition = getMageVfxDefinitionForSource(preset.assetId, imageSrc);
        const phase = definition.phases.find((candidate) => candidate.id === preset.phaseId);
        if (phase) setPreviewFrameIndices(phase.frames);
    }, [imageSrc, selectedMagePresetId]);

    // 核心处理函数：抠图并绘制左侧主图
    const processAndRenderSource = () => {
        const img = imageRef.current;
        const canvas = sourceCanvasRef.current;
        if (!img || !canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // 设置 Canvas 大小与原图一致
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        // 如果有点选的去色值，执行 ChromaKey 抠像
        if (chromaKeyColor) {
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imgData.data;
            const { r: tr, g: tg, b: tb } = chromaKeyColor;

            for (let i = 0; i < data.length; i += 4) {
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];

                // 计算欧氏色彩距离
                const dist = Math.sqrt((r - tr) ** 2 + (g - tg) ** 2 + (b - tb) ** 2);

                if (dist < tolerance) {
                    data[i + 3] = 0; // 设为完全透明
                } else if (dist < tolerance + smoothness) {
                    // 渐变边缘羽化
                    const fraction = (dist - tolerance) / smoothness;
                    data[i + 3] = Math.floor(fraction * 255);
                }
            }
            ctx.putImageData(imgData, 0, 0);
        }

        // --- 产生并缓存所有小帧的离屏 Canvas ---
        generateFrames(canvas);

        // 绘制辅助网格线
        drawGridLines(ctx, canvas.width, canvas.height);
    };

    // 辅助网格绘制
    const drawGridLines = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
        ctx.save();
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.6)'; // 红色辅助线
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);

        const cellW = w / cols;
        const cellH = h / rows;

        // 画列线
        for (let c = 1; c < cols; c++) {
            ctx.beginPath();
            ctx.moveTo(c * cellW, 0);
            ctx.lineTo(c * cellW, h);
            ctx.stroke();
        }
        // 画行线
        for (let r = 1; r < rows; r++) {
            ctx.beginPath();
            ctx.moveTo(0, r * cellH);
            ctx.lineTo(w, r * cellH);
            ctx.stroke();
        }

        // 画各网格的重心标记点 (红色十字)
        ctx.fillStyle = '#ef4444';
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const cx = c * cellW + cellW / 2;
                const cy = r * cellH + cellH / 2;
                ctx.beginPath();
                ctx.arc(cx, cy, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    };

    // 裁切并生成帧 Canvas 缓存
    const generateFrames = (sourceCanvas: HTMLCanvasElement) => {
        const cellW = sourceCanvas.width / cols;
        const cellH = sourceCanvas.height / rows;

        framesCacheRef.current = [];

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const frameCanvas = document.createElement('canvas');
                frameCanvas.width = cellW;
                frameCanvas.height = cellH;
                const fCtx = frameCanvas.getContext('2d');
                if (fCtx) {
                    fCtx.drawImage(
                        sourceCanvas,
                        c * cellW, r * cellH, cellW, cellH, // 裁切源
                        0, 0, cellW, cellH                 // 目标位置
                    );
                }
                framesCacheRef.current.push(frameCanvas);
            }
        }
    };

    // 4. 预览播放帧循环 (Preview Loop)
    useEffect(() => {
        if (!isPlaying) {
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
            return;
        }

        let lastTime = performance.now();
        const loop = (now: number) => {
            const interval = 1000 / fps;
            const elapsed = now - lastTime;

            if (elapsed >= interval) {
                const total = vfxMode === 'SPINE'
                    ? 60
                    : (previewFrameIndices?.length || rows * cols);
                setCurrentFrame(prev => (prev + 1) % (total || 1));
                lastTime = now - (elapsed % interval);
            }

            renderPreview();
            animationFrameRef.current = requestAnimationFrame(loop);
        };

        animationFrameRef.current = requestAnimationFrame(loop);
        return () => {
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        };
    }, [isPlaying, fps, rows, cols, scale, anchorX, anchorY, blendMode, vfxMode, spineAssetInstance, previewFrameIndices]);

    // 绘制右侧的预览大图 (支持序列帧与 Spine 双模式播放)
    const renderPreview = () => {
        const canvas = previewCanvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // 清空背景并画棋盘格 (代表透明)
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawChessboard(ctx, canvas.width, canvas.height);

        if (vfxMode === 'SPINE') {
            if (!spineAssetInstance) {
                ctx.fillStyle = '#64748b';
                ctx.font = '12px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('等待 Spine 配置文件上传...', canvas.width / 2, canvas.height / 2);
            } else {
                const total = 60;
                const progress = (currentFrame % total) / total;
                drawSpineVfx(
                    ctx,
                    spineAssetInstance,
                    canvas.width / 2 + anchorX,
                    canvas.height / 2 + anchorY,
                    0, // 预览角度为 0
                    scale,
                    progress,
                    blendMode
                );
            }
        } else {
            const frames = framesCacheRef.current;
            if (frames.length > 0) {
                const previewIndex = previewFrameIndices?.length
                    ? previewFrameIndices[currentFrame % previewFrameIndices.length]
                    : currentFrame % frames.length;
                const currentFrameCanvas = frames[previewIndex];
                if (currentFrameCanvas) {
                    ctx.save();
                    ctx.translate(canvas.width / 2, canvas.height / 2); // 移到中心

                    if (blendMode) {
                        ctx.globalCompositeOperation = blendMode;
                    }

                    // 应用缩放
                    ctx.scale(scale, scale);

                    // 绘制当前切片，应用 Anchor 偏移
                    const w = currentFrameCanvas.width;
                    const h = currentFrameCanvas.height;
                    ctx.imageSmoothingEnabled = false;
                    ctx.drawImage(currentFrameCanvas, -w / 2 + anchorX, -h / 2 + anchorY);
                    ctx.restore();
                }
            }
        }

        // 绘制辅助绿色十字星 (绝对中心)
        ctx.save();
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.8)'; // 绿色锚点线
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(canvas.width / 2 - 15, canvas.height / 2);
        ctx.lineTo(canvas.width / 2 + 15, canvas.height / 2);
        ctx.moveTo(canvas.width / 2, canvas.height / 2 - 15);
        ctx.lineTo(canvas.width / 2, canvas.height / 2 + 15);
        ctx.stroke();
        ctx.restore();
    };

    // 绘制棋盘背景
    const drawChessboard = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
        const size = 10;
        ctx.fillStyle = '#1e293b'; // 深灰
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#334155'; // 浅灰
        for (let y = 0; y < h; y += size * 2) {
            for (let x = 0; x < w; x += size * 2) {
                ctx.fillRect(x, y, size, size);
                ctx.fillRect(x + size, y + size, size, size);
            }
        }
    };

    // 5. 吸管取色逻辑
    const handleSourceCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!isPipetteActive) return;

        const canvas = sourceCanvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        // 缩放比率换算
        const x = Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width);
        const y = Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height);

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const pixel = ctx.getImageData(x, y, 1, 1).data;
        setChromaKeyColor({ r: pixel[0], g: pixel[1], b: pixel[2] });
        setIsPipetteActive(false); // 取色完毕，关闭取色状态
    };

    // 6. 处理上传图片文件
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            if (event.target?.result) {
                setImageSrc(event.target.result as string);
                setPreviewFrameIndices(null);
                setSelectedMagePresetId(null);
                setChromaKeyColor(null); // 上传新图时，重置去色值
                setCurrentFrame(0);
            }
        };
        reader.readAsDataURL(file);
    };

    // Spine 资产文件读取处理器
    const handleSpineJsonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            if (event.target?.result) setSpineJsonText(event.target.result as string);
        };
        reader.readAsText(file);
    };

    const handleSpineAtlasUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            if (event.target?.result) setSpineAtlasText(event.target.result as string);
        };
        reader.readAsText(file);
    };

    const handleSpinePngUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            if (event.target?.result) setSpineImageSrc(event.target.result as string);
        };
        reader.readAsDataURL(file);
    };

    // 交互式符文装备器切换
    const handleToggleRune = (modKey: string) => {
        const nextVal = !runeState[modKey];
        setRuneState(prev => ({ ...prev, [modKey]: nextVal }));

        if ((globalThis as any).activePlayerRef?.current?.modifiers) {
            (globalThis as any).activePlayerRef.current.modifiers[modKey] = nextVal;
            console.log(`[VfxStudio] Simulating rune: set player.modifiers.${modKey} = ${nextVal}`);
        }
    };

    // Mulerun 级持久化配置回写到本地配置文件 (Vite HMR 会自动热重载)
    const handleSaveConfig = async () => {
        // 先进行一次内存覆盖生效
        handleApplyOverride();

        // 组装回写数据载荷
        const payload: any = {
            vfxId: targetVfxId,
            vfxMode,
            scale,
            anchorX,
            anchorY,
            blendMode,
            fps,
            cols,
            rows
        };

        if (vfxMode === 'SPINE') {
            payload.spineJsonText = spineJsonText;
            payload.spineAtlasText = spineAtlasText;
            payload.spineImageSrc = spineImageSrc;
        } else {
            payload.imageSrc = imageSrc;
        }

        try {
            console.log(`[VfxStudio] Sending save request to Mulerun Dev Listener on port 3001...`);
            const res = await fetch('http://localhost:3001/api/save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const resData = await res.json();
            if (resData.status === 'success') {
                alert(`💾 【Mulerun 引擎】持久化写入成功！\n\n📄 配置文件已更新: configs/vfx_live_overrides.ts\n🎨 物理资产已存储至: configs/vfx_assets/\n\n(Vite 开发引擎将自动热重载以生效)`);
            } else {
                alert(`❌ 写入失败: ${resData.message}`);
            }
        } catch (e) {
            console.warn(`[VfxStudio] Mulerun Dev Listener not running. Fallback to memory override.`, e);
            alert(`⚠️ 本地监听服务 (Mulerun Dev Listener) 未启动，配置已临时在内存中生效，但在刷新页面后将重置。\n\n💡 如果需要实现永久热设计回写，请在项目根目录下开启终端，运行以下命令启动服务：\n\npython scripts/mulerun_dev_listener.py`);
        }
    };

    // 7. 一键热注入游戏 (支持序列帧与 Spine 双模式，并挂载符文模拟器)
    const handleApplyOverride = () => {
        const overrides = (globalThis as any).tempVfxOverrides;
        if (!overrides) {
            alert('重写管道未就绪！');
            return;
        }

        let overrideInstance: any = null;

        if (vfxMode === 'SPRITE') {
            const frames = framesCacheRef.current;
            if (frames.length === 0) {
                alert('请先导入并处理序列帧特效！');
                return;
            }
            overrideInstance = {
                vfxId: targetVfxId,
                isSpine: false,
                frames: [...frames],
                rows,
                cols,
                totalFrames: rows * cols,
                fps,
                scale,
                anchorX,
                anchorY,
                blendMode
            };
        } else {
            // Spine 模式
            if (!spineAssetInstance) {
                alert('请先上传并拼装 Spine 配置文件 (JSON/Atlas/PNG)！');
                return;
            }
            overrideInstance = {
                vfxId: targetVfxId,
                isSpine: true,
                spineAsset: spineAssetInstance,
                scale,
                anchorX, // 传递偏置
                anchorY,
                blendMode
            };
        }

        overrides.set(targetVfxId, overrideInstance);

        // --- 抽卡符文进化状态联动模拟 ---
        const targetConfig = VFX_TARGETS.find(v => v.id === targetVfxId);
        if (isSimulateRune && targetConfig && targetConfig.modifier && (globalThis as any).activePlayerRef) {
            const player = (globalThis as any).activePlayerRef.current;
            if (player && player.modifiers) {
                player.modifiers[targetConfig.modifier] = true;
                console.log(`[VfxStudio] Simulated rune upgrade active: player.modifiers.${targetConfig.modifier} = true`);
            }
        }

        const overrideName = targetConfig?.name || targetVfxId;
        alert(`🎉 ${vfxMode === 'SPINE' ? 'Spine 骨骼' : '序列帧'} 特效已成功注入！技能 [${overrideName}] 释放时即可生效！`);
    };

    // 8. 清除覆盖 (同时还原符文状态)
    const handleClearOverride = () => {
        const overrides = (globalThis as any).tempVfxOverrides;
        if (overrides && overrides.has(targetVfxId)) {
            overrides.delete(targetVfxId);
        }

        const targetConfig = VFX_TARGETS.find(v => v.id === targetVfxId);
        if (targetConfig && targetConfig.modifier && (globalThis as any).activePlayerRef) {
            const player = (globalThis as any).activePlayerRef.current;
            if (player && player.modifiers) {
                player.modifiers[targetConfig.modifier] = false;
                console.log(`[VfxStudio] Cleared simulated rune: player.modifiers.${targetConfig.modifier} = false`);
            }
        }
        alert(`已清除 [${targetVfxId}] 的热覆盖，还原为原生渲染。`);
    };

    return (
        <div className="absolute inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center cursor-auto font-sans p-6 text-slate-100">
            {/* 渐变装饰 */}
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px]" />
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-[120px]" />

            <div className="bg-slate-900/90 border border-slate-700/80 rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col shadow-[0_20px_50px_rgba(0,0,0,0.8)] relative overflow-hidden">
                {/* 头部 */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/50 relative z-10">
                    <div className="flex items-center gap-3">
                        <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
                        <h2 className="text-xl font-bold tracking-wider text-white">🎨 2.5D 可视化序列帧特效工坊 (VFX Studio)</h2>
                    </div>
                    <button onClick={onClose} className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* 主体双栏 */}
                <div className="flex-1 flex overflow-hidden min-h-0 relative z-10">
                    
                    {/* 左栏：源图工作区 */}
                    <div className="flex-[1.2] flex flex-col border-r border-slate-800 p-6 overflow-y-auto">
                        {/* 模式切换页签 */}
                        <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800/80 mb-5 relative z-20">
                            <button
                                onClick={() => setVfxMode('SPRITE')}
                                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${vfxMode === 'SPRITE' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                            >
                                序列帧 (Sprite Sheet)
                            </button>
                            <button
                                onClick={() => setVfxMode('SPINE')}
                                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${vfxMode === 'SPINE' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                            >
                                骨骼动画 (Spine 2D)
                            </button>
                        </div>

                        {vfxMode === 'SPRITE' ? (
                            <>
                                <div className="mb-4 rounded-xl border border-amber-500/25 bg-amber-500/5 p-3">
                                    <div className="mb-2 flex items-center justify-between">
                                        <span className="text-xs font-bold tracking-wider text-amber-200">玄士正式序列帧预设</span>
                                        <span className="text-[10px] text-slate-500">12 / 16 帧 · 无剑符法</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        {XUANSHI_FORMAL_PRESETS.map((preset) => (
                                            <button
                                                key={preset.id}
                                                type="button"
                                                onClick={() => applySpritePreset(preset)}
                                                className={`rounded-lg border px-2.5 py-2 text-left transition-all ${
                                                    selectedMagePresetId === preset.id
                                                        ? 'border-amber-400/70 bg-amber-400/10 text-amber-100'
                                                        : 'border-slate-800 bg-slate-950/50 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                                                }`}
                                            >
                                                <span className="block text-[11px] font-bold">{preset.name}</span>
                                                <span className="mt-0.5 block text-[9px] text-slate-500">{preset.role}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex items-center justify-between mb-4">
                                    <span className="text-sm font-semibold tracking-wider text-slate-400 uppercase">源图处理区</span>
                                    <div className="flex gap-2">
                                        <button 
                                            onClick={() => fileInputRef.current?.click()}
                                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg flex items-center gap-1.5 text-xs font-semibold shadow transition-all"
                                        >
                                            <Upload size={14} /> 上传大图
                                        </button>
                                        <input 
                                            ref={fileInputRef}
                                            type="file" 
                                            accept="image/*" 
                                            onChange={handleFileChange} 
                                            className="hidden" 
                                        />
                                        <button 
                                            onClick={() => {
                                                setImageSrc('/aaapick/static_clean.png');
                                                setPreviewFrameIndices(null);
                                                setSelectedMagePresetId(null);
                                            }}
                                            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-all border border-slate-700"
                                            title="恢复默认的水墨圆斩原图"
                                        >
                                            <RefreshCw size={14} /> 恢复默认
                                        </button>
                                    </div>
                                </div>

                                {/* 源图 Canvas */}
                                <div className="flex-1 bg-slate-950 border border-slate-800 rounded-xl relative overflow-auto flex items-center justify-center p-4 min-h-[300px]">
                                    {imageSrc ? (
                                        <canvas 
                                            ref={sourceCanvasRef} 
                                            onClick={handleSourceCanvasClick}
                                            className={`max-w-full max-h-full object-contain ${isPipetteActive ? 'cursor-crosshair border border-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]' : ''}`}
                                        />
                                    ) : (
                                        <div className="text-slate-500 flex flex-col items-center gap-2 text-sm">
                                            <Upload size={32} className="text-slate-600" />
                                            <span>请上传一张特效序列帧合集图</span>
                                        </div>
                                    )}
                                </div>

                                {/* 网格行数/列数控制 */}
                                <div className="grid grid-cols-2 gap-4 mt-4">
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-xs text-slate-400 font-semibold flex justify-between">
                                            <span>网格列数 (Cols)</span>
                                            <span className="text-emerald-400">{cols}</span>
                                        </label>
                                        <input 
                                            type="range" min="1" max="16" step="1" 
                                            value={cols} 
                                            onChange={(e) => { setCols(parseInt(e.target.value)); setCurrentFrame(0); }}
                                            className="h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500" 
                                        />
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-xs text-slate-400 font-semibold flex justify-between">
                                            <span>网格行数 (Rows)</span>
                                            <span className="text-emerald-400">{rows}</span>
                                        </label>
                                        <input 
                                            type="range" min="1" max="8" step="1" 
                                            value={rows} 
                                            onChange={(e) => { setRows(parseInt(e.target.value)); setCurrentFrame(0); }}
                                            className="h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500" 
                                        />
                                    </div>
                                </div>

                                {/* 色度键去色参数 */}
                                <div className="mt-5 bg-slate-900/40 border border-slate-800/80 p-4 rounded-xl flex flex-col gap-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-slate-300">ChromaKey 背景抠除 (吸管去色)</span>
                                        <button 
                                            onClick={() => setIsPipetteActive(!isPipetteActive)}
                                            className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition-all ${isPipetteActive ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.2)]' : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'}`}
                                        >
                                            <Pipette size={12} /> {isPipetteActive ? '请在大图上点选' : '吸管取色'}
                                        </button>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="text-xs text-slate-400 flex items-center gap-1.5">
                                            <span>去色基准值:</span>
                                            {chromaKeyColor ? (
                                                <div className="flex items-center gap-1.5">
                                                    <span 
                                                        className="w-4 h-4 rounded border border-slate-700 inline-block" 
                                                        style={{ backgroundColor: `rgb(${chromaKeyColor.r}, ${chromaKeyColor.g}, ${chromaKeyColor.b})` }} 
                                                    />
                                                    <span className="font-mono text-[10px]">RGB({chromaKeyColor.r},{chromaKeyColor.g},{chromaKeyColor.b})</span>
                                                    <button onClick={() => setChromaKeyColor(null)} className="text-red-400 hover:underline text-[10px]">清除</button>
                                                </div>
                                            ) : (
                                                <span className="text-slate-500 italic">未选色 (背景直接保留)</span>
                                            )}
                                        </div>
                                    </div>
                                    {chromaKeyColor && (
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="flex flex-col gap-1">
                                                <label className="text-[11px] text-slate-400 flex justify-between">
                                                    <span>去色容差 (Tolerance)</span>
                                                    <span className="text-emerald-400 font-mono">{tolerance}</span>
                                                </label>
                                                <input 
                                                    type="range" min="5" max="150" step="1" 
                                                    value={tolerance} 
                                                    onChange={(e) => setTolerance(parseInt(e.target.value))}
                                                    className="h-1 bg-slate-800 rounded appearance-none cursor-pointer accent-emerald-500" 
                                                />
                                            </div>
                                            <div className="flex flex-col gap-1">
                                                <label className="text-[11px] text-slate-400 flex justify-between">
                                                    <span>去色羽化 (Smoothness)</span>
                                                    <span className="text-emerald-400 font-mono">{smoothness}</span>
                                                </label>
                                                <input 
                                                    type="range" min="0" max="60" step="1" 
                                                    value={smoothness} 
                                                    onChange={(e) => setSmoothness(parseInt(e.target.value))}
                                                    className="h-1 bg-slate-800 rounded appearance-none cursor-pointer accent-emerald-500" 
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <div className="flex flex-col gap-4 flex-1">
                                <span className="text-sm font-semibold tracking-wider text-slate-400 uppercase">Spine 资产包导入</span>
                                
                                <div className="flex flex-col gap-2 bg-slate-950/60 p-4 border border-slate-800 rounded-xl">
                                    <label className="text-[11px] text-slate-400 font-semibold flex items-center justify-between">
                                        <span>1. 骨骼配置文件 (.json)</span>
                                        <span className={spineJsonText ? "text-emerald-400 text-[10px]" : "text-amber-500 text-[10px]"}>
                                            {spineJsonText ? (spineJsonText === MOCK_SPINE_JSON ? "已加载默认 Mock" : "已上传") : "未上传"}
                                        </span>
                                    </label>
                                    <button 
                                        onClick={() => spineJsonInputRef.current?.click()}
                                        className="w-full py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5"
                                    >
                                        <Upload size={12} /> 选择 JSON 文件
                                    </button>
                                    <input 
                                        ref={spineJsonInputRef}
                                        type="file" accept=".json" 
                                        onChange={handleSpineJsonUpload} 
                                        className="hidden" 
                                    />
                                </div>

                                <div className="flex flex-col gap-2 bg-slate-950/60 p-4 border border-slate-800 rounded-xl">
                                    <label className="text-[11px] text-slate-400 font-semibold flex items-center justify-between">
                                        <span>2. 纹理索引映射 (.atlas)</span>
                                        <span className={spineAtlasText ? "text-emerald-400 text-[10px]" : "text-amber-500 text-[10px]"}>
                                            {spineAtlasText ? (spineAtlasText === MOCK_SPINE_ATLAS ? "已加载默认 Mock" : "已上传") : "未上传"}
                                        </span>
                                    </label>
                                    <button 
                                        onClick={() => spineAtlasInputRef.current?.click()}
                                        className="w-full py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5"
                                    >
                                        <Upload size={12} /> 选择 Atlas 文件
                                    </button>
                                    <input 
                                        ref={spineAtlasInputRef}
                                        type="file" accept=".atlas,.txt" 
                                        onChange={handleSpineAtlasUpload} 
                                        className="hidden" 
                                    />
                                </div>

                                <div className="flex flex-col gap-2 bg-slate-950/60 p-4 border border-slate-800 rounded-xl">
                                    <label className="text-[11px] text-slate-400 font-semibold flex items-center justify-between">
                                        <span>3. 纹理图集贴图 (.png)</span>
                                        <span className={spineImageSrc ? "text-emerald-400 text-[10px]" : "text-amber-500 text-[10px]"}>
                                            {spineImageSrc ? (spineImageSrc === MOCK_SPINE_PNG ? "已加载默认 Mock" : "已上传") : "未上传"}
                                        </span>
                                    </label>
                                    <button 
                                        onClick={() => spinePngInputRef.current?.click()}
                                        className="w-full py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5"
                                    >
                                        <Upload size={12} /> 选择 PNG 贴图
                                    </button>
                                    <input 
                                        ref={spinePngInputRef}
                                        type="file" accept="image/png" 
                                        onChange={handleSpinePngUpload} 
                                        className="hidden" 
                                    />
                                </div>

                                {spineAssetInstance && (
                                    <div className="mt-2 bg-slate-900/40 p-4 border border-slate-800 rounded-xl text-[11px] text-slate-400 flex flex-col gap-1.5">
                                        <div className="text-white font-semibold flex items-center gap-1">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                            <span>Spine 骨骼解析成功</span>
                                        </div>
                                        <div>动作轨道: <span className="font-mono text-emerald-400">active</span></div>
                                        <div>帧切片数: <span className="font-mono text-emerald-400">{spineAssetInstance.atlas?.size || 0}</span></div>
                                        <div>动画时长: <span className="font-mono text-emerald-400">{spineAssetInstance.totalDuration?.toFixed(2)} 秒</span></div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* 右栏：预览播放与绑定区 */}
                    <div className="flex-1 flex flex-col p-6 overflow-y-auto bg-slate-900/20">
                        <span className="text-sm font-semibold tracking-wider text-slate-400 uppercase mb-4">效果预览与微调</span>
                        
                        {/* 预览 Canvas */}
                        <div className="h-[240px] bg-slate-950 border border-slate-800 rounded-xl relative overflow-hidden flex items-center justify-center">
                            <canvas 
                                ref={previewCanvasRef} 
                                width={240} 
                                height={240}
                                className="max-w-full max-h-full object-contain"
                            />
                        </div>

                        {/* 播放控制 */}
                        <div className="flex items-center justify-between mt-3 px-1">
                            <div className="flex gap-2">
                                <button 
                                    onClick={() => setIsPlaying(!isPlaying)}
                                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg transition-colors border border-slate-700"
                                >
                                    {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                                </button>
                                <span className="text-xs text-slate-400 flex items-center font-mono">
                                    第 {currentFrame % Math.max(1, rows * cols)} 帧 (共 {rows * cols} 帧)
                                </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="text-xs text-slate-400">播放速度</span>
                                <input 
                                    type="number" min="1" max="60" 
                                    value={fps} 
                                    onChange={(e) => setFps(Math.max(1, parseInt(e.target.value) || 1))}
                                    className="w-12 bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 text-xs text-emerald-400 text-center font-mono focus:border-emerald-500 focus:outline-none"
                                />
                                <span className="text-xs text-slate-500 font-mono">FPS</span>
                            </div>
                        </div>

                        {/* 重心偏移微调 Anchor 滑块 */}
                        <div className="mt-5 bg-slate-900/40 border border-slate-800/80 p-4 rounded-xl flex flex-col gap-3">
                            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1">
                                <Move size={12} /> 特效重心微调 (Anchor Alignment)
                            </span>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1.5">
                                    <label className="text-[11px] text-slate-400 flex justify-between">
                                        <span>水平偏移 (Anchor X)</span>
                                        <span className="text-emerald-400 font-mono">{anchorX}px</span>
                                    </label>
                                    <input 
                                        type="range" min="-100" max="100" step="1" 
                                        value={anchorX} 
                                        onChange={(e) => setAnchorX(parseInt(e.target.value))}
                                        className="h-1 bg-slate-800 rounded appearance-none cursor-pointer accent-emerald-500" 
                                    />
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    <label className="text-[11px] text-slate-400 flex justify-between">
                                        <span>垂直偏移 (Anchor Y)</span>
                                        <span className="text-emerald-400 font-mono">{anchorY}px</span>
                                    </label>
                                    <input 
                                        type="range" min="-100" max="100" step="1" 
                                        value={anchorY} 
                                        onChange={(e) => setAnchorY(parseInt(e.target.value))}
                                        className="h-1 bg-slate-800 rounded appearance-none cursor-pointer accent-emerald-500" 
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1.5">
                                    <label className="text-[11px] text-slate-400 flex justify-between">
                                        <span>渲染缩放 (Scale)</span>
                                        <span className="text-emerald-400 font-mono">{scale}x</span>
                                    </label>
                                    <input 
                                        type="range" min="0.2" max="4.0" step="0.1" 
                                        value={scale} 
                                        onChange={(e) => setScale(parseFloat(e.target.value))}
                                        className="h-1 bg-slate-800 rounded appearance-none cursor-pointer accent-emerald-500" 
                                    />
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    <label className="text-[11px] text-slate-400">混合模式</label>
                                    <select 
                                        value={blendMode} 
                                        onChange={(e) => setBlendMode(e.target.value as any)}
                                        className="bg-slate-950 border border-slate-850 rounded px-2 py-1 text-xs text-slate-300 focus:outline-none focus:border-emerald-500"
                                    >
                                        <option value="source-over">普通渲染 (Source Over)</option>
                                        <option value="lighter">滤色高亮 (Lighter/Screen)</option>
                                        <option value="destination-out">遮罩抠空 (Dest Out)</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* 热注入技能选择 */}
                        <div className="mt-5 border-t border-slate-800 pt-5 flex flex-col gap-4">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs text-slate-400 font-semibold">选择要热覆盖的技能投射物</label>
                                <select 
                                    value={targetVfxId} 
                                    onChange={(e) => setTargetVfxId(e.target.value)}
                                    className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 shadow-inner"
                                >
                                    {visibleVfxTargets.map(target => (
                                        <option key={target.id} value={target.id}>{target.name}</option>
                                    ))}
                                </select>
                            </div>

                            {/* 局内符文联动模拟器 */}
                            {isMageStudio ? (
                                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-[10px] leading-5 text-slate-300">
                                    <span className="mb-1 block text-[11px] font-bold text-amber-200">☯ 万符共鸣联动验收</span>
                                    <span className="block">普攻每第 3 轮由主符施加 1 层符印；技能 1 可继续累积。</span>
                                    <span className="block">技能 4 吞噬范围内至多 12 层、单体至多 5 层，并切换 16 帧共鸣高潮段。</span>
                                    <span className="block text-slate-500">无符印时仍保留基础大招，避免组合机制成为强制前置。</span>
                                </div>
                            ) : (
                                <div className="bg-slate-900/40 border border-slate-800/80 p-4 rounded-xl flex flex-col gap-2">
                                    <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                                        🔮 局内进化符文联动模拟
                                    </span>
                                    <div className="grid grid-cols-2 gap-2 mt-1">
                                        <label className="flex items-center gap-1.5 text-[10px] text-slate-300 cursor-pointer bg-slate-950/40 px-2 py-1.5 rounded border border-slate-800 hover:border-slate-700 transition-all select-none">
                                            <input 
                                                type="checkbox" 
                                                checked={runeState.shadowEcho} 
                                                onChange={() => handleToggleRune('shadowEcho')}
                                                className="rounded text-blue-600 focus:ring-blue-500 bg-slate-950 border-slate-800 w-3 h-3"
                                            />
                                            <span>影·双生 (S1)</span>
                                        </label>
                                        <label className="flex items-center gap-1.5 text-[10px] text-slate-300 cursor-pointer bg-slate-950/40 px-2 py-1.5 rounded border border-slate-800 hover:border-slate-700 transition-all select-none">
                                            <input 
                                                type="checkbox" 
                                                checked={runeState.inkRider} 
                                                onChange={() => handleToggleRune('inkRider')}
                                                className="rounded text-blue-600 focus:ring-blue-500 bg-slate-950 border-slate-800 w-3 h-3"
                                            />
                                            <span>墨·踏浪 (S1)</span>
                                        </label>
                                        <label className="flex items-center gap-1.5 text-[10px] text-slate-300 cursor-pointer bg-slate-950/40 px-2 py-1.5 rounded border border-slate-800 hover:border-slate-700 transition-all select-none">
                                            <input 
                                                type="checkbox" 
                                                checked={runeState.mindBlade} 
                                                onChange={() => handleToggleRune('mindBlade')}
                                                className="rounded text-blue-600 focus:ring-blue-500 bg-slate-950 border-slate-800 w-3 h-3"
                                            />
                                            <span>御剑·千机 (S2)</span>
                                        </label>
                                        <label className="flex items-center gap-1.5 text-[10px] text-slate-300 cursor-pointer bg-slate-950/40 px-2 py-1.5 rounded border border-slate-800 hover:border-slate-700 transition-all select-none">
                                            <input 
                                                type="checkbox" 
                                                checked={runeState.windGod} 
                                                onChange={() => handleToggleRune('windGod')}
                                                className="rounded text-blue-600 focus:ring-blue-500 bg-slate-950 border-slate-800 w-3 h-3"
                                            />
                                            <span>风神飓风 (S3)</span>
                                        </label>
                                        <label className="flex items-center gap-1.5 text-[10px] text-slate-300 cursor-pointer bg-slate-950/40 px-2 py-1.5 rounded border border-slate-800 hover:border-slate-700 transition-all select-none">
                                            <input 
                                                type="checkbox" 
                                                checked={runeState.heavenlySword} 
                                                onChange={() => handleToggleRune('heavenlySword')}
                                                className="rounded text-blue-600 focus:ring-blue-500 bg-slate-950 border-slate-800 w-3 h-3"
                                            />
                                            <span>绝境天剑 (S4)</span>
                                        </label>
                                    </div>
                                </div>
                            )}
                            
                            <div className="flex gap-2 mt-1">
                                <button 
                                    onClick={handleApplyOverride}
                                    className="flex-1 py-3 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white rounded-xl flex items-center justify-center gap-1 text-[11px] font-bold shadow-lg shadow-emerald-950/20 active:scale-[0.98] transition-all"
                                >
                                    <Check size={14} /> 覆盖技能
                                </button>
                                <button 
                                    onClick={handleSaveConfig}
                                    className="px-2.5 py-3 bg-gradient-to-r from-blue-600 to-indigo-500 hover:from-blue-500 hover:to-indigo-400 text-white rounded-xl text-[11px] font-bold shadow-lg shadow-indigo-950/20 active:scale-[0.98] transition-all"
                                    title="保存微调后的偏置参数到本地配置文件中，实现永久实装"
                                >
                                    💾 保存配置
                                </button>
                                <button 
                                    onClick={handleClearOverride}
                                    className="px-2.5 py-3 bg-slate-800 hover:bg-slate-700 text-red-400 hover:text-red-300 border border-slate-700/80 rounded-xl text-[11px] font-bold transition-all"
                                    title="还原为此技能的原生渲染"
                                >
                                    还原
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 底部使用贴士 */}
                <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/40 text-slate-500 text-[11px] flex items-center gap-1.5">
                    <HelpCircle size={14} className="text-slate-600" />
                    <span>提示：拖入包含多帧动画的图片，通过调节列数和行数将其分割。可以用键盘 <kbd className="bg-slate-900 border border-slate-800 px-1 rounded text-slate-400">方向键</kbd> 微调重心。覆盖后，关闭本弹窗，释放对应技能即可即刻预览真实效果！</span>
                </div>
            </div>
        </div>
    );
};

export default VfxStudio;
