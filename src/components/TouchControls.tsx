import React, { useRef, useState } from 'react';
import { Flame, Heart, RotateCw, Shield, Sparkles, Sword, Swords, Wind, Zap } from 'lucide-react';
import { POWERUP_META } from '../game/powerups';
import { HudSnapshot, PowerUpKind } from '../game/types';

interface TouchControlsProps {
  hud: HudSnapshot;
  onJoystick: (x: number, y: number, active: boolean) => void;
  onAttackHeld: (held: boolean) => void;
  onAttackTap: () => void;
  onReload: () => void;
  onDash: () => void;
  onSlam: () => void;
  onUsePowerUp: () => void;
}

const MAX_RADIUS = 44;

function renderPowerUpIcon(kind: PowerUpKind | null) {
  switch (kind) {
    case 'ZEUS_FURY':
      return <Zap className="w-5 h-5 stroke-[2.5]" />;
    case 'AEGIS_WARD':
      return <Shield className="w-5 h-5 stroke-[2.5]" />;
    case 'AMBROSIA_SURGE':
      return <Heart className="w-5 h-5 stroke-[2.5]" />;
    case 'ARES_BLOODLUST':
      return <Flame className="w-5 h-5 stroke-[2.5]" />;
    case 'BLADE_VORTEX':
      return <Swords className="w-5 h-5 stroke-[2.5]" />;
    case 'RICOCHET_BLADE':
      return <Sword className="w-5 h-5 stroke-[2.5]" />;
    default:
      return <Sparkles className="w-4 h-4 stroke-[2.2]" />;
  }
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  hud,
  onJoystick,
  onAttackHeld,
  onAttackTap,
  onReload,
  onDash,
  onSlam,
  onUsePowerUp,
}) => {
  const joyZoneRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const attackPointerIdRef = useRef<number | null>(null);

  const [joyActive, setJoyActive] = useState(false);
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyCenterOffset, setJoyCenterOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [slashPressed, setSlashPressed] = useState(false);
  const [dashPressed, setDashPressed] = useState(false);
  const [slamPressed, setSlamPressed] = useState(false);
  const [powerPressed, setPowerPressed] = useState(false);
  const [reloadPressed, setReloadPressed] = useState(false);

  const handleJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    const zone = joyZoneRef.current;
    if (!zone) return;
    zone.setPointerCapture(e.pointerId);
    joyPointerIdRef.current = e.pointerId;

    const rect = zone.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const offX = Math.max(-24, Math.min(24, e.clientX - centerX));
    const offY = Math.max(-24, Math.min(24, e.clientY - centerY));

    joyOriginRef.current = { x: centerX + offX, y: centerY + offY };
    setJoyCenterOffset({ x: offX, y: offY });
    setJoyKnob({ x: 0, y: 0 });
    setJoyActive(true);
    onJoystick(0, 0, true);
  };

  const handleJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();

    const dx = e.clientX - joyOriginRef.current.x;
    const dy = e.clientY - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(MAX_RADIUS, dist);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 0 ? Math.sin(angle) * clamped : 0;

    setJoyKnob({ x: kx, y: ky });

    const norm = clamped / MAX_RADIUS;
    if (norm < 0.14) {
      onJoystick(0, 0, true);
    } else {
      onJoystick(Math.cos(angle) * norm, Math.sin(angle) * norm, true);
    }
  };

  const endJoystick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    if (joyZoneRef.current?.hasPointerCapture(e.pointerId)) {
      joyZoneRef.current.releasePointerCapture(e.pointerId);
    }
    joyPointerIdRef.current = null;
    setJoyActive(false);
    setJoyKnob({ x: 0, y: 0 });
    setJoyCenterOffset({ x: 0, y: 0 });
    onJoystick(0, 0, false);
  };

  const handleSlashDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    attackPointerIdRef.current = e.pointerId;
    setSlashPressed(true);
    onAttackHeld(true);
    onAttackTap();
  };

  const handleSlashUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (attackPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    attackPointerIdRef.current = null;
    setSlashPressed(false);
    onAttackHeld(false);
  };

  const handleDashDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDashPressed(true);
    onDash();
  };

  const handleDashUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDashPressed(false);
  };

  const handleSlamDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setSlamPressed(true);
    onSlam();
  };

  const handleSlamUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setSlamPressed(false);
  };

  const handlePowerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!hud.storedPowerUp) return;
    setPowerPressed(true);
    onUsePowerUp();
  };

  const handlePowerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setPowerPressed(false);
  };

  const slamReady = hud.slamCooldown <= 0.05;
  const hasDash = hud.dashCharges > 0;
  const stored = hud.storedPowerUp;
  const storedMeta = stored ? POWERUP_META[stored] : null;

  return (
    <div className="fixed inset-0 z-25 pointer-events-none select-none touch-none flex items-end justify-between safe-p-hud overflow-hidden">
      {/* Left Thumb Zone: Floating/Anchored Comic Analog Joystick */}
      <div
        ref={joyZoneRef}
        onPointerDown={handleJoyPointerDown}
        onPointerMove={handleJoyPointerMove}
        onPointerUp={endJoystick}
        onPointerCancel={endJoystick}
        className="pointer-events-auto touch-none relative w-28 h-28 min-[400px]:w-32 min-[400px]:h-32 sm:w-40 sm:h-40 flex items-center justify-center origin-bottom-left scale-[0.82] min-[390px]:scale-90 sm:scale-100 short:scale-[0.78]"
        aria-label="Movement joystick"
      >
        <div
          className={`relative w-24 h-24 min-[400px]:w-26 min-[400px]:h-26 sm:w-32 sm:h-32 rounded-full border-[3px] border-[#0a0a0c] flex items-center justify-center transition-opacity ${
            joyActive
              ? 'bg-[#faf3e0]/25 opacity-100 shadow-[4px_4px_0_#0a0a0c]'
              : 'bg-[#0a0a0c]/35 opacity-75 border-dashed'
          }`}
          style={{
            transform: `translate3d(${joyCenterOffset.x}px, ${joyCenterOffset.y}px, 0)`,
          }}
        >
          {/* Inner crosshair guide */}
          <div className="w-3 h-3 rounded-full bg-[#faf3e0]/35 border border-[#0a0a0c]" />

          {/* Movable Comic Thumb Knob */}
          <div
            className={`absolute w-11 h-11 min-[400px]:w-12 min-[400px]:h-12 sm:w-14 sm:h-14 rounded-full border-[3px] border-[#0a0a0c] shadow-[3px_3px_0_#0a0a0c] flex items-center justify-center ${
              joyActive ? 'bg-yellow-400' : 'bg-[#faf3e0]/90'
            }`}
            style={{
              transform: `translate3d(${joyKnob.x}px, ${joyKnob.y}px, 0)`,
            }}
          >
            <div className="w-4 h-4 rounded-full border-2 border-[#0a0a0c] bg-white/80" />
          </div>
        </div>
      </div>

      {/* Right Thumb Zone: Ergonomic Combat Action Cluster */}
      <div className="pointer-events-auto touch-none relative w-44 h-36 sm:w-52 sm:h-40 flex items-end justify-end origin-bottom-right scale-[0.78] min-[390px]:scale-[0.88] sm:scale-100 short:scale-[0.76]">
        {/* Reload / Beast Shapeshift Button — Outer-left above Power */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setReloadPressed(true);
            onReload();
          }}
          onPointerUp={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setReloadPressed(false);
          }}
          onPointerCancel={() => setReloadPressed(false)}
          aria-label={hud.hero === 'SHIFTER' ? 'Shapeshift beast form' : 'Reload weapon'}
          className={`absolute right-[144px] bottom-[62px] w-[52px] h-[52px] rounded-full border-[3px] border-[#0a0a0c] flex flex-col items-center justify-center transition-transform touch-none ${
            hud.hero === 'SHIFTER'
              ? hud.beastForm === 'BOAR'
                ? 'bg-orange-400 text-[#0a0a0c] shadow-[3px_3px_0_#0a0a0c]'
                : hud.beastForm === 'EAGLE'
                ? 'bg-sky-400 text-[#0a0a0c] shadow-[3px_3px_0_#0a0a0c]'
                : hud.beastForm === 'WOLF'
                ? 'bg-emerald-400 text-[#0a0a0c] shadow-[3px_3px_0_#0a0a0c]'
                : 'bg-amber-400 text-[#0a0a0c] shadow-[3px_3px_0_#0a0a0c]'
              : hud.isReloading
              ? 'bg-amber-300 text-[#0a0a0c] shadow-[3px_3px_0_#0a0a0c]'
              : hud.ammo < hud.maxAmmo
              ? 'bg-[#faf3e0] text-[#0a0a0c] shadow-[3px_3px_0_#0a0a0c]'
              : 'bg-[#334155]/80 text-[#cbd5e1] shadow-[2px_2px_0_#0a0a0c] opacity-80'
          } ${reloadPressed ? 'translate-x-[2px] translate-y-[2px] shadow-[1px_1px_0_#0a0a0c]' : ''}`}
        >
          <RotateCw className={`w-4 h-4 stroke-[2.5] ${hud.isReloading ? 'animate-spin' : ''}`} />
          <span className="font-mono text-[10px] font-extrabold leading-none mt-0.5 tabular-nums">
            {hud.hero === 'SHIFTER'
              ? hud.beastForm ?? 'SHIFT'
              : hud.isReloading
              ? `${Math.round(hud.reloadProgress * 100)}%`
              : `${hud.ammo}/${hud.maxAmmo}`}
          </span>
        </button>

        {/* Stored Power-Up Button — Lower-left of Slash */}
        <button
          type="button"
          onPointerDown={handlePowerDown}
          onPointerUp={handlePowerUp}
          onPointerCancel={handlePowerUp}
          aria-label={storedMeta ? `Activate ${storedMeta.name}` : 'Power-up storage slot empty'}
          className={`absolute right-[98px] bottom-1 w-[60px] h-[60px] rounded-full border-[3px] flex flex-col items-center justify-center transition-transform touch-none ${
            storedMeta
              ? `${storedMeta.bgClass} border-[#0a0a0c] shadow-[4px_4px_0_#0a0a0c]`
              : 'border-dashed border-[#faf3e0]/60 bg-[#0a0a0c]/55 text-[#faf3e0]/60 shadow-none'
          } ${powerPressed ? 'translate-x-[2px] translate-y-[2px] shadow-[2px_2px_0_#0a0a0c]' : ''}`}
        >
          {renderPowerUpIcon(stored)}
          <span className="font-display text-[11px] tracking-wider leading-none mt-0.5">
            {storedMeta ? storedMeta.shortLabel : 'POWER'}
          </span>
        </button>

        {/* Dash Button — Upper-left of Slash */}
        <button
          type="button"
          onPointerDown={handleDashDown}
          onPointerUp={handleDashUp}
          onPointerCancel={handleDashUp}
          aria-label="Dash"
          className={`absolute right-[84px] bottom-[72px] w-[60px] h-[60px] rounded-full border-[3px] border-[#0a0a0c] flex flex-col items-center justify-center transition-transform touch-none ${
            hasDash
              ? 'bg-sky-400 text-[#0a0a0c] shadow-[4px_4px_0_#0a0a0c]'
              : 'bg-[#334155]/85 text-[#cbd5e1] shadow-[2px_2px_0_#0a0a0c] opacity-75'
          } ${dashPressed ? 'translate-x-[2px] translate-y-[2px] shadow-[2px_2px_0_#0a0a0c]' : ''}`}
        >
          <Wind className="w-5 h-5 stroke-[2.5]" />
          <span className="font-display text-xs tracking-wider leading-none mt-0.5 tabular-nums">
            DASH {hud.dashCharges}
          </span>
        </button>

        {/* Heavy Slam Button — Above Slash */}
        <button
          type="button"
          onPointerDown={handleSlamDown}
          onPointerUp={handleSlamUp}
          onPointerCancel={handleSlamUp}
          aria-label="Heavy Slam"
          className={`absolute right-1.5 bottom-[96px] w-[60px] h-[60px] rounded-full border-[3px] border-[#0a0a0c] flex flex-col items-center justify-center transition-transform touch-none ${
            slamReady
              ? 'bg-orange-400 text-[#0a0a0c] shadow-[4px_4px_0_#0a0a0c]'
              : 'bg-[#334155]/85 text-[#faf3e0] shadow-[2px_2px_0_#0a0a0c] opacity-80'
          } ${slamPressed ? 'translate-x-[2px] translate-y-[2px] shadow-[2px_2px_0_#0a0a0c]' : ''}`}
        >
          <Flame className="w-5 h-5 stroke-[2.5]" />
          <span className="font-display text-xs tracking-wider leading-none mt-0.5 tabular-nums">
            {slamReady ? 'SLAM' : `${hud.slamCooldown.toFixed(1)}s`}
          </span>
        </button>

        {/* Primary Slash / Deflect Button — Lower-right thumb anchor */}
        <button
          type="button"
          onPointerDown={handleSlashDown}
          onPointerUp={handleSlashUp}
          onPointerCancel={handleSlashUp}
          aria-label="Slash attack"
          className={`w-[82px] h-[82px] rounded-full border-[3.5px] border-[#0a0a0c] bg-yellow-400 text-[#0a0a0c] flex flex-col items-center justify-center transition-transform touch-none ${
            slashPressed
              ? 'scale-95 translate-x-[2px] translate-y-[2px] shadow-[2px_2px_0_#0a0a0c] bg-yellow-300'
              : 'shadow-[5px_5px_0_#0a0a0c]'
          }`}
        >
          <Swords className="w-7 h-7 stroke-[2.5]" />
          <span className="font-display text-base tracking-wider leading-none mt-0.5">
            {hud.hero === 'BOOMERANG' || hud.hero === 'SCYTHE' || hud.hero === 'SHIELD'
              ? 'THROW'
              : hud.hero === 'SLINGSHOT'
              ? 'SHOOT'
              : hud.hero === 'SPEAR'
              ? 'THRUST'
              : hud.hero === 'STAFF'
              ? 'CAST'
              : hud.hero === 'SEER'
              ? 'INVOKE'
              : hud.hero === 'WHIP'
              ? 'LASH'
              : hud.hero === 'GAUNTLETS'
              ? 'PUNCH'
              : hud.hero === 'LYRE'
              ? 'STRUM'
              : hud.hero === 'SHIFTER'
              ? hud.beastForm === 'BOAR'
                ? 'GORE'
                : hud.beastForm === 'EAGLE'
                ? 'VOLLEY'
                : hud.beastForm === 'WOLF'
                ? 'FANG'
                : 'CLAW'
              : 'SLASH'}
          </span>
        </button>
      </div>
    </div>
  );
};
