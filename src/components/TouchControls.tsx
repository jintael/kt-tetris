import React, { useEffect, useRef } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ChevronsDown, RotateCw } from 'lucide-react';

interface TouchControlsProps {
  disabled: boolean;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onRotate: () => void;
  onSoftDrop: () => void;
  onHardDrop: () => void;
}

function useHoldRepeat(callback: () => void, disabled: boolean, initialDelay = 160, repeatMs = 65) {
  const timerRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const stop = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    if (disabled) stop();
    return stop;
  }, [disabled]);

  const start = (e: React.PointerEvent) => {
    e.preventDefault();
    if (disabled) return;
    stop();
    callbackRef.current();
    timerRef.current = window.setTimeout(() => {
      intervalRef.current = window.setInterval(() => {
        callbackRef.current();
      }, repeatMs);
    }, initialDelay);
  };

  return {
    onPointerDown: start,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
  };
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  disabled,
  onMoveLeft,
  onMoveRight,
  onRotate,
  onSoftDrop,
  onHardDrop,
}) => {
  const leftHold = useHoldRepeat(onMoveLeft, disabled, 165, 65);
  const rightHold = useHoldRepeat(onMoveRight, disabled, 165, 65);
  const downHold = useHoldRepeat(onSoftDrop, disabled, 130, 52);

  const baseButtonClass =
    'flex items-center justify-center rounded-2xl border border-[#D4C2F4] bg-[#F4EEFD] text-[#453366] shadow-[0_4px_0_#D1BEF2] active:translate-y-[2px] active:shadow-[0_2px_0_#D1BEF2] transition-all duration-100 select-none touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8D68D9] disabled:opacity-50';

  return (
    <div
      className="w-full max-w-[380px] mx-auto pt-2 pb-1 px-2 md:hidden shrink-0"
      aria-label="Touch controls"
    >
      <div className="grid grid-cols-5 gap-2">
        <button
          type="button"
          disabled={disabled}
          aria-label="Move Left"
          className={`${baseButtonClass} h-12`}
          {...leftHold}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          disabled={disabled}
          aria-label="Soft Drop"
          className={`${baseButtonClass} h-12`}
          {...downHold}
        >
          <ArrowDown className="w-5 h-5" />
        </button>

        <button
          type="button"
          disabled={disabled}
          aria-label="Move Right"
          className={`${baseButtonClass} h-12`}
          {...rightHold}
        >
          <ArrowRight className="w-5 h-5" />
        </button>

        <button
          type="button"
          disabled={disabled}
          aria-label="Rotate"
          onPointerDown={(e) => {
            e.preventDefault();
            if (!disabled) onRotate();
          }}
          className={`${baseButtonClass} h-12 bg-[#EAE0FB]`}
        >
          <RotateCw className="w-5 h-5" />
        </button>

        <button
          type="button"
          disabled={disabled}
          aria-label="Hard Drop"
          onPointerDown={(e) => {
            e.preventDefault();
            if (!disabled) onHardDrop();
          }}
          className="flex items-center justify-center gap-1 h-12 rounded-2xl border border-[#8E68DA] bg-[#9B74E6] text-white shadow-[0_4px_0_#7952C7] active:translate-y-[2px] active:shadow-[0_2px_0_#7952C7] transition-all duration-100 select-none touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6944B5] disabled:opacity-50"
        >
          <ChevronsDown className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
