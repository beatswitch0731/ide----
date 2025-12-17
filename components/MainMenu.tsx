
import React, { useState } from 'react';
import { CharacterClass, GameMode } from '../types';
import { Sword, Crosshair, Flame, Wind, Scroll, Shield } from 'lucide-react';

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

  return (
    <div className="relative w-full h-screen bg-[#f2f0e6] overflow-hidden flex font-serif select-none">
      
      {/* --- Noise Texture Overlay --- */}
      <div className="absolute inset-0 opacity-10 pointer-events-none z-0 mix-blend-multiply" 
           style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }}>
      </div>

      {/* --- Decorative Background Ink --- */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[80vh] bg-gradient-to-br from-slate-200 to-transparent rounded-full blur-[100px] opacity-40 pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[10%] w-[40vw] h-[60vh] bg-gradient-to-tl from-slate-300 to-transparent rounded-full blur-[120px] opacity-30 pointer-events-none"></div>

      {/* --- MAIN CONTENT CONTAINER --- */}
      <div className="relative z-10 w-full h-full flex flex-row-reverse p-8 md:p-16 items-center">
        
        {/* --- 1. RIGHT: CLASS SELECTION (BAMBOO SLIPS) --- */}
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
                {/* Ink Bloom Animation Background */}
                <div className={`
                    absolute inset-0 bg-slate-900 transition-transform duration-700 ease-in-out origin-top
                    ${isActive ? 'scale-y-100' : 'scale-y-0 group-hover:scale-y-100'}
                `}></div>

                {/* Content */}
                <div className="relative z-10 flex flex-col items-center h-full">
                  {/* Top Icon */}
                  <div className={`mb-8 transition-colors duration-300 ${isActive ? 'text-[#b91c1c]' : 'text-slate-800 group-hover:text-[#f2f0e6]'}`}>
                    <c.icon size={24} strokeWidth={1.5} />
                  </div>

                  {/* Vertical Text Name */}
                  <div className="flex-1 flex items-center justify-center writing-vertical-rl text-3xl font-black tracking-[0.5em]" style={{ fontFamily: '"Noto Serif SC", serif' }}>
                    <span className={`transition-colors duration-300 ${isActive ? 'text-[#f2f0e6]' : 'text-slate-900 group-hover:text-[#f2f0e6]'}`}>
                      {c.name}
                    </span>
                  </div>

                  {/* Bottom Seal Placeholder */}
                  <div className="mt-8 w-8 h-8 border border-current opacity-30 rotate-45 flex items-center justify-center text-[10px]">
                    {c.sub.substring(0, 1)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* --- 2. CENTER: DETAILS & MODE SELECTION (Appears when active) --- */}
        <div className="flex-1 h-[70vh] flex flex-col justify-center items-end pr-12 transition-all duration-500">
          {activeClass ? (
            <div className="flex flex-row-reverse items-start animate-in slide-in-from-right-8 fade-in duration-700">
              
              {/* Class Detail Text (Vertical) */}
              <div className="h-[50vh] border-r border-slate-300 px-8 flex flex-col items-center justify-start writing-vertical-rl">
                <h2 className="text-4xl font-black text-slate-800 tracking-widest mb-8">{CLASSES.find(c => c.id === activeClass)?.name}</h2>
                <p className="text-lg text-slate-600 tracking-wider leading-loose font-medium">
                  {CLASSES.find(c => c.id === activeClass)?.desc}
                </p>
                <div className="mt-12 text-slate-400 text-sm tracking-widest italic opacity-80">
                  {CLASSES.find(c => c.id === activeClass)?.poem}
                </div>
              </div>

              {/* Mode Selection (Red Seals) */}
              <div className="mr-16 flex flex-col gap-12 mt-12">
                {/* COMBAT MODE SEAL */}
                <div className="group relative cursor-pointer" onClick={() => onSelectClass(activeClass, GameMode.ROGUE)}>
                  <div className="w-24 h-24 border-4 border-[#b91c1c] rounded-sm flex items-center justify-center transform rotate-3 transition-transform duration-300 group-hover:rotate-0 group-hover:scale-110 bg-[#f2f0e6]">
                    <div className="absolute inset-1 border border-[#b91c1c] opacity-50"></div>
                    <span className="text-5xl font-black text-[#b91c1c]" style={{ fontFamily: '"Noto Serif SC", serif' }}>战</span>
                  </div>
                  <div className="absolute -right-12 top-8 writing-vertical-rl text-[#b91c1c] text-xs font-bold tracking-widest opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    无尽杀伐
                  </div>
                </div>

                {/* STORY MODE SEAL */}
                <div className="group relative cursor-pointer" onClick={() => onSelectClass(activeClass, GameMode.STORY)}>
                  <div className="w-24 h-24 border-4 border-[#b91c1c] rounded-full flex items-center justify-center transform -rotate-3 transition-transform duration-300 group-hover:rotate-0 group-hover:scale-110 bg-[#f2f0e6]">
                    <div className="absolute inset-1 border border-[#b91c1c] rounded-full opacity-50"></div>
                    <span className="text-5xl font-black text-[#b91c1c]" style={{ fontFamily: '"Noto Serif SC", serif' }}>剧</span>
                  </div>
                  <div className="absolute -right-12 top-8 writing-vertical-rl text-[#b91c1c] text-xs font-bold tracking-widest opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    江湖绘卷
                  </div>
                </div>
                
                <div className="mt-8 text-right text-xs text-slate-400 writing-vertical-rl h-24 tracking-widest opacity-60">
                   请选取印章以开始
                </div>
              </div>

            </div>
          ) : (
            /* Empty State Hint */
            <div className="flex items-center h-full opacity-30 writing-vertical-rl text-slate-500 tracking-[1em] font-bold text-sm animate-pulse">
              请 选 择 侠 客
            </div>
          )}
        </div>

        {/* --- 3. LEFT: MAIN TITLE --- */}
        <div className="h-full flex flex-col justify-between py-12 border-r border-slate-300/50 pr-8 mr-auto">
          {/* Top Seal */}
          <div className="w-10 h-10 border-2 border-[#b91c1c] p-1 rotate-12 opacity-80">
             <div className="w-full h-full bg-[#b91c1c] text-[#f2f0e6] flex items-center justify-center font-black text-xs leading-none">
                独<br/>行
             </div>
          </div>

          {/* Main Title */}
          <div className="flex-1 flex items-center writing-vertical-rl">
             <h1 className="text-8xl font-black text-slate-900 tracking-[0.2em] leading-none drop-shadow-sm" style={{ fontFamily: '"Noto Serif SC", serif' }}>
               天涯<span className="text-[#b91c1c]">·</span>过客
             </h1>
          </div>

          {/* Footer Info */}
          <div className="writing-vertical-rl text-[10px] text-slate-400 tracking-widest flex items-center gap-4">
             <span>VER 2.0.0</span>
             <span className="h-12 w-[1px] bg-slate-300"></span>
             <span>POWERED BY GEMINI</span>
          </div>
        </div>

      </div>
    </div>
  );
};

export default MainMenu;
