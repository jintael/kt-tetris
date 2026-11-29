export type TetrominoType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export type BoardCell = TetrominoType | null;

export type Board = BoardCell[][];

export type GameStatus = 'READY' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type Difficulty = 'easy' | 'normal' | 'hard';

export interface RankEntry {
  id: string;
  score: number;
  difficulty: Difficulty;
  achievedAt: number;
}

export type RotationState = 0 | 1 | 2 | 3;

export interface ActivePiece {
  type: TetrominoType;
  x: number;
  y: number;
  rotation: RotationState;
  matrix: number[][];
}

export interface BlockPalette {
  base: string;
  topLight: string;
  bottomShadow: string;
  sideShade: string;
  outline: string;
  ghostFill: string;
  ghostBorder: string;
}

export interface LineClearEffect {
  rows: number[];
  startedAt: number;
  duration: number;
}
