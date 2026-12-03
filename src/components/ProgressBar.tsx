import React from 'react';
import { gameConfig, getLevelConfig } from '../config/gameConfig';

interface ProgressBarProps {
  score: number;
  level: number;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ score, level }) => {
  const thresholds = gameConfig.LEVEL_THRESHOLDS;
  const maxThreshold = thresholds[thresholds.length - 1]; // 90 blasts = Level 5
  const isMaxLevel = level >= gameConfig.MAX_LEVEL;

  // Map score cleanly to 0%..100% across the 5-level milestone scale
  const progressPercent = isMaxLevel
    ? 100
    : Math.min(100, Math.max(0, (score / maxThreshold) * 100));

  const nextThreshold = isMaxLevel ? null : thresholds[level]; // thresholds is 0-indexed, so thresholds[level] is next level's threshold
  const blastsRemaining = nextThreshold !== null ? Math.max(0, nextThreshold - score) : 0;
  const currentLevelCfg = getLevelConfig(level);

  return (
    <div className="progress-panel" aria-label="Level progression">
      <div className="progress-panel__header">
        <div className="progress-panel__level">
          <span className="progress-badge">LVL {level}</span>
          <span className="progress-panel__level-name">{currentLevelCfg.name}</span>
        </div>
        <div className="progress-panel__remaining">
          {isMaxLevel ? (
            <span className="progress-panel__max">Max Level Reached!</span>
          ) : (
            <span>
              <strong>{blastsRemaining}</strong> {blastsRemaining === 1 ? 'blast' : 'blasts'} to Level {level + 1}
            </span>
          )}
        </div>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={maxThreshold}
        aria-valuenow={Math.min(score, maxThreshold)}
      >
        <div
          className={`progress-fill ${isMaxLevel ? 'progress-fill--max' : ''}`}
          style={{ width: `${progressPercent}%` }}
        />

        {thresholds.map((milestone, idx) => {
          const milestoneLevel = idx + 1;
          const pct = (milestone / maxThreshold) * 100;
          const reached = score >= milestone;
          return (
            <div
              key={milestoneLevel}
              className={`progress-marker ${reached ? 'progress-marker--reached' : ''}`}
              style={{ left: `${pct}%` }}
              title={`Level ${milestoneLevel}: ${milestone} blasts`}
            >
              <span className="progress-marker__dot" />
              <span className="progress-marker__label">
                L{milestoneLevel}
                <small>{milestone}</small>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
