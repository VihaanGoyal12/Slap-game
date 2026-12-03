import { useCallback, useEffect, useRef, useState } from 'react';
import {
  gameConfig,
  getLevelConfig,
  getLevelForScore,
} from '../config/gameConfig';
import { soundEngine } from '../lib/soundEffects';
import { useGameTimer } from './useGameTimer';

export type GamePhase = 'home' | 'countdown' | 'playing' | 'results' | 'leaderboard';

export interface RainDrop {
  id: number;
  baseX: number;
  x: number;
  y: number;
  vy: number;
  size: number;
  swayAmp: number;
  swayFreq: number;
  swayPhase: number;
  spinDeg: number;
  spinSpeed: number;
}

export interface BlastBurst {
  id: number;
  x: number;
  y: number;
  size: number;
  word: string;
  angleDeg: number;
  color: string;
  slapDir: 1 | -1;
}

export interface LevelUpBanner {
  level: number;
  levelName: string;
  key: number;
}

export interface ArenaBounds {
  width: number;
  height: number;
}

const PARTICLE_COLORS = ['#FF6B6B', '#FF9F1C', '#2EC4B6', '#FFBF69', '#8338EC'];

export function computeTargetSize(bounds: ArenaBounds, level: number): number {
  const { TARGET_SETTINGS } = gameConfig;
  const levelCfg = getLevelConfig(level);

  let base: number = TARGET_SETTINGS.baseSizeDesktop;
  if (bounds.width > 0 && bounds.width < 520) {
    base = TARGET_SETTINGS.baseSizeMobile;
  } else if (bounds.width > 0 && bounds.width < 840) {
    base = TARGET_SETTINGS.baseSizeTablet;
  }

  if (bounds.width > 0 && bounds.height > 0) {
    const maxFitting = Math.min(bounds.width * 0.34, bounds.height * 0.4);
    base = Math.min(base, maxFitting);
  }

  const scaled = Math.round(base * levelCfg.targetSizeScale);
  return Math.max(TARGET_SETTINGS.minTapSizePx, scaled);
}

function clampX(x: number, bounds: ArenaBounds, size: number): number {
  if (bounds.width <= 0) return x;
  const pad = gameConfig.TARGET_SETTINGS.arenaPaddingPx;
  const half = size / 2;
  const minX = Math.min(bounds.width / 2, pad + half);
  const maxX = Math.max(bounds.width / 2, bounds.width - pad - half);
  return Math.min(Math.max(x, minX), maxX);
}

export function useGameLogic() {
  const [phase, setPhase] = useState<GamePhase>('home');
  const [countdownValue, setCountdownValue] = useState<number>(gameConfig.COUNTDOWN_SECONDS);
  const [score, setScore] = useState<number>(0);
  const [level, setLevel] = useState<number>(1);
  const [highestLevelReached, setHighestLevelReached] = useState<number>(1);
  const [combo, setCombo] = useState<number>(0);
  const [highestCombo, setHighestCombo] = useState<number>(0);
  const [lastComboPos, setLastComboPos] = useState<{ x: number; y: number; size: number }>({
    x: 320,
    y: 180,
    size: 136,
  });
  const [levelUpBanner, setLevelUpBanner] = useState<LevelUpBanner | null>(null);
  const [arenaBounds, setArenaBounds] = useState<ArenaBounds>({ width: 640, height: 480 });
  const [drops, setDrops] = useState<RainDrop[]>([]);
  const [blastBursts, setBlastBursts] = useState<BlastBurst[]>([]);
  const [arenaShakeKey, setArenaShakeKey] = useState<number>(0);

  // Authoritative refs for 60fps animation & rapid input without stale closures
  const phaseRef = useRef<GamePhase>('home');
  const scoreRef = useRef<number>(0);
  const levelRef = useRef<number>(1);
  const comboRef = useRef<number>(0);
  const highestComboRef = useRef<number>(0);
  const lastHitAtRef = useRef<number>(0);
  const boundsRef = useRef<ArenaBounds>(arenaBounds);
  const dropsRef = useRef<RainDrop[]>([]);
  const dropDomMapRef = useRef<Map<number, HTMLDivElement>>(new Map());

  const dropIdRef = useRef<number>(0);
  const burstIdRef = useRef<number>(0);
  const bannerIdRef = useRef<number>(0);

  const rainRafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);
  const spawnAccumulatorRef = useRef<number>(0);
  const countdownTimerRef = useRef<number | null>(null);
  const comboResetTimerRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const effectCleanupTimersRef = useRef<Set<number>>(new Set());

  const registerDropElement = useCallback((id: number, el: HTMLDivElement | null) => {
    if (el) {
      dropDomMapRef.current.set(id, el);
    } else {
      dropDomMapRef.current.delete(id);
    }
  }, []);

  const stopRainLoop = useCallback(() => {
    if (rainRafRef.current !== null) {
      cancelAnimationFrame(rainRafRef.current);
      rainRafRef.current = null;
    }
  }, []);

  const clearAllGameplayTimers = useCallback(() => {
    stopRainLoop();
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (comboResetTimerRef.current !== null) {
      window.clearTimeout(comboResetTimerRef.current);
      comboResetTimerRef.current = null;
    }
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = null;
    }
    effectCleanupTimersRef.current.forEach((id) => window.clearTimeout(id));
    effectCleanupTimersRef.current.clear();
  }, [stopRainLoop]);

  const handleTimerExpire = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    phaseRef.current = 'results';
    clearAllGameplayTimers();
    dropsRef.current = [];
    setDrops([]);
    comboRef.current = 0;
    setCombo(0);
    setLevelUpBanner(null);
    setPhase('results');
    soundEngine.playGameOver();
  }, [clearAllGameplayTimers]);

  const timer = useGameTimer({
    durationSeconds: gameConfig.GAME_DURATION,
    onExpire: handleTimerExpire,
  });

  const spawnDrop = useCallback(
    (initialY?: number) => {
      const bounds = boundsRef.current;
      if (bounds.width <= 0 || bounds.height <= 0) return;

      const curLevel = levelRef.current;
      const lvlCfg = getLevelConfig(curLevel);
      const size = computeTargetSize(bounds, curLevel);
      const half = size / 2;
      const pad = gameConfig.TARGET_SETTINGS.arenaPaddingPx;
      const swayAmp =
        curLevel >= 2
          ? Math.min(gameConfig.RAIN_SETTINGS.swayAmplitudePx, (curLevel - 1) * 4.5)
          : 4;

      const minX = Math.min(bounds.width / 2, pad + half + swayAmp);
      const maxX = Math.max(bounds.width / 2, bounds.width - pad - half - swayAmp);
      const baseX = minX + Math.random() * Math.max(0, maxX - minX);

      const elapsedSec = Math.max(
        0,
        gameConfig.GAME_DURATION - timer.remainingRef.current / 1000
      );
      const timeRatio = Math.min(1, elapsedSec / gameConfig.GAME_DURATION);

      const baseSpeed =
        (gameConfig.RAIN_SETTINGS.baseFallSpeedPxPerSec +
          timeRatio * gameConfig.RAIN_SETTINGS.timeFallSpeedBonusPxPerSec) *
        lvlCfg.speedMultiplier;
      const variance =
        1 + (Math.random() * 2 - 1) * gameConfig.RAIN_SETTINGS.speedVariance;
      const vy = Math.min(
        gameConfig.RAIN_SETTINGS.maxFallSpeedPxPerSec,
        Math.max(95, baseSpeed * variance)
      );

      const startY = typeof initialY === 'number' ? initialY : -half * 0.45;
      const id = ++dropIdRef.current;

      const drop: RainDrop = {
        id,
        baseX,
        x: clampX(baseX, bounds, size),
        y: startY,
        vy,
        size,
        swayAmp,
        swayFreq: 1.8 + Math.random() * 1.4,
        swayPhase: Math.random() * Math.PI * 2,
        spinDeg: (Math.random() - 0.5) * 14,
        spinSpeed: (Math.random() - 0.5) * 32,
      };

      dropsRef.current = [...dropsRef.current, drop];
      setDrops([...dropsRef.current]);
    },
    [timer.remainingRef]
  );

  const startRainLoop = useCallback(() => {
    stopRainLoop();
    lastFrameTimeRef.current = performance.now();
    spawnAccumulatorRef.current = 0;

    // Seed initial drops immediately so targets appear right away after countdown
    for (let i = 0; i < gameConfig.RAIN_SETTINGS.initialDropCount; i++) {
      spawnDrop(18 + i * 52);
    }

    const tick = (now: number) => {
      if (phaseRef.current !== 'playing' || timer.remainingRef.current <= 0) {
        return;
      }

      const dtMs = Math.min(50, Math.max(0, now - lastFrameTimeRef.current));
      const dtSec = dtMs / 1000;
      lastFrameTimeRef.current = now;

      const bounds = boundsRef.current;
      const elapsedSec = Math.max(
        0,
        gameConfig.GAME_DURATION - timer.remainingRef.current / 1000
      );
      const timeRatio = Math.min(1, elapsedSec / gameConfig.GAME_DURATION);
      const lvlCfg = getLevelConfig(levelRef.current);

      // Spawn rate increases smoothly with both elapsed time and level
      const rawInterval =
        (gameConfig.RAIN_SETTINGS.baseSpawnIntervalMs *
          (1 - timeRatio * gameConfig.RAIN_SETTINGS.timeSpawnSpeedupFactor)) /
        lvlCfg.spawnMultiplier;
      const spawnIntervalMs = Math.max(
        gameConfig.RAIN_SETTINGS.minSpawnIntervalMs,
        rawInterval
      );

      spawnAccumulatorRef.current += dtMs;
      if (
        spawnAccumulatorRef.current >= spawnIntervalMs &&
        dropsRef.current.length < gameConfig.RAIN_SETTINGS.maxActiveDrops
      ) {
        spawnAccumulatorRef.current = 0;
        spawnDrop();
      }

      // Gradually accelerate existing drops too as time/level rises
      const currentTargetSpeed = Math.min(
        gameConfig.RAIN_SETTINGS.maxFallSpeedPxPerSec,
        (gameConfig.RAIN_SETTINGS.baseFallSpeedPxPerSec +
          timeRatio * gameConfig.RAIN_SETTINGS.timeFallSpeedBonusPxPerSec) *
          lvlCfg.speedMultiplier
      );

      let removedAny = false;
      const nextDrops: RainDrop[] = [];
      const timeSec = now / 1000;

      for (const drop of dropsRef.current) {
        // Smoothly pull drop speed upward as difficulty climbs
        if (drop.vy < currentTargetSpeed * 0.92) {
          drop.vy += (currentTargetSpeed - drop.vy) * Math.min(1, dtSec * 1.5);
        }

        drop.y += drop.vy * dtSec;
        drop.spinDeg += drop.spinSpeed * dtSec;
        const rawX =
          drop.baseX +
          Math.sin(timeSec * drop.swayFreq + drop.swayPhase) * drop.swayAmp;
        drop.x = clampX(rawX, bounds, drop.size);

        // Despawn once completely past bottom edge
        if (drop.y - drop.size / 2 > bounds.height + 16) {
          removedAny = true;
          continue;
        }

        nextDrops.push(drop);

        // Direct DOM transform update (0 React re-renders per frame)
        const el = dropDomMapRef.current.get(drop.id);
        if (el) {
          const tx = drop.x - drop.size / 2;
          const ty = drop.y - drop.size / 2;
          el.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${drop.spinDeg.toFixed(1)}deg)`;
        }
      }

      if (removedAny) {
        dropsRef.current = nextDrops;
        setDrops([...nextDrops]);
      }

      rainRafRef.current = requestAnimationFrame(tick);
    };

    rainRafRef.current = requestAnimationFrame(tick);
  }, [spawnDrop, stopRainLoop, timer.remainingRef]);

  const updateArenaBounds = useCallback((nextBounds: ArenaBounds) => {
    if (nextBounds.width <= 0 || nextBounds.height <= 0) return;
    boundsRef.current = nextBounds;
    setArenaBounds(nextBounds);

    if (dropsRef.current.length > 0) {
      dropsRef.current = dropsRef.current.map((drop) => ({
        ...drop,
        x: clampX(drop.x, nextBounds, drop.size),
        baseX: clampX(drop.baseX, nextBounds, drop.size),
      }));
      setDrops([...dropsRef.current]);
    }
  }, []);

  const resetAllState = useCallback(() => {
    clearAllGameplayTimers();
    timer.reset();
    scoreRef.current = 0;
    levelRef.current = 1;
    comboRef.current = 0;
    highestComboRef.current = 0;
    lastHitAtRef.current = 0;
    dropsRef.current = [];
    dropDomMapRef.current.clear();

    setScore(0);
    setLevel(1);
    setHighestLevelReached(1);
    setCombo(0);
    setHighestCombo(0);
    setLevelUpBanner(null);
    setDrops([]);
    setBlastBursts([]);
    setArenaShakeKey(0);
    setCountdownValue(gameConfig.COUNTDOWN_SECONDS);
  }, [clearAllGameplayTimers, timer]);

  const startGame = useCallback(() => {
    soundEngine.stopSlap();
    soundEngine.stopGameOver();
    soundEngine.unlock();
    resetAllState();
    phaseRef.current = 'countdown';
    setPhase('countdown');

    let remainingCount = gameConfig.COUNTDOWN_SECONDS;
    setCountdownValue(remainingCount);
    soundEngine.playCountdownTick(false);

    countdownTimerRef.current = window.setInterval(() => {
      remainingCount -= 1;
      if (remainingCount > 0) {
        setCountdownValue(remainingCount);
        soundEngine.playCountdownTick(false);
      } else {
        if (countdownTimerRef.current !== null) {
          window.clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setCountdownValue(0);
        soundEngine.playCountdownTick(true);
        phaseRef.current = 'playing';
        setPhase('playing');
        timer.start();
        startRainLoop();
      }
    }, 850);
  }, [resetAllState, startRainLoop, timer]);

  const goHome = useCallback(() => {
    soundEngine.stopSlap();
    soundEngine.stopGameOver();
    resetAllState();
    phaseRef.current = 'home';
    setPhase('home');
  }, [resetAllState]);

  const openLeaderboard = useCallback(() => {
    soundEngine.stopSlap();
    soundEngine.stopGameOver();
    clearAllGameplayTimers();
    timer.stop();
    dropsRef.current = [];
    setDrops([]);
    phaseRef.current = 'leaderboard';
    setPhase('leaderboard');
  }, [clearAllGameplayTimers, timer]);

  const registerDropBlast = useCallback(
    (dropId: number, clientX?: number, clientY?: number, arenaRect?: DOMRect | null) => {
      if (phaseRef.current !== 'playing') return;
      if (timer.remainingRef.current <= 0) return;

      const hitDrop = dropsRef.current.find((d) => d.id === dropId);
      if (!hitDrop) return; // Prevent double-hit on already blasted drop

      // Remove blasted drop immediately from authoritative list
      dropsRef.current = dropsRef.current.filter((d) => d.id !== dropId);
      setDrops([...dropsRef.current]);

      const now = performance.now();
      const nextScore = scoreRef.current + gameConfig.SCORING_CONFIG.pointsPerHit;
      scoreRef.current = nextScore;
      setScore(nextScore);

      // Combo tracking
      const withinComboWindow =
        lastHitAtRef.current > 0 &&
        now - lastHitAtRef.current <= gameConfig.SCORING_CONFIG.comboWindowMs;
      const nextCombo = withinComboWindow ? comboRef.current + 1 : 1;
      lastHitAtRef.current = now;
      comboRef.current = nextCombo;
      setCombo(nextCombo);

      if (nextCombo > highestComboRef.current) {
        highestComboRef.current = nextCombo;
        setHighestCombo(nextCombo);
      }

      if (comboResetTimerRef.current !== null) {
        window.clearTimeout(comboResetTimerRef.current);
      }
      comboResetTimerRef.current = window.setTimeout(() => {
        if (phaseRef.current === 'playing') {
          comboRef.current = 0;
          setCombo(0);
        }
      }, gameConfig.SCORING_CONFIG.comboWindowMs);

      // Level progression check (strictly capped at MAX_LEVEL = 5)
      const prevLevel = levelRef.current;
      const nextLevel = getLevelForScore(nextScore);
      if (nextLevel > prevLevel) {
        levelRef.current = nextLevel;
        setLevel(nextLevel);
        setHighestLevelReached((prev) => Math.max(prev, nextLevel));

        const lvlCfg = getLevelConfig(nextLevel);
        bannerIdRef.current += 1;
        setLevelUpBanner({
          level: nextLevel,
          levelName: lvlCfg.name,
          key: bannerIdRef.current,
        });
        soundEngine.playLevelUp();

        if (bannerTimerRef.current !== null) {
          window.clearTimeout(bannerTimerRef.current);
        }
        bannerTimerRef.current = window.setTimeout(() => {
          setLevelUpBanner(null);
        }, gameConfig.ANIMATION_SETTINGS.levelUpBannerDurationMs);
      }

      soundEngine.playBlastHit(nextCombo);
      setArenaShakeKey((k) => k + 1);

      let burstX = hitDrop.x;
      let burstY = hitDrop.y;
      if (arenaRect && typeof clientX === 'number' && typeof clientY === 'number') {
        // Keep burst anchored around drop center (or pointer if slightly off)
        burstX = hitDrop.x;
        burstY = hitDrop.y;
      }

      setLastComboPos({ x: burstX, y: burstY, size: hitDrop.size });

      const impactWords = gameConfig.ANIMATION_SETTINGS.impactWords;
      const word =
        nextCombo >= 10 && nextCombo % 5 === 0
          ? `${nextCombo}x!`
          : impactWords[Math.floor(Math.random() * impactWords.length)];

      const burstId = ++burstIdRef.current;
      const burst: BlastBurst = {
        id: burstId,
        x: burstX,
        y: burstY,
        size: hitDrop.size,
        word,
        angleDeg: Math.round((Math.random() - 0.5) * 26),
        color: PARTICLE_COLORS[burstId % PARTICLE_COLORS.length],
        slapDir: burstId % 2 === 1 ? 1 : -1,
      };

      setBlastBursts((prev) => [...prev.slice(-10), burst]);
      const cleanupId = window.setTimeout(() => {
        effectCleanupTimersRef.current.delete(cleanupId);
        setBlastBursts((prev) => prev.filter((item) => item.id !== burstId));
      }, gameConfig.ANIMATION_SETTINGS.floatingTextDurationMs);
      effectCleanupTimersRef.current.add(cleanupId);

      // Keep rain lively if screen got cleared quickly
      if (dropsRef.current.length === 0) {
        spawnDrop();
      }
    },
    [spawnDrop, timer.remainingRef]
  );

  useEffect(() => {
    return () => {
      clearAllGameplayTimers();
    };
  }, [clearAllGameplayTimers]);

  return {
    phase,
    countdownValue,
    remainingSeconds: timer.remainingSeconds,
    remainingMs: timer.remainingMs,
    elapsedSeconds: timer.elapsedSeconds,
    score,
    level,
    highestLevelReached,
    combo,
    highestCombo,
    lastComboPos,
    levelUpBanner,
    arenaBounds,
    drops,
    blastBursts,
    arenaShakeKey,
    registerDropElement,
    updateArenaBounds,
    startGame,
    goHome,
    openLeaderboard,
    registerDropBlast,
  };
}
