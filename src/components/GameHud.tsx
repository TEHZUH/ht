import React from 'react';
import { Bot, Crosshair, Droplets, Flame, Gamepad2, Heart, Pause, Shield, Skull, Snowflake, Sparkles, Sword, Swords, Zap } from 'lucide-react';
import { POWERUP_META } from '../game/powerups';
import { BeastFormId, HudSnapshot, PowerUpKind, WeaponElement } from '../game/types';
import { DEFAULT_WEAPON_META, ELEMENTAL_WEAPONS } from '../game/weapons';

const BEAST_FORMS: {
  id: BeastFormId;
  keyLabel: string;
  label: string;
  activeClass: string;
}[] = [
  { id: 'LION', keyLabel: '1', label: 'Lion', activeClass: 'bg-amber-400 text-[#0a0a0c]' },
  { id: 'BOAR', keyLabel: '2', label: 'Boar', activeClass: 'bg-orange-500 text-white' },
  { id: 'EAGLE', keyLabel: '3', label: 'Eagle', activeClass: 'bg-sky-400 text-[#0a0a0c]' },
  { id: 'WOLF', keyLabel: '4', label: 'Wolf', activeClass: 'bg-emerald-400 text-[#0a0a0c]' },
];

interface GameHudProps {
  hud: HudSnapshot;
  touchControls: boolean;
  autoAim: boolean;
  autoPlay: boolean;
  onToggleTouchControls: () => void;
  onToggleAutoAim: () => void;
  onToggleAutoPlay: () => void;
  onUsePowerUp: () => void;
  onShapeshift?: (form?: BeastFormId) => void;
  onOpenBlessings: () => void;
  onPause: () => void;
}

function renderPowerIcon(kind: PowerUpKind | null) {
  switch (kind) {
    case 'ZEUS_FURY':
      return <Zap className="w-4 h-4 shrink-0 stroke-[2.5]" />;
    case 'AEGIS_WARD':
      return <Shield className="w-4 h-4 shrink-0 stroke-[2.5]" />;
    case 'AMBROSIA_SURGE':
      return <Heart className="w-4 h-4 shrink-0 stroke-[2.5]" />;
    case 'ARES_BLOODLUST':
      return <Flame className="w-4 h-4 shrink-0 stroke-[2.5]" />;
    case 'BLADE_VORTEX':
      return <Swords className="w-4 h-4 shrink-0 stroke-[2.5]" />;
    case 'RICOCHET_BLADE':
      return <Sword className="w-4 h-4 shrink-0 stroke-[2.5]" />;
    default:
      return <Sparkles className="w-4 h-4 shrink-0" />;
  }
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = React.memo(({
  hud,
  touchControls,
  autoAim,
  autoPlay,
  onToggleTouchControls,
  onToggleAutoAim,
  onToggleAutoPlay,
  onUsePowerUp,
  onShapeshift,
  onOpenBlessings,
  onPause,
}) => {
  const activeBlessingCount = Object.values(hud.relics).filter((rank) => rank > 0).length;
  const slamReady = hud.slamCooldown <= 0.05;
  const slamPct = slamReady
    ? 100
    : Math.max(0, Math.min(100, (1 - hud.slamCooldown / hud.slamMaxCooldown) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.nextLevelXp)) * 100));

  const storedMeta = hud.storedPowerUp ? POWERUP_META[hud.storedPowerUp] : null;
  const activeMeta = hud.activePowerUp ? POWERUP_META[hud.activePowerUp.kind] : null;
  const weaponMeta = hud.equippedElement
    ? ELEMENTAL_WEAPONS[hud.hero][hud.equippedElement]
    : null;
  const weaponName = weaponMeta ? weaponMeta.name : DEFAULT_WEAPON_META[hud.hero].name;

  function renderElementIcon(el: WeaponElement | null) {
    switch (el) {
      case 'FIRE':
        return <Flame className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />;
      case 'WATER':
        return <Droplets className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />;
      case 'ICE':
        return <Snowflake className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />;
      case 'LIGHTNING':
        return <Zap className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />;
      case 'VENOM':
        return <Skull className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />;
      default:
        return <Sword className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />;
    }
  }

  const bossBar = hud.boss && (
    <div className="w-full max-w-sm sm:max-w-xl short:max-w-sm bg-[#faf3e0] text-[#0a0a0c] comic-panel comic-halftone px-2.5 py-1.5 sm:px-5 sm:py-2.5 short:px-3 short:py-1">
      <div className="flex items-baseline justify-between gap-2 sm:gap-4 mb-0.5 sm:mb-1">
        <div className="flex items-baseline gap-1.5 sm:gap-2 min-w-0">
          <span className="font-display text-sm sm:text-2xl short:text-base tracking-wide text-[#0a0a0c] truncate">
            {hud.boss.name}
          </span>
          <span className="hidden sm:inline short:hidden text-xs font-extrabold text-red-700 uppercase shrink-0">
            {hud.boss.title}
          </span>
          {hud.boss.phase === 2 && (
            <span className="text-[10px] sm:text-xs font-extrabold text-red-600 uppercase shrink-0">
              · Enraged!
            </span>
          )}
        </div>
        <span className="font-mono tabular-nums text-[10px] sm:text-xs font-bold shrink-0">
          {hud.boss.hp.toLocaleString()}/{hud.boss.maxHp.toLocaleString()}
        </span>
      </div>
      <div className="relative h-2 sm:h-4 short:h-2 w-full bg-[#1e222e] border-2 sm:border-[2.5px] border-[#0a0a0c] overflow-hidden">
        <div
          className="h-full transition-[width] duration-100 ease-out"
          style={{
            width: `${Math.max(0, Math.min(100, (hud.boss.hp / hud.boss.maxHp) * 100))}%`,
            background:
              hud.boss.phase === 2
                ? 'linear-gradient(90deg, #dc2626 0%, #facc15 100%)'
                : '#ef4444',
          }}
        />
        <div className="absolute top-0 bottom-0 left-1/2 w-[3px] bg-[#0a0a0c]" />
      </div>
    </div>
  );

  const timerBadge = (
    <div className="bg-[#faf3e0] text-[#0a0a0c] comic-panel-sm px-1.5 sm:px-2 py-0.5 flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0">
      <span className="text-[8px] sm:text-[9px] font-extrabold uppercase tracking-wider text-red-700">
        {hud.endlessMode ? (
          'Endless'
        ) : (
          <>
            <span className="hidden min-[400px]:inline">Till Hades Returns</span>
            <span className="min-[400px]:hidden">Hades</span>
          </>
        )}
      </span>
      <span className="font-display text-xs sm:text-base lg:text-lg leading-none tracking-wide tabular-nums">
        {hud.endlessMode
          ? `+${formatClock(hud.stats.elapsedSeconds)}`
          : formatClock(hud.timeRemaining)}
      </span>
      {hud.threatLevel > 0 && (
        <span className="sm:hidden px-1 py-0.5 bg-red-600 text-[#faf3e0] text-[8px] font-extrabold uppercase rounded-xs tabular-nums leading-none">
          {hud.threatMult.toFixed(1)}x
        </span>
      )}
    </div>
  );

  const comboBadge = hud.combo > 1 && (
    <div className="flex items-center gap-1 bg-yellow-400 text-[#0a0a0c] comic-panel-sm px-1.5 py-0.5 sm:px-2 -skew-x-6 shrink-0">
      <span className="font-display text-[11px] sm:text-sm leading-none tracking-wide skew-x-6 tabular-nums whitespace-nowrap">
        {hud.combo}X COMBO!
      </span>
      <div className="w-7 sm:w-10 h-1.5 bg-[#0a0a0c]/20 border border-[#0a0a0c] overflow-hidden skew-x-6">
        <div
          className="h-full bg-red-600"
          style={{ width: `${hud.comboTimerProgress * 100}%` }}
        />
      </div>
    </div>
  );

  const xpBar = (
    <div className="flex-1 max-w-[164px] sm:w-[190px] sm:flex-none flex items-center gap-1 bg-[#faf3e0] text-[#0a0a0c] comic-panel-sm px-1.5 py-0.5 min-w-0">
      <span className="font-display text-[10px] leading-tight tracking-wide px-1 bg-sky-400 border border-[#0a0a0c] shrink-0">
        LV.{hud.level}
      </span>
      <div className="flex-1 h-1.5 sm:h-2 bg-[#1e222e] border border-[#0a0a0c] overflow-hidden min-w-[28px]">
        <div
          className="h-full bg-sky-400 transition-[width] duration-100"
          style={{ width: `${xpPct}%` }}
        />
      </div>
      <span className="font-mono tabular-nums text-[8px] sm:text-[9px] font-extrabold text-[#0a0a0c]/80 shrink-0 leading-none">
        {hud.xp}/{hud.nextLevelXp}
      </span>
    </div>
  );

  const ammoRatio = Math.max(0, Math.min(1, hud.ammo / Math.max(1, hud.maxAmmo)));

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none flex flex-col justify-between safe-p-hud overflow-hidden">
      <div className="flex flex-col gap-1 sm:gap-1.5 min-w-0">
        {/* Mobile/Compact Top Strip: Single clean non-overflowing row */}
        <div className="flex md:hidden items-center justify-center gap-1 w-full min-w-0">
          {timerBadge}
          {xpBar}
          <div className="hidden min-[440px]:flex">{comboBadge}</div>
        </div>
        {comboBadge && (
          <div className="flex min-[440px]:hidden justify-center">{comboBadge}</div>
        )}

        {/* Top Perimeter Bar */}
        <div className="flex items-start justify-between gap-1.5 sm:gap-3 min-w-0">
          {/* Top-Left: Hearts, Soul Hearts, Ammo/Reload & Stored Power-Up */}
          <div className="flex flex-col items-start gap-1 shrink-0 max-w-[54%] sm:max-w-none">
            <div className="flex flex-col gap-0.5 sm:gap-1 bg-[#faf3e0] text-[#0a0a0c] comic-panel comic-halftone px-2 py-1 sm:px-3.5 sm:py-2 short:px-2 short:py-1 w-full min-w-[144px] max-w-[184px] sm:max-w-none sm:w-auto sm:min-w-[228px]">
              {/* Discrete Hearts + Soul Hearts + Holy Shield */}
              <div className="flex flex-wrap items-center gap-0.5 sm:gap-1">
                {Array.from({ length: hud.maxHp }).map((_, idx) => {
                  const filled = idx < hud.hp;
                  const hasHeartShield = hud.soulHearts > 0 && filled && idx === hud.hp - 1;
                  return (
                    <div
                      key={`hp-${idx}`}
                      className="relative inline-flex items-center justify-center"
                      title={hasHeartShield ? '1-Hit Heart Shield Active' : undefined}
                    >
                      <Heart
                        className={`w-3.5 h-3.5 sm:w-[17px] sm:h-[17px] short:w-3.5 short:h-3.5 stroke-[2.4] ${
                          filled
                            ? 'fill-red-500 text-[#0a0a0c]'
                            : 'fill-[#1e222e]/25 text-[#0a0a0c]/55'
                        }`}
                      />
                      {hasHeartShield && (
                        <Shield className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[17px] h-[17px] sm:w-[22px] sm:h-[22px] fill-sky-400/50 text-sky-950 stroke-[2.2] pointer-events-none drop-shadow-[0_0_4px_rgba(56,189,248,0.9)]" />
                      )}
                    </div>
                  );
                })}
                {hud.hasHolyShield && (
                  <div
                    className="flex items-center gap-0.5 ml-0.5 px-1 py-0.5 border-[1.5px] border-[#0a0a0c] bg-[#1e222e] text-white"
                    title="Holy Aegis Barrier"
                  >
                    <Shield
                      className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${
                        hud.holyShieldReady ? 'fill-sky-400 text-sky-300' : 'text-slate-400'
                      }`}
                    />
                    {!hud.holyShieldReady && (
                      <span className="font-mono text-[9px] font-bold">
                        {Math.round(hud.holyShieldProgress * 100)}%
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Ammo Clip / Reload Bar */}
              <div className="flex items-center justify-between gap-1 sm:gap-2 min-w-0">
                <div className="flex items-center gap-1 min-w-0 flex-1">
                  <span className="text-[9px] sm:text-[11px] font-extrabold uppercase shrink-0">
                    {hud.isReloading ? 'Reload' : 'Ammo'}
                  </span>
                  {hud.isReloading ? (
                    <div className="flex-1 h-2 sm:h-2.5 bg-[#1e222e] border-[1.5px] border-[#0a0a0c] overflow-hidden">
                      <div
                        className="h-full bg-yellow-400 transition-[width] duration-75"
                        style={{ width: `${hud.reloadProgress * 100}%` }}
                      />
                    </div>
                  ) : (
                    <>
                      {/* Compact bar on small phones when clip > 8 so pips never overflow */}
                      <div className={`flex-1 h-2 bg-[#1e222e] border-[1.5px] border-[#0a0a0c] overflow-hidden ${hud.maxAmmo > 8 ? 'sm:hidden' : 'hidden'}`}>
                        <div
                          className="h-full bg-yellow-400 transition-[width] duration-75"
                          style={{ width: `${ammoRatio * 100}%` }}
                        />
                      </div>
                      <div className={`${hud.maxAmmo > 8 ? 'hidden sm:flex' : 'flex'} items-center gap-0.5 flex-wrap`}>
                        {Array.from({ length: Math.min(12, hud.maxAmmo) }).map((_, idx) => {
                          const loaded = idx < hud.ammo;
                          return (
                            <span
                              key={`ammo-${idx}`}
                              className={`w-1.5 sm:w-2 h-2 sm:h-3 border border-[#0a0a0c] ${
                                loaded ? 'bg-yellow-400' : 'bg-[#1e222e]/25'
                              }`}
                            />
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
                <span className="font-mono tabular-nums text-[9px] sm:text-[11px] font-extrabold shrink-0">
                  {hud.isReloading ? `${Math.round(hud.reloadProgress * 100)}%` : `${hud.ammo}/${hud.maxAmmo}`}
                </span>
              </div>

              {/* Dash Pips + Heavy Slam Cooldown */}
              <div className="flex items-center justify-between gap-1 sm:gap-4 pt-0.5 min-w-0">
                <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                  <span className="text-[9px] sm:text-[11px] font-extrabold uppercase">Dash</span>
                  {Array.from({ length: hud.maxDashCharges }).map((_, idx) => {
                    const filled = idx < hud.dashCharges;
                    const charging = idx === hud.dashCharges;
                    return (
                      <div
                        key={idx}
                        className="w-2 sm:w-4 h-2 sm:h-2.5 bg-[#1e222e] border-[1.5px] sm:border-2 border-[#0a0a0c] overflow-hidden"
                      >
                        <div
                          className="h-full bg-sky-400"
                          style={{
                            width: filled ? '100%' : charging ? `${hud.dashRechargeProgress * 100}%` : '0%',
                          }}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center gap-0.5 sm:gap-1 min-w-0">
                  <span className="text-[9px] sm:text-[11px] font-extrabold uppercase">Slam</span>
                  <div className="w-4 sm:w-11 h-2 sm:h-2.5 bg-[#1e222e] border-[1.5px] sm:border-2 border-[#0a0a0c] overflow-hidden">
                    <div
                      className={`h-full ${slamReady ? 'bg-yellow-400' : 'bg-amber-600'}`}
                      style={{ width: `${slamPct}%` }}
                    />
                  </div>
                  <span className="font-mono tabular-nums text-[8px] sm:text-[11px] font-bold w-5 sm:w-8 text-right">
                    {slamReady ? 'RDY' : `${hud.slamCooldown.toFixed(1)}s`}
                  </span>
                </div>
              </div>

              {/* Equipped Weapon & Element Tag */}
              <div className="flex items-center justify-between gap-1 pt-0.5 sm:pt-1 border-t-2 border-[#0a0a0c]/15 min-w-0">
                <span className="flex items-center gap-1 min-w-0 text-[9px] sm:text-xs font-extrabold uppercase tracking-wide truncate">
                  {renderElementIcon(hud.equippedElement)}
                  <span className="truncate">{weaponName}</span>
                </span>
                <span
                  className={`px-1 py-0.5 text-[8px] sm:text-[10px] font-extrabold uppercase border border-[#0a0a0c] shrink-0 ${
                    weaponMeta ? weaponMeta.badgeBgClass : 'bg-slate-200 text-[#0a0a0c]'
                  }`}
                >
                  {hud.equippedElement ?? 'BASE'}
                </span>
              </div>

              {/* Proteus 4-Beast Shapeshift Switcher */}
              {hud.hero === 'SHIFTER' && (
                <div className="pointer-events-auto grid grid-cols-4 gap-0.5 sm:gap-1 pt-0.5 sm:pt-1 border-t-2 border-[#0a0a0c]/15">
                  {BEAST_FORMS.map((bf) => {
                    const active = (hud.beastForm ?? 'LION') === bf.id;
                    return (
                      <button
                        key={bf.id}
                        type="button"
                        onClick={() => onShapeshift?.(bf.id)}
                        title={`Shift to ${bf.label} [${bf.keyLabel}] or cycle [R]`}
                        className={`px-0.5 py-0.5 text-[8px] sm:text-[10px] font-extrabold uppercase border border-[#0a0a0c] transition-colors cursor-pointer leading-tight truncate ${
                          active
                            ? bf.activeClass
                            : 'bg-[#1e222e]/15 text-[#0a0a0c]/75 hover:bg-yellow-200'
                        }`}
                      >
                        <span className="hidden sm:inline opacity-70 mr-0.5">{bf.keyLabel}</span>
                        {bf.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Desktop Clickable Power-Up Storage Button */}
            {!touchControls && (
              <button
                type="button"
                onClick={onUsePowerUp}
                disabled={!hud.storedPowerUp}
                title={storedMeta ? `${storedMeta.name}: ${storedMeta.summary}` : 'Walk over an arena orb to store a power-up'}
                className={`pointer-events-auto flex items-center justify-between gap-2 min-h-[38px] px-3 py-1 rounded-sm text-xs font-extrabold uppercase tracking-wide transition-colors duration-150 whitespace-nowrap ${
                  storedMeta
                    ? `${storedMeta.bgClass} comic-btn cursor-pointer`
                    : 'bg-[#1e222e]/90 text-[#94a3b8] border-2 border-dashed border-[#faf3e0]/35 cursor-default'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {renderPowerIcon(hud.storedPowerUp)}
                  <span>{storedMeta ? storedMeta.name : 'Power Slot Empty'}</span>
                </span>
                {storedMeta && (
                  <span className="font-mono text-[11px] px-1.5 py-0.5 bg-[#0a0a0c] text-[#faf3e0] rounded-xs">
                    Q
                  </span>
                )}
              </button>
            )}

            {/* Active Power-Up Countdown Pill */}
            {hud.activePowerUp && activeMeta && (
              <div className="flex items-center gap-1.5 bg-[#0a0a0c] text-[#faf3e0] comic-panel-sm px-2 py-0.5 text-[10px] sm:text-[11px] font-extrabold uppercase">
                <span className={activeMeta.badgeTextClass}>{activeMeta.name}</span>
                <span className="font-mono tabular-nums">
                  {hud.activePowerUp.remaining.toFixed(1)}s
                </span>
              </div>
            )}
          </div>

          {/* Top-Center: Timer, XP Level Bar & Combo Counter side-by-side (Desktop/Tablet) */}
          <div className="hidden md:flex flex-col items-center gap-1.5 min-w-[140px] max-w-[580px] flex-1 mx-2">
            <div className="flex items-center justify-center gap-1.5 flex-wrap">
              {timerBadge}
              {xpBar}
              {comboBadge}
            </div>
            {hud.waveBanner && (
              <div className="hidden lg:block px-2">
                <div className="bg-yellow-400 text-[#0a0a0c] comic-panel px-5 py-1.5 -skew-x-6 text-center">
                  <p className="font-display text-xl xl:text-2xl tracking-wider skew-x-6">
                    {hud.waveBanner}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Top-Right: Survival Status & Utility Controls */}
          <div className="flex flex-col-reverse xl:flex-row items-end xl:items-start gap-1 sm:gap-1.5 xl:gap-2.5 shrink-0 min-w-0">
            <div className="flex flex-col items-end gap-1">
              <div className="flex items-center gap-1 sm:gap-2 bg-[#faf3e0] text-[#0a0a0c] comic-panel-sm px-1.5 py-0.5 sm:px-3 sm:py-1.5 text-[10px] sm:text-xs font-bold whitespace-nowrap">
                <span className="font-mono tabular-nums">{hud.enemiesRemaining} Foes</span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden sm:inline font-mono tabular-nums font-extrabold">
                  {hud.score.toLocaleString()}
                </span>
              </div>
              <div className="hidden sm:flex short:hidden items-center gap-1.5">
                {hud.threatLevel > 0 && (
                  <div className="bg-red-600 text-[#faf3e0] comic-panel-sm px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider tabular-nums">
                    Threat Lv.{hud.threatLevel} · {hud.threatMult.toFixed(1)}x
                  </div>
                )}
                <div className="bg-[#1e222e] text-[#faf3e0] comic-panel-sm px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                  {hud.arenaName}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 min-[400px]:flex items-center justify-end gap-1 sm:gap-1.5 pointer-events-auto">
              <button
                type="button"
                onClick={onOpenBlessings}
                aria-label={`View active blessings (${activeBlessingCount})`}
                title="View Forge Blessings [B]"
                className="flex items-center justify-center gap-0.5 sm:gap-1 min-w-[34px] min-h-[34px] sm:min-w-[42px] sm:min-h-[42px] short:min-w-[34px] short:min-h-[34px] px-1.5 sm:px-2.5 py-1 rounded-sm bg-sky-400 hover:bg-sky-300 text-[#0a0a0c] transition-colors duration-150 cursor-pointer comic-btn"
              >
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5] shrink-0" />
                <span className="hidden lg:inline text-xs font-extrabold uppercase tracking-wide">
                  Blessings
                </span>
                <span className="font-mono tabular-nums text-[9px] sm:text-[11px] font-extrabold px-1 py-0.5 bg-[#0a0a0c] text-yellow-400 rounded-xs leading-none">
                  {activeBlessingCount}
                </span>
              </button>
              {autoPlay && (
                <button
                  type="button"
                  onClick={onToggleAutoPlay}
                  aria-label="Disable auto-play"
                  title="Auto-Play: On (click to turn off)"
                  className="flex items-center justify-center gap-1 min-w-[34px] min-h-[34px] sm:min-w-[42px] sm:min-h-[42px] short:min-w-[34px] short:min-h-[34px] px-1.5 sm:px-2.5 py-1 rounded-sm bg-emerald-400 hover:bg-emerald-300 text-[#0a0a0c] transition-colors duration-150 cursor-pointer comic-btn"
                >
                  <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5] shrink-0" />
                  <span className="hidden lg:inline text-[11px] font-extrabold uppercase tracking-wide">
                    Auto-Play
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={onToggleAutoAim}
                aria-label={autoAim ? 'Disable auto-aim' : 'Enable auto-aim'}
                title={autoAim ? 'Auto-Aim: On (click to disable)' : 'Auto-Aim: Off (click to enable)'}
                className={`flex items-center justify-center gap-1 min-w-[34px] min-h-[34px] sm:min-w-[42px] sm:min-h-[42px] short:min-w-[34px] short:min-h-[34px] p-1.5 sm:px-2 sm:py-1.5 rounded-sm transition-colors duration-150 cursor-pointer comic-btn ${
                  autoAim
                    ? 'bg-yellow-400 hover:bg-yellow-300 text-[#0a0a0c]'
                    : 'bg-[#faf3e0] hover:bg-yellow-300 text-[#0a0a0c]'
                }`}
              >
                <Crosshair className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${autoAim ? 'text-[#0a0a0c]' : 'text-[#475569]'}`} />
                <span className="hidden xl:inline text-[11px] font-extrabold uppercase tracking-wide">
                  {autoAim ? 'Auto' : 'Aim'}
                </span>
              </button>
              <button
                type="button"
                onClick={onToggleTouchControls}
                aria-label={touchControls ? 'Hide touch controls' : 'Show touch controls'}
                title={touchControls ? 'Hide touch controls' : 'Show touch controls'}
                className={`flex items-center justify-center min-w-[34px] min-h-[34px] sm:min-w-[42px] sm:min-h-[42px] short:min-w-[34px] short:min-h-[34px] p-1.5 sm:p-2 rounded-sm transition-colors duration-150 cursor-pointer comic-btn ${
                  touchControls
                    ? 'bg-yellow-400 hover:bg-yellow-300 text-[#0a0a0c]'
                    : 'bg-[#faf3e0] hover:bg-yellow-300 text-[#0a0a0c]'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <button
                type="button"
                onClick={onPause}
                aria-label="Pause game"
                className="flex items-center justify-center min-w-[34px] min-h-[34px] sm:min-w-[42px] sm:min-h-[42px] short:min-w-[34px] short:min-h-[34px] p-1.5 sm:p-2 rounded-sm bg-[#faf3e0] hover:bg-yellow-300 text-[#0a0a0c] transition-colors duration-150 cursor-pointer comic-btn"
              >
                <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Top-Mounted Boss Bar when Touch Controls occupy bottom corners */}
        {touchControls && hud.boss && <div className="flex justify-center px-2">{bossBar}</div>}
      </div>

      {/* Transient Comic Splash Wave Announcement (Mobile/Tablet upper placement) */}
      {hud.waveBanner && (
        <div className="lg:hidden self-center mb-auto mt-1 sm:mt-2 px-3">
          <div className="bg-yellow-400 text-[#0a0a0c] comic-panel px-3.5 py-1 sm:px-6 sm:py-2 -skew-x-6 text-center">
            <p className="font-display text-base sm:text-2xl tracking-wider skew-x-6">
              {hud.waveBanner}
            </p>
          </div>
        </div>
      )}

      {/* Bottom Bar: Boss Health Bar only (when Touch Controls are off) */}
      {!touchControls && hud.boss ? (
        <div className="flex justify-center w-full px-2">{bossBar}</div>
      ) : (
        <div />
      )}
    </div>
  );
});
