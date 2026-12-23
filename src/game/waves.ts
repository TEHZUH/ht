import { EnemyKind } from './types';

export interface WaveSpawnSpec {
  kind: EnemyKind;
  count: number;
}

export interface WaveDefinition {
  wave: number;
  title: string;
  isBossWave: boolean;
  spawns: WaveSpawnSpec[];
  hpScale: number;
}

export interface SurvivalPhaseConfig {
  phase: number;
  title: string;
  spawnInterval: number;
  packSize: number;
  maxActiveEnemies: number;
  hpScale: number;
  speedScale: number;
  aggressionScale: number;
  projSpeedScale: number;
  eliteChance: number;
  threatLevel: number;
  threatMult: number;
  enemyPool: EnemyKind[];
}

const PHASE_TITLES = [
  'Dusk Falls',
  'Harpy Prowl',
  'Arachne Nest',
  'Myrmidon Vanguard',
  'Cyclops Approaching',
  'Gorgon Nightfall',
  'Lernean Swarm',
  'Bronze Phalanx',
  'Centaur Stampede',
  'Queen of Gorgons',
  'Shadow Hunt',
  'Siren Tide',
  'Minotaur Legion',
  'Tartarus Breach',
  'Hound of Hades',
  'Asphodel Frenzy',
  'Styx Tempest',
  'Blood Moon',
  'Abyssal Eclipse',
  'Final Dawn Siege',
];

const EARLY_POOL: EnemyKind[] = [
  'STALKER',
  'STALKER',
  'HYDRA_SPAWN',
  'ARACHNE',
  'HADES_DOG',
];

const MID_EARLY_POOL: EnemyKind[] = [
  'STALKER',
  'HYDRA_SPAWN',
  'MYRMIDON',
  'ARACHNE',
  'MEDUSA',
  'HADES_DOG',
  'SATYR',
  'MINOTAUR_AXE',
  'STYGIAN_REAPER',
  'FORGE_CRUSHER',
];

const MID_POOL: EnemyKind[] = [
  'MYRMIDON',
  'CENTAUR',
  'BASTION',
  'CHARGER',
  'ARACHNE',
  'MEDUSA',
  'HADES_DOG',
  'ACOLYTE',
  'SATYR',
  'SIREN',
  'MINOTAUR_AXE',
  'HYDRA_SPAWN',
  'STYGIAN_REAPER',
  'FORGE_CRUSHER',
];

const LATE_POOL: EnemyKind[] = [
  'MYRMIDON',
  'CENTAUR',
  'BASTION',
  'CHARGER',
  'MINOTAUR_AXE',
  'CYCLOPS_BRUTE',
  'MEDUSA',
  'HADES_DOG',
  'ACOLYTE',
  'SATYR',
  'SIREN',
  'ARACHNE',
  'HYDRA_SPAWN',
  'STYGIAN_REAPER',
  'FORGE_CRUSHER',
];

export function getSurvivalPhase(
  elapsedSeconds: number,
  nightDuration: number,
  endlessMode: boolean
): SurvivalPhaseConfig {
  const safeDur = Math.max(60, nightDuration);
  const progress = elapsedSeconds / safeDur;
  const clampedProg = Math.min(1, Math.max(0, progress));
  // Map 0..1 of the night across 20 escalating phases, then climb in endless
  const phase = endlessMode
    ? 20 + Math.floor(Math.max(0, elapsedSeconds - safeDur) / 40) + 1
    : Math.min(20, Math.max(1, Math.floor(progress * 20) + 1));

  const title =
    phase <= 20
      ? PHASE_TITLES[phase - 1]
      : `Endless Abyss · Minute ${Math.floor(elapsedSeconds / 60) + 1}`;

  // Gentle opening ramp in minute 1, then steady balanced scaling through dawn and endless
  const pastFirstMinute = elapsedSeconds >= 60;
  const minutesAfterOne = pastFirstMinute ? (elapsedSeconds - 60) / 60 : 0;
  const endlessMinutes = endlessMode ? Math.max(0, (elapsedSeconds - safeDur) / 60) : 0;
  const threatLevel = pastFirstMinute ? Math.floor(elapsedSeconds / 60) : 0;

  let enemyPool: EnemyKind[];
  if (!pastFirstMinute && phase <= 1) enemyPool = EARLY_POOL;
  else if (elapsedSeconds < 180 && phase <= 4) enemyPool = MID_EARLY_POOL;
  else if (elapsedSeconds < 360 && phase <= 10) enemyPool = MID_POOL;
  else enemyPool = LATE_POOL;

  const lateSurge = clampedProg > 0.55 ? (clampedProg - 0.55) / 0.45 : 0;
  const endlessBonus = endlessMode ? Math.min(5, Math.floor(Math.max(0, phase - 20) * 0.65)) : 0;

  // Active early pacing (~2.2s interval, 2-enemy packs) tapering down smoothly without overwhelming flood
  const spawnInterval = Math.max(
    endlessMode ? 0.34 : 0.45,
    2.25 - clampedProg * 1.38 - Math.min(0.45, minutesAfterOne * 0.032) - endlessBonus * 0.02
  );
  const packSize = Math.min(
    endlessMode ? 15 : 11,
    2 +
      Math.floor(clampedProg * 6) +
      Math.floor(lateSurge * 1.5) +
      Math.floor(Math.min(2.5, minutesAfterOne * 0.16)) +
      endlessBonus
  );
  const maxActiveEnemies = Math.min(
    endlessMode ? 88 : 66,
    12 +
      Math.round(clampedProg * 36) +
      Math.round(Math.min(18, minutesAfterOne * 1.1)) +
      endlessBonus * 3
  );

  // Smooth linear+blended HP curve: ~0.90x at start, ~4.5x mid-run, ~8.5x by dawn (avoiding 25x sponge walls)
  const hpScale =
    0.9 +
    clampedProg * 3.8 +
    minutesAfterOne * 0.2 +
    endlessMinutes * 0.45;

  const speedScale = Math.min(
    endlessMode ? 1.54 : 1.38,
    0.98 + clampedProg * 0.26 + Math.min(0.16, minutesAfterOne * 0.011) + endlessMinutes * 0.025
  );
  const aggressionScale = pastFirstMinute
    ? Math.min(
        endlessMode ? 1.62 : 1.44,
        1.03 + clampedProg * 0.25 + Math.min(0.18, minutesAfterOne * 0.012) + endlessMinutes * 0.03
      )
    : 1;
  const projSpeedScale = pastFirstMinute
    ? Math.min(
        endlessMode ? 1.38 : 1.26,
        1.02 + clampedProg * 0.15 + Math.min(0.1, minutesAfterOne * 0.007) + endlessMinutes * 0.02
      )
    : 1;
  const eliteChance = pastFirstMinute
    ? Math.min(endlessMode ? 0.38 : 0.28, 0.05 + clampedProg * 0.16 + minutesAfterOne * 0.006)
    : 0;
  const threatMult = pastFirstMinute
    ? Number((1 + clampedProg * 1.6 + minutesAfterOne * 0.12 + endlessMinutes * 0.2).toFixed(2))
    : 1;

  return {
    phase,
    title,
    spawnInterval,
    packSize,
    maxActiveEnemies,
    hpScale,
    speedScale,
    aggressionScale,
    projSpeedScale,
    eliteChance,
    threatLevel,
    threatMult,
    enemyPool,
  };
}

export function getWaveDefinition(wave: number): WaveDefinition {
  const pool = wave <= 2 ? EARLY_POOL : wave <= 6 ? MID_EARLY_POOL : wave <= 12 ? MID_POOL : LATE_POOL;
  return {
    wave,
    title: PHASE_TITLES[(wave - 1) % PHASE_TITLES.length],
    isBossWave: wave % 5 === 0,
    spawns: [{ kind: pool[0], count: 4 }],
    hpScale: 1 + (wave - 1) * 0.12,
  };
}
