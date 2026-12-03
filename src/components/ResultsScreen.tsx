import React, { useCallback, useEffect, useRef, useState } from 'react';
import { gameConfig, getPerformanceTier } from '../config/gameConfig';
import {
  submitScoreToLeaderboard,
  type ScoreSubmissionResult,
} from '../lib/leaderboardService';

interface ResultsScreenProps {
  playerName: string | null;
  score: number;
  highestLevel: number;
  highestCombo: number;
  onPlayAgain: () => void;
  onOpenLeaderboard: () => void;
  onGoHome: () => void;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  playerName,
  score,
  highestLevel,
  highestCombo,
  onPlayAgain,
  onOpenLeaderboard,
  onGoHome,
}) => {
  const [shareLabel, setShareLabel] = useState<'idle' | 'copied' | 'shared' | 'error'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [submission, setSubmission] = useState<ScoreSubmissionResult | null>(null);
  const submittedOnceRef = useRef(false);

  const tier = getPerformanceTier(score);

  const runSubmission = useCallback(async () => {
    setSubmitting(true);
    const result = await submitScoreToLeaderboard({
      playerName: playerName || 'Player',
      score,
      level: highestLevel,
      bestCombo: highestCombo,
    });
    setSubmission(result);
    setSubmitting(false);
  }, [highestCombo, highestLevel, playerName, score]);

  useEffect(() => {
    if (submittedOnceRef.current) return;
    submittedOnceRef.current = true;
    void runSubmission();
  }, [runSubmission]);

  const handleShare = async () => {
    const shareText = `I just landed ${score} ${score === 1 ? 'blast' : 'blasts'} and reached Level ${highestLevel} in ${gameConfig.GAME_DURATION} seconds on ${gameConfig.APP_NAME}! Can you beat me?`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: gameConfig.APP_NAME,
          text: shareText,
        });
        setShareLabel('shared');
        window.setTimeout(() => setShareLabel('idle'), 2200);
        return;
      } catch (err) {
        // If user cancelled share sheet, don't overwrite with error; otherwise fall back to clipboard
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(shareText);
        setShareLabel('copied');
        window.setTimeout(() => setShareLabel('idle'), 2200);
        return;
      }
    } catch {
      // Fall back to execCommand copy below
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = shareText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      setShareLabel(ok ? 'copied' : 'error');
      window.setTimeout(() => setShareLabel('idle'), 2200);
    } catch {
      setShareLabel('error');
      window.setTimeout(() => setShareLabel('idle'), 2200);
    }
  };

  return (
    <main className="screen results-screen">
      <div className="results-card">
        <span className="results-app-badge">{gameConfig.APP_NAME}</span>
        <h1 className="results-heading">TIME&apos;S UP!</h1>
        <p className="results-tier-title">{tier.title}</p>
        <p className="results-tier-message">{tier.message}</p>

        <div className="results-stats-grid">
          <div className="result-stat result-stat--primary" data-testid="result-score">
            <span className="result-stat__label">Final Blasts</span>
            <span className="result-stat__value">{score}</span>
          </div>
          <div className="result-stat" data-testid="result-level">
            <span className="result-stat__label">Highest Level</span>
            <span className="result-stat__value">
              {highestLevel} <small>/ {gameConfig.MAX_LEVEL}</small>
            </span>
          </div>
          <div className="result-stat" data-testid="result-combo">
            <span className="result-stat__label">Highest Combo</span>
            <span className="result-stat__value">{highestCombo}x</span>
          </div>
        </div>

        <div className="results-sync-box" aria-live="polite">
          {submitting ? (
            <span className="sync-status sync-status--loading">
              Saving score for {playerName || 'Player'}...
            </span>
          ) : submission ? (
            <div className={`sync-status sync-status--${submission.status}`}>
              <span>{submission.message}</span>
              {submission.status === 'error' && (
                <button
                  type="button"
                  className="btn-link"
                  onClick={() => void runSubmission()}
                  data-testid="retry-submit-btn"
                >
                  Retry
                </button>
              )}
            </div>
          ) : null}
        </div>

        <div className="results-actions">
          <button
            type="button"
            className="btn btn--primary btn--lg"
            onClick={onPlayAgain}
            data-testid="play-again-btn"
          >
            Play Again
          </button>
          <button
            type="button"
            className="btn btn--accent btn--lg"
            onClick={() => void handleShare()}
            data-testid="share-score-btn"
          >
            {shareLabel === 'copied'
              ? 'Copied Score!'
              : shareLabel === 'shared'
              ? 'Shared!'
              : shareLabel === 'error'
              ? 'Copy Failed'
              : 'Share Score'}
          </button>
        </div>

        <div className="results-secondary-actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onOpenLeaderboard}
            data-testid="results-leaderboard-btn"
          >
            Leaderboard
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={onGoHome}
            data-testid="results-home-btn"
          >
            Home
          </button>
        </div>
      </div>
    </main>
  );
};
