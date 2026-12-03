const PLAYER_KEY_STORAGE = 'tap_blast_player_key';
const PLAYER_NAME_STORAGE = 'tap_blast_player_name';
const PLAYER_ROW_ID_STORAGE = 'tap_blast_leaderboard_row_id';
const PERSONAL_BEST_STORAGE = 'tap_blast_personal_best';
const SOUND_ENABLED_STORAGE = 'tap_blast_sound_enabled';

export interface PersonalBestRecord {
  bestScore: number;
  highestLevel: number;
  bestCombo: number;
}

function generateFallbackUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const rnd = () => Math.floor((1 + Math.random()) * 0x10000).toString(16).substring(1);
  return `${rnd()}${rnd()}-${rnd()}-4${rnd().slice(1)}-a${rnd().slice(1)}-${rnd()}${rnd()}${rnd()}`;
}

export function getOrCreatePlayerKey(): string {
  try {
    const existing = localStorage.getItem(PLAYER_KEY_STORAGE);
    if (existing && existing.length >= 8) {
      return existing;
    }
    const created = generateFallbackUuid();
    localStorage.setItem(PLAYER_KEY_STORAGE, created);
    return created;
  } catch {
    return generateFallbackUuid();
  }
}

export function getSavedPlayerName(): string | null {
  try {
    const name = localStorage.getItem(PLAYER_NAME_STORAGE);
    return name && name.trim().length > 0 ? name.trim() : null;
  } catch {
    return null;
  }
}

export function savePlayerName(rawName: string): string {
  const cleaned = rawName.trim().replace(/\s+/g, ' ').slice(0, 24);
  try {
    localStorage.setItem(PLAYER_NAME_STORAGE, cleaned);
  } catch {
    // Ignore storage quota/privacy errors
  }
  return cleaned;
}

export function getSavedLeaderboardRowId(): string | null {
  try {
    return localStorage.getItem(PLAYER_ROW_ID_STORAGE);
  } catch {
    return null;
  }
}

export function saveLeaderboardRowId(rowId: string): void {
  try {
    localStorage.setItem(PLAYER_ROW_ID_STORAGE, rowId);
  } catch {
    // Ignore storage errors
  }
}

export function getLocalPersonalBest(): PersonalBestRecord {
  try {
    const raw = localStorage.getItem(PERSONAL_BEST_STORAGE);
    if (!raw) return { bestScore: 0, highestLevel: 1, bestCombo: 0 };
    const parsed = JSON.parse(raw) as Partial<PersonalBestRecord>;
    return {
      bestScore: typeof parsed.bestScore === 'number' ? Math.max(0, parsed.bestScore) : 0,
      highestLevel: typeof parsed.highestLevel === 'number' ? Math.max(1, Math.min(5, parsed.highestLevel)) : 1,
      bestCombo: typeof parsed.bestCombo === 'number' ? Math.max(0, parsed.bestCombo) : 0,
    };
  } catch {
    return { bestScore: 0, highestLevel: 1, bestCombo: 0 };
  }
}

export function updateLocalPersonalBest(score: number, level: number, combo: number): {
  record: PersonalBestRecord;
  isNewBest: boolean;
} {
  const prev = getLocalPersonalBest();
  const isNewBest = score > prev.bestScore;
  const next: PersonalBestRecord = {
    bestScore: Math.max(prev.bestScore, score),
    highestLevel: Math.max(prev.highestLevel, level),
    bestCombo: Math.max(prev.bestCombo, combo),
  };
  try {
    localStorage.setItem(PERSONAL_BEST_STORAGE, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return { record: next, isNewBest };
}

export function getSavedSoundEnabled(defaultValue: boolean): boolean {
  try {
    const raw = localStorage.getItem(SOUND_ENABLED_STORAGE);
    if (raw === null) return defaultValue;
    return raw === 'true';
  } catch {
    return defaultValue;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_ENABLED_STORAGE, String(enabled));
  } catch {
    // Ignore storage errors
  }
}
