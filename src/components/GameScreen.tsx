import React, { useEffect, useRef } from 'react';
import { gameConfig } from '../config/gameConfig';
import type {
  ArenaBounds,
  BlastBurst,
  GamePhase,
  LevelUpBanner,
  RainDrop,
} from '../hooks/useGameLogic';
import { ComboIndicator } from './ComboIndicator';
import { GameHUD } from './GameHUD';
import { ProgressBar } from './ProgressBar';
import { BlastBurstView, Target } from './Target';

interface GameScreenProps {
  phase: GamePhase;
  countdownValue: number;
  remainingSeconds: number;
  score: number;
  level: number;
  combo: number;
  lastComboPos: { x: number; y: number; size: number };
  levelUpBanner: LevelUpBanner | null;
  arenaBounds: ArenaBounds;
  drops: RainDrop[];
  blastBursts: BlastBurst[];
  arenaShakeKey: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackHome: () => void;
  onRegisterDropElement: (id: number, el: HTMLDivElement | null) => void;
  onUpdateBounds: (bounds: ArenaBounds) => void;
  onBlastDrop: (
    dropId: number,
    clientX?: number,
    clientY?: number,
    arenaRect?: DOMRect | null
  ) => void;
}

export const GameScreen: React.FC<GameScreenProps> = ({
  phase,
  countdownValue,
  remainingSeconds,
  score,
  level,
  combo,
  lastComboPos,
  levelUpBanner,
  arenaBounds,
  drops,
  blastBursts,
  arenaShakeKey,
  soundEnabled,
  onToggleSound,
  onBackHome,
  onRegisterDropElement,
  onUpdateBounds,
  onBlastDrop,
}) => {
  const arenaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = arenaRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        onUpdateBounds({ width: rect.width, height: rect.height });
      }
    };

    measure();
    const observer = new ResizeObserver(() => measure());
    observer.observe(el);
    window.addEventListener('resize', measure);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [onUpdateBounds]);

  const isCountingDown = phase === 'countdown';
  const canTapTarget = phase === 'playing' && remainingSeconds > 0;
  const shakeClass =
    arenaShakeKey === 0
      ? ''
      : arenaShakeKey % 2 === 1
      ? 'game-arena--shake-a'
      : 'game-arena--shake-b';

  const handleDropBlast = (dropId: number, clientX?: number, clientY?: number) => {
    const rect = arenaRef.current?.getBoundingClientRect() ?? null;
    onBlastDrop(dropId, clientX, clientY, rect);
  };

  return (
    <main className="screen game-screen">
      <GameHUD
        score={score}
        remainingSeconds={remainingSeconds}
        level={level}
        soundEnabled={soundEnabled}
        onToggleSound={onToggleSound}
        onBackHome={onBackHome}
      />

      <section className="game-arena-wrapper">
        <div
          ref={arenaRef}
          className={`game-arena ${shakeClass}`}
          data-shake={arenaShakeKey}
          data-testid="game-arena"
        >
          {drops.map((drop) => (
            <Target
              key={drop.id}
              drop={drop}
              disabled={!canTapTarget}
              onRegisterElement={onRegisterDropElement}
              onBlast={handleDropBlast}
            />
          ))}

          {blastBursts.map((burst) => (
            <BlastBurstView key={burst.id} burst={burst} />
          ))}

          <ComboIndicator
            combo={combo}
            x={lastComboPos.x}
            y={lastComboPos.y}
            targetSize={lastComboPos.size}
            arenaWidth={arenaBounds.width}
          />

          {levelUpBanner && (
            <div
              key={levelUpBanner.key}
              className="level-up-banner"
              role="status"
              aria-live="polite"
              data-testid="level-up-banner"
            >
              <div className="level-up-banner__pill">
                <span className="level-up-banner__stars" aria-hidden="true">★</span>
                <span>LEVEL {levelUpBanner.level} UNLOCKED!</span>
                <span className="level-up-banner__stars" aria-hidden="true">★</span>
              </div>
              <span className="level-up-banner__sub">{levelUpBanner.levelName}</span>
            </div>
          )}

          {isCountingDown && (
            <div className="countdown-overlay" data-testid="countdown-overlay">
              <div key={countdownValue} className="countdown-number">
                {countdownValue > 0 ? countdownValue : 'GO!'}
              </div>
              <p className="countdown-caption">Targets are about to rain down!</p>
            </div>
          )}
        </div>
      </section>

      <footer className="game-footer">
        <ProgressBar score={score} level={level} />
        <p className="game-footer__hint">
          Blast targets as they rain down! Rain speeds up over time ({gameConfig.MAX_LEVEL} levels total).
        </p>
      </footer>
    </main>
  );
};
