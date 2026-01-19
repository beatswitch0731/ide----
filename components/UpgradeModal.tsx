import React, { useState, useRef, useEffect } from 'react';
import { Upgrade } from '../types';
import { Sword, Wind, Zap, Crosshair, Shield, Copy, Skull, Target, ChevronRight, Hexagon } from 'lucide-react';

interface UpgradeModalProps {
  options: Upgrade[];
  onSelect: (upgrade: Upgrade) => void;
  title?: string;
  skipIntro?: boolean; // [FIX] Control animation via prop
}

const UpgradeModal: React.FC<UpgradeModalProps> = ({ options, onSelect, title, skipIntro = false }) => {
  // [FIX] Prevent double-clicking triggering multiple upgrades (consumes extra XP)
  const [isSelected, setIsSelected] = useState(false);
  const [videoSrc, setVideoSrc] = useState<string>("/aaapick/picking.mp4");

  // [FIX] Reset interaction lock when options update (crucial for batched upgrades)
  useEffect(() => {
    setIsSelected(false);
  }, [options]);

  // [Phase 34] Blob Preload URL Generation
  useEffect(() => {
    let objectUrl: string | null = null;
    fetch("/aaapick/picking.mp4")
      .then(res => res.blob())
      .then(blob => {
        objectUrl = URL.createObjectURL(blob);
        setVideoSrc(objectUrl);
      })
      .catch(() => { }); // Fallback to default path

    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);

  const handleSelect = (option: Upgrade) => {
    if (isSelected) return;
    setIsSelected(true);
    onSelect(option);
  };


  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [phase, setPhase] = useState<'DRAWING' | 'REVEAL'>(skipIntro ? 'REVEAL' : 'DRAWING');


  const videoRef = useRef<HTMLVideoElement>(null);
  const middleIndex = (options.length - 1) / 2;

  // --- 资源路径配置 (绝对路径) ---
  // 注意：浏览器通常禁止直接读取 E盘文件。
  // 如果画面显示不出来，请将文件移到项目的 public 文件夹下并引用相对路径。
  const ASSETS = {
    VIDEO: videoSrc,
    STATIC_BG: "/aaapick/static_clean.png"
  };

  // --- 逻辑：监听视频进度 ---
  const handleVideoUpdate = () => {
    const video = videoRef.current;
    if (!video) return;

    // 当播放超过2.5秒，显示卡牌
    if (video.currentTime > 2.5 && phase === 'DRAWING') {
      setPhase('REVEAL');
    }
  };

  const handleVideoEnded = () => {
    if (phase !== 'REVEAL') {
      setPhase('REVEAL');
    }
  };

  // 【新增】错误与超时兜底：防止因资源加载因浏览器安全策略被拦截导致的黑屏死锁
  const handleVideoError = () => {
    console.warn("Video failed to load. Forcing Reveal.");
    setPhase('REVEAL');
  };

  // 【新增】强制播放逻辑：解决浏览器可能阻止 autoPlay 的问题
  useEffect(() => {
    console.log("Current Phase:", phase);

    if (phase === 'DRAWING') {
      const video = videoRef.current;
      if (video) {
        // 【关键修复】每次进入动画阶段，强制重置进度条，防止上次播放残留的进度导致瞬间跳过
        video.currentTime = 0;

        // 1. 强制静音
        video.muted = true;

        // 2. 尝试强制播放
        const playPromise = video.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              console.log("Video playback started successfully from 0s.");
            })
            .catch(error => {
              // 【修复】忽略中止错误 (AbortError)。
              // 当视频正在尝试 play() 时，如果因为状态切换（如从 DRAWING 变 REVEAL）导致视频组件被卸载，
              // 浏览器会抛出 AbortError。这在快速切换 UI 时是正常现象，不需要报错。
              if (error.name === 'AbortError') {
                console.log("Video play request was naturally aborted by UI transition.");
                return;
              }

              console.error("Auto-play was prevented:", error);
              video.muted = true;
              video.play().catch(() => handleVideoError());
            });
        }
      }
    }
  }, [phase]);

  useEffect(() => {
    // 【智能兜底】只在视频真正卡住时跳过
    if (phase === 'DRAWING') {
      const timer = setTimeout(() => {
        setPhase(prev => {
          // 如果还在播放动画阶段
          if (prev === 'DRAWING') {
            const video = videoRef.current;
            // 如果视频已经在播放了 (currentTime > 0.5)，则不要打断它，让它自然播放完
            if (video && video.currentTime > 0.5 && !video.paused) {
              console.log("Video is playing normally, strictly waiting for timeUpdate trigger.");
              return prev;
            }

            // 否则（卡在0秒，或者暂停状态），强制跳过
            console.warn("Video stuck or playback blocked. Forcing Reveal.");
            return 'REVEAL';
          }
          return prev;
        });
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [phase]);

  // --- 辅助函数：图标与颜色 ---
  const getIcon = (icon: string, size: number) => {
    const props = { size, strokeWidth: 1.5 };
    switch (icon) {
      case 'sword': return <Sword {...props} />;
      case 'wind': return <Wind {...props} />;
      case 'zap': return <Zap {...props} />;
      case 'crosshair': return <Crosshair {...props} />;
      case 'shield': return <Shield {...props} />;
      case 'copy': return <Copy {...props} />;
      case 'skull': return <Skull {...props} />;
      case 'target': return <Target {...props} />;
      default: return <Zap {...props} />;
    }
  };

  const getRarityConfig = (rarity: string) => {
    switch (rarity) {
      case 'LEGENDARY': return { color: '249, 115, 22', hex: '#f97316', label: '传说' };
      case 'EPIC': return { color: '168, 85, 247', hex: '#a855f7', label: '史诗' };
      case 'RARE': return { color: '59, 130, 246', hex: '#3b82f6', label: '稀有' };
      default: return { color: '148, 163, 184', hex: '#94a3b8', label: '普通' };
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black overflow-hidden select-none">

      {/* ================= 层1: 静态背景层 (P1 - 永远存在垫底) ================= */}
      <img
        src={ASSETS.STATIC_BG}
        alt="Background"
        // 【还原逻辑】背景图只在 REVEAL 阶段显示。
        // 防止 DRAWING 阶段背景图的内容（如静态的手/光效）与视频内容重叠产生“残影”。
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${phase === 'REVEAL' ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* ================= 层2: 视频层 (P2 - 仅在动画阶段显示) ================= */}
      {/* ================= 层2: 视频层 (P2 - 仅在动画阶段显示) ================= */}
      {/* 只有在 DRAWING 阶段才渲染视频，切换后直接卸载组件，防止残影 */}
      {phase === 'DRAWING' && (
        <video
          ref={videoRef}
          src={ASSETS.VIDEO}
          preload="auto"
          // 【还原】恢复 mix-blend-screen，用于滤除特效视频的黑色背景
          className="absolute inset-0 w-full h-full object-cover z-20 mix-blend-screen"
          autoPlay
          muted
          playsInline
          onTimeUpdate={handleVideoUpdate}
          onEnded={handleVideoEnded}
          onError={handleVideoError}
          onClick={handleVideoError} // 允许点击跳过
        />
      )}

      {/* ================= 层3: 卡牌交互层 (P3) ================= */}
      {/* 这一层负责显示卡牌，只有在 REVEAL 阶段才显示 */}
      <div
        className={`relative z-30 w-full max-w-7xl h-full flex flex-col items-center justify-center transition-all duration-700 ease-out 
        ${phase === 'REVEAL' ? 'opacity-100 scale-100' : 'opacity-0 scale-90'}`}
      >

        {/* Header - 升级版 RPG 标题设计 */}
        <div className="mb-10 text-center relative pointer-events-none select-none">
          {/* 装饰性光晕背景 */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[100px] bg-blue-500/20 blur-[60px] rounded-full opacity-50 pointer-events-none" />

          <div className="relative z-10 flex flex-col items-center gap-2 animate-float-slow">
            {/* 顶部英文 - 极细字重 + 宽间距 */}
            <div className="flex items-center gap-4 text-blue-200/60">
              <div className="h-px w-12 bg-gradient-to-r from-transparent to-blue-300/50" />
              <span className="text-[10px] tracking-[0.6em] font-serif uppercase">Skill Evolution</span>
              <div className="h-px w-12 bg-gradient-to-l from-transparent to-blue-300/50" />
            </div>

            {/* 主标题 - 东方玄幻风格 */}
            <h2 className="text-6xl font-black font-serif tracking-in-expand text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-blue-100 drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)]"
              style={{
                WebkitTextStroke: '1px #48566b', // 深蓝描边
                textShadow: '0 0 30px rgba(59, 130, 246, 0.3)' // 柔和蓝光
              }}>
              {title || "天道赐福"}
            </h2>

            {/* 底部装饰线 */}
            <div className="w-16 h-1 bg-gradient-to-r from-transparent via-blue-400 to-transparent mt-1 opacity-80" />
          </div>
        </div>

        {/* Card Container */}
        <div className="flex justify-center items-center w-full gap-8 px-12 perspective-[1200px]">
          {options.map((option, idx) => {
            const config = getRarityConfig(option.rarity);
            const isHovered = hoveredId === option.id;
            const isAnyHovered = hoveredId !== null;

            // 3D 布局计算
            const offsetFromCenter = idx - middleIndex;
            const baseRotateY = offsetFromCenter * 5; // 角度稍微调小，配合静态背景图的透视
            const baseTranslateZ = Math.abs(offsetFromCenter) * -20;

            let transformStyle = '';
            let wrapperClass = '';

            if (isHovered) {
              transformStyle = `perspective(1000px) rotateY(0deg) translateZ(50px) scale(1.05)`;
              wrapperClass = 'w-[320px] opacity-100 z-50 brightness-110';
            } else if (isAnyHovered) {
              transformStyle = `perspective(1000px) rotateY(${baseRotateY * 0.5}deg) translateZ(-50px) scale(0.95)`;
              wrapperClass = 'w-[300px] opacity-50 grayscale z-0';
            } else {
              transformStyle = `perspective(1000px) rotateY(${baseRotateY}deg) translateZ(${baseTranslateZ}px)`;
              wrapperClass = 'w-[300px] opacity-90 z-10';
            }

            return (
              <div
                key={option.id}
                onMouseEnter={() => !isSelected && setHoveredId(option.id)}
                onMouseLeave={() => !isSelected && setHoveredId(null)}
                onClick={() => handleSelect(option)}
                className={`flex-shrink-0 relative h-[480px] transition-all duration-300 ease-out cursor-pointer [transform-style:preserve-3d] ${wrapperClass}
                  ${skipIntro ? 'animate-flip-in' : ''}
                `}
                style={{
                  transform: transformStyle,
                  // [NEW] Staggered Page Flip Animation for quick selection
                  animationDelay: skipIntro ? `${idx * 0.05}s` : '0s'
                }}
              >
                {/* 
                  【最终优化：直观的大字体 + 硬件加速】
                  既然超采样效果不佳，我们回归本质：
                  1. 移除复杂的缩放逻辑，避免浏览器渲染混乱。
                  2. 简单粗暴大大大大大字体。
                  3. 使用标准硬件加速防止抖动。
                */}
                <div
                  className="absolute inset-0 flex flex-col transition-transform duration-300 subpixel-antialiased"
                  style={{
                    // 材质贴图
                    backgroundImage: `url(/aaapick/pickcard.png)`,
                    backgroundSize: '100% 100%',
                    backgroundRepeat: 'no-repeat',

                    // 硬件加速 & 抗锯齿
                    transform: isHovered ? 'scale(1.05) translateZ(0)' : 'scale(1.0) translateZ(0)',
                    backfaceVisibility: 'hidden', // 关键：防止模糊
                    willChange: 'transform',

                    // 轮廓
                    borderRadius: '24px',
                    boxShadow: isHovered ? `0 0 100px ${config.hex}88` : '0 20px 50px rgba(0,0,0,0.6)',

                    // 【关键修复】取消所有导致过曝的滤镜，保持原画色彩
                    filter: 'none',
                  }}
                >

                  {/* 内容区 */}
                  <div className="relative z-10 flex flex-col items-center h-full p-6 text-center">

                    {/* 顶部：稀有度 */}
                    <div className="w-full flex justify-between items-center mb-2">
                      <span className="text-sm font-black tracking-[0.2em] uppercase px-4 py-2 border border-white/20 bg-black/60 backdrop-blur-md rounded-lg shadow-[0_4px_0_rgba(0,0,0,0.5)]"
                        style={{ color: config.hex }}>
                        {config.label}
                      </span>
                      {option.description.includes('【专属】') &&
                        <div className="p-1.5 bg-black/60 rounded-full backdrop-blur border border-white/20">
                          <Hexagon size={20} className="text-amber-400 animate-spin-slow" />
                        </div>
                      }
                    </div>

                    {/* 中部：图标 */}
                    <div className={`p-6 rounded-full border-2 border-white/10 bg-black/30 backdrop-blur-md mb-2 transition-transform duration-300 
                                    ${isHovered ? 'scale-110' : 'scale-100'}`}
                      style={{
                        boxShadow: `0 8px 0 rgba(0,0,0,0.3)`, // 实体阴影
                      }}>
                      <div style={{ color: config.hex, filter: 'drop-shadow(0 4px 0 rgba(0,0,0,0.5))' }}>
                        {React.cloneElement(getIcon(option.icon, 96) as React.ReactElement, { strokeWidth: 2.5 })}
                      </div>
                    </div>

                    {/* 标题 (硬核锐利风格) */}
                    <div className="relative mb-2 w-full px-2">
                      <h3 className="text-5xl font-black text-white font-serif tracking-normal truncate leading-tight"
                        style={{
                          // 【还原霓虹效果】
                          // 纯白文字 + 青色强光晕
                          color: '#ffffff',
                          textShadow: `
                            0 0 5px #22d3ee,
                            0 0 10px #22d3ee,
                            0 0 20px #22d3ee,
                            0 0 40px #0ea5e9
                          `,
                          filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))',
                        }}>
                        {option.name}
                      </h3>
                    </div>

                    <div className="w-full h-px bg-white/20 my-2" />

                    {/* 描述 */}
                    <div className="flex-1 flex items-center justify-center w-full px-1">
                      <div className="bg-black/60 backdrop-blur-md p-4 rounded-xl border border-white/10 shadow-[0_4px_0_rgba(0,0,0,0.5)]">
                        <p className="text-lg text-white font-bold leading-relaxed drop-shadow-md">
                          {option.description.replace('【专属】', '')}
                        </p>
                      </div>
                    </div>

                    {/* 底部按钮 */}
                    <div className={`w-full py-5 text-base font-bold tracking-[0.3em] border transition-all duration-300 flex items-center justify-center gap-3 rounded-xl shadow-lg mt-2
                      ${isHovered ? 'bg-white text-black border-white scale-105' : 'bg-black/50 text-white border-white/20 hover:bg-black/70'}`}
                      style={{ transform: 'translateZ(0)' }}>
                      {isHovered ? "选择" : "详情"}
                      <ChevronRight size={16} strokeWidth={3} className={isHovered ? 'translate-x-1 transition-transform' : ''} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div >
  );
};
export default UpgradeModal;