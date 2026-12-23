import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, Bot, Clock, Crown, Droplets, Eye, Feather, Flame, Hammer, Heart, Minus, Music, Orbit, Plus, RotateCcw, Settings, Shield, Skull, Snowflake, Sparkles, Star, Sun, Swords, Target, Volume2, Wind, X, Zap } from 'lucide-react';
import { FpsLimit, GraphicsQuality, HeroId, HudSnapshot, RunStats, UpgradeId, UpgradeOption } from '../game/types';
import { computePlayerStats, UPGRADE_POOL } from '../game/upgrades';
import { DEFAULT_WEAPON_META, ELEMENTAL_WEAPONS } from '../game/weapons';

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function getUpgradeIcon(id: UpgradeId) {
  switch (id) {
    case 'TEMPERED_EDGE':
    case 'WHIRLWIND_REACH':
    case 'NEMESIS_MARK':
    case 'ACHILLES_LUNGE':
    case 'ACHILLES_TITAN_CLEAVE':
    case 'TWIN_BARREL':
    case 'SPARTAN_VOLLEY':
    case 'CIRCE_MINOTAUR':
      return <Swords className="w-5 h-5 text-[#0a0a0c]" />;
    case 'QUICKSILVER_STEP':
    case 'SHOCKWAVE_SLASH':
    case 'BLADE_TEMPEST':
    case 'CIRCE_HARPY':
      return <Wind className="w-5 h-5 text-[#0a0a0c]" />;
    case 'HERMES_WING':
    case 'HUNTRESS_CATCH':
    case 'CIRCE_PEGASUS':
    case 'CIRCE_GRIFFIN':
      return <Feather className="w-5 h-5 text-[#0a0a0c]" />;
    case 'SHATTERING_SLAM':
    case 'EMBER_WAKE':
    case 'TITAN_METEOR':
    case 'PHOENIX_ASH':
    case 'CERBERUS_BITE':
    case 'PROMETHEUS_FIRE':
    case 'THUNDER_PELLET':
    case 'ARES_CARNAGE':
    case 'HESTIA_HEARTH':
    case 'CIRCE_CERBERUS':
    case 'CIRCE_PHOENIX':
    case 'CIRCE_CHIMERA':
      return <Flame className="w-5 h-5 text-[#0a0a0c]" />;
    case 'APOLLO_FLARE':
    case 'TORCH_MAGNET':
    case 'CIRCE_SATYR':
      return <Sun className="w-5 h-5 text-[#0a0a0c]" />;
    case 'STARFALL':
    case 'NYX_SHROUD':
    case 'CIRCE_SPHINX':
      return <Star className="w-5 h-5 text-[#0a0a0c]" />;
    case 'VAMPIRIC_STEEL':
    case 'BULWARK_CREST':
    case 'SOUL_HARVEST':
    case 'APHRODITE_CHARM':
      return <Heart className="w-5 h-5 text-[#0a0a0c]" />;
    case 'DEFLECTORS_WRIST':
    case 'VENGEANCE_THORNS':
    case 'ATHENA_PARRY':
    case 'ACHILLES_GUARD':
    case 'AEGIS_PHALANX':
    case 'PARRY_OVERDRIVE':
    case 'SHIELD_BASTION':
    case 'SPARTAN_PHALANX':
    case 'CIRCE_SOUL_BOND':
      return <Shield className="w-5 h-5 text-[#0a0a0c]" />;
    case 'FROST_NOVA':
    case 'BOREAS_GALE':
    case 'DEMETER_HARVEST':
      return <Snowflake className="w-5 h-5 text-[#0a0a0c]" />;
    case 'POSEIDON_WAKE':
    case 'POSEIDON_RIPTIDE':
    case 'POSEIDON_TRIDENT':
    case 'CIRCE_SIREN':
    case 'CIRCE_SCYLLA':
      return <Droplets className="w-5 h-5 text-[#0a0a0c]" />;
    case 'HYDRA_VENOM':
    case 'HADES_HARVEST':
    case 'MEDUSA_GAZE':
    case 'TWIN_REAPERS':
    case 'CIRCE_HYDRA':
    case 'CIRCE_GORGON':
    case 'CIRCE_ARACHNE':
    case 'CIRCE_MANTICORE':
      return <Skull className="w-5 h-5 text-[#0a0a0c]" />;
    case 'PHANTOM_BLADES':
    case 'TWIN_CRESCENT':
    case 'RAZOR_ORBIT':
    case 'DEATH_VORTEX':
    case 'SHIELD_RICOCHET':
    case 'ACHILLES_BLADESTORM':
      return <Orbit className="w-5 h-5 text-[#0a0a0c]" />;
    case 'STORM_STRIKE':
    case 'BABY_DRAGON':
    case 'IRIS_DASH':
    case 'LIGHTNING_RELOAD':
    case 'SHIELD_SHOCKWAVE':
    case 'ZEUS_THUNDERBOLT':
      return <Zap className="w-5 h-5 text-[#0a0a0c]" />;
    case 'PET_CYCLOPS':
    case 'CIRCE_CYCLOPS':
      return <Eye className="w-5 h-5 text-[#0a0a0c]" />;
    case 'PET_ZEUS':
    case 'NIKE_TRIUMPH':
    case 'SPARTAN_ROAR':
    case 'SPARTAN_LACONIA':
    case 'HERA_SOVEREIGNTY':
    case 'CIRCE_NEMEAN_LION':
    case 'SEER_PANTHEON':
      return <Crown className="w-5 h-5 text-[#0a0a0c]" />;
    case 'ARTEMIS_VOLLEY':
    case 'HYDRA_SLING':
    case 'RICOCHET_PEBBLES':
    case 'CIRCE_CENTAUR':
      return <Target className="w-5 h-5 text-[#0a0a0c]" />;
    case 'HEPHAESTUS_FORGE':
    case 'CIRCE_TALOS':
      return <Hammer className="w-5 h-5 text-[#0a0a0c]" />;
    case 'CHRONOS_ECHO':
      return <Clock className="w-5 h-5 text-[#0a0a0c]" />;
    case 'DIONYSUS_FRENZY':
      return <Award className="w-5 h-5 text-[#0a0a0c]" />;
    case 'SEER_ZEUS_POSEIDON':
      return <Zap className="w-5 h-5 text-[#0a0a0c]" />;
    case 'SEER_ARES_ATHENA':
      return <Swords className="w-5 h-5 text-[#0a0a0c]" />;
    case 'SEER_HADES_APOLLO':
      return <Sun className="w-5 h-5 text-[#0a0a0c]" />;
    case 'SEER_PROPHECY_ECHO':
      return <Eye className="w-5 h-5 text-[#0a0a0c]" />;
    case 'SEER_ASTRAL_ASCENSION':
    case 'PET_LIZARD':
    case 'CIRCE_MENAGERIE':
    case 'CIRCE_HEX_COMMAND':
    case 'CIRCE_DRAGON':
    default:
      return <Sparkles className="w-5 h-5 text-[#0a0a0c]" />;
    case 'WHIP_TIP_CRACK':
      return <Sun className="w-5 h-5 text-[#0a0a0c]" />;
    case 'WHIP_SERPENT_COIL':
      return <Orbit className="w-5 h-5 text-[#0a0a0c]" />;
    case 'WHIP_TWIN_LASH':
      return <Wind className="w-5 h-5 text-[#0a0a0c]" />;
    case 'WHIP_CHAIN_LIGHTNING':
      return <Zap className="w-5 h-5 text-[#0a0a0c]" />;
    case 'WHIP_CHIMERA_FURY':
    case 'ACHILLES_PYRE_LEAP':
      return <Flame className="w-5 h-5 text-[#0a0a0c]" />;
    case 'SHIFTER_APEX_ROAR':
      return <Swords className="w-5 h-5 text-[#0a0a0c]" />;
    case 'SHIFTER_SKY_GALE':
      return <Wind className="w-5 h-5 text-[#0a0a0c]" />;
    case 'SHIFTER_MORPH_BURST':
      return <Zap className="w-5 h-5 text-[#0a0a0c]" />;
    case 'SHIFTER_CHIMERA_ECHO':
      return <Sparkles className="w-5 h-5 text-[#0a0a0c]" />;
    case 'SHIFTER_BEAST_HEART':
      return <Crown className="w-5 h-5 text-[#0a0a0c]" />;
    case 'HERACLES_LION_MIGHT':
      return <Crown className="w-5 h-5 text-[#0a0a0c]" />;
    case 'HERACLES_EARTHSHAKER':
      return <Hammer className="w-5 h-5 text-[#0a0a0c]" />;
    case 'HERACLES_TWELVE_LABORS':
      return <Shield className="w-5 h-5 text-[#0a0a0c]" />;
    case 'LYRE_CRESCENDO':
      return <Sun className="w-5 h-5 text-[#0a0a0c]" />;
    case 'LYRE_HARMONIC_CHORD':
      return <Wind className="w-5 h-5 text-[#0a0a0c]" />;
    case 'LYRE_SIREN_TEMPO':
      return <Sparkles className="w-5 h-5 text-[#0a0a0c]" />;
    case 'VS_AXE_TOSS':
    case 'VS_VICTORY_SWORD':
    case 'VS_CAT_SWARM':
      return <Swords className="w-5 h-5 text-[#0a0a0c]" />;
    case 'VS_HOLY_WATER':
      return <Droplets className="w-5 h-5 text-[#0a0a0c]" />;
    case 'VS_RUNETRACER':
    case 'VS_MAGIC_WAND':
      return <Sparkles className="w-5 h-5 text-[#0a0a0c]" />;
    case 'VS_GARLIC_PULSE':
    case 'VS_ATTRACTOR_ORB':
      return <Orbit className="w-5 h-5 text-[#0a0a0c]" />;
    case 'VS_CROSS_BOOMERANG':
      return <Sun className="w-5 h-5 text-[#0a0a0c]" />;
    case 'VS_PENTAGRAM_PURGE':
    case 'VS_BONE_SPIN':
      return <Skull className="w-5 h-5 text-[#0a0a0c]" />;
    case 'VS_FIRE_WAND':
    case 'VS_SPINACH_MIGHT':
      return <Flame className="w-5 h-5 text-[#0a0a0c]" />;
    case 'VS_CLOCK_LANCET':
      return <Clock className="w-5 h-5 text-[#0a0a0c]" />;
    case 'VS_TORNADO_GALE':
      return <Wind className="w-5 h-5 text-[#0a0a0c]" />;
    case 'VS_BLOOD_WHIP':
      return <Droplets className="w-5 h-5 text-[#0a0a0c]" />;
    case 'VS_LIGHTNING_RING':
      return <Zap className="w-5 h-5 text-[#0a0a0c]" />;
    case 'VS_BIRDS_DUO':
    case 'VS_SHADOW_PINION':
      return <Feather className="w-5 h-5 text-[#0a0a0c]" />;
    case 'VS_CLOVER_CRIT':
      return <Star className="w-5 h-5 text-[#0a0a0c]" />;
    case 'OLYMPIAN_BLACKHOLE':
    case 'RICOCHET_GLAIVES':
    case 'TEMPEST_CYCLONE_RING':
      return <Orbit className="w-5 h-5 text-[#0a0a0c]" />;
    case 'BOUNCE_SAWBLADES':
    case 'BERSERK_SHOCKWAVE':
    case 'GRAVITY_SLAM_PULL':
      return <Hammer className="w-5 h-5 text-[#0a0a0c]" />;
    case 'METEOR_RAIN':
    case 'FROSTFIRE_TEMPEST':
    case 'TITAN_COLOSSUS_SURGE':
      return <Flame className="w-5 h-5 text-[#0a0a0c]" />;
    case 'CHAIN_FROST_ORB':
      return <Snowflake className="w-5 h-5 text-[#0a0a0c]" />;
    case 'ECHO_MIRAGE':
    case 'ARCANE_MINEFIELD':
    case 'STARDUST_BARRAGE':
      return <Sparkles className="w-5 h-5 text-[#0a0a0c]" />;
    case 'SOLAR_LASER':
    case 'GOLDEN_MIDAS_TOUCH':
      return <Sun className="w-5 h-5 text-[#0a0a0c]" />;
    case 'VENOM_NOVA_RING':
    case 'SOUL_SIPHON_BEAM':
      return <Skull className="w-5 h-5 text-[#0a0a0c]" />;
    case 'THUNDER_DASH_CLONES':
      return <Zap className="w-5 h-5 text-[#0a0a0c]" />;
    case 'SPIRIT_VALKYRIE':
      return <Feather className="w-5 h-5 text-[#0a0a0c]" />;
    case 'BLOOD_MOON_FRENZY':
      return <Crown className="w-5 h-5 text-[#0a0a0c]" />;
    case 'ABYSSAL_KETEA':
      return <Droplets className="w-5 h-5 text-[#0a0a0c]" />;
  }
}

function getHeroBadge(hero: HeroId): { label: string; className: string } {
  switch (hero) {
    case 'SWORD':
      return { label: 'Achilles · Sword', className: 'bg-blue-600 text-white' };
    case 'BOOMERANG':
      return { label: 'Atalanta · Boomerang', className: 'bg-emerald-600 text-white' };
    case 'SLINGSHOT':
      return { label: 'Odysseus · Slingshot', className: 'bg-red-600 text-white' };
    case 'SCYTHE':
      return { label: 'Thanatos · Scythe', className: 'bg-purple-600 text-white' };
    case 'SHIELD':
      return { label: 'Ajax · Shield', className: 'bg-sky-600 text-white' };
    case 'SPEAR':
      return { label: 'Leonidas · Spear', className: 'bg-rose-700 text-white' };
    case 'STAFF':
      return { label: 'Circe · Staff', className: 'bg-teal-600 text-white' };
    case 'SEER':
      return { label: 'The Divine Seer · Oracle', className: 'bg-indigo-600 text-white' };
    case 'WHIP':
      return { label: 'Bellerophon · Whip', className: 'bg-amber-700 text-white' };
    case 'SHIFTER':
      return { label: 'Proteus · Beastform', className: 'bg-emerald-700 text-white' };
    case 'GAUNTLETS':
      return { label: 'Heracles · Gauntlets', className: 'bg-amber-600 text-white' };
    case 'LYRE':
      return { label: 'Orpheus · Lyre', className: 'bg-rose-600 text-white' };
  }
}

function getChampionTitle(hero?: HeroId): string {
  switch (hero) {
    case 'SWORD':
      return 'Achilles';
    case 'BOOMERANG':
      return 'Atalanta';
    case 'SLINGSHOT':
      return 'Odysseus';
    case 'SCYTHE':
      return 'Thanatos';
    case 'SHIELD':
      return 'Ajax';
    case 'SPEAR':
      return 'Leonidas';
    case 'STAFF':
      return 'Circe';
    case 'SEER':
      return 'Oracle';
    case 'WHIP':
      return 'Bellerophon';
    case 'SHIFTER':
      return 'Proteus';
    case 'GAUNTLETS':
      return 'Heracles';
    case 'LYRE':
      return 'Orpheus';
    default:
      return 'Champion';
  }
}

function getIconBg(accent: UpgradeOption['accent']): string {
  switch (accent) {
    case 'amber':
      return 'bg-yellow-400';
    case 'crimson':
      return 'bg-red-400';
    case 'sky':
      return 'bg-sky-400';
    case 'emerald':
      return 'bg-emerald-400';
  }
}

function getStarburstBg(accent: UpgradeOption['accent']): string {
  switch (accent) {
    case 'amber':
      return 'forge-starburst-amber';
    case 'crimson':
      return 'forge-starburst-crimson';
    case 'sky':
      return 'forge-starburst-sky';
    case 'emerald':
      return 'forge-starburst-emerald';
  }
}

function getCardAccentTint(accent: UpgradeOption['accent']): string {
  switch (accent) {
    case 'amber':
      return 'from-yellow-200/70 via-transparent to-transparent';
    case 'crimson':
      return 'from-red-200/70 via-transparent to-transparent';
    case 'sky':
      return 'from-sky-200/70 via-transparent to-transparent';
    case 'emerald':
      return 'from-emerald-200/70 via-transparent to-transparent';
  }
}

const ForgeBlessingEmblem: React.FC<{
  id: UpgradeId;
  accent: UpgradeOption['accent'];
  compact?: boolean;
}> = ({ id, accent, compact = false }) => (
  <div
    className={`relative inline-flex items-center justify-center rounded-sm border-2 border-[#0a0a0c] overflow-hidden shadow-[2px_2px_0_#0a0a0c] ${getIconBg(accent)} ${
      compact ? 'w-9 h-9' : 'w-10 h-10 sm:w-11 sm:h-11'
    }`}
  >
    <span aria-hidden="true" className={`absolute inset-0 ${getStarburstBg(accent)}`} />
    <span className="relative z-10 flex items-center justify-center">
      {getUpgradeIcon(id)}
    </span>
  </div>
);

interface UpgradeModalProps {
  levelReached: number;
  upgradeReason?: 'LEVEL' | 'CHEST';
  choices: UpgradeOption[];
  relics: Record<UpgradeId, number>;
  rerollsLeft: number;
  canReroll?: boolean;
  autoPlay?: boolean;
  onReroll: () => void;
  onSelect: (id: UpgradeId) => void;
}

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  levelReached,
  upgradeReason = 'LEVEL',
  choices,
  relics,
  rerollsLeft,
  canReroll = rerollsLeft > 0,
  autoPlay = false,
  onReroll,
  onSelect,
}) => {
  const selectionLockedRef = useRef(false);

  useEffect(() => {
    selectionLockedRef.current = false;
  }, [choices, levelReached]);

  const handleSelectOnce = useCallback(
    (id: UpgradeId) => {
      if (selectionLockedRef.current) return;
      selectionLockedRef.current = true;
      onSelect(id);
    },
    [onSelect]
  );

  useEffect(() => {
    if (!autoPlay || choices.length === 0) return;
    const timer = window.setTimeout(() => {
      let best = choices[0];
      let bestScore = -Infinity;
      for (const opt of choices) {
        let score = 0;
        if (opt.hero) score += 28;
        if ((relics[opt.id] || 0) > 0) score += 20;
        if (opt.accent === 'crimson' || opt.accent === 'amber') score += 6;
        if (
          opt.id === 'ABYSSAL_KETEA' ||
          opt.id === 'ACHILLES_TITAN_CLEAVE' ||
          opt.id === 'ACHILLES_PYRE_LEAP' ||
          opt.id === 'VS_BLOOD_WHIP' ||
          opt.id === 'VAMPIRIC_STEEL' ||
          opt.id === 'ATHENA_PARRY'
        ) {
          score += 14;
        }
        if (score > bestScore) {
          bestScore = score;
          best = opt;
        }
      }
      handleSelectOnce(best.id);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [autoPlay, choices, handleSelectOnce, relics]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === '1' && choices[0]) handleSelectOnce(choices[0].id);
      if (e.key === '2' && choices[1]) handleSelectOnce(choices[1].id);
      if (e.key === '3' && choices[2]) handleSelectOnce(choices[2].id);
      if ((e.key === 'r' || e.key === 'R') && canReroll) onReroll();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choices, handleSelectOnce, canReroll, onReroll]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0a0a0c]/80 p-2 sm:p-5 select-none">
      <div className="w-full max-w-3xl max-h-[96dvh] overflow-y-auto bg-[#faf3e0] text-[#0a0a0c] comic-panel comic-halftone p-3 sm:p-6 short:p-3">
        <div className="flex flex-wrap items-end justify-between gap-2 mb-2.5 sm:mb-5 short:mb-2">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <div className="inline-block px-2 py-0.5 bg-yellow-400 comic-panel-sm -skew-x-6">
                <span className="block skew-x-6 text-[10px] sm:text-xs font-extrabold uppercase tracking-wide">
                  {upgradeReason === 'CHEST'
                    ? 'Boss Tome Chest · +1 Heart & XP Vacuum'
                    : `Level ${levelReached} Reached · Night Blessing`}
                </span>
              </div>
              {autoPlay && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-400 text-[#0a0a0c] border-2 border-[#0a0a0c] text-[10px] sm:text-xs font-extrabold uppercase tracking-wide">
                  <Bot className="w-3.5 h-3.5" />
                  Auto-Play Selecting...
                </span>
              )}
            </div>
            <h2 className="font-display text-xl sm:text-4xl short:text-2xl tracking-wide text-[#0a0a0c] leading-none">
              Choose a Forge Blessing
            </h2>
          </div>

          <button
            type="button"
            onClick={onReroll}
            disabled={!canReroll}
            className={`flex items-center gap-1.5 min-h-[36px] sm:min-h-[44px] short:min-h-[36px] px-3 py-1 sm:px-4 sm:py-2 rounded-sm text-xs sm:text-sm font-extrabold uppercase tracking-wide transition-colors duration-150 whitespace-nowrap comic-btn ${
              canReroll
                ? 'bg-sky-400 hover:bg-sky-300 text-[#0a0a0c] cursor-pointer'
                : 'bg-[#e5dec9] text-[#64748b] opacity-65 cursor-not-allowed'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Reroll ({rerollsLeft})</span>
            <span className="font-mono text-[11px] hidden sm:inline">[R]</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3.5 short:gap-2">
          {choices.map((opt, idx) => {
            const rank = (relics[opt.id] || 0) + 1;
            const willMax = rank >= opt.maxStacks;
            const heroBadge = opt.hero ? getHeroBadge(opt.hero) : null;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectOnce(opt.id)}
                className="group relative overflow-hidden text-left flex flex-col justify-between p-2.5 sm:p-4 short:p-2.5 min-h-[44px] rounded-sm bg-white hover:bg-yellow-50 hover:-translate-y-0.5 transition-transform transition-colors duration-150 cursor-pointer comic-btn focus-visible:outline-2 focus-visible:outline-[#0a0a0c]"
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b ${getCardAccentTint(opt.accent)}`}
                />
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2 mb-1.5 sm:mb-2.5">
                    <ForgeBlessingEmblem id={opt.id} accent={opt.accent} />
                    <span
                      className={`font-mono tabular-nums text-[10px] sm:text-xs font-bold ${
                        willMax ? 'text-emerald-700' : 'text-[#334155]'
                      }`}
                    >
                      Rank {rank}/{opt.maxStacks}
                      {willMax ? ' · MAX' : ''}
                    </span>
                  </div>
                  {heroBadge && (
                    <div className="mb-1">
                      <span
                        className={`inline-block px-1.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider border-2 border-[#0a0a0c] ${heroBadge.className}`}
                      >
                        {heroBadge.label}
                      </span>
                    </div>
                  )}
                  <h3 className="font-display text-base sm:text-xl short:text-base tracking-wide text-[#0a0a0c] group-hover:text-red-600 transition-colors mb-0.5 sm:mb-1 leading-tight">
                    {opt.name}
                  </h3>
                  <p className="text-[11px] sm:text-sm short:text-[11px] font-medium text-[#334155] leading-snug">{opt.summary}</p>
                </div>

                <div className="relative z-10 mt-2 sm:mt-3.5 short:mt-1.5 pt-1.5 sm:pt-2 border-t-2 border-[#0a0a0c]/15 flex items-center justify-between text-[11px] sm:text-xs font-extrabold uppercase">
                  <span className="group-hover:text-red-600">Select Blessing</span>
                  <span className="font-mono tabular-nums hidden sm:inline">[{idx + 1}]</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface PauseModalProps {
  blessingCount: number;
  hapticsEnabled: boolean;
  hapticsSupported: boolean;
  onViewBlessings: () => void;
  onOpenSettings: () => void;
  onToggleHaptics: () => void;
  onResume: () => void;
  onRestart: () => void;
  onQuitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  blessingCount,
  hapticsEnabled,
  hapticsSupported,
  onViewBlessings,
  onOpenSettings,
  onToggleHaptics,
  onResume,
  onRestart,
  onQuitToTitle,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0a0a0c]/80 p-2.5 sm:p-5 select-none">
      <div className="w-full max-w-sm short:max-w-md max-h-[95dvh] overflow-y-auto bg-[#faf3e0] text-[#0a0a0c] comic-panel comic-halftone p-4 sm:p-6 short:p-3.5">
        <h2 className="font-display text-3xl sm:text-4xl short:text-2xl tracking-wide mb-0.5 sm:mb-1">Paused</h2>
        <p className="text-xs sm:text-sm font-semibold text-[#334155] mb-3 sm:mb-4 short:mb-2.5">
          Return to the pit when ready.
        </p>

        <div className="flex flex-col short:grid short:grid-cols-2 gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full short:col-span-2 min-h-[42px] sm:min-h-[46px] short:min-h-[38px] py-2 px-4 rounded-sm bg-yellow-400 hover:bg-yellow-300 text-[#0a0a0c] font-bold text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap comic-btn"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={onViewBlessings}
            className="w-full min-h-[42px] sm:min-h-[46px] short:min-h-[38px] py-2 px-3 rounded-sm bg-sky-400 hover:bg-sky-300 text-[#0a0a0c] font-bold text-xs sm:text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap comic-btn flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 stroke-[2.5]" />
            <span>Blessings ({blessingCount})</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full min-h-[42px] sm:min-h-[46px] short:min-h-[38px] py-2 px-3 rounded-sm bg-white hover:bg-yellow-50 text-[#0a0a0c] font-bold text-xs sm:text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap comic-btn flex items-center justify-center gap-1.5"
          >
            <Settings className="w-4 h-4 stroke-[2.3]" />
            <span>Settings · Graphics & FPS</span>
          </button>
          {hapticsSupported && (
            <button
              type="button"
              onClick={onToggleHaptics}
              className="w-full min-h-[42px] sm:min-h-[46px] short:min-h-[38px] py-2 px-3 rounded-sm bg-white hover:bg-yellow-50 text-[#0a0a0c] font-bold text-xs sm:text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap comic-btn"
            >
              Vibration: {hapticsEnabled ? 'On' : 'Off'}
            </button>
          )}
          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[42px] sm:min-h-[46px] short:min-h-[38px] py-2 px-3 rounded-sm bg-white hover:bg-yellow-50 text-[#0a0a0c] font-bold text-xs sm:text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap comic-btn"
          >
            Restart Run
          </button>
          <button
            type="button"
            onClick={onQuitToTitle}
            className={`w-full ${hapticsSupported ? '' : 'short:col-span-2'} min-h-[42px] sm:min-h-[46px] short:min-h-[38px] py-2 px-3 rounded-sm bg-[#e5dec9] hover:bg-[#d8cfb4] text-[#0a0a0c] font-bold text-xs sm:text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap comic-btn`}
          >
            Title Screen
          </button>
        </div>
      </div>
    </div>
  );
};

interface SettingsModalProps {
  graphicsQuality: GraphicsQuality;
  fpsLimit: FpsLimit;
  muted: boolean;
  musicEnabled: boolean;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  touchControls: boolean;
  autoAim: boolean;
  autoPlay: boolean;
  hapticsEnabled: boolean;
  hapticsSupported: boolean;
  onChangeGraphics: (quality: GraphicsQuality) => void;
  onChangeFps: (fps: FpsLimit) => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onChangeMasterVolume: (vol: number) => void;
  onChangeMusicVolume: (vol: number) => void;
  onChangeSfxVolume: (vol: number) => void;
  onToggleTouchControls: () => void;
  onToggleAutoAim: () => void;
  onToggleAutoPlay: () => void;
  onToggleHaptics: () => void;
  onClose: () => void;
}

const GRAPHICS_OPTIONS: { id: GraphicsQuality; label: string; detail: string }[] = [
  { id: 'HIGH', label: 'High', detail: 'Full 3D FX & crisp resolution' },
  { id: 'MEDIUM', label: 'Medium', detail: '1x scale · lighter particles' },
  { id: 'LOW', label: 'Low', detail: '0.75x scale · minimal FX' },
];

const FPS_OPTIONS: { id: FpsLimit; label: string; detail: string }[] = [
  { id: 0, label: 'Uncapped', detail: 'Native display Hz' },
  { id: 120, label: '120 FPS', detail: 'Ultra-smooth high Hz' },
  { id: 60, label: '60 FPS', detail: 'Smooth standard' },
  { id: 30, label: '30 FPS', detail: 'Max battery / low-end' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  graphicsQuality,
  fpsLimit,
  muted,
  musicEnabled,
  masterVolume,
  musicVolume,
  sfxVolume,
  touchControls,
  autoAim,
  autoPlay,
  hapticsEnabled,
  hapticsSupported,
  onChangeGraphics,
  onChangeFps,
  onToggleMute,
  onToggleMusic,
  onChangeMasterVolume,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onToggleTouchControls,
  onToggleAutoAim,
  onToggleAutoPlay,
  onToggleHaptics,
  onClose,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const activeGraphicsMeta = GRAPHICS_OPTIONS.find((g) => g.id === graphicsQuality) ?? GRAPHICS_OPTIONS[0];
  const activeFpsMeta = FPS_OPTIONS.find((f) => f.id === fpsLimit) ?? FPS_OPTIONS[0];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0a0a0c]/85 p-2.5 sm:p-5 select-none">
      <div className="w-full max-w-md max-h-[95dvh] overflow-y-auto bg-[#faf3e0] text-[#0a0a0c] comic-panel comic-halftone p-3.5 sm:p-6 short:p-3">
        <div className="flex items-start justify-between gap-3 mb-3 sm:mb-4 short:mb-2">
          <div>
            <h2 className="font-display text-2xl sm:text-4xl short:text-2xl tracking-wide leading-none">Settings</h2>
            <p className="text-xs sm:text-sm font-semibold text-[#334155] mt-1">
              Tune performance, frame rate, and audio.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-sm bg-white hover:bg-yellow-300 text-[#0a0a0c] cursor-pointer comic-btn shrink-0"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* Graphics Quality */}
        <div className="mb-3 sm:mb-4 short:mb-2">
          <div className="flex items-baseline justify-between gap-2 mb-1 sm:mb-1.5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#0a0a0c]">
              Graphics Quality
            </span>
            <span className="text-[11px] font-bold text-[#475569]">
              {activeGraphicsMeta.detail}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Graphics Quality">
            {GRAPHICS_OPTIONS.map((opt) => {
              const active = graphicsQuality === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChangeGraphics(opt.id)}
                  className={`min-h-[40px] sm:min-h-[44px] short:min-h-[36px] py-1.5 px-2 rounded-sm font-display text-base sm:text-lg tracking-wide transition-colors duration-150 cursor-pointer comic-btn ${
                    active
                      ? 'bg-yellow-400 text-[#0a0a0c] ring-2 ring-[#0a0a0c]'
                      : 'bg-white hover:bg-yellow-50 text-[#0a0a0c]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Frame Rate Cap */}
        <div className="mb-3.5 sm:mb-5 short:mb-2.5">
          <div className="flex items-baseline justify-between gap-2 mb-1 sm:mb-1.5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#0a0a0c]">
              Max Frame Rate (FPS)
            </span>
            <span className="text-[11px] font-bold text-[#475569]">
              {activeFpsMeta.detail}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-label="Max Frame Rate">
            {FPS_OPTIONS.map((opt) => {
              const active = fpsLimit === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChangeFps(opt.id)}
                  className={`min-h-[40px] sm:min-h-[44px] short:min-h-[36px] py-1.5 px-2 rounded-sm font-display text-base sm:text-lg tracking-wide transition-colors duration-150 cursor-pointer comic-btn ${
                    active
                      ? 'bg-sky-400 text-[#0a0a0c] ring-2 ring-[#0a0a0c]'
                      : 'bg-white hover:bg-yellow-50 text-[#0a0a0c]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Audio & Volume Sliders */}
        <div className="border-t-2 border-[#0a0a0c]/15 pt-3 sm:pt-3.5 mb-3 sm:mb-4 short:pt-2 short:mb-2.5">
          <span className="block text-xs font-extrabold uppercase tracking-wider text-[#0a0a0c] mb-1.5 sm:mb-2">
            Sound & Volume
          </span>
          <div className="flex flex-col gap-2 mb-2.5">
            {[
              {
                label: 'Sound Volume',
                value: masterVolume,
                onChange: onChangeMasterVolume,
                icon: <Volume2 className="w-3.5 h-3.5 text-[#0a0a0c] shrink-0" />,
                disabled: muted,
              },
              {
                label: 'Music Volume',
                value: musicVolume,
                onChange: onChangeMusicVolume,
                icon: <Music className="w-3.5 h-3.5 text-[#0a0a0c] shrink-0" />,
                disabled: muted || !musicEnabled,
              },
              {
                label: 'SFX Volume',
                value: sfxVolume,
                onChange: onChangeSfxVolume,
                icon: <Zap className="w-3.5 h-3.5 text-[#0a0a0c] shrink-0" />,
                disabled: muted,
              },
            ].map((row) => {
              const pct = Math.round(row.value * 100);
              return (
                <div
                  key={row.label}
                  className={`bg-white border-2 border-[#0a0a0c] px-2.5 py-1.5 rounded-sm transition-opacity ${
                    row.disabled ? 'opacity-65' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wide text-[#0a0a0c]">
                      {row.icon}
                      {row.label}
                    </span>
                    <span className="font-mono tabular-nums text-xs font-extrabold text-[#0a0a0c]">
                      {pct}%
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Lower ${row.label}`}
                      onClick={() => row.onChange(Math.max(0, Math.round((row.value - 0.1) * 100) / 100))}
                      className="flex items-center justify-center w-8 h-8 rounded-sm bg-[#faf3e0] hover:bg-yellow-300 border-2 border-[#0a0a0c] text-[#0a0a0c] cursor-pointer shrink-0"
                    >
                      <Minus className="w-3.5 h-3.5 stroke-[2.75]" />
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={pct}
                      aria-label={row.label}
                      onChange={(e) => row.onChange(Number(e.target.value) / 100)}
                      className="w-full h-2 accent-yellow-400 cursor-pointer"
                    />
                    <button
                      type="button"
                      aria-label={`Raise ${row.label}`}
                      onClick={() => row.onChange(Math.min(1, Math.round((row.value + 0.1) * 100) / 100))}
                      className="flex items-center justify-center w-8 h-8 rounded-sm bg-[#faf3e0] hover:bg-yellow-300 border-2 border-[#0a0a0c] text-[#0a0a0c] cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[2.75]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className={`min-h-[38px] sm:min-h-[42px] py-1.5 px-3 rounded-sm font-bold text-xs sm:text-sm transition-colors duration-150 cursor-pointer comic-btn ${
                !muted ? 'bg-yellow-400 text-[#0a0a0c]' : 'bg-white text-[#475569]'
              }`}
            >
              Sound: {muted ? 'Off' : 'On'}
            </button>
            <button
              type="button"
              onClick={onToggleMusic}
              className={`min-h-[38px] sm:min-h-[42px] py-1.5 px-3 rounded-sm font-bold text-xs sm:text-sm transition-colors duration-150 cursor-pointer comic-btn ${
                musicEnabled ? 'bg-yellow-400 text-[#0a0a0c]' : 'bg-white text-[#475569]'
              }`}
            >
              Music: {musicEnabled ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={onToggleTouchControls}
              className={`min-h-[38px] sm:min-h-[42px] py-1.5 px-3 rounded-sm font-bold text-xs sm:text-sm transition-colors duration-150 cursor-pointer comic-btn ${
                touchControls ? 'bg-sky-400 text-[#0a0a0c]' : 'bg-white text-[#475569]'
              }`}
            >
              Touch UI: {touchControls ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={onToggleAutoAim}
              className={`min-h-[38px] sm:min-h-[42px] py-1.5 px-3 rounded-sm font-bold text-xs sm:text-sm transition-colors duration-150 cursor-pointer comic-btn ${
                autoAim ? 'bg-yellow-400 text-[#0a0a0c]' : 'bg-white text-[#475569]'
              }`}
            >
              Auto-Aim: {autoAim ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={onToggleAutoPlay}
              className={`flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[42px] py-1.5 px-3 rounded-sm font-bold text-xs sm:text-sm transition-colors duration-150 cursor-pointer comic-btn ${
                autoPlay ? 'bg-emerald-400 text-[#0a0a0c]' : 'bg-white text-[#475569]'
              }`}
            >
              <Bot className="w-4 h-4 shrink-0" />
              <span>Auto-Play: {autoPlay ? 'On' : 'Off'}</span>
            </button>
            {hapticsSupported && (
              <button
                type="button"
                onClick={onToggleHaptics}
                className={`min-h-[38px] sm:min-h-[42px] py-1.5 px-3 rounded-sm font-bold text-xs sm:text-sm transition-colors duration-150 cursor-pointer comic-btn ${
                  hapticsEnabled ? 'bg-sky-400 text-[#0a0a0c]' : 'bg-white text-[#475569]'
                }`}
              >
                Vibration: {hapticsEnabled ? 'On' : 'Off'}
              </button>
            )}
          </div>
          <p className="mt-2 text-[11px] font-bold text-[#475569] leading-snug">
            Auto-Play: AI moves, dodges, fights, collects drops & picks blessings automatically.
          </p>
          <p className="mt-1 text-[11px] font-bold text-[#475569] leading-snug">
            Keyboard Dash: Press Shift / K or double-tap any WASD / Arrow direction.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[42px] sm:min-h-[46px] py-2 px-4 rounded-sm bg-yellow-400 hover:bg-yellow-300 text-[#0a0a0c] font-display text-xl tracking-wider transition-colors duration-150 cursor-pointer comic-btn"
        >
          Done
        </button>
      </div>
    </div>
  );
};

interface BlessingsModalProps {
  hud: HudSnapshot;
  returnLabel?: string;
  onClose: () => void;
}

export const BlessingsModal: React.FC<BlessingsModalProps> = ({
  hud,
  returnLabel = 'Back to Battle',
  onClose,
}) => {
  const [tab, setTab] = useState<'ACTIVE' | 'ALL'>('ACTIVE');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyB' || e.code === 'Tab') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const heroBadge = getHeroBadge(hud.hero);
  const stats = computePlayerStats(hud.relics);
  const weaponName = hud.equippedElement
    ? ELEMENTAL_WEAPONS[hud.hero][hud.equippedElement].name
    : DEFAULT_WEAPON_META[hud.hero].name;

  const heroPool = UPGRADE_POOL.filter((u) => !u.hero || u.hero === hud.hero);
  const availablePool = heroPool.filter((u) => (hud.relics[u.id] || 0) < u.maxStacks);
  const activeBlessings = heroPool
    .filter((u) => (hud.relics[u.id] || 0) > 0)
    .sort((a, b) => {
      const aHero = a.hero ? 1 : 0;
      const bHero = b.hero ? 1 : 0;
      if (aHero !== bHero) return bHero - aHero;
      return (hud.relics[b.id] || 0) - (hud.relics[a.id] || 0);
    });

  const totalRanks = activeBlessings.reduce((acc, u) => acc + (hud.relics[u.id] || 0), 0);
  const visibleList = tab === 'ACTIVE' ? activeBlessings : availablePool;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0a0a0c]/85 p-2 sm:p-5 select-none">
      <div className="w-full max-w-4xl max-h-[96dvh] flex flex-col bg-[#faf3e0] text-[#0a0a0c] comic-panel comic-halftone overflow-hidden">
        {/* Sticky Comic Header */}
        <div className="p-3 sm:p-5 short:p-2.5 pb-2 sm:pb-3.5 short:pb-2 border-b-[3px] border-[#0a0a0c] bg-[#faf3e0]">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-1 sm:gap-2 mb-1">
                <span
                  className={`inline-block px-2 py-0.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider border-2 border-[#0a0a0c] ${heroBadge.className}`}
                >
                  {heroBadge.label}
                </span>
                <span className="inline-block px-2 py-0.5 bg-yellow-400 text-[#0a0a0c] text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider border-2 border-[#0a0a0c]">
                  Lv.{hud.level} · {weaponName}
                </span>
                <span className="font-mono tabular-nums text-[10px] sm:text-xs font-extrabold text-[#334155]">
                  {totalRanks} {totalRanks === 1 ? 'Rank' : 'Ranks'} Forged
                </span>
              </div>
              <h2 className="font-display text-xl sm:text-3xl short:text-xl tracking-wide text-[#0a0a0c] leading-none">
                Forge Blessings
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1.5 min-h-[36px] sm:min-h-[44px] short:min-h-[34px] px-3 py-1 sm:px-4 sm:py-2 rounded-sm bg-yellow-400 hover:bg-yellow-300 text-[#0a0a0c] text-xs sm:text-sm font-extrabold uppercase tracking-wide transition-colors duration-150 cursor-pointer comic-btn"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
              <span>{returnLabel}</span>
              <span className="font-mono text-[11px] hidden sm:inline">[B]</span>
            </button>
          </div>

          {/* Live Build Stat Summary Strip */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 sm:gap-2 mt-2 short:mt-1.5">
            <div className="bg-white border-2 border-[#0a0a0c] px-1.5 py-0.5 sm:px-2 sm:py-1">
              <div className="text-[8px] sm:text-[10px] font-extrabold uppercase text-[#475569]">Damage</div>
              <div className="font-mono tabular-nums text-[11px] sm:text-sm font-extrabold">
                {Math.round(stats.damageMult * 100)}%
              </div>
            </div>
            <div className="bg-white border-2 border-[#0a0a0c] px-1.5 py-0.5 sm:px-2 sm:py-1">
              <div className="text-[8px] sm:text-[10px] font-extrabold uppercase text-[#475569]">Atk Speed</div>
              <div className="font-mono tabular-nums text-[11px] sm:text-sm font-extrabold">
                {Math.round(stats.attackSpeedMult * 100)}%
              </div>
            </div>
            <div className="bg-white border-2 border-[#0a0a0c] px-1.5 py-0.5 sm:px-2 sm:py-1">
              <div className="text-[8px] sm:text-[10px] font-extrabold uppercase text-[#475569]">Move Spd</div>
              <div className="font-mono tabular-nums text-[11px] sm:text-sm font-extrabold">
                {Math.round(stats.moveSpeedMult * 100)}%
              </div>
            </div>
            <div className="bg-white border-2 border-[#0a0a0c] px-1.5 py-0.5 sm:px-2 sm:py-1">
              <div className="text-[8px] sm:text-[10px] font-extrabold uppercase text-[#475569]">Reload</div>
              <div className="font-mono tabular-nums text-[11px] sm:text-sm font-extrabold">
                {Math.round(stats.reloadSpeedMult * 100)}%
              </div>
            </div>
            <div className="bg-white border-2 border-[#0a0a0c] px-1.5 py-0.5 sm:px-2 sm:py-1">
              <div className="text-[8px] sm:text-[10px] font-extrabold uppercase text-[#475569]">Max Ammo</div>
              <div className="font-mono tabular-nums text-[11px] sm:text-sm font-extrabold">{hud.maxAmmo}</div>
            </div>
            <div className="bg-white border-2 border-[#0a0a0c] px-1.5 py-0.5 sm:px-2 sm:py-1">
              <div className="text-[8px] sm:text-[10px] font-extrabold uppercase text-[#475569]">XP Magnet</div>
              <div className="font-mono tabular-nums text-[11px] sm:text-sm font-extrabold">
                {Math.round(stats.magnetRadiusMult * 100)}%
              </div>
            </div>
          </div>

          {/* Filter Tabs: Active Run Blessings vs Full Hero Pool */}
          <div className="flex items-center gap-2 mt-2 short:mt-1.5">
            <button
              type="button"
              onClick={() => setTab('ACTIVE')}
              className={`min-h-[34px] sm:min-h-[38px] px-3 py-1 rounded-sm text-xs font-extrabold uppercase tracking-wide transition-colors cursor-pointer comic-btn ${
                tab === 'ACTIVE'
                  ? 'bg-[#0a0a0c] text-yellow-400'
                  : 'bg-white hover:bg-yellow-50 text-[#0a0a0c]'
              }`}
            >
              Owned ({activeBlessings.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('ALL')}
              className={`min-h-[34px] sm:min-h-[38px] px-3 py-1 rounded-sm text-xs font-extrabold uppercase tracking-wide transition-colors cursor-pointer comic-btn ${
                tab === 'ALL'
                  ? 'bg-[#0a0a0c] text-yellow-400'
                  : 'bg-white hover:bg-yellow-50 text-[#0a0a0c]'
              }`}
            >
              All Available ({availablePool.length})
            </button>
          </div>
        </div>

        {/* Scrollable Blessings Grid */}
        <div className="p-3 sm:p-6 overflow-y-auto flex-1">
          {visibleList.length === 0 ? (
            <div className="bg-white border-[3px] border-[#0a0a0c] p-6 sm:p-8 text-center comic-panel-sm">
              <Sparkles className="w-8 h-8 mx-auto mb-2 text-amber-500 stroke-[2.4]" />
              <h3 className="font-display text-2xl tracking-wide mb-1">
                {tab === 'ALL' ? 'All Forge Blessings Maxed!' : 'No Forge Blessings Claimed Yet'}
              </h3>
              <p className="text-sm font-semibold text-[#475569] max-w-md mx-auto mb-4">
                {tab === 'ALL'
                  ? 'Every Forge Blessing available to your champion has reached maximum rank for this run.'
                  : 'Gather XP gems from fallen foes or crack open Boss Tome Chests to forge blessings for your run.'}
              </p>
              {tab === 'ACTIVE' && availablePool.length > 0 && (
                <button
                  type="button"
                  onClick={() => setTab('ALL')}
                  className="min-h-[42px] px-4 py-2 rounded-sm bg-sky-400 hover:bg-sky-300 text-[#0a0a0c] text-xs font-extrabold uppercase tracking-wide cursor-pointer comic-btn"
                >
                  Browse Available Blessings ({availablePool.length})
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {visibleList.map((opt) => {
                const rank = hud.relics[opt.id] || 0;
                const isMaxed = rank >= opt.maxStacks;
                const badge = opt.hero ? getHeroBadge(opt.hero) : null;
                return (
                  <div
                    key={opt.id}
                    className={`relative overflow-hidden flex flex-col justify-between p-3.5 sm:p-4 rounded-sm border-[3px] border-[#0a0a0c] shadow-[3px_3px_0_#0a0a0c] ${
                      rank > 0 ? 'bg-white' : 'bg-[#f4efe1] opacity-80'
                    }`}
                  >
                    {rank > 0 && (
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b ${getCardAccentTint(opt.accent)}`}
                      />
                    )}
                    <div className="relative z-10">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <ForgeBlessingEmblem id={opt.id} accent={opt.accent} compact />
                        <div className="flex items-center gap-1.5">
                          <div className="flex items-center gap-0.5" aria-label={`Rank ${rank} of ${opt.maxStacks}`}>
                            {Array.from({ length: opt.maxStacks }).map((_, idx) => (
                              <span
                                key={idx}
                                className={`w-2.5 h-2.5 border-[1.5px] border-[#0a0a0c] ${
                                  idx < rank ? 'bg-yellow-400' : 'bg-[#1e222e]/15'
                                }`}
                              />
                            ))}
                          </div>
                          <span
                            className={`font-mono tabular-nums text-[11px] font-extrabold ${
                              isMaxed ? 'text-emerald-700' : 'text-[#334155]'
                            }`}
                          >
                            {isMaxed ? 'MAX' : `${rank}/${opt.maxStacks}`}
                          </span>
                        </div>
                      </div>

                      {badge && (
                        <div className="mb-1">
                          <span
                            className={`inline-block px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider border border-[#0a0a0c] ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                      )}

                      <h3 className="font-display text-lg sm:text-xl tracking-wide text-[#0a0a0c] leading-tight mb-1">
                        {opt.name}
                      </h3>
                      <p className="text-xs sm:text-sm font-medium text-[#334155] leading-snug">
                        {opt.summary}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const HadesPortraitSvg: React.FC = () => (
  <svg
    viewBox="0 0 96 96"
    className="w-16 h-16 sm:w-20 sm:h-20 short:w-14 short:h-14 shrink-0 border-[2.5px] border-[#0a0a0c] bg-[#141224] rounded-sm shadow-[2px_2px_0_#0a0a0c]"
    role="img"
    aria-label="Lord Hades"
  >
    <defs>
      <radialGradient id="hadesAura" cx="50%" cy="48%" r="50%">
        <stop offset="0%" stopColor="#facc15" stopOpacity="0.45" />
        <stop offset="65%" stopColor="#ef4444" stopOpacity="0.18" />
        <stop offset="100%" stopColor="#0a0a0c" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width="96" height="96" fill="#141224" />
    <circle cx="48" cy="48" r="44" fill="url(#hadesAura)" />
    {/* Golden Two-Pronged Bident behind shoulder */}
    <line x1="78" y1="90" x2="78" y2="28" stroke="#0a0a0c" strokeWidth="6" strokeLinecap="round" />
    <line x1="78" y1="90" x2="78" y2="28" stroke="#facc15" strokeWidth="3" strokeLinecap="round" />
    <path d="M70 12 L72 28 L84 28 L86 12" fill="none" stroke="#0a0a0c" strokeWidth="5.5" strokeLinejoin="round" />
    <path d="M70 12 L72 28 L84 28 L86 12" fill="none" stroke="#fef08a" strokeWidth="2.6" strokeLinejoin="round" />
    {/* Crimson Underworld Mantle & Spiked Pauldrons */}
    <path d="M12 94 Q20 62 48 62 Q76 62 84 94 Z" fill="#991b1b" stroke="#0a0a0c" strokeWidth="3" />
    <path d="M18 72 L30 62 L36 74 L16 82 Z" fill="#eab308" stroke="#0a0a0c" strokeWidth="2.5" />
    <path d="M78 72 L66 62 L60 74 L80 82 Z" fill="#eab308" stroke="#0a0a0c" strokeWidth="2.5" />
    {/* Hades Head, Iron Crown & Beard */}
    <path d="M27 32 L32 10 L40 24 L48 6 L56 24 L64 10 L69 32 Z" fill="#facc15" stroke="#0a0a0c" strokeWidth="2.8" strokeLinejoin="round" />
    <ellipse cx="48" cy="44" rx="17" ry="19" fill="#334155" stroke="#0a0a0c" strokeWidth="3" />
    {/* Beard & Jawline */}
    <path d="M33 48 Q48 68 63 48 L56 69 L48 73 L40 69 Z" fill="#0f172a" stroke="#0a0a0c" strokeWidth="2.5" strokeLinejoin="round" />
    {/* Glowing Sovereign Amber Eyes */}
    <polygon points="36,41 44,43 38,46" fill="#fde047" />
    <polygon points="60,41 52,43 58,46" fill="#fde047" />
    {/* Confident Smirk */}
    <path d="M42 53 Q48 56 54 53" fill="none" stroke="#faf3e0" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

interface EndModalProps {
  variant: 'VICTORY' | 'GAME_OVER';
  hero?: HeroId;
  stats: RunStats;
  bestScore: number;
  isNewHighScore: boolean;
  onPlayAgain: () => void;
  onContinueEndless?: () => void;
  onTitleScreen: () => void;
}

export const EndModal: React.FC<EndModalProps> = ({
  variant,
  hero,
  stats,
  bestScore,
  isNewHighScore,
  onPlayAgain,
  onContinueEndless,
  onTitleScreen,
}) => {
  const isVictory = variant === 'VICTORY';
  const championName = getChampionTitle(hero);
  const bossWord = stats.bossesDefeated === 1 ? 'boss' : 'bosses';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0a0a0c]/85 p-2.5 sm:p-5 select-none">
      <div className="w-full max-w-md max-h-[95dvh] overflow-y-auto bg-[#faf3e0] text-[#0a0a0c] comic-panel comic-halftone p-3.5 sm:p-6 short:p-3">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <div
            className={`inline-block px-2.5 py-0.5 comic-panel-sm -skew-x-6 ${
              isVictory ? 'bg-yellow-400 text-[#0a0a0c]' : 'bg-red-500 text-white'
            }`}
          >
            <span className="block skew-x-6 text-[11px] sm:text-xs font-extrabold uppercase tracking-wide">
              {isVictory
                ? 'Hades Has Returned!'
                : `Fallen at ${formatTime(stats.elapsedSeconds)} · Lv.${stats.level}`}
            </span>
          </div>
          {isNewHighScore && (
            <span className="text-xs font-extrabold uppercase tracking-wide text-red-600">
              New High Score!
            </span>
          )}
        </div>

        <h2 className="font-display text-2xl sm:text-4xl short:text-2xl tracking-wide text-[#0a0a0c] mb-2 sm:mb-3 short:mb-1.5">
          {isVictory ? 'Arena Conquered!' : 'Fallen Before Dawn'}
        </h2>

        {isVictory && (
          <div className="flex items-center gap-2.5 sm:gap-3 bg-white border-[2.5px] border-[#0a0a0c] p-2.5 sm:p-3 mb-2.5 sm:mb-3.5 short:mb-2 shadow-[3px_3px_0_#0a0a0c]">
            <HadesPortraitSvg />
            <div className="min-w-0">
              <div className="inline-block px-1.5 py-0.5 bg-[#0a0a0c] text-yellow-400 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider mb-1">
                Lord Hades · Ruler of the Dead
              </div>
              <p className="text-[11px] sm:text-xs font-bold text-[#0a0a0c] leading-snug">
                &ldquo;Congratulations, {championName}! You conquered {stats.bossesDefeated} {bossWord}, felled {stats.enemiesSlain.toLocaleString()} foes, and mastered the Hades Time Arena!&rdquo;
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-x-3 sm:gap-x-5 gap-y-1.5 sm:gap-y-2 py-2.5 sm:py-3 border-y-[2.5px] border-[#0a0a0c] mb-3 sm:mb-4 short:mb-2.5 text-xs sm:text-sm bg-white/75 px-3 sm:px-4">
          <div className="flex justify-between gap-1">
            <span className="font-bold text-[#475569]">Time</span>
            <span className="font-mono tabular-nums font-extrabold text-[#0a0a0c]">
              {formatTime(stats.elapsedSeconds)}
            </span>
          </div>
          <div className="flex justify-between gap-1">
            <span className="font-bold text-[#475569]">Level</span>
            <span className="font-mono tabular-nums font-extrabold text-[#0a0a0c]">
              Lv.{stats.level}
            </span>
          </div>
          <div className="flex justify-between gap-1">
            <span className="font-bold text-[#475569]">Score</span>
            <span className="font-mono tabular-nums font-extrabold text-[#0a0a0c]">
              {stats.score.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between gap-1">
            <span className="font-bold text-[#475569]">Best</span>
            <span className="font-mono tabular-nums font-extrabold text-[#0a0a0c]">
              {bestScore.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between gap-1">
            <span className="font-bold text-[#475569]">Slain</span>
            <span className="font-mono tabular-nums font-extrabold text-[#0a0a0c]">
              {stats.enemiesSlain}
            </span>
          </div>
          <div className="flex justify-between gap-1">
            <span className="font-bold text-[#475569]">Boss · Max</span>
            <span className="font-mono tabular-nums font-extrabold text-red-600">
              {stats.bossesDefeated} · {stats.bestCombo}x
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:gap-2.5">
          {isVictory && onContinueEndless && (
            <button
              type="button"
              onClick={onContinueEndless}
              className="w-full min-h-[42px] sm:min-h-[46px] short:min-h-[38px] py-2 px-4 rounded-sm bg-yellow-400 hover:bg-yellow-300 text-[#0a0a0c] font-bold text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap comic-btn"
            >
              Continue Endless
            </button>
          )}
          <button
            type="button"
            onClick={onPlayAgain}
            className={`w-full min-h-[42px] sm:min-h-[46px] short:min-h-[38px] py-2 px-4 rounded-sm font-bold text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap comic-btn ${
              isVictory
                ? 'bg-white hover:bg-yellow-50 text-[#0a0a0c]'
                : 'bg-yellow-400 hover:bg-yellow-300 text-[#0a0a0c]'
            }`}
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onTitleScreen}
            className="w-full min-h-[42px] sm:min-h-[46px] short:min-h-[38px] py-2 px-4 rounded-sm bg-[#e5dec9] hover:bg-[#d8cfb4] text-[#0a0a0c] font-bold text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap comic-btn"
          >
            Title Screen
          </button>
        </div>
      </div>
    </div>
  );
};
