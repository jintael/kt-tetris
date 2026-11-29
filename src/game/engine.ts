import {
  BOARD_COLS,
  BOARD_ROWS,
  DIFFICULTY_CONFIG,
  I_KICKS,
  JLSTZ_KICKS,
  LINE_SCORE_MULTIPLIER,
  TETROMINO_SHAPES,
  TETROMINO_TYPES,
} from './constants';
import { ActivePiece, Board, Difficulty, RotationState, TetrominoType } from './types';

export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_ROWS }, () => Array(BOARD_COLS).fill(null));
}

export function cloneMatrix(matrix: number[][]): number[][] {
  return matrix.map((row) => [...row]);
}

export function createBag(): TetrominoType[] {
  const bag = [...TETROMINO_TYPES];
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

export function spawnPiece(type: TetrominoType): ActivePiece {
  const matrix = cloneMatrix(TETROMINO_SHAPES[type]);
  const x = Math.floor((BOARD_COLS - matrix[0].length) / 2);
  // Spawn so the top occupied row starts cleanly at row 0
  let firstOccupiedRow = 0;
  for (let r = 0; r < matrix.length; r += 1) {
    if (matrix[r].some((v) => v === 1)) {
      firstOccupiedRow = r;
      break;
    }
  }
  return {
    type,
    x,
    y: -firstOccupiedRow,
    rotation: 0,
    matrix,
  };
}

export function rotateMatrixCW(matrix: number[][]): number[][] {
  const size = matrix.length;
  const result = Array.from({ length: size }, () => Array(size).fill(0));
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      result[c][size - 1 - r] = matrix[r][c];
    }
  }
  return result;
}

export function isValidPosition(
  board: Board,
  matrix: number[][],
  offsetX: number,
  offsetY: number
): boolean {
  for (let r = 0; r < matrix.length; r += 1) {
    for (let c = 0; c < matrix[r].length; c += 1) {
      if (!matrix[r][c]) continue;
      const boardX = offsetX + c;
      const boardY = offsetY + r;

      if (boardX < 0 || boardX >= BOARD_COLS || boardY >= BOARD_ROWS) {
        return false;
      }

      if (boardY >= 0 && board[boardY][boardX] !== null) {
        return false;
      }
    }
  }
  return true;
}

export function tryMovePiece(
  board: Board,
  piece: ActivePiece,
  dx: number,
  dy: number
): ActivePiece | null {
  const nextX = piece.x + dx;
  const nextY = piece.y + dy;
  if (!isValidPosition(board, piece.matrix, nextX, nextY)) {
    return null;
  }
  return {
    ...piece,
    x: nextX,
    y: nextY,
  };
}

export function tryRotatePieceCW(board: Board, piece: ActivePiece): ActivePiece | null {
  if (piece.type === 'O') {
    return { ...piece };
  }

  const nextMatrix = rotateMatrixCW(piece.matrix);
  const nextRotation = ((piece.rotation + 1) % 4) as RotationState;
  const key = `${piece.rotation}->${nextRotation}`;
  const kicks = piece.type === 'I' ? I_KICKS[key] : JLSTZ_KICKS[key];

  for (const [kx, ky] of kicks) {
    const testX = piece.x + kx;
    const testY = piece.y + ky;
    if (isValidPosition(board, nextMatrix, testX, testY)) {
      return {
        ...piece,
        x: testX,
        y: testY,
        rotation: nextRotation,
        matrix: nextMatrix,
      };
    }
  }

  return null;
}

export function getGhostY(board: Board, piece: ActivePiece): number {
  let ghostY = piece.y;
  while (isValidPosition(board, piece.matrix, piece.x, ghostY + 1)) {
    ghostY += 1;
  }
  return ghostY;
}

export function mergePieceToBoard(board: Board, piece: ActivePiece): {
  nextBoard: Board;
  overflowed: boolean;
} {
  const nextBoard = board.map((row) => [...row]);
  let overflowed = false;

  for (let r = 0; r < piece.matrix.length; r += 1) {
    for (let c = 0; c < piece.matrix[r].length; c += 1) {
      if (!piece.matrix[r][c]) continue;
      const boardX = piece.x + c;
      const boardY = piece.y + r;

      if (boardY < 0) {
        overflowed = true;
        continue;
      }

      if (boardY < BOARD_ROWS && boardX >= 0 && boardX < BOARD_COLS) {
        nextBoard[boardY][boardX] = piece.type;
      }
    }
  }

  return { nextBoard, overflowed };
}

export function findCompletedRows(board: Board): number[] {
  const fullRows: number[] = [];
  for (let r = 0; r < BOARD_ROWS; r += 1) {
    if (board[r].every((cell) => cell !== null)) {
      fullRows.push(r);
    }
  }
  return fullRows;
}

export function removeCompletedRows(board: Board, rowsToRemove: number[]): Board {
  if (rowsToRemove.length === 0) return board;
  const rowSet = new Set(rowsToRemove);
  const remaining = board.filter((_, idx) => !rowSet.has(idx));
  const freshRows = Array.from({ length: rowsToRemove.length }, () =>
    Array(BOARD_COLS).fill(null)
  );
  return [...freshRows, ...remaining];
}

export function calculateLineScore(clearedLines: number, level: number): number {
  const base = LINE_SCORE_MULTIPLIER[clearedLines] ?? 0;
  return base * level;
}

export function calculateLevel(totalLines: number): number {
  return Math.floor(totalLines / 10) + 1;
}

export function getDropIntervalMs(level: number, difficulty: Difficulty = 'normal'): number {
  const { initialDropMs, minDropMs } = DIFFICULTY_CONFIG[difficulty];
  return Math.max(minDropMs, Math.round(initialDropMs * Math.pow(0.86, level - 1)));
}
