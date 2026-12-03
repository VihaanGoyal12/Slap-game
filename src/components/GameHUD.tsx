import React from 'react';
import { gameConfig } from '../config/gameConfig';
import { SoundToggle } from './SoundToggle';

interface GameHUDProps {
  score: number;
  remainingSeconds: number;
  level: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackHome: () => void;
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  score,
  remainingSeconds,
  level,
  soundEnabled,
  onToggleSound,
  onBackHome,
}) => {
  const isProminent =
    remainingSeconds <= gameConfig.TIMER_WARNINGS.prominentUnderSeconds &&
    remainingSeconds > gameConfig.TIMER_WARNINGS.urgentUnderSeconds;
  const isUrgent =
    remainingSeconds <= gameConfig.TIMER_WARNINGS.urgentUnderSeconds &&
    remainingSeconds > 0;

  return (
    <header className="game-hud">
      <div className="game-hud__brand">
        <button
          type="button"
          className="hud-back-btn"
          onClick={onBackHome}
          aria-label="Back to home screen"
          title="Exit to Home"
        >
          ←
        </button>
        <span className="game-hud__title">{gameConfig.APP_NAME}</span>
      </div>

      <div className="game-hud__stats">
        <div className="hud-stat hud-stat--score" data-testid="hud-score">
          <span className="hud-stat__label">BLASTS</span>
          <span className="hud-stat__value">{score}</span>
        </div>

        <div
          className={`hud-stat hud-stat--timer ${
            isUrgent
              ? 'hud-stat--urgent'
              : isProminent
              ? 'hud-stat--prominent'
              : ''
          }`}
          data-testid="hud-timer"
        >
          <span className="hud-stat__label">TIME</span>
          <span className="hud-stat__value">{formatClock(remainingSeconds)}</span>
        </div>

        <div className="hud-stat hud-stat--level" data-testid="hud-level">
          <span className="hud-stat__label">LEVEL</span>
          <span className="hud-stat__value">
            {level}/{gameConfig.MAX_LEVEL}
          </span>
        </div>
      </div>

      <div className="game-hud__actions">
        <SoundToggle enabled={soundEnabled} onToggle={onToggleSound} compact />
      </div>
    </header>
  );
};
