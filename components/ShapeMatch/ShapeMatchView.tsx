
import React, { useState, useEffect, useRef } from 'react';
import { Button } from '../ui/Button';
import { ArrowLeft, RotateCcw, Volume2, VolumeX, Star, Sparkles, Heart, Trophy, Shapes, Info, Cloud, Sun, CheckCircle } from 'lucide-react';

interface ShapeMatchViewProps {
  onBack: () => void;
}

type ShapeType = 'circle' | 'square' | 'triangle';

interface ShapeItem {
  id: string;
  type: ShapeType;
  color: string;
  placed: boolean;
}

interface ShadowFrame {
  id: string;
  type: ShapeType;
  occupied: boolean;
}

// Định nghĩa màu sắc mặc định theo yêu cầu: Vuông Xanh, Tròn Đỏ, Tam Giác Vàng
const DEFAULT_COLORS = {
  circle: 'bg-red-500',
  square: 'bg-blue-500',
  triangle: 'bg-yellow-400',
};

const playSound = (type: 'ting' | 'boop' | 'win' | 'click') => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    switch (type) {
      case 'ting':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(1200, now + 0.1);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
        break;
      case 'boop':
        osc.type = 'square';
        osc.frequency.setValueAtTime(150, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
      case 'win':
        [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.connect(g); g.connect(ctx.destination);
            o.type = 'triangle';
            o.frequency.value = f;
            g.gain.setValueAtTime(0, now + i * 0.1);
            g.gain.linearRampToValueAtTime(0.2, now + i * 0.1 + 0.05);
            g.gain.linearRampToValueAtTime(0, now + i * 0.1 + 0.5);
            o.start(now); o.stop(now + 1);
        });
        break;
      case 'click':
        osc.frequency.setValueAtTime(400, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
        break;
    }
  } catch (e) {}
};

const Mascot: React.FC<{ state: 'idle' | 'happy' | 'thinking' | 'sad', size?: 'xs' | 'sm' | 'md' }> = ({ state, size = 'md' }) => {
  const sizeClasses = size === 'xs' ? 'w-10 h-10 md:w-12 md:h-12' : size === 'sm' ? 'w-14 h-14 md:w-16 md:h-16' : 'w-20 h-20 md:w-24 md:h-24';
  const earSize = size === 'xs' ? 'w-3 h-3' : size === 'sm' ? 'w-4 h-4' : 'w-6 h-6';
  const mouthSize = size === 'xs' ? 'w-2 h-1' : size === 'sm' ? 'w-3 h-1.5' : 'w-4 h-2';

  return (
    <div className={`relative ${sizeClasses} transition-all duration-300 transform ${state === 'happy' ? 'scale-110' : 'scale-100'}`}>
      <div className={`absolute inset-0 bg-amber-300 rounded-full border-2 md:border-4 border-amber-600 shadow-md flex flex-col items-center justify-center ${state === 'idle' ? 'animate-bounce' : ''}`}>
         <div className={`absolute -top-1 -left-0.5 ${earSize} bg-amber-300 rounded-full border-2 md:border-4 border-amber-600`}></div>
         <div className={`absolute -top-1 -right-0.5 ${earSize} bg-amber-300 rounded-full border-2 md:border-4 border-amber-600`}></div>
         <div className="flex gap-1.5 mb-0.5">
            {state === 'happy' ? (
               <><div className="w-2 h-0.5 bg-amber-900 rounded-full"></div><div className="w-2 h-0.5 bg-amber-900 rounded-full"></div></>
            ) : state === 'sad' ? (
               <><div className="w-1 h-1 bg-amber-900 rounded-full"></div><div className="w-1 h-1 bg-amber-900 rounded-full"></div></>
            ) : (
               <><div className="w-1 h-1 bg-amber-900 rounded-full animate-pulse"></div><div className="w-1 h-1 bg-amber-900 rounded-full animate-pulse"></div></>
            )}
         </div>
         <div className={`${mouthSize} border-amber-900 rounded-full ${state === 'sad' ? 'border-t-2 mt-0.5' : 'border-b-2 mb-0.5'}`}></div>
      </div>
    </div>
  );
};

export const ShapeMatchView: React.FC<ShapeMatchViewProps> = ({ onBack }) => {
  const [setupMode, setSetupMode] = useState(true);
  const [playerName, setPlayerName] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [mascotState, setMascotState] = useState<'idle' | 'happy' | 'thinking' | 'sad'>('idle');
  const [hintFrameId, setHintFrameId] = useState<string | null>(null);

  const [frames, setFrames] = useState<ShadowFrame[]>([
    { id: 'f1', type: 'circle', occupied: false },
    { id: 'f2', type: 'square', occupied: false },
    { id: 'f3', type: 'square', occupied: false },
    { id: 'f4', type: 'circle', occupied: false },
  ]);

  const [draggables, setDraggables] = useState<ShapeItem[]>([
    { id: 's1', type: 'circle', color: 'bg-red-500', placed: false },
    { id: 's2', type: 'square', color: 'bg-blue-500', placed: false },
    { id: 's3', type: 'triangle', color: 'bg-yellow-400', placed: false },
    { id: 's4', type: 'square', color: 'bg-blue-500', placed: false },
    { id: 's5', type: 'circle', color: 'bg-red-500', placed: false },
  ]);

  useEffect(() => {
    if (isPlaying && frames.every(f => f.occupied)) {
       handleVictory();
    }
  }, [frames]);

  const handleVictory = () => {
    setIsPlaying(false);
    setGameWon(true);
    setMascotState('happy');
    if (soundEnabled) playSound('win');
  };

  const resetGame = () => {
    playSound('click');
    setFrames(frames.map(f => ({ ...f, occupied: false })));
    setDraggables(draggables.map(d => ({ 
      ...d, 
      placed: false,
      color: DEFAULT_COLORS[d.type]
    })));
    setGameWon(false);
    setIsPlaying(true);
    setMascotState('idle');
    setHintFrameId(null);
  };

  const handleDragStart = (e: React.DragEvent, shapeId: string) => {
    e.dataTransfer.setData('shapeId', shapeId);
    setMascotState('thinking');
  };

  const handleDrop = (e: React.DragEvent, frameId: string) => {
    e.preventDefault();
    setHintFrameId(null);
    const shapeId = e.dataTransfer.getData('shapeId');
    const shape = draggables.find(d => d.id === shapeId);
    const frame = frames.find(f => f.id === frameId);

    if (shape && frame && !frame.occupied && shape.type === frame.type) {
      setFrames(frames.map(f => f.id === frameId ? { ...f, occupied: true } : f));
      setDraggables(draggables.map(d => d.id === shapeId ? { ...d, placed: true } : d));
      setMascotState('happy');
      if (soundEnabled) playSound('ting');
      setTimeout(() => setMascotState('idle'), 1000);
    } else {
      setMascotState('sad');
      if (soundEnabled) playSound('boop');
      setTimeout(() => setMascotState('idle'), 1000);
    }
  };

  const ShapeIcon: React.FC<{ type: ShapeType, color: string, className?: string }> = ({ type, color, className }) => {
    const base = `w-32 h-32 md:w-40 md:h-40 ${className} transition-all duration-300 flex items-center justify-center`;
    
    if (type === 'circle') return <div className={`${base} ${color} rounded-full shadow-md`}></div>;
    if (type === 'square') return <div className={`${base} ${color} rounded-[2rem] shadow-md`}></div>;
    if (type === 'triangle') return (
      <div className={`${base} filter drop-shadow-md`}>
        <svg viewBox="0 0 100 100" className="w-full h-full p-1">
          <path d="M50 5 L95 95 L5 95 Z" fill="currentColor" className={color.replace('bg-', 'text-')} />
        </svg>
      </div>
    );
    return null;
  };

  if (setupMode) {
    return (
      <div className="h-screen bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center p-4 font-nunito overflow-hidden relative">
         <div className="absolute top-10 left-10 text-white opacity-20 animate-bounce"><Cloud size={100} fill="currentColor"/></div>
         <div className="absolute bottom-20 right-20 text-yellow-300 opacity-20 animate-spin-slow"><Sun size={120} fill="currentColor"/></div>

         <div className="bg-white p-10 rounded-[4rem] shadow-2xl max-w-md w-full border-8 border-orange-200 text-center animate-in zoom-in relative z-10 overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-4 bg-orange-400"></div>
            <div className="bg-orange-100 p-6 rounded-full inline-block mb-4 shadow-sm animate-bounce ring-4 ring-orange-50">
                <Shapes size={64} className="text-orange-500" />
            </div>

            <div className="mb-6">
                <h1 className="text-6xl md:text-7xl font-bubblegum leading-none tracking-tighter filter drop-shadow-md">
                   <span className="inline-block transform -rotate-6 text-rose-500">Thả</span>
                   <span className="inline-block transform rotate-6 text-orange-500 ml-2">Hình</span>
                   <br/>
                   <span className="inline-block transform rotate-3 text-sky-500 text-5xl mt-2">Theo Bóng</span>
                </h1>
                <div className="flex justify-center gap-1 mt-2">
                   <Heart size={16} className="text-rose-300 fill-rose-300 animate-pulse"/>
                   <Star size={16} className="text-yellow-300 fill-yellow-300 animate-spin-slow"/>
                   <Heart size={16} className="text-rose-300 fill-rose-300 animate-pulse"/>
                </div>
            </div>

            <p className="text-gray-500 font-bold mb-6 text-lg">Bé hãy giúp chú gấu xếp hình nhé!</p>
            <input 
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              className="w-full bg-orange-50 border-4 border-orange-100 rounded-[2rem] px-6 py-4 text-xl outline-none focus:border-orange-500 text-orange-700 font-bold mb-6 text-center shadow-inner"
              placeholder="Nhập tên bé yêu..."
            />
            <Button onClick={() => { setSetupMode(false); setIsPlaying(true); }} className="w-full text-2xl py-5 rounded-[2rem] bg-orange-500 shadow-[0_8px_0_0_rgba(249,115,22,1)] active:translate-y-2 active:shadow-none border-4 border-white">BẮT ĐẦU CHƠI</Button>
            <button onClick={onBack} className="mt-4 text-gray-400 font-bold underline hover:text-orange-400 transition-colors">Quay lại</button>
         </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#FFFBEB] flex flex-col font-nunito overflow-hidden relative">
      {/* Victory Modal */}
      {gameWon && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
           <div className="bg-white rounded-[3rem] p-12 text-center max-w-lg w-full border-8 border-yellow-400 animate-pop-in shadow-2xl relative overflow-hidden">
              <div className="absolute inset-0 bg-yellow-50/30 opacity-50 pointer-events-none"></div>
              <div className="absolute -top-16 left-1/2 -translate-x-1/2">
                  <Trophy size={120} className="text-yellow-400 fill-yellow-200 drop-shadow-lg animate-bounce" />
              </div>
              <h2 className="text-6xl text-yellow-500 font-black mt-12 mb-4 font-bubblegum uppercase tracking-tight drop-shadow-sm">GIỎI LẮM BÉ ƠI! 🎉</h2>
              <p className="text-2xl text-gray-600 font-bold mb-8">Bé {playerName} đã hoàn thành xuất sắc!</p>
              <div className="flex gap-4 relative z-10">
                  <Button onClick={resetGame} size="lg" className="w-full text-xl bg-green-500 hover:bg-green-400 shadow-green-700">Chơi Lại</Button>
                  <Button onClick={onBack} size="lg" variant="outline" className="w-full text-xl">Thoát</Button>
              </div>
           </div>
           {Array.from({length: 20}).map((_, i) => (
             <Star key={i} className="absolute text-yellow-400 fill-yellow-200 animate-ping" style={{
               left: Math.random()*100 + '%',
               top: Math.random()*100 + '%',
               animationDelay: i * 0.2 + 's'
             }} size={Math.random()*40 + 20} />
           ))}
        </div>
      )}

      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm p-4 flex justify-between items-center shadow-sm z-30 border-b-4 border-orange-100 shrink-0">
           <Button variant="outline" size="sm" onClick={onBack} className="!rounded-xl border-2 hover:bg-rose-50 hover:border-rose-200">
               <ArrowLeft size={20}/>
           </Button>
           <div className="flex gap-4 items-center">
              <Mascot state={mascotState} size="xs" />
              <div className="text-center">
                  <span className="text-2xl font-black text-orange-700 block truncate max-w-[150px] md:max-w-none">{playerName}</span>
                  <span className="text-sm md:text-base font-black text-rose-500 font-bubblegum tracking-wide flex items-center justify-center gap-1">
                     Thả Hình Theo Bóng <Sparkles size={14}/>
                  </span>
              </div>
           </div>
           <div className="flex gap-2">
              <button 
                onClick={resetGame} 
                className="p-3 bg-blue-50 rounded-full text-blue-500 hover:bg-blue-100 transition-colors shadow-sm"
                title="Làm lại"
              >
                 <RotateCcw size={24}/>
              </button>
              <button onClick={() => setSoundEnabled(!soundEnabled)} className="p-3 bg-orange-50 rounded-full text-orange-500 hover:bg-orange-100 transition-colors shadow-sm">
                 {soundEnabled ? <Volume2 size={24}/> : <VolumeX size={24}/>}
              </button>
           </div>
      </div>

      <div className="flex-1 flex flex-col p-4 md:p-6 gap-6 md:gap-8 relative z-10 items-center justify-center min-h-0 overflow-y-auto custom-scrollbar">
        {/* Top Area: Shadow Frames */}
        <div className="w-full bg-white/60 rounded-[4rem] p-6 md:p-10 border-8 border-dashed border-orange-200 flex flex-wrap gap-6 md:gap-8 items-center justify-center max-w-5xl shrink-0 shadow-inner">
           {frames.map(frame => (
             <div 
               key={frame.id}
               onDragOver={(e) => { e.preventDefault(); setHintFrameId(frame.id); }}
               onDragLeave={() => setHintFrameId(null)}
               onDrop={(e) => handleDrop(e, frame.id)}
               className={`
                  w-32 h-32 md:w-40 md:h-40 flex items-center justify-center relative transition-all duration-300
                  ${frame.occupied ? 'scale-105' : 'scale-100'}
                  ${hintFrameId === frame.id ? 'bg-orange-100/50 ring-4 ring-orange-300 rounded-[2.5rem]' : ''}
               `}
             >
                {!frame.occupied ? (
                  <div className={`
                    w-full h-full bg-gray-200/50 border-4 border-dashed border-gray-300 flex items-center justify-center
                    ${frame.type === 'circle' ? 'rounded-full' : frame.type === 'square' ? 'rounded-[2rem]' : ''}
                  `}>
                     {frame.type === 'triangle' ? (
                       <svg viewBox="0 0 100 100" className="w-full h-full p-2 opacity-20">
                            <path d="M50 5 L95 95 L5 95 Z" fill="currentColor" className="text-gray-800" />
                       </svg>
                     ) : (
                       <div className="opacity-10 text-gray-800"><Star size={44} fill="currentColor"/></div>
                     )}
                  </div>
                ) : (
                  <div className="relative w-full h-full">
                    <ShapeIcon 
                        type={frame.type} 
                        color={draggables.find(d => d.type === frame.type && d.placed)?.color || DEFAULT_COLORS[frame.type]} 
                        className="animate-pop-in !w-full !h-full" 
                    />
                    <div className="absolute -top-2 -right-2 bg-white rounded-full p-1 shadow-sm animate-bounce">
                        <Star size={16} className="text-yellow-400 fill-yellow-400"/>
                    </div>
                  </div>
                )}
                
                {frame.occupied && <div className="absolute inset-0 bg-yellow-400/20 blur-xl rounded-full animate-pulse"></div>}
             </div>
           ))}
        </div>

        {/* Bottom Area: Draggable Shapes */}
        <div className="w-full max-w-5xl bg-white rounded-[3rem] p-6 shadow-xl border-8 border-white flex flex-col gap-4 items-center justify-center shrink-0">
           <h3 className="w-full text-center text-xl font-black text-rose-400 mb-1 uppercase tracking-widest flex items-center justify-center gap-2 font-bubblegum">
             <Heart size={20} className="fill-rose-400" /> Hình của bé yêu <Heart size={20} className="fill-rose-400" />
           </h3>
           <div className="flex flex-wrap gap-6 md:gap-8 items-center justify-center">
             {draggables.map(shape => (
               !shape.placed ? (
                 <div 
                   key={shape.id}
                   draggable
                   onDragStart={(e) => handleDragStart(e, shape.id)}
                   className="cursor-grab active:cursor-grabbing hover:rotate-6 transition-transform hover:scale-110 active:scale-95"
                 >
                   <ShapeIcon type={shape.type} color={shape.color} />
                 </div>
               ) : (
                 <div key={shape.id} className="w-32 h-32 md:w-40 md:h-40 bg-gray-50 rounded-[2rem] flex items-center justify-center border-2 border-dashed border-gray-200 grayscale opacity-30">
                    <CheckCircle size={28} className="text-gray-300" />
                 </div>
               )
             ))}
           </div>
        </div>
      </div>

      <footer className="p-2 md:p-4 text-center shrink-0">
         <div className="bg-white/95 backdrop-blur-sm inline-flex items-center gap-3 px-6 py-2.5 rounded-full shadow-lg border-2 border-orange-100 ring-4 ring-white/50">
            <Mascot state={mascotState} size="xs" />
            <p className="text-base md:text-xl font-black text-orange-600 font-bubblegum leading-none">
              {mascotState === 'happy' ? '“Giỏi lắm bé ơi!”' : 
               mascotState === 'sad' ? '“Chưa đúng rồi, thử lại nhé!”' : 
               mascotState === 'thinking' ? '“Bé đang suy nghĩ gì nhỉ?”' : '“Bé hãy kéo hình vào bóng nhé!”'}
            </p>
         </div>
      </footer>
    </div>
  );
};
