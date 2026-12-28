import { useCallback, useEffect, useRef, useState } from 'react';
import { ShelfGameEngine } from './game/engine';
import { GameScreen, HudSnapshot, SavedProgress } from './game/types';
import { TitleOverlay } from './components/TitleOverlay';
import { GameHud } from './components/GameHud';
import {
  GameOverModal,
  HowToPlayModal,
  LevelSelectModal,
  PauseModal,
  VictoryModal,
} from './components/ModalOverlays';
import { SplashScreen } from './components/BrandLogo';

const STORAGE_KEY = 'dapur_rapi_3d_progress_v1';

const DEFAULT_PROGRESS: SavedProgress = {
  highestUnlocked: 3, // Level 1–3 unlocked out of the box so players can also jump straight into the signature staggered Level 3!
  currentLevel: 1,
  stars: {},
  bestScore: 0,
  muted: false,
  bgmMuted: false,
  hideGuideOnLaunch: false,
  powerUps: {
    hammer: 3,
    shuffle: 3,
    magic: 2,
  },
};

function loadProgress(): SavedProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      highestUnlocked: Math.max(3, parsed.highestUnlocked ?? 3),
      currentLevel: Math.max(1, parsed.currentLevel ?? 1),
      stars: parsed.stars ?? {},
      bestScore: Math.max(0, parsed.bestScore ?? 0),
      muted: Boolean(parsed.muted),
      bgmMuted: Boolean(parsed.bgmMuted),
      hideGuideOnLaunch: Boolean(parsed.hideGuideOnLaunch),
      powerUps: {
        hammer: Math.max(0, parsed.powerUps?.hammer ?? 3),
        shuffle: Math.max(0, parsed.powerUps?.shuffle ?? 3),
        magic: Math.max(0, parsed.powerUps?.magic ?? 2),
      },
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function saveProgress(progress: SavedProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

const INITIAL_HUD: HudSnapshot = {
  screen: 'TITLE',
  level: 1,
  movesLeft: 26,
  maxMoves: 26,
  score: 0,
  remainingItems: 18,
  totalItems: 18,
  combo: 0,
  canUndo: false,
  powerUpMode: 'NONE',
  boardFullNoMatch: false,
  earnedStars: 0,
  lastMatchLabel: null,
  toastNonce: 0,
  toastText: null,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ShelfGameEngine | null>(null);
  const returnScreenRef = useRef<GameScreen>('TITLE');

  const [progress, setProgress] = useState<SavedProgress>(() => loadProgress());
  const progressRef = useRef<SavedProgress>(progress);
  progressRef.current = progress;

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [showSplash, setShowSplash] = useState(true);
  const [showLevelSelect, setShowLevelSelect] = useState(false);
  const [showGuide, setShowGuide] = useState<boolean>(() => !loadProgress().hideGuideOnLaunch);

  const commitProgress = useCallback((updater: (prev: SavedProgress) => SavedProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      progressRef.current = next;
      saveProgress(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const initial = progressRef.current;
    // Preview Level 3 staggered shelves right on the title screen if user is on Level 1–3, otherwise their current level
    const engine = new ShelfGameEngine(
      mount,
      initial.currentLevel,
      initial.muted,
      initial.bgmMuted,
      {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onMatchToast: () => {},
      onVictory: (level, score, stars) => {
        commitProgress((prev) => {
          const prevStars = prev.stars[level] || 0;
          const nextStars = { ...prev.stars, [level]: Math.max(prevStars, stars) };
          const nextUnlocked = Math.max(prev.highestUnlocked, level + 1);
          return {
            ...prev,
            highestUnlocked: nextUnlocked,
            currentLevel: level + 1,
            stars: nextStars,
            bestScore: Math.max(prev.bestScore, score),
            powerUps: {
              hammer: Math.min(9, prev.powerUps.hammer + (prev.powerUps.hammer < 3 ? 1 : 0)),
              shuffle: Math.min(9, prev.powerUps.shuffle + (prev.powerUps.shuffle < 3 ? 1 : 0)),
              magic: Math.min(9, prev.powerUps.magic + (level >= 4 ? 1 : 0)),
            },
          };
        });
      },
      onGameOver: (_level, score) => {
        commitProgress((prev) => ({
          ...prev,
          bestScore: Math.max(prev.bestScore, score),
        }));
      },
      onPowerUpConsumed: (kind) => {
        commitProgress((prev) => ({
          ...prev,
          powerUps: {
            ...prev.powerUps,
            [kind]: Math.max(0, prev.powerUps[kind] - 1),
          },
        }));
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [commitProgress]);

  const handleStart = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.sound.playButton();
    eng.startLevel(progressRef.current.currentLevel);
  }, []);

  const handleSelectLevel = useCallback(
    (level: number) => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.sound.playButton();
      setShowLevelSelect(false);
      commitProgress((prev) => ({ ...prev, currentLevel: level }));
      eng.startLevel(level);
    },
    [commitProgress]
  );

  const handleOpenLevelSelect = useCallback((fromScreen: GameScreen) => {
    engineRef.current?.sound.playButton();
    returnScreenRef.current = fromScreen;
    setShowLevelSelect(true);
  }, []);

  const handleCloseLevelSelect = useCallback(() => {
    engineRef.current?.sound.playButton();
    setShowLevelSelect(false);
    if (engineRef.current && returnScreenRef.current === 'PLAYING') {
      engineRef.current.setScreen('PLAYING');
    }
  }, []);

  const handleOpenGuide = useCallback(() => {
    engineRef.current?.sound.playButton();
    setShowGuide(true);
  }, []);

  const handleCloseGuide = useCallback(() => {
    engineRef.current?.sound.playButton();
    setShowGuide(false);
  }, []);

  const handlePlayFromGuide = useCallback(() => {
    setShowGuide(false);
    handleStart();
  }, [handleStart]);

  const handleToggleHideGuide = useCallback(
    (hide: boolean) => {
      commitProgress((prev) => ({ ...prev, hideGuideOnLaunch: hide }));
    },
    [commitProgress]
  );

  const handleSplashDone = useCallback(() => {
    setShowSplash(false);
  }, []);

  const handleToggleMute = useCallback(() => {
    commitProgress((prev) => {
      const nextMuted = !prev.muted;
      engineRef.current?.sound.setMuted(nextMuted);
      if (!nextMuted) engineRef.current?.sound.playButton();
      return { ...prev, muted: nextMuted };
    });
  }, [commitProgress]);

  const handleToggleBgm = useCallback(() => {
    commitProgress((prev) => {
      const nextBgmMuted = !prev.bgmMuted;
      engineRef.current?.sound.setBgmMuted(nextBgmMuted);
      if (!nextBgmMuted) engineRef.current?.sound.playButton();
      return { ...prev, bgmMuted: nextBgmMuted };
    });
  }, [commitProgress]);

  const handlePause = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.sound.playButton();
    eng.setScreen('PAUSED');
  }, []);

  const handleResume = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.sound.playButton();
    eng.setScreen('PLAYING');
  }, []);

  const handleRestart = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.sound.playButton();
    eng.restartLevel();
  }, []);

  const handleNextLevel = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const nextLvl = hud.level + 1;
    eng.sound.playButton();
    commitProgress((prev) => ({ ...prev, currentLevel: nextLvl }));
    eng.startLevel(nextLvl);
  }, [commitProgress, hud.level]);

  const handleTitle = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.sound.playButton();
    eng.setScreen('TITLE');
  }, []);

  const handleUndo = useCallback(() => {
    engineRef.current?.undo();
  }, []);

  const handleHint = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.sound.playButton();
    eng.triggerHint();
  }, []);

  const handleHammer = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (progressRef.current.powerUps.hammer <= 0 && hud.powerUpMode !== 'HAMMER') return;
    eng.togglePowerUpHammer();
  }, [hud.powerUpMode]);

  const handleShuffle = useCallback(() => {
    const eng = engineRef.current;
    if (!eng || progressRef.current.powerUps.shuffle <= 0) return;
    eng.useShuffle();
  }, []);

  const handleMagic = useCallback(() => {
    const eng = engineRef.current;
    if (!eng || hud.level < 5 || progressRef.current.powerUps.magic <= 0) return;
    eng.useMagicMatch();
  }, [hud.level]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      if (!eng) return;

      if (showSplash) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          handleSplashDone();
        }
        return;
      }

      if (showGuide) {
        if (e.key === 'Escape') {
          handleCloseGuide();
        } else if ((e.key === 'Enter' || e.key === ' ') && hud.screen === 'TITLE') {
          e.preventDefault();
          handlePlayFromGuide();
        }
        return;
      }

      if (showLevelSelect) {
        if (e.key === 'Escape') handleCloseLevelSelect();
        return;
      }

      if (hud.screen === 'TITLE') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStart();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (hud.powerUpMode !== 'NONE') {
          eng.cancelPowerUp();
        } else if (hud.screen === 'PLAYING') {
          handlePause();
        } else if (hud.screen === 'PAUSED') {
          handleResume();
        }
        return;
      }

      if (hud.screen === 'PLAYING') {
        const lower = e.key.toLowerCase();
        if (lower === 'u' || ((e.ctrlKey || e.metaKey) && lower === 'z')) {
          e.preventDefault();
          handleUndo();
        } else if (lower === 'r') {
          handleRestart();
        } else if (lower === 'h') {
          handleHint();
        } else if (lower === 'm') {
          handleToggleMute();
        } else if (lower === 'b') {
          handleToggleBgm();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    hud.powerUpMode,
    hud.screen,
    showSplash,
    showGuide,
    showLevelSelect,
    handleSplashDone,
    handleCloseGuide,
    handleCloseLevelSelect,
    handleHint,
    handlePause,
    handlePlayFromGuide,
    handleRestart,
    handleResume,
    handleStart,
    handleToggleBgm,
    handleToggleMute,
    handleUndo,
  ]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#5ec6f2]">
      {/* Isolated Three.js WebGL canvas mount */}
      <div ref={canvasMountRef} className="fixed inset-0 w-full h-full z-0" />

      {hud.screen === 'TITLE' && !showLevelSelect && (
        <TitleOverlay
          currentLevel={progress.currentLevel}
          highestUnlocked={progress.highestUnlocked}
          bestScore={progress.bestScore}
          bgmMuted={progress.bgmMuted}
          onStart={handleStart}
          onOpenLevels={() => handleOpenLevelSelect('TITLE')}
          onOpenGuide={handleOpenGuide}
          onToggleBgm={handleToggleBgm}
        />
      )}

      {hud.screen !== 'TITLE' && (
        <GameHud
          hud={hud}
          muted={progress.muted}
          bgmMuted={progress.bgmMuted}
          powerUps={progress.powerUps}
          onUndo={handleUndo}
          onToggleMute={handleToggleMute}
          onToggleBgm={handleToggleBgm}
          onPause={handlePause}
          onHint={handleHint}
          onRestart={handleRestart}
          onHammer={handleHammer}
          onShuffle={handleShuffle}
          onMagic={handleMagic}
          onCancelPowerUp={() => engineRef.current?.cancelPowerUp()}
        />
      )}

      {hud.screen === 'VICTORY' && !showLevelSelect && (
        <VictoryModal
          hud={hud}
          onNext={handleNextLevel}
          onReplay={handleRestart}
          onOpenLevels={() => handleOpenLevelSelect('VICTORY')}
        />
      )}

      {hud.screen === 'GAME_OVER' && !showLevelSelect && (
        <GameOverModal
          hud={hud}
          onReplay={handleRestart}
          onOpenLevels={() => handleOpenLevelSelect('GAME_OVER')}
        />
      )}

      {hud.screen === 'PAUSED' && !showLevelSelect && !showGuide && (
        <PauseModal
          level={hud.level}
          onResume={handleResume}
          onReplay={handleRestart}
          onOpenLevels={() => handleOpenLevelSelect('PAUSED')}
          onOpenGuide={handleOpenGuide}
          onTitle={handleTitle}
        />
      )}

      {showLevelSelect && (
        <LevelSelectModal
          progress={progress}
          onSelect={handleSelectLevel}
          onClose={handleCloseLevelSelect}
        />
      )}

      {!showSplash && showGuide && (
        <HowToPlayModal
          currentLevel={progress.currentLevel}
          isOnTitle={hud.screen === 'TITLE'}
          hideGuideOnLaunch={Boolean(progress.hideGuideOnLaunch)}
          onToggleHideOnLaunch={handleToggleHideGuide}
          onPlay={handlePlayFromGuide}
          onClose={handleCloseGuide}
        />
      )}

      {showSplash && <SplashScreen onDone={handleSplashDone} />}
    </main>
  );
}
