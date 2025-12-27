import React from 'react';
import { AppView } from '../types';
import { Button } from './ui/Button';
import { Gift, Type, HelpCircle, LogOut, Puzzle, Search, Sparkles, Star, Heart, Shapes } from 'lucide-react';

interface GameSelectionViewProps {
  onNavigate: (view: AppView) => void;
}

const GameCard: React.FC<{
  title: string;
  icon: React.ReactNode;
  color: string;
  glowColor: string;
  onClick: () => void;
}> = ({ title, icon, color, glowColor, onClick }) => (
  <article>
    <button
      onClick={onClick}
      aria-label={`Chơi trò ${title}`}
      className={`group relative overflow-hidden rounded-[2.5rem] p-8 ${color} shadow-xl transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-${glowColor}/40 border-8 border-white/30 text-left w-full h-72 flex flex-col justify-between items-start animate-in fade-in zoom-in duration-700`}
    >
      <div className="absolute -right-4 -bottom-4 text-white/20 transform rotate-12 group-hover:scale-125 group-hover:-rotate-12 transition-all duration-700 ease-out" aria-hidden="true">
        {React.cloneElement(icon as React.ReactElement<any>, { size: 180 })}
      </div>
      
      <div className="bg-white/30 w-20 h-20 rounded-[1.5rem] flex items-center justify-center backdrop-blur-md text-white shadow-lg border-2 border-white/50 group-hover:bg-white/50 transition-colors">
        {React.cloneElement(icon as React.ReactElement<any>, { size: 48, className: "drop-shadow-[0_4px_4px_rgba(0,0,0,0.2)]" })}
      </div>

      <div className="z-10">
        <h3 className="text-3xl md:text-4xl text-white font-bubblegum drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)] leading-tight mb-2">
          {title}
        </h3>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300" aria-hidden="true">
           <Star size={16} className="text-yellow-300 fill-yellow-300" />
           <Star size={16} className="text-yellow-300 fill-yellow-300" />
           <Star size={16} className="text-yellow-300 fill-yellow-300" />
        </div>
      </div>
      
      <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none"></div>
    </button>
  </article>
);

export const GameSelectionView: React.FC<GameSelectionViewProps> = ({ onNavigate }) => {
  return (
    <div className="min-h-screen bg-[#FDF6E3] p-6 md:p-12 relative overflow-hidden font-nunito">
      <div className="absolute top-10 right-[10%] text-sky-200 animate-bounce opacity-50 pointer-events-none"><CloudIcon size={120} /></div>
      <div className="absolute bottom-10 left-[5%] text-pink-200 animate-pulse opacity-50 rotate-12 pointer-events-none"><Heart size={80} fill="currentColor" /></div>
      <div className="absolute top-1/2 left-[2%] text-yellow-200 animate-spin-slow opacity-30 pointer-events-none"><Star size={60} fill="currentColor" /></div>

      <header className="flex flex-col md:flex-row justify-between items-center mb-16 gap-6 relative z-10">
        <div className="text-center md:text-left">
          <h1 className="text-5xl md:text-6xl text-slate-800 font-bubblegum drop-shadow-sm">
            Chào mừng bé yêu!
          </h1>
          <p className="text-xl md:text-2xl text-sky-500 font-bold mt-2 flex items-center justify-center md:justify-start gap-2">
            Bé muốn chơi trò gì hôm nay nào? <Sparkles className="text-yellow-400" aria-hidden="true" />
          </p>
        </div>
        <nav>
          <Button variant="danger" size="lg" onClick={() => onNavigate(AppView.LOGIN)} className="!rounded-full shadow-lg group">
            <LogOut size={24} className="group-hover:-translate-x-1 transition-transform" aria-hidden="true" />
            Thoát
          </Button>
        </nav>
      </header>

      <main className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 max-w-7xl mx-auto relative z-10">
        <GameCard
          title="Vòng Xoay May Mắn"
          icon={<Gift />}
          color="bg-gradient-to-br from-pink-400 to-rose-500"
          glowColor="pink-500"
          onClick={() => onNavigate(AppView.LUCKY_WHEEL)}
        />
        
        <GameCard
          title="Ghép Tranh Đáng Yêu"
          icon={<Puzzle />}
          color="bg-gradient-to-br from-purple-400 to-indigo-500"
          glowColor="indigo-500"
          onClick={() => onNavigate(AppView.PUZZLE)}
        />

        <GameCard
          title="Thả Hình Theo Bóng"
          icon={<Shapes />}
          color="bg-gradient-to-br from-amber-400 to-orange-500"
          glowColor="orange-500"
          onClick={() => onNavigate(AppView.SHAPE_MATCH)}
        />
        
        <GameCard
          title="Lật Ô Chữ"
          icon={<Type />}
          color="bg-gradient-to-br from-emerald-400 to-teal-500"
          glowColor="teal-500"
          onClick={() => onNavigate(AppView.WORD_FLIP)}
        />

        <GameCard
          title="Kính Lúp Bất Ngờ"
          icon={<Search />}
          color="bg-gradient-to-br from-blue-400 to-cyan-500"
          glowColor="blue-500"
          onClick={() => onNavigate(AppView.MAGIC_MAGNIFIER)}
        />

        <GameCard
          title="Trả Lời Câu Hỏi"
          icon={<HelpCircle />}
          color="bg-gradient-to-br from-slate-400 to-slate-500"
          glowColor="slate-500"
          onClick={() => { /* Placeholder */ }}
        />
      </main>
      
      <footer className="mt-20 text-center text-slate-400 font-bold pb-10">
         <p>&copy; 2025 KidZone Game Center - Nơi niềm vui bắt đầu</p>
      </footer>
    </div>
  );
};

const CloudIcon = ({ size }: { size: number }) => (
  <svg width={size} height={size / 1.5} viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.5,19c-3.037,0-5.5-2.463-5.5-5.5c0-0.07,0.002-0.139,0.005-0.208C11.53,13.125,11,12.123,11,11c0-2.209,1.791-4,4-4c0.232,0,0.457,0.021,0.676,0.06C16.326,5.322,17.938,4,19.75,4c2.347,0,4.25,1.903,4.25,4.25c0,0.14-0.008,0.279-0.023,0.416C24.646,9.157,25,9.789,25,10.5c0,1.933-1.567,3.5-3.5,3.5c-0.103,0-0.204-0.005-0.304-0.013C20.673,15.772,19.231,17,17.5,17z" transform="scale(0.8) translate(0, 5)" />
  </svg>
);