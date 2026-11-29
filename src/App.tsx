import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import { GameBoard } from './components/GameBoard';
import { NextPiecePreview } from './components/NextPiecePreview';
import { PastelDecorations } from './components/PastelDecorations';
import { TouchControls } from './components/TouchControls';
import {
  BEST_SCORE_STORAGE_KEY,
  DIFFICULTY_CONFIG,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
} from './game/constants';
import {
  calculateLevel,
  calculateLineScore,
  createBag,
  createEmptyBoard,
  findCompletedRows,
  getDropIntervalMs,
  getGhostY,
  isValidPosition,
  mergePieceToBoard,
  removeCompletedRows,
  spawnPiece,
  tryMovePiece,
  tryRotatePieceCW,
} from './game/engine';
import { loadRankings, recordRankingScore } from './game/ranking';
import { sound } from './game/sound';
import {
  ActivePiece,
  Board,
  Difficulty,
  GameStatus,
  LineClearEffect,
  RankEntry,
  TetrominoType,
} from './game/types';

interface EngineState {
  board: Board;
  bag: TetrominoType[];
  activePiece: ActivePiece | null;
  nextType: TetrominoType;
  heldType: TetrominoType | null;
  hasHeldThisTurn: boolean;
  difficulty: Difficulty;
  score: number;
  bestScore: number;
  lines: number;
  level: number;
  status: GameStatus;
  isNewBest: boolean;
  rankings: RankEntry[];
  lastRankEntryId: string | null;
  lastGravityTime: number;
  lockTimerStart: number | null;
  lockResets: number;
  lineClearEffect: LineClearEffect | null;
  clearingUntil: number | null;
}

interface LayoutProfile {
  isTouchLayout: boolean;
  isLandscape: boolean;
  isShortLandscape: boolean;
}

function getLayoutProfile(): LayoutProfile {
  if (typeof window === 'undefined') {
    return { isTouchLayout: false, isLandscape: true, isShortLandscape: false };
  }
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const isTouchLayout = coarsePointer || width <= 1024;
  const isLandscape = width > height;
  const isShortLandscape = isLandscape && height < 540;
  return { isTouchLayout, isLandscape, isShortLandscape };
}

function loadBestScore(rankings: RankEntry[]): number {
  let storedBest = 0;
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_STORAGE_KEY);
    if (raw) {
      const parsed = Number.parseInt(raw, 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        storedBest = parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
  const topRankingScore = rankings.length > 0 ? rankings[0].score : 0;
  return Math.max(storedBest, topRankingScore);
}

function saveBestScore(score: number) {
  try {
    window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(score));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

function pullFromBag(bag: TetrominoType[]): { type: TetrominoType; nextBag: TetrominoType[] } {
  const working = bag.length > 0 ? [...bag] : createBag();
  const type = working.shift()!;
  return {
    type,
    nextBag: working.length > 0 ? working : createBag(),
  };
}

function createInitialEngineState(
  status: GameStatus,
  difficulty: Difficulty = 'normal'
): EngineState {
  const rankings = loadRankings();
  const initialBest = loadBestScore(rankings);
  const firstBag = createBag();
  const firstDraw = pullFromBag(firstBag);
  const secondDraw = pullFromBag(firstDraw.nextBag);

  const firstPiece = status === 'PLAYING' ? spawnPiece(firstDraw.type) : null;

  return {
    board: createEmptyBoard(),
    bag: secondDraw.nextBag,
    activePiece: firstPiece,
    nextType: status === 'PLAYING' ? secondDraw.type : firstDraw.type,
    heldType: null,
    hasHeldThisTurn: false,
    difficulty,
    score: 0,
    bestScore: initialBest,
    lines: 0,
    level: 1,
    status,
    isNewBest: false,
    rankings,
    lastRankEntryId: null,
    lastGravityTime: performance.now(),
    lockTimerStart: null,
    lockResets: 0,
    lineClearEffect: null,
    clearingUntil: null,
  };
}

export default function App() {
  const engineRef = useRef<EngineState>(createInitialEngineState('READY', 'normal'));

  const [board, setBoard] = useState<Board>(() => engineRef.current.board);
  const [activePiece, setActivePiece] = useState<ActivePiece | null>(
    () => engineRef.current.activePiece
  );
  const [nextType, setNextType] = useState<TetrominoType>(() => engineRef.current.nextType);
  const [heldType, setHeldType] = useState<TetrominoType | null>(null);
  const [hasHeldThisTurn, setHasHeldThisTurn] = useState<boolean>(false);
  const [difficulty, setDifficulty] = useState<Difficulty>(() => engineRef.current.difficulty);
  const [score, setScore] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(() => engineRef.current.bestScore);
  const [lines, setLines] = useState<number>(0);
  const [level, setLevel] = useState<number>(1);
  const [status, setStatus] = useState<GameStatus>('READY');
  const [isNewBest, setIsNewBest] = useState<boolean>(false);
  const [rankings, setRankings] = useState<RankEntry[]>(() => engineRef.current.rankings);
  const [lastRankEntryId, setLastRankEntryId] = useState<string | null>(null);
  const [lineClearEffect, setLineClearEffect] = useState<LineClearEffect | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const [layout, setLayout] = useState<LayoutProfile>(getLayoutProfile);

  useEffect(() => {
    const updateLayout = () => {
      setLayout(getLayoutProfile());
    };
    const mql = window.matchMedia('(pointer: coarse)');
    window.addEventListener('resize', updateLayout);
    window.addEventListener('orientationchange', updateLayout);
    mql.addEventListener('change', updateLayout);
    return () => {
      window.removeEventListener('resize', updateLayout);
      window.removeEventListener('orientationchange', updateLayout);
      mql.removeEventListener('change', updateLayout);
    };
  }, []);

  const syncUiFromEngine = useCallback(() => {
    const s = engineRef.current;
    setBoard(s.board);
    setActivePiece(s.activePiece);
    setNextType(s.nextType);
    setHeldType(s.heldType);
    setHasHeldThisTurn(s.hasHeldThisTurn);
    setDifficulty(s.difficulty);
    setScore(s.score);
    setBestScore(s.bestScore);
    setLines(s.lines);
    setLevel(s.level);
    setStatus(s.status);
    setIsNewBest(s.isNewBest);
    setRankings(s.rankings);
    setLastRankEntryId(s.lastRankEntryId);
    setLineClearEffect(s.lineClearEffect);
  }, []);

  const triggerGameOver = useCallback(() => {
    const s = engineRef.current;
    if (s.status === 'GAME_OVER') return;

    s.activePiece = null;
    s.status = 'GAME_OVER';
    s.lockTimerStart = null;
    sound.playGameOver();

    const { rankings: updatedRankings, insertedId } = recordRankingScore(s.score, s.difficulty);
    s.rankings = updatedRankings;
    s.lastRankEntryId = insertedId;

    const topScore = updatedRankings.length > 0 ? updatedRankings[0].score : 0;
    if (topScore > s.bestScore) {
      s.bestScore = topScore;
    }
    if (s.score >= s.bestScore && s.score > 0) {
      saveBestScore(s.score);
    }
  }, []);

  const addScore = useCallback((points: number) => {
    if (points <= 0) return;
    const s = engineRef.current;
    s.score += points;
    if (s.score > s.bestScore) {
      s.bestScore = s.score;
      s.isNewBest = true;
      saveBestScore(s.bestScore);
    }
  }, []);

  const selectDifficulty = useCallback(
    (nextDifficulty: Difficulty) => {
      const s = engineRef.current;
      // Do not allow changing difficulty during active or paused gameplay
      if (s.status === 'PLAYING' || s.status === 'PAUSED') return;
      s.difficulty = nextDifficulty;
      syncUiFromEngine();
    },
    [syncUiFromEngine]
  );

  const spawnNextOrGameOver = useCallback(
    (now: number, resetHold = true) => {
      const s = engineRef.current;
      const spawned = spawnPiece(s.nextType);
      const nextDraw = pullFromBag(s.bag);
      s.bag = nextDraw.nextBag;
      s.nextType = nextDraw.type;

      if (resetHold) {
        s.hasHeldThisTurn = false;
      }

      if (!isValidPosition(s.board, spawned.matrix, spawned.x, spawned.y)) {
        triggerGameOver();
        return;
      }

      s.activePiece = spawned;
      s.lastGravityTime = now;
      s.lockTimerStart = null;
      s.lockResets = 0;
    },
    [triggerGameOver]
  );

  const lockActivePiece = useCallback(
    (now: number, fromHardDrop = false) => {
      const s = engineRef.current;
      if (!s.activePiece) return;

      const { nextBoard, overflowed } = mergePieceToBoard(s.board, s.activePiece);
      s.board = nextBoard;
      s.activePiece = null;
      s.lockTimerStart = null;
      s.lockResets = 0;

      if (overflowed) {
        triggerGameOver();
        syncUiFromEngine();
        return;
      }

      const fullRows = findCompletedRows(nextBoard);
      if (fullRows.length > 0) {
        const duration = 150;
        s.lineClearEffect = {
          rows: fullRows,
          startedAt: now,
          duration,
        };
        s.clearingUntil = now + duration;
        sound.playLineClear(fullRows.length);
        syncUiFromEngine();
        return;
      }

      if (!fromHardDrop) {
        sound.playLock();
      }
      spawnNextOrGameOver(now, true);
      syncUiFromEngine();
    },
    [spawnNextOrGameOver, syncUiFromEngine, triggerGameOver]
  );

  const startGame = useCallback(() => {
    const selectedDifficulty = engineRef.current.difficulty;
    const fresh = createInitialEngineState('PLAYING', selectedDifficulty);
    fresh.bestScore = Math.max(engineRef.current.bestScore, loadBestScore(fresh.rankings));
    engineRef.current = fresh;
    syncUiFromEngine();
  }, [syncUiFromEngine]);

  const restartGame = useCallback(() => {
    const selectedDifficulty = engineRef.current.difficulty;
    const fresh = createInitialEngineState('PLAYING', selectedDifficulty);
    fresh.bestScore = Math.max(engineRef.current.bestScore, loadBestScore(fresh.rankings));
    engineRef.current = fresh;
    syncUiFromEngine();
  }, [syncUiFromEngine]);

  const togglePause = useCallback(() => {
    const s = engineRef.current;
    if (s.status === 'PLAYING') {
      s.status = 'PAUSED';
      syncUiFromEngine();
    } else if (s.status === 'PAUSED') {
      s.status = 'PLAYING';
      s.lastGravityTime = performance.now();
      if (s.lockTimerStart !== null) {
        s.lockTimerStart = performance.now();
      }
      syncUiFromEngine();
    }
  }, [syncUiFromEngine]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sound.setMuted(next);
      return next;
    });
  }, []);

  const moveHorizontal = useCallback(
    (dx: number) => {
      const s = engineRef.current;
      if (s.status !== 'PLAYING' || !s.activePiece || s.clearingUntil !== null) return;

      const moved = tryMovePiece(s.board, s.activePiece, dx, 0);
      if (!moved) return;

      s.activePiece = moved;
      sound.playMove();

      const onFloor = !isValidPosition(s.board, moved.matrix, moved.x, moved.y + 1);
      if (onFloor && s.lockTimerStart !== null && s.lockResets < MAX_LOCK_RESETS) {
        s.lockTimerStart = performance.now();
        s.lockResets += 1;
      } else if (!onFloor) {
        s.lockTimerStart = null;
      }

      syncUiFromEngine();
    },
    [syncUiFromEngine]
  );

  const rotatePiece = useCallback(() => {
    const s = engineRef.current;
    if (s.status !== 'PLAYING' || !s.activePiece || s.clearingUntil !== null) return;

    const rotated = tryRotatePieceCW(s.board, s.activePiece);
    if (!rotated) return;

    s.activePiece = rotated;
    sound.playRotate();

    const onFloor = !isValidPosition(s.board, rotated.matrix, rotated.x, rotated.y + 1);
    if (onFloor && s.lockTimerStart !== null && s.lockResets < MAX_LOCK_RESETS) {
      s.lockTimerStart = performance.now();
      s.lockResets += 1;
    } else if (!onFloor) {
      s.lockTimerStart = null;
    }

    syncUiFromEngine();
  }, [syncUiFromEngine]);

  const softDrop = useCallback(() => {
    const s = engineRef.current;
    if (s.status !== 'PLAYING' || !s.activePiece || s.clearingUntil !== null) return;

    const now = performance.now();
    const moved = tryMovePiece(s.board, s.activePiece, 0, 1);
    if (moved) {
      s.activePiece = moved;
      s.lastGravityTime = now;
      s.lockTimerStart = null;
      addScore(1);
      syncUiFromEngine();
    } else {
      if (s.lockTimerStart === null) {
        s.lockTimerStart = now;
      } else if (now - s.lockTimerStart >= LOCK_DELAY_MS * 0.5) {
        lockActivePiece(now, false);
      }
    }
  }, [addScore, lockActivePiece, syncUiFromEngine]);

  const hardDrop = useCallback(() => {
    const s = engineRef.current;
    if (s.status !== 'PLAYING' || !s.activePiece || s.clearingUntil !== null) return;

    const targetY = getGhostY(s.board, s.activePiece);
    const distance = Math.max(0, targetY - s.activePiece.y);
    s.activePiece = {
      ...s.activePiece,
      y: targetY,
    };
    addScore(distance * 2);
    sound.playHardDrop();
    lockActivePiece(performance.now(), true);
  }, [addScore, lockActivePiece]);

  const holdPiece = useCallback(() => {
    const s = engineRef.current;
    if (
      s.status !== 'PLAYING' ||
      !s.activePiece ||
      s.clearingUntil !== null ||
      s.hasHeldThisTurn
    ) {
      return;
    }

    const now = performance.now();
    const currentType = s.activePiece.type;
    const previousHeld = s.heldType;

    s.heldType = currentType;
    s.hasHeldThisTurn = true;
    sound.playHold();

    if (previousHeld === null) {
      spawnNextOrGameOver(now, false);
    } else {
      const swapped = spawnPiece(previousHeld);
      if (!isValidPosition(s.board, swapped.matrix, swapped.x, swapped.y)) {
        triggerGameOver();
      } else {
        s.activePiece = swapped;
        s.lastGravityTime = now;
        s.lockTimerStart = null;
        s.lockResets = 0;
      }
    }

    syncUiFromEngine();
  }, [spawnNextOrGameOver, syncUiFromEngine, triggerGameOver]);

  // Main requestAnimationFrame game loop for gravity, lock delay, and line clear completion
  useEffect(() => {
    let rafId: number;

    const tick = (now: number) => {
      const s = engineRef.current;

      if (s.status === 'PLAYING') {
        if (s.clearingUntil !== null) {
          if (now >= s.clearingUntil) {
            const clearedRows = s.lineClearEffect?.rows ?? [];
            if (clearedRows.length > 0) {
              s.board = removeCompletedRows(s.board, clearedRows);
              const prevLevel = s.level;
              s.lines += clearedRows.length;
              s.level = calculateLevel(s.lines);
              addScore(calculateLineScore(clearedRows.length, prevLevel));
              if (s.level > prevLevel) {
                sound.playLevelUp();
              }
            }
            s.lineClearEffect = null;
            s.clearingUntil = null;
            spawnNextOrGameOver(now, true);
            syncUiFromEngine();
          }
        } else if (s.activePiece) {
          const interval = getDropIntervalMs(s.level, s.difficulty);
          if (now - s.lastGravityTime >= interval) {
            const movedDown = tryMovePiece(s.board, s.activePiece, 0, 1);
            if (movedDown) {
              s.activePiece = movedDown;
              s.lastGravityTime = now;
              s.lockTimerStart = null;
              syncUiFromEngine();
            } else {
              if (s.lockTimerStart === null) {
                s.lockTimerStart = now;
              } else if (now - s.lockTimerStart >= LOCK_DELAY_MS) {
                lockActivePiece(now, false);
              }
            }
          } else if (s.lockTimerStart !== null) {
            const stillGrounded = !isValidPosition(
              s.board,
              s.activePiece.matrix,
              s.activePiece.x,
              s.activePiece.y + 1
            );
            if (!stillGrounded) {
              s.lockTimerStart = null;
            } else if (now - s.lockTimerStart >= LOCK_DELAY_MS) {
              lockActivePiece(now, false);
            }
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [addScore, lockActivePiece, spawnNextOrGameOver, syncUiFromEngine]);

  // Desktop keyboard controls with smooth DAS/ARR hold repeat for Left/Right/Down
  useEffect(() => {
    let holdDirection: 'left' | 'right' | 'down' | null = null;
    let dasTimeout: number | null = null;
    let arrInterval: number | null = null;

    const clearHoldTimers = () => {
      if (dasTimeout !== null) {
        window.clearTimeout(dasTimeout);
        dasTimeout = null;
      }
      if (arrInterval !== null) {
        window.clearInterval(arrInterval);
        arrInterval = null;
      }
      holdDirection = null;
    };

    const startHoldRepeat = (dir: 'left' | 'right' | 'down') => {
      if (holdDirection === dir) return;
      clearHoldTimers();
      holdDirection = dir;

      const step = () => {
        if (dir === 'left') moveHorizontal(-1);
        else if (dir === 'right') moveHorizontal(1);
        else softDrop();
      };

      step();
      const delay = dir === 'down' ? 95 : 150;
      const repeat = dir === 'down' ? 45 : 55;
      dasTimeout = window.setTimeout(() => {
        arrInterval = window.setInterval(step, repeat);
      }, delay);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'Space'
      ) {
        e.preventDefault();
      }

      const currentStatus = engineRef.current.status;

      if (e.code === 'KeyP' && !e.repeat) {
        if (currentStatus === 'PLAYING' || currentStatus === 'PAUSED') {
          clearHoldTimers();
          togglePause();
        }
        return;
      }

      if (e.code === 'KeyR' && !e.repeat) {
        clearHoldTimers();
        restartGame();
        return;
      }

      if (currentStatus === 'READY' && !e.repeat) {
        if (e.code === 'Space' || e.code === 'Enter') {
          startGame();
        }
        return;
      }

      if (currentStatus === 'GAME_OVER' && !e.repeat) {
        if (e.code === 'Space' || e.code === 'Enter') {
          restartGame();
        }
        return;
      }

      if (currentStatus !== 'PLAYING') return;

      if (e.code === 'ArrowLeft') {
        if (!e.repeat) startHoldRepeat('left');
      } else if (e.code === 'ArrowRight') {
        if (!e.repeat) startHoldRepeat('right');
      } else if (e.code === 'ArrowDown') {
        if (!e.repeat) startHoldRepeat('down');
      } else if (e.code === 'ArrowUp' && !e.repeat) {
        rotatePiece();
      } else if (e.code === 'Space' && !e.repeat) {
        hardDrop();
      } else if ((e.code === 'KeyC' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) {
        holdPiece();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (
        (e.code === 'ArrowLeft' && holdDirection === 'left') ||
        (e.code === 'ArrowRight' && holdDirection === 'right') ||
        (e.code === 'ArrowDown' && holdDirection === 'down')
      ) {
        clearHoldTimers();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearHoldTimers);

    return () => {
      clearHoldTimers();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearHoldTimers);
    };
  }, [
    hardDrop,
    holdPiece,
    moveHorizontal,
    restartGame,
    rotatePiece,
    softDrop,
    startGame,
    togglePause,
  ]);

  const ghostY = activePiece ? getGhostY(board, activePiece) : null;
  const controlsDisabled = status !== 'PLAYING';
  const showLandscapeTouchSplit = layout.isTouchLayout && layout.isLandscape;
  const difficultyLabel = DIFFICULTY_CONFIG[difficulty].label;

  return (
    <div className="relative h-dvh w-full overflow-hidden flex flex-col items-center justify-center bg-[#FDF6EC] text-[#3B2D54] touch-manipulation select-none">
      <PastelDecorations />

      {showLandscapeTouchSplit ? (
        /* Tablet & Phone Landscape Layout: Board + TouchControls on left, Info Panel on right */
        <main className="relative z-10 w-full h-full max-w-[980px] mx-auto px-3 py-2 flex flex-row items-stretch justify-center gap-3 sm:gap-5">
          <div className="flex-1 min-w-0 h-full flex flex-col items-center justify-between gap-1.5">
            <GameBoard
              board={board}
              activePiece={activePiece}
              ghostY={ghostY}
              lineClearEffect={lineClearEffect}
              status={status}
              difficulty={difficulty}
              score={score}
              bestScore={bestScore}
              isNewBest={isNewBest}
              rankings={rankings}
              lastRankEntryId={lastRankEntryId}
              isTouchLayout={true}
              onSelectDifficulty={selectDifficulty}
              onStart={startGame}
              onResume={togglePause}
              onRestart={restartGame}
            />

            <TouchControls
              disabled={controlsDisabled}
              holdUsedThisTurn={hasHeldThisTurn}
              compactLandscape={layout.isShortLandscape}
              onMoveLeft={() => moveHorizontal(-1)}
              onMoveRight={() => moveHorizontal(1)}
              onRotate={rotatePiece}
              onSoftDrop={softDrop}
              onHardDrop={hardDrop}
              onHold={holdPiece}
            />
          </div>

          <aside className="w-[195px] sm:w-[235px] md:w-[265px] h-full shrink-0 rounded-[22px] bg-[#EDE5FA]/95 border-2 border-[#D4C2F4] shadow-[0_12px_32px_-10px_rgba(122,95,176,0.22)] p-3 sm:p-4 flex flex-col justify-between gap-2 overflow-hidden">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h1 className="font-display text-base sm:text-lg font-bold text-[#3B2D54] tracking-tight whitespace-nowrap truncate">
                  Pastel Tetris
                </h1>
                <div className="text-[11px] font-bold text-[#725F96]" data-testid="current-difficulty">
                  Difficulty · {difficultyLabel}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-white/85 border border-[#D4C2F4] text-[#4C396E] active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6AE2]"
                >
                  {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={togglePause}
                  disabled={status === 'READY' || status === 'GAME_OVER'}
                  aria-label={status === 'PAUSED' ? 'Resume game' : 'Pause game'}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-white/85 border border-[#D4C2F4] text-[#4C396E] disabled:opacity-45 active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6AE2]"
                >
                  {status === 'PAUSED' ? (
                    <Play className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Pause className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={restartGame}
                  aria-label="Restart game"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#8F6AE2] border border-[#7D57D4] text-white active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E3AA8]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-[#F7F2FE] border border-[#DCCCF7] p-1.5 text-center">
                <div className="text-[11px] font-bold text-[#6E5B91] mb-0.5">Hold</div>
                <div className="h-[44px] rounded-lg bg-[#FCF8FF] border border-[#E5D9FA] flex items-center justify-center">
                  <NextPiecePreview
                    nextType={heldType}
                    mini
                    dimmed={hasHeldThisTurn}
                    label="Held piece"
                  />
                </div>
              </div>
              <div className="rounded-xl bg-[#F7F2FE] border border-[#DCCCF7] p-1.5 text-center">
                <div className="text-[11px] font-bold text-[#6E5B91] mb-0.5">Next</div>
                <div className="h-[44px] rounded-lg bg-[#FCF8FF] border border-[#E5D9FA] flex items-center justify-center">
                  <NextPiecePreview nextType={nextType} mini />
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#F7F2FE] border border-[#DCCCF7] px-3 py-2 space-y-1.5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-bold text-[#6E5B91]">Score</span>
                <span className="font-display text-lg font-bold text-[#3B2D54] tabular-nums">
                  {score.toLocaleString()}
                </span>
              </div>
              <div className="h-px bg-[#E3D6FA]" />
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-bold text-[#6E5B91]">Best</span>
                <span className="font-display text-base font-bold text-[#3B2D54] tabular-nums">
                  {bestScore.toLocaleString()}
                </span>
              </div>
              <div className="h-px bg-[#E3D6FA]" />
              <div className="flex items-baseline justify-between text-xs font-bold text-[#6E5B91]">
                <span>Level · Lines</span>
                <span className="font-display text-sm text-[#3B2D54] tabular-nums">
                  {level} · {lines}
                </span>
              </div>
            </div>
          </aside>
        </main>
      ) : (
        /* Portrait Mobile/Tablet OR Pure Desktop Layout */
        <main
          className={
            layout.isTouchLayout
              ? 'relative z-10 w-full h-full max-w-[540px] mx-auto px-3 py-2.5 sm:px-6 sm:py-4 flex flex-col items-center justify-between gap-2'
              : 'relative z-10 w-full h-full max-w-[920px] mx-auto px-8 py-6 flex flex-row items-center justify-center gap-8'
          }
        >
          {/* Portrait Mobile & Tablet Header HUD (never overlaps the board) */}
          {layout.isTouchLayout && (
            <header className="w-full max-w-[440px] shrink-0 rounded-[20px] bg-[#EDE5FA]/95 border border-[#D4C2F4] shadow-[0_8px_24px_-8px_rgba(122,95,176,0.2)] px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-1.5 min-w-0">
                  <h1 className="font-display text-lg font-bold text-[#3B2D54] tracking-tight whitespace-nowrap">
                    Pastel Tetris
                  </h1>
                  <span
                    className="text-xs font-bold text-[#6F5C92] whitespace-nowrap"
                    data-testid="current-difficulty"
                  >
                    · {difficultyLabel}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/85 border border-[#D4C2F4] text-[#4C396E] active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6AE2]"
                  >
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>

                  <button
                    type="button"
                    onClick={togglePause}
                    disabled={status === 'READY' || status === 'GAME_OVER'}
                    aria-label={status === 'PAUSED' ? 'Resume game' : 'Pause game'}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/85 border border-[#D4C2F4] text-[#4C396E] disabled:opacity-45 active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6AE2]"
                  >
                    {status === 'PAUSED' ? (
                      <Play className="w-4 h-4 fill-current" />
                    ) : (
                      <Pause className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={restartGame}
                    aria-label="Restart game"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#8F6AE2] border border-[#7D57D4] text-white active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E3AA8]"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mt-1.5 pt-1.5 border-t border-[#DCD0F6] flex items-center justify-between gap-2">
                <div className="grid grid-cols-3 gap-2 flex-1 min-w-0">
                  <div>
                    <div className="text-[11px] font-bold text-[#746196]">Score</div>
                    <div className="font-display text-sm font-bold text-[#3B2D54] tabular-nums leading-tight truncate">
                      {score.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-[#746196]">Best</div>
                    <div className="font-display text-sm font-bold text-[#3B2D54] tabular-nums leading-tight truncate">
                      {bestScore.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-[#746196]">Lv · Lines</div>
                    <div className="font-display text-sm font-bold text-[#3B2D54] tabular-nums leading-tight">
                      {level} · {lines}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pl-2 border-l border-[#DCD0F6] shrink-0">
                  <div className="text-center">
                    <div className="text-[10px] font-bold text-[#746196] leading-none mb-0.5">
                      Hold
                    </div>
                    <div className="w-[50px] h-[36px] rounded-lg bg-[#FCF8FF] border border-[#DCCCF7] flex items-center justify-center">
                      <NextPiecePreview
                        nextType={heldType}
                        mini
                        dimmed={hasHeldThisTurn}
                        label="Held piece"
                      />
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-[10px] font-bold text-[#746196] leading-none mb-0.5">
                      Next
                    </div>
                    <div className="w-[50px] h-[36px] rounded-lg bg-[#FCF8FF] border border-[#DCCCF7] flex items-center justify-center">
                      <NextPiecePreview nextType={nextType} mini />
                    </div>
                  </div>
                </div>
              </div>
            </header>
          )}

          {/* Left / Center: Playfield Canvas */}
          <GameBoard
            board={board}
            activePiece={activePiece}
            ghostY={ghostY}
            lineClearEffect={lineClearEffect}
            status={status}
            difficulty={difficulty}
            score={score}
            bestScore={bestScore}
            isNewBest={isNewBest}
            rankings={rankings}
            lastRankEntryId={lastRankEntryId}
            isTouchLayout={layout.isTouchLayout}
            onSelectDifficulty={selectDifficulty}
            onStart={startGame}
            onResume={togglePause}
            onRestart={restartGame}
          />

          {/* Right Column (Pure PC Desktop): Lavender & Light Purple Info Panel */}
          {!layout.isTouchLayout && (
            <aside className="flex flex-col w-[295px] lg:w-[315px] shrink-0 rounded-[26px] bg-[#EDE5FA]/95 border-2 border-[#D4C2F4] shadow-[0_16px_38px_-10px_rgba(122,95,176,0.22)] p-5 gap-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#3B2D54] tracking-tight leading-none">
                    Pastel Tetris
                  </h1>
                  <p
                    className="mt-1 text-xs font-bold text-[#725F96]"
                    data-testid="current-difficulty"
                  >
                    10 × 20 · {difficultyLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                  title={muted ? 'Unmute sound' : 'Mute sound'}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-2xl bg-[#F8F4FE] hover:bg-white border border-[#D4C2F4] text-[#4C396E] shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6AE2]"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>

              {/* Hold & Next Block Previews */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-[#F7F2FE] border border-[#DCCCF7] px-3 py-2.5">
                  <div className="text-xs font-bold text-[#6E5B91] mb-1.5">Hold</div>
                  <div className="h-[78px] rounded-xl bg-[#FCF8FF] border border-[#E5D9FA] flex items-center justify-center">
                    <NextPiecePreview
                      nextType={heldType}
                      compact
                      dimmed={hasHeldThisTurn}
                      label="Held piece"
                    />
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F7F2FE] border border-[#DCCCF7] px-3 py-2.5">
                  <div className="text-xs font-bold text-[#6E5B91] mb-1.5">Next Block</div>
                  <div className="h-[78px] rounded-xl bg-[#FCF8FF] border border-[#E5D9FA] flex items-center justify-center">
                    <NextPiecePreview nextType={nextType} compact />
                  </div>
                </div>
              </div>

              {/* Score, Best Score, Level, Lines & Difficulty */}
              <div className="rounded-2xl bg-[#F7F2FE] border border-[#DCCCF7] px-4 py-3.5 space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-bold text-[#6E5B91]">Score</span>
                  <span className="font-display text-2xl font-bold text-[#3B2D54] tabular-nums">
                    {score.toLocaleString()}
                  </span>
                </div>

                <div className="h-px bg-[#E3D6FA]" />

                <div className="flex items-baseline justify-between">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#6E5B91]">
                    <Trophy className="w-3.5 h-3.5 text-[#D29524]" />
                    Best Score
                  </span>
                  <span className="font-display text-xl font-bold text-[#3B2D54] tabular-nums">
                    {bestScore.toLocaleString()}
                  </span>
                </div>

                <div className="h-px bg-[#E3D6FA]" />

                <div className="grid grid-cols-3 gap-2 pt-0.5">
                  <div>
                    <div className="text-xs font-bold text-[#746196]">Level</div>
                    <div className="font-display text-lg font-bold text-[#3B2D54] tabular-nums">
                      {level}
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-xs font-bold text-[#746196]">Lines</div>
                    <div className="font-display text-lg font-bold text-[#3B2D54] tabular-nums">
                      {lines}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-bold text-[#746196]">Difficulty</div>
                    <div className="font-display text-base font-bold text-[#3B2D54]">
                      {difficultyLabel}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={status === 'READY' ? startGame : togglePause}
                  disabled={status === 'GAME_OVER'}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-[#F8F4FE] hover:bg-white text-[#453366] border border-[#D4C2F4] font-display font-semibold text-sm shadow-[0_4px_0_#D4C2F4] active:translate-y-[1px] active:shadow-[0_2px_0_#D4C2F4] transition-all duration-100 whitespace-nowrap disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6AE2]"
                >
                  {status === 'PAUSED' || status === 'READY' ? (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      {status === 'READY' ? 'Start' : 'Resume'}
                    </>
                  ) : (
                    <>
                      <Pause className="w-4 h-4" />
                      Pause
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={restartGame}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-[#8F6AE2] hover:bg-[#7D57D4] text-white border border-[#7A55D0] font-display font-semibold text-sm shadow-[0_4px_0_#6B47BD] active:translate-y-[1px] active:shadow-[0_2px_0_#6B47BD] transition-all duration-100 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E3AA8]"
                >
                  <RotateCcw className="w-4 h-4" />
                  Restart
                </button>
              </div>

              {/* Clean Keyboard Controls Guide */}
              <div className="pt-1 border-t border-[#DCD0F6]">
                <div className="text-xs font-bold text-[#6E5B91] mb-2">Controls</div>
                <div className="grid grid-cols-2 gap-y-1.5 gap-x-3 text-xs font-semibold text-[#5A487A]">
                  <div className="flex items-center justify-between">
                    <span>Move</span>
                    <span className="font-bold text-[#3B2D54]">← →</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Rotate</span>
                    <span className="font-bold text-[#3B2D54]">↑</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Soft Drop</span>
                    <span className="font-bold text-[#3B2D54]">↓</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Hard Drop</span>
                    <span className="font-bold text-[#3B2D54]">Space</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Hold</span>
                    <span className="font-bold text-[#3B2D54]">C / Shift</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Pause · Reset</span>
                    <span className="font-bold text-[#3B2D54]">P · R</span>
                  </div>
                </div>
              </div>
            </aside>
          )}

          {/* Portrait Smartphone & Tablet Touch Controls (always below the board, never overlapping) */}
          {layout.isTouchLayout && (
            <TouchControls
              disabled={controlsDisabled}
              holdUsedThisTurn={hasHeldThisTurn}
              onMoveLeft={() => moveHorizontal(-1)}
              onMoveRight={() => moveHorizontal(1)}
              onRotate={rotatePiece}
              onSoftDrop={softDrop}
              onHardDrop={hardDrop}
              onHold={holdPiece}
            />
          )}
        </main>
      )}
    </div>
  );
}
