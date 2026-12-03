import React from 'react';
import type { BlastBurst, RainDrop } from '../hooks/useGameLogic';
import { TargetAvatar } from './TargetAvatar';

interface TargetProps {
  drop: RainDrop;
  disabled: boolean;
  onRegisterElement: (id: number, el: HTMLDivElement | null) => void;
  onBlast: (dropId: number, clientX?: number, clientY?: number) => void;
}

export const Target: React.FC<TargetProps> = React.memo(
  ({ drop, disabled, onRegisterElement, onBlast }) => {
    const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
      if (disabled) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      onBlast(drop.id, e.clientX, e.clientY);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (disabled) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onBlast(drop.id);
      }
    };

    return (
      <div
        ref={(el) => onRegisterElement(drop.id, el)}
        className="target-positioner"
        style={{
          width: drop.size,
          height: drop.size,
          transform: `translate3d(${drop.x - drop.size / 2}px, ${drop.y - drop.size / 2}px, 0) rotate(${drop.spinDeg.toFixed(1)}deg)`,
        }}
      >
        <button
          type="button"
          className={`target-button ${disabled ? 'target-button--disabled' : ''}`}
          onPointerDown={handlePointerDown}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          aria-label="Tap falling target to slap"
          data-testid="game-target"
        >
          <TargetAvatar size={drop.size} />
        </button>
      </div>
    );
  }
);

interface BlastBurstViewProps {
  burst: BlastBurst;
}

export const BlastBurstView: React.FC<BlastBurstViewProps> = React.memo(({ burst }) => {
  const handSize = Math.round(burst.size * 0.96);

  return (
    <>
      <div
        className="blast-burst"
        style={{
          width: burst.size,
          height: burst.size,
          left: burst.x,
          top: burst.y,
          ['--slap-dir' as string]: String(burst.slapDir),
        }}
        aria-hidden="true"
      >
        <div
          className={`blast-burst__avatar ${
            burst.slapDir === 1 ? 'blast-burst__avatar--left' : 'blast-burst__avatar--right'
          }`}
        >
          <TargetAvatar size={burst.size} />
        </div>

        <span className="target-shockwave" />
        <span className="target-spark target-spark--1" />
        <span className="target-spark target-spark--2" />
        <span className="target-spark target-spark--3" />
        <span className="target-spark target-spark--4" />
        <span className="target-spark target-spark--5" />
        <span className="target-spark target-spark--6" />

        <div
          className={`slap-hand ${burst.slapDir === 1 ? 'slap-hand--from-right' : 'slap-hand--from-left'}`}
          style={{ width: handSize, height: handSize }}
        >
          <svg viewBox="0 0 120 120" className="slap-hand__svg" aria-hidden="true">
            {/* Motion speed lines */}
            <path
              d="M95 26 L114 18 M99 44 L118 40 M96 63 L115 65"
              stroke="#FF6B6B"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {/* Open-palm cartoon slapping hand */}
            <path
              d="M44 102 C35 99 30 90 29 77 L27 56 C27 50 35 49 37 55 L40 67 L38 28 C38 22 47 21 48 28 L52 57 L54 19 C54 13 63 13 64 20 L65 56 L70 23 C71 17 80 18 79 25 L76 60 L85 45 C89 39 97 44 93 51 L81 76 C78 88 73 99 62 103 C55 105 49 104 44 102 Z"
              fill="#FFD3B6"
              stroke="#2D2638"
              strokeWidth="4.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {/* Palm & knuckle detail */}
            <path
              d="M44 74 C52 70 64 71 71 76"
              fill="none"
              stroke="#E59876"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              d="M47 92 C54 94 61 93 66 89"
              fill="none"
              stroke="#E59876"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>

      <div
        className="floating-blast-word"
        style={{
          left: burst.x,
          top: burst.y,
          color: burst.color,
          ['--tilt' as string]: `${burst.angleDeg}deg`,
        }}
        aria-hidden="true"
      >
        {burst.word}
      </div>
    </>
  );
});
