import { useCallback, useEffect, useState } from 'react';
import { BackgroundShapes } from './components/BackgroundShapes';
import { GameScreen } from './components/GameScreen';
import { HomeScreen } from './components/HomeScreen';
import { LeaderboardScreen } from './components/LeaderboardScreen';
import { NamePromptModal } from './components/NamePromptModal';
import { ResultsScreen } from './components/ResultsScreen';
import { gameConfig } from './config/gameConfig';
import { useGameLogic } from './hooks/useGameLogic';
import {
  getLocalPersonalBest,
  getOrCreatePlayerKey,
  getSavedPlayerName,
  getSavedSoundEnabled,
  savePlayerName,
  saveSoundEnabled,
} from './lib/playerIdentity';
import { soundEngine } from './lib/soundEffects';

export function App() {
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    getSavedSoundEnabled(gameConfig.SOUND_ENABLED)
  );
  const [playerName, setPlayerName] = useState<string | null>(() =>
    getSavedPlayerName()
  );
  const [nameModalOpen, setNameModalOpen] = useState(false);
  const [startAfterNameSave, setStartAfterNameSave] = useState(false);

  const game = useGameLogic();
  const personalBest = getLocalPersonalBest().bestScore;

  // Keep browser document title synchronized with APP_NAME in gameConfig
  useEffect(() => {
    document.title = gameConfig.APP_NAME;
  }, []);

  // Ensure persistent player identifier exists
  useEffect(() => {
    getOrCreatePlayerKey();
  }, []);

  // Sync sound engine state
  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
    saveSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      if (next) {
        soundEngine.unlock();
      }
      return next;
    });
  }, []);

  const handleStartClick = useCallback(() => {
    if (!playerName) {
      setStartAfterNameSave(true);
      setNameModalOpen(true);
      return;
    }
    game.startGame();
  }, [game, playerName]);

  const handleEditName = useCallback(() => {
    setStartAfterNameSave(false);
    setNameModalOpen(true);
  }, []);

  const handleConfirmName = useCallback(
    (name: string) => {
      const saved = savePlayerName(name);
      setPlayerName(saved);
      setNameModalOpen(false);
      if (startAfterNameSave) {
        setStartAfterNameSave(false);
        game.startGame();
      }
    },
    [game, startAfterNameSave]
  );

  const handleCancelNameModal = useCallback(() => {
    setNameModalOpen(false);
    setStartAfterNameSave(false);
  }, []);

  return (
    <div className="app-shell">
      <BackgroundShapes />

      {game.phase === 'home' && (
        <HomeScreen
          playerName={playerName}
          personalBest={personalBest}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onStartGame={handleStartClick}
          onOpenLeaderboard={game.openLeaderboard}
          onEditName={handleEditName}
        />
      )}

      {(game.phase === 'countdown' || game.phase === 'playing') && (
        <GameScreen
          phase={game.phase}
          countdownValue={game.countdownValue}
          remainingSeconds={game.remainingSeconds}
          score={game.score}
          level={game.level}
          combo={game.combo}
          lastComboPos={game.lastComboPos}
          levelUpBanner={game.levelUpBanner}
          arenaBounds={game.arenaBounds}
          drops={game.drops}
          blastBursts={game.blastBursts}
          arenaShakeKey={game.arenaShakeKey}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onBackHome={game.goHome}
          onRegisterDropElement={game.registerDropElement}
          onUpdateBounds={game.updateArenaBounds}
          onBlastDrop={game.registerDropBlast}
        />
      )}

      {game.phase === 'results' && (
        <ResultsScreen
          playerName={playerName}
          score={game.score}
          highestLevel={game.highestLevelReached}
          highestCombo={game.highestCombo}
          onPlayAgain={game.startGame}
          onOpenLeaderboard={game.openLeaderboard}
          onGoHome={game.goHome}
        />
      )}

      {game.phase === 'leaderboard' && (
        <LeaderboardScreen
          playerName={playerName}
          onEditName={handleEditName}
          onBack={game.goHome}
        />
      )}

      <NamePromptModal
        isOpen={nameModalOpen}
        initialName={playerName}
        isFirstTimeStart={startAfterNameSave}
        onConfirm={handleConfirmName}
        onCancel={handleCancelNameModal}
      />
    </div>
  );
}

export default App;
