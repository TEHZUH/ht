import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Crosshair, Crown, Music, Settings, Trash2, Trophy, Volume2, VolumeX } from 'lucide-react';
import comicBackdrop from '../assets/images/crucible_comic_backdrop_1794523920859.jpg';
import { LeaderboardEntry, PlayerProgress } from '../game/storage';
import { drawHero3DModel } from '../game/heroModels3d';
import { DifficultyId, HeroId, NightMode } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  selectedHero: HeroId;
  onSelectHero: (hero: HeroId) => void;
  selectedDifficulty: DifficultyId;
  onSelectDifficulty: (difficulty: DifficultyId) => void;
  selectedNightMode: NightMode;
  onSelectNightMode: (mode: NightMode) => void;
  onStart: () => void;
  muted: boolean;
  musicEnabled: boolean;
  autoAim: boolean;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleAutoAim: () => void;
  onOpenSettings: () => void;
  settingsOpen: boolean;
  isTouchDevice: boolean;
  progress: PlayerProgress;
  leaderboard: LeaderboardEntry[];
  highlightedEntryId: string | null;
  playerName: string;
  onChangePlayerName: (name: string) => void;
  onClearLeaderboard: () => void;
}

const NIGHT_MODE_OPTIONS: {
  id: NightMode;
  label: string;
  detail: string;
}[] = [
  {
    id: '20MIN',
    label: '20 Min · Full day',
    detail: 'Classic Till Hades Returns Survival',
  },
  {
    id: '10MIN',
    label: '10 Min · Quick day',
    detail: '2x Faster Escalation',
  },
];

const DIFFICULTY_OPTIONS: {
  id: DifficultyId;
  label: string;
  detail: string;
  activeBg: string;
}[] = [
  {
    id: 'EASY',
    label: 'Easy',
    detail: '5 Hearts · Lighter Foes',
    activeBg: 'bg-emerald-400 text-[#0a0a0c]',
  },
  {
    id: 'NORMAL',
    label: 'Normal',
    detail: '4 Hearts · Night Pit',
    activeBg: 'bg-yellow-400 text-[#0a0a0c]',
  },
  {
    id: 'HARD',
    label: 'Hard',
    detail: '3 Hearts · 1.4x Score',
    activeBg: 'bg-red-500 text-white',
  },
];

const HERO_OPTIONS: {
  id: HeroId;
  name: string;
  weapon: string;
  perk: string;
  badgeBg: string;
}[] = [
  {
    id: 'SWORD',
    name: 'Achilles',
    weapon: 'Sword',
    perk: '3-Hit Cleave & Parry',
    badgeBg: 'bg-blue-600 text-white',
  },
  {
    id: 'BOOMERANG',
    name: 'Atalanta',
    weapon: 'Boomerang',
    perk: 'Curving Return Arc',
    badgeBg: 'bg-emerald-600 text-white',
  },
  {
    id: 'SLINGSHOT',
    name: 'Odysseus',
    weapon: 'Slingshot',
    perk: 'Rapid Ricochet & Scatter',
    badgeBg: 'bg-red-600 text-white',
  },
  {
    id: 'SCYTHE',
    name: 'Thanatos',
    weapon: 'Scythe',
    perk: 'Reap Cleave & Soul Vortex',
    badgeBg: 'bg-purple-600 text-white',
  },
  {
    id: 'SHIELD',
    name: 'Ajax',
    weapon: 'Shield',
    perk: 'Bash & Ricochet Aspis',
    badgeBg: 'bg-sky-600 text-white',
  },
  {
    id: 'SPEAR',
    name: 'Leonidas',
    weapon: 'Spear',
    perk: 'Long Piercing Thrust',
    badgeBg: 'bg-rose-700 text-white',
  },
  {
    id: 'STAFF',
    name: 'Circe',
    weapon: 'Staff',
    perk: 'Homing Hex & Summons',
    badgeBg: 'bg-teal-600 text-white',
  },
  {
    id: 'SEER',
    name: 'The Divine Seer',
    weapon: 'Oracle',
    perk: "Channels Gods' Powers From Within",
    badgeBg: 'bg-indigo-600 text-white',
  },
  {
    id: 'WHIP',
    name: 'Bellerophon',
    weapon: 'Whip',
    perk: 'Long Cracked Lash & Tip Crit',
    badgeBg: 'bg-amber-700 text-white',
  },
  {
    id: 'SHIFTER',
    name: 'Proteus',
    weapon: 'Beastform',
    perk: 'Shapeshifts Between 4 Beasts',
    badgeBg: 'bg-emerald-700 text-white',
  },
  {
    id: 'GAUNTLETS',
    name: 'Heracles',
    weapon: 'Gauntlets',
    perk: '3-Hit Uppercut & Crater Slam',
    badgeBg: 'bg-amber-600 text-white',
  },
  {
    id: 'LYRE',
    name: 'Orpheus',
    weapon: 'Lyre',
    perk: 'Sonic Wave Arcs & Tempo',
    badgeBg: 'bg-rose-600 text-white',
  },
];

const HERO_PORTRAIT_FRAMING: Record<
  HeroId,
  { angle: number; offsetX: number; offsetY: number; scaleMult: number }
> = {
  SWORD: { angle: 0.72, offsetX: -0.05, offsetY: 0.18, scaleMult: 0.94 },
  BOOMERANG: { angle: 0.78, offsetX: 0.0, offsetY: 0.19, scaleMult: 0.96 },
  SLINGSHOT: { angle: 0.72, offsetX: -0.04, offsetY: 0.18, scaleMult: 0.96 },
  SCYTHE: { angle: 0.82, offsetX: 0.01, offsetY: 0.17, scaleMult: 0.92 },
  SHIELD: { angle: 0.76, offsetX: -0.04, offsetY: 0.17, scaleMult: 0.96 },
  SPEAR: { angle: 0.54, offsetX: -0.1, offsetY: 0.16, scaleMult: 0.85 },
  STAFF: { angle: 0.68, offsetX: -0.07, offsetY: 0.18, scaleMult: 0.90 },
  SEER: { angle: 0.78, offsetX: -0.04, offsetY: 0.19, scaleMult: 0.92 },
  WHIP: { angle: 0.64, offsetX: -0.08, offsetY: 0.17, scaleMult: 0.90 },
  SHIFTER: { angle: 0.72, offsetX: -0.02, offsetY: 0.08, scaleMult: 1.04 },
  GAUNTLETS: { angle: 0.76, offsetX: -0.03, offsetY: 0.17, scaleMult: 0.96 },
  LYRE: { angle: 0.68, offsetX: -0.04, offsetY: 0.17, scaleMult: 0.98 },
};

const Hero3DPortrait: React.FC<{
  hero: HeroId;
  animated?: boolean;
  className?: string;
}> = ({ hero, animated = false, className = 'w-11 h-11 sm:w-12 sm:h-12' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const framing = HERO_PORTRAIT_FRAMING[hero];
    let rafId = 0;

    const drawFrame = (timeSec: number) => {
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(36, Math.round(rect.width) || 48);
      const cssH = Math.max(36, Math.round(rect.height) || 48);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      // Subtle comic spotlight backdrop behind 3D champion
      const bgGrad = ctx.createRadialGradient(
        cssW * 0.5,
        cssH * 0.44,
        cssW * 0.06,
        cssW * 0.5,
        cssH * 0.5,
        cssW * 0.72
      );
      bgGrad.addColorStop(0, '#fffbeb');
      bgGrad.addColorStop(0.65, '#f5ebd0');
      bgGrad.addColorStop(1, '#dfd0aa');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cssW, cssH);

      const size = Math.min(cssW, cssH);
      const yaw = framing.angle + (animated ? Math.sin(timeSec * 1.7) * 0.24 : 0);

      // Soft ground shadow under champion
      ctx.fillStyle = 'rgba(10, 10, 12, 0.22)';
      ctx.beginPath();
      ctx.ellipse(
        cssW * (0.5 + framing.offsetX),
        cssH * (0.5 + framing.offsetY + 0.08),
        size * 0.26,
        size * 0.1,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      drawHero3DModel(ctx, {
        hero,
        beastForm: 'LION',
        x: cssW * (0.5 + framing.offsetX),
        y: cssH * (0.5 + framing.offsetY),
        angle: yaw,
        radius: size * 0.24 * framing.scaleMult,
        time: timeSec,
        vx: 0,
        vy: 0,
        squashX: 1,
        squashY: 1,
        alpha: 1,
        hitFlash: false,
        attackTimer: 0,
        attackDuration: 0.2,
        comboStep: 0,
        element: null,
        elementMeta: null,
        weaponOut: false,
      });

      ctx.restore();
    };

    if (!animated) {
      drawFrame(0.85);
      return;
    }

    const start = performance.now();
    const tick = (now: number) => {
      drawFrame((now - start) / 1000);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hero, animated]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block rounded-[2px] ${className}`}
    />
  );
};

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedHero,
  onSelectHero,
  selectedDifficulty,
  onSelectDifficulty,
  selectedNightMode,
  onSelectNightMode,
  onStart,
  muted,
  musicEnabled,
  autoAim,
  onToggleMute,
  onToggleMusic,
  onToggleAutoAim,
  onOpenSettings,
  settingsOpen,
  isTouchDevice,
  progress,
  leaderboard,
  highlightedEntryId,
  playerName,
  onChangePlayerName,
  onClearLeaderboard,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [championMenuOpen, setChampionMenuOpen] = useState(false);
  const [boardFilter, setBoardFilter] = useState<'ALL' | DifficultyId>('ALL');
  const [confirmClearBoard, setConfirmClearBoard] = useState(false);
  const championDropdownRef = useRef<HTMLDivElement | null>(null);
  const activeHero = HERO_OPTIONS.find((h) => h.id === selectedHero) ?? HERO_OPTIONS[0];

  const filteredLeaderboard = useMemo(() => {
    if (boardFilter === 'ALL') return leaderboard;
    return leaderboard.filter((entry) => entry.difficulty === boardFilter);
  }, [boardFilter, leaderboard]);

  useEffect(() => {
    if (!confirmClearBoard) return;
    const t = window.setTimeout(() => setConfirmClearBoard(false), 3500);
    return () => window.clearTimeout(t);
  }, [confirmClearBoard]);

  useEffect(() => {
    if (!championMenuOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (championDropdownRef.current && !championDropdownRef.current.contains(e.target as Node)) {
        setChampionMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [championMenuOpen]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (settingsOpen) return;
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') return;
      if (e.code === 'Escape' && championMenuOpen) {
        e.preventDefault();
        setChampionMenuOpen(false);
        return;
      }
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        e.preventDefault();
        const idx = HERO_OPTIONS.findIndex((h) => h.id === selectedHero);
        const nextIdx =
          (idx + (e.code === 'ArrowRight' ? 1 : HERO_OPTIONS.length - 1)) % HERO_OPTIONS.length;
        onSelectHero(HERO_OPTIONS[nextIdx].id);
        return;
      }
      if (e.code === 'Enter' || e.code === 'Space') {
        if (championMenuOpen) return;
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'BUTTON' && e.code === 'Space') return;
        if (document.activeElement?.getAttribute('role') === 'radio') return;
        if (document.activeElement?.getAttribute('role') === 'option') return;
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [championMenuOpen, onSelectHero, onStart, selectedHero, settingsOpen]);

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#0a0a0c] overflow-y-auto overflow-x-hidden select-none border-[5px] sm:border-[8px] border-[#0a0a0c]">
      {/* CSS Fallback atmospheric gradient */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 72% 48%, rgba(234, 88, 12, 0.28) 0%, rgba(20, 22, 30, 0.96) 52%, #0a0a0c 100%)',
        }}
      />

      {/* Generated Comic Book Arena Backdrop */}
      {!imgFailed && (
        <img
          src={comicBackdrop}
          alt="Comic book illustration of a sunken gladiatorial arena"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="fixed inset-0 w-full h-full object-cover object-center pointer-events-none"
        />
      )}

      {/* Inked Halftone Scrim for Title & Control Legibility */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(10, 10, 12, 0.95) 0%, rgba(10, 10, 12, 0.84) 55%, rgba(10, 10, 12, 0.58) 100%)',
        }}
      />

      {/* Inner Comic Panel Hairline */}
      <div className="fixed inset-1.5 sm:inset-2 border-2 border-[#faf3e0]/20 pointer-events-none z-20" />

      {/* Top Utility Row (Non-overlapping header strip) */}
      <div
        className="relative z-30 w-full flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 px-2.5 pt-2 sm:px-6 sm:pt-3.5 short:pt-1.5 shrink-0"
        style={{
          paddingTop: 'max(0.45rem, env(safe-area-inset-top))',
          paddingLeft: 'max(0.65rem, env(safe-area-inset-left))',
          paddingRight: 'max(0.65rem, env(safe-area-inset-right))',
        }}
      >
        <div className="px-2 py-0.5 sm:px-3 sm:py-1 bg-yellow-400 text-[#0a0a0c] comic-panel-sm -skew-x-6 shrink-0">
          <span className="block skew-x-6 text-[10px] sm:text-xs font-extrabold tracking-widest uppercase whitespace-nowrap">
            Issue #1<span className="hidden min-[380px]:inline"> · Hades Time Arena</span>
          </span>
        </div>

        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={musicEnabled ? 'Disable gladiator music' : 'Enable gladiator music'}
            className={`flex items-center justify-center gap-1.5 min-h-[36px] min-w-[36px] sm:min-h-[42px] px-2 sm:px-3.5 py-1 sm:py-1.5 rounded-sm text-xs sm:text-sm font-bold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 comic-btn ${
              musicEnabled && !muted
                ? 'bg-yellow-400 text-[#0a0a0c] hover:bg-yellow-300'
                : 'bg-[#faf3e0] text-[#0a0a0c] hover:bg-yellow-300'
            }`}
          >
            <Music className={`w-4 h-4 ${musicEnabled && !muted ? 'text-[#0a0a0c]' : 'text-red-600'}`} />
            <span className="hidden sm:inline">{musicEnabled ? 'Music On' : 'Music Off'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex items-center justify-center gap-1.5 min-h-[36px] min-w-[36px] sm:min-h-[42px] px-2 sm:px-3.5 py-1 sm:py-1.5 rounded-sm bg-[#faf3e0] text-[#0a0a0c] hover:bg-yellow-300 text-xs sm:text-sm font-bold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 comic-btn"
          >
            {muted ? <VolumeX className="w-4 h-4 text-red-600" /> : <Volume2 className="w-4 h-4 text-[#0a0a0c]" />}
            <span className="hidden sm:inline">{muted ? 'Muted' : 'Sound On'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleAutoAim}
            aria-label={autoAim ? 'Disable auto-aim' : 'Enable auto-aim'}
            title={autoAim ? 'Auto-Aim: On' : 'Auto-Aim: Off'}
            className={`flex items-center justify-center gap-1.5 min-h-[36px] min-w-[36px] sm:min-h-[42px] px-2 sm:px-3.5 py-1 sm:py-1.5 rounded-sm text-xs sm:text-sm font-bold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 comic-btn ${
              autoAim
                ? 'bg-yellow-400 text-[#0a0a0c] hover:bg-yellow-300'
                : 'bg-[#faf3e0] text-[#0a0a0c] hover:bg-yellow-300'
            }`}
          >
            <Crosshair className={`w-4 h-4 ${autoAim ? 'text-[#0a0a0c]' : 'text-[#475569]'}`} />
            <span className="hidden md:inline">{autoAim ? 'Auto-Aim On' : 'Auto-Aim Off'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open graphics and FPS settings"
            className="flex items-center justify-center gap-1.5 min-h-[36px] min-w-[36px] sm:min-h-[42px] px-2 sm:px-3.5 py-1 sm:py-1.5 rounded-sm bg-sky-400 text-[#0a0a0c] hover:bg-sky-300 text-xs sm:text-sm font-bold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 comic-btn"
          >
            <Settings className="w-4 h-4 stroke-[2.3]" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </div>

      {/* Main Responsive Content Container (Fits single viewport on desktop & mobile portrait/landscape) */}
      <div className="relative z-10 w-full max-w-6xl mx-auto my-auto px-3 py-1.5 sm:px-6 sm:py-3 short:py-1 lg:px-12 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-5 short:gap-3 lg:gap-8 items-center">
        {/* Left Column: Masthead, Premise & Launch Action */}
        <div className="sm:col-span-5 flex flex-col items-start min-w-0">
          {/* Bespoke Comic SVG Masthead */}
          <svg
            viewBox="0 0 540 270"
            className="w-full max-w-[330px] min-[390px]:max-w-[370px] sm:max-w-[420px] short:max-w-[300px] md:max-w-[480px] lg:max-w-[540px] h-auto mb-1.5 sm:mb-2.5 short:mb-1"
            role="img"
            aria-label="Hades Time Arena"
          >
            <defs>
              <linearGradient id="comicGold" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="50%" stopColor="#facc15" />
                <stop offset="100%" stopColor="#ea580c" />
              </linearGradient>
              <linearGradient id="scytheBladeSpine" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#64748b" />
                <stop offset="50%" stopColor="#334155" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
              <linearGradient id="scytheBlade" x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="32%" stopColor="#e2e8f0" />
                <stop offset="72%" stopColor="#94a3b8" />
                <stop offset="100%" stopColor="#334155" />
              </linearGradient>
              <linearGradient id="shaft3D" x1="0%" y1="20%" x2="100%" y2="35%">
                <stop offset="0%" stopColor="#451a03" />
                <stop offset="30%" stopColor="#92400e" />
                <stop offset="52%" stopColor="#d97706" />
                <stop offset="78%" stopColor="#78350f" />
                <stop offset="100%" stopColor="#291002" />
              </linearGradient>
              <radialGradient id="goldCollar3D" cx="35%" cy="30%" r="68%">
                <stop offset="0%" stopColor="#fef9c3" />
                <stop offset="40%" stopColor="#facc15" />
                <stop offset="78%" stopColor="#ca8a04" />
                <stop offset="100%" stopColor="#713f12" />
              </radialGradient>
              <linearGradient id="cloak3D" x1="12%" y1="8%" x2="88%" y2="92%">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="32%" stopColor="#1e293b" />
                <stop offset="72%" stopColor="#0f172a" />
                <stop offset="100%" stopColor="#020617" />
              </linearGradient>
              <linearGradient id="hood3D" x1="15%" y1="5%" x2="85%" y2="95%">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="38%" stopColor="#1e293b" />
                <stop offset="76%" stopColor="#0f172a" />
                <stop offset="100%" stopColor="#020617" />
              </linearGradient>
              <radialGradient id="hoodCavity" cx="50%" cy="55%" r="55%">
                <stop offset="0%" stopColor="#000000" />
                <stop offset="70%" stopColor="#020617" />
                <stop offset="100%" stopColor="#0f172a" />
              </radialGradient>
              <radialGradient id="skull3D" cx="38%" cy="32%" r="65%">
                <stop offset="0%" stopColor="#fffbeb" />
                <stop offset="48%" stopColor="#f3e8d0" />
                <stop offset="82%" stopColor="#c2b49a" />
                <stop offset="100%" stopColor="#786b56" />
              </radialGradient>
              <radialGradient id="reaperEyeGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="40%" stopColor="#fde047" />
                <stop offset="78%" stopColor="#ef4444" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="reaperAura" cx="46%" cy="46%" r="52%">
                <stop offset="0%" stopColor="#ef4444" stopOpacity="0.58" />
                <stop offset="52%" stopColor="#f59e0b" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#0a0a0c" stopOpacity="0" />
              </radialGradient>
              <filter id="reaperDepthShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="4" dy="6" stdDeviation="3.5" floodColor="#000000" floodOpacity="0.65" />
              </filter>
            </defs>

            {/* Grim Reaper with Scythe */}
            <g>
              {/* Crimson & Gold 3D Atmospheric Aura */}
              <circle cx="96" cy="140" r="106" fill="url(#reaperAura)" />

              {/* Grounded 3D Cast Shadow Under Cloak */}
              <ellipse cx="96" cy="259" rx="68" ry="8" fill="#000000" opacity="0.6" />

              {/* 3D Scythe Strapped Across His Back (behind cloak & hood) */}
              <g filter="url(#reaperDepthShadow)">
                {/* Unbroken Scythe Shaft Diagonally Behind Back */}
                <path
                  d="M16 252 L176 34"
                  fill="none"
                  stroke="#0a0a0c"
                  strokeWidth="13.5"
                  strokeLinecap="round"
                />
                <path
                  d="M16 252 L176 34"
                  fill="none"
                  stroke="url(#shaft3D)"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                {/* Specular Wood Pole Highlight */}
                <path
                  d="M15 248 L174 38"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  opacity="0.45"
                />

                {/* Upper Thick Beveled Blade Spine */}
                <path
                  d="M177 34 C132 2, 46 10, 6 76 C48 34, 120 24, 173 42 Z"
                  fill="url(#scytheBladeSpine)"
                  stroke="#0a0a0c"
                  strokeWidth="5"
                  strokeLinejoin="round"
                />
                {/* Lower Gleaming Hollow-Ground Cutting Face */}
                <path
                  d="M173 42 C120 24, 48 34, 6 76 C46 44, 116 38, 169 54 Z"
                  fill="url(#scytheBlade)"
                  stroke="#0a0a0c"
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />
                {/* Crisp Specular Bevel Ridge & Razor Edge Highlight */}
                <path
                  d="M169 41 C118 23, 52 32, 12 72"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  opacity="0.95"
                />
                <path
                  d="M166 52 C114 36, 54 43, 16 71"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  opacity="0.65"
                />

                {/* Beveled Gold Collar */}
                <circle cx="173" cy="44" r="9" fill="url(#goldCollar3D)" stroke="#0a0a0c" strokeWidth="3.5" />
                <circle cx="170.5" cy="41.5" r="2.2" fill="#ffffff" opacity="0.8" />
              </g>

              {/* Tattered Reaper Cloak & Flowing 3D Robes (centered at x=96) */}
              <path
                d="M96 76 C62 80, 48 106, 42 150 L28 248 L50 234 L64 258 L82 238 L96 262 L110 238 L128 258 L142 234 L164 248 L150 150 C144 106, 130 80, 96 76 Z"
                fill="url(#cloak3D)"
                stroke="#0a0a0c"
                strokeWidth="5"
                strokeLinejoin="round"
                filter="url(#reaperDepthShadow)"
              />
              {/* Deep Sculpted Cloak Fold Shadows (3D Drapery Troughs) */}
              <path
                d="M72 138 C64 178, 56 212, 50 234 L64 254 C70 214, 76 178, 82 140 Z"
                fill="#020617"
                opacity="0.58"
              />
              <path
                d="M110 140 C116 178, 122 214, 128 254 L142 234 C136 212, 128 178, 120 138 Z"
                fill="#020617"
                opacity="0.52"
              />
              {/* Cloak Lit Ridge Highlights & Left Rim Light */}
              <path
                d="M62 140 C55 174, 48 206, 42 232"
                fill="none"
                stroke="#64748b"
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity="0.7"
              />
              <path
                d="M96 142 C96 178, 96 212, 96 254"
                fill="none"
                stroke="#475569"
                strokeWidth="3"
                strokeLinecap="round"
                opacity="0.75"
              />
              <path
                d="M46 130 C42 166, 36 206, 30 242"
                fill="none"
                stroke="#fb923c"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.45"
              />

              {/* Draped Collar Mantle Cast Shadow on Torso */}
              <path
                d="M50 128 C68 148, 124 148, 142 128 L138 146 C118 160, 74 160, 54 144 Z"
                fill="#020617"
                opacity="0.65"
              />

              {/* Pointed Hood Outer Silhouette with 3D Volume (centered at x=96) */}
              <path
                d="M96 48 C60 50, 42 84, 46 128 C64 142, 128 142, 146 128 C150 84, 132 50, 96 48 Z"
                fill="url(#hood3D)"
                stroke="#0a0a0c"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              {/* Hood Rim Fold & Torch Rim Highlight */}
              <path
                d="M88 54 C62 60, 52 88, 54 122"
                fill="none"
                stroke="#64748b"
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity="0.7"
              />
              <path
                d="M96 51 C68 54, 48 80, 48 118"
                fill="none"
                stroke="#fde047"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.4"
              />

              {/* Deep Receding 3D Shadow Cavity Inside Hood */}
              <ellipse cx="96" cy="100" rx="33" ry="33" fill="url(#hoodCavity)" stroke="#0a0a0c" strokeWidth="3.5" />

              {/* Sculpted 3D Skull Face (centered at x=96) */}
              <path
                d="M72 96 C72 75, 120 75, 120 96 C120 107, 113 114, 109 119 L107 130 L85 130 L83 119 C79 114, 72 107, 72 96 Z"
                fill="url(#skull3D)"
                stroke="#0a0a0c"
                strokeWidth="3.5"
                strokeLinejoin="round"
                filter="url(#reaperDepthShadow)"
              />
              {/* Hood Brow Cast Shadow Across Upper Cranium */}
              <path
                d="M73 90 C80 76, 112 76, 119 90 C110 84, 82 84, 73 90 Z"
                fill="#020617"
                opacity="0.58"
              />
              {/* Cheekbone & Temple Depth Shading */}
              <path
                d="M75 102 C79 109, 84 112, 86 118 L84 112 C80 108, 76 105, 75 102 Z"
                fill="#786b56"
                opacity="0.6"
              />
              <path
                d="M117 102 C113 109, 108 112, 106 118 L108 112 C112 108, 116 105, 117 102 Z"
                fill="#574c3d"
                opacity="0.65"
              />
              {/* Skull Brow Specular Highlight */}
              <path
                d="M81 88 C87 83, 100 83, 106 87"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.7"
              />

              {/* Recessed 3D Eye Sockets & Glowing Amber Reaper Eyes */}
              <ellipse cx="85" cy="98" rx="7.2" ry="6.2" fill="#0a0a0c" stroke="#574c3d" strokeWidth="1.2" />
              <ellipse cx="107" cy="98" rx="7.2" ry="6.2" fill="#0a0a0c" stroke="#574c3d" strokeWidth="1.2" />
              <circle cx="85" cy="98" r="6" fill="url(#reaperEyeGlow)" />
              <circle cx="107" cy="98" r="6" fill="url(#reaperEyeGlow)" />
              <circle cx="85" cy="98" r="2.6" fill="#fef08a" />
              <circle cx="107" cy="98" r="2.6" fill="#fef08a" />

              {/* Nasal Cavity & Shaded Teeth */}
              <polygon points="96,104 92,112 100,112" fill="#0a0a0c" />
              <rect x="85" y="120" width="22" height="9" rx="1.5" fill="#d6cbb2" stroke="#0a0a0c" strokeWidth="2" />
              <path
                d="M90 120 L90 129 M96 120 L96 129 M102 120 L102 129 M85 124.5 L107 124.5"
                stroke="#0a0a0c"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </g>

            {/* Solid Ink Drop Shadow Wordmark */}
            <text
              x="222"
              y="128"
              fill="#0a0a0c"
              fontFamily="Bangers, Impact, sans-serif"
              fontSize="74"
              letterSpacing="4"
            >
              HADES
            </text>
            <text
              x="222"
              y="196"
              fill="#0a0a0c"
              fontFamily="Bangers, Impact, sans-serif"
              fontSize="54"
              letterSpacing="3"
            >
              TIME ARENA
            </text>
            {/* Main Inked Comic Wordmark */}
            <text
              x="215"
              y="121"
              fill="url(#comicGold)"
              stroke="#0a0a0c"
              strokeWidth="5"
              paintOrder="stroke"
              fontFamily="Bangers, Impact, sans-serif"
              fontSize="74"
              letterSpacing="4"
            >
              HADES
            </text>
            <text
              x="215"
              y="189"
              fill="url(#comicGold)"
              stroke="#0a0a0c"
              strokeWidth="4.5"
              paintOrder="stroke"
              fontFamily="Bangers, Impact, sans-serif"
              fontSize="54"
              letterSpacing="3"
            >
              TIME ARENA
            </text>
          </svg>

          <div className="bg-[#faf3e0] text-[#0a0a0c] comic-panel comic-halftone px-2.5 py-1.5 sm:px-4 sm:py-2.5 short:px-2.5 short:py-1.5 w-full max-w-lg mb-1.5 sm:mb-3.5 short:mb-2">
            <p className="text-[11px] sm:text-xs lg:text-sm short:text-[11px] font-semibold leading-snug">
              Survive the night by torchlight, gather XP gems to forge blessings, and defeat rotating Underworld bosses including Kronos, Hydra, Asterion, and Typhon until Lord Hades appears.
            </p>
          </div>

          {/* Desktop/Tablet/Landscape Primary CTA & Best Score */}
          <div className="hidden sm:flex flex-wrap items-center gap-2.5 sm:gap-3 w-full">
            <button
              type="button"
              onClick={onStart}
              className="min-h-[46px] short:min-h-[40px] md:min-h-[50px] px-6 md:px-8 py-2 short:py-1.5 md:py-2.5 rounded-sm bg-yellow-400 hover:bg-yellow-300 text-[#0a0a0c] font-display text-xl short:text-lg md:text-2xl tracking-wider transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 comic-btn focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-300"
            >
              Enter Night
            </button>

            {progress.bestScore > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs lg:text-sm font-bold text-[#faf3e0] tabular-nums">
                <span className="text-yellow-400 uppercase tracking-wide">Best</span>
                <span className="font-mono">{progress.bestScore.toLocaleString()}</span>
                <span aria-hidden="true" className="text-[#faf3e0]/40">·</span>
                <span>Lv.{progress.bestLevel}</span>
                {progress.bestTimeSurvived > 0 && (
                  <>
                    <span aria-hidden="true" className="text-[#faf3e0]/40">·</span>
                    <span className="font-mono">
                      {Math.floor(progress.bestTimeSurvived / 60)}:{(progress.bestTimeSurvived % 60).toString().padStart(2, '0')}
                    </span>
                  </>
                )}
                {progress.victories > 0 && (
                  <>
                    <span aria-hidden="true" className="text-[#faf3e0]/40">·</span>
                    <span className="text-emerald-400">{progress.victories} Wins</span>
                  </>
                )}
              </div>
            )}
          </div>

          <p className="hidden sm:block mt-2 short:mt-1.5 text-[11px] md:text-xs short:text-[10px] font-medium text-[#e7e0d0] tracking-wide leading-snug">
            {isTouchDevice
              ? 'Left Thumb Move · Attack / Auto-Aim · Reload · Dash · Slam · Controller Supported'
              : 'WASD Move · Mouse / Auto-Aim · Left Click Attack · R Reload · Shift / Double-Tap Dash · Space Slam · Q Power-Up'}
          </p>
        </div>

        {/* Right Column: Champion Dropdown, Difficulty & Survival Mode */}
        <div className="sm:col-span-7 flex flex-col gap-2 sm:gap-3 short:gap-1.5 w-full max-w-xl sm:max-w-none min-w-0">
          {/* Champion Dropdown Selector */}
          <div ref={championDropdownRef} className="relative w-full z-20">
            <label
              id="champion-select-label"
              className="block text-[10px] sm:text-xs font-extrabold uppercase tracking-widest text-yellow-400 mb-0.5 sm:mb-1.5 short:mb-0.5"
            >
              Choose Your Champion
            </label>
            <button
              type="button"
              aria-labelledby="champion-select-label"
              aria-haspopup="listbox"
              aria-expanded={championMenuOpen}
              onClick={() => setChampionMenuOpen((prev) => !prev)}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 sm:px-4 sm:py-2.5 short:py-1.5 min-h-[46px] sm:min-h-[54px] short:min-h-[44px] rounded-sm bg-yellow-400 hover:bg-yellow-300 text-[#0a0a0c] transition-colors duration-150 cursor-pointer comic-btn"
            >
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <div className="p-0.5 bg-[#faf3e0] border-2 border-[#0a0a0c] rounded-sm shrink-0 overflow-hidden">
                  <Hero3DPortrait
                    hero={activeHero.id}
                    animated
                    className="w-11 h-11 sm:w-14 sm:h-14 short:w-10 short:h-10"
                  />
                </div>
                <div className="flex flex-col items-start text-left min-w-0">
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <span className="font-display text-base sm:text-2xl short:text-lg tracking-wide leading-none">
                      {activeHero.name}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 text-[9px] sm:text-[11px] font-extrabold uppercase tracking-wider border-2 border-[#0a0a0c] ${activeHero.badgeBg}`}
                    >
                      {activeHero.weapon}
                    </span>
                  </div>
                  <span className="text-[10px] sm:text-xs font-bold text-[#0a0a0c]/80 leading-tight mt-0.5 truncate max-w-full">
                    {activeHero.perk}
                  </span>
                </div>
              </div>
              <ChevronDown
                className={`w-5 h-5 stroke-[2.75] shrink-0 transition-transform duration-150 ${
                  championMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {championMenuOpen && (
              <div
                role="listbox"
                aria-labelledby="champion-select-label"
                className="absolute left-0 right-0 top-full mt-1.5 max-h-[min(280px,46dvh)] overflow-y-auto touch-pan-y bg-[#faf3e0] text-[#0a0a0c] comic-panel p-1.5 flex flex-col gap-1.5 z-40"
              >
                {HERO_OPTIONS.map((hero) => {
                  const active = selectedHero === hero.id;
                  return (
                    <button
                      key={hero.id}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        onSelectHero(hero.id);
                        setChampionMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 sm:py-2 min-h-[42px] rounded-sm text-left border-2 border-[#0a0a0c] transition-colors duration-100 cursor-pointer ${
                        active
                          ? 'bg-yellow-400 text-[#0a0a0c]'
                          : 'bg-white hover:bg-yellow-100 text-[#0a0a0c]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-0.5 bg-[#faf3e0] border-2 border-[#0a0a0c] rounded-sm shrink-0 overflow-hidden">
                          <Hero3DPortrait hero={hero.id} className="w-10 h-10 sm:w-12 sm:h-12" />
                        </div>
                        <div className="flex flex-col items-start min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-display text-base sm:text-lg tracking-wide leading-none">
                              {hero.name}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider border-2 border-[#0a0a0c] ${hero.badgeBg}`}
                            >
                              {hero.weapon}
                            </span>
                          </div>
                          <span className="text-[11px] font-bold text-[#0a0a0c]/80 leading-tight mt-0.5">
                            {hero.perk}
                          </span>
                        </div>
                      </div>
                      {active && <Check className="w-5 h-5 stroke-[3] shrink-0 text-[#0a0a0c]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Difficulty Selector */}
          <div className="w-full">
            <p className="text-[10px] sm:text-xs font-extrabold uppercase tracking-widest text-yellow-400 mb-0.5 sm:mb-1.5 short:mb-0.5">
              Difficulty
            </p>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5" role="radiogroup" aria-label="Choose difficulty">
              {DIFFICULTY_OPTIONS.map((diff) => {
                const active = selectedDifficulty === diff.id;
                return (
                  <button
                    key={diff.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onSelectDifficulty(diff.id)}
                    className={`flex flex-col items-start text-left px-2 py-1 sm:px-3 sm:py-2 short:py-1 min-h-[40px] sm:min-h-[44px] short:min-h-[38px] rounded-sm transition-all duration-150 cursor-pointer comic-btn ${
                      active
                        ? `${diff.activeBg} ring-2 ring-white -translate-y-0.5`
                        : 'bg-[#faf3e0] text-[#0a0a0c] hover:bg-yellow-100 opacity-90'
                    }`}
                  >
                    <span className="font-display text-sm sm:text-lg short:text-sm tracking-wide leading-none mb-0.5">
                      {diff.label}
                    </span>
                    <span
                      className={`text-[9px] min-[390px]:text-[10px] sm:text-[11px] short:text-[9px] font-bold leading-tight ${
                        active && diff.id === 'HARD' ? 'text-white/90' : 'text-[#0a0a0c]/75'
                      }`}
                    >
                      {diff.detail}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Night Duration Mode */}
          <div className="w-full">
            <p className="text-[10px] sm:text-xs font-extrabold uppercase tracking-widest text-yellow-400 mb-0.5 sm:mb-1.5 short:mb-0.5">
              Survival Mode
            </p>
            <div className="grid grid-cols-2 gap-1.5 sm:gap-2.5" role="radiogroup" aria-label="Choose night duration">
              {NIGHT_MODE_OPTIONS.map((mode) => {
                const active = selectedNightMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onSelectNightMode(mode.id)}
                    className={`flex flex-col items-start text-left px-2 py-1 sm:px-3.5 sm:py-2 short:py-1 min-h-[40px] sm:min-h-[44px] short:min-h-[38px] rounded-sm transition-all duration-150 cursor-pointer comic-btn ${
                      active
                        ? 'bg-sky-400 text-[#0a0a0c] ring-2 ring-white -translate-y-0.5'
                        : 'bg-[#faf3e0] text-[#0a0a0c] hover:bg-yellow-100 opacity-90'
                    }`}
                  >
                    <span className="font-display text-sm sm:text-lg short:text-sm tracking-wide leading-none mb-0.5">
                      {mode.label}
                    </span>
                    <span className="text-[9px] min-[390px]:text-[10px] sm:text-[11px] short:text-[9px] font-bold text-[#0a0a0c]/75 leading-tight">
                      {mode.detail}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Portrait Primary CTA & Best Score */}
          <div className="flex sm:hidden flex-wrap items-center gap-2.5 pt-0.5">
            <button
              type="button"
              onClick={onStart}
              className="min-h-[44px] px-6 py-2 rounded-sm bg-yellow-400 hover:bg-yellow-300 text-[#0a0a0c] font-display text-xl tracking-wider transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 comic-btn focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-300"
            >
              Enter Night
            </button>

            {progress.bestScore > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#faf3e0] tabular-nums">
                <span className="text-yellow-400 uppercase tracking-wide">Best</span>
                <span className="font-mono">{progress.bestScore.toLocaleString()}</span>
                <span aria-hidden="true" className="text-[#faf3e0]/40">·</span>
                <span>Lv.{progress.bestLevel}</span>
                {progress.victories > 0 && (
                  <>
                    <span aria-hidden="true" className="text-[#faf3e0]/40">·</span>
                    <span className="text-emerald-400">{progress.victories} Wins</span>
                  </>
                )}
              </div>
            )}
          </div>

          <p className="sm:hidden text-[10px] font-medium text-[#e7e0d0] tracking-wide leading-snug">
            {isTouchDevice
              ? 'Left Thumb Move · Attack / Auto-Aim · Reload · Dash · Slam · Controller Supported'
              : 'WASD Move · Mouse / Auto-Aim · Left Click Attack · R Reload · Shift / Double-Tap Dash · Space Slam · Q Power-Up'}
          </p>
        </div>

        {/* High Score Leaderboard Panel */}
        <section
          aria-label="High score leaderboard"
          className="sm:col-span-12 w-full bg-[#faf3e0] text-[#0a0a0c] comic-panel comic-halftone p-2.5 sm:p-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b-2 border-[#0a0a0c]">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 bg-yellow-400 border-2 border-[#0a0a0c] rounded-sm shrink-0">
                <Trophy className="w-4 h-4 text-[#0a0a0c]" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-lg sm:text-xl tracking-wide leading-none text-[#0a0a0c]">
                  High Score Leaderboard
                </h2>
                <p className="text-[10px] sm:text-[11px] font-bold text-[#475569] leading-tight">
                  Top {filteredLeaderboard.length} Arena Runs
                  {progress.totalSlain > 0 ? ` · ${progress.totalSlain.toLocaleString()} Total Slain` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {/* Editable Champion Callsign */}
              <label className="flex items-center gap-1.5 bg-white border-2 border-[#0a0a0c] rounded-sm px-2 py-0.5 text-[11px] font-bold">
                <span className="text-[#475569] uppercase tracking-wider text-[9px] sm:text-[10px]">Name</span>
                <input
                  type="text"
                  value={playerName}
                  maxLength={18}
                  aria-label="Champion callsign"
                  onChange={(e) => onChangePlayerName(e.target.value)}
                  onBlur={(e) => {
                    if (!e.target.value.trim()) onChangePlayerName('Champion');
                  }}
                  placeholder="Champion"
                  className="w-24 sm:w-28 bg-transparent text-[#0a0a0c] font-extrabold text-xs outline-none"
                />
              </label>

              {/* Difficulty Filter */}
              <div className="flex items-center gap-1" role="group" aria-label="Filter leaderboard by difficulty">
                {(['ALL', 'EASY', 'NORMAL', 'HARD'] as const).map((diffKey) => {
                  const active = boardFilter === diffKey;
                  const label = diffKey === 'ALL' ? 'All' : diffKey === 'EASY' ? 'Easy' : diffKey === 'NORMAL' ? 'Normal' : 'Hard';
                  return (
                    <button
                      key={diffKey}
                      type="button"
                      onClick={() => setBoardFilter(diffKey)}
                      className={`px-2 py-1 rounded-sm text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wide border-2 border-[#0a0a0c] transition-colors cursor-pointer ${
                        active
                          ? 'bg-yellow-400 text-[#0a0a0c]'
                          : 'bg-white text-[#0a0a0c] hover:bg-yellow-100'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {leaderboard.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirmClearBoard) {
                      onClearLeaderboard();
                      setConfirmClearBoard(false);
                    } else {
                      setConfirmClearBoard(true);
                    }
                  }}
                  title={confirmClearBoard ? 'Click again to clear all scores' : 'Clear leaderboard'}
                  className={`flex items-center gap-1 px-2 py-1 rounded-sm text-[10px] sm:text-[11px] font-extrabold uppercase border-2 border-[#0a0a0c] transition-colors cursor-pointer ${
                    confirmClearBoard
                      ? 'bg-red-600 text-white hover:bg-red-500'
                      : 'bg-white text-[#0a0a0c] hover:bg-red-100'
                  }`}
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{confirmClearBoard ? 'Confirm' : 'Clear'}</span>
                </button>
              )}
            </div>
          </div>

          {filteredLeaderboard.length === 0 ? (
            <div className="bg-white/85 border-2 border-dashed border-[#0a0a0c]/35 rounded-sm px-3 py-3 text-center">
              <p className="text-xs sm:text-sm font-bold text-[#0a0a0c]">
                {leaderboard.length === 0
                  ? 'No runs recorded yet. Enter the Night to claim #1 on the leaderboard!'
                  : `No ${boardFilter.toLowerCase()} difficulty runs recorded yet.`}
              </p>
            </div>
          ) : (
            <div className="max-h-[168px] sm:max-h-[188px] overflow-y-auto pr-0.5 space-y-1">
              {filteredLeaderboard.map((entry, idx) => {
                const heroMeta = HERO_OPTIONS.find((h) => h.id === entry.hero) ?? HERO_OPTIONS[0];
                const isHighlighted = highlightedEntryId === entry.id;
                const rankBg =
                  idx === 0
                    ? 'bg-yellow-400 text-[#0a0a0c]'
                    : idx === 1
                      ? 'bg-slate-200 text-[#0a0a0c]'
                      : idx === 2
                        ? 'bg-amber-600 text-white'
                        : 'bg-[#0a0a0c] text-[#faf3e0]';
                const diffBadge =
                  entry.difficulty === 'HARD'
                    ? 'bg-red-500 text-white'
                    : entry.difficulty === 'EASY'
                      ? 'bg-emerald-400 text-[#0a0a0c]'
                      : 'bg-yellow-300 text-[#0a0a0c]';
                const mins = Math.floor(entry.elapsedSeconds / 60);
                const secs = (entry.elapsedSeconds % 60).toString().padStart(2, '0');
                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-sm border-2 border-[#0a0a0c] ${
                      isHighlighted ? 'bg-yellow-100 ring-2 ring-yellow-400' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
                      <span
                        className={`inline-flex items-center justify-center w-6 h-6 rounded-sm border-2 border-[#0a0a0c] font-mono text-[11px] font-extrabold shrink-0 ${rankBg}`}
                      >
                        {idx + 1}
                      </span>
                      <span className="font-extrabold text-xs sm:text-sm truncate max-w-[96px] sm:max-w-[130px]">
                        {entry.playerName}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider border border-[#0a0a0c] shrink-0 ${heroMeta.badgeBg}`}
                      >
                        {heroMeta.name}
                      </span>
                      <span
                        className={`hidden min-[460px]:inline-block px-1.5 py-0.5 text-[9px] font-extrabold uppercase border border-[#0a0a0c] shrink-0 ${diffBadge}`}
                      >
                        {entry.difficulty} · {entry.nightMode === '10MIN' ? '10m' : '20m'}
                      </span>
                      {entry.isVictory && (
                        <span
                          title="Conquered Lord Hades"
                          className="inline-flex items-center gap-0.5 px-1 py-0.5 bg-yellow-400 text-[#0a0a0c] border border-[#0a0a0c] text-[9px] font-extrabold uppercase shrink-0"
                        >
                          <Crown className="w-2.5 h-2.5" />
                          <span className="hidden md:inline">Win</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3 shrink-0 tabular-nums">
                      <span className="hidden sm:inline text-[11px] font-bold text-[#475569] font-mono">
                        Wv.{entry.wave} · Lv.{entry.level}
                      </span>
                      <span className="text-[11px] font-bold text-[#475569] font-mono">
                        {mins}:{secs}
                      </span>
                      <span className="font-mono font-extrabold text-xs sm:text-sm text-[#0a0a0c] min-w-[54px] text-right">
                        {entry.score.toLocaleString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
