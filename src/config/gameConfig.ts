export interface LevelConfig {
  level: number;
  name: string;
  minBlasts: number;
  targetSizeScale: number;
  speedMultiplier: number;
  spawnMultiplier: number;
}

export interface PerformanceTier {
  minScore: number;
  title: string;
  message: string;
}

export const gameConfig = {
  APP_NAME: 'Slap Gambhir',
  SUBTITLE: '90 seconds. 5 levels. Slap the rain before it slips away!',
  GAME_DURATION: 90,
  COUNTDOWN_SECONDS: 3,
  MAX_LEVEL: 5,
  TARGET_IMAGE: `${import.meta.env.BASE_URL}images/target.png`,
  SLAP_SOUND: `${import.meta.env.BASE_URL}sounds/slap.mp3`,
  GAME_OVER_SOUND: `${import.meta.env.BASE_URL}sounds/gameover.mp3`,
  SOUND_ENABLED: true,

  LEVEL_THRESHOLDS: [0, 25, 55, 95, 150] as const,

  LEVEL_CONFIGS: [
    {
      level: 1,
      name: 'Light Drizzle',
      minBlasts: 0,
      targetSizeScale: 1.0, // 100%
      speedMultiplier: 1.0,
      spawnMultiplier: 1.0,
    },
    {
      level: 2,
      name: 'Steady Shower',
      minBlasts: 25,
      targetSizeScale: 0.9, // 90%
      speedMultiplier: 1.22,
      spawnMultiplier: 1.18,
    },
    {
      level: 3,
      name: 'Heavy Rain',
      minBlasts: 55,
      targetSizeScale: 0.8, // 80%
      speedMultiplier: 1.46,
      spawnMultiplier: 1.38,
    },
    {
      level: 4,
      name: 'Downpour',
      minBlasts: 95,
      targetSizeScale: 0.7, // 70%
      speedMultiplier: 1.72,
      spawnMultiplier: 1.62,
    },
    {
      level: 5,
      name: 'MONSOON SLAP!',
      minBlasts: 150,
      targetSizeScale: 0.6, // 60%
      speedMultiplier: 2.0,
      spawnMultiplier: 1.88,
    },
  ] as readonly LevelConfig[],

  TARGET_SETTINGS: {
    baseSizeDesktop: 136,
    baseSizeTablet: 122,
    baseSizeMobile: 108,
    minTapSizePx: 64,
    arenaPaddingPx: 14,
  },

  RAIN_SETTINGS: {
    baseFallSpeedPxPerSec: 135,
    timeFallSpeedBonusPxPerSec: 175, // gradually adds up to +175 px/s over 120s
    maxFallSpeedPxPerSec: 490,
    baseSpawnIntervalMs: 760,
    minSpawnIntervalMs: 280,
    timeSpawnSpeedupFactor: 0.48, // rain gets denser as 120s elapses
    maxActiveDrops: 12,
    initialDropCount: 2,
    swayAmplitudePx: 18,
    speedVariance: 0.18, // +/- 18% individual drop speed variety
  },

  ANIMATION_SETTINGS: {
    blastDurationMs: 320,
    floatingTextDurationMs: 650,
    levelUpBannerDurationMs: 1800,
    shakeDurationMs: 160,
    impactWords: ['SLAP!', 'SMACK!', 'WHACK!', 'POW!', 'THWACK!', '+1'] as const,
  },

  SCORING_CONFIG: {
    pointsPerHit: 1,
    comboWindowMs: 950,
    comboMilestones: [5, 10, 20, 35, 50] as const,
  },

  TIMER_WARNINGS: {
    prominentUnderSeconds: 30,
    urgentUnderSeconds: 10,
  },

  PERFORMANCE_TIERS: [
    {
      minScore: 180,
      title: 'Absolute Legend!',
      message: 'Your slapping speed just outpaced a full-blown monsoon. Unstoppable!',
    },
    {
      minScore: 150,
      title: 'Level 5 Master!',
      message: '150+ slaps in 90 seconds! Not a single target was safe.',
    },
    {
      minScore: 95,
      title: 'Storm Chaser!',
      message: 'Fast hands! Push just a little harder for the 150-slap Level 5 crown.',
    },
    {
      minScore: 55,
      title: 'Solid Slapper!',
      message: 'Great aim in the downpour. Ready to chase 150 slaps?',
    },
    {
      minScore: 25,
      title: 'Warming Up!',
      message: 'You caught the rhythm—now speed up as the rain pours faster!',
    },
    {
      minScore: 0,
      title: 'Gentle Tapper!',
      message: 'The rain speeds up fast! Give it another go and aim for 150!',
    },
  ] as readonly PerformanceTier[],
} as const;

export function getLevelForScore(score: number): number {
  const safeScore = Math.max(0, Math.floor(score));
  let level = 1;
  for (let i = 0; i < gameConfig.LEVEL_THRESHOLDS.length; i++) {
    if (safeScore >= gameConfig.LEVEL_THRESHOLDS[i]) {
      level = i + 1;
    }
  }
  return Math.min(level, gameConfig.MAX_LEVEL);
}

export function getLevelConfig(level: number): LevelConfig {
  const clamped = Math.max(1, Math.min(level, gameConfig.MAX_LEVEL));
  return gameConfig.LEVEL_CONFIGS[clamped - 1];
}

export function getPerformanceTier(score: number): PerformanceTier {
  for (const tier of gameConfig.PERFORMANCE_TIERS) {
    if (score >= tier.minScore) {
      return tier;
    }
  }
  return gameConfig.PERFORMANCE_TIERS[gameConfig.PERFORMANCE_TIERS.length - 1];
}
