import { useCallback, useEffect, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { ArenaCanvas, ArenaController } from './components/ArenaCanvas';
import { GameHud } from './components/GameHud';
import { BlessingsModal, EndModal, PauseModal, SettingsModal, UpgradeModal } from './components/Modals';
import { OfflineIndicator } from './components/OfflineIndicator';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { soundEngine } from './game/audio';
import { hapticsEngine } from './game/haptics';
import {
  clearLeaderboard,
  LeaderboardEntry,
  loadLeaderboard,
  loadPrefs,
  loadProgress,
  PlayerProgress,
  recordRunResult,
  sanitizePlayerName,
  savePrefs,
} from './game/storage';
import { BeastFormId, DifficultyId, FpsLimit, GamePhase, GraphicsQuality, HeroId, HudSnapshot, NightMode, RunStats, UpgradeId, UpgradeOption } from './game/types';
import { createInitialRelics, getAvailableUpgrades, pickUpgradeChoices } from './game/upgrades';

const INITIAL_HUD: HudSnapshot = {
  hero: 'SWORD',
  nightMode: '20MIN',
  arenaId: 'TARTARUS_PIT',
  arenaName: 'Tartarus Pit',
  equippedElement: null,
  hp: 4,
  maxHp: 4,
  soulHearts: 0,
  holyShieldReady: false,
  holyShieldProgress: 0,
  hasHolyShield: false,
  ammo: 8,
  maxAmmo: 8,
  isReloading: false,
  reloadProgress: 1,
  dashCharges: 3,
  maxDashCharges: 3,
  dashRechargeProgress: 1,
  slamCooldown: 0,
  slamMaxCooldown: 3.4,
  wave: 1,
  level: 1,
  xp: 0,
  nextLevelXp: 40,
  timeRemaining: 1200,
  nightDuration: 1200,
  endlessMode: false,
  isBossWave: false,
  enemiesRemaining: 5,
  threatLevel: 0,
  threatMult: 1,
  score: 0,
  combo: 0,
  comboTimerProgress: 0,
  boss: null,
  relics: createInitialRelics(),
  waveBanner: null,
  storedPowerUp: null,
  activePowerUp: null,
  stats: {
    wave: 1,
    level: 1,
    xp: 0,
    nextLevelXp: 40,
    timeRemaining: 1200,
    nightDuration: 1200,
    score: 0,
    enemiesSlain: 0,
    bossesDefeated: 0,
    bestCombo: 0,
    deflects: 0,
    elapsedSeconds: 0,
  },
};

function detectTouchCapable(): boolean {
  if (typeof window === 'undefined') return false;
  if (Capacitor.isNativePlatform()) return true;
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)
  );
}

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

export default function App() {
  const initialPrefs = useRef(loadPrefs());
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [selectedHero, setSelectedHero] = useState<HeroId>('SWORD');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyId>(
    initialPrefs.current.difficulty
  );
  const [selectedNightMode, setSelectedNightMode] = useState<NightMode>(
    initialPrefs.current.nightMode
  );
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState<boolean>(initialPrefs.current.muted);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(initialPrefs.current.musicEnabled);
  const [masterVolume, setMasterVolume] = useState<number>(initialPrefs.current.masterVolume);
  const [musicVolume, setMusicVolume] = useState<number>(initialPrefs.current.musicVolume);
  const [sfxVolume, setSfxVolume] = useState<number>(initialPrefs.current.sfxVolume);
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(initialPrefs.current.hapticsEnabled);
  const [autoAim, setAutoAim] = useState<boolean>(initialPrefs.current.autoAim);
  const [autoPlay, setAutoPlay] = useState<boolean>(initialPrefs.current.autoPlay);
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(
    initialPrefs.current.graphicsQuality
  );
  const [fpsLimit, setFpsLimit] = useState<FpsLimit>(initialPrefs.current.fpsLimit);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [touchControls, setTouchControls] = useState<boolean>(detectTouchCapable);
  const [upgradeChoices, setUpgradeChoices] = useState<UpgradeOption[]>([]);
  const [upgradeRerolls, setUpgradeRerolls] = useState<number>(2);
  const [clearedWave, setClearedWave] = useState<number>(1);
  const [upgradeReason, setUpgradeReason] = useState<'LEVEL' | 'CHEST'>('LEVEL');
  const [endStats, setEndStats] = useState<RunStats>(INITIAL_HUD.stats);
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [playerName, setPlayerName] = useState<string>(initialPrefs.current.playerName);
  const [latestEntryId, setLatestEntryId] = useState<string | null>(null);
  const [isNewHighScore, setIsNewHighScore] = useState<boolean>(false);

  const controllerRef = useRef<ArenaController | null>(null);
  const latestRelicsRef = useRef<Record<UpgradeId, number>>(createInitialRelics());
  const latestHeroRef = useRef<HeroId>('SWORD');
  const activeRunIdRef = useRef<string>('');
  const phaseRef = useRef<GamePhase>(phase);
  const settingsOpenRef = useRef<boolean>(settingsOpen);
  const blessingsReturnPhaseRef = useRef<'PLAYING' | 'PAUSED'>('PLAYING');
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);
  const pushedPlayHistoryRef = useRef<boolean>(false);

  phaseRef.current = phase;
  settingsOpenRef.current = settingsOpen;

  // Apply persisted audio & haptic preferences on mount
  useEffect(() => {
    soundEngine.setMasterVolume(initialPrefs.current.masterVolume);
    soundEngine.setMusicVolume(initialPrefs.current.musicVolume);
    soundEngine.setSfxVolume(initialPrefs.current.sfxVolume);
    soundEngine.setMuted(initialPrefs.current.muted);
    soundEngine.setMusicEnabled(initialPrefs.current.musicEnabled);
    hapticsEngine.setEnabled(initialPrefs.current.hapticsEnabled);
  }, []);

  // Persist preference changes
  useEffect(() => {
    savePrefs({
      muted,
      musicEnabled,
      masterVolume,
      musicVolume,
      sfxVolume,
      hapticsEnabled,
      autoAim,
      autoPlay,
      difficulty: selectedDifficulty,
      nightMode: selectedNightMode,
      graphicsQuality,
      fpsLimit,
      playerName: sanitizePlayerName(playerName),
    });
  }, [muted, musicEnabled, masterVolume, musicVolume, sfxVolume, hapticsEnabled, autoAim, autoPlay, selectedDifficulty, selectedNightMode, graphicsQuality, fpsLimit, playerName]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      soundEngine.unlock();
      if (e.pointerType === 'touch') {
        setTouchControls(true);
        controllerRef.current?.setTouchMode(true);
      }
    };
    const onKeyDown = () => {
      soundEngine.unlock();
    };
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('keydown', onKeyDown, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Native Android immersive status bar, splash screen, lifecycle pause & hardware Back button
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    void StatusBar.setOverlaysWebView({ overlay: true }).catch(() => {});
    void StatusBar.hide().catch(() => {});
    void SplashScreen.hide().catch(() => {});

    const backSub = CapApp.addListener('backButton', () => {
      if (settingsOpenRef.current) {
        setSettingsOpen(false);
        return;
      }
      const current = phaseRef.current;
      if (current === 'PLAYING') {
        setPhase('PAUSED');
      } else if (current === 'BLESSINGS') {
        setPhase(blessingsReturnPhaseRef.current);
      } else if (current === 'PAUSED') {
        setPhase('PLAYING');
      } else if (current === 'VICTORY' || current === 'GAME_OVER') {
        setPhase('TITLE');
      } else if (current === 'TITLE') {
        void CapApp.minimizeApp().catch(() => {});
      }
    });

    const stateSub = CapApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive && phaseRef.current === 'PLAYING') {
        setPhase('PAUSED');
      }
    });

    return () => {
      void backSub.then((h) => h.remove()).catch(() => {});
      void stateSub.then((h) => h.remove()).catch(() => {});
    };
  }, []);

  // Auto-pause on Android app switch / tab backgrounding
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden && phaseRef.current === 'PLAYING') {
        setPhase('PAUSED');
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  // Web/PWA Android hardware/gesture Back button handling: pause instead of exiting mid-combat
  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    if (phase === 'PLAYING' && !pushedPlayHistoryRef.current) {
      try {
        window.history.pushState({ cruciblePlaying: true }, '');
        pushedPlayHistoryRef.current = true;
      } catch {
        // Ignore history restrictions
      }
    } else if (phase === 'TITLE') {
      pushedPlayHistoryRef.current = false;
    }
  }, [phase]);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    const onPopState = () => {
      pushedPlayHistoryRef.current = false;
      if (phaseRef.current === 'PLAYING') {
        setPhase('PAUSED');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Screen Wake Lock during active combat so Android screen never dims mid-wave
  useEffect(() => {
    const releaseWakeLock = async () => {
      if (wakeLockRef.current) {
        try {
          await wakeLockRef.current.release();
        } catch {
          // Ignore release failures
        }
        wakeLockRef.current = null;
      }
    };

    const requestWakeLock = async () => {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
      };
      if (!nav.wakeLock || phaseRef.current !== 'PLAYING' || document.hidden) return;
      try {
        wakeLockRef.current = await nav.wakeLock.request('screen');
      } catch {
        // Wake lock not permitted or unsupported
      }
    };

    if (phase === 'PLAYING') {
      void requestWakeLock();
    } else {
      void releaseWakeLock();
    }

    const onVisibility = () => {
      if (!document.hidden && phaseRef.current === 'PLAYING') {
        void requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      void releaseWakeLock();
    };
  }, [phase]);

  const hasBoss = hud.isBossWave || Boolean(hud.boss);

  useEffect(() => {
    if (phase === 'TITLE') {
      soundEngine.setMusicState('TITLE');
    } else if (phase === 'PLAYING') {
      soundEngine.setMusicState(hasBoss ? 'BOSS' : 'COMBAT');
    } else if (phase === 'UPGRADE' || phase === 'PAUSED' || phase === 'BLESSINGS') {
      soundEngine.setMusicState('INTERMISSION');
    } else {
      soundEngine.setMusicState('OFF');
    }
  }, [phase, hasBoss]);

  const handleToggleMute = useCallback(() => {
    soundEngine.unlock();
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleToggleMusic = useCallback(() => {
    soundEngine.unlock();
    const nextMusic = soundEngine.toggleMusic();
    setMusicEnabled(nextMusic);
  }, []);

  const handleMasterVolumeChange = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    soundEngine.unlock();
    soundEngine.setMasterVolume(clamped);
    setMasterVolume(clamped);
    if (clamped > 0 && soundEngine.isMuted()) {
      soundEngine.setMuted(false);
      setMuted(false);
    }
  }, []);

  const handleMusicVolumeChange = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    soundEngine.unlock();
    soundEngine.setMusicVolume(clamped);
    setMusicVolume(clamped);
  }, []);

  const handleSfxVolumeChange = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    soundEngine.unlock();
    soundEngine.setSfxVolume(clamped);
    setSfxVolume(clamped);
  }, []);

  const handleToggleHaptics = useCallback(() => {
    const nextHaptics = hapticsEngine.toggle();
    setHapticsEnabled(nextHaptics);
  }, []);

  const handleToggleTouchControls = useCallback(() => {
    setTouchControls((prev) => {
      const next = !prev;
      controllerRef.current?.setTouchMode(next);
      return next;
    });
  }, []);

  const handleToggleAutoAim = useCallback(() => {
    setAutoAim((prev) => {
      const next = !prev;
      controllerRef.current?.setAutoAim(next);
      return next;
    });
  }, []);

  const handleToggleAutoPlay = useCallback(() => {
    setAutoPlay((prev) => {
      const next = !prev;
      controllerRef.current?.setAutoPlay(next);
      return next;
    });
  }, []);

  const handleStartGame = useCallback(() => {
    soundEngine.unlock();
    setIsNewHighScore(false);
    setLatestEntryId(null);
    activeRunIdRef.current = `run-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    latestHeroRef.current = selectedHero;
    latestRelicsRef.current = createInitialRelics();
    setUpgradeChoices([]);
    controllerRef.current?.setHero(selectedHero);
    controllerRef.current?.setDifficulty(selectedDifficulty);
    controllerRef.current?.setNightMode(selectedNightMode);
    controllerRef.current?.restartRun();
    controllerRef.current?.setTouchMode(touchControls);
    controllerRef.current?.setAutoAim(autoAim);
    controllerRef.current?.setAutoPlay(autoPlay);
    setPhase('PLAYING');
  }, [selectedHero, selectedDifficulty, selectedNightMode, touchControls, autoAim, autoPlay]);

  const handleHudUpdate = useCallback((snapshot: HudSnapshot) => {
    latestRelicsRef.current = snapshot.relics;
    latestHeroRef.current = snapshot.hero;
    setHud(snapshot);
  }, []);

  const handleWaveClear = useCallback((levelOrChest: number, isChest = false) => {
    const choices = pickUpgradeChoices(latestRelicsRef.current, 3, [], latestHeroRef.current);
    if (choices.length === 0) {
      return;
    }
    setClearedWave(levelOrChest);
    setUpgradeReason(isChest ? 'CHEST' : 'LEVEL');
    setUpgradeChoices(choices);
    setUpgradeRerolls(2);
    setPhase('UPGRADE');
  }, []);

  const handleRerollUpgrades = useCallback(() => {
    if (phaseRef.current !== 'UPGRADE' || upgradeRerolls <= 0) return;
    const availableCount = getAvailableUpgrades(latestRelicsRef.current, latestHeroRef.current).length;
    if (availableCount <= upgradeChoices.length) return;
    soundEngine.playPowerUpPickup();
    const excludeIds = upgradeChoices.map((c) => c.id);
    const nextChoices = pickUpgradeChoices(latestRelicsRef.current, 3, excludeIds, latestHeroRef.current);
    setUpgradeChoices(nextChoices);
    setUpgradeRerolls((prev) => Math.max(0, prev - 1));
  }, [upgradeRerolls, upgradeChoices]);

  const handleSelectUpgrade = useCallback((id: UpgradeId) => {
    if (phaseRef.current !== 'UPGRADE') return;
    controllerRef.current?.applyUpgrade(id);
    setUpgradeChoices([]);
    setPhase('PLAYING');
  }, []);

  const handleTogglePause = useCallback(() => {
    if (settingsOpenRef.current) {
      setSettingsOpen(false);
      return;
    }
    setPhase((prev) => (prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev));
  }, []);

  const handleOpenBlessings = useCallback(() => {
    setPhase((prev) => {
      if (prev === 'PLAYING' || prev === 'PAUSED') {
        blessingsReturnPhaseRef.current = prev;
        return 'BLESSINGS';
      }
      if (prev === 'BLESSINGS') {
        return blessingsReturnPhaseRef.current;
      }
      return prev;
    });
  }, []);

  const handleCloseBlessings = useCallback(() => {
    setPhase(blessingsReturnPhaseRef.current);
  }, []);

  const handleVictory = useCallback(
    (stats: RunStats) => {
      soundEngine.playVictoryFanfare();
      const result = recordRunResult(stats, true, {
        runId: activeRunIdRef.current || undefined,
        playerName,
        hero: latestHeroRef.current,
        difficulty: selectedDifficulty,
        nightMode: selectedNightMode,
      });
      setProgress(result.progress);
      setLeaderboard(result.leaderboard);
      setLatestEntryId(result.recordedEntryId);
      setIsNewHighScore(result.isNewHighScore);
      setEndStats(stats);
      setPhase('VICTORY');
    },
    [playerName, selectedDifficulty, selectedNightMode]
  );

  const handleGameOver = useCallback(
    (stats: RunStats) => {
      soundEngine.playDefeatToll();
      const result = recordRunResult(stats, false, {
        runId: activeRunIdRef.current || undefined,
        playerName,
        hero: latestHeroRef.current,
        difficulty: selectedDifficulty,
        nightMode: selectedNightMode,
      });
      setProgress(result.progress);
      setLeaderboard(result.leaderboard);
      setLatestEntryId(result.recordedEntryId);
      setIsNewHighScore(result.isNewHighScore);
      setEndStats(stats);
      setPhase('GAME_OVER');
    },
    [playerName, selectedDifficulty, selectedNightMode]
  );

  const handleClearLeaderboard = useCallback(() => {
    setLeaderboard(clearLeaderboard());
    setLatestEntryId(null);
  }, []);

  const handleContinueEndless = useCallback(() => {
    controllerRef.current?.continueEndless();
    setPhase('PLAYING');
  }, []);

  const handleQuitToTitle = useCallback(() => {
    setPhase('TITLE');
  }, []);

  const handleJoystick = useCallback((x: number, y: number, active: boolean) => {
    controllerRef.current?.setJoystick(x, y, active);
  }, []);

  const handleAttackHeld = useCallback((held: boolean) => {
    controllerRef.current?.setAttackHeld(held);
  }, []);

  const handleAttackTap = useCallback(() => {
    controllerRef.current?.triggerAttack();
  }, []);

  const handleReload = useCallback(() => {
    controllerRef.current?.triggerReload();
  }, []);

  const handleDash = useCallback(() => {
    controllerRef.current?.triggerDash();
  }, []);

  const handleSlam = useCallback(() => {
    controllerRef.current?.triggerSlam();
  }, []);

  const handleUsePowerUp = useCallback(() => {
    controllerRef.current?.triggerPowerUp();
  }, []);

  const handleShapeshift = useCallback((form?: BeastFormId) => {
    controllerRef.current?.triggerShapeshift(form);
  }, []);

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden touch-none bg-[#090b0f]">
      <OfflineIndicator />

      <ArenaCanvas
        phase={phase}
        graphicsQuality={graphicsQuality}
        fpsLimit={fpsLimit}
        autoAim={autoAim}
        autoPlay={autoPlay}
        onHudUpdate={handleHudUpdate}
        onWaveClear={handleWaveClear}
        onVictory={handleVictory}
        onGameOver={handleGameOver}
        onTogglePause={handleTogglePause}
        onToggleBlessings={handleOpenBlessings}
        controllerRef={controllerRef}
      />

      {phase === 'TITLE' && (
        <TitleScreen
          selectedHero={selectedHero}
          onSelectHero={setSelectedHero}
          selectedDifficulty={selectedDifficulty}
          onSelectDifficulty={setSelectedDifficulty}
          selectedNightMode={selectedNightMode}
          onSelectNightMode={setSelectedNightMode}
          onStart={handleStartGame}
          muted={muted}
          musicEnabled={musicEnabled}
          autoAim={autoAim}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onToggleAutoAim={handleToggleAutoAim}
          onOpenSettings={() => setSettingsOpen(true)}
          settingsOpen={settingsOpen}
          isTouchDevice={touchControls}
          progress={progress}
          leaderboard={leaderboard}
          highlightedEntryId={latestEntryId}
          playerName={playerName}
          onChangePlayerName={setPlayerName}
          onClearLeaderboard={handleClearLeaderboard}
        />
      )}

      {phase !== 'TITLE' && (
        <GameHud
          hud={hud}
          touchControls={touchControls}
          autoAim={autoAim}
          autoPlay={autoPlay}
          onToggleTouchControls={handleToggleTouchControls}
          onToggleAutoAim={handleToggleAutoAim}
          onToggleAutoPlay={handleToggleAutoPlay}
          onUsePowerUp={handleUsePowerUp}
          onShapeshift={handleShapeshift}
          onOpenBlessings={handleOpenBlessings}
          onPause={handleTogglePause}
        />
      )}

      {phase === 'PLAYING' && touchControls && (
        <TouchControls
          hud={hud}
          onJoystick={handleJoystick}
          onAttackHeld={handleAttackHeld}
          onAttackTap={handleAttackTap}
          onReload={handleReload}
          onDash={handleDash}
          onSlam={handleSlam}
          onUsePowerUp={handleUsePowerUp}
        />
      )}

      {phase === 'UPGRADE' && (
        <UpgradeModal
          levelReached={clearedWave}
          upgradeReason={upgradeReason}
          choices={upgradeChoices}
          relics={hud.relics}
          rerollsLeft={upgradeRerolls}
          canReroll={
            upgradeRerolls > 0 &&
            getAvailableUpgrades(hud.relics, hud.hero).length > upgradeChoices.length
          }
          autoPlay={autoPlay}
          onReroll={handleRerollUpgrades}
          onSelect={handleSelectUpgrade}
        />
      )}

      {phase === 'PAUSED' && (
        <PauseModal
          blessingCount={Object.values(hud.relics).filter((rank) => rank > 0).length}
          hapticsEnabled={hapticsEnabled}
          hapticsSupported={hapticsEngine.isSupported()}
          onViewBlessings={handleOpenBlessings}
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleHaptics={handleToggleHaptics}
          onResume={handleTogglePause}
          onRestart={handleStartGame}
          onQuitToTitle={handleQuitToTitle}
        />
      )}

      {phase === 'BLESSINGS' && (
        <BlessingsModal
          hud={hud}
          returnLabel={blessingsReturnPhaseRef.current === 'PAUSED' ? 'Back to Pause' : 'Back to Battle'}
          onClose={handleCloseBlessings}
        />
      )}

      {(phase === 'VICTORY' || phase === 'GAME_OVER') && (
        <EndModal
          variant={phase}
          hero={hud.hero}
          stats={endStats}
          bestScore={progress.bestScore}
          isNewHighScore={isNewHighScore}
          onPlayAgain={handleStartGame}
          onContinueEndless={phase === 'VICTORY' ? handleContinueEndless : undefined}
          onTitleScreen={handleQuitToTitle}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          graphicsQuality={graphicsQuality}
          fpsLimit={fpsLimit}
          muted={muted}
          musicEnabled={musicEnabled}
          masterVolume={masterVolume}
          musicVolume={musicVolume}
          sfxVolume={sfxVolume}
          touchControls={touchControls}
          autoAim={autoAim}
          autoPlay={autoPlay}
          hapticsEnabled={hapticsEnabled}
          hapticsSupported={hapticsEngine.isSupported()}
          onChangeGraphics={setGraphicsQuality}
          onChangeFps={setFpsLimit}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onChangeMasterVolume={handleMasterVolumeChange}
          onChangeMusicVolume={handleMusicVolumeChange}
          onChangeSfxVolume={handleSfxVolumeChange}
          onToggleTouchControls={handleToggleTouchControls}
          onToggleAutoAim={handleToggleAutoAim}
          onToggleAutoPlay={handleToggleAutoPlay}
          onToggleHaptics={handleToggleHaptics}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </main>
  );
}
