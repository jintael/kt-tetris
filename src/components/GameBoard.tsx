import React, { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Trophy } from 'lucide-react';
import { BOARD_COLS, BOARD_ROWS } from '../game/constants';
import { renderBoardCanvas } from '../game/renderer';
import { ActivePiece, Board, GameStatus, LineClearEffect } from '../game/types';

interface GameBoardProps {
  board: Board;
  activePiece: ActivePiece | null;
  ghostY: number | null;
  lineClearEffect: LineClearEffect | null;
  status: GameStatus;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  isTouchLayout: boolean;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
}

export const GameBoard: React.FC<GameBoardProps> = ({
  board,
  activePiece,
  ghostY,
  lineClearEffect,
  status,
  score,
  bestScore,
  isNewBest,
  isTouchLayout,
  onStart,
  onResume,
  onRestart,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [boardSize, setBoardSize] = useState<{ width: number; height: number }>({
    width: 300,
    height: 600,
  });

  // Dynamically fit 10x20 grid to available container space without clipping or overlapping controls
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      // Account for inner frame padding + border (18px total horizontal, 18px total vertical)
      const availW = Math.max(100, rect.width - 18);
      const availH = Math.max(200, rect.height - 18);

      const cellSize = Math.max(
        10,
        Math.min(34, Math.floor(Math.min(availW / BOARD_COLS, availH / BOARD_ROWS)))
      );

      setBoardSize({
        width: cellSize * BOARD_COLS,
        height: cellSize * BOARD_ROWS,
      });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    window.addEventListener('resize', updateSize);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [isTouchLayout]);

  // Render canvas whenever game state changes or during line-clear flash animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { width, height } = boardSize;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number | null = null;

    const drawFrame = (timestamp: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderBoardCanvas(
        ctx,
        width,
        height,
        board,
        activePiece,
        ghostY,
        lineClearEffect,
        timestamp
      );

      if (lineClearEffect) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(performance.now());

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [board, activePiece, ghostY, lineClearEffect, boardSize]);

  return (
    <div
      ref={containerRef}
      className={
        isTouchLayout
          ? 'relative flex-1 min-h-0 w-full flex items-center justify-center'
          : 'relative flex-1 min-h-0 w-full flex items-center justify-center md:flex-initial md:w-auto md:h-[min(74vh,690px)] md:aspect-[1/2]'
      }
    >
      <div
        className="relative rounded-[26px] p-2 bg-[#E9DDFB] border-2 border-[#D2BEF5] shadow-[0_16px_38px_-10px_rgba(122,95,176,0.25)]"
      >
        <div className="relative rounded-[18px] overflow-hidden border border-[#DCCCF7] bg-[#FCF8FF]">
          <canvas
            ref={canvasRef}
            aria-label="Pastel Tetris playfield"
            className="block"
          />

          {status === 'READY' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center bg-[#F6F0FD]/88 backdrop-blur-[3px]">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2D54] tracking-tight">
                Pastel Tetris
              </h2>
              <p className="mt-2 text-sm font-semibold text-[#645184] max-w-[220px] leading-relaxed">
                Stack pastel blocks, clear rows, and chase a new best score.
              </p>
              <button
                type="button"
                onClick={onStart}
                className="mt-5 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#8F6AE2] hover:bg-[#7D57D4] active:translate-y-[1px] text-white font-display font-semibold text-base shadow-[0_6px_0_#6B47BD] transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E3AA8]"
              >
                <Play className="w-4 h-4 fill-current" />
                Start Game
              </button>
              <p className="mt-4 text-xs font-semibold text-[#7A679B]">
                Press Space or tap Start
              </p>
            </div>
          )}

          {status === 'PAUSED' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center bg-[#F6F0FD]/88 backdrop-blur-[3px]">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2D54]">
                Paused
              </h2>
              <p className="mt-1.5 text-sm font-semibold text-[#645184]">
                Take a breather · Press P to resume
              </p>
              <div className="mt-5 flex flex-col gap-3 w-full max-w-[190px]">
                <button
                  type="button"
                  onClick={onResume}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#8F6AE2] hover:bg-[#7D57D4] text-white font-display font-semibold text-base shadow-[0_5px_0_#6B47BD] active:translate-y-[1px] transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E3AA8]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Resume
                </button>
                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-white hover:bg-[#FAF6FF] text-[#4A3869] border border-[#D4C2F4] font-display font-semibold text-base shadow-[0_4px_0_#D4C2F4] active:translate-y-[1px] transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6AE2]"
                >
                  <RotateCcw className="w-4 h-4" />
                  Restart
                </button>
              </div>
            </div>
          )}

          {status === 'GAME_OVER' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center bg-[#F6F0FD]/92 backdrop-blur-[4px]">
              {isNewBest && (
                <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#8A5A12]">
                  <Trophy className="w-4 h-4 text-[#D99B26]" />
                  <span>New Best Score!</span>
                </div>
              )}
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2D54]">
                Game Over
              </h2>
              <div className="mt-3 w-full max-w-[200px] rounded-2xl bg-white/85 border border-[#DFCFF8] px-4 py-3">
                <div className="text-xs font-bold text-[#7A679B]">Final Score</div>
                <div className="font-display text-2xl font-bold text-[#3B2D54] tabular-nums mt-0.5">
                  {score.toLocaleString()}
                </div>
                <div className="mt-1.5 pt-1.5 border-t border-[#ECE2FC] flex items-center justify-between text-xs font-bold text-[#6B578F]">
                  <span>Best</span>
                  <span className="tabular-nums">{bestScore.toLocaleString()}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onRestart}
                className="mt-5 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#8F6AE2] hover:bg-[#7D57D4] text-white font-display font-semibold text-base shadow-[0_6px_0_#6B47BD] active:translate-y-[1px] transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E3AA8]"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
