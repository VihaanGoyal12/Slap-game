import React from 'react';

interface ComboIndicatorProps {
  combo: number;
  x: number;
  y: number;
  targetSize: number;
  arenaWidth: number;
}

export const ComboIndicator: React.FC<ComboIndicatorProps> = ({
  combo,
  x,
  y,
  targetSize,
  arenaWidth,
}) => {
  if (combo <= 0) return null;

  const isHot = combo >= 10;
  const isWarm = combo >= 5 && combo < 10;

  // Keep badge clamped horizontally inside the arena and slightly above the target
  const clampedX = Math.max(70, Math.min(arenaWidth - 70, x));
  const topY = Math.max(14, y - targetSize / 2 - 42);

  return (
    <div
      key={combo}
      className={`combo-pill ${isHot ? 'combo-pill--hot' : isWarm ? 'combo-pill--warm' : ''}`}
      style={{
        left: clampedX,
        top: topY,
      }}
      aria-live="off"
    >
      <span className="combo-pill__count">{combo}x</span>
      {combo >= 2 && <span className="combo-pill__text">COMBO</span>}
    </div>
  );
};
