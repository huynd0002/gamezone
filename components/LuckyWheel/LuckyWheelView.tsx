
import React, { useState, useEffect, useRef } from 'react';
import { AppView, Player, Question, GameState } from '../../types';
import { Button } from '../ui/Button';
import { ArrowLeft, Plus, Minus, Settings, Wand2, User, Volume2, VolumeX, Crown, Star, Gift, Zap } from 'lucide-react';
import { Wheel } from './Wheel';
import { generateQuestions } from '../../services/geminiService';

interface LuckyWheelViewProps {
  onBack: () => void;
}

// 999 indicates Mystery Box
const WHEEL_SEGMENTS = [
  { color: '#EF4444', value: 5 },   // Red
  { color: '#F59E0B', value: 10 },  // Amber
  { color: '#10B981', value: 15 },  // Emerald
  { color: '#3B82F6', value: 20 },  // Blue
  { color: '#EC4899', value: 999, text: '🎁' }, // Mystery Box (Pink)
];

// --- Cute Player Themes ---
const PLAYER_THEMES = [
  { emoji: '🐼', bg: 'bg-emerald-100', border: 'border-emerald-400', text: 'text-emerald-800', accent: 'bg-emerald-400' },
  { emoji: '🐯', bg: 'bg-orange-100', border: 'border-orange-400', text: 'text-orange-800', accent: 'bg-orange-400' },
  { emoji: '🦄', bg: 'bg-purple-100', border: 'border-purple-400', text: 'text-purple-800', accent: 'bg-purple-400' },
  { emoji: '🦊', bg: 'bg-red-100', border: 'border-red-400', text: 'text-red-800', accent: 'bg-red-400' },
  { emoji: '🐶', bg: 'bg-blue-100', border: 'border-blue-400', text: 'text-blue-800', accent: 'bg-blue-400' },
  { emoji: '🐱', bg: 'bg-pink-100', border: 'border-pink-400', text: 'text-pink-800', accent: 'bg-pink-400' },
  { emoji: '🦁', bg: 'bg-yellow-100', border: 'border-yellow-400', text: 'text-yellow-800', accent: 'bg-yellow-400' },
  { emoji: '🐨', bg: 'bg-teal-100', border: 'border-teal-400', text: 'text-teal-800', accent: 'bg-teal-400' },
];

const playSound = (type: 'spin' | 'correct' | 'wrong' | 'victory' | 'click' | 'mystery') => {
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
      case 'click':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.1);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
      case 'spin':
        osc.type = 'square';
        osc.frequency.setValueAtTime(200, now);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
        break;
      case 'correct':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now); // C5
        osc.frequency.setValueAtTime(659.25, now + 0.1); // E5
        osc.frequency.setValueAtTime(783.99, now + 0.2); // G5
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.5, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
        osc.start(now);
        osc.stop(now + 0.6);
        break;
      case 'wrong':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.linearRampToValueAtTime(100, now + 0.3);
        gain.gain.setValueAtTime(0.5, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
        break;
      case 'mystery':
        // Magical chime
        [400, 500, 600, 800, 1000].forEach((f, i) => {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.connect(g); g.connect(ctx.destination);
            o.type = 'sine';
            o.frequency.value = f;
            g.gain.setValueAtTime(0, now + i*0.1);
            g.gain.linearRampToValueAtTime(0.2, now + i*0.1 + 0.05);
            g.gain.linearRampToValueAtTime(0, now + i*0.1 + 0.5);
            o.start(now); o.stop(now + 1);
        });
        break;
      case 'victory':
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((freq, i) => {
          const oscN = ctx.createOscillator();
          const gainN = ctx.createGain();
          oscN.connect(gainN);
          gainN.connect(ctx.destination);
          
          oscN.type = 'square';
          oscN.frequency.value = freq;
          
          const startTime = now + (i * 0.15);
          gainN.gain.setValueAtTime(0, startTime);
          gainN.gain.linearRampToValueAtTime(0.4, startTime + 0.05);
          gainN.gain.exponentialRampToValueAtTime(0.01, startTime + 1.0);
          
          oscN.start(startTime);
          oscN.stop(startTime + 1.0);
        });
        break;
    }
  } catch (e) {
    console.error("Audio play failed", e);
  }
};

export const LuckyWheelView: React.FC<LuckyWheelViewProps> = ({ onBack }) => {
  // State
  const [players, setPlayers] = useState<Player[]>([
    { id: '1', name: 'Bé Bi', score: 0 },
    { id: '2', name: 'Bé Bo', score: 0 }
  ]);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [currentPlayerIdx, setCurrentPlayerIdx] = useState(0);
  
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showAnswerResult, setShowAnswerResult] = useState<'correct' | 'wrong' | null>(null);
  
  const [wheelRotation, setWheelRotation] = useState(0);
  const [gameState, setGameState] = useState<GameState>(GameState.IDLE);
  const [currentPointValue, setCurrentPointValue] = useState<number>(0);
  const [mysteryPoints, setMysteryPoints] = useState<number>(0);

  const [showSettings, setShowSettings] = useState(false);
  const [topicInput, setTopicInput] = useState('Động vật');
  const [isGenerating, setIsGenerating] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const play = (type: 'spin' | 'correct' | 'wrong' | 'victory' | 'click' | 'mystery') => {
    if (soundEnabled) playSound(type);
  };

  useEffect(() => {
    const initialLoad = async () => {
      const qs = await generateQuestions("Thế giới động vật", 5);
      setQuestions(qs);
    };
    initialLoad();
  }, []);

  // Spin sound effect loop
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (gameState === GameState.SPINNING && soundEnabled) {
      let count = 0;
      interval = setInterval(() => {
        if (count < 20) {
           playSound('spin');
           count++;
        }
      }, 200);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [gameState, soundEnabled]);

  const addPlayer = () => {
    if (!newPlayerName.trim()) return;
    setPlayers([...players, { id: Date.now().toString(), name: newPlayerName, score: 0 }]);
    setNewPlayerName('');
    play('click');
  };

  const updateScore = (idx: number, delta: number) => {
    setPlayers(prev => {
      const next = [...prev];
      next[idx].score = Math.max(0, next[idx].score + delta);
      return next;
    });
    // Don't play click here, it might overlap with game sounds
  };

  const handlePlayerClick = (idx: number) => {
    if (gameState === GameState.IDLE) {
      setCurrentPlayerIdx(idx);
      play('click');
    }
  };

  // --- Game Logic ---
  const handleSpin = () => {
    if (gameState !== GameState.IDLE) return;
    if (questions.length === 0) {
        alert("Vui lòng nạp câu hỏi trước!");
        setShowSettings(true);
        return;
    }

    setGameState(GameState.SPINNING);
    
    // --- Weighted Probability Logic ---
    // 5 pts: 15%
    // 10 pts: 20%
    // 15 pts: 25%
    // 20 pts: 25%
    // MYSTERY (999): 15%
    
    const randomPercent = Math.random() * 100;
    let selectedValue = 5;

    if (randomPercent < 15) selectedValue = 5;
    else if (randomPercent < 35) selectedValue = 10;
    else if (randomPercent < 60) selectedValue = 15;
    else if (randomPercent < 85) selectedValue = 20;
    else selectedValue = 999;

    const targetIndex = WHEEL_SEGMENTS.findIndex(s => s.value === selectedValue);
    const finalTargetIndex = targetIndex !== -1 ? targetIndex : 0;
    const targetSegment = WHEEL_SEGMENTS[finalTargetIndex];
    
    setCurrentPointValue(targetSegment.value);

    // Calculate rotation
    const segmentCenterAngle = finalTargetIndex * 72 + 36;
    const targetRotationRelativeToZero = (360 - segmentCenterAngle) % 360;

    const currentBase = Math.floor(wheelRotation / 360) * 360;
    const spins = 360 * 5; 
    const newRotation = currentBase + spins + targetRotationRelativeToZero;

    setWheelRotation(newRotation);

    setTimeout(() => {
      if (targetSegment.value === 999) {
          // Mystery Box Logic
          setGameState(GameState.MYSTERY_BOX_TIME);
          const bonus = [30, 40, 50, 100][Math.floor(Math.random() * 4)];
          setMysteryPoints(bonus);
          play('mystery');
      } else {
          // Question Logic
          const randomQ = questions[Math.floor(Math.random() * questions.length)];
          setCurrentQuestion(randomQ);
          setGameState(GameState.QUESTION_TIME);
      }
    }, 4000);
  };

  const handleAnswerSelect = (option: string) => {
      if (showAnswerResult) return; // Prevent double clicks
      setSelectedOption(option);
      
      const isCorrect = option === currentQuestion?.correctAnswer;
      setShowAnswerResult(isCorrect ? 'correct' : 'wrong');

      if (isCorrect) {
          play('correct');
          updateScore(currentPlayerIdx, currentPointValue);
      } else {
          play('wrong');
      }

      // Wait a moment then finish turn
      setTimeout(() => {
          if (isCorrect) {
               // Check Win
               if (players[currentPlayerIdx].score + currentPointValue >= 100) { // Check pre-update state + points
                   setGameState(GameState.VICTORY);
                   play('victory');
                   return; 
               }
          }
          
          // Reset for next turn
          setGameState(GameState.IDLE);
          setCurrentQuestion(null);
          setSelectedOption(null);
          setShowAnswerResult(null);
          setCurrentPlayerIdx((prev) => (prev + 1) % players.length);
      }, 2000);
  };

  const claimMysteryBox = () => {
      updateScore(currentPlayerIdx, mysteryPoints);
      
      setTimeout(() => {
          if (players[currentPlayerIdx].score + mysteryPoints >= 100) {
              setGameState(GameState.VICTORY);
              play('victory');
          } else {
              setGameState(GameState.IDLE);
              setCurrentPlayerIdx((prev) => (prev + 1) % players.length);
          }
      }, 1500);
  };

  const handleGenerateQuestions = async () => {
    play('click');
    setIsGenerating(true);
    const newQs = await generateQuestions(topicInput, 5);
    setQuestions(prev => [...prev, ...newQs]);
    setIsGenerating(false);
    setShowSettings(false);
  };

  const currentPlayer = players[currentPlayerIdx];

  return (
    <div className="min-h-screen bg-indigo-50 flex flex-col h-screen overflow-hidden font-bubblegum">
      
      {/* Header */}
      <div className="p-4 bg-white shadow-sm flex justify-between items-center z-20 relative shrink-0">
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => { play('click'); onBack(); }}>
            <ArrowLeft size={16} /> <span className="hidden sm:inline">Quay lại</span>
          </Button>
          <button 
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2 rounded-full hover:bg-gray-100 text-gray-500 transition-colors"
          >
            {soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
        </div>
        <h2 className="text-xl md:text-2xl text-indigo-600 font-bold truncate px-2">Vòng Xoay May Mắn</h2>
        <Button variant="secondary" size="sm" onClick={() => { play('click'); setShowSettings(!showSettings); }}>
          <Settings size={16} /> <span className="hidden sm:inline">Câu hỏi</span>
        </Button>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        
        {/* CENTER: WHEEL */}
        <div className="flex-1 flex flex-col items-center justify-center relative bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-fixed overflow-y-auto py-8">
          
          {/* Current Turn */}
          <div className="mb-4 lg:mb-10 text-center z-10 shrink-0">
             <div className="inline-block bg-white/90 backdrop-blur-sm px-6 py-2 rounded-full shadow-lg border-2 border-indigo-200">
               <span className="text-indigo-400 font-bold uppercase tracking-wider text-xs md:text-sm">Lượt chơi của</span>
               <div className="text-4xl md:text-5xl lg:text-6xl text-indigo-600 mt-1 drop-shadow-sm flex items-center justify-center gap-3">
                 <span>{PLAYER_THEMES[currentPlayerIdx % PLAYER_THEMES.length]?.emoji}</span>
                 {currentPlayer?.name}
               </div>
             </div>
          </div>

          <div className="scale-100 transition-transform duration-500 shrink-0">
            <Wheel 
              segments={WHEEL_SEGMENTS}
              rotation={wheelRotation}
              isSpinning={gameState === GameState.SPINNING}
            />
          </div>

          <div className="mt-8 lg:mt-16 z-10 shrink-0 pb-12">
             <Button 
               variant="primary" 
               size="lg" 
               onClick={() => { play('click'); handleSpin(); }}
               disabled={gameState !== GameState.IDLE}
               className={`
                 w-48 md:w-64 py-4 md:py-6 text-xl md:text-3xl rounded-full shadow-2xl border-4 border-white font-bubblegum tracking-wide
                 ${gameState === GameState.SPINNING ? 'opacity-50 cursor-not-allowed' : 'hover:scale-110 active:scale-95'}
               `}
             >
               {gameState === GameState.SPINNING ? '...' : 'QUAY NGAY!'}
             </Button>
          </div>
        </div>
        
        {/* RIGHT: PLAYER LIST */}
        <div className="w-full h-[35vh] lg:h-full lg:w-[480px] bg-sky-50 p-4 md:p-6 shadow-2xl z-10 flex flex-col border-t lg:border-t-0 lg:border-l border-sky-200 shrink-0 relative order-2">
          <h3 className="text-2xl text-sky-600 mb-4 flex items-center gap-2 shrink-0 font-black">
            <Crown className="text-yellow-500 fill-yellow-400" size={32} />
            Bảng Xếp Hạng
          </h3>
          
          <div className="space-y-3 mb-4 flex-1 overflow-y-auto pr-2 custom-scrollbar">
            {players.map((p, idx) => {
              const theme = PLAYER_THEMES[idx % PLAYER_THEMES.length];
              const isActive = idx === currentPlayerIdx;
              return (
                <div 
                  key={p.id} 
                  onClick={() => handlePlayerClick(idx)}
                  className={`
                    relative flex items-center justify-between p-3 rounded-2xl transition-all cursor-pointer select-none
                    border-b-4 md:border-b-[6px]
                    ${isActive 
                      ? `${theme.bg} ${theme.border} scale-[1.02] shadow-lg translate-x-2` 
                      : 'bg-white border-slate-200 hover:bg-slate-50 hover:scale-[1.01]'
                    }
                  `}
                >
                  <div className="flex-1 flex items-center gap-3 md:gap-4 overflow-hidden">
                    <div className={`
                      w-12 h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center text-2xl md:text-3xl shadow-inner shrink-0 transition-transform
                      ${isActive ? 'bg-white scale-110 rotate-12' : 'bg-slate-100 grayscale-[0.3]'}
                    `}>
                      {theme.emoji}
                    </div>
                    
                    <div className="min-w-0 flex-1">
                       <div className={`text-xl md:text-2xl truncate leading-none mb-1 font-bold ${theme.text}`}>
                         {p.name}
                       </div>
                       <div className="flex items-center gap-1">
                         <div className={`px-2 py-0.5 rounded-full text-white text-xs font-bold ${isActive ? theme.accent : 'bg-slate-400'}`}>
                           {p.score} điểm
                         </div>
                         {isActive && <Star size={14} className="text-yellow-400 fill-yellow-400 animate-pulse" />}
                       </div>
                    </div>
                  </div>

                  <div className="flex gap-2 shrink-0 ml-2" onClick={(e) => e.stopPropagation()}>
                     <button onClick={() => updateScore(idx, -5)} className="w-10 h-10 rounded-full bg-rose-100 text-rose-500 hover:bg-rose-500 hover:text-white border-2 border-rose-200 flex items-center justify-center transition-all active:scale-90"><Minus size={20}/></button>
                     <button onClick={() => updateScore(idx, 5)} className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-500 hover:bg-emerald-500 hover:text-white border-2 border-emerald-200 flex items-center justify-center transition-all active:scale-90"><Plus size={20}/></button>
                  </div>
                </div>
              );
            })}
          </div>
          
          <div className="pt-2 shrink-0 bg-white/50 p-2 rounded-xl backdrop-blur-sm border border-white/50 flex gap-2">
            <input 
              className="flex-1 px-4 py-3 rounded-xl border-2 border-indigo-100 bg-white focus:border-indigo-400 focus:outline-none transition-all text-lg text-indigo-800"
              placeholder="Nhập tên bé mới..."
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addPlayer()}
            />
            <Button variant="primary" size="md" className="!rounded-xl !px-4" onClick={addPlayer}><Plus size={24}/></Button>
          </div>
        </div>
      </div>

      {/* QUESTION MODAL - MULTIPLE CHOICE */}
      {gameState === GameState.QUESTION_TIME && currentQuestion && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-[2rem] p-6 md:p-8 max-w-4xl w-full shadow-2xl border-8 border-yellow-400 relative animate-in zoom-in-95 duration-300 flex flex-col items-center max-h-[90vh] overflow-y-auto">
            
            <div className="bg-yellow-400 text-yellow-900 px-6 py-2 rounded-full text-xl font-bold mb-4 shadow-md animate-bounce flex items-center gap-2">
              <Star fill="currentColor" size={24}/> Câu hỏi +{currentPointValue} điểm
            </div>
            
            <h2 className="text-2xl md:text-4xl text-indigo-900 mb-8 leading-tight text-center font-bold">
              {currentQuestion.text}
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
              {currentQuestion.options.map((option, idx) => {
                  const isSelected = selectedOption === option;
                  const isCorrect = option === currentQuestion.correctAnswer;
                  
                  let btnClass = "bg-white border-4 border-indigo-100 text-indigo-600 hover:bg-indigo-50";
                  if (showAnswerResult) {
                      if (isCorrect) btnClass = "bg-green-500 border-green-600 text-white shadow-lg scale-105";
                      else if (isSelected && !isCorrect) btnClass = "bg-red-500 border-red-600 text-white opacity-50";
                      else btnClass = "bg-gray-100 border-gray-200 text-gray-400"; // dim others
                  }

                  return (
                      <button 
                        key={idx}
                        onClick={() => handleAnswerSelect(option)}
                        disabled={showAnswerResult !== null}
                        className={`
                            relative p-6 rounded-3xl text-xl md:text-2xl font-bold transition-all duration-300
                            shadow-md active:scale-95 min-h-[120px] flex items-center justify-center text-center
                            ${btnClass}
                        `}
                      >
                         <span className="absolute top-2 left-4 text-xs font-black opacity-50 uppercase">Phương án {['A','B','C'][idx]}</span>
                         {option}
                         {showAnswerResult && isCorrect && (
                             <div className="absolute -top-3 -right-3 bg-green-200 text-green-700 p-2 rounded-full border-2 border-white shadow-sm animate-bounce">
                                 <Zap size={24} fill="currentColor"/>
                             </div>
                         )}
                      </button>
                  );
              })}
            </div>

            {showAnswerResult === 'correct' && (
                <div className="mt-8 text-4xl font-black text-green-500 animate-bounce">
                    CHÍNH XÁC! 🎉
                </div>
            )}
            {showAnswerResult === 'wrong' && (
                <div className="mt-8 text-3xl font-bold text-red-500 animate-pulse">
                    Tiếc quá! Đáp án là: {currentQuestion.correctAnswer}
                </div>
            )}
            
            <button 
                onClick={() => { play('click'); setGameState(GameState.IDLE); handleSpin(); }}
                className="mt-6 text-gray-400 hover:text-indigo-600 underline text-sm"
            >
                Đổi câu hỏi khác
            </button>
          </div>
        </div>
      )}

      {/* MYSTERY BOX MODAL */}
      {gameState === GameState.MYSTERY_BOX_TIME && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
              <div className="bg-gradient-to-br from-pink-400 to-purple-600 rounded-[3rem] p-12 max-w-lg w-full text-center shadow-[0_0_60px_rgba(236,72,153,0.6)] border-8 border-white animate-pop-in relative overflow-hidden">
                  <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stars.png')] opacity-30 animate-pulse"></div>
                  
                  <Gift size={120} className="mx-auto text-white mb-6 animate-bounce drop-shadow-lg" />
                  
                  <h2 className="text-4xl md:text-5xl text-white font-black mb-4 drop-shadow-md">HỘP QUÀ BÍ MẬT!</h2>
                  <p className="text-pink-100 text-xl mb-8 font-bold">Bé nhận được phần thưởng bất ngờ...</p>
                  
                  <div className="bg-white text-purple-600 text-6xl font-black py-6 px-12 rounded-full inline-block shadow-xl mb-8 transform rotate-2">
                      +{mysteryPoints} <span className="text-3xl">điểm</span>
                  </div>

                  <Button size="lg" onClick={claimMysteryBox} className="w-full bg-yellow-400 hover:bg-yellow-300 text-yellow-900 border-b-4 border-yellow-600 text-2xl font-black py-4">
                      NHẬN QUÀ NGAY
                  </Button>
              </div>
          </div>
      )}

      {/* VICTORY MODAL */}
      {gameState === GameState.VICTORY && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-10 max-w-lg w-full text-center relative border-8 border-yellow-300 animate-shake shadow-2xl">
             <div className="text-8xl mb-6 animate-bounce">🏆</div>
             <h2 className="text-5xl text-indigo-800 mb-4 font-black">CHIẾN THẮNG!</h2>
             <p className="text-2xl text-gray-600 mb-8">Chúc mừng <b className="text-pink-500 bg-pink-100 px-3 py-1 rounded-lg">{currentPlayer.name}</b> đã vô địch!</p>
             <Button size="lg" onClick={() => {
                play('click');
                setPlayers(players.map(p => ({...p, score: 0})));
                setGameState(GameState.IDLE);
                setCurrentPlayerIdx(0);
             }} className="w-full text-xl font-bold">Chơi ván mới</Button>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl animate-in fade-in zoom-in-95">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-700">
              <Settings size={24} className="text-indigo-400"/> Quản lý câu hỏi AI
            </h3>
            
            <div className="mb-6 bg-indigo-50 p-4 rounded-xl border-2 border-indigo-100">
              <label className="block text-sm font-bold text-indigo-900 mb-2">Tạo câu hỏi trắc nghiệm</label>
              <div className="flex gap-2">
                <input 
                  className="flex-1 border-2 border-indigo-100 rounded-lg px-3 py-2 focus:border-indigo-400 outline-none"
                  placeholder="Nhập chủ đề (vd: Vũ trụ...)"
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                />
                <Button 
                  disabled={isGenerating}
                  onClick={handleGenerateQuestions}
                  size="sm"
                  className="w-12 flex items-center justify-center"
                >
                  {isGenerating ? <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div> : <Wand2 size={18}/>}
                </Button>
              </div>
              <p className="text-[10px] text-indigo-400 mt-2 font-bold uppercase tracking-wide">Powered by Gemini 2.5 Flash</p>
            </div>

            <div className="mt-6 text-right">
              <Button variant="outline" onClick={() => { play('click'); setShowSettings(false); }}>Đóng</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
