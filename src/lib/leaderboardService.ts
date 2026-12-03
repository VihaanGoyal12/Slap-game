import { isSupabaseConfigured, supabase } from './supabase';
import {
  getLocalPersonalBest,
  getOrCreatePlayerKey,
  saveLeaderboardRowId,
  updateLocalPersonalBest,
} from './playerIdentity';

export interface LeaderboardEntry {
  id: string;
  player_name: string;
  best_score: number;
  highest_level: number;
  best_combo: number;
  created_at?: string;
  updated_at?: string;
}

export interface ScoreSubmissionResult {
  status: 'saved' | 'preserved' | 'offline' | 'error';
  isNewBest: boolean;
  recordedBestScore: number;
  message?: string;
}

export async function fetchTopLeaderboard(limit = 10): Promise<{
  entries: LeaderboardEntry[];
  error: string | null;
  offline: boolean;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      entries: [],
      error: 'Global leaderboard is not connected yet. Configure Supabase environment variables to enable online rankings.',
      offline: true,
    };
  }

  try {
    const { data, error } = await supabase
      .from('leaderboard')
      .select('id, player_name, best_score, highest_level, best_combo, updated_at')
      .order('best_score', { ascending: false })
      .order('updated_at', { ascending: true })
      .limit(limit);

    if (error) {
      return {
        entries: [],
        error: 'Could not load the global leaderboard right now. Please try again in a moment.',
        offline: false,
      };
    }

    return {
      entries: (data ?? []) as LeaderboardEntry[],
      error: null,
      offline: false,
    };
  } catch {
    return {
      entries: [],
      error: 'Unable to reach the leaderboard server. Check your connection and try again.',
      offline: false,
    };
  }
}

export async function submitScoreToLeaderboard(params: {
  playerName: string;
  score: number;
  level: number;
  bestCombo: number;
}): Promise<ScoreSubmissionResult> {
  const { playerName, score, level, bestCombo } = params;
  const previousLocal = getLocalPersonalBest();
  const { record: updatedLocal, isNewBest: localNewBest } = updateLocalPersonalBest(
    score,
    level,
    bestCombo
  );

  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'offline',
      isNewBest: localNewBest,
      recordedBestScore: updatedLocal.bestScore,
      message: 'Saved locally! Connect Supabase to sync with the global leaderboard.',
    };
  }

  const cleanName = playerName.trim().replace(/\s+/g, ' ').slice(0, 24);
  if (!cleanName) {
    return {
      status: 'error',
      isNewBest: localNewBest,
      recordedBestScore: updatedLocal.bestScore,
      message: 'Please set a player name before submitting.',
    };
  }

  // Only skip network call if we already know local personal best is strictly higher?
  // Wait: the player might have changed their display name or have no remote row yet,
  // and the RPC atomically preserves GREATEST(best_score, EXCLUDED.best_score).
  // Still, we pass the current round score and let the DB compare & preserve higher scores!
  try {
    const playerKey = getOrCreatePlayerKey();
    const { data, error } = await supabase.rpc('submit_leaderboard_score', {
      p_player_key: playerKey,
      p_player_name: cleanName,
      p_score: Math.max(0, Math.floor(score)),
      p_level: Math.max(1, Math.min(5, Math.floor(level))),
      p_combo: Math.max(0, Math.min(Math.floor(bestCombo), Math.floor(score))),
    });

    if (error) {
      return {
        status: 'error',
        isNewBest: localNewBest,
        recordedBestScore: Math.max(previousLocal.bestScore, score),
        message: 'Could not sync score to global leaderboard. Your final score is safe—tap Retry to try again.',
      };
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (row?.id) {
      saveLeaderboardRowId(String(row.id));
    }

    const remoteBest = typeof row?.best_score === 'number' ? row.best_score : updatedLocal.bestScore;
    const isNewBest = Boolean(row?.is_new_best);

    return {
      status: isNewBest ? 'saved' : 'preserved',
      isNewBest,
      recordedBestScore: remoteBest,
      message: isNewBest
        ? 'New personal best synced to the global leaderboard!'
        : `Personal best (${remoteBest} blasts) preserved on the global leaderboard.`,
    };
  } catch {
    return {
      status: 'error',
      isNewBest: localNewBest,
      recordedBestScore: updatedLocal.bestScore,
      message: 'Network error while saving score. Tap Retry to submit again.',
    };
  }
}
