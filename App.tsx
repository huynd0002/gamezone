
import React, { useState } from 'react';
import { AppView } from './types';
import { LoginView } from './components/LoginView';
import { GameSelectionView } from './components/GameSelectionView';
import { LuckyWheelView } from './components/LuckyWheel/LuckyWheelView';
import { PuzzleGameView } from './components/PuzzleGame/PuzzleGameView';
import { WordFlipView } from './components/WordFlip/WordFlipView';
import { MagicMagnifierView } from './components/MagicMagnifier/MagicMagnifierView';
import { ShapeMatchView } from './components/ShapeMatch/ShapeMatchView';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.LOGIN);

  const renderView = () => {
    switch (currentView) {
      case AppView.LOGIN:
        return <LoginView onLoginSuccess={() => setCurrentView(AppView.GAME_SELECTION)} />;
      
      case AppView.GAME_SELECTION:
        return <GameSelectionView onNavigate={setCurrentView} />;
      
      case AppView.LUCKY_WHEEL:
        return <LuckyWheelView onBack={() => setCurrentView(AppView.GAME_SELECTION)} />;
      
      case AppView.PUZZLE:
        return <PuzzleGameView onBack={() => setCurrentView(AppView.GAME_SELECTION)} />;

      case AppView.WORD_FLIP:
        return <WordFlipView onBack={() => setCurrentView(AppView.GAME_SELECTION)} />;

      case AppView.MAGIC_MAGNIFIER:
        return <MagicMagnifierView onBack={() => setCurrentView(AppView.GAME_SELECTION)} />;

      case AppView.SHAPE_MATCH:
        return <ShapeMatchView onBack={() => setCurrentView(AppView.GAME_SELECTION)} />;
        
      case AppView.QUIZ:
        return (
          <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-orange-50">
             <h2 className="text-2xl mb-4">Trò chơi đang phát triển!</h2>
             <button 
               onClick={() => setCurrentView(AppView.GAME_SELECTION)}
               className="px-4 py-2 bg-gray-200 rounded-lg"
             >
               Quay lại
             </button>
          </div>
        );
        
      default:
        return <div>Lỗi: Không tìm thấy trang</div>;
    }
  };

  return (
    <div className="antialiased text-slate-800 selection:bg-pink-200">
      {renderView()}
    </div>
  );
};

export default App;
