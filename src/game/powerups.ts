import { PowerUpKind } from './types';

export interface PowerUpMeta {
  name: string;
  shortLabel: string;
  summary: string;
  bgClass: string;
  badgeTextClass: string;
}

export const POWERUP_META: Record<PowerUpKind, PowerUpMeta> = {
  ZEUS_FURY: {
    name: 'Bolt of Zeus',
    shortLabel: 'ZEUS',
    summary: 'Shockwave + 8s +55% Damage & Speed',
    bgClass: 'bg-yellow-400 hover:bg-yellow-300 text-[#0a0a0c]',
    badgeTextClass: 'text-yellow-300',
  },
  AEGIS_WARD: {
    name: 'Aegis Ward',
    shortLabel: 'AEGIS',
    summary: '1-Hit Heart Shield (after 200 hits) + 6s Invulnerable Reflect Aura',
    bgClass: 'bg-sky-400 hover:bg-sky-300 text-[#0a0a0c]',
    badgeTextClass: 'text-sky-300',
  },
  AMBROSIA_SURGE: {
    name: 'Ambrosia Surge',
    shortLabel: 'NECTAR',
    summary: '+2 Hearts + Refill Ammo, Dash & Slam',
    bgClass: 'bg-emerald-400 hover:bg-emerald-300 text-[#0a0a0c]',
    badgeTextClass: 'text-emerald-300',
  },
  ARES_BLOODLUST: {
    name: 'Wrath of Ares',
    shortLabel: 'ARES',
    summary: '8s +42% Reach, +38% Speed & +30% Damage',
    bgClass: 'bg-red-500 hover:bg-red-400 text-white',
    badgeTextClass: 'text-red-400',
  },
  BLADE_VORTEX: {
    name: 'Whirling Swords',
    shortLabel: 'SWORDS',
    summary: '9s of 4 Spinning Swords that slice foes & parry bolts',
    bgClass: 'bg-purple-400 hover:bg-purple-300 text-[#0a0a0c]',
    badgeTextClass: 'text-purple-300',
  },
  RICOCHET_BLADE: {
    name: 'Ricochet Blade',
    shortLabel: 'RICOCHET',
    summary: '30s · Shoots a sword every 10s that bounces between 2 foes',
    bgClass: 'bg-teal-400 hover:bg-teal-300 text-[#0a0a0c]',
    badgeTextClass: 'text-teal-300',
  },
};
