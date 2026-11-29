import React, { useEffect, useRef } from 'react';
import { renderNextPieceCanvas } from '../game/renderer';
import { TetrominoType } from '../game/types';

interface NextPiecePreviewProps {
  nextType: TetrominoType | null;
  compact?: boolean;
  mini?: boolean;
  dimmed?: boolean;
  label?: string;
}

export const NextPiecePreview: React.FC<NextPiecePreviewProps> = ({
  nextType,
  compact = false,
  mini = false,
  dimmed = false,
  label = 'Next piece',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = mini ? 48 : compact ? 64 : 112;
    const height = mini ? 34 : compact ? 44 : 76;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderNextPieceCanvas(ctx, width, height, nextType);
  }, [nextType, compact, mini]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={nextType ? `${label}: ${nextType}` : `${label} empty`}
      className={`block mx-auto transition-opacity duration-150 ${dimmed ? 'opacity-45' : 'opacity-100'}`}
    />
  );
};
