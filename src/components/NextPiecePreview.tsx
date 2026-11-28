import React, { useEffect, useRef } from 'react';
import { renderNextPieceCanvas } from '../game/renderer';
import { TetrominoType } from '../game/types';

interface NextPiecePreviewProps {
  nextType: TetrominoType | null;
  compact?: boolean;
}

export const NextPiecePreview: React.FC<NextPiecePreviewProps> = ({
  nextType,
  compact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = compact ? 64 : 116;
    const height = compact ? 44 : 84;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderNextPieceCanvas(ctx, width, height, nextType);
  }, [nextType, compact]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={nextType ? `Next piece: ${nextType}` : 'Next piece preview'}
      className="block mx-auto"
    />
  );
};
