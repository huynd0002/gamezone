
import React, { useState, useEffect, useRef } from 'react';
import { Button } from '../ui/Button';
import { ArrowLeft, User, Search, Play, CheckCircle, Settings, RotateCcw, Image as ImageIcon, Trophy, Star, Sparkles, Volume2, VolumeX, Clock, Plus, X, Trash2, Frown, Loader2, Snowflake, Cloud, Ghost, Cat } from 'lucide-react';

interface MagicMagnifierViewProps {
  onBack: () => void;
}

// --- Types ---
interface GameImage {
  id: string;
  src: string;
  name: string;
  bonusZones: { x: number; y: number; r: number }[]; // x, y (0-1), r (radius 0-1)
}

const SAMPLE_IMAGES: GameImage[] = [
  { 
    id: 'img1', 
    src: 'https://picsum.photos/seed/animals/1200/800', 
    name: 'Animals', 
    bonusZones: [{ x: 0.3, y: 0.4, r: 0.1 }, { x: 0.7, y: 0.6, r: 0.1 }] 
  },
  { 
    id: 'img2', 
    src: 'https://picsum.photos/seed/forest/1200/800', 
    name: 'Forest', 
    bonusZones: [{ x: 0.5, y: 0.5, r: 0.15 }] 
  },
  { 
    id: 'img3', 
    src: 'https://picsum.photos/seed/toys/1200/800', 
    name: 'Toys', 
    bonusZones: [{ x: 0.2, y: 0.8, r: 0.1 }, { x: 0.8, y: 0.2, r: 0.1 }] 
  },
  { 
    id: 'img4', 
    src: 'https://picsum.photos/seed/school/1200/800', 
    name: 'School', 
    bonusZones: [{ x: 0.5, y: 0.5, r: 0.1 }] 
  },
];

// --- Audio Utility ---
const playSound = (type: 'win' | 'correct' | 'wrong' | 'click' | 'tick' | 'bonus' | 'countdown' | 'freeze') => {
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
      case 'correct':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(1046.5, now + 0.1);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
        break;
      case 'wrong':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.linearRampToValueAtTime(100, now + 0.3);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
        break;
      case 'freeze':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.linearRampToValueAtTime(400, now + 0.5);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
        break;
      case 'win':
        [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach((f, i) => {
           const o = ctx.createOscillator();
           const g = ctx.createGain();
           o.connect(g); g.connect(ctx.destination);
           o.type = 'square';
           o.frequency.value = f;
           g.gain.setValueAtTime(0, now + i*0.1);
           g.gain.linearRampToValueAtTime(0.1, now + i*0.1 + 0.05);
           g.gain.linearRampToValueAtTime(0, now + i*0.1 + 0.4);
           o.start(now); o.stop(now + 1);
        });
        break;
      case 'bonus':
         // Sparkle sound
         [1000, 1500, 2000, 2500].forEach((f, i) => {
             const o = ctx.createOscillator();
             const g = ctx.createGain();
             o.connect(g); g.connect(ctx.destination);
             o.type = 'sine';
             o.frequency.value = f;
             g.gain.setValueAtTime(0, now + i*0.05);
             g.gain.linearRampToValueAtTime(0.1, now + i*0.05 + 0.05);
             g.gain.linearRampToValueAtTime(0, now + i*0.05 + 0.2);
             o.start(now); o.stop(now + 0.5);
         });
         break;
      case 'click':
        osc.frequency.setValueAtTime(400, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
        break;
      case 'countdown':
        osc.frequency.setValueAtTime(600, now);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
        break;
    }
  } catch (e) {}
};

// --- CSS Styles for Background ---
const styles = `
  @keyframes floatCloud {
    0% { transform: translateX(-100px); }
    100% { transform: translateX(100vw); }
  }
  .animate-cloud {
    animation: floatCloud 20s linear infinite;
  }
  @keyframes sparkleTrail {
    0% { transform: scale(1); opacity: 1; }
    100% { transform: scale(0); opacity: 0; }
  }
  .trail-dot {
    animation: sparkleTrail 0.8s forwards;
  }
`;

// --- Mascot Component ---
const Mascot: React.FC<{ state: 'idle' | 'happy' | 'sad' | 'thinking' }> = ({ state }) => {
    return (
        <div className="relative w-24 h-24 md:w-28 md:h-28 transition-transform duration-300 transform hover:scale-110">
            {/* Body */}
            <div className={`absolute inset-0 bg-amber-300 rounded-full border-4 border-amber-600 shadow-lg flex items-center justify-center ${state === 'idle' ? 'animate-bounce-slow' : ''}`}>
                {/* Ears */}
                <div className="absolute -top-2 -left-2 w-8 h-8 bg-amber-300 rounded-full border-4 border-amber-600 -z-10"></div>
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-amber-300 rounded-full border-4 border-amber-600 -z-10"></div>
                
                {/* Face Content */}
                <div className="text-center relative top-1">
                    {/* Eyes */}
                    <div className="flex gap-4 mb-1 justify-center">
                        {state === 'happy' ? (
                            <>
                                <div className="w-3 h-3 border-b-4 border-amber-800 rounded-full"></div>
                                <div className="w-3 h-3 border-b-4 border-amber-800 rounded-full"></div>
                            </>
                        ) : state === 'sad' ? (
                             <>
                                <div className="w-3 h-1 bg-amber-800 rotate-45"></div>
                                <div className="w-3 h-1 bg-amber-800 -rotate-45"></div>
                             </>
                        ) : (
                            <>
                                <div className="w-3 h-3 bg-amber-900 rounded-full animate-blink"></div>
                                <div className="w-3 h-3 bg-amber-900 rounded-full animate-blink"></div>
                            </>
                        )}
                    </div>
                    {/* Nose/Mouth */}
                    <div className="w-4 h-3 bg-pink-400 rounded-full mx-auto mb-1"></div>
                    {state === 'happy' ? (
                        <div className="w-6 h-3 border-b-4 border-amber-900 rounded-full mx-auto"></div>
                    ) : state === 'sad' ? (
                        <div className="w-6 h-3 border-t-4 border-amber-900 rounded-full mx-auto mt-2"></div>
                    ) : (
                         <div className="w-2 h-2 border-b-2 border-amber-900 rounded-full mx-auto"></div>
                    )}
                </div>
            </div>
            
            {/* Accessories / Effects based on state */}
            {state === 'happy' && (
                <Sparkles className="absolute -top-4 -right-4 text-yellow-400 fill-yellow-200 animate-spin-slow" size={32}/>
            )}
            {state === 'sad' && (
                <div className="absolute -top-4 right-0 text-blue-400 font-bold text-2xl animate-pulse">?</div>
            )}
        </div>
    );
};


export const MagicMagnifierView: React.FC<MagicMagnifierViewProps> = ({ onBack }) => {
  // --- State ---
  const [setupMode, setSetupMode] = useState(true);
  const [playerName, setPlayerName] = useState('');
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isFrozen, setIsFrozen] = useState(false); // For Freeze power-up
  const [gameWon, setGameWon] = useState(false);
  
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [maxTime, setMaxTime] = useState(60);
  
  const [images, setImages] = useState<GameImage[]>(SAMPLE_IMAGES);
  const [currentImageIdx, setCurrentImageIdx] = useState(0);
  const [usedImageIds, setUsedImageIds] = useState<string[]>([]);
  
  const [showGallery, setShowGallery] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [showFailPopup, setShowFailPopup] = useState(false);
  
  // Transition State
  const [isWaitingNextRound, setIsWaitingNextRound] = useState(false);
  const [waitingCountdown, setWaitingCountdown] = useState(5);

  const [isBonusActive, setIsBonusActive] = useState(false);
  const [freezeCount, setFreezeCount] = useState(3);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  // --- Refs for Animation (High Performance) ---
  const lensRef = useRef<HTMLDivElement>(null);
  const sharpLayerRef = useRef<HTMLImageElement>(null);
  const movementRef = useRef({
      x: 50,
      y: 50,
      angle: Math.random() * Math.PI * 2,
      speed: 0.35 
  });
  const animationRef = useRef<number>();

  // --- Logic ---

  const handleStartGame = () => {
    if (!playerName.trim()) return;
    playSound('click');
    setSetupMode(false);
    resetRound(true);
  };

  const getNextUniqueImageIndex = () => {
      let availableIndices = images.map((_, i) => i).filter(i => !usedImageIds.includes(images[i].id));
      
      if (availableIndices.length === 0) {
          setUsedImageIds([]);
          availableIndices = images.map((_, i) => i);
      }
      
      if (availableIndices.length > 1) {
          availableIndices = availableIndices.filter(i => i !== currentImageIdx);
      }

      if (availableIndices.length === 0) return 0;
      const randomIdx = availableIndices[Math.floor(Math.random() * availableIndices.length)];
      return randomIdx;
  };

  const resetRound = (firstStart = false) => {
    setScore(0);
    setTimeLeft(maxTime);
    setIsPlaying(false);
    setIsPaused(false);
    setIsFrozen(false);
    setGameWon(false);
    setShowFailPopup(false);
    setShowSuccessPopup(false);
    setIsWaitingNextRound(false);
    setUsedImageIds([]);
    setFreezeCount(3);
    
    if (firstStart) {
        const startIdx = Math.floor(Math.random() * images.length);
        setCurrentImageIdx(startIdx);
        setUsedImageIds([images[startIdx].id]);
    }
    
    movementRef.current = { x: 50, y: 50, angle: Math.random() * Math.PI * 2, speed: 0.35 };
    updateLensDOM(50, 50);
  };

  const nextImage = () => {
    const nextIdx = getNextUniqueImageIndex();
    setCurrentImageIdx(nextIdx);
    setUsedImageIds(prev => [...prev, images[nextIdx].id]);
    
    movementRef.current = { x: 50, y: 50, angle: Math.random() * Math.PI * 2, speed: 0.35 };
    updateLensDOM(50, 50);
    
    // Reset timer
    setTimeLeft(maxTime);
    setFreezeCount(3);
    
    setIsPlaying(true); 
    setIsPaused(false);
    setIsFrozen(false);
    setShowFailPopup(false);
    setShowSuccessPopup(false);
    
    // Slight delay to ensure DOM is ready before loop continues
    setTimeout(() => {
        setIsPlaying(true);
    }, 100);
  };

  const handlePlayRound = () => {
    playSound('click');
    setIsPlaying(true);
  };

  const handleCorrect = () => {
    playSound('correct');
    setIsPaused(true);
    setShowSuccessPopup(true);

    let points = 10;
    if (isBonusActive) {
        playSound('bonus');
        points = 20; 
    }
    setScore(prev => prev + points);
  };

  const closeSuccessPopup = () => {
      setShowSuccessPopup(false);
      if (score >= 100) {
          setGameWon(true);
          playSound('win');
          setIsPlaying(false);
      } else {
          // Start Waiting Countdown
          setIsWaitingNextRound(true);
          setWaitingCountdown(5);
      }
  };

  const handleRetryRound = () => {
      // Logic for retry after failure
      setShowFailPopup(false);
      setTimeLeft(maxTime);
      setIsPlaying(true);
      playSound('click');
  };

  const handleFreeze = () => {
      if (freezeCount > 0 && !isFrozen && isPlaying) {
          playSound('freeze');
          setFreezeCount(prev => prev - 1);
          setIsFrozen(true);
          setTimeout(() => {
              setIsFrozen(false);
          }, 3000); // Freeze for 3 seconds
      }
  };

  // --- Direct DOM Update for Performance ---
  const updateLensDOM = (x: number, y: number) => {
      if (lensRef.current) {
          lensRef.current.style.left = `${x}%`;
          lensRef.current.style.top = `${y}%`;
      }
      if (sharpLayerRef.current) {
          // Reduced clip path radius to 9% (was 10%)
          sharpLayerRef.current.style.clipPath = `circle(9% at ${x}% ${y}%)`;
          sharpLayerRef.current.style.transformOrigin = `${x}% ${y}%`;
      }
  };

  // --- Animation Loop ---
  useEffect(() => {
    const loop = () => {
      if (isPlaying && !isPaused && !gameWon && !showSuccessPopup && !showFailPopup && !isWaitingNextRound && !isFrozen) {
        let { x, y, angle, speed } = movementRef.current;

        // Wander logic
        const noise = (Math.random() - 0.5) * 0.15;
        angle += noise;

        const margin = 15;
        const turnStrength = 0.1;
        if (x < margin) angle += turnStrength;
        if (x > 100 - margin) angle += turnStrength;
        
        let vx = Math.cos(angle) * speed;
        let vy = Math.sin(angle) * speed;

        const nextX = x + vx * 5;
        const nextY = y + vy * 5;

        // Bounce off walls
        if (nextX < 5 || nextX > 95) { vx *= -1; angle = Math.atan2(vy, vx); }
        if (nextY < 5 || nextY > 95) { vy *= -1; angle = Math.atan2(vy, vx); }

        x += Math.cos(angle) * speed;
        y += Math.sin(angle) * speed;

        x = Math.max(5, Math.min(95, x));
        y = Math.max(5, Math.min(95, y));

        movementRef.current = { x, y, angle, speed };
        
        // Critical: Update DOM directly
        updateLensDOM(x, y);

        // Bonus Check
        const currentImg = images[currentImageIdx];
        if (currentImg && currentImg.bonusZones) {
             const hitBonus = currentImg.bonusZones.some(z => {
                 const dx = (x / 100) - z.x;
                 const dy = (y / 100) - z.y;
                 return Math.sqrt(dx*dx + dy*dy) < z.r;
            });
            
            // Only trigger state update if value changes to avoid re-renders
            setIsBonusActive(prev => {
                if (prev !== hitBonus) return hitBonus;
                return prev;
            });
        }
      }
      animationRef.current = requestAnimationFrame(loop);
    };
    
    if (isPlaying) {
        animationRef.current = requestAnimationFrame(loop);
    }
    
    return () => { if (animationRef.current) cancelAnimationFrame(animationRef.current); };
  }, [isPlaying, isPaused, gameWon, currentImageIdx, showSuccessPopup, showFailPopup, isWaitingNextRound, isFrozen, images]);

  // Timer
  useEffect(() => {
      let interval: any;
      if (isPlaying && !isPaused && !gameWon && timeLeft > 0 && !showSuccessPopup && !showFailPopup && !isWaitingNextRound) {
          interval = setInterval(() => {
              setTimeLeft(t => {
                  if (t <= 1) {
                      setIsPlaying(false);
                      setShowFailPopup(true); // Trigger failure
                      playSound('wrong');
                      return 0;
                  }
                  return t - 1;
              });
          }, 1000);
      }
      return () => clearInterval(interval);
  }, [isPlaying, isPaused, gameWon, timeLeft, showSuccessPopup, showFailPopup, isWaitingNextRound]);

  // Transition Countdown Timer
  useEffect(() => {
      let interval: any;
      if (isWaitingNextRound) {
          interval = setInterval(() => {
              setWaitingCountdown(prev => {
                  if (prev <= 1) {
                      setIsWaitingNextRound(false);
                      nextImage();
                      return 5;
                  }
                  playSound('countdown');
                  return prev - 1;
              });
          }, 1000);
      }
      return () => clearInterval(interval);
  }, [isWaitingNextRound]);


  // Gallery Logic
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onload = () => {
              const src = reader.result as string;
              setImages(prev => [...prev, {
                  id: Date.now().toString(),
                  src,
                  name: 'New Image',
                  bonusZones: []
              }]);
              playSound('click');
          };
          reader.readAsDataURL(file);
      }
  };

  const handleDeleteImage = (id: string) => {
      if (images.length <= 1) {
          alert("Phải giữ lại ít nhất 1 ảnh!");
          return;
      }
      setImages(prev => prev.filter(img => img.id !== id));
      playSound('click');
  };

  // Determine Mascot State
  const mascotState = showSuccessPopup || gameWon ? 'happy' : showFailPopup ? 'sad' : isPlaying ? 'idle' : 'thinking';

  // --- Render ---

  if (setupMode) {
     return (
        <div className="min-h-screen bg-gradient-to-br from-blue-100 to-cyan-100 flex items-center justify-center p-4 font-nunito relative overflow-hidden">
           <style>{styles}</style>
           {/* Live Background */}
           <div className="absolute inset-0 pointer-events-none opacity-50">
               <Cloud className="absolute top-20 -left-20 text-white animate-cloud" style={{animationDuration: '25s'}} size={120} />
               <Cloud className="absolute top-40 -left-40 text-white animate-cloud" style={{animationDuration: '35s', animationDelay: '5s'}} size={80} />
               <Cloud className="absolute bottom-20 -left-20 text-white animate-cloud" style={{animationDuration: '30s', animationDelay: '10s'}} size={100} />
           </div>

           <div className="bg-white p-10 rounded-[2.5rem] shadow-2xl max-w-md w-full border-8 border-blue-300 text-center animate-in zoom-in relative z-10">
               <div className="bg-blue-100 p-6 rounded-full inline-block mb-6 shadow-sm animate-bounce">
                   <Search size={64} className="text-blue-500" />
               </div>
               <h1 className="text-4xl text-blue-600 font-black mb-2 font-bubblegum uppercase">Kính Lúp Bất Ngờ</h1>
               <p className="text-gray-500 font-bold mb-8">Tìm kiếm và khám phá thế giới!</p>

               <input 
                 value={playerName}
                 onChange={(e) => setPlayerName(e.target.value)}
                 className="w-full bg-blue-50 border-4 border-blue-200 rounded-2xl px-6 py-4 text-xl outline-none focus:border-blue-500 text-blue-700 placeholder-blue-300 font-bold mb-6 text-center"
                 placeholder="Nhập tên bé..."
               />
               
               <Button onClick={handleStartGame} className="w-full text-2xl py-5 rounded-2xl bg-blue-500 hover:bg-blue-400 shadow-[0_6px_0_0_rgba(59,130,246,1)] active:translate-y-2 active:shadow-none">
                   VÀO CHƠI NGAY
               </Button>
               <button onClick={onBack} className="mt-6 text-gray-400 font-bold underline">Quay lại</button>
           </div>
        </div>
     );
  }

  const currentImage = images[currentImageIdx];

  if (!currentImage) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-[#E0F7FA] flex flex-col font-nunito overflow-hidden selection:bg-cyan-200 relative">
       <style>{styles}</style>
       
       {/* Live Background */}
       <div className="absolute inset-0 pointer-events-none opacity-30 z-0">
           <Cloud className="absolute top-10 -left-20 text-white animate-cloud" style={{animationDuration: '40s'}} size={200} />
           <Cloud className="absolute bottom-1/3 -left-40 text-white animate-cloud" style={{animationDuration: '50s', animationDelay: '5s'}} size={150} />
           <Star className="absolute top-1/4 right-20 text-yellow-200 animate-pulse" size={40} />
           <Star className="absolute bottom-1/4 left-20 text-yellow-200 animate-pulse" style={{animationDelay: '1s'}} size={30} />
       </div>

       {/* Victory Overlay */}
       {gameWon && (
           <div className="absolute inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
               <div className="bg-white rounded-[3rem] p-12 text-center max-w-lg w-full border-8 border-yellow-400 animate-pop-in shadow-2xl relative">
                  <div className="absolute -top-16 left-1/2 -translate-x-1/2">
                       <Trophy size={120} className="text-yellow-400 fill-yellow-200 drop-shadow-lg animate-bounce" />
                  </div>
                  <h2 className="text-6xl text-yellow-500 font-black mt-16 mb-4 font-bubblegum">CHIẾN THẮNG!</h2>
                  <p className="text-2xl text-gray-600 font-bold mb-8">Bé {playerName} tinh mắt quá!</p>
                  <div className="flex gap-4">
                      <Button onClick={() => resetRound(true)} size="lg" className="w-full text-xl bg-blue-500 hover:bg-blue-400 shadow-blue-700">Chơi Lại</Button>
                      <Button onClick={onBack} size="lg" variant="outline" className="w-full text-xl">Thoát</Button>
                  </div>
               </div>
               {/* Confetti */}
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
       )}

       {/* Success Pop-up (Per Turn) */}
       {showSuccessPopup && (
           <div className="absolute inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-white rounded-[2rem] p-6 max-w-3xl w-full border-8 border-green-400 animate-pop-in shadow-2xl relative flex flex-col items-center">
                    <h2 className="text-5xl text-green-500 font-black mb-6 font-bubblegum drop-shadow-sm">CHÚC MỪNG! 🎉</h2>
                    
                    {/* Full Image Display - Unobscured */}
                    <div className="w-full h-[50vh] rounded-xl overflow-hidden border-4 border-slate-100 shadow-inner bg-slate-50 mb-6 relative">
                        <img 
                            src={currentImage?.src} 
                            className="w-full h-full object-contain" 
                            alt="Revealed" 
                        />
                    </div>

                    <Button onClick={closeSuccessPopup} className="text-2xl py-4 px-12 bg-green-500 hover:bg-green-400 shadow-green-700 w-full md:w-auto">
                        Tiếp Tục <ArrowLeft className="ml-2 rotate-180" />
                    </Button>
                </div>
           </div>
       )}
       
       {/* Failure Pop-up (Timeout) */}
       {showFailPopup && (
           <div className="absolute inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-white rounded-[2rem] p-8 max-w-md w-full border-8 border-red-400 animate-shake shadow-2xl relative flex flex-col items-center text-center">
                    <div className="bg-red-100 p-6 rounded-full mb-6">
                        <Frown size={80} className="text-red-500" />
                    </div>
                    <h2 className="text-4xl text-red-500 font-black mb-2 font-bubblegum drop-shadow-sm">KHÔNG HOÀN THÀNH</h2>
                    <p className="text-xl text-gray-500 font-bold mb-8">Hết thời gian rồi bé ơi!</p>
                    
                    <div className="flex gap-4 w-full">
                        <Button onClick={handleRetryRound} className="flex-1 text-xl py-4 bg-gray-500 hover:bg-gray-400 shadow-gray-700">
                            Thử Lại <RotateCcw size={20} className="ml-2"/>
                        </Button>
                        <Button onClick={() => { setShowFailPopup(false); nextImage(); }} className="flex-1 text-xl py-4 bg-blue-500 hover:bg-blue-400 shadow-blue-700">
                            Bỏ Qua <ArrowLeft className="ml-2 rotate-180"/>
                        </Button>
                    </div>
                </div>
           </div>
       )}

       {/* Countdown Overlay (Waiting for next round) */}
       {isWaitingNextRound && (
           <div className="absolute inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-white rounded-[2rem] p-10 max-w-sm w-full border-8 border-cyan-400 animate-pop-in shadow-2xl relative flex flex-col items-center text-center">
                    <Loader2 size={64} className="text-cyan-500 animate-spin mb-4" />
                    <h2 className="text-3xl text-cyan-600 font-black mb-4">Chuẩn bị...</h2>
                    <div className="text-8xl font-black text-cyan-500 animate-ping">
                        {waitingCountdown}
                    </div>
                </div>
           </div>
       )}

       {/* Top Bar */}
       <div className="bg-white/80 backdrop-blur-sm p-4 flex justify-between items-center shadow-sm z-30 border-b-4 border-cyan-100">
           <Button variant="outline" size="sm" onClick={onBack} className="!rounded-xl border-2">
               <ArrowLeft size={20}/>
           </Button>

           <div className="flex gap-2">
              <button onClick={() => setSoundEnabled(!soundEnabled)} className="p-2 bg-gray-100 rounded-full text-gray-500 hover:bg-gray-200">
                  {soundEnabled ? <Volume2 size={24}/> : <VolumeX size={24}/>}
              </button>
              <button onClick={() => setShowSettings(!showSettings)} className="p-2 bg-gray-100 rounded-full text-gray-500 hover:bg-gray-200">
                  <Settings size={24}/>
              </button>
           </div>
       </div>

       {/* Main Game Area */}
       <div className="flex-1 flex flex-col items-center justify-center p-4 relative gap-6 w-full max-w-[1400px] mx-auto min-h-0 z-10">
           
           {/* 1. Player Name & Score (Top Row) */}
           <div className="w-full flex justify-center shrink-0 items-end gap-6 relative">
                {/* Score Board */}
                <div className="bg-white/95 px-8 py-3 rounded-full shadow-lg border-4 border-cyan-300 flex items-center gap-6 transform hover:scale-105 transition-transform z-20">
                    <div className="flex items-center gap-3">
                        {/* New Mascot Character */}
                        <div className="relative -top-6">
                            <Mascot state={mascotState} />
                        </div>
                        <span className="text-3xl font-black text-cyan-700">{playerName}</span>
                    </div>
                    <div className="w-[2px] h-8 bg-gray-200"></div>
                    <div className="flex items-center gap-2">
                        <Star size={32} className="text-yellow-400 fill-yellow-400 animate-spin-slow"/>
                        <span className="text-4xl font-black text-yellow-500">{score}</span>
                    </div>
                </div>
                
                {/* Freeze Power Up */}
                <div className="absolute right-0 bottom-0 md:relative z-20">
                     <button 
                        onClick={handleFreeze}
                        disabled={freezeCount === 0 || !isPlaying || isFrozen}
                        className={`
                            relative bg-cyan-100 border-4 border-cyan-400 rounded-full p-4 shadow-md transition-all
                            ${freezeCount > 0 && isPlaying && !isFrozen ? 'hover:scale-110 hover:bg-cyan-200 active:scale-95 cursor-pointer' : 'opacity-50 grayscale cursor-not-allowed'}
                        `}
                     >
                        <Snowflake size={32} className={`text-cyan-600 ${isFrozen ? 'animate-spin' : ''}`} />
                        <div className="absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 rounded-full flex items-center justify-center font-bold text-sm border-2 border-white shadow-sm">
                            {freezeCount}
                        </div>
                     </button>
                     <p className="text-center text-xs font-bold text-cyan-700 mt-1 uppercase">Đóng băng</p>
                </div>
           </div>

           {/* 2. Game Board Row (Image + Timeline Stretched) */}
           <div className="flex flex-row gap-4 items-stretch justify-center w-full flex-1 min-h-0">
               
               {/* Left: Game Image Container */}
               {/* Fixed aspect ratio and flex-1 ensures it takes space properly */}
               <div className="relative w-full bg-white rounded-[2rem] shadow-2xl border-[8px] border-white ring-4 ring-cyan-200 group flex-1 overflow-hidden aspect-video z-10">
                   
                   {/* Start Overlay */}
                   {!isPlaying && !gameWon && !showSuccessPopup && !showFailPopup && !isWaitingNextRound && (
                       <div className="absolute inset-0 z-40 bg-black/40 backdrop-blur-[2px] flex items-center justify-center">
                           <button 
                             onClick={handlePlayRound}
                             className="bg-blue-500 hover:bg-blue-400 text-white text-4xl font-black py-6 px-12 rounded-full shadow-[0_8px_0_0_rgba(30,58,138,1)] active:shadow-none active:translate-y-2 transition-all border-8 border-white animate-bounce"
                           >
                               BẮT ĐẦU <Play className="inline ml-2 fill-current" size={32}/>
                           </button>
                       </div>
                   )}

                   {/* Frozen Overlay */}
                   {isFrozen && (
                       <div className="absolute inset-0 z-30 border-[12px] border-cyan-300/50 rounded-[1.5rem] pointer-events-none animate-pulse flex items-center justify-center">
                           <Snowflake size={120} className="text-white/50 animate-spin-slow" />
                       </div>
                   )}
    
                   {/* Background Layer (Blurred) */}
                   <img 
                       src={currentImage?.src} 
                       className="absolute inset-0 w-full h-full object-cover filter blur-[15px] scale-105" 
                       alt="Background" 
                   />
                   
                   {/* Sharp Layer (Revealed by Clip Path) - Controlled via Refs */}
                   <div className="absolute inset-0 overflow-hidden">
                        <img 
                            ref={sharpLayerRef}
                            src={currentImage?.src}
                            className="w-full h-full object-cover"
                            style={{
                                transform: 'scale(1.5)', // Magnification level
                                clipPath: 'circle(9% at 50% 50%)', // Initial - Reduced from 10%
                                transformOrigin: '50% 50%' // Initial
                            }}
                        />
                   </div>
    
                   {/* Lens Frame (Controlled via Refs) */}
                   <div 
                       ref={lensRef}
                       className="absolute pointer-events-none w-[18%] pt-[18%] rounded-full shadow-[0_0_30px_rgba(0,255,255,0.4),_inset_0_0_20px_rgba(255,255,255,0.4)]"
                       style={{
                           left: '50%', 
                           top: '50%',
                           transform: 'translate(-50%, -50%)',
                           border: '8px solid rgba(255, 255, 255, 0.9)',
                           boxShadow: '0 0 20px cyan, inset 0 0 10px rgba(0,0,0,0.1)'
                       }}
                   >
                       {/* Handle Graphic */}
                       <div className="absolute -bottom-[20%] -right-[20%] w-[50%] h-[50%] bg-gradient-to-br from-gray-300 to-gray-500 rounded-full -z-10 shadow-lg border-2 border-gray-400 origin-top-left -rotate-45"
                            style={{ clipPath: 'polygon(20% 0%, 80% 0%, 100% 100%, 0% 100%)', width: '20%', height: '50%', left: '85%', top: '85%' }}>
                       </div>
                       
                       <div className="absolute inset-0 rounded-full border-4 border-cyan-200 animate-ping opacity-20"></div>
                       
                       {/* Magic Trail Particles (Simulated visual only for now) */}
                       <div className="absolute -bottom-10 -left-10 opacity-60 animate-bounce">
                           <Sparkles size={24} className="text-yellow-300" />
                       </div>
    
                       {isBonusActive && (
                           <div className="absolute -top-4 -right-4 bg-yellow-400 text-yellow-900 font-bold px-3 py-1 rounded-full animate-bounce shadow-md border-2 border-white text-xs z-10">
                               x2 ĐIỂM
                           </div>
                       )}
                   </div>
                   
                   {/* Bonus Sparkles */}
                   {isBonusActive && lensRef.current && (
                       <div className="absolute pointer-events-none" style={{ left: lensRef.current.style.left, top: lensRef.current.style.top, transform: 'translate(-50%, -50%)' }}>
                           <Sparkles size={60} className="text-yellow-300 animate-spin-slow opacity-80" />
                       </div>
                   )}
               </div>

               {/* Right Side: Timeline (Vertical - Stretched) */}
               <div className="w-16 md:w-24 bg-white rounded-[2rem] border-[6px] border-white shadow-xl flex flex-col items-center justify-between py-2 overflow-hidden relative ring-4 ring-slate-100 shrink-0 z-10">
                    <div className="absolute inset-0 bg-slate-100 z-0"></div>
                    
                    <div 
                        className={`absolute top-0 left-0 right-0 z-10 transition-all duration-1000 linear w-full
                            ${timeLeft < 10 ? 'bg-gradient-to-b from-red-400 to-red-600 animate-pulse' : 
                              timeLeft < 30 ? 'bg-gradient-to-b from-yellow-300 to-orange-500' : 
                              'bg-gradient-to-b from-cyan-300 to-blue-500'}
                        `}
                        style={{ height: `${(timeLeft / maxTime) * 100}%` }}
                    >
                        <div className="absolute inset-0 bg-white/20 animate-shine w-full h-full skew-y-12"></div>
                    </div>

                    <div className="z-20 relative h-full flex flex-col justify-between items-center w-full py-4">
                        <div className="bg-white/80 p-2 rounded-full shadow-sm mb-2 backdrop-blur-sm">
                            <Clock size={24} className="text-slate-400"/>
                        </div>
                        
                        {/* Timeline Markers */}
                        <div className="flex-1 flex flex-col justify-between items-center w-full opacity-30 pointer-events-none">
                             {[...Array(6)].map((_, i) => (
                                 <div key={i} className="w-8 h-[2px] bg-slate-500"></div>
                             ))}
                        </div>

                        <div className="mt-2 bg-white/90 px-2 py-3 rounded-xl shadow-md backdrop-blur-sm min-w-[3rem] text-center border-2 border-slate-100">
                            <span className={`text-xl font-black ${timeLeft < 10 ? 'text-red-500' : 'text-slate-600'}`}>
                                {timeLeft}
                            </span>
                        </div>
                    </div>
               </div>
           </div>

           {/* 3. Controls Bar */}
           <div className="w-full flex items-center justify-center gap-6 pb-2 shrink-0 z-10">
                
                {/* Image Gallery Button */}
                <button 
                    onClick={() => { playSound('click'); setShowGallery(true); }}
                    className="bg-white p-4 rounded-[2rem] shadow-[0_6px_0_0_rgba(0,0,0,0.1)] border-4 border-purple-200 text-purple-500 hover:bg-purple-50 hover:scale-105 active:scale-95 active:shadow-none active:translate-y-2 transition-all flex flex-col items-center w-24 h-24 justify-center"
                >
                    <ImageIcon size={32} />
                    <span className="text-xs font-bold mt-1">Kho Ảnh</span>
                </button>

                {/* Correct Button (Centered Big) */}
                <button 
                    onClick={handleCorrect}
                    disabled={!isPlaying || showSuccessPopup || showFailPopup || isWaitingNextRound}
                    className="bg-green-500 hover:bg-green-400 text-white w-32 h-32 md:w-40 md:h-40 rounded-[2.5rem] shadow-[0_10px_0_0_rgba(21,128,61,1)] active:shadow-none active:translate-y-2 transition-all flex items-center justify-center border-4 border-green-600 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105"
                >
                    <CheckCircle size={64} className="fill-white text-green-500" />
                </button>
                
                {/* Reset Button */}
                <button 
                     onClick={() => resetRound(true)}
                     className="bg-white p-4 rounded-[2rem] shadow-[0_6px_0_0_rgba(0,0,0,0.1)] border-4 border-gray-200 text-gray-500 hover:bg-gray-50 hover:scale-105 active:scale-95 active:shadow-none active:translate-y-2 transition-all flex flex-col items-center w-24 h-24 justify-center"
                >
                    <RotateCcw size={32} />
                    <span className="text-xs font-bold mt-1">Chơi Lại</span>
                </button>

           </div>
       </div>
       
       {/* Settings Modal */}
       {showSettings && (
           <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in">
               <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl">
                   <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-700">
                       <Settings size={24}/> Cài Đặt
                   </h3>
                   <div className="space-y-4">
                       <div>
                           <label className="block text-sm font-bold text-gray-500 mb-1">Thời gian (giây)</label>
                           <input 
                               type="number" 
                               value={maxTime} 
                               onChange={(e) => setMaxTime(Number(e.target.value))}
                               className="w-full border-2 border-gray-200 rounded-xl px-3 py-2 font-bold text-gray-700"
                           />
                       </div>
                   </div>
                   <div className="mt-6 flex justify-end">
                       <Button onClick={() => setShowSettings(false)}>Đóng</Button>
                   </div>
               </div>
           </div>
       )}

       {/* Gallery Modal */}
       {showGallery && (
           <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in zoom-in-95">
               <div className="bg-white rounded-[2.5rem] w-full max-w-4xl h-[85vh] border-8 border-purple-300 shadow-2xl flex flex-col overflow-hidden">
                   <div className="bg-purple-100 p-6 flex justify-between items-center border-b-4 border-purple-200">
                       <h2 className="text-3xl text-purple-700 font-black flex items-center gap-3">
                           <ImageIcon className="fill-purple-200"/> KHO ẢNH CỦA BÉ
                       </h2>
                       <button onClick={() => setShowGallery(false)} className="bg-white p-2 rounded-full hover:bg-gray-100 text-gray-400 transition-colors">
                           <X size={28}/>
                       </button>
                   </div>
                   
                   <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
                       <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                           {/* Add New Button */}
                           <label className="aspect-square bg-white border-4 border-dashed border-purple-300 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:bg-purple-50 transition-all group">
                               <div className="bg-purple-100 p-4 rounded-full mb-2 group-hover:scale-110 transition-transform">
                                   <Plus size={32} className="text-purple-500"/>
                               </div>
                               <span className="text-purple-400 font-bold">Thêm Ảnh</span>
                               <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                           </label>
                           
                           {/* Image List */}
                           {images.map((img) => (
                               <div key={img.id} className="relative aspect-square rounded-2xl overflow-hidden border-4 border-white shadow-md hover:shadow-xl group">
                                   <img src={img.src} className="w-full h-full object-cover" />
                                   
                                   {/* Delete Overlay */}
                                   <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                       <button 
                                          onClick={() => handleDeleteImage(img.id)}
                                          className="bg-white p-3 rounded-full text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-lg transform hover:scale-110"
                                       >
                                           <Trash2 size={24}/>
                                       </button>
                                   </div>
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
