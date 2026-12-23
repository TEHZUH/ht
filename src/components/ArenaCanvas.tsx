import React, { useEffect, useRef } from 'react';
import { ArenaEngine } from '../game/engine';
import { soundEngine } from '../game/audio';
import { BeastFormId, DifficultyId, FpsLimit, GamePhase, GraphicsQuality, HeroId, HudSnapshot, NightMode, RunStats, UpgradeId } from '../game/types';

export interface ArenaController {
  setHero: (hero: HeroId) => void;
  setDifficulty: (difficulty: DifficultyId) => void;
  setNightMode: (mode: NightMode) => void;
  restartRun: () => void;
  applyUpgrade: (id: UpgradeId) => void;
  continueEndless: () => void;
  setJoystick: (x: number, y: number, active: boolean) => void;
  setAttackHeld: (held: boolean) => void;
  triggerAttack: () => void;
  triggerReload: () => void;
  triggerShapeshift: (form?: BeastFormId) => void;
  triggerDash: () => void;
  triggerSlam: () => void;
  triggerPowerUp: () => void;
  setTouchMode: (enabled: boolean) => void;
  setAutoAim: (enabled: boolean) => void;
  setAutoPlay: (enabled: boolean) => void;
}

interface ArenaCanvasProps {
  phase: GamePhase;
  graphicsQuality: GraphicsQuality;
  fpsLimit: FpsLimit;
  autoAim: boolean;
  autoPlay: boolean;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onWaveClear: (wave: number, isBossWave: boolean) => void;
  onVictory: (stats: RunStats) => void;
  onGameOver: (stats: RunStats) => void;
  onTogglePause: () => void;
  onToggleBlessings: () => void;
  controllerRef: React.MutableRefObject<ArenaController | null>;
}

export const ArenaCanvas: React.FC<ArenaCanvasProps> = React.memo(({
  phase,
  graphicsQuality,
  fpsLimit,
  autoAim,
  autoPlay,
  onHudUpdate,
  onWaveClear,
  onVictory,
  onGameOver,
  onTogglePause,
  onToggleBlessings,
  controllerRef,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ArenaEngine | null>(null);
  const phaseRef = useRef<GamePhase>(phase);
  const graphicsQualityRef = useRef<GraphicsQuality>(graphicsQuality);
  const fpsLimitRef = useRef<FpsLimit>(fpsLimit);
  const autoAimRef = useRef<boolean>(autoAim);
  const autoPlayRef = useRef<boolean>(autoPlay);
  const resetDoubleTapRef = useRef<(() => void) | null>(null);
  const resizeCanvasRef = useRef<(() => void) | null>(null);
  const callbacksRef = useRef({ onHudUpdate, onWaveClear, onVictory, onGameOver, onTogglePause, onToggleBlessings });

  phaseRef.current = phase;
  graphicsQualityRef.current = graphicsQuality;
  fpsLimitRef.current = fpsLimit;
  autoAimRef.current = autoAim;
  autoPlayRef.current = autoPlay;
  callbacksRef.current = { onHudUpdate, onWaveClear, onVictory, onGameOver, onTogglePause, onToggleBlessings };

  useEffect(() => {
    const engine = new ArenaEngine({
      onHudUpdate: (snap) => callbacksRef.current.onHudUpdate(snap),
      onWaveClear: (wave, isBoss) => callbacksRef.current.onWaveClear(wave, isBoss),
      onVictory: (stats) => callbacksRef.current.onVictory(stats),
      onGameOver: (stats) => callbacksRef.current.onGameOver(stats),
    });
    engine.setGraphicsQuality(graphicsQualityRef.current);
    engine.setAutoAim(autoAimRef.current);
    engine.setAutoPlay(autoPlayRef.current);
    engineRef.current = engine;

    controllerRef.current = {
      setHero: (hero: HeroId) => {
        engine.setHero(hero);
      },
      setDifficulty: (difficulty: DifficultyId) => {
        engine.setDifficulty(difficulty);
      },
      setNightMode: (mode: NightMode) => {
        engine.setNightMode(mode);
      },
      restartRun: () => {
        soundEngine.unlock();
        engine.resetRun();
      },
      applyUpgrade: (id: UpgradeId) => {
        soundEngine.unlock();
        engine.applyUpgrade(id);
      },
      continueEndless: () => {
        soundEngine.unlock();
        engine.continueEndless();
      },
      setJoystick: (x: number, y: number, active: boolean) => {
        engine.setJoystick(x, y, active);
      },
      setAttackHeld: (held: boolean) => {
        soundEngine.unlock();
        engine.setTouchMode(true);
        engine.input.attackHeld = held;
      },
      triggerAttack: () => {
        soundEngine.unlock();
        engine.setTouchMode(true);
        engine.triggerAttack();
      },
      triggerReload: () => {
        soundEngine.unlock();
        engine.triggerReload();
      },
      triggerShapeshift: (form?: BeastFormId) => {
        soundEngine.unlock();
        engine.triggerShapeshift(form);
      },
      triggerDash: () => {
        soundEngine.unlock();
        engine.setTouchMode(true);
        engine.triggerDash();
      },
      triggerSlam: () => {
        soundEngine.unlock();
        engine.setTouchMode(true);
        engine.triggerSlam();
      },
      triggerPowerUp: () => {
        soundEngine.unlock();
        engine.triggerPowerUp();
      },
      setTouchMode: (enabled: boolean) => {
        engine.setTouchMode(enabled);
      },
      setAutoAim: (enabled: boolean) => {
        engine.setAutoAim(enabled);
      },
      setAutoPlay: (enabled: boolean) => {
        engine.setAutoPlay(enabled);
      },
    };

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let cssW = 1;
    let cssH = 1;
    let dpr = 1;

    const applyCanvasSize = () => {
      const nextW = Math.max(1, Math.floor(cssW * dpr));
      const nextH = Math.max(1, Math.floor(cssH * dpr));
      if (canvas.width !== nextW) canvas.width = nextW;
      if (canvas.height !== nextH) canvas.height = nextH;
    };

    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      cssW = Math.max(1, rect.width);
      cssH = Math.max(1, rect.height);
      const q = graphicsQualityRef.current;
      if (q === 'LOW') {
        dpr = 0.75;
      } else if (q === 'MEDIUM') {
        dpr = 1;
      } else {
        const cap = cssW * cssH > 1_400_000 ? 1.2 : 1.35;
        dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, cap));
      }
      applyCanvasSize();
      engine.setViewportSize(rect.width, rect.height);
    };

    resizeCanvasRef.current = handleResize;
    handleResize();
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    type DirKey = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
    const DOUBLE_TAP_WINDOW_MS = 270;
    let lastTapDir: DirKey | null = null;
    let lastTapTime = 0;

    const resetDoubleTap = () => {
      lastTapDir = null;
      lastTapTime = 0;
    };
    resetDoubleTapRef.current = resetDoubleTap;

    const handleDirectionDown = (dir: DirKey, isRepeat: boolean) => {
      if (dir === 'UP') engine.input.up = true;
      else if (dir === 'DOWN') engine.input.down = true;
      else if (dir === 'LEFT') engine.input.left = true;
      else engine.input.right = true;

      if (isRepeat) return;
      const now = performance.now();
      if (lastTapDir === dir && now - lastTapTime <= DOUBLE_TAP_WINDOW_MS) {
        resetDoubleTap();
        const dx = (engine.input.right ? 1 : 0) - (engine.input.left ? 1 : 0);
        const dy = (engine.input.down ? 1 : 0) - (engine.input.up ? 1 : 0);
        engine.triggerDash(dx, dy);
      } else {
        lastTapDir = dir;
        lastTapTime = now;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'Escape') {
        if (phaseRef.current === 'PLAYING' || phaseRef.current === 'PAUSED') {
          e.preventDefault();
          resetDoubleTap();
          engine.clearInputs();
          callbacksRef.current.onTogglePause();
        }
        return;
      }
      if (code === 'KeyB' || code === 'Tab') {
        if (phaseRef.current === 'PLAYING') {
          e.preventDefault();
          resetDoubleTap();
          engine.clearInputs();
          callbacksRef.current.onToggleBlessings();
        }
        return;
      }

      if (phaseRef.current !== 'PLAYING') return;

      soundEngine.unlock();
      if (code === 'KeyW' || code === 'ArrowUp') handleDirectionDown('UP', e.repeat);
      if (code === 'KeyS' || code === 'ArrowDown') handleDirectionDown('DOWN', e.repeat);
      if (code === 'KeyA' || code === 'ArrowLeft') handleDirectionDown('LEFT', e.repeat);
      if (code === 'KeyD' || code === 'ArrowRight') handleDirectionDown('RIGHT', e.repeat);

      if (code === 'Space' || code === 'KeyE') {
        e.preventDefault();
        if (!e.repeat) engine.triggerSlam();
      }
      if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK') {
        e.preventDefault();
        if (!e.repeat) {
          resetDoubleTap();
          engine.triggerDash();
        }
      }
      if (code === 'KeyJ') {
        engine.input.attackHeld = true;
        if (!e.repeat) engine.triggerAttack();
      }
      if (code === 'KeyR') {
        e.preventDefault();
        if (!e.repeat) engine.triggerReload();
      }
      if (code === 'Digit1' && !e.repeat) engine.triggerShapeshift('LION');
      if (code === 'Digit2' && !e.repeat) engine.triggerShapeshift('BOAR');
      if (code === 'Digit3' && !e.repeat) engine.triggerShapeshift('EAGLE');
      if (code === 'Digit4' && !e.repeat) engine.triggerShapeshift('WOLF');
      if (code === 'KeyQ' || code === 'KeyF') {
        e.preventDefault();
        if (!e.repeat) engine.triggerPowerUp();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') engine.input.up = false;
      if (code === 'KeyS' || code === 'ArrowDown') engine.input.down = false;
      if (code === 'KeyA' || code === 'ArrowLeft') engine.input.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') engine.input.right = false;
      if (code === 'KeyJ') engine.input.attackHeld = false;
    };

    const onBlur = () => {
      resetDoubleTap();
      engine.clearInputs();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    let rafId = 0;
    let lastTime = performance.now();
    let lastFrameDone = performance.now();
    let lastGpPoll = 0;
    let gpPauseWasDown = false;
    let avgFrameMs = 16.6;
    let lastDprAdjust = performance.now();

    const frame = (now: number) => {
      const targetFps = fpsLimitRef.current;
      if (targetFps > 0) {
        const targetMs = 1000 / targetFps;
        if (now - lastFrameDone < targetMs - 1.5) {
          rafId = requestAnimationFrame(frame);
          return;
        }
      }
      lastFrameDone = now;

      const elapsed = (now - lastTime) / 1000;
      const rawDt = Number.isFinite(elapsed) && elapsed > 0 ? elapsed : targetFps > 0 ? 1 / targetFps : 1 / 60;
      lastTime = now;

      if (
        now - lastGpPoll >= 100 &&
        typeof navigator !== 'undefined' &&
        typeof navigator.getGamepads === 'function'
      ) {
        lastGpPoll = now;
        const pads = navigator.getGamepads();
        let startDown = false;
        for (let i = 0; i < pads.length; i++) {
          const gp = pads[i];
          if (gp && gp.connected && gp.buttons[9]?.pressed) {
            startDown = true;
            break;
          }
        }
        if (startDown && !gpPauseWasDown) {
          if (phaseRef.current === 'PLAYING' || phaseRef.current === 'PAUSED') {
            engine.clearInputs();
            callbacksRef.current.onTogglePause();
          }
        }
        gpPauseWasDown = startDown;
      }

      if (phaseRef.current === 'PLAYING') {
        const frameMs = Math.min(60, rawDt * 1000);
        avgFrameMs = avgFrameMs * 0.9 + frameMs * 0.1;
        const dprTargetMs = targetFps > 0 ? Math.max(14, 1000 / targetFps) : 16.6;
        if (
          graphicsQualityRef.current === 'HIGH' &&
          avgFrameMs > dprTargetMs + 5 &&
          dpr > 1.0 &&
          now - lastDprAdjust > 1500
        ) {
          dpr = Math.max(1.0, Math.round((dpr - 0.15) * 100) / 100);
          lastDprAdjust = now;
          applyCanvasSize();
        }
        engine.update(rawDt);
      }

      if (phaseRef.current !== 'TITLE') {
        engine.render(ctx, dpr);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      resizeCanvasRef.current = null;
      resetDoubleTapRef.current = null;
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [controllerRef]);

  useEffect(() => {
    engineRef.current?.setGraphicsQuality(graphicsQuality);
    resizeCanvasRef.current?.();
  }, [graphicsQuality]);

  useEffect(() => {
    engineRef.current?.setAutoAim(autoAim);
  }, [autoAim]);

  useEffect(() => {
    engineRef.current?.setAutoPlay(autoPlay);
  }, [autoPlay]);

  useEffect(() => {
    if (phase !== 'PLAYING') {
      resetDoubleTapRef.current?.();
      engineRef.current?.clearInputs();
    }
  }, [phase]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch') return;
    const engine = engineRef.current;
    const canvas = canvasRef.current;
    if (!engine || !canvas) return;
    engine.setTouchMode(false);
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    engine.input.mouseScreenX = sx;
    engine.input.mouseScreenY = sy;
    engine.input.hasMouseMoved = true;
    const world = engine.screenToWorld(sx, sy);
    engine.input.mouseWorldX = world.x;
    engine.input.mouseWorldY = world.y;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch') return;
    const engine = engineRef.current;
    if (!engine || phaseRef.current !== 'PLAYING') return;
    soundEngine.unlock();
    handlePointerMove(e);
    if (e.button === 0) {
      engine.input.attackHeld = true;
      engine.triggerAttack();
    } else if (e.button === 2) {
      engine.triggerDash();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch') return;
    const engine = engineRef.current;
    if (!engine) return;
    if (e.button === 0) {
      engine.input.attackHeld = false;
    }
  };

  return (
    <div ref={containerRef} className="fixed inset-0 w-full h-full select-none touch-none bg-[#090b0f]">
      <canvas
        ref={canvasRef}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onContextMenu={(e) => e.preventDefault()}
        className="block w-full h-full touch-none cursor-crosshair"
      />
    </div>
  );
});

