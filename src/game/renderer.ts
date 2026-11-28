import { BLOCK_PALETTES, BOARD_COLS, BOARD_ROWS, TETROMINO_SHAPES } from './constants';
import { ActivePiece, Board, LineClearEffect, TetrominoType } from './types';

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function drawGlossyBlock(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  size: number,
  type: TetrominoType,
  alpha = 1
) {
  const palette = BLOCK_PALETTES[type];
  const pad = Math.max(1, size * 0.045);
  const bx = px + pad;
  const by = py + pad;
  const bw = size - pad * 2;
  const bh = size - pad * 2;
  const radius = Math.max(4, bw * 0.22);

  ctx.save();
  ctx.globalAlpha = alpha;

  // Soft outer drop shadow for depth
  ctx.fillStyle = 'rgba(72, 52, 108, 0.12)';
  drawRoundedRectPath(ctx, bx, by + Math.max(1, size * 0.05), bw, bh, radius);
  ctx.fill();

  // Main base gradient fill
  const grad = ctx.createLinearGradient(bx, by, bx, by + bh);
  grad.addColorStop(0, palette.topLight);
  grad.addColorStop(0.28, palette.base);
  grad.addColorStop(1, palette.bottomShadow);

  drawRoundedRectPath(ctx, bx, by, bw, bh, radius);
  ctx.fillStyle = grad;
  ctx.fill();

  // Crisp inner bevel border
  ctx.lineWidth = Math.max(1, size * 0.04);
  ctx.strokeStyle = palette.outline;
  ctx.stroke();

  // Bottom-right subtle inner bevel rim
  ctx.save();
  drawRoundedRectPath(ctx, bx, by, bw, bh, radius);
  ctx.clip();

  ctx.fillStyle = palette.sideShade;
  ctx.globalAlpha = alpha * 0.45;
  ctx.fillRect(bx, by + bh * 0.78, bw, bh * 0.25);

  // Top glossy specular shine
  const shineGrad = ctx.createLinearGradient(bx, by, bx, by + bh * 0.52);
  shineGrad.addColorStop(0, 'rgba(255, 255, 255, 0.78)');
  shineGrad.addColorStop(1, 'rgba(255, 255, 255, 0.05)');
  ctx.globalAlpha = alpha;
  drawRoundedRectPath(
    ctx,
    bx + bw * 0.1,
    by + bh * 0.08,
    bw * 0.8,
    bh * 0.36,
    Math.max(2, radius * 0.65)
  );
  ctx.fillStyle = shineGrad;
  ctx.fill();

  // Cute tiny specular sparkle dot in upper-left corner
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(bx + bw * 0.24, by + bh * 0.24, Math.max(1.2, bw * 0.075), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

function drawGhostBlock(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  size: number,
  type: TetrominoType
) {
  const palette = BLOCK_PALETTES[type];
  const pad = Math.max(1.5, size * 0.07);
  const bx = px + pad;
  const by = py + pad;
  const bw = size - pad * 2;
  const bh = size - pad * 2;
  const radius = Math.max(3, bw * 0.2);

  ctx.save();
  drawRoundedRectPath(ctx, bx, by, bw, bh, radius);
  ctx.fillStyle = palette.ghostFill;
  ctx.fill();
  ctx.lineWidth = Math.max(1.25, size * 0.055);
  ctx.setLineDash([Math.max(3, size * 0.14), Math.max(2, size * 0.1)]);
  ctx.strokeStyle = palette.ghostBorder;
  ctx.stroke();
  ctx.restore();
}

export function renderBoardCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  board: Board,
  activePiece: ActivePiece | null,
  ghostY: number | null,
  lineClearEffect: LineClearEffect | null,
  now: number
) {
  const cellSize = width / BOARD_COLS;

  // Background of playfield (soft creamy lavender tint)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#FCF8FF');
  bgGrad.addColorStop(1, '#F3EBFC');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle rounded grid dots/lines for clean visual alignment
  ctx.strokeStyle = 'rgba(155, 130, 200, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = 1; c < BOARD_COLS; c += 1) {
    const x = Math.round(c * cellSize) + 0.5;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let r = 1; r < BOARD_ROWS; r += 1) {
    const y = Math.round(r * cellSize) + 0.5;
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  // Draw locked blocks
  for (let r = 0; r < BOARD_ROWS; r += 1) {
    for (let c = 0; c < BOARD_COLS; c += 1) {
      const cell = board[r][c];
      if (!cell) continue;
      drawGlossyBlock(ctx, c * cellSize, r * cellSize, cellSize, cell, 1);
    }
  }

  // Draw ghost piece beneath active piece
  if (activePiece && ghostY !== null && ghostY >= activePiece.y) {
    for (let r = 0; r < activePiece.matrix.length; r += 1) {
      for (let c = 0; c < activePiece.matrix[r].length; c += 1) {
        if (!activePiece.matrix[r][c]) continue;
        const boardX = activePiece.x + c;
        const boardY = ghostY + r;
        if (boardY < 0 || boardY >= BOARD_ROWS) continue;
        drawGhostBlock(ctx, boardX * cellSize, boardY * cellSize, cellSize, activePiece.type);
      }
    }
  }

  // Draw active falling piece
  if (activePiece) {
    for (let r = 0; r < activePiece.matrix.length; r += 1) {
      for (let c = 0; c < activePiece.matrix[r].length; c += 1) {
        if (!activePiece.matrix[r][c]) continue;
        const boardX = activePiece.x + c;
        const boardY = activePiece.y + r;
        if (boardY < 0 || boardY >= BOARD_ROWS) continue;
        drawGlossyBlock(
          ctx,
          boardX * cellSize,
          boardY * cellSize,
          cellSize,
          activePiece.type,
          1
        );
      }
    }
  }

  // Line clear glow flash effect
  if (lineClearEffect) {
    const elapsed = now - lineClearEffect.startedAt;
    const progress = Math.min(1, Math.max(0, elapsed / lineClearEffect.duration));
    const pulse = Math.sin(progress * Math.PI);
    ctx.save();
    for (const row of lineClearEffect.rows) {
      const ry = row * cellSize;
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.85 * pulse).toFixed(3)})`;
      ctx.fillRect(0, ry, width, cellSize);
    }
    ctx.restore();
  }
}

export function renderNextPieceCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  type: TetrominoType | null
) {
  ctx.clearRect(0, 0, width, height);
  if (!type) return;

  const matrix = TETROMINO_SHAPES[type];
  let minR = matrix.length;
  let maxR = -1;
  let minC = matrix[0].length;
  let maxC = -1;

  for (let r = 0; r < matrix.length; r += 1) {
    for (let c = 0; c < matrix[r].length; c += 1) {
      if (matrix[r][c]) {
        minR = Math.min(minR, r);
        maxR = Math.max(maxR, r);
        minC = Math.min(minC, c);
        maxC = Math.max(maxC, c);
      }
    }
  }

  const shapeCols = maxC - minC + 1;
  const shapeRows = maxR - minR + 1;
  const maxDim = Math.max(shapeCols, shapeRows, 2);
  const padding = Math.min(width, height) * 0.14;
  const cellSize = Math.min(
    (width - padding * 2) / Math.max(shapeCols, 2.5),
    (height - padding * 2) / Math.max(shapeRows, 2),
    Math.min(width, height) / (maxDim + 0.7)
  );

  const totalW = shapeCols * cellSize;
  const totalH = shapeRows * cellSize;
  const startX = (width - totalW) / 2;
  const startY = (height - totalH) / 2;

  for (let r = minR; r <= maxR; r += 1) {
    for (let c = minC; c <= maxC; c += 1) {
      if (!matrix[r][c]) continue;
      const px = startX + (c - minC) * cellSize;
      const py = startY + (r - minR) * cellSize;
      drawGlossyBlock(ctx, px, py, cellSize, type, 1);
    }
  }
}
