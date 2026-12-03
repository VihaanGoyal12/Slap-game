import React from 'react';
import { gameConfig } from '../config/gameConfig';
import { SoundToggle } from './SoundToggle';
import { TargetAvatar } from './TargetAvatar';

interface HomeScreenProps {
  playerName: string | null;
  personalBest: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onStartGame: () => void;
  onOpenLeaderboard: () => void;
  onEditName: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  playerName,
  personalBest,
  soundEnabled,
  onToggleSound,
  onStartGame,
  onOpenLeaderboard,
  onEditName,
}) => {
  return (
    <main className="screen home-screen">
      <div className="home-topbar">
        <button
          type="button"
          className="player-chip"
          onClick={onEditName}
          title="Change player name"
          data-testid="edit-name-btn"
        >
          <span className="player-chip__dot" aria-hidden="true" />
          <span className="player-chip__name">
            {playerName ? playerName : 'Set Player Name'}
          </span>
          <span className="player-chip__edit">Edit</span>
        </button>

        <SoundToggle enabled={soundEnabled} onToggle={onToggleSound} />
      </div>

      <section className="home-hero">
        <h1 className="app-title">{gameConfig.APP_NAME}</h1>
        <p className="app-subtitle">{gameConfig.SUBTITLE}</p>

        <div className="home-target-showcase">
          <div className="home-target-glow" aria-hidden="true" />
          <div className="home-target-float">
            <TargetAvatar size={184} />
          </div>
        </div>

        <div className="home-badges" aria-label="Game details">
          <span className="info-pill">
            <strong>{gameConfig.GAME_DURATION}s</strong> Timer
          </span>
          <span className="info-pill">
            <strong>{gameConfig.MAX_LEVEL}</strong> Levels
          </span>
          {personalBest > 0 && (
            <span className="info-pill info-pill--best">
              Best: <strong>{personalBest}</strong>
            </span>
          )}
        </div>

        <div className="home-cta-group">
          <button
            type="button"
            className="btn btn--primary btn--xl"
            onClick={onStartGame}
            data-testid="start-game-btn"
          >
            Start Game
          </button>

          <button
            type="button"
            className="btn btn--secondary"
            onClick={onOpenLeaderboard}
            data-testid="open-leaderboard-btn"
          >
            Leaderboard
          </button>
        </div>

        <p className="home-instructions">
          Tap or click the falling targets as they rain down! Rain gets faster and
          targets shrink as you unlock all {gameConfig.MAX_LEVEL} levels.
        </p>
      </section>
    </main>
  );
};
