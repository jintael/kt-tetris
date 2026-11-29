import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, RotateCw } from 'lucide-react';

interface TouchControlsProps {
  disabled: boolean;
  holdUsedThisTurn: boolean;
  compactLandscape?: boolean;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onRotate: () => void;
  onSoftDrop: () => void;
  onHardDrop: () => void;
  onHold: () => void;
}

interface MultiTouchActionConfig {
  onPress: () => void;
  disabled: boolean;
  repeat?: boolean;
  initialDelayMs?: number;
  repeatIntervalMs?: number;
}

function useMultiTouchButton({
  onPress,
  disabled,
  repeat = false,
  initialDelayMs = 155,
  repeatIntervalMs = 58,
}: MultiTouchActionConfig) {
  const activePointersRef = useRef<Set<number>>(new Set());
  const delayTimerRef = useRef<number | null>(null);
  const repeatIntervalRef = useRef<number | null>(null);
  const onPressRef = useRef(onPress);
  const [isPressed, setIsPressed] = useState(false);

  useEffect(() => {
    onPressRef.current = onPress;
  }, [onPress]);

  const stopAll = useCallback(() => {
    activePointersRef.current.clear();
    if (delayTimerRef.current !== null) {
      window.clearTimeout(delayTimerRef.current);
      delayTimerRef.current = null;
    }
    if (repeatIntervalRef.current !== null) {
      window.clearInterval(repeatIntervalRef.current);
      repeatIntervalRef.current = null;
    }
    setIsPressed(false);
  }, []);

  useEffect(() => {
    if (disabled) {
      stopAll();
    }
  }, [disabled, stopAll]);

  useEffect(() => {
    window.addEventListener('blur', stopAll);
    return () => {
      stopAll();
      window.removeEventListener('blur', stopAll);
    };
  }, [stopAll]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture
    }

    const wasEmpty = activePointersRef.current.size === 0;
    activePointersRef.current.add(e.pointerId);
    setIsPressed(true);

    if (!repeat) {
      onPressRef.current();
      return;
    }

    if (wasEmpty) {
      onPressRef.current();
      delayTimerRef.current = window.setTimeout(() => {
        repeatIntervalRef.current = window.setInterval(() => {
          onPressRef.current();
        }, repeatIntervalMs);
      }, initialDelayMs);
    }
  };

  const releasePointer = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size === 0) {
      stopAll();
    }
  };

  return {
    isPressed,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerUp: releasePointer,
      onPointerCancel: releasePointer,
      onLostPointerCapture: releasePointer,
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    },
  };
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  disabled,
  holdUsedThisTurn,
  compactLandscape = false,
  onMoveLeft,
  onMoveRight,
  onRotate,
  onSoftDrop,
  onHardDrop,
  onHold,
}) => {
  const leftBtn = useMultiTouchButton({
    onPress: onMoveLeft,
    disabled,
    repeat: true,
    initialDelayMs: 155,
    repeatIntervalMs: 58,
  });

  const rightBtn = useMultiTouchButton({
    onPress: onMoveRight,
    disabled,
    repeat: true,
    initialDelayMs: 155,
    repeatIntervalMs: 58,
  });

  const downBtn = useMultiTouchButton({
    onPress: onSoftDrop,
    disabled,
    repeat: true,
    initialDelayMs: 115,
    repeatIntervalMs: 46,
  });

  const rotateBtn = useMultiTouchButton({
    onPress: onRotate,
    disabled,
    repeat: false,
  });

  const dropBtn = useMultiTouchButton({
    onPress: onHardDrop,
    disabled,
    repeat: false,
  });

  const holdBtn = useMultiTouchButton({
    onPress: onHold,
    disabled: disabled || holdUsedThisTurn,
    repeat: false,
  });

  const heightClass = compactLandscape ? 'h-11' : 'h-[52px] sm:h-14';

  const makeBtnClass = (
    pressed: boolean,
    restingStyle: string,
    pressedShadow: string,
    isDisabled = disabled
  ) =>
    [
      'flex items-center justify-center gap-1.5 rounded-2xl border-2 font-display font-bold select-none touch-none transition-all duration-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8D68D9]',
      heightClass,
      restingStyle,
      isDisabled ? 'opacity-45 pointer-events-none' : 'cursor-pointer',
      pressed && !isDisabled ? `translate-y-[3px] scale-[0.97] ${pressedShadow}` : '',
    ].join(' ');

  if (compactLandscape) {
    return (
      <div
        className="w-full max-w-[520px] mx-auto pt-1 pb-0.5 px-1 shrink-0 touch-none select-none"
        aria-label="Touch controls"
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className="grid grid-cols-6 gap-2">
          <button
            type="button"
            disabled={disabled}
            aria-label="Move Left"
            data-pressed={leftBtn.isPressed}
            className={makeBtnClass(
              leftBtn.isPressed,
              'bg-[#EDE5FA] border-[#C9B4F0] text-[#3F2E61] shadow-[0_4px_0_#C2ACEB]',
              'shadow-[0_1px_0_#C2ACEB] bg-[#E3D7F8]'
            )}
            {...leftBtn.handlers}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            disabled={disabled}
            aria-label="Soft Drop"
            data-pressed={downBtn.isPressed}
            className={makeBtnClass(
              downBtn.isPressed,
              'bg-[#DEF4FC] border-[#9CD8EE] text-[#225870] shadow-[0_4px_0_#88C8E0]',
              'shadow-[0_1px_0_#88C8E0] bg-[#CEECFA]'
            )}
            {...downBtn.handlers}
          >
            <ArrowDown className="w-5 h-5" />
          </button>

          <button
            type="button"
            disabled={disabled}
            aria-label="Move Right"
            data-pressed={rightBtn.isPressed}
            className={makeBtnClass(
              rightBtn.isPressed,
              'bg-[#EDE5FA] border-[#C9B4F0] text-[#3F2E61] shadow-[0_4px_0_#C2ACEB]',
              'shadow-[0_1px_0_#C2ACEB] bg-[#E3D7F8]'
            )}
            {...rightBtn.handlers}
          >
            <ArrowRight className="w-5 h-5" />
          </button>

          <button
            type="button"
            disabled={disabled || holdUsedThisTurn}
            aria-label="Hold Block"
            data-pressed={holdBtn.isPressed}
            className={makeBtnClass(
              holdBtn.isPressed,
              'bg-[#FFE6EC] border-[#F4B4C2] text-[#7A3043] text-xs shadow-[0_4px_0_#E69CAE]',
              'shadow-[0_1px_0_#E69CAE] bg-[#FFD7E0]',
              disabled || holdUsedThisTurn
            )}
            {...holdBtn.handlers}
          >
            HOLD
          </button>

          <button
            type="button"
            disabled={disabled}
            aria-label="Rotate"
            data-pressed={rotateBtn.isPressed}
            className={makeBtnClass(
              rotateBtn.isPressed,
              'bg-[#DCF8EA] border-[#96DFBC] text-[#1F593D] shadow-[0_4px_0_#7FD0AA]',
              'shadow-[0_1px_0_#7FD0AA] bg-[#CBEFD9]'
            )}
            {...rotateBtn.handlers}
          >
            <RotateCw className="w-5 h-5" />
          </button>

          <button
            type="button"
            disabled={disabled}
            aria-label="Hard Drop"
            data-pressed={dropBtn.isPressed}
            className={makeBtnClass(
              dropBtn.isPressed,
              'bg-[#9770E4] border-[#7B55C8] text-white text-xs shadow-[0_4px_0_#6B47BD]',
              'shadow-[0_1px_0_#6B47BD] bg-[#865FD6]'
            )}
            {...dropBtn.handlers}
          >
            DROP
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="w-full max-w-[440px] mx-auto pt-1.5 pb-1 px-1 shrink-0 touch-none select-none"
      aria-label="Touch controls"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="space-y-2.5">
        {/* Top Row: Action Controls (HOLD, Rotate, DROP) */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <button
            type="button"
            disabled={disabled || holdUsedThisTurn}
            aria-label="Hold Block"
            data-pressed={holdBtn.isPressed}
            className={makeBtnClass(
              holdBtn.isPressed,
              'bg-[#FFE6EC] border-[#F4B4C2] text-[#7A3043] text-sm sm:text-base shadow-[0_4px_0_#E69CAE]',
              'shadow-[0_1px_0_#E69CAE] bg-[#FFD7E0]',
              disabled || holdUsedThisTurn
            )}
            {...holdBtn.handlers}
          >
            HOLD
          </button>

          <button
            type="button"
            disabled={disabled}
            aria-label="Rotate"
            data-pressed={rotateBtn.isPressed}
            className={makeBtnClass(
              rotateBtn.isPressed,
              'bg-[#DCF8EA] border-[#96DFBC] text-[#1F593D] text-sm sm:text-base shadow-[0_4px_0_#7FD0AA]',
              'shadow-[0_1px_0_#7FD0AA] bg-[#CBEFD9]'
            )}
            {...rotateBtn.handlers}
          >
            <RotateCw className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          <button
            type="button"
            disabled={disabled}
            aria-label="Hard Drop"
            data-pressed={dropBtn.isPressed}
            className={makeBtnClass(
              dropBtn.isPressed,
              'bg-[#9770E4] border-[#7B55C8] text-white text-sm sm:text-base shadow-[0_4px_0_#6B47BD]',
              'shadow-[0_1px_0_#6B47BD] bg-[#865FD6]'
            )}
            {...dropBtn.handlers}
          >
            DROP
          </button>
        </div>

        {/* Bottom Row: Directional Controls (Left, Down, Right) */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <button
            type="button"
            disabled={disabled}
            aria-label="Move Left"
            data-pressed={leftBtn.isPressed}
            className={makeBtnClass(
              leftBtn.isPressed,
              'bg-[#EDE5FA] border-[#C9B4F0] text-[#3F2E61] shadow-[0_4px_0_#C2ACEB]',
              'shadow-[0_1px_0_#C2ACEB] bg-[#E3D7F8]'
            )}
            {...leftBtn.handlers}
          >
            <ArrowLeft className="w-6 h-6" />
          </button>

          <button
            type="button"
            disabled={disabled}
            aria-label="Soft Drop"
            data-pressed={downBtn.isPressed}
            className={makeBtnClass(
              downBtn.isPressed,
              'bg-[#DEF4FC] border-[#9CD8EE] text-[#225870] shadow-[0_4px_0_#88C8E0]',
              'shadow-[0_1px_0_#88C8E0] bg-[#CEECFA]'
            )}
            {...downBtn.handlers}
          >
            <ArrowDown className="w-6 h-6" />
          </button>

          <button
            type="button"
            disabled={disabled}
            aria-label="Move Right"
            data-pressed={rightBtn.isPressed}
            className={makeBtnClass(
              rightBtn.isPressed,
              'bg-[#EDE5FA] border-[#C9B4F0] text-[#3F2E61] shadow-[0_4px_0_#C2ACEB]',
              'shadow-[0_1px_0_#C2ACEB] bg-[#E3D7F8]'
            )}
            {...rightBtn.handlers}
          >
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};
