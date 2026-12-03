import React, { useCallback, useEffect, useState } from 'react';
import { gameConfig } from '../config/gameConfig';
import {
  fetchTopLeaderboard,
  type LeaderboardEntry,
} from '../lib/leaderboardService';
import {
  getLocalPersonalBest,
  getSavedLeaderboardRowId,
} from '../lib/playerIdentity';

interface LeaderboardScreenProps {
  playerName: string | null;
  onEditName: () => void;
  onBack: () => void;
}

function getRankMedal(rank: number): string {
  if (rank === 1) return '🥇';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return `#${rank}`;
}

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  playerName,
  onEditName,
  onBack,
}) => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);

  const myRowId = getSavedLeaderboardRowId();
  const localBest = getLocalPersonalBest();

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetchTopLeaderboard(10);
    setEntries(res.entries);
    setError(res.error);
    setOffline(res.offline);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    void fetchTopLeaderboard(10).then((res) => {
      if (!active) return;
      setEntries(res.entries);
      setError(res.error);
      setOffline(res.offline);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="screen leaderboard-screen">
      <div className="leaderboard-card">
        <header className="leaderboard-header">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={onBack}
            data-testid="leaderboard-back-btn"
          >
            ← Back
          </button>
          <div className="leaderboard-header__titles">
            <span className="results-app-badge">{gameConfig.APP_NAME}</span>
            <h1 className="leaderboard-title">Top 10 Blasters</h1>
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={onEditName}
          >
            {playerName ? playerName : 'Set Name'}
          </button>
        </header>

        {localBest.bestScore > 0 && (
          <div className="leaderboard-local-best">
            Your local best: <strong>{localBest.bestScore}</strong> blasts (Level{' '}
            {localBest.highestLevel}, {localBest.bestCombo}x combo)
          </div>
        )}

        {loading ? (
          <div className="leaderboard-state" role="status">
            Loading top players...
          </div>
        ) : error ? (
          <div className="leaderboard-state leaderboard-state--error">
            <p>{error}</p>
            {!offline && (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => void loadLeaderboard()}
              >
                Try Again
              </button>
            )}
          </div>
        ) : entries.length === 0 ? (
          <div className="leaderboard-state">
            <p>No scores recorded yet! Play a round to claim the #1 spot.</p>
          </div>
        ) : (
          <div className="leaderboard-list" role="table" aria-label="Global Top 10 Leaderboard">
            <div className="leaderboard-row leaderboard-row--head" role="row">
              <span role="columnheader">Rank</span>
              <span role="columnheader">Player</span>
              <span role="columnheader">Level</span>
              <span role="columnheader">Score</span>
            </div>
            {entries.map((entry, idx) => {
              const rank = idx + 1;
              const isCurrentPlayer =
                (myRowId && entry.id === myRowId) ||
                (!myRowId &&
                  playerName &&
                  entry.player_name.toLowerCase() === playerName.toLowerCase());

              return (
                <div
                  key={entry.id}
                  className={`leaderboard-row ${
                    isCurrentPlayer ? 'leaderboard-row--me' : ''
                  }`}
                  role="row"
                >
                  <span className="leaderboard-cell leaderboard-cell--rank" role="cell">
                    {getRankMedal(rank)}
                  </span>
                  <span className="leaderboard-cell leaderboard-cell--name" role="cell">
                    {entry.player_name}
                    {isCurrentPlayer && <em className="you-tag">You</em>}
                  </span>
                  <span className="leaderboard-cell leaderboard-cell--level" role="cell">
                    Lvl {entry.highest_level}
                  </span>
                  <span className="leaderboard-cell leaderboard-cell--score" role="cell">
                    {entry.best_score}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};
