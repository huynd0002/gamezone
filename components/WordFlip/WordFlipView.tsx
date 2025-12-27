
import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, CheckCircle, RotateCcw, Star, Trophy, Image as ImageIcon, Sparkles, Egg, Bird, Cat, Dog, Fish, Rabbit, Snail, Turtle, Flower, Apple, Cherry, Car, Plane, Ghost, Smile, Sun, User, Play, Upload, Trash2, X, Plus, Shuffle, Clock, ThumbsUp, Wand2, Cloud, Circle, Square } from 'lucide-react';
import { Button } from '../ui/Button';

interface WordFlipViewProps {
  onBack: () => void;
}

// Icons for tiles
const TILE_ICONS = [
  Egg, Bird, Cat, Dog, Fish, Rabbit, Snail, Turtle, 
  Flower, Apple, Cherry, Car, Plane, Ghost, Smile, Sun
];

const COLORS = [
  'bg-red-200', 'bg-orange-200', 'bg-amber-200', 'bg-yellow-200', 
  'bg-lime-200', 'bg-green-200', 'bg-emerald-200', 'bg-teal-200',
  'bg-cyan-200', 'bg-sky-200', 'bg-blue-200', 'bg-indigo-200',
  'bg-violet-200', 'bg-purple-200', 'bg-fuchsia-200', 'bg-pink-200'
];

const playSound = (type: 'pop' | 'correct' | 'wrong' | 'win' | 'click' | 'magic') => {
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
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.1);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
      case 'magic':
        // Magical shimmering sound
        [600, 800, 1000, 1200, 1500].forEach((freq, i) => {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.connect(g); g.connect(ctx.destination);
            o.type = 'sine';
            o.frequency.setValueAtTime(freq, now + i*0.05);
            g.gain.setValueAtTime(0, now + i*0.05);
            g.gain.linearRampToValueAtTime(0.1, now + i*0.05 + 0.05);
            g.gain.linearRampToValueAtTime(0, now + i*0.05 + 0.3);
            o.start(now); o.stop(now + 1);
        });
        break;
      case 'correct':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(1046.50, now + 0.1);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
        break;
      case 'win':
        [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98].forEach((f, i) => {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.connect(g); g.connect(ctx.destination);
            o.type = 'square';
            o.frequency.value = f;
            g.gain.setValueAtTime(0, now + i * 0.1);
            g.gain.linearRampToValueAtTime(0.1, now + i * 0.1 + 0.05);
            g.gain.linearRampToValueAtTime(0, now + i * 0.1 + 0.4);
            o.start(now); o.stop(now + 1);
        });
        break;
      case 'click':
        osc.frequency.setValueAtTime(400, now);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
        break;
    }
  } catch (e) {}
};

const styles = `
  @keyframes flipOut {
    0% { transform: rotateY(0); opacity: 1; }
    100% { transform: rotateY(90deg); opacity: 0; }
  }
  .animate-flip-out {
    animation: flipOut 0.6s forwards;
  }
  @keyframes shine {
    0% { transform: translateX(-100%) skewX(-15deg); }
    100% { transform: translateX(200%) skewX(-15deg); }
  }
  .animate-shine {
    animation: shine 2s infinite;
  }
  @keyframes rainbow-flow {
    0% { background-position: 0% 50%; }
    100% { background-position: 100% 50%; }
  }
  .bg-rainbow-animated {
    background: linear-gradient(90deg, 
      #ef4444, #f97316, #facc15, #4ade80, #3b82f6, #6366f1, #a855f7, #ec4899,
      #ef4444, #f97316, #facc15, #4ade80, #3b82f6, #6366f1, #a855f7, #ec4899
    );
    background-size: 200% 100%;
    animation: rainbow-flow 2s linear infinite;
  }
  @keyframes popIn {
    0% { transform: scale(0); opacity: 0; }
    70% { transform: scale(1.1); opacity: 1; }
    100% { transform: scale(1); opacity: 1; }
  }
  .animate-pop-in {
    animation: popIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
  }
  @keyframes floatBG {
    0% { transform: translateY(0px) translateX(0px); }
    50% { transform: translateY(-20px) translateX(10px); }
    100% { transform: translateY(0px) translateX(0px); }
  }
  .animate-float-bg {
    animation: floatBG 6s ease-in-out infinite;
  }
  /* Custom Scrollbar */
  .custom-scrollbar::-webkit-scrollbar {
    width: 8px;
  }
  .custom-scrollbar::-webkit-scrollbar-track {
    background: #f0fdf4;
    border-radius: 4px;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb {
    background: #86efac;
    border-radius: 4px;
  }
`;

type Difficulty = 'easy' | 'hard';

export const WordFlipView: React.FC<WordFlipViewProps> = ({ onBack }) => {
  // Setup State
  const [isSetup, setIsSetup] = useState(true);
  const [playerName, setPlayerName] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');

  // Game State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentImage, setCurrentImage] = useState('https://picsum.photos/seed/kidzone/800/600');
  const [uploadedImages, setUploadedImages] = useState<string[]>([
    'https://picsum.photos/seed/kidzone/800/600',
    'https://picsum.photos/seed/cuteanimal/800/600',
    'https://picsum.photos/seed/cartoon/800/600',
    'https://picsum.photos/seed/family/800/600',
    'https://picsum.photos/seed/school/800/600',
  ]);
  const [usedImages, setUsedImages] = useState<string[]>([]);
  const [showGallery, setShowGallery] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // Difficulty Logic
  const gridSize = difficulty === 'easy' ? 9 : 16; // 3x3 or 4x4
  const gridCols = difficulty === 'easy' ? 'grid-cols-3' : 'grid-cols-4';
  
  const [tiles, setTiles] = useState<boolean[]>([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [gameWon, setGameWon] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  
  // Magic Wand State
  const [magicWands, setMagicWands] = useState(3);

  // Initialize first image in usedImages when game setup finishes
  const startGameFlow = () => {
    setUsedImages([currentImage]);
    // Init tiles based on difficulty
    setTiles(new Array(gridSize).fill(false));
    setIsSetup(false);
    setIsPlaying(false); // Waiting for user to click START
  };

  // Helper: Get a unique random image that hasn't been used yet
  const getUniqueRandomImage = (currentImg: string) => {
    let available = uploadedImages.filter(img => !usedImages.includes(img));
    if (available.length === 0) {
        setUsedImages([currentImg]);
        available = uploadedImages.filter(img => img !== currentImg);
    }
    if (available.length === 0) return currentImg;
    const randomIndex = Math.floor(Math.random() * available.length);
    const nextImg = available[randomIndex];
    setUsedImages(prev => [...prev, nextImg]);
    return nextImg;
  };

  // Timer Logic
  useEffect(() => {
    let interval: any;
    if (isPlaying && !gameWon && !isPaused && !isSetup && !showSuccessModal) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            revealRandomTile();
            return 10; // Reset timer
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, gameWon, isPaused, tiles, isSetup, showSuccessModal]);

  const handleStartGame = () => {
    if (!playerName.trim()) return;
    playSound('click');
    startGameFlow();
  };

  const handleStartRound = () => {
      playSound('click');
      setIsPlaying(true);
      revealRandomTile();
  };

  const revealRandomTile = () => {
    const coveredIndices = tiles.map((isRevealed, index) => !isRevealed ? index : -1).filter(i => i !== -1);
    if (coveredIndices.length > 0) {
      const randomIndex = coveredIndices[Math.floor(Math.random() * coveredIndices.length)];
      setTiles(prev => {
        const newTiles = [...prev];
        newTiles[randomIndex] = true;
        return newTiles;
      });
      playSound('pop');
    } else {
        setIsPaused(true);
    }
  };

  // Use Magic Wand
  const handleMagicWand = () => {
      if (magicWands <= 0 || !isPlaying || gameWon || showSuccessModal) return;
      playSound('magic');
      setMagicWands(prev => prev - 1);
      
      // Reveal 1 random tile (Updated per request)
      setTiles(prev => {
          const newTiles = [...prev];
          const coveredIndices = newTiles.map((isR, idx) => !isR ? idx : -1).filter(idx => idx !== -1);
          if (coveredIndices.length > 0) {
              const randomIdx = coveredIndices[Math.floor(Math.random() * coveredIndices.length)];
              newTiles[randomIdx] = true;
          }
          return newTiles;
      });
  };

  const switchImage = () => {
    const nextImg = getUniqueRandomImage(currentImage);
    setCurrentImage(nextImg);
    
    // Reset tiles for next round
    const newTiles = new Array(gridSize).fill(false);
    const randomStart = Math.floor(Math.random() * gridSize);
    newTiles[randomStart] = true;
    setTiles(newTiles);
    
    setTimeLeft(10);
    playSound('magic');
  };

  const handleCorrect = () => {
    playSound('correct');
    setIsPaused(true);
    setShowSuccessModal(true);

    setTimeout(() => {
        setShowSuccessModal(false);
        setScore(prev => {
            const newScore = prev + 10;
            if (newScore >= 100) {
                handleWin();
                return newScore;
            }
            switchImage();
            setIsPaused(false);
            return newScore;
        });
    }, 1500); 
  };

  const handleWin = () => {
    setGameWon(true);
    setIsPlaying(false);
    playSound('win');
    setTiles(new Array(gridSize).fill(true));
  };

  const handleReset = () => {
    playSound('click');
    setScore(0);
    setTiles(new Array(gridSize).fill(false));
    setTimeLeft(10);
    setGameWon(false);
    setIsPaused(false);
    setIsPlaying(false);
    setShowSuccessModal(false);
    setUsedImages([]);
    setMagicWands(3);
    const next = getUniqueRandomImage('');
    setCurrentImage(next);
  };
  
  const handleNextImage = () => {
      playSound('click');
      switchImage();
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setUploadedImages(prev => [result, ...prev]);
        playSound('click');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteImage = (index: number) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
    playSound('click');
  };

  const handleSelectImage = (img: string) => {
      setCurrentImage(img);
      handleReset(); 
      setShowGallery(false);
      playSound('click');
  };

  // --- RENDER: SETUP SCREEN ---
  if (isSetup) {
    return (
        <div className="min-h-screen bg-gradient-to-br from-green-100 to-yellow-100 flex items-center justify-center p-4 font-bubblegum overflow-hidden relative">
           {/* Animated Background */}
           <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-40">
              <Cloud size={100} className="text-white absolute top-10 left-10 animate-float-bg" style={{animationDelay: '0s'}} />
              <Cloud size={140} className="text-white absolute top-40 right-20 animate-float-bg" style={{animationDelay: '2s'}} />
              <Cloud size={80} className="text-white absolute bottom-20 left-1/3 animate-float-bg" style={{animationDelay: '4s'}} />
              <Circle size={40} className="text-yellow-200 absolute top-1/2 left-10 animate-bounce" />
              <Square size={30} className="text-green-200 absolute bottom-10 right-10 animate-spin-slow" />
           </div>

           <div className="bg-white/90 backdrop-blur-md p-8 md:p-12 rounded-[2.5rem] shadow-2xl max-w-md w-full border-8 border-green-400 text-center relative animate-pop-in z-10">
               <div className="absolute top-0 left-0 w-full h-6 bg-green-400"></div>
               
               <div className="inline-block bg-green-100 p-6 rounded-full mb-6 shadow-inner animate-bounce">
                   <User size={64} className="text-green-600" />
               </div>

               <h1 className="text-4xl text-green-700 font-black mb-2 uppercase">Chào Bé Yêu!</h1>
               <p className="text-gray-500 font-bold mb-6 text-lg">Cài đặt trò chơi</p>

               <div className="mb-6 text-left">
                   <label className="block text-green-600 font-bold mb-2 ml-2">Tên của bé</label>
                   <input 
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder="Nhập tên..."
                      className="w-full bg-green-50 border-4 border-green-200 rounded-2xl px-6 py-4 text-xl text-green-800 placeholder-green-300 focus:outline-none focus:border-green-500 transition-all mb-4"
                   />
                   
                   <label className="block text-green-600 font-bold mb-2 ml-2">Chọn độ khó</label>
                   <div className="flex gap-4">
                      <button 
                        onClick={() => setDifficulty('easy')}
                        className={`flex-1 py-3 rounded-xl border-4 font-bold transition-all ${difficulty === 'easy' ? 'bg-green-500 text-white border-green-600 shadow-md transform scale-105' : 'bg-gray-100 text-gray-400 border-gray-200'}`}
                      >
                         Dễ (3x3)
                      </button>
                      <button 
                        onClick={() => setDifficulty('hard')}
                        className={`flex-1 py-3 rounded-xl border-4 font-bold transition-all ${difficulty === 'hard' ? 'bg-orange-500 text-white border-orange-600 shadow-md transform scale-105' : 'bg-gray-100 text-gray-400 border-gray-200'}`}
                      >
                         Khó (4x4)
                      </button>
                   </div>
               </div>

               <Button 
                   onClick={handleStartGame}
                   className="w-full text-2xl py-5 rounded-2xl bg-green-500 hover:bg-green-400 shadow-[0_6px_0_0_rgba(21,128,61,1)] active:shadow-none active:translate-y-2 mb-4"
               >
                   VÀO GAME <Play className="ml-2 fill-current" />
               </Button>
               
               <button onClick={onBack} className="text-gray-400 hover:text-gray-600 underline font-bold">
                   Quay lại
               </button>
           </div>
        </div>
    );
  }

  // --- RENDER: MAIN GAME ---
  return (
    <div className="min-h-screen bg-yellow-50 flex flex-col font-bubblegum relative overflow-hidden selection:bg-green-200">
      <style>{styles}</style>

      {/* Live Animated Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <Cloud size={120} className="text-white opacity-40 absolute top-[10%] left-[5%] animate-float-bg" style={{animationDelay: '0s'}} />
          <Cloud size={160} className="text-white opacity-30 absolute top-[20%] right-[10%] animate-float-bg" style={{animationDelay: '3s'}} />
          <Star size={40} className="text-yellow-200 absolute top-[40%] left-[15%] animate-spin-slow" />
          <Star size={60} className="text-pink-100 absolute bottom-[20%] right-[20%] animate-pulse" />
          <Circle size={80} className="text-green-100 absolute bottom-[10%] left-[5%] animate-bounce" style={{animationDuration: '4s'}} />
      </div>

      {/* Top Bar */}
      <div className="bg-white/80 backdrop-blur-sm p-3 md:p-4 shadow-sm flex justify-between items-center z-20 border-b-4 border-yellow-200">
        <Button variant="outline" onClick={onBack} className="!rounded-xl border-2">
          <ArrowLeft size={24} />
        </Button>
        
        <div className="flex items-center gap-3 bg-green-50 px-4 md:px-6 py-2 rounded-full border-2 border-green-200">
             <User size={28} className="text-green-600 fill-green-100"/>
             <span className="text-2xl md:text-3xl font-black text-green-700 pb-1 truncate max-w-[150px] md:max-w-xs">
                 {playerName}
             </span>
        </div>
        
        <div className="w-12"></div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-2 md:p-4 gap-4 relative z-10">
        
        {/* Score & Magic Wand Row */}
        <div className="flex items-end gap-8 w-full max-w-2xl justify-center animate-pop-in relative">
            
            {/* Score */}
            <div className="flex flex-col items-center">
                <div className="text-yellow-600 font-bold uppercase tracking-widest text-xs mb-1">Điểm số</div>
                <div className="bg-white border-8 border-yellow-400 rounded-3xl px-6 py-2 flex items-center gap-3 shadow-xl transform hover:scale-105 transition-transform">
                    <Star size={40} className="text-yellow-500 fill-yellow-400 animate-spin-slow" />
                    <span className="text-5xl md:text-6xl font-black text-slate-800">{score}</span>
                </div>
            </div>

            {/* Magic Wand (Helper) */}
            <div className="flex flex-col items-center absolute right-0 md:relative md:right-auto bottom-0">
               <div className="text-purple-500 font-bold uppercase tracking-widest text-xs mb-1">Trợ giúp</div>
               <button 
                  onClick={handleMagicWand}
                  disabled={magicWands === 0 || !isPlaying}
                  className={`relative bg-purple-100 border-4 border-purple-300 rounded-2xl p-3 shadow-md transition-all ${magicWands > 0 && isPlaying ? 'hover:scale-110 hover:bg-purple-200 active:scale-95 cursor-pointer' : 'opacity-50 grayscale cursor-not-allowed'}`}
               >
                  <Wand2 size={32} className="text-purple-600" />
                  <div className="absolute -top-3 -right-3 bg-red-500 text-white w-7 h-7 rounded-full flex items-center justify-center font-bold border-2 border-white shadow-sm">
                     {magicWands}
                  </div>
               </button>
            </div>
        </div>

        {/* Timer Bar */}
        <div className="w-full max-w-[500px] bg-slate-200 rounded-full h-12 md:h-14 border-[6px] border-white shadow-xl overflow-hidden relative mt-1 ring-4 ring-yellow-300">
            <div 
                className="h-full bg-rainbow-animated transition-all duration-1000 ease-linear relative overflow-hidden"
                style={{ width: `${(timeLeft / 10) * 100}%` }}
            >
                <div className="absolute inset-0 bg-white/20 animate-shine"></div>
            </div>
            <div className="absolute inset-0 flex items-center justify-center font-black text-slate-700 text-2xl drop-shadow-sm gap-2 z-10">
                <Clock size={24} className="text-slate-700"/> <span className="text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)]">{timeLeft}s</span>
            </div>
        </div>

        {/* The Game Board */}
        <div className="relative w-full max-w-[500px] aspect-square bg-white rounded-[2rem] shadow-2xl border-[8px] border-white overflow-hidden ring-8 ring-green-100 group">
            
            {/* START OVERLAY */}
            {!isPlaying && !gameWon && !showSuccessModal && (
                <div className="absolute inset-0 z-30 bg-black/40 backdrop-blur-sm flex items-center justify-center animate-in fade-in">
                    <button 
                        onClick={handleStartRound}
                        className="bg-green-500 hover:bg-green-400 text-white text-4xl md:text-5xl font-black py-6 px-10 rounded-[2.5rem] shadow-[0_10px_0_0_rgba(21,128,61,1)] active:shadow-none active:translate-y-2 transition-all border-8 border-white animate-pop-in hover:scale-105"
                    >
                        BẮT ĐẦU
                    </button>
                </div>
            )}

            {/* Underlying Image */}
            <img 
                src={currentImage} 
                className="absolute inset-0 w-full h-full object-cover"
                alt="Hidden"
            />

            {/* Dynamic Grid Overlay */}
            <div className={`absolute inset-0 grid ${gridCols} gap-1 md:gap-2 p-2 bg-white/20 backdrop-blur-[1px]`}>
                {tiles.map((isRevealed, idx) => {
                    const Icon = TILE_ICONS[idx % TILE_ICONS.length];
                    const color = COLORS[idx % COLORS.length];

                    return (
                        <div 
                            key={idx}
                            className={`
                                w-full h-full rounded-xl md:rounded-2xl flex items-center justify-center shadow-md border-b-[4px] md:border-b-[6px] border-black/5 transition-all duration-700
                                ${isRevealed ? 'opacity-0 pointer-events-none transform scale-0 rotate-180' : `${color} opacity-100`}
                            `}
                        >
                            <Icon className={`text-white/60 drop-shadow-sm ${difficulty === 'easy' ? 'w-12 h-12 md:w-16 md:h-16' : 'w-8 h-8 md:w-12 md:h-12'}`} />
                        </div>
                    );
                })}
            </div>
        </div>

        {/* Controls */}
        <div className="w-full max-w-4xl flex flex-col md:flex-row justify-center items-center gap-4 mt-2 relative z-10">
             
             <div className="flex gap-3 order-2 md:order-1">
                <button 
                    onClick={() => { playSound('click'); setShowGallery(true); }}
                    className="bg-white p-3 rounded-2xl shadow-[0_4px_0_0_rgba(0,0,0,0.1)] border-4 border-indigo-200 hover:scale-110 active:scale-95 transition-all text-indigo-500 flex flex-col items-center gap-1 w-20 md:w-24"
                >
                    <ImageIcon size={24} />
                    <span className="text-[10px] md:text-xs font-bold">Kho Ảnh</span>
                </button>
                <button 
                    onClick={handleNextImage}
                    className="bg-white p-3 rounded-2xl shadow-[0_4px_0_0_rgba(0,0,0,0.1)] border-4 border-orange-200 hover:scale-110 active:scale-95 transition-all text-orange-500 flex flex-col items-center gap-1 w-20 md:w-24"
                >
                    <Shuffle size={24} />
                    <span className="text-[10px] md:text-xs font-bold">Đổi Ảnh</span>
                </button>
             </div>

            <button 
                onClick={handleCorrect}
                disabled={!isPlaying || showSuccessModal}
                className={`order-1 md:order-2 bg-green-500 hover:bg-green-400 text-white rounded-[2rem] px-8 md:px-12 py-4 shadow-[0_8px_0_0_rgba(21,128,61,1)] active:shadow-none active:translate-y-2 transition-all flex items-center justify-center gap-3 group border-4 border-green-600 min-w-[240px] md:min-w-[280px]
                ${(!isPlaying || showSuccessModal) ? 'opacity-50 cursor-not-allowed filter grayscale' : ''}`}
            >
                <div className="bg-green-600 p-2 rounded-full group-hover:scale-110 transition-transform">
                   <CheckCircle size={40} className="text-white"/>
                </div>
                <div className="text-4xl md:text-5xl font-black uppercase tracking-wide leading-none">ĐÚNG!</div>
            </button>

            <div className="order-3">
                <button 
                    onClick={handleReset}
                    className="bg-white p-3 rounded-2xl shadow-[0_4px_0_0_rgba(0,0,0,0.1)] border-4 border-gray-200 hover:scale-110 active:scale-95 transition-all text-gray-500 flex flex-col items-center gap-1 w-20 md:w-24"
                >
                    <RotateCcw size={24} />
                    <span className="text-[10px] md:text-xs font-bold">Chơi Lại</span>
                </button>
            </div>
        </div>
        
        <div className="mt-1 text-center pb-2 opacity-80">
            <h1 className="text-3xl md:text-5xl font-black text-yellow-300 drop-shadow-md tracking-widest uppercase stroke-text">
                LẬT Ô CHỮ
            </h1>
        </div>
      </div>

      {/* SUCCESS MODAL */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-[3rem] p-8 md:p-10 max-w-lg w-full text-center relative border-8 border-green-400 animate-pop-in shadow-2xl">
                 <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-green-100 p-6 rounded-full border-4 border-green-200 animate-bounce">
                    <ThumbsUp size={64} className="text-green-600 fill-green-200"/>
                 </div>
                 
                 <div className="mt-10 space-y-4">
                     <h2 className="text-5xl md:text-6xl font-black text-green-500 drop-shadow-md">CHÚC MỪNG!</h2>
                     <p className="text-2xl text-gray-500 font-bold">Bạn đã trả lời đúng rồi!</p>
                     
                     <div className="flex justify-center gap-2 mt-4">
                        <Star className="text-yellow-400 fill-yellow-400 animate-spin-slow" size={40}/>
                        <Star className="text-yellow-400 fill-yellow-400 animate-spin-slow" size={40} style={{animationDelay: '0.2s'}}/>
                        <Star className="text-yellow-400 fill-yellow-400 animate-spin-slow" size={40} style={{animationDelay: '0.4s'}}/>
                     </div>
                 </div>
            </div>
             {Array.from({length: 30}).map((_, i) => (
                  <div key={i} className="absolute w-4 h-4 rounded-full animate-bounce" 
                    style={{
                        left: Math.random()*100+'%', 
                        top: -20, 
                        animationDuration: Math.random()*1+1+'s',
                        backgroundColor: ['#f00', '#0f0', '#00f', '#ff0', '#f0f'][Math.floor(Math.random()*5)]
                    }} 
                  />
              ))}
        </div>
      )}

      {/* GALLERY MODAL */}
      {showGallery && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200">
           <div className="bg-white rounded-[2.5rem] w-full max-w-3xl p-8 h-[80vh] flex flex-col relative border-8 border-indigo-300 shadow-2xl">
               <div className="flex justify-between items-center mb-6">
                   <h2 className="text-3xl text-indigo-600 font-black flex items-center gap-3">
                       <ImageIcon className="fill-indigo-100" /> KHO ẢNH CỦA BÉ
                   </h2>
                   <button onClick={() => setShowGallery(false)} className="bg-gray-100 p-2 rounded-full hover:bg-gray-200 text-gray-500">
                       <X size={24} />
                   </button>
               </div>

               <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
                   <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                       <label className="aspect-[4/3] bg-indigo-50 border-4 border-dashed border-indigo-300 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:bg-indigo-100 transition-colors group">
                           <div className="bg-white p-3 rounded-full shadow-sm mb-2 group-hover:scale-110 transition-transform">
                               <Plus size={32} className="text-indigo-500" />
                           </div>
                           <span className="text-indigo-400 font-bold">Thêm ảnh mới</span>
                           <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                       </label>

                       {uploadedImages.map((img, i) => (
                           <div key={i} className="group relative aspect-[4/3] rounded-2xl overflow-hidden border-4 border-gray-100 hover:border-yellow-400 shadow-sm transition-all bg-gray-50 cursor-pointer" onClick={() => handleSelectImage(img)}>
                               <img src={img} className="w-full h-full object-cover" alt="Gallery item" />
                               <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                    <span className="bg-white text-indigo-600 px-3 py-1 rounded-full text-sm font-bold shadow-lg transform scale-90 group-hover:scale-100 transition-transform">Chọn</span>
                               </div>
                               <button 
                                   onClick={(e) => { e.stopPropagation(); handleDeleteImage(i); }}
                                   className="absolute top-2 right-2 bg-white p-2 rounded-full text-red-400 hover:bg-red-500 hover:text-white shadow-sm transition-colors z-10"
                               >
                                   <Trash2 size={16} />
                               </button>
                           </div>
                       ))}
                   </div>
               </div>
           </div>
        </div>
      )}

      {/* Victory Modal */}
      {gameWon && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
           <div className="absolute inset-0 overflow-hidden pointer-events-none">
              {Array.from({length: 50}).map((_, i) => (
                  <div key={i} className="absolute w-4 h-4 rounded-full animate-bounce" 
                    style={{
                        left: Math.random()*100+'%', 
                        top: -20, 
                        animationDuration: Math.random()*2+2+'s',
                        backgroundColor: ['#f00', '#0f0', '#00f', '#ff0', '#f0f'][Math.floor(Math.random()*5)]
                    }} 
                  />
              ))}
           </div>
           
           <div className="bg-white rounded-[3rem] p-10 md:p-16 max-w-lg w-full text-center relative border-8 border-yellow-400 animate-pop-in shadow-2xl">
               <div className="absolute -top-16 left-1/2 -translate-x-1/2">
                   <Trophy size={120} className="text-yellow-400 drop-shadow-2xl fill-yellow-200 animate-bounce" />
               </div>
               
               <h2 className="text-5xl md:text-7xl font-black text-yellow-500 mt-12 mb-4 drop-shadow-sm">CHIẾN THẮNG!</h2>
               <p className="text-2xl text-gray-500 font-bold mb-8">Bé {playerName} giỏi quá đi thôi!</p>
               
               <div className="bg-yellow-100 p-6 rounded-3xl mb-8 border-4 border-yellow-200">
                    <div className="text-yellow-800 font-bold text-xl uppercase mb-2">Tổng điểm</div>
                    <div className="text-6xl font-black text-yellow-600">{score}</div>
               </div>

               <Button size="lg" onClick={handleReset} className="w-full text-2xl py-6 h-auto shadow-xl bg-blue-500 hover:bg-blue-400 border-blue-600">
                  <RotateCcw className="mr-2"/> Chơi Lại Từ Đầu
               </Button>
           </div>
        </div>
      )}
    </div>
  );
};
