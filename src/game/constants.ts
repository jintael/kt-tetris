import { BlockPalette, Difficulty, TetrominoType } from './types';

export const BOARD_COLS = 10;
export const BOARD_ROWS = 20;

export const BEST_SCORE_STORAGE_KEY = 'pastel_tetris_best_score_v1';
export const RANKING_STORAGE_KEY = 'pastel_tetris_top10_rankings_v1';

export const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'normal', 'hard'];

export const DIFFICULTY_CONFIG: Record<
  Difficulty,
  { label: string; initialDropMs: number; minDropMs: number }
> = {
  easy: { label: 'Easy', initialDropMs: 1000, minDropMs: 120 },
  normal: { label: 'Normal', initialDropMs: 700, minDropMs: 95 },
  hard: { label: 'Hard', initialDropMs: 450, minDropMs: 75 },
};

export const TETROMINO_TYPES: TetrominoType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

export const TETROMINO_SHAPES: Record<TetrominoType, number[][]> = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

export const BLOCK_PALETTES: Record<TetrominoType, BlockPalette> = {
  // I: Sky blue
  I: {
    base: '#7BD8F2',
    topLight: '#C5F0FC',
    bottomShadow: '#49B2D4',
    sideShade: '#5FC6E4',
    outline: '#3E9AB8',
    ghostFill: 'rgba(123, 216, 242, 0.16)',
    ghostBorder: 'rgba(73, 178, 212, 0.5)',
  },
  // O: Lemon yellow
  O: {
    base: '#FFE474',
    topLight: '#FFF5BC',
    bottomShadow: '#DFB835',
    sideShade: '#F2CE4E',
    outline: '#C59E25',
    ghostFill: 'rgba(255, 228, 116, 0.18)',
    ghostBorder: 'rgba(210, 170, 40, 0.5)',
  },
  // T: Lavender purple
  T: {
    base: '#C69AF8',
    topLight: '#E7D1FD',
    bottomShadow: '#9863DB',
    sideShade: '#B17EEB',
    outline: '#814EC3',
    ghostFill: 'rgba(198, 154, 248, 0.16)',
    ghostBorder: 'rgba(152, 99, 219, 0.5)',
  },
  // S: Mint green
  S: {
    base: '#8CE7BA',
    topLight: '#C8F7DF',
    bottomShadow: '#4EBE89',
    sideShade: '#6CD5A2',
    outline: '#3D9F70',
    ghostFill: 'rgba(140, 231, 186, 0.18)',
    ghostBorder: 'rgba(78, 190, 137, 0.5)',
  },
  // Z: Coral pink
  Z: {
    base: '#FF9AA8',
    topLight: '#FFD0D6',
    bottomShadow: '#DE6577',
    sideShade: '#F07F8F',
    outline: '#C44F61',
    ghostFill: 'rgba(255, 154, 168, 0.16)',
    ghostBorder: 'rgba(222, 101, 119, 0.5)',
  },
  // J: Blue
  J: {
    base: '#83A8FF',
    topLight: '#C0D4FF',
    bottomShadow: '#517AE0',
    sideShade: '#6B91F0',
    outline: '#3F65C4',
    ghostFill: 'rgba(131, 168, 255, 0.16)',
    ghostBorder: 'rgba(81, 122, 224, 0.5)',
  },
  // L: Soft orange
  L: {
    base: '#FFB87C',
    topLight: '#FFDEC0',
    bottomShadow: '#DF8742',
    sideShade: '#F0A05E',
    outline: '#C46E2D',
    ghostFill: 'rgba(255, 184, 124, 0.18)',
    ghostBorder: 'rgba(223, 135, 66, 0.5)',
  },
};

// Standard SRS clockwise wall-kick offsets (x, y where +y is down in canvas space)
export const JLSTZ_KICKS: Record<string, Array<[number, number]>> = {
  '0->1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '1->2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '2->3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '3->0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
};

export const I_KICKS: Record<string, Array<[number, number]>> = {
  '0->1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '1->2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  '2->3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '3->0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
};

export const LINE_SCORE_MULTIPLIER: Record<number, number> = {
  1: 100,
  2: 300,
  3: 500,
  4: 800,
};

export const LOCK_DELAY_MS = 380;
export const MAX_LOCK_RESETS = 12;
