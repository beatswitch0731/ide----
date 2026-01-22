
import React, { useState } from 'react';
import { CharacterClass, GameMode } from '@/types';
import { Sword, Crosshair, Flame, Wind, Scroll, Shield, Mail, MessageCircle, User } from 'lucide-react';
import './RetroTV.css';

interface MainMenuProps {
  onSelectClass: (c: CharacterClass, mode: GameMode) => void;
}

const CLASSES = [
  {
    id: CharacterClass.SAMURAI,
    name: '剑 宗',
    sub: 'SAMURAI',
    desc: '气御剑 · 决胜千里',
    poem: '赵客缦胡缨，吴钩霜雪明。',
    icon: Sword
  },
  {
    id: CharacterClass.GUNNER,
    name: '神 机',
    sub: 'GUNNER',
    desc: '火机巧 · 百步穿杨',
    poem: '大漠孤烟直，长河落日圆。',
    icon: Crosshair
  },
  {
    id: CharacterClass.MAGE,
    name: '玄 门',
    sub: 'TAOIST',
    desc: '五行术 · 通天彻地',
    poem: '举杯邀明月，对影成三人。',
    icon: Flame
  }
];

const MainMenu: React.FC<MainMenuProps> = ({ onSelectClass }) => {
  const [activeClass, setActiveClass] = useState<CharacterClass | null>(null);
  /* --- NEW STATE For Feature Guide --- */
  const [showGuide, setShowGuide] = useState(false);
  /* --- NEW STATE For Developer Info --- */
  const [showDevInfo, setShowDevInfo] = useState(false);
  /* --- NEW STATE For Rogue Sub-Menu (Endless/Timed) --- */
  const [showRogueSubMenu, setShowRogueSubMenu] = useState(false);

  return (
    <div className="relative w-full h-screen bg-[#f2f0e6] overflow-hidden flex font-serif select-none">

      {/* ... (Background Filters remain same) ... */}
      <div className="absolute inset-0 opacity-10 pointer-events-none z-0 mix-blend-multiply"
        style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }}>
      </div>

      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[80vh] bg-gradient-to-br from-slate-200 to-transparent rounded-full blur-[100px] opacity-40 pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[10%] w-[40vw] h-[60vh] bg-gradient-to-tl from-slate-300 to-transparent rounded-full blur-[120px] opacity-30 pointer-events-none"></div>

      {/* --- MAIN CONTENT CONTAINER --- */}
      <div className={`relative z-10 w-full h-full flex flex-row-reverse p-8 md:p-16 items-center transition-all duration-500 ${showGuide ? 'blur-sm scale-95 opacity-50' : ''}`}>

        {/* --- 1. RIGHT: CLASS SELECTION --- */}
        <div className="flex flex-row-reverse gap-4 h-full items-center ml-12">
          {CLASSES.map((c) => {
            const isActive = activeClass === c.id;
            return (
              <div
                key={c.id}
                onClick={() => setActiveClass(c.id)}
                className={`
                  relative h-[70vh] w-16 md:w-20 border border-slate-800/30 cursor-pointer transition-all duration-500 ease-out group
                  flex flex-col items-center py-8 overflow-hidden
                  ${isActive ? 'bg-slate-900 text-[#f2f0e6] shadow-2xl scale-105 border-transparent' : 'bg-transparent hover:bg-slate-800/5 hover:border-slate-800/60'}
                `}
              >
                <div className={`
                    absolute inset-0 bg-slate-900 transition-transform duration-700 ease-in-out origin-top
                    ${isActive ? 'scale-y-100' : 'scale-y-0 group-hover:scale-y-100'}
                `}></div>

                <div className="relative z-10 flex flex-col items-center h-full">
                  <div className={`mb-8 transition-colors duration-300 ${isActive ? 'text-[#b91c1c]' : 'text-slate-800 group-hover:text-[#f2f0e6]'}`}>
                    <c.icon size={24} strokeWidth={1.5} />
                  </div>
                  <div className="flex-1 flex items-center justify-center writing-vertical-rl text-3xl font-black tracking-[0.5em]" style={{ fontFamily: '"Noto Serif SC", serif' }}>
                    <span className={`transition-colors duration-300 ${isActive ? 'text-[#f2f0e6]' : 'text-slate-900 group-hover:text-[#f2f0e6]'}`}>
                      {c.name}
                    </span>
                  </div>
                  <div className="mt-8 w-8 h-8 border border-current opacity-30 rotate-45 flex items-center justify-center text-[10px]">
                    {c.sub.substring(0, 1)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* --- 2. CENTER: DETAILS --- */}
        <div className="flex-1 h-[70vh] flex flex-col justify-center items-end pr-12 transition-all duration-500">
          {activeClass ? (
            <div className="flex flex-row-reverse items-start animate-in slide-in-from-right-8 fade-in duration-700">
              <div className="h-[50vh] border-r border-slate-300 px-8 flex flex-col items-center justify-start writing-vertical-rl">
                <h2 className="text-4xl font-black text-slate-800 tracking-widest mb-8">{CLASSES.find(c => c.id === activeClass)?.name}</h2>
                <p className="text-lg text-slate-600 tracking-wider leading-loose font-medium">
                  {CLASSES.find(c => c.id === activeClass)?.desc}
                </p>
                <div className="mt-12 text-slate-400 text-sm tracking-widest italic opacity-80">
                  {CLASSES.find(c => c.id === activeClass)?.poem}
                </div>
              </div>

              <div className="-mr-12 flex flex-col gap-12 mt-12">
                <div className="group relative cursor-pointer" onClick={() => setShowRogueSubMenu(true)}>
                  <div className="w-24 h-24 border-4 border-[#b91c1c] rounded-sm flex items-center justify-center transform rotate-3 transition-transform duration-300 group-hover:rotate-0 group-hover:scale-110 bg-[#f2f0e6]">
                    <div className="absolute inset-1 border border-[#b91c1c] opacity-50"></div>
                    <span className="text-5xl font-black text-[#b91c1c]" style={{ fontFamily: '"Noto Serif SC", serif' }}>战</span>
                  </div>
                  <div className="absolute -right-12 top-8 writing-vertical-rl text-[#b91c1c] text-xs font-bold tracking-widest opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    肉鸽挑战
                  </div>
                </div>

                <div className="group relative cursor-pointer" onClick={() => onSelectClass(activeClass, GameMode.STORY)}>
                  <div className="w-24 h-24 border-4 border-[#b91c1c] rounded-full flex items-center justify-center transform -rotate-3 transition-transform duration-300 group-hover:rotate-0 group-hover:scale-110 bg-[#f2f0e6]">
                    <div className="absolute inset-1 border border-[#b91c1c] rounded-full opacity-50"></div>
                    <span className="text-5xl font-black text-[#b91c1c]" style={{ fontFamily: '"Noto Serif SC", serif' }}>剧</span>
                  </div>
                  <div className="absolute -right-12 top-8 writing-vertical-rl text-[#b91c1c] text-xs font-bold tracking-widest opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    江湖绘卷
                  </div>
                </div>

                <div className="group relative cursor-pointer" onClick={() => onSelectClass(activeClass, GameMode.TRAINING)}>
                  <div className="w-24 h-24 border-4 border-[#b91c1c] rounded-full flex items-center justify-center transform -rotate-3 transition-transform duration-300 group-hover:rotate-0 group-hover:scale-110 bg-[#f2f0e6]">
                    <div className="absolute inset-1 border border-[#b91c1c] rounded-full opacity-50"></div>
                    <span className="text-5xl font-black text-[#b91c1c]" style={{ fontFamily: '"Noto Serif SC", serif' }}>练</span>
                  </div>
                  <div className="absolute -right-12 top-8 writing-vertical-rl text-[#b91c1c] text-xs font-bold tracking-widest opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    训练模式
                  </div>
                </div>

                <div className="mt-8 text-right text-xs text-slate-400 writing-vertical-rl h-24 tracking-widest opacity-60">
                  请选取印章以开始
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center h-full opacity-30 writing-vertical-rl text-slate-500 tracking-[1em] font-bold text-sm animate-pulse">
              请 选 择 侠 客
            </div>
          )}
        </div>

        {/* --- 3. LEFT: MAIN TITLE --- */}
        <div className="h-full flex flex-col justify-between pt-12 pb-48 border-r border-slate-300/50 pr-8 mr-auto">

          <div className="flex-1 flex items-center writing-vertical-rl">
            {/* 独行 stamp moved next to title */}
            <div className="w-16 h-16 border-2 border-[#b91c1c] p-1 rotate-12 opacity-90 mr-4 flex-shrink-0">
              <div className="w-full h-full bg-[#b91c1c] text-[#f2f0e6] flex items-center justify-center font-black text-xl leading-none" style={{ fontFamily: '"Noto Serif SC", serif' }}>
                独<br />行
              </div>
            </div>
            <h1 className="text-8xl font-black text-slate-900 tracking-[0.2em] leading-none drop-shadow-sm" style={{ fontFamily: '"Noto Serif SC", serif' }}>
              天涯<span className="text-[#b91c1c]">·</span>过客
            </h1>
          </div>

          <div className="flex flex-col gap-6">

            <div className="writing-vertical-rl text-[10px] text-slate-400 tracking-widest flex items-center gap-4 border-l border-slate-300 px-1">
              <span>VER 2.0.0</span>
              <span className="h-4 w-[1px] bg-slate-300"></span>
              <span>POWERED BY GEMINI</span>
            </div>
          </div>
        </div>

        {/* --- CENTERED MARIO BRICK GUIDE BUTTON --- */}
        <div
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-30 cursor-pointer group"
          onClick={() => setShowGuide(true)}
        >
          <div className="flex flex-col items-center gap-4">
            {/* Pixel Brick */}
            <div className="brick-wrapper transform scale-[3] group-hover:scale-[3.5] transition-transform duration-300">
              <div className="brick"></div>
            </div>
            <span className="text-xl font-black text-slate-700 tracking-widest group-hover:text-[#b91c1c] transition-colors mt-8" style={{ fontFamily: '"Noto Serif SC", serif' }}>
              江 湖 指 引
            </span>
            <span className="text-sm text-slate-400 tracking-wider">点击砖块开始</span>
          </div>
        </div>

        {/* --- TEST VERSION LABEL --- */}
        <div className="absolute top-8 left-8 flex flex-col gap-3 z-20">
          <div className="bg-[#b91c1c] text-[#f2f0e6] px-6 py-2 rounded-sm shadow-lg transform -rotate-3">
            <span className="text-2xl font-black tracking-wider" style={{ fontFamily: '"Noto Serif SC", serif' }}>测试版本</span>
          </div>
          <div className="text-base text-slate-600 tracking-wider ml-2 mt-1" style={{ fontFamily: '"Noto Serif SC", serif' }}>
            可在游戏内左下角设置内<br />
            <span className="text-[#b91c1c] font-bold text-5xl" style={{ fontFamily: '"Ma Shan Zheng", cursive' }}>「开挂」</span>
          </div>
          <div className="text-sm text-slate-500 tracking-wider ml-2 mt-3 border-l-2 border-slate-300 pl-3" style={{ fontFamily: '"Noto Serif SC", serif' }}>
            剧情模式<br />
            <span className="text-xs text-slate-400">（江湖绘卷未完成待开发）</span>
          </div>
        </div>

        {/* --- RETRO TV COMPONENT --- */}
        <div className="absolute bottom-8 left-8 cursor-pointer hover:scale-105 transition-transform duration-300 z-20" onClick={() => setShowDevInfo(true)}>
          <div className="main_wrapper">
            <div className="main">
              <div className="antenna">
                <div className="antenna_shadow"></div>
                <div className="a1"></div>
                <div className="a1d"></div>
                <div className="a2"></div>
                <div className="a2d"></div>
              </div>
              <div className="tv">
                <div className="display_div">
                  <div className="screen_out">
                    <div className="screen_out1">
                      <div className="screen">
                        <span className="text-base text-slate-800 font-bold" style={{ fontFamily: '"Noto Serif SC", serif', letterSpacing: '0.1em' }}>
                          关键信息<br />来点击我
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="buttons_div">
                  <div className="b1"><div></div></div>
                  <div className="b2"></div>
                  <div className="speakers">
                    <div className="g"></div>
                    <div className="g1"><div className="g11"></div><div className="g12"></div><div className="g13"></div></div>
                    <div className="g"></div>
                  </div>
                </div>
              </div>
              <div className="bottom">
                <div className="base1"></div>
                <div className="base2"></div>
                <div className="base3"></div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* --- FEATURE GUIDE OVERLAY --- */}
      {showGuide && (
        <div className="absolute inset-0 z-50 bg-slate-900/90 backdrop-blur-md flex items-center justify-center animate-in fade-in duration-300" onClick={() => setShowGuide(false)}>
          <div className="max-w-6xl w-full p-8 grid grid-cols-1 md:grid-cols-3 gap-8" onClick={(e) => e.stopPropagation()}>

            {/* HEADLINE */}
            <div className="md:col-span-3 text-center mb-8 animate-in slide-in-from-top-4 duration-500">
              <h2 className="text-5xl font-black text-[#eaddcf] tracking-[0.5em] mb-4" style={{ fontFamily: '"Noto Serif SC", serif' }}>
                江 湖 秘 录
              </h2>
              <p className="text-slate-400 tracking-widest uppercase text-sm">System Features Overview</p>
            </div>

            {/* CARD 1: COMBAT */}
            <div className="bg-[#eaddcf] p-1 rounded-sm shadow-2xl transform hover:scale-105 transition-transform duration-300 animate-in slide-in-from-bottom-8 duration-500 delay-100 cursor-default group">
              <div className="border border-[#78350f]/30 p-6 h-full flex flex-col items-center text-center relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Sword size={120} className="text-[#78350f]" />
                </div>
                <div className="w-16 h-16 bg-[#78350f] text-[#eaddcf] flex items-center justify-center rounded-full mb-6 shadow-lg">
                  <Sword size={32} />
                </div>
                <h3 className="text-3xl font-black text-slate-900 mb-6 tracking-widest">极致杀伐</h3>
                <p className="text-slate-700 text-lg leading-[1.8] font-serif">
                  三大流派 <b className="text-red-800">剑宗、神机、玄门</b> 各具特色。<br />
                  体验满屏弹幕的 Roguelike 割草快感。<br />
                  无限构筑，百种词条，决战巨型 Boss。
                </p>
              </div>
            </div>

            {/* CARD 2: WORLD */}
            <div className="bg-[#eaddcf] p-1 rounded-sm shadow-2xl transform hover:scale-105 transition-transform duration-300 animate-in slide-in-from-bottom-8 duration-500 delay-200 cursor-default group">
              <div className="border border-indigo-900/30 p-6 h-full flex flex-col items-center text-center relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Wind size={120} className="text-indigo-900" />
                </div>
                <div className="w-16 h-16 bg-indigo-900 text-[#eaddcf] flex items-center justify-center rounded-full mb-6 shadow-lg">
                  <Wind size={32} />
                </div>
                <h3 className="text-3xl font-black text-slate-900 mb-6 tracking-widest">动态江湖</h3>
                <p className="text-slate-700 text-lg leading-[1.8] font-serif">
                  独创 <b className="text-indigo-900">2.5D 伪透视</b> 渲染引擎。<br />
                  沉浸于 <b className="text-indigo-900">血月、霓虹夜、迷雾</b> 等动态天气。<br />
                  AI 生成的任务简报，每次皆是新故事。
                </p>
              </div>
            </div>

            {/* CARD 3: AUDIO */}
            <div className="bg-[#eaddcf] p-1 rounded-sm shadow-2xl transform hover:scale-105 transition-transform duration-300 animate-in slide-in-from-bottom-8 duration-500 delay-300 cursor-default group">
              <div className="border border-emerald-900/30 p-6 h-full flex flex-col items-center text-center relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Scroll size={120} className="text-emerald-900" />
                </div>
                <div className="w-16 h-16 bg-emerald-900 text-[#eaddcf] flex items-center justify-center rounded-full mb-6 shadow-lg">
                  <Scroll size={32} />
                </div>
                <h3 className="text-3xl font-black text-slate-900 mb-6 tracking-widest">听觉盛宴</h3>
                <p className="text-slate-700 text-lg leading-[1.8] font-serif">
                  <b className="text-emerald-900">五声调式</b> 程序化生成背景音乐。<br />
                  支持 <b className="text-emerald-900">导入本地 MP3</b>，打造专属 BGM 列表。<br />
                  ASMR 级环境音效，风吹草动皆真实。
                </p>
              </div>
            </div>

            <div className="md:col-span-3 flex justify-center mt-8 animate-in fade-in duration-700 delay-500">
              <button
                onClick={() => setShowGuide(false)}
                className="px-12 py-3 bg-[#b91c1c] text-[#eaddcf] font-bold tracking-[0.2em] hover:bg-[#991b1b] transition-colors shadow-lg rounded-sm"
              >
                阅毕，踏上征程
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- DEVELOPER INFO MODAL --- */}
      {showDevInfo && (
        <div className="absolute inset-0 z-50 bg-slate-900/95 backdrop-blur-md flex items-center justify-center animate-in fade-in duration-300" onClick={() => setShowDevInfo(false)}>
          <div className="bg-[#f2f0e6] p-8 rounded-lg shadow-2xl max-w-md w-full mx-4 animate-in zoom-in-95 duration-300" onClick={(e) => e.stopPropagation()}>
            <div className="text-center mb-8">
              <div className="w-28 h-28 mx-auto rounded-full overflow-hidden mb-4 shadow-lg border-4 border-[#b91c1c]">
                <img
                  src="/assets/主角照片/tn.jpg"
                  alt="韦君儒"
                  className="w-full h-full object-cover"
                />
              </div>
              <h2 className="text-3xl font-black text-slate-900 tracking-widest mb-2" style={{ fontFamily: '"Noto Serif SC", serif' }}>
                韦君儒
              </h2>
              <p className="text-slate-600 tracking-wider">独立开发人</p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-4 p-3 bg-slate-100 rounded-lg">
                <Mail size={20} className="text-[#b91c1c]" />
                <div>
                  <div className="text-xs text-slate-500 uppercase tracking-wider">邮箱</div>
                  <div className="text-slate-800 font-mono">1617266489@qq.com</div>
                </div>
              </div>

              <div className="flex items-center gap-4 p-3 bg-slate-100 rounded-lg">
                <MessageCircle size={20} className="text-[#22c55e]" />
                <div>
                  <div className="text-xs text-slate-500 uppercase tracking-wider">微信号</div>
                  <div className="text-slate-800 font-mono">veziru777</div>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowDevInfo(false)}
              className="w-full mt-8 px-6 py-3 bg-[#b91c1c] text-[#f2f0e6] font-bold tracking-widest hover:bg-[#991b1b] transition-colors rounded-sm"
            >
              知道了
            </button>
          </div>
        </div>
      )}

      {/* --- ROGUE SUB-MENU OVERLAY (Endless/Timed) --- */}
      {showRogueSubMenu && activeClass && (
        <div className="absolute inset-0 z-50 bg-slate-900/90 backdrop-blur-md flex items-center justify-center animate-in fade-in duration-300" onClick={() => setShowRogueSubMenu(false)}>
          <div className="bg-[#f2f0e6] p-8 rounded-lg shadow-2xl max-w-lg w-full mx-4 animate-in zoom-in-95 duration-300" onClick={(e) => e.stopPropagation()}>
            <div className="text-center mb-8">
              <h2 className="text-3xl font-black text-slate-900 tracking-widest mb-2" style={{ fontFamily: '"Noto Serif SC", serif' }}>
                选 择 挑 战
              </h2>
              <p className="text-slate-500 tracking-wider text-sm">请选择你的征途</p>
            </div>

            <div className="flex gap-6 justify-center">
              {/* Endless Mode */}
              <div
                className="group cursor-pointer flex flex-col items-center p-6 border-2 border-slate-300 rounded-lg hover:border-[#b91c1c] hover:bg-slate-50 transition-all duration-300"
                onClick={() => { setShowRogueSubMenu(false); onSelectClass(activeClass, GameMode.ENDLESS); }}
              >
                <div className="w-20 h-20 border-4 border-[#b91c1c] rounded-sm flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <span className="text-4xl font-black text-[#b91c1c]" style={{ fontFamily: '"Noto Serif SC", serif' }}>∞</span>
                </div>
                <span className="text-xl font-black text-slate-800 tracking-widest" style={{ fontFamily: '"Noto Serif SC", serif' }}>无尽杀伐</span>
                <span className="text-xs text-slate-500 mt-2 tracking-wider">无限制 · 持续挑战</span>
              </div>

              {/* Timed Mode */}
              <div
                className="group cursor-pointer flex flex-col items-center p-6 border-2 border-slate-300 rounded-lg hover:border-[#b91c1c] hover:bg-slate-50 transition-all duration-300"
                onClick={() => { setShowRogueSubMenu(false); onSelectClass(activeClass, GameMode.TIMED); }}
              >
                <div className="w-20 h-20 border-4 border-[#b91c1c] rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <span className="text-3xl font-black text-[#b91c1c]" style={{ fontFamily: '"Noto Serif SC", serif' }}>20</span>
                </div>
                <span className="text-xl font-black text-slate-800 tracking-widest" style={{ fontFamily: '"Noto Serif SC", serif' }}>限时挑战</span>
                <span className="text-xs text-slate-500 mt-2 tracking-wider">20分钟 · 七波抗争</span>
              </div>
            </div>

            <button
              onClick={() => setShowRogueSubMenu(false)}
              className="w-full mt-8 px-6 py-3 bg-slate-200 text-slate-700 font-bold tracking-widest hover:bg-slate-300 transition-colors rounded-sm"
            >
              返回
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default MainMenu;
