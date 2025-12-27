
export enum AppView {
  LOGIN = 'LOGIN',
  GAME_SELECTION = 'GAME_SELECTION',
  LUCKY_WHEEL = 'LUCKY_WHEEL',
  WORD_FLIP = 'WORD_FLIP',
  QUIZ = 'QUIZ',
  PUZZLE = 'PUZZLE',
  MAGIC_MAGNIFIER = 'MAGIC_MAGNIFIER',
  SHAPE_MATCH = 'SHAPE_MATCH'
}

export interface Player {
  id: string;
  name: string;
  score: number;
}

export interface Question {
  id: string;
  text: string;
  options: string[]; 
  correctAnswer: string; 
}

export enum GameState {
  IDLE = 'IDLE',
  SPINNING = 'SPINNING',
  QUESTION_TIME = 'QUESTION_TIME',
  MYSTERY_BOX_TIME = 'MYSTERY_BOX_TIME',
  VICTORY = 'VICTORY'
}
