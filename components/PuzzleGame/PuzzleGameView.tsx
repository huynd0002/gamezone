
import React, { useState, useEffect, useRef } from 'react';
import { Button } from '../ui/Button';
import { ArrowLeft, Clock, RotateCcw, Trophy, Play, Check, Star, Heart, Sparkles, Frown, Music2, Image as ImageIcon, Upload, Trash2, Zap, XCircle, User, Grid3x3, Grid2x2, Grid } from 'lucide-react';
import { Player } from '../../types';

interface PuzzlePiece {
  id: number;     // Original position index
  currentPos: number | null; // Current slot index (0 to total-1), or null if in tray
}

type DifficultyLevel = 2 | 3 | 4; // 2x2, 3x3, 4x4

const playSound = (type: 'pop' | 'success' | 'win' | 'click' | 'tick' | 'fail') => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;

    switch (type) {
      case 'pop':
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.1);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
      case 'success':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now); 
        osc.frequency.setValueAtTime(659.25, now + 0.1);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
        break;
      case 'click':
        osc.frequency.setValueAtTime(300, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
        break;
      case 'tick':
         osc.type = 'square';
         osc.frequency.setValueAtTime(800, now);
         gain.gain.setValueAtTime(0.03, now);
         gain.gain.exponentialRampToValueAtTime(0.01, now + 0.03);
         osc.start(now);
         osc.stop(now + 0.03);
         break;
      case 'fail':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.linearRampToValueAtTime(100, now + 0.4);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
        break;
      case 'win':
        [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach((f, i) => {
           const o = ctx.createOscillator();
           const g = ctx.createGain();
           o.connect(g); g.connect(ctx.destination);
           o.type = 'triangle';
           o.frequency.value = f;
           const start = now + i * 0.1;
           g.gain.setValueAtTime(0, start);
           g.gain.linearRampToValueAtTime(0.3, start + 0.05);
           g.gain.linearRampToValueAtTime(0, start + 0.5);
           o.start(start);
           o.stop(start + 0.5);
        });
        break;
    }
  } catch (e) {}
};

// CSS Styles injected for effects
const styles = `
  @keyframes stripes {
    from { background-position: 0 0; }
    to { background-position: 50px 0; }
  }
  .animate-stripes {
    background-image: linear-gradient(45deg, rgba(255, 255, 255, 0.3) 25%, transparent 25%, transparent 50%, rgba(255, 255, 255, 0.3) 50%, rgba(255, 255, 255, 0.3) 75%, transparent 75%, transparent);
    background-size: 50px 50px;
    animation: stripes 1s linear infinite;
  }
  @keyframes popIn {
    0% { transform: scale(0); opacity: 0; }
    70% { transform: scale(1.1); opacity: 1; }
    100% { transform: scale(1); opacity: 1; }
  }
  .animate-pop-in {
    animation: popIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
  }
  @keyframes float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-10px); }
  }
  .animate-float {
    animation: float 3s ease-in-out infinite;
  }
  .custom-scrollbar::-webkit-scrollbar {
    width: 6px;
  }
  .custom-scrollbar::-webkit-scrollbar-track {
    background: #f1f5f9;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb {
    background: #cbd5e1;
    border-radius: 4px;
  }
`;

export const PuzzleGameView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  // Game State
  const [players, setPlayers] = useState<Player[]>([]);
  const [setupMode, setSetupMode] = useState(true);
  const [currentPlayerIdx, setCurrentPlayerIdx] = useState(0);
  const [inputName1, setInputName1] = useState('');
  const [inputName2, setInputName2] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(2);

  // Image Management
  const [imageUrl, setImageUrl] = useState('');
  const [showGallery, setShowGallery] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<string[]>([
     'https://picsum.photos/seed/cute1/800/800',
     'https://picsum.photos/seed/cute2/800/800',
     'https://picsum.photos/seed/cute3/800/800',
     'https://picsum.photos/seed/cartoon/800/800'
  ]);
  const [usedImages, setUsedImages] = useState<string[]>([]);

  const [pieces, setPieces] = useState<PuzzlePiece[]>([]);
  const [timeLeft, setTimeLeft] = useState(60);
  const [isPlaying, setIsPlaying] = useState(false);
  const [roundEnded, setRoundEnded] = useState(false);
  const [gameWinner, setGameWinner] = useState<Player | null>(null);
  
  // Drag and Drop state
  const [draggedPieceId, setDraggedPieceId] = useState<number | null>(null);

  // Init game image
  const startRound = (specificImage?: string) => {
    let newUrl = specificImage;

    if (!newUrl) {
      let available = uploadedImages.filter(img => !usedImages.includes(img));
      if (available.length === 0) {
         available = uploadedImages;
         if (available.length > 0) {
            const randomIndex = Math.floor(Math.random() * available.length);
            newUrl = available[randomIndex];
            setUsedImages([newUrl]);
         } else {
             newUrl = `https://picsum.photos/seed/${Math.random()}/800/800`;
         }
      } else {
         const randomIndex = Math.floor(Math.random() * available.length);
         newUrl = available[randomIndex];
         setUsedImages(prev => [...prev, newUrl!]);
      }
    }
    
    // Create pieces based on difficulty
    const totalPieces = difficulty * difficulty;
    let newPieces: PuzzlePiece[] = Array.from({ length: totalPieces }, (_, i) => ({
      id: i,
      currentPos: null,
    }));

    // Randomize pieces for the tray
    for (let i = newPieces.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newPieces[i], newPieces[j]] = [newPieces[j], newPieces[i]];
    }

    setImageUrl(newUrl!);
    setPieces(newPieces);
    setTimeLeft(60);
    setIsPlaying(true);
    setRoundEnded(false);
  };

  const handleStartGame = () => {
    if (!inputName1 || !inputName2) return;
    setPlayers([
      { id: '1', name: inputName1, score: 0 },
      { id: '2', name: inputName2, score: 0 }
    ]);
    setSetupMode(false);
    setIsPlaying(false);
    playSound('click');
  };

  const handleReset = () => {
    playSound('click');
    if (imageUrl) {
        const totalPieces = difficulty * difficulty;
        let newPieces: PuzzlePiece[] = Array.from({ length: totalPieces }, (_, i) => ({
            id: i,
            currentPos: null,
        }));
        // Randomize pieces for the tray
        for (let i = newPieces.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [newPieces[i], newPieces[j]] = [newPieces[j], newPieces[i]];
        }

        setPieces(newPieces);
        setTimeLeft(60);
        setIsPlaying(true);
        setRoundEnded(false);
    } else {
        startRound();
    }
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setUploadedImages(prev => [result, ...prev]);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteImage = (index: number) => {
    const newImages = [...uploadedImages];
    newImages.splice(index, 1);
    setUploadedImages(newImages);
    playSound('click');
  };

  // Timer
  useEffect(() => {
    let timer: any;
    if (isPlaying && timeLeft > 0 && !roundEnded) {
      timer = setInterval(() => {
        setTimeLeft(prev => {
           if(prev <= 10 && prev > 0) playSound('tick');
           return prev - 1;
        });
      }, 1000);
    } else if (timeLeft === 0 && isPlaying) {
      setIsPlaying(false);
      playSound('fail');
    }
    return () => clearInterval(timer);
  }, [isPlaying, timeLeft, roundEnded]);

  // Check Win Condition
  useEffect(() => {
    if (isPlaying && pieces.length > 0 && pieces.every(p => p.currentPos === p.id)) {
      const points = Math.ceil(timeLeft / 2) + (difficulty * 5); // Bonus for difficulty
      handleRoundEnd(points);
    }
  }, [pieces, isPlaying]);

  const handleRoundEnd = (points: number) => {
    setIsPlaying(false);
    setRoundEnded(true);
    if (points > 0) playSound('win');
    
    setPlayers(prev => {
      const newPlayers = [...prev];
      newPlayers[currentPlayerIdx].score += points;
      if (newPlayers[currentPlayerIdx].score >= 100) {
        setGameWinner(newPlayers[currentPlayerIdx]);
      }
      return newPlayers;
    });
  };

  const nextTurn = () => {
    setRoundEnded(false);
    setCurrentPlayerIdx((prev) => (prev + 1) % players.length);
    setIsPlaying(false);
    setTimeLeft(60);
    setImageUrl('');
  };

  // --- Drag & Drop Logic ---
  const handleDragStart = (e: React.DragEvent | React.TouchEvent, id: number) => {
    if ('dataTransfer' in e) {
      e.dataTransfer.setData('text/plain', id.toString());
      e.dataTransfer.effectAllowed = 'move';
    }
    setDraggedPieceId(id);
    playSound('pop');
  };

  const handleDrop = (e: React.DragEvent, targetSlotIdx: number) => {
    e.preventDefault();
    const id = parseInt(e.dataTransfer.getData('text/plain'));
    placePiece(id, targetSlotIdx);
  };

  const handleTouchDrop = (targetSlotIdx: number) => {
    if (draggedPieceId !== null) {
      placePiece(draggedPieceId, targetSlotIdx);
      setDraggedPieceId(null);
    }
  };

  const placePiece = (id: number, targetSlotIdx: number) => {
    const draggedPiece = pieces.find(p => p.id === id);
    if (!draggedPiece) return;
    const occupiedPiece = pieces.find(p => p.currentPos === targetSlotIdx);
    const originSlot = draggedPiece.currentPos;

    setPieces(prev => prev.map(p => {
      if (p.id === id) {
        if (id === targetSlotIdx) playSound('success');
        return { ...p, currentPos: targetSlotIdx };
      }
      if (occupiedPiece && p.id === occupiedPiece.id) {
        return { ...p, currentPos: originSlot };
      }
      return p;
    }));
  };

  // Helper to calculate background position based on grid size (difficulty)
  // Formula: (index % cols) * (100 / (cols - 1))%
  const getBackgroundPos = (index: number) => {
    const cols = difficulty;
    
    const x = (index % cols) * (100 / (cols - 1));
    const y = Math.floor(index / cols) * (100 / (cols - 1));
    return `${x}% ${y}%`;
  };

  // Helper for Grid Classes
  const getGridClass = () => {
      if (difficulty === 2) return 'grid-cols-2';
      if (difficulty === 3) return 'grid-cols-3';
      return 'grid-cols-4';
  };

  // -- RENDER --

  if (setupMode) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-100 to-purple-100 flex items-center justify-center p-4 font-bubblegum">
        <div className="bg-white p-8 rounded-[2.5rem] shadow-2xl max-w-md w-full border-8 border-pink-300 text-center relative overflow-hidden animate-pop-in">
          <div className="flex justify-center mb-6">
             <div className="bg-pink-100 p-6 rounded-full border-4 border-pink-200">
                <ImageIcon size={64} className="text-pink-500 animate-bounce" />
             </div>
          </div>
          <h1 className="text-4xl text-pink-600 mb-2 font-black uppercase">Ghép Tranh</h1>
          <p className="text-gray-500 mb-6 font-bold">Cùng thi tài tinh mắt nào!</p>
          
          <div className="space-y-4 mb-6">
            <input 
                value={inputName1}
                onChange={e => setInputName1(e.target.value)}
                className="w-full bg-pink-50 border-4 border-pink-100 rounded-2xl px-6 py-3 text-xl outline-none focus:border-pink-400 text-pink-700 placeholder-pink-200"
                placeholder="Tên Người Chơi 1"
            />
            <input 
                value={inputName2}
                onChange={e => setInputName2(e.target.value)}
                className="w-full bg-blue-50 border-4 border-blue-100 rounded-2xl px-6 py-3 text-xl outline-none focus:border-blue-400 text-blue-700 placeholder-blue-200"
                placeholder="Tên Người Chơi 2"
            />
          </div>

          <div className="mb-8">
              <label className="block text-gray-500 font-bold mb-2">Chọn Độ Khó</label>
              <div className="flex gap-2 justify-center">
                  {[2, 3, 4].map((d) => (
                      <button 
                        key={d}
                        onClick={() => setDifficulty(d as DifficultyLevel)}
                        className={`
                            flex-1 py-3 rounded-xl border-4 font-black transition-all flex flex-col items-center gap-1
                            ${difficulty === d 
                                ? 'bg-pink-500 text-white border-pink-600 shadow-lg scale-105' 
                                : 'bg-gray-100 text-gray-400 border-gray-200 hover:bg-gray-200'
                            }
                        `}
                      >
                         {d === 2 && <Grid2x2 size={24}/>}
                         {d === 3 && <Grid3x3 size={24}/>}
                         {d === 4 && <Grid size={24}/>}
                         <span className="text-sm">{d}x{d}</span>
                      </button>
                  ))}
              </div>
          </div>

          <Button onClick={handleStartGame} className="w-full bg-pink-500 hover:bg-pink-400 shadow-[0_6px_0_0_rgba(219,39,119,1)] active:shadow-none active:translate-y-2 text-2xl py-4 rounded-2xl">
            Sẵn sàng!
          </Button>
          <button onClick={onBack} className="mt-6 text-gray-400 hover:text-gray-600 underline font-bold">Quay lại</button>
        </div>
      </div>
    );
  }

  if (gameWinner) {
     return (
        <div className="min-h-screen bg-yellow-50 flex flex-col items-center justify-center p-4 font-bubblegum text-center relative overflow-hidden">
           <style>{styles}</style>
           {Array.from({length: 50}).map((_,i) => (
             <div key={i} className="absolute w-4 h-4 rounded-full animate-bounce" style={{
               left: Math.random()*100+'%', 
               top: -20, 
               animationDuration: Math.random()*2+2+'s',
               backgroundColor: ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'][Math.floor(Math.random()*5)]
             }} />
           ))}
           <div className="animate-pop-in">
             <Trophy size={160} className="text-yellow-400 mb-6 drop-shadow-xl mx-auto animate-bounce" />
             <h1 className="text-6xl md:text-8xl text-yellow-600 mb-4 font-bold drop-shadow-sm">CHIẾN THẮNG!</h1>
             <p className="text-3xl md:text-5xl text-gray-600 mb-12">Chúc mừng <b className="text-pink-500 bg-pink-100 px-4 rounded-xl">{gameWinner.name}</b><br/>đã vô địch!</p>
             <div className="flex gap-4 justify-center">
               <Button size="lg" onClick={() => {
                  setGameWinner(null);
                  setSetupMode(true);
                  setPlayers([]);
                  setCurrentPlayerIdx(0);
                  setUsedImages([]);
                  playSound('click');
               }} className="bg-green-500 shadow-green-700 text-2xl px-8 py-6 h-auto">Chơi lại từ đầu</Button>
             </div>
           </div>
        </div>
     );
  }

  const currentPlayer = players[currentPlayerIdx];

  return (
    <div className="min-h-screen bg-sky-50 flex flex-col font-bubblegum selection:bg-pink-200 relative overflow-hidden">
      <style>{styles}</style>

      {/* Background Icons */}
      <div className="absolute top-20 left-10 text-yellow-300 opacity-50 animate-float" style={{animationDelay: '0s'}}><Star size={80} fill="currentColor"/></div>
      <div className="absolute bottom-20 right-10 text-pink-300 opacity-50 animate-float" style={{animationDelay: '1s'}}><Heart size={80} fill="currentColor"/></div>

      <div className="fixed bottom-2 left-0 right-0 text-center pointer-events-none z-0 opacity-80">
        <h1 className="text-4xl md:text-6xl font-black text-sky-200 drop-shadow-lg tracking-widest uppercase">Ghép Tranh Đáng Yêu</h1>
      </div>

      {/* Top Bar */}
      <div className="bg-white/80 backdrop-blur-md p-4 shadow-sm flex justify-between items-center relative z-20 sticky top-0 border-b border-sky-100 shrink-0">
        <div className="flex gap-2">
           <button onClick={onBack} className="p-3 bg-gray-100 rounded-2xl hover:bg-gray-200 transition-colors shadow-sm active:scale-95">
              <ArrowLeft size={28} className="text-gray-600"/>
           </button>
           <button onClick={() => setShowGallery(true)} className="p-3 bg-indigo-100 rounded-2xl hover:bg-indigo-200 transition-colors shadow-sm active:scale-95 text-indigo-600 flex items-center gap-2 font-bold">
              <ImageIcon size={28}/> <span className="hidden md:inline">Kho Ảnh</span>
           </button>
        </div>
        {isPlaying && (
            <div className="flex gap-2">
                <Button variant="outline" onClick={handleReset} className="!rounded-2xl !py-2">
                    <RotateCcw size={20} /> <span className="hidden sm:inline">Chơi lại</span>
                </Button>
            </div>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center overflow-auto p-4 z-10 relative">
        <div className="flex flex-col xl:flex-row items-center justify-center gap-8 w-full max-w-[1600px]">

            {/* Left: Game Board */}
            <div className="flex flex-col items-center gap-6 relative">
              
              {/* Ready Screen */}
              {!isPlaying && !roundEnded && !gameWinner && (
                 <div className="absolute inset-0 z-40 flex items-center justify-center bg-sky-50/80 backdrop-blur-sm rounded-[3rem]">
                    <div className="text-center animate-pop-in">
                        <div className="text-2xl md:text-4xl font-bold text-sky-600 mb-6 bg-white px-6 py-2 rounded-full shadow-lg border-2 border-sky-200">
                            Lượt chơi của <span className={currentPlayerIdx === 0 ? 'text-pink-500' : 'text-blue-500'}>{currentPlayer.name}</span>
                        </div>
                        <button 
                            onClick={() => { playSound('click'); startRound(); }}
                            className="bg-gradient-to-br from-green-400 to-emerald-600 text-white text-4xl md:text-6xl font-black py-8 px-16 rounded-[3rem] shadow-[0_10px_0_0_rgba(6,95,70,0.3)] hover:scale-105 active:scale-95 active:shadow-none active:translate-y-2 transition-all border-8 border-white ring-4 ring-emerald-200"
                        >
                            BẮT ĐẦU
                        </button>
                        <p className="mt-8 text-sky-400 font-bold animate-pulse">Cấp độ: {difficulty}x{difficulty}</p>
                    </div>
                 </div>
              )}

              {/* Timer */}
              <div className="w-full max-w-2xl mx-auto relative group shrink-0">
                 <div className="h-10 md:h-12 bg-white rounded-full border-4 border-slate-200 shadow-inner overflow-hidden relative">
                    <div 
                      className={`h-full transition-all duration-1000 ease-linear animate-stripes ${
                        timeLeft < 10 ? 'bg-red-500' : 
                        timeLeft < 30 ? 'bg-yellow-400' : 'bg-green-400'
                      }`}
                      style={{ width: `${(timeLeft / 60) * 100}%` }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center gap-2">
                       <Clock size={24} className="text-slate-700"/> 
                       <span className="text-2xl font-black text-slate-700 drop-shadow-sm">{timeLeft}s</span>
                    </div>
                 </div>
              </div>

              {/* PUZZLE BOARD */}
              <div className="relative p-3 bg-[#e8be88] rounded-[1rem] shadow-2xl border-8 border-[#d4a36a] transform transition-all hover:scale-[1.005]">
                 {/* Wood Texture CSS */}
                 <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/wood-pattern.png')] pointer-events-none"></div>

                 <div className={`grid ${getGridClass()} gap-0.5 bg-black/20 w-[350px] h-[350px] md:w-[650px] md:h-[650px] rounded-lg overflow-hidden border-4 border-black/10 relative`}>
                    
                    {[...Array(difficulty * difficulty)].map((_, slotIdx) => {
                      const pieceInSlot = pieces.find(p => p.currentPos === slotIdx);
                      const isCorrect = pieceInSlot?.id === slotIdx;
                      
                      return (
                        <div 
                          key={slotIdx}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => handleDrop(e, slotIdx)}
                          onClick={() => handleTouchDrop(slotIdx)} 
                          className={`
                            relative bg-white/10 flex items-center justify-center
                            transition-all duration-300 overflow-hidden
                            ${draggedPieceId !== null ? 'bg-yellow-100/20' : ''}
                            ${isCorrect ? 'z-10' : ''}
                          `}
                        >
                          {!pieceInSlot && (
                             <div className="text-black/10 text-4xl font-black w-full h-full flex items-center justify-center border border-dashed border-black/10">
                                {slotIdx + 1}
                             </div>
                          )}
                          
                          {pieceInSlot && (
                             <div 
                               draggable={!isCorrect}
                               onDragStart={(e) => !isCorrect && handleDragStart(e, pieceInSlot.id)}
                               onClick={(e) => {
                                 if(!isCorrect) {
                                   e.stopPropagation(); 
                                   setDraggedPieceId(pieceInSlot.id);
                                   playSound('pop');
                                 }
                               }}
                               className={`
                                 w-full h-full cursor-grab active:cursor-grabbing shadow-sm animate-pop-in
                                 ${isCorrect ? 'cursor-default ring-0 brightness-105' : 'hover:brightness-110'}
                               `}
                               style={{
                                 backgroundImage: `url(${imageUrl})`,
                                 backgroundSize: `${difficulty * 100}% ${difficulty * 100}%`,
                                 backgroundPosition: getBackgroundPos(pieceInSlot.id),
                                 width: '100%', 
                                 height: '100%'
                               }}
                             />
                          )}
                          {/* Drop Target Highlight */}
                          {draggedPieceId !== null && !pieceInSlot && (
                             <div className="absolute inset-1 border-4 border-dashed border-yellow-400 rounded-lg animate-pulse pointer-events-none"></div>
                          )}
                          {/* Success Snap Flash */}
                          {isCorrect && pieceInSlot && (
                             <div className="absolute inset-0 border-4 border-green-400 animate-ping opacity-50 pointer-events-none"></div>
                          )}
                        </div>
                      );
                    })}
                 </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="flex flex-col gap-6 w-full max-w-xl xl:w-[520px]">
                
                {/* Scoreboard Row */}
                <div className="flex gap-4">
                    {/* Scoreboard */}
                    <div className="flex-1 bg-white/90 backdrop-blur-md rounded-[2rem] border-4 border-white shadow-xl flex flex-col p-4 w-full h-fit">
                        <h3 className="text-xl md:text-2xl text-sky-600 font-bold mb-4 flex items-center justify-center gap-2 border-b-2 border-sky-100 pb-2">
                            <Trophy size={24} className="text-yellow-500 fill-yellow-500" /> Bảng Điểm
                        </h3>
                        <div className="space-y-2">
                            {players.map((p, idx) => (
                                <div key={p.id} className={`
                                    relative p-3 rounded-xl transition-all duration-300 border-b-4 flex items-center justify-between
                                    ${idx === currentPlayerIdx 
                                        ? 'bg-white shadow-md border-pink-400 ring-2 ring-pink-100 z-10' 
                                        : 'bg-slate-50/50 border-slate-200 opacity-80'
                                    }
                                `}>
                                    <div className="flex items-center gap-2 min-w-0">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shadow-sm ${idx === 0 ? 'bg-pink-400' : 'bg-blue-400'}`}>
                                            <User size={20} />
                                        </div>
                                        <div className="font-bold text-lg text-slate-700 truncate max-w-[100px]">{p.name}</div>
                                    </div>
                                    <div className="bg-slate-100 rounded-lg px-2 py-0.5 text-center shrink-0">
                                        <span className="text-xl font-black text-slate-800">{p.score}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* THE TRAY (Square Layout) */}
                <div className="bg-white/80 backdrop-blur-sm p-6 rounded-[2rem] border-4 border-white w-full flex flex-col gap-4 shadow-xl h-fit min-h-[400px]">
                   <div className="flex items-center justify-center gap-2 bg-sky-100 py-2 px-4 rounded-full self-center w-full">
                      <Grid className="text-sky-600" size={24}/>
                      <h3 className="text-sky-700 text-xl font-black uppercase tracking-widest text-center">Kho Mảnh Ghép</h3>
                   </div>
                   
                   <div className="grid grid-cols-2 gap-2 md:gap-4 overflow-y-auto max-h-[600px] custom-scrollbar p-2 bg-slate-50/50 rounded-xl border-2 border-slate-100">
                    {pieces.filter(p => p.currentPos === null).map((p) => (
                      <div 
                        key={p.id} 
                        draggable 
                        onDragStart={(e) => handleDragStart(e, p.id)}
                        onClick={() => {
                            setDraggedPieceId(p.id);
                            playSound('pop');
                        }}
                        className={`
                            aspect-square cursor-grab active:cursor-grabbing hover:scale-105 transition-all
                            shadow-md rounded-xl overflow-hidden border-2 border-white ring-2 ring-sky-100
                            ${draggedPieceId === p.id ? 'ring-4 ring-yellow-400 scale-95 opacity-50' : ''}
                        `}
                      >
                         <div 
                           className="w-full h-full pointer-events-none"
                           style={{
                             backgroundImage: `url(${imageUrl})`,
                             backgroundSize: `${difficulty * 100}% ${difficulty * 100}%`,
                             backgroundPosition: getBackgroundPos(p.id),
                           }}
                         />
                      </div>
                    ))}
                    {pieces.filter(p => p.currentPos === null).length === 0 && (
                        <div className="col-span-2 text-center text-gray-400 py-8 font-bold flex flex-col items-center">
                            <Check size={48} className="mb-2 text-green-300"/>
                            Đã đặt hết mảnh ghép!
                        </div>
                    )}
                   </div>
                </div>
            </div>

        </div>
      </div>

      {/* Popups */}
      {roundEnded && !gameWinner && (
         <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-[2rem] p-8 max-w-sm w-full text-center relative border-8 border-green-400 animate-pop-in">
               <h2 className="text-4xl text-green-600 font-black mb-2">HOÀN THÀNH!</h2>
               <div className="my-6 relative inline-block">
                  <img src={imageUrl} className="w-72 md:w-80 rounded-xl shadow-lg border-4 border-white"/>
                  <div className="absolute -bottom-4 -right-4 bg-yellow-400 text-yellow-900 font-black px-4 py-2 rounded-full text-xl shadow-md rotate-12">
                     +100đ
                  </div>
               </div>
               <Button onClick={nextTurn} className="w-full text-2xl py-4 bg-green-500 hover:bg-green-400 shadow-[0_6px_0_0_rgba(21,128,61,1)]">
                 Tiếp tục <ArrowLeft className="ml-2 rotate-180"/>
               </Button>
            </div>
         </div>
      )}

      {!isPlaying && timeLeft === 0 && !roundEnded && !gameWinner && !setupMode && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-[2rem] p-8 max-w-sm w-full text-center relative border-8 border-red-400 animate-shake">
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-red-100 p-4 rounded-full border-4 border-red-200">
                     <Frown size={64} className="text-red-500" />
                  </div>
                  <h2 className="text-4xl text-red-600 font-black mt-8 mb-4">KHÔNG HOÀN THÀNH</h2>
                  <p className="text-xl text-gray-500 mb-8 font-bold">Hết giờ mất rồi bé ơi!</p>
                  
                  <Button onClick={nextTurn} className="w-full text-2xl py-4 bg-gray-500 hover:bg-gray-400 shadow-[0_6px_0_0_rgba(75,85,99,1)]">
                      Lượt tiếp theo
                  </Button>
              </div>
          </div>
      )}

      {/* Gallery Modal */}
      {showGallery && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200">
           <div className="bg-white rounded-[2.5rem] w-full max-w-4xl h-[80vh] flex flex-col border-8 border-white shadow-2xl overflow-hidden">
               <div className="bg-sky-100 p-6 flex justify-between items-center border-b-4 border-sky-200">
                   <h2 className="text-3xl text-sky-700 font-black flex items-center gap-3">
                       <ImageIcon className="fill-sky-200"/> KHO ẢNH CỦA BÉ
                   </h2>
                   <button onClick={() => setShowGallery(false)} className="bg-white p-3 rounded-full hover:bg-red-50 hover:text-red-500 text-gray-400 transition-all shadow-sm">
                       <XCircle size={32} />
                   </button>
               </div>
               
               <div className="flex-1 overflow-y-auto p-6 bg-slate-50 custom-scrollbar">
                   <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                       <label className="aspect-square bg-white border-4 border-dashed border-sky-300 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:bg-sky-50 hover:border-sky-400 transition-all group">
                           <div className="bg-sky-100 p-4 rounded-full mb-3 group-hover:scale-110 transition-transform">
                               <Upload size={32} className="text-sky-500" />
                           </div>
                           <span className="text-sky-500 font-bold text-lg">Thêm ảnh</span>
                           <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                       </label>

                       {uploadedImages.map((img, idx) => (
                           <div key={idx} className="group relative aspect-square rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all border-4 border-white hover:border-pink-400 cursor-pointer"
                                onClick={() => {
                                    startRound(img);
                                    setShowGallery(false);
                                    playSound('click');
                                }}
                           >
                               <img src={img} className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-500" />
                               <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                                   <Play size={48} className="text-white opacity-0 group-hover:opacity-100 transform scale-50 group-hover:scale-100 transition-all drop-shadow-lg"/>
                               </div>
                               <button 
                                  onClick={(e) => { e.stopPropagation(); handleDeleteImage(idx); }}
                                  className="absolute top-2 right-2 bg-white/90 p-2 rounded-full text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-sm z-10"
                               >
                                  <Trash2 size={20} />
                               </button>
                           </div>
                       ))}
                   </div>
               </div>
           </div>
        </div>
      )}

    </div>
  );
};
