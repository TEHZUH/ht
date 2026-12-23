import { soundEngine } from './audio';
import { hapticsEngine } from './haptics';
import {
  ArenaId,
  ArenaPillar,
  BabyDragonEntity,
  BeastFormId,
  BossChestPickup,
  ComicCallout,
  DifficultyId,
  Elemental3dBurst,
  Elemental3dKind,
  ElementalFx,
  EnemyEntity,
  EnemyKind,
  FloatingText,
  GhostTrail,
  GiantSwordChop,
  GodSpiritKind,
  GraphicsQuality,
  HazardZone,
  HeroId,
  HudSnapshot,
  KeteaEruption,
  NightMode,
  Particle,
  ParticleShape,
  PetCyclopsEntity,
  PetLizardEntity,
  PetZeusEntity,
  PlayerEntity,
  PlayerStats,
  PoseidonTentacleStrike,
  PowerUpKind,
  PowerUpPickup,
  ProjectileEntity,
  RunStats,
  ShockwaveEffect,
  SlashArcEffect,
  SummonedFamiliarEntity,
  UpgradeId,
  WeaponCleaveStyle,
  WeaponDropPickup,
  WeaponElement,
  XpGemPickup,
} from './types';
import { CIRCE_CREATURE_SPECS, computePlayerStats, createInitialRelics, getUpgradeOption } from './upgrades';
import { getSurvivalPhase } from './waves';
import { drawGiantSwordChop3d, drawGiantSwordFloor, drawKeteaEruption3d, drawKeteaRiftFloor, drawPoseidonTentacle3d, drawSummon3DModel, MeshBuilder3D } from './summonModels3d';
import { drawHero3DModel } from './heroModels3d';
import { drawBoss3DModel } from './bossModels3d';
import { drawMinion3DModel } from './minionModels3d';
import { ELEMENTAL_WEAPONS, WEAPON_ELEMENTS } from './weapons';

export const ARENA_W = 2244;
export const ARENA_H = 1452;
const PARTICLE_POOL_SIZE = 260;
const GRID_CELL = 128;
const GRID_COLS = Math.ceil(ARENA_W / GRID_CELL);
const GRID_ROWS = Math.ceil(ARENA_H / GRID_CELL);
const ARENA_BRAZIERS: readonly [number, number][] = [
  [308, 52],
  [ARENA_W / 2, 52],
  [ARENA_W - 308, 52],
  [308, ARENA_H - 52],
  [ARENA_W / 2, ARENA_H - 52],
  [ARENA_W - 308, ARENA_H - 52],
  [52, 374],
  [52, ARENA_H - 374],
  [ARENA_W - 52, 374],
  [ARENA_W - 52, ARENA_H - 374],
];

const SEER_GOD_SPIRIT_CYCLE: readonly {
  kind: GodSpiritKind;
  label: string;
  color: string;
}[] = [
  { kind: 'SPIRIT_ZEUS', label: 'ZEUS!', color: '#fde047' },
  { kind: 'SPIRIT_POSEIDON', label: 'POSEIDON!', color: '#22d3ee' },
  { kind: 'SPIRIT_ARES', label: 'ARES!', color: '#ef4444' },
  { kind: 'SPIRIT_ATHENA', label: 'ATHENA!', color: '#facc15' },
  { kind: 'SPIRIT_APOLLO', label: 'APOLLO!', color: '#fbbf24' },
  { kind: 'SPIRIT_HADES', label: 'HADES!', color: '#c084fc' },
];

const BEAST_FORM_CYCLE: readonly {
  id: BeastFormId;
  label: string;
  color: string;
  burstColor: string;
}[] = [
  { id: 'LION', label: 'LION FORM!', color: '#f59e0b', burstColor: '#dc2626' },
  { id: 'BOAR', label: 'BOAR FORM!', color: '#ea580c', burstColor: '#78350f' },
  { id: 'EAGLE', label: 'EAGLE FORM!', color: '#38bdf8', burstColor: '#facc15' },
  { id: 'WOLF', label: 'WOLF FORM!', color: '#10b981', burstColor: '#475569' },
];

interface ArenaThemeConfig {
  id: ArenaId;
  name: string;
  chamfer: number;
  gutterBg: string;
  wallBg: string;
  floorBase: string;
  floorCenter: string;
  trimColor: string;
  gridColor: string;
  ringColor: string;
  pillarBase: string;
  pillarCap: string;
  pillarTrim: string;
  pillarRadius: number;
  pillarHp: number;
  brazierGlow: string;
  brazierFlameOuter: string;
  brazierFlameInner: string;
  pillarOffsets: [number, number][];
}

const ARENA_IDS: ArenaId[] = ['TARTARUS_PIT', 'OLYMPUS_SANCTUM', 'STYX_FORGE'];

const ARENA_CONFIGS: Record<ArenaId, ArenaThemeConfig> = {
  TARTARUS_PIT: {
    id: 'TARTARUS_PIT',
    name: 'Tartarus Pit',
    chamfer: 198,
    gutterBg: '#0e1017',
    wallBg: '#252936',
    floorBase: '#2b3040',
    floorCenter: '#343a4d',
    trimColor: '#facc15',
    gridColor: 'rgba(10, 10, 12, 0.55)',
    ringColor: 'rgba(250, 204, 21, 0.25)',
    pillarBase: '#3b4358',
    pillarCap: '#525d78',
    pillarTrim: '#facc15',
    pillarRadius: 36,
    pillarHp: 150,
    brazierGlow: 'rgba(245, 158, 11, 0.14)',
    brazierFlameOuter: '#f97316',
    brazierFlameInner: '#fef08a',
    pillarOffsets: [
      [-473, -292],
      [473, -292],
      [-473, 292],
      [473, 292],
    ],
  },
  OLYMPUS_SANCTUM: {
    id: 'OLYMPUS_SANCTUM',
    name: 'Olympus Sanctum',
    chamfer: 292,
    gutterBg: '#0c1322',
    wallBg: '#1e2c48',
    floorBase: '#233352',
    floorCenter: '#2e446b',
    trimColor: '#38bdf8',
    gridColor: 'rgba(12, 24, 52, 0.52)',
    ringColor: 'rgba(56, 189, 248, 0.34)',
    pillarBase: '#3c5175',
    pillarCap: '#617ca8',
    pillarTrim: '#38bdf8',
    pillarRadius: 32,
    pillarHp: 165,
    brazierGlow: 'rgba(56, 189, 248, 0.18)',
    brazierFlameOuter: '#38bdf8',
    brazierFlameInner: '#e0f2fe',
    pillarOffsets: [
      [-572, 0],
      [572, 0],
      [-280, -346],
      [280, -346],
      [-280, 346],
      [280, 346],
    ],
  },
  STYX_FORGE: {
    id: 'STYX_FORGE',
    name: 'Styx Arena',
    chamfer: 116,
    gutterBg: '#120b0c',
    wallBg: '#291819',
    floorBase: '#211618',
    floorCenter: '#301d1d',
    trimColor: '#f97316',
    gridColor: 'rgba(12, 6, 8, 0.68)',
    ringColor: 'rgba(249, 115, 22, 0.35)',
    pillarBase: '#3c2525',
    pillarCap: '#59332d',
    pillarTrim: '#f97316',
    pillarRadius: 38,
    pillarHp: 200,
    brazierGlow: 'rgba(239, 68, 68, 0.18)',
    brazierFlameOuter: '#ef4444',
    brazierFlameInner: '#fde047',
    pillarOffsets: [
      [-385, -182],
      [385, -182],
      [-385, 270],
      [385, 270],
      [0, -390],
      [0, 390],
    ],
  },
};

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  attackHeld: boolean;
  mouseWorldX: number;
  mouseWorldY: number;
  mouseScreenX: number;
  mouseScreenY: number;
  hasMouseMoved: boolean;
  attackBuffer: number;
  dashBuffer: number;
  slamBuffer: number;
  joyX: number;
  joyY: number;
  joyActive: boolean;
  touchMode: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onWaveClear: (wave: number, isBossWave: boolean) => void;
  onVictory: (stats: RunStats) => void;
  onGameOver: (stats: RunStats) => void;
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return v < min ? min : v > max ? max : v;
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function dist(x1: number, y1: number, x2: number, y2: number): number {
  return Math.hypot(x2 - x1, y2 - y1);
}

function distSq(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return dx * dx + dy * dy;
}

function swapRemove<T>(arr: T[], idx: number): void {
  const last = arr.length - 1;
  if (idx < last) arr[idx] = arr[last];
  arr.pop();
}

const NEW_BOSS_KINDS: readonly EnemyKind[] = [
  'BOSS_KRONOS',
  'BOSS_HYDRA',
  'BOSS_MINOTAUR',
  'BOSS_TYPHON',
];

const ALL_BOSS_KINDS: readonly EnemyKind[] = [
  'BOSS_KRONOS',
  'BOSS_HYDRA',
  'BOSS_MINOTAUR',
  'BOSS_TYPHON',
  'BOSS_JUGGERNAUT',
  'BOSS_SOVEREIGN',
  'BOSS_WARDEN',
];

const BOSS_DECK_STORAGE_KEY = 'hta_boss_deck_v1';

function shuffleBossKinds(kinds: readonly EnemyKind[]): EnemyKind[] {
  const arr = [...kinds];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export class ArenaEngine {
  private callbacks: EngineCallbacks;
  private nextId = 1;

  public player!: PlayerEntity;
  public relics: Record<UpgradeId, number> = createInitialRelics();
  public stats: PlayerStats = computePlayerStats(this.relics);
  public runStats: RunStats = {
    wave: 1,
    level: 1,
    xp: 0,
    nextLevelXp: 45,
    timeRemaining: 1200,
    nightDuration: 1200,
    score: 0,
    enemiesSlain: 0,
    bossesDefeated: 0,
    bestCombo: 0,
    deflects: 0,
    elapsedSeconds: 0,
  };

  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private hazards: HazardZone[] = [];
  private slashArcs: SlashArcEffect[] = [];
  private shockwaves: ShockwaveEffect[] = [];
  private ghostTrails: GhostTrail[] = [];
  private floatingTexts: FloatingText[] = [];
  private comicCallouts: ComicCallout[] = [];
  private pillars: ArenaPillar[] = [];
  private powerUps: PowerUpPickup[] = [];
  private weaponDrops: WeaponDropPickup[] = [];
  private xpGems: XpGemPickup[] = [];
  private bossChests: BossChestPickup[] = [];
  private petLizards: PetLizardEntity[] = [];
  private babyDragons: BabyDragonEntity[] = [];
  private petCyclopses: PetCyclopsEntity[] = [];
  private petZeuses: PetZeusEntity[] = [];
  private summonedFamiliars: SummonedFamiliarEntity[] = [];
  private equippedElement: WeaponElement | null = null;
  private waveWeaponDropsSpawned = 0;
  private lightningArcs: { x1: number; y1: number; x2: number; y2: number; life: number; maxLife: number }[] = [];
  private laserBeams: { x1: number; y1: number; x2: number; y2: number; life: number; maxLife: number; color: string }[] = [];
  private storedPowerUp: PowerUpKind | null = null;
  private activePowerUp: { kind: PowerUpKind; remaining: number; duration: number } | null = null;
  private swordSpinAngle = 0;
  private swordHitCooldowns: Map<number, number> = new Map();
  private ricochetTimer = 0;
  private wavePowerUpsDropped = 0;
  private playerWebTimer = 0;
  private selectedHero: HeroId = 'SWORD';
  private difficulty: DifficultyId = 'NORMAL';
  private nightMode: NightMode = '20MIN';
  private arenaId: ArenaId = 'TARTARUS_PIT';
  private nightDuration = 1200;
  private spawnPulseTimer = 0;
  private shrineSpawnTimer = 35;
  private triggeredBossMilestones: Set<number> = new Set();
  private runBossSchedule: EnemyKind[] = [...NEW_BOSS_KINDS];
  private endlessBossDeck: EnemyKind[] = [];
  private lastEndlessBossKind: EnemyKind | null = null;
  private endlessBossTimer = 120;
  private hadesVictoryActive = false;
  private hadesVictoryX = ARENA_W / 2;
  private hadesVictoryY = ARENA_H / 2;
  private killHealCounter = 0;
  private deflectSoulCounter = 0;
  private scytheCatchCounter = 0;
  private shieldHitSoulCounter = 0;
  private spartanKillCounter = 0;
  private circeKillCounter = 0;
  private seerSpiritCycleIndex = 0;
  private seerAttackCount = 0;
  private seerKillSoulCounter = 0;
  private seerSpirits: {
    kind: GodSpiritKind;
    color: string;
    life: number;
    maxLife: number;
    pulseTimer: number;
  }[] = [];
  private seerSpiritFlashes: {
    kind: GodSpiritKind;
    color: string;
    life: number;
    maxLife: number;
  }[] = [];
  private seerStormTimer = 0;
  private seerWarTimer = 0;
  private seerSolarTimer = 0;
  private seerAthenaParryCooldown = 0;
  private whipFuryStacks = 0;
  private whipFuryTimer = 0;
  private whipKillSoulCounter = 0;
  private shifterForm: BeastFormId = 'LION';
  private shifterPrevForms: BeastFormId[] = [];
  private shifterMorphCooldown = 0;
  private shifterFuryTimer = 0;
  private shifterMorphSoulHitCounter = 0;
  private shifterKillSoulCounter = 0;
  private heraclesKillSoulCounter = 0;
  private lyreTempoStacks = 0;
  private lyreTempoTimer = 0;
  private pendingSoulHeartCharges = 0;
  private pendingSoulHeartHits = 0;
  private hestiaSoulHitCounter = 0;
  private vsBloodWhipSoulHitCounter = 0;
  private lastPhaseSeen = 1;
  private lastEscalationMinute = 0;
  private currentAggressionScale = 1;
  private currentProjSpeedScale = 1;
  private currentThreatLevel = 0;
  private currentThreatMult = 1;
  private particles: Particle[] = [];
  private particleCursor = 0;
  private enemySnapPool: EnemyEntity[][] = [[], [], [], [], [], [], [], []];
  private enemySnapDepth = 0;
  private floorScorches: { x: number; y: number; r: number; alpha: number }[] = [];
  private elementalFx: ElementalFx[] = [];
  private elemental3dFx: Elemental3dBurst[] = [];
  private enemyGrid: EnemyEntity[][] = [];
  private enemyById: Map<number, EnemyEntity> = new Map();
  private activeBoss: EnemyEntity | null = null;
  private scratchEnemies: EnemyEntity[] = [];
  private scratchEnemies2: EnemyEntity[] = [];
  private projHitCandidates: EnemyEntity[] = [];
  private halftonePattern: CanvasPattern | null = null;
  private floorCacheCanvas: HTMLCanvasElement | null = null;
  private lightCanvas: HTMLCanvasElement | null = null;
  private lightCtx: CanvasRenderingContext2D | null = null;
  private lightStampCanvas: HTMLCanvasElement | null = null;

  private comboCount = 0;
  private comboTimer = 0;
  private readonly comboMaxTime = 3.2;
  private spartanRoarTimer = 0;
  private riposteTimer = 0;
  private catchSurgeTimer = 0;
  private laconiaFuryTimer = 0;
  private packFrenzyTimer = 0;
  private boomerangThrowCount = 0;
  private spearThrustCount = 0;
  private deathBurstDepth = 0;
  private phalanxShieldTimer = 0;
  private phalanxCycleTimer = 0;
  private phalanxSpinAngle = 0;
  private phalanxHitCooldowns: Map<number, number> = new Map();
  private achillesBladestormTimer = 0;
  private achillesBladestormTickTimer = 0;
  private achillesBladestormCooldown = 0;
  private achillesBladestormSpinAngle = 0;
  private achillesBladestormTickCount = 0;
  private achillesLeapTimer = 0;
  private achillesLeapDuration = 0.85;
  private starfallTimer = 0;
  private zeusBoltTimer = 0;
  private poseidonTridentTimer = 0;
  private geyserCooldown = 0;
  private geyserLock = false;
  private aresStacks = 0;
  private aresTimer = 0;
  private aphroditePulseTimer = 0;
  private demeterPulseTimer = 0;
  private hestiaTickTimer = 0;
  private hestiaHealTimer = 40;
  private powerUpAmbientTimer = 0;
  private zeusFuryBoltTimer = 0;
  private xpRemainder = 0;
  private vsAxeTimer = 0;
  private vsHolyWaterTimer = 0;
  private vsRunetracerTimer = 0;
  private vsGarlicTimer = 0;
  private vsCrossTimer = 0;
  private vsPentagramTimer = 0;
  private vsMagicWandTimer = 0;
  private vsFireWandTimer = 0;
  private vsClockLancetTimer = 0;
  private vsClockLancetAngle = 0;
  private vsClockLancetFlashTimer = 0;
  private vsBoneTimer = 0;
  private vsTornadoTimer = 0;
  private vsBloodWhipTimer = 0;
  private vsBloodWhipHitCounter = 0;
  private vsLightningRingTimer = 0;
  private vsBirdsDuoTimer = 0;
  private vsCatSwarmTimer = 0;
  private vsVictorySwordTimer = 0;
  private vsVictorySwordCount = 0;
  private vsAttractorTimer = 0;
  private vsPinionDropTimer = 0;
  private vsPinions: { x: number; y: number; angle: number }[] = [];
  private olympianBlackholeTimer = 0;
  private bounceSawbladeTimer = 0;
  private meteorRainTimer = 0;
  private chainFrostOrbTimer = 0;
  private berserkAttackCounter = 0;
  private solarLaserTimer = 0;
  private bloodMoonTimer = 0;
  private bloodMoonActiveTimer = 0;
  private arcaneMineTimer = 0;
  private ricochetGlaiveTimer = 0;
  private soulSiphonTimer = 0;
  private soulSiphonTickCounter = 0;
  private soulSiphonBeams: { x1: number; y1: number; x2: number; y2: number; life: number; maxLife: number }[] = [];
  private stardustBarrageTimer = 0;
  private titanSurgeTimer = 0;
  private titanSurgeActiveTimer = 0;
  private titanStepTimer = 0;
  private tempestCycloneAngle = 0;
  private tempestHitCooldowns: Map<number, number> = new Map();
  private valkyrieShotTimer = 0;
  private valkyrieOrbitAngle = 0;
  private frostfireLock = false;
  private nemesisFlashCooldown = 0;
  private vsMagnetFlashTimer = 0;
  private heraGemFlashCooldown = 0;
  private keteaTimer = 0;
  private keteaEruptions: KeteaEruption[] = [];
  private keteaCandidates: EnemyEntity[] = [];
  private achillesGiantSwordTimer = 0;
  private giantSwordChops: GiantSwordChop[] = [];
  private giantSwordCandidates: EnemyEntity[] = [];
  private poseidonTentacles: PoseidonTentacleStrike[] = [];
  private poseidonTentacleCandidates: EnemyEntity[] = [];

  private waveBanner: string | null = null;
  private waveBannerTimer = 0;
  private waveClearDelay = 0;
  private pendingWaveClear = false;
  private endlessMode = false;

  private hitstopTimer = 0;
  private shakeTrauma = 0;
  private camX = ARENA_W / 2;
  private camY = ARENA_H / 2;
  private camScale = 1;
  private viewW = 1280;
  private viewH = 720;
  private graphicsQuality: GraphicsQuality = 'HIGH';
  private time = 0;
  private hudSyncTimer = 0;
  private gpAttackWasDown = false;
  private gpDashWasDown = false;
  private gpSlamWasDown = false;
  private gpPowerWasDown = false;
  private gpActive = false;
  private autoAim = false;
  private autoPlay = false;
  private autoPlayStrafeDir = 1;
  private autoPlayStrafeTimer = 2.6;
  private autoPlayShapeshiftTimer = 4.5;
  private dashHintX = 0;
  private dashHintY = 0;

  public input: InputState = {
    up: false,
    down: false,
    left: false,
    right: false,
    attackHeld: false,
    mouseWorldX: ARENA_W / 2 + 100,
    mouseWorldY: ARENA_H / 2,
    mouseScreenX: 0,
    mouseScreenY: 0,
    hasMouseMoved: false,
    attackBuffer: 0,
    dashBuffer: 0,
    slamBuffer: 0,
    joyX: 0,
    joyY: 0,
    joyActive: false,
    touchMode: false,
  };

  constructor(callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        z: 0,
        vz: 0,
        rot: 0,
        vrot: 0,
        is3D: false,
        size: 3,
        life: 0,
        maxLife: 0.5,
        color: '#f59e0b',
        drag: 4,
        glow: false,
        shape: 'CIRCLE',
      });
    }
    const totalCells = GRID_COLS * GRID_ROWS;
    for (let i = 0; i < totalCells; i++) {
      this.enemyGrid.push([]);
    }
    this.resetRun();
  }

  private rebuildEnemyIndex(): void {
    for (let i = 0; i < this.enemyGrid.length; i++) {
      this.enemyGrid[i].length = 0;
    }
    this.enemyById.clear();
    let boss: EnemyEntity | null = null;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.hp <= 0) continue;
      this.enemyById.set(e.id, e);
      if (e.isBoss && !boss) boss = e;
      const cx = clamp(Math.floor(e.x / GRID_CELL), 0, GRID_COLS - 1);
      const cy = clamp(Math.floor(e.y / GRID_CELL), 0, GRID_ROWS - 1);
      this.enemyGrid[cy * GRID_COLS + cx].push(e);
    }
    this.activeBoss = boss;
  }

  private collectNearbyEnemies(x: number, y: number, radius: number, out: EnemyEntity[]): void {
    out.length = 0;
    const minCx = Math.max(0, Math.floor((x - radius) / GRID_CELL));
    const maxCx = Math.min(GRID_COLS - 1, Math.floor((x + radius) / GRID_CELL));
    const minCy = Math.max(0, Math.floor((y - radius) / GRID_CELL));
    const maxCy = Math.min(GRID_ROWS - 1, Math.floor((y + radius) / GRID_CELL));
    for (let cy = minCy; cy <= maxCy; cy++) {
      const row = cy * GRID_COLS;
      for (let cx = minCx; cx <= maxCx; cx++) {
        const cell = this.enemyGrid[row + cx];
        for (let k = 0; k < cell.length; k++) {
          out.push(cell[k]);
        }
      }
    }
  }

  private findNearestEnemy(
    x: number,
    y: number,
    maxRange = Infinity,
    preferNonBoss = false,
    excludeId = -1
  ): { enemy: EnemyEntity | null; distSq: number } {
    let best: EnemyEntity | null = null;
    let bestD2 = Number.isFinite(maxRange) ? maxRange * maxRange : Infinity;
    let foundNonBoss = false;

    if (Number.isFinite(maxRange) && maxRange <= 650) {
      this.collectNearbyEnemies(x, y, maxRange + 48, this.scratchEnemies);
      const list = this.scratchEnemies;
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        if (e.hp <= 0 || e.id === excludeId) continue;
        if (preferNonBoss && foundNonBoss && e.isBoss) continue;
        const d2 = distSq(x, y, e.x, e.y);
        if (preferNonBoss && !e.isBoss && !foundNonBoss && d2 <= bestD2) {
          foundNonBoss = true;
          best = e;
          bestD2 = d2;
          continue;
        }
        if (d2 < bestD2) {
          bestD2 = d2;
          best = e;
        }
      }
      return { enemy: best, distSq: bestD2 };
    }

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.hp <= 0 || e.id === excludeId) continue;
      if (preferNonBoss && foundNonBoss && e.isBoss) continue;
      const d2 = distSq(x, y, e.x, e.y);
      if (preferNonBoss && !e.isBoss && !foundNonBoss && d2 <= bestD2) {
        foundNonBoss = true;
        best = e;
        bestD2 = d2;
        continue;
      }
      if (d2 < bestD2) {
        bestD2 = d2;
        best = e;
      }
    }
    return { enemy: best, distSq: bestD2 };
  }

  private findNearestEnemies(
    x: number,
    y: number,
    maxRange: number,
    limit: number,
    out: EnemyEntity[],
    excludeId = -1
  ): void {
    out.length = 0;
    const maxR2 = Number.isFinite(maxRange) ? maxRange * maxRange : Infinity;
    const scratch = this.scratchEnemies;
    if (Number.isFinite(maxRange) && maxRange <= 650) {
      this.collectNearbyEnemies(x, y, maxRange + 48, scratch);
    } else {
      scratch.length = 0;
      for (let i = 0; i < this.enemies.length; i++) {
        scratch.push(this.enemies[i]);
      }
    }

    const pickedD2: number[] = [];
    for (let i = 0; i < scratch.length; i++) {
      const e = scratch[i];
      if (e.hp <= 0 || e.id === excludeId) continue;
      const d2 = distSq(x, y, e.x, e.y);
      const radLimit = Number.isFinite(maxRange) ? (maxRange + e.radius) * (maxRange + e.radius) : maxR2;
      if (d2 > radLimit) continue;
      if (out.length < limit) {
        let pos = out.length;
        while (pos > 0 && pickedD2[pos - 1] > d2) {
          pos--;
        }
        out.splice(pos, 0, e);
        pickedD2.splice(pos, 0, d2);
      } else if (d2 < pickedD2[limit - 1]) {
        let pos = limit - 1;
        while (pos > 0 && pickedD2[pos - 1] > d2) {
          out[pos] = out[pos - 1];
          pickedD2[pos] = pickedD2[pos - 1];
          pos--;
        }
        out[pos] = e;
        pickedD2[pos] = d2;
      }
    }
  }

  public setHero(hero: HeroId): void {
    this.selectedHero = hero;
  }

  public setDifficulty(difficulty: DifficultyId): void {
    this.difficulty = difficulty;
  }

  public setNightMode(mode: NightMode): void {
    this.nightMode = mode;
    this.nightDuration = mode === '10MIN' ? 600 : 1200;
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.graphicsQuality = quality;
  }

  private getArenaConfig(): ArenaThemeConfig {
    return ARENA_CONFIGS[this.arenaId];
  }

  private getDifficultyConfig() {
    if (this.difficulty === 'EASY') {
      return {
        startHp: 5,
        enemyHpMult: 0.9,
        enemySpeedMult: 0.94,
        spawnRateMult: 1.08,
        extraPack: 0,
        maxActiveBonus: 4,
        scoreMult: 0.9,
      };
    }
    if (this.difficulty === 'HARD') {
      return {
        startHp: 3,
        enemyHpMult: 1.45,
        enemySpeedMult: 1.18,
        spawnRateMult: 1.32,
        extraPack: 2,
        maxActiveBonus: 14,
        scoreMult: 1.4,
      };
    }
    return {
      startHp: 4,
      enemyHpMult: 1.12,
      enemySpeedMult: 1.06,
      spawnRateMult: 1.18,
      extraPack: 1,
      maxActiveBonus: 8,
      scoreMult: 1,
    };
  }

  private getHeroAmmoConfig(): { baseAmmo: number; reloadDuration: number } {
    switch (this.selectedHero) {
      case 'SWORD':
        return { baseAmmo: 8, reloadDuration: 0.85 };
      case 'BOOMERANG':
        return { baseAmmo: 5, reloadDuration: 0.95 };
      case 'SLINGSHOT':
        return { baseAmmo: 10, reloadDuration: 1.05 };
      case 'SCYTHE':
        return { baseAmmo: 5, reloadDuration: 1.0 };
      case 'SHIELD':
        return { baseAmmo: 6, reloadDuration: 0.9 };
      case 'SPEAR':
        return { baseAmmo: 7, reloadDuration: 0.9 };
      case 'STAFF':
        return { baseAmmo: 8, reloadDuration: 0.9 };
      case 'SEER':
        return { baseAmmo: 7, reloadDuration: 0.9 };
      case 'WHIP':
        return { baseAmmo: 7, reloadDuration: 0.88 };
      case 'SHIFTER':
        return { baseAmmo: 8, reloadDuration: 0.46 };
      case 'GAUNTLETS':
        return { baseAmmo: 9, reloadDuration: 0.85 };
      case 'LYRE':
        return { baseAmmo: 10, reloadDuration: 0.85 };
    }
  }

  private getMaxAmmo(): number {
    return this.getHeroAmmoConfig().baseAmmo + this.stats.maxAmmoBonus;
  }

  private getXpForNextLevel(level: number): number {
    return 40 + (level - 1) * 28 + Math.floor((level - 1) * (level - 1) * 3.5);
  }

  public resetRun(): void {
    this.arenaId = ARENA_IDS[Math.floor(Math.random() * ARENA_IDS.length)];
    this.floorCacheCanvas = null;
    this.relics = createInitialRelics();
    this.stats = computePlayerStats(this.relics);
    this.nightDuration = this.nightMode === '10MIN' ? 600 : 1200;
    this.runStats = {
      wave: 1,
      level: 1,
      xp: 0,
      nextLevelXp: this.getXpForNextLevel(1),
      timeRemaining: this.nightDuration,
      nightDuration: this.nightDuration,
      score: 0,
      enemiesSlain: 0,
      bossesDefeated: 0,
      bestCombo: 0,
      deflects: 0,
      elapsedSeconds: 0,
    };
    this.comboCount = 0;
    this.comboTimer = 0;
    this.spartanRoarTimer = 0;
    this.riposteTimer = 0;
    this.catchSurgeTimer = 0;
    this.laconiaFuryTimer = 0;
    this.packFrenzyTimer = 0;
    this.boomerangThrowCount = 0;
    this.spearThrustCount = 0;
    this.deathBurstDepth = 0;
    this.endlessMode = false;
    this.hitstopTimer = 0;
    this.shakeTrauma = 0;
    this.pendingWaveClear = false;
    this.waveClearDelay = 0;
    this.spawnPulseTimer = 2.2;
    this.shrineSpawnTimer = 34;
    this.triggeredBossMilestones.clear();
    this.runBossSchedule = this.buildRunBossSchedule();
    this.endlessBossDeck = [];
    this.lastEndlessBossKind = null;
    this.endlessBossTimer = 120;
    this.hadesVictoryActive = false;
    this.killHealCounter = 0;
    this.deflectSoulCounter = 0;
    this.scytheCatchCounter = 0;
    this.shieldHitSoulCounter = 0;
    this.spartanKillCounter = 0;
    this.circeKillCounter = 0;
    this.seerSpiritCycleIndex = 0;
    this.seerAttackCount = 0;
    this.seerKillSoulCounter = 0;
    this.seerSpirits =
      this.selectedHero === 'SEER'
        ? [
            {
              kind: SEER_GOD_SPIRIT_CYCLE[0].kind,
              color: SEER_GOD_SPIRIT_CYCLE[0].color,
              life: 10 + this.stats.seerAscensionRank * 4.0,
              maxLife: 10 + this.stats.seerAscensionRank * 4.0,
              pulseTimer: 1.65,
            },
          ]
        : [];
    this.seerSpiritFlashes = [];
    this.seerStormTimer = 0.6;
    this.seerWarTimer = 0.8;
    this.seerSolarTimer = 1.0;
    this.seerAthenaParryCooldown = 0;
    this.whipFuryStacks = 0;
    this.whipFuryTimer = 0;
    this.whipKillSoulCounter = 0;
    this.shifterForm = 'LION';
    this.shifterPrevForms = [];
    this.shifterMorphCooldown = 0;
    this.shifterFuryTimer = 0;
    this.shifterMorphSoulHitCounter = 0;
    this.shifterKillSoulCounter = 0;
    this.heraclesKillSoulCounter = 0;
    this.lyreTempoStacks = 0;
    this.lyreTempoTimer = 0;
    this.pendingSoulHeartCharges = 0;
    this.pendingSoulHeartHits = 0;
    this.hestiaSoulHitCounter = 0;
    this.vsBloodWhipSoulHitCounter = 0;
    this.lastPhaseSeen = 1;
    this.lastEscalationMinute = 0;
    this.currentAggressionScale = 1;
    this.currentProjSpeedScale = 1;
    this.currentThreatLevel = 0;
    this.currentThreatMult = 1;

    const startX = ARENA_W / 2;
    const startY = ARENA_H / 2 + 120;

    const diffCfg = this.getDifficultyConfig();
    const ammoCfg = this.getHeroAmmoConfig();
    this.player = {
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      radius: 17,
      aimAngle: -Math.PI / 2,
      hp: diffCfg.startHp,
      maxHp: diffCfg.startHp,
      soulHearts: 0,
      holyShieldReady: false,
      holyShieldTimer: 0,
      ammo: ammoCfg.baseAmmo,
      maxAmmo: ammoCfg.baseAmmo,
      isReloading: false,
      reloadTimer: 0,
      reloadDuration: ammoCfg.reloadDuration,
      dashCharges: this.stats.maxDashCharges,
      dashRechargeTimer: 0,
      dashRechargeDuration: 1.55,
      isDashing: false,
      dashTimer: 0,
      dashDirX: 0,
      dashDirY: -1,
      invulnTimer: 0,
      hitFlashTimer: 0,
      attackCooldown: 0,
      attackTimer: 0,
      attackDuration: 0.16,
      comboStep: 0,
      comboResetTimer: 0,
      attackAngle: -Math.PI / 2,
      slamCooldown: 0,
      slamMaxCooldown: 3.4,
      slamWindupTimer: 0,
      squashX: 1,
      squashY: 1,
    };

    this.enemies = [];
    this.projectiles = [];
    this.hazards = [];
    this.slashArcs = [];
    this.shockwaves = [];
    this.ghostTrails = [];
    this.floatingTexts = [];
    this.comicCallouts = [];
    this.powerUps = [];
    this.weaponDrops = [];
    this.xpGems = [];
    this.bossChests = [];
    this.petLizards = [];
    this.babyDragons = [];
    this.petCyclopses = [];
    this.petZeuses = [];
    this.summonedFamiliars = [];
    this.equippedElement = null;
    this.waveWeaponDropsSpawned = 0;
    this.lightningArcs = [];
    this.laserBeams = [];
    this.storedPowerUp = null;
    this.activePowerUp = null;
    this.swordSpinAngle = 0;
    this.swordHitCooldowns.clear();
    this.phalanxShieldTimer = 0;
    this.phalanxCycleTimer = 0;
    this.phalanxSpinAngle = 0;
    this.phalanxHitCooldowns.clear();
    this.achillesBladestormTimer = 0;
    this.achillesBladestormTickTimer = 0;
    this.achillesBladestormCooldown = 0;
    this.achillesBladestormSpinAngle = 0;
    this.achillesBladestormTickCount = 0;
    this.achillesLeapTimer = 0;
    this.achillesLeapDuration = 0.85;
    this.starfallTimer = 0;
    this.zeusBoltTimer = 0;
    this.poseidonTridentTimer = 0;
    this.geyserCooldown = 0;
    this.geyserLock = false;
    this.aresStacks = 0;
    this.aresTimer = 0;
    this.aphroditePulseTimer = 0;
    this.demeterPulseTimer = 0;
    this.hestiaTickTimer = 0;
    this.hestiaHealTimer = 40;
    this.powerUpAmbientTimer = 0;
    this.zeusFuryBoltTimer = 0;
    this.xpRemainder = 0;
    this.vsAxeTimer = 0;
    this.vsHolyWaterTimer = 0;
    this.vsRunetracerTimer = 0;
    this.vsGarlicTimer = 0;
    this.vsCrossTimer = 0;
    this.vsPentagramTimer = 0;
    this.vsMagicWandTimer = 0;
    this.vsFireWandTimer = 0;
    this.vsClockLancetTimer = 0;
    this.vsClockLancetAngle = 0;
    this.vsClockLancetFlashTimer = 0;
    this.vsBoneTimer = 0;
    this.vsTornadoTimer = 0;
    this.vsBloodWhipTimer = 0;
    this.vsBloodWhipHitCounter = 0;
    this.vsLightningRingTimer = 0;
    this.vsBirdsDuoTimer = 0;
    this.vsCatSwarmTimer = 0;
    this.vsVictorySwordTimer = 0;
    this.vsVictorySwordCount = 0;
    this.vsAttractorTimer = 0;
    this.vsPinionDropTimer = 0;
    this.vsPinions = [];
    this.olympianBlackholeTimer = 0;
    this.bounceSawbladeTimer = 0;
    this.meteorRainTimer = 0;
    this.chainFrostOrbTimer = 0;
    this.berserkAttackCounter = 0;
    this.solarLaserTimer = 0;
    this.bloodMoonTimer = 0;
    this.bloodMoonActiveTimer = 0;
    this.arcaneMineTimer = 0;
    this.ricochetGlaiveTimer = 0;
    this.soulSiphonTimer = 0;
    this.soulSiphonTickCounter = 0;
    this.soulSiphonBeams = [];
    this.stardustBarrageTimer = 0;
    this.titanSurgeTimer = 0;
    this.titanSurgeActiveTimer = 0;
    this.titanStepTimer = 0;
    this.tempestCycloneAngle = 0;
    this.tempestHitCooldowns.clear();
    this.valkyrieShotTimer = 0;
    this.valkyrieOrbitAngle = 0;
    this.frostfireLock = false;
    this.nemesisFlashCooldown = 0;
    this.vsMagnetFlashTimer = 0;
    this.heraGemFlashCooldown = 0;
    this.ricochetTimer = 0;
    this.wavePowerUpsDropped = 0;
    this.playerWebTimer = 0;
    this.floorScorches = [];
    this.elementalFx = [];
    this.elemental3dFx = [];
    this.keteaTimer = 0;
    this.keteaEruptions = [];
    this.keteaCandidates.length = 0;
    this.achillesGiantSwordTimer = 0;
    this.giantSwordChops = [];
    this.giantSwordCandidates.length = 0;
    this.poseidonTentacles = [];
    this.poseidonTentacleCandidates.length = 0;
    this.autoPlayStrafeDir = 1;
    this.autoPlayStrafeTimer = 2.6;
    this.autoPlayShapeshiftTimer = 4.5;
    for (const p of this.particles) p.active = false;

    this.resetPillars();
    this.syncSummonedFamiliars();
    this.camX = this.player.x;
    this.camY = this.player.y;
    this.startSurvivalNight();
    this.emitHudSnapshot();
  }

  public continueEndless(): void {
    this.endlessMode = true;
    this.hadesVictoryActive = false;
    this.endlessBossTimer = 115;
    this.waveBanner = 'ENDLESS NIGHT · SURVIVE!';
    this.waveBannerTimer = 2.6;
    this.emitHudSnapshot();
  }

  private buildRunBossSchedule(): EnemyKind[] {
    let deck: EnemyKind[] = [];
    let hasSavedDeck = false;
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(BOSS_DECK_STORAGE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          hasSavedDeck = true;
          deck = parsed.filter((k): k is EnemyKind => ALL_BOSS_KINDS.includes(k as EnemyKind));
        }
      }
    } catch {
      // Ignore storage failures
    }

    if (!hasSavedDeck) {
      // First run showcases all 4 new bosses in a random order, then queues the classics for the next run
      const firstRun = shuffleBossKinds(NEW_BOSS_KINDS);
      const nextDeck = shuffleBossKinds(['BOSS_JUGGERNAUT', 'BOSS_SOVEREIGN', 'BOSS_WARDEN']);
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(BOSS_DECK_STORAGE_KEY, JSON.stringify(nextDeck));
        }
      } catch {
        // Ignore storage failures
      }
      return firstRun;
    }

    const picked: EnemyKind[] = [];
    for (const k of deck) {
      if (picked.length < 4 && !picked.includes(k)) {
        picked.push(k);
      }
    }

    let remainingDeck = deck.filter((k) => !picked.includes(k));
    if (picked.length < 4) {
      const refill = shuffleBossKinds(ALL_BOSS_KINDS.filter((k) => !picked.includes(k)));
      while (picked.length < 4 && refill.length > 0) {
        const next = refill.shift()!;
        picked.push(next);
      }
      remainingDeck = refill;
    }

    const finalRun = shuffleBossKinds(picked);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(BOSS_DECK_STORAGE_KEY, JSON.stringify(remainingDeck));
      }
    } catch {
      // Ignore storage failures
    }
    return finalRun;
  }

  private drawNextEndlessBossKind(): EnemyKind {
    if (this.endlessBossDeck.length === 0) {
      this.endlessBossDeck = shuffleBossKinds(ALL_BOSS_KINDS);
      if (
        this.lastEndlessBossKind &&
        this.endlessBossDeck.length > 1 &&
        this.endlessBossDeck[this.endlessBossDeck.length - 1] === this.lastEndlessBossKind
      ) {
        const swapIdx = 0;
        const lastIdx = this.endlessBossDeck.length - 1;
        const tmp = this.endlessBossDeck[swapIdx];
        this.endlessBossDeck[swapIdx] = this.endlessBossDeck[lastIdx];
        this.endlessBossDeck[lastIdx] = tmp;
      }
    }
    const next = this.endlessBossDeck.pop() ?? 'BOSS_KRONOS';
    this.lastEndlessBossKind = next;
    return next;
  }

  public applyUpgrade(id: UpgradeId): void {
    const option = getUpgradeOption(id);
    const currentRank = this.relics[id] || 0;
    if (option && currentRank >= option.maxStacks) {
      this.emitHudSnapshot();
      return;
    }
    this.relics[id] = option ? Math.min(option.maxStacks, currentRank + 1) : currentRank + 1;
    this.stats = computePlayerStats(this.relics);
    const prevMaxAmmo = this.player.maxAmmo;
    this.player.maxAmmo = this.getMaxAmmo();
    if (this.player.maxAmmo > prevMaxAmmo) {
      this.player.ammo = Math.min(this.player.maxAmmo, this.player.ammo + (this.player.maxAmmo - prevMaxAmmo));
    }

    if (id === 'BULWARK_CREST') {
      this.player.maxHp += 1;
      this.healPlayer(2);
    } else if (id === 'HEPHAESTUS_FORGE') {
      this.queueSoulHeartAfterHits();
    } else if (id === 'ACHILLES_GUARD') {
      this.player.maxHp += 1;
      this.healPlayer(1);
      this.player.holyShieldReady = true;
      this.player.holyShieldTimer = 0;
    } else if (id === 'AEGIS_PHALANX' && this.relics.AEGIS_PHALANX === 1) {
      this.phalanxCycleTimer = 0;
    } else if (id === 'STARFALL' && this.relics.STARFALL === 1) {
      this.starfallTimer = 0.55;
    } else if (id === 'HERA_SOVEREIGNTY') {
      this.player.maxHp += 1;
      this.healPlayer(1);
      this.queueSoulHeartAfterHits();
    } else if (id === 'ZEUS_THUNDERBOLT' && this.relics.ZEUS_THUNDERBOLT === 1) {
      this.zeusBoltTimer = 0.4;
    } else if (id === 'POSEIDON_TRIDENT' && this.relics.POSEIDON_TRIDENT === 1) {
      this.poseidonTridentTimer = 0.35;
    } else if (id === 'APHRODITE_CHARM' && this.relics.APHRODITE_CHARM === 1) {
      this.aphroditePulseTimer = 0.4;
    } else if (id === 'DEMETER_HARVEST' && this.relics.DEMETER_HARVEST === 1) {
      this.demeterPulseTimer = 0.4;
    } else if (id === 'HESTIA_HEARTH' && this.relics.HESTIA_HEARTH === 1) {
      this.hestiaTickTimer = 0.35;
      this.hestiaHealTimer = 40;
    } else if (id === 'VS_AXE_TOSS' && this.relics.VS_AXE_TOSS === 1) {
      this.vsAxeTimer = 0.25;
    } else if (id === 'VS_HOLY_WATER' && this.relics.VS_HOLY_WATER === 1) {
      this.vsHolyWaterTimer = 0.25;
    } else if (id === 'VS_RUNETRACER' && this.relics.VS_RUNETRACER === 1) {
      this.vsRunetracerTimer = 0.25;
    } else if (id === 'VS_CROSS_BOOMERANG' && this.relics.VS_CROSS_BOOMERANG === 1) {
      this.vsCrossTimer = 0.25;
    } else if (id === 'VS_PENTAGRAM_PURGE' && this.relics.VS_PENTAGRAM_PURGE === 1) {
      this.vsPentagramTimer = 1.2;
    } else if (id === 'VS_MAGIC_WAND' && this.relics.VS_MAGIC_WAND === 1) {
      this.vsMagicWandTimer = 0.2;
    } else if (id === 'VS_FIRE_WAND' && this.relics.VS_FIRE_WAND === 1) {
      this.vsFireWandTimer = 0.25;
    } else if (id === 'VS_CLOCK_LANCET' && this.relics.VS_CLOCK_LANCET === 1) {
      this.vsClockLancetTimer = 0.3;
    } else if (id === 'VS_BONE_SPIN' && this.relics.VS_BONE_SPIN === 1) {
      this.vsBoneTimer = 0.25;
    } else if (id === 'VS_TORNADO_GALE' && this.relics.VS_TORNADO_GALE === 1) {
      this.vsTornadoTimer = 0.3;
    } else if (id === 'VS_BLOOD_WHIP' && this.relics.VS_BLOOD_WHIP === 1) {
      this.vsBloodWhipTimer = 0.25;
    } else if (id === 'VS_LIGHTNING_RING' && this.relics.VS_LIGHTNING_RING === 1) {
      this.vsLightningRingTimer = 0.25;
    } else if (id === 'VS_BIRDS_DUO' && this.relics.VS_BIRDS_DUO === 1) {
      this.vsBirdsDuoTimer = 0.35;
    } else if (id === 'VS_CAT_SWARM' && this.relics.VS_CAT_SWARM === 1) {
      this.vsCatSwarmTimer = 0.3;
    } else if (id === 'VS_VICTORY_SWORD' && this.relics.VS_VICTORY_SWORD === 1) {
      this.vsVictorySwordTimer = 0.25;
    } else if (id === 'VS_ATTRACTOR_ORB' && this.relics.VS_ATTRACTOR_ORB === 1) {
      this.vsAttractorTimer = 1.5;
    } else if (id === 'OLYMPIAN_BLACKHOLE' && this.relics.OLYMPIAN_BLACKHOLE === 1) {
      this.olympianBlackholeTimer = 0.45;
    } else if (id === 'BOUNCE_SAWBLADES' && this.relics.BOUNCE_SAWBLADES === 1) {
      this.bounceSawbladeTimer = 0.25;
    } else if (id === 'METEOR_RAIN' && this.relics.METEOR_RAIN === 1) {
      this.meteorRainTimer = 0.35;
    } else if (id === 'CHAIN_FROST_ORB' && this.relics.CHAIN_FROST_ORB === 1) {
      this.chainFrostOrbTimer = 0.3;
    } else if (id === 'SOLAR_LASER' && this.relics.SOLAR_LASER === 1) {
      this.solarLaserTimer = 0.35;
    } else if (id === 'BLOOD_MOON_FRENZY' && this.relics.BLOOD_MOON_FRENZY === 1) {
      this.bloodMoonTimer = 0.25;
    } else if (id === 'ARCANE_MINEFIELD' && this.relics.ARCANE_MINEFIELD === 1) {
      this.arcaneMineTimer = 0.25;
    } else if (id === 'RICOCHET_GLAIVES' && this.relics.RICOCHET_GLAIVES === 1) {
      this.ricochetGlaiveTimer = 0.25;
    } else if (id === 'SOUL_SIPHON_BEAM' && this.relics.SOUL_SIPHON_BEAM === 1) {
      this.soulSiphonTimer = 0.25;
    } else if (id === 'STARDUST_BARRAGE' && this.relics.STARDUST_BARRAGE === 1) {
      this.stardustBarrageTimer = 0.3;
    } else if (id === 'TITAN_COLOSSUS_SURGE' && this.relics.TITAN_COLOSSUS_SURGE === 1) {
      this.titanSurgeTimer = 0.25;
    } else if (id === 'SPIRIT_VALKYRIE' && this.relics.SPIRIT_VALKYRIE === 1) {
      this.valkyrieShotTimer = 0.25;
    } else if (id === 'ABYSSAL_KETEA' && this.relics.ABYSSAL_KETEA === 1) {
      this.keteaTimer = 0.28;
    } else if (id === 'ACHILLES_TITAN_CLEAVE' && this.relics.ACHILLES_TITAN_CLEAVE === 1) {
      this.achillesGiantSwordTimer = 0.35;
    }

    // Forge Anvil Blessing Unlock Burst VFX for EVERY blessing choice
    const burstColor =
      option?.accent === 'crimson'
        ? '#ef4444'
        : option?.accent === 'sky'
          ? '#38bdf8'
          : option?.accent === 'emerald'
            ? '#34d399'
            : '#facc15';
    this.addShockwave({
      x: this.player.x,
      y: this.player.y,
      maxRadius: 155,
      life: 0.36,
      maxLife: 0.36,
      color: burstColor,
      lineWidth: 9,
    });
    this.addShockwave({
      x: this.player.x,
      y: this.player.y,
      maxRadius: 96,
      life: 0.24,
      maxLife: 0.24,
      color: '#fef08a',
      lineWidth: 5,
    });
    this.spawnShapeBurst(this.player.x, this.player.y, 'STAR', 12, [burstColor, '#fef08a', '#ffffff'], 250, 1.15);
    this.spawnShapeBurst(this.player.x, this.player.y, 'SPARK', 14, [burstColor, '#ffffff', '#facc15'], 270, 1.0);
    if (option) {
      this.addComicCallout(
        this.player.x,
        this.player.y - 46,
        option.name.toUpperCase(),
        '#fef9c3',
        burstColor,
        1.1
      );
    }

    this.player.dashCharges = this.stats.maxDashCharges;
    this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.9);
    this.syncPetLizards();
    this.syncBabyDragons();
    this.syncPetCyclopses();
    this.syncPetZeuses();
    this.syncSummonedFamiliars();
    this.emitHudSnapshot();
  }

  private syncPetLizards(): void {
    const p = this.player;
    while (this.petLizards.length < this.stats.petLizardCount) {
      const idx = this.petLizards.length;
      const offsetAng = p.aimAngle + (idx === 0 ? 2.2 : -2.2);
      const lx = clamp(p.x + Math.cos(offsetAng) * 44, 90, ARENA_W - 90);
      const ly = clamp(p.y + Math.sin(offsetAng) * 44, 90, ARENA_H - 90);
      this.petLizards.push({
        id: this.nextId++,
        x: lx,
        y: ly,
        vx: 0,
        vy: 0,
        radius: 13,
        angle: p.aimAngle,
        attackTimer: 0.2,
        lungeTimer: 0,
        wagPhase: Math.random() * Math.PI * 2,
      });
      this.spawnBurst(lx, ly, 12, '#22c55e', 160);
    }
  }

  private syncBabyDragons(): void {
    const p = this.player;
    while (this.babyDragons.length < this.stats.babyDragonCount) {
      const idx = this.babyDragons.length;
      const offsetAng = p.aimAngle + (idx === 0 ? -1.9 : 1.9);
      const dx = clamp(p.x + Math.cos(offsetAng) * 58, 90, ARENA_W - 90);
      const dy = clamp(p.y + Math.sin(offsetAng) * 58, 90, ARENA_H - 90);
      this.babyDragons.push({
        id: this.nextId++,
        x: dx,
        y: dy,
        vx: 0,
        vy: 0,
        radius: 14,
        angle: p.aimAngle,
        attackTimer: 0.25,
        wingPhase: Math.random() * Math.PI * 2,
        hoverPhase: Math.random() * Math.PI * 2,
      });
      this.spawnBurst(dx, dy, 14, '#38bdf8', 180);
    }
  }

  private syncPetCyclopses(): void {
    const p = this.player;
    while (this.petCyclopses.length < this.stats.petCyclopsCount) {
      const idx = this.petCyclopses.length;
      const offsetAng = p.aimAngle + (idx === 0 ? 1.55 : -1.55);
      const cx = clamp(p.x + Math.cos(offsetAng) * 54, 90, ARENA_W - 90);
      const cy = clamp(p.y + Math.sin(offsetAng) * 54, 90, ARENA_H - 90);
      this.petCyclopses.push({
        id: this.nextId++,
        x: cx,
        y: cy,
        vx: 0,
        vy: 0,
        radius: 15,
        angle: p.aimAngle,
        attackTimer: 0.3,
        stridePhase: Math.random() * Math.PI * 2,
      });
      this.spawnBurst(cx, cy, 14, '#ef4444', 180);
    }
  }

  private syncPetZeuses(): void {
    const p = this.player;
    while (this.petZeuses.length < this.stats.petZeusCount) {
      const idx = this.petZeuses.length;
      const offsetAng = p.aimAngle + (idx === 0 ? -0.95 : 0.95);
      const zx = clamp(p.x + Math.cos(offsetAng) * 62, 90, ARENA_W - 90);
      const zy = clamp(p.y + Math.sin(offsetAng) * 62, 90, ARENA_H - 90);
      this.petZeuses.push({
        id: this.nextId++,
        x: zx,
        y: zy,
        vx: 0,
        vy: 0,
        radius: 15,
        angle: p.aimAngle,
        attackTimer: 0.25,
        throwAnimTimer: 0,
        hoverPhase: Math.random() * Math.PI * 2,
      });
      this.spawnElementBurst(zx, zy, 'LIGHTNING', 16, 195);
    }
  }

  private resetPillars(): void {
    const cx = ARENA_W / 2;
    const cy = ARENA_H / 2;
    const cfg = this.getArenaConfig();
    this.pillars = cfg.pillarOffsets.map(([ox, oy]) => ({
      x: cx + ox,
      y: cy + oy,
      radius: cfg.pillarRadius,
      hp: cfg.pillarHp,
      maxHp: cfg.pillarHp,
      destroyed: false,
      hitFlash: 0,
    }));
  }

  private startSurvivalNight(): void {
    this.runStats.wave = 1;
    this.enemies = [];
    this.projectiles = [];
    this.hazards = [];
    this.weaponDrops = [];
    this.xpGems = [];
    this.bossChests = [];
    this.pendingWaveClear = false;
    this.waveClearDelay = 0;
    this.wavePowerUpsDropped = 0;
    this.waveWeaponDropsSpawned = 0;
    this.playerWebTimer = 0;

    this.resetPillars();

    const mins = Math.round(this.nightDuration / 60);
    const arenaCfg = this.getArenaConfig();
    this.waveBanner = `${arenaCfg.name} · ${mins}m Till Hades Returns!`;
    this.waveBannerTimer = 1.5;

    const cx = ARENA_W / 2;
    const cy = ARENA_H / 2;
    const diffCfg = this.getDifficultyConfig();

    // Initial perimeter enemies outside player's starting torchlight
    const initialKinds: EnemyKind[] = ['STALKER', 'STALKER', 'ARACHNE'];
    for (let i = 0; i < initialKinds.length; i++) {
      const ang = (Math.PI * 2 * i) / initialKinds.length + 0.35;
      const sx = clamp(this.player.x + Math.cos(ang) * 450, 110, ARENA_W - 110);
      const sy = clamp(this.player.y + Math.sin(ang) * 350, 110, ARENA_H - 110);
      this.spawnEnemy(initialKinds[i], sx, sy, 0.85 * diffCfg.enemyHpMult);
    }

    // Starting weapon drop in the pit
    this.spawnWeaponDrop(cx, cy - 170);
  }

  private spawnSurvivalPack(
    pool: EnemyKind[],
    count: number,
    hpScale: number,
    speedScale: number,
    eliteChance = 0
  ): void {
    const p = this.player;
    const diffCfg = this.getDifficultyConfig();
    const modeHpMult = this.nightMode === '10MIN' ? 1.08 : 1.0;
    for (let i = 0; i < count; i++) {
      let sx = clamp(p.x + 520, 110, ARENA_W - 110);
      let sy = clamp(p.y, 110, ARENA_H - 110);
      for (let tries = 0; tries < 10; tries++) {
        const ang = Math.random() * Math.PI * 2;
        const r = 460 + Math.random() * 260;
        const tx = clamp(p.x + Math.cos(ang) * r, 110, ARENA_W - 110);
        const ty = clamp(p.y + Math.sin(ang) * r, 110, ARENA_H - 110);
        if (dist(tx, ty, p.x, p.y) > 360 && !this.overlapsPillar(tx, ty, 36)) {
          sx = tx;
          sy = ty;
          break;
        }
      }
      const kind = pool[Math.floor(Math.random() * pool.length)];
      const isElite = eliteChance > 0 && Math.random() < eliteChance;
      this.spawnEnemy(kind, sx, sy, hpScale * diffCfg.enemyHpMult * modeHpMult, speedScale, isElite);
    }
  }

  private spawnScheduledBoss(kind: EnemyKind, title: string, hpScale: number, speedScale = 1): void {
    const p = this.player;
    let sx = ARENA_W / 2;
    let sy = ARENA_H / 2;
    for (let tries = 0; tries < 12; tries++) {
      const ang = Math.random() * Math.PI * 2;
      const tx = clamp(p.x + Math.cos(ang) * 440, 140, ARENA_W - 140);
      const ty = clamp(p.y + Math.sin(ang) * 340, 140, ARENA_H - 140);
      if (dist(tx, ty, p.x, p.y) > 300 && !this.overlapsPillar(tx, ty, 48)) {
        sx = tx;
        sy = ty;
        break;
      }
    }
    const diffCfg = this.getDifficultyConfig();
    const modeHpMult = this.nightMode === '10MIN' ? 0.9 : 1.0;
    const boss = this.spawnEnemy(kind, sx, sy, hpScale * diffCfg.enemyHpMult * modeHpMult, speedScale);
    if (title === 'Dawn Colossus' && kind === 'BOSS_JUGGERNAUT') {
      boss.name = 'Dawn Colossus';
      boss.title = 'Solar Forge Titan';
    }
    const bossHeadline = boss.title ? `${boss.name}, ${boss.title}` : boss.name;
    this.waveBanner = `Boss Approaches · ${bossHeadline}`;
    this.waveBannerTimer = 3.0;
    soundEngine.playBossPhase();
    this.addTrauma(0.4);
  }

  private spawnEnemy(
    kind: EnemyKind,
    x: number,
    y: number,
    hpScale: number,
    speedScale = 1,
    isElite = false
  ): EnemyEntity {
    const id = this.nextId++;
    const base: Omit<
      EnemyEntity,
      'kind' | 'isBoss' | 'name' | 'title' | 'radius' | 'hp' | 'maxHp' | 'speed' | 'shieldArc'
    > = {
      id,
      x,
      y,
      vx: 0,
      vy: 0,
      facing: Math.atan2(this.player.y - y, this.player.x - x),
      state: 'CHASE',
      stateTimer: 0.45 + Math.random() * 0.4,
      stateDuration: 0.8,
      attackPattern: 0,
      phase: 1,
      hitFlashTimer: 0,
      telegraphAngle: 0,
      telegraphTargetX: x,
      telegraphTargetY: y,
      telegraphLength: 0,
      telegraphWidth: 0,
      telegraphRadius: 0,
      telegraphKind: 'NONE',
      burnTimer: 0,
      burnTickTimer: 0,
      chillTimer: 0,
      poisonTimer: 0,
      poisonTickTimer: 0,
      soakTimer: 0,
      charmTimer: 0,
      hexTimer: 0,
      gildedTimer: 0,
      orbitAngle: Math.random() * Math.PI * 2,
      squashX: 1,
      squashY: 1,
      spawnAlpha: 0,
      isElite: false,
    };

    let enemy: EnemyEntity;
    switch (kind) {
      case 'STALKER':
        enemy = {
          ...base,
          kind,
          isBoss: false,
          name: 'Harpy Fury',
          title: '',
          radius: 16,
          hp: Math.round(58 * hpScale),
          maxHp: Math.round(58 * hpScale),
          speed: 205,
          shieldArc: 0,
        };
        break;
      case 'BASTION':
        enemy = {
          ...base,
          kind,
          isBoss: false,
          name: 'Spartoi Hoplite',
          title: '',
          radius: 22,
          hp: Math.round(115 * hpScale),
          maxHp: Math.round(115 * hpScale),
          speed: 108,
          shieldArc: Math.PI * 0.72,
        };
        break;
      case 'ACOLYTE':
        enemy = {
          ...base,
          kind,
          isBoss: false,
          name: 'Gorgon Hexer',
          title: '',
          radius: 17,
          hp: Math.round(64 * hpScale),
          maxHp: Math.round(64 * hpScale),
          speed: 132,
          shieldArc: 0,
        };
        break;
      case 'CHARGER':
        enemy = {
          ...base,
          kind,
          isBoss: false,
          name: 'Cretan Minotaur',
          title: '',
          radius: 23,
          hp: Math.round(105 * hpScale),
          maxHp: Math.round(105 * hpScale),
          speed: 125,
          shieldArc: 0,
        };
        break;
      case 'SATYR':
        enemy = {
          ...base,
          kind,
          isBoss: false,
          name: 'Satyr Skirmisher',
          title: '',
          radius: 16,
          hp: Math.round(54 * hpScale),
          maxHp: Math.round(54 * hpScale),
          speed: 175,
          shieldArc: 0,
        };
        break;
      case 'SIREN':
        enemy = {
          ...base,
          kind,
          isBoss: false,
          name: 'Siren Caller',
          title: '',
          radius: 18,
          hp: Math.round(70 * hpScale),
          maxHp: Math.round(70 * hpScale),
          speed: 140,
          shieldArc: 0,
        };
        break;
      case 'CYCLOPS_BRUTE':
        enemy = {
          ...base,
          kind,
          isBoss: false,
          name: 'Talos Automaton',
          title: '',
          radius: 26,
          hp: Math.round(150 * hpScale),
          maxHp: Math.round(150 * hpScale),
          speed: 96,
          shieldArc: 0,
        };
        break;
      case 'MYRMIDON':
        enemy = {
          ...base,
          kind,
          isBoss: false,
          name: 'Myrmidon Berserker',
          title: '',
          radius: 17,
          hp: Math.round(74 * hpScale),
          maxHp: Math.round(74 * hpScale),
          speed: 192,
          shieldArc: 0,
        };
        break;
      case 'CENTAUR':
        enemy = {
          ...base,
          kind,
          isBoss: false,
          name: 'Centaur Lancer',
          title: '',
          radius: 21,
          hp: Math.round(98 * hpScale),
          maxHp: Math.round(98 * hpScale),
          speed: 170,
          shieldArc: 0,
        };
        break;
      case 'HYDRA_SPAWN':
        enemy = {
          ...base,
          kind,
          isBoss: false,
          name: 'Lernean Stalker',
          title: '',
          radius: 15,
          hp: Math.round(48 * hpScale),
          maxHp: Math.round(48 * hpScale),
          speed: 224,
          shieldArc: 0,
        };
        break;
      case 'ARACHNE':
        enemy = {
          ...base,
          kind,
          isBoss: false,
          name: 'Arachne Weaver',
          title: '',
          radius: 19,
          hp: Math.round(66 * hpScale),
          maxHp: Math.round(66 * hpScale),
          speed: 158,
          shieldArc: 0,
        };
        break;
      case 'MINOTAUR_AXE':
        enemy = {
          ...base,
          kind,
          isBoss: false,
          name: 'Labrys Minotaur',
          title: '',
          radius: 23,
          hp: Math.round(112 * hpScale),
          maxHp: Math.round(112 * hpScale),
          speed: 122,
          shieldArc: 0,
        };
        break;
      case 'MEDUSA':
        enemy = {
          ...base,
          kind,
          isBoss: false,
          name: 'Gorgon Medusa',
          title: '',
          radius: 20,
          hp: Math.round(82 * hpScale),
          maxHp: Math.round(82 * hpScale),
          speed: 146,
          shieldArc: 0,
        };
        break;
      case 'HADES_DOG':
        enemy = {
          ...base,
          kind,
          isBoss: false,
          name: 'Hades Hellhound',
          title: '',
          radius: 20,
          hp: Math.round(88 * hpScale),
          maxHp: Math.round(88 * hpScale),
          speed: 208,
          shieldArc: 0,
        };
        break;
      case 'STYGIAN_REAPER':
        enemy = {
          ...base,
          kind,
          isBoss: false,
          name: 'Stygian Executioner',
          title: '',
          radius: 19,
          hp: Math.round(92 * hpScale),
          maxHp: Math.round(92 * hpScale),
          speed: 182,
          shieldArc: 0,
        };
        break;
      case 'FORGE_CRUSHER':
        enemy = {
          ...base,
          kind,
          isBoss: false,
          name: 'Hephaestian Hammerer',
          title: '',
          radius: 23,
          hp: Math.round(126 * hpScale),
          maxHp: Math.round(126 * hpScale),
          speed: 118,
          shieldArc: 0,
        };
        break;
      case 'BOSS_JUGGERNAUT':
        enemy = {
          ...base,
          kind,
          isBoss: true,
          name: 'Polyphemus',
          title: 'The Forge Cyclops',
          radius: 38,
          hp: Math.round(5758 * hpScale),
          maxHp: Math.round(5758 * hpScale),
          speed: 169,
          shieldArc: 0,
          stateTimer: 0.62,
        };
        break;
      case 'BOSS_SOVEREIGN':
        enemy = {
          ...base,
          kind,
          isBoss: true,
          name: 'Medusa',
          title: 'Queen of Gorgons',
          radius: 34,
          hp: Math.round(5461 * hpScale),
          maxHp: Math.round(5461 * hpScale),
          speed: 185,
          shieldArc: 0,
          stateTimer: 0.56,
        };
        break;
      case 'BOSS_WARDEN':
        enemy = {
          ...base,
          kind,
          isBoss: true,
          name: 'Cerberus',
          title: 'Hound of Hades',
          radius: 34,
          hp: Math.round(5659 * hpScale),
          maxHp: Math.round(5659 * hpScale),
          speed: 214,
          shieldArc: 0,
          stateTimer: 0.52,
        };
        break;
      case 'BOSS_KRONOS':
        enemy = {
          ...base,
          kind,
          isBoss: true,
          name: 'Kronos',
          title: 'Titan of Time',
          radius: 36,
          hp: Math.round(5700 * hpScale),
          maxHp: Math.round(5700 * hpScale),
          speed: 184,
          shieldArc: 0,
          stateTimer: 0.55,
        };
        break;
      case 'BOSS_HYDRA':
        enemy = {
          ...base,
          kind,
          isBoss: true,
          name: 'Hydra',
          title: 'Lernean Terror',
          radius: 37,
          hp: Math.round(5850 * hpScale),
          maxHp: Math.round(5850 * hpScale),
          speed: 174,
          shieldArc: 0,
          stateTimer: 0.56,
        };
        break;
      case 'BOSS_MINOTAUR':
        enemy = {
          ...base,
          kind,
          isBoss: true,
          name: 'Asterion',
          title: 'Minotaur King',
          radius: 38,
          hp: Math.round(5950 * hpScale),
          maxHp: Math.round(5950 * hpScale),
          speed: 196,
          shieldArc: 0,
          stateTimer: 0.54,
        };
        break;
      case 'BOSS_TYPHON':
        enemy = {
          ...base,
          kind,
          isBoss: true,
          name: 'Typhon',
          title: 'Father of Monsters',
          radius: 37,
          hp: Math.round(5800 * hpScale),
          maxHp: Math.round(5800 * hpScale),
          speed: 204,
          shieldArc: 0,
          stateTimer: 0.52,
        };
        break;
    }

    if (isElite && !enemy.isBoss) {
      enemy.isElite = true;
      enemy.hp = Math.round(enemy.hp * 1.5);
      enemy.maxHp = enemy.hp;
      enemy.radius = Math.round(enemy.radius * 1.15);
      enemy.speed = Math.round(enemy.speed * 1.12);
    }

    enemy.speed = Math.round(enemy.speed * this.getDifficultyConfig().enemySpeedMult * speedScale);
    this.enemies.push(enemy);
    this.spawnBurst(
      x,
      y,
      enemy.isBoss ? 28 : enemy.isElite ? 16 : 10,
      enemy.isBoss ? '#f59e0b' : enemy.isElite ? '#ef4444' : '#94a3b8',
      180
    );
    return enemy;
  }

  private overlapsPillar(x: number, y: number, r: number): boolean {
    for (const p of this.pillars) {
      if (!p.destroyed && dist(x, y, p.x, p.y) < p.radius + r) {
        return true;
      }
    }
    return false;
  }

  public clearInputs(): void {
    this.input.up = false;
    this.input.down = false;
    this.input.left = false;
    this.input.right = false;
    this.input.attackHeld = false;
    this.input.joyX = 0;
    this.input.joyY = 0;
    this.input.joyActive = false;
    this.dashHintX = 0;
    this.dashHintY = 0;
  }

  public setTouchMode(enabled: boolean): void {
    this.input.touchMode = enabled;
    if (enabled) {
      this.input.hasMouseMoved = false;
    }
  }

  public setAutoAim(enabled: boolean): void {
    this.autoAim = enabled;
  }

  public setAutoPlay(enabled: boolean): void {
    this.autoPlay = enabled;
  }

  private findAutoAimTarget(
    maxRange = 820
  ): { x: number; y: number; radius: number; angle: number; isEnemy: boolean } | null {
    const p = this.player;
    let bestTarget: { x: number; y: number; radius: number; angle: number; isEnemy: boolean } | null = null;
    let bestDist = maxRange;

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.hp <= 0) continue;
      const edgeDist = dist(p.x, p.y, e.x, e.y) - e.radius;
      if (edgeDist < bestDist) {
        bestDist = edgeDist;
        bestTarget = {
          x: e.x,
          y: e.y,
          radius: e.radius,
          angle: Math.atan2(e.y - p.y, e.x - p.x),
          isEnemy: true,
        };
      }
    }

    if (!bestTarget) {
      let bestProjDist = 150;
      for (let i = 0; i < this.projectiles.length; i++) {
        const proj = this.projectiles[i];
        if (proj.fromPlayer) continue;
        const pd = dist(p.x, p.y, proj.x, proj.y);
        if (pd < bestProjDist) {
          bestProjDist = pd;
          bestTarget = {
            x: proj.x,
            y: proj.y,
            radius: proj.radius,
            angle: Math.atan2(proj.y - p.y, proj.x - p.x),
            isEnemy: false,
          };
        }
      }
    }

    return bestTarget;
  }

  public setJoystick(x: number, y: number, active: boolean): void {
    this.input.joyX = clamp(x, -1, 1);
    this.input.joyY = clamp(y, -1, 1);
    this.input.joyActive = active;
    if (active) {
      this.setTouchMode(true);
    }
  }

  public triggerAttack(): void {
    this.input.attackBuffer = 0.14;
  }

  public triggerDash(dirX = 0, dirY = 0): void {
    this.input.dashBuffer = 0.14;
    if (dirX !== 0 || dirY !== 0) {
      const len = Math.hypot(dirX, dirY);
      this.dashHintX = dirX / len;
      this.dashHintY = dirY / len;
    } else {
      this.dashHintX = 0;
      this.dashHintY = 0;
    }
  }

  public triggerSlam(): void {
    this.input.slamBuffer = 0.14;
  }

  public triggerPowerUp(): void {
    if (!this.storedPowerUp) return;
    const kind = this.storedPowerUp;
    this.storedPowerUp = null;
    this.activatePowerUp(kind);
    this.emitHudSnapshot();
  }

  public triggerShapeshift(targetForm?: BeastFormId): void {
    if (this.selectedHero !== 'SHIFTER') return;
    if (this.shifterMorphCooldown > 0) return;

    const currentIdx = BEAST_FORM_CYCLE.findIndex((b) => b.id === this.shifterForm);
    const nextSpec = targetForm
      ? BEAST_FORM_CYCLE.find((b) => b.id === targetForm)
      : BEAST_FORM_CYCLE[(currentIdx + 1) % BEAST_FORM_CYCLE.length];
    if (!nextSpec || nextSpec.id === this.shifterForm) return;

    this.shifterPrevForms.unshift(this.shifterForm);
    if (this.shifterPrevForms.length > 3) this.shifterPrevForms.pop();
    this.shifterForm = nextSpec.id;
    this.shifterMorphCooldown = 0.36;

    const p = this.player;
    p.isReloading = false;
    p.reloadTimer = 0;
    p.ammo = p.maxAmmo;
    p.comboStep = 0;
    p.invulnTimer = Math.max(p.invulnTimer, 0.24);
    p.squashX = 1.28;
    p.squashY = 0.76;

    soundEngine.playPowerUpPickup();
    hapticsEngine.dash();
    this.addShockwave({
      x: p.x,
      y: p.y,
      maxRadius: 96,
      life: 0.25,
      maxLife: 0.25,
      color: nextSpec.color,
      lineWidth: 6,
    });
    this.spawnBurst(p.x, p.y, 16, nextSpec.color, 220);
    this.spawnShapeBurst(p.x, p.y, 'SPARK', 8, [nextSpec.color, nextSpec.burstColor, '#ffffff'], 210, 1.05);
    this.addComicCallout(p.x, p.y - 36, nextSpec.label, nextSpec.color, nextSpec.burstColor, 1.02);

    // Primal Metamorphosis (SHIFTER_MORPH_BURST)
    const morphRank = this.stats.shifterMorphBurstRank;
    if (morphRank > 0) {
      this.shifterFuryTimer = 2.6;
      const burstR = 148 + morphRank * 38;
      const burstDmg = Math.round(28 * morphRank * this.stats.damageMult);
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: burstR,
        life: 0.32,
        maxLife: 0.32,
        color: nextSpec.color,
        lineWidth: 9,
      });
      this.spawnShapeBurst(p.x, p.y, 'RING', 12, [nextSpec.color, nextSpec.burstColor], burstR * 1.4, 1.15);

      // Parry nearby enemy projectiles outward
      for (const proj of this.projectiles) {
        if (proj.fromPlayer) continue;
        const d = dist(p.x, p.y, proj.x, proj.y);
        if (d <= burstR + proj.radius) {
          const ang = Math.atan2(proj.y - p.y, proj.x - p.x);
          const spd = Math.hypot(proj.vx, proj.vy) * 1.9;
          proj.fromPlayer = true;
          proj.deflected = true;
          proj.vx = Math.cos(ang) * spd;
          proj.vy = Math.sin(ang) * spd;
          proj.snakeBaseAngle = ang;
          proj.snakeSpeed = spd;
          proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
          proj.color = nextSpec.color;
          proj.life = proj.maxLife;
          this.runStats.deflects++;
          this.incrementCombo();
          soundEngine.playDeflect();
          this.onProjectileDeflected(proj.x, proj.y);
        }
      }

      const snap = this.borrowEnemySnap();
      try {
        for (const e of snap) {
          if (e.hp <= 0) continue;
          if (dist(p.x, p.y, e.x, e.y) <= burstR + e.radius) {
            const kbAng = Math.atan2(e.y - p.y, e.x - p.x);
            this.damageEnemy(e, burstDmg, Math.cos(kbAng) * 280, Math.sin(kbAng) * 280, true, true);
          }
        }
      } finally {
        this.releaseEnemySnap();
      }
    }

    this.emitHudSnapshot();
  }

  public triggerReload(): void {
    if (this.selectedHero === 'SHIFTER') {
      this.triggerShapeshift();
      return;
    }
    const p = this.player;
    if (p.isReloading || p.ammo >= p.maxAmmo) return;
    const baseDur = this.getHeroAmmoConfig().reloadDuration;
    p.reloadDuration = Math.max(0.28, baseDur / this.stats.reloadSpeedMult);
    p.reloadTimer = p.reloadDuration;
    p.isReloading = true;
    if (this.stats.reloadSpeedMult > 1.02) {
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: 68,
        life: 0.2,
        maxLife: 0.2,
        color: '#38bdf8',
        lineWidth: 4,
      });
      this.spawnShapeBurst(p.x, p.y, 'SPARK', 6, ['#bae6fd', '#facc15'], 165, 0.85);
    }
    soundEngine.playDash();
    this.emitHudSnapshot();
  }

  private getPowerUpColor(kind: PowerUpKind): string {
    switch (kind) {
      case 'ZEUS_FURY':
        return '#facc15';
      case 'AEGIS_WARD':
        return '#38bdf8';
      case 'AMBROSIA_SURGE':
        return '#10b981';
      case 'ARES_BLOODLUST':
        return '#ef4444';
      case 'BLADE_VORTEX':
        return '#c084fc';
      case 'RICOCHET_BLADE':
        return '#2dd4bf';
    }
  }

  private spawnPowerUp(x: number, y: number, kind?: PowerUpKind): void {
    if (this.powerUps.length >= 3) return;
    const kinds: PowerUpKind[] = [
      'ZEUS_FURY',
      'AEGIS_WARD',
      'AMBROSIA_SURGE',
      'ARES_BLOODLUST',
      'BLADE_VORTEX',
      'RICOCHET_BLADE',
    ];
    const chosen = kind ?? kinds[Math.floor(Math.random() * kinds.length)];
    const px = clamp(x, 120, ARENA_W - 120);
    const py = clamp(y, 120, ARENA_H - 120);
    this.wavePowerUpsDropped++;
    this.powerUps.push({
      id: this.nextId++,
      kind: chosen,
      x: px,
      y: py,
      radius: 17,
      life: 32,
      maxLife: 32,
      bobPhase: Math.random() * Math.PI * 2,
    });
    this.spawnBurst(px, py, 12, this.getPowerUpColor(chosen), 150);
  }

  private getWeaponElementColor(el: WeaponElement): string {
    return ELEMENTAL_WEAPONS[this.selectedHero][el].color;
  }

  private spawnWeaponDrop(x: number, y: number, forcedElement?: WeaponElement): void {
    if (this.weaponDrops.length >= 2) return;
    const onFloor = new Set(this.weaponDrops.map((wd) => wd.element));
    const preferred = WEAPON_ELEMENTS.filter(
      (el) => el !== this.equippedElement && !onFloor.has(el)
    );
    const pool = preferred.length > 0 ? preferred : WEAPON_ELEMENTS;
    const chosen = forcedElement ?? pool[Math.floor(Math.random() * pool.length)];
    const px = clamp(x, 125, ARENA_W - 125);
    const py = clamp(y, 125, ARENA_H - 125);
    this.waveWeaponDropsSpawned++;
    this.weaponDrops.push({
      id: this.nextId++,
      hero: this.selectedHero,
      element: chosen,
      x: px,
      y: py,
      radius: 20,
      life: 36,
      maxLife: 36,
      bobPhase: Math.random() * Math.PI * 2,
    });
    this.spawnElementBurst(px, py, chosen, 16, 175);
  }

  private activatePowerUp(kind: PowerUpKind): void {
    const p = this.player;
    const color = this.getPowerUpColor(kind);
    soundEngine.playPowerUpActivate();
    this.addTrauma(0.32);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.04);
    this.spawnBurst(p.x, p.y, 24, color, 280);
    this.addShockwave({
      x: p.x,
      y: p.y,
      maxRadius: 245,
      life: 0.38,
      maxLife: 0.38,
      color,
      lineWidth: 10,
    });
    this.addShockwave({
      x: p.x,
      y: p.y,
      maxRadius: 150,
      life: 0.24,
      maxLife: 0.24,
      color: '#faf3e0',
      lineWidth: 6,
    });

    const durMult = 1 + 0.25 * this.stats.chronosEchoRank;

    if (kind === 'ZEUS_FURY') {
      const dur = 8 * durMult;
      this.activePowerUp = { kind, remaining: dur, duration: dur };
      this.zeusFuryBoltTimer = 0.65;
      this.addComicCallout(p.x, p.y - 44, 'ZEUS FURY!', '#fef08a', '#ca8a04', 1.25);
      this.addLightningArc({
        x1: p.x + (Math.random() - 0.5) * 34,
        y1: p.y - 320,
        x2: p.x,
        y2: p.y,
        life: 0.3,
        maxLife: 0.3,
      });
      this.spawnElementBurst(p.x, p.y, 'LIGHTNING', 22, 310);
      this.spawnShapeBurst(p.x, p.y, 'STAR', 10, ['#fef08a', '#ffffff', '#38bdf8'], 240, 1.15);
      const snap = this.borrowEnemySnap();
      try {
        for (const e of snap) {
          if (e.hp <= 0) continue;
          if (dist(p.x, p.y, e.x, e.y) <= 230 + e.radius) {
            const ang = Math.atan2(e.y - p.y, e.x - p.x);
            this.addLightningArc({
              x1: p.x,
              y1: p.y,
              x2: e.x,
              y2: e.y,
              life: 0.22,
              maxLife: 0.22,
            });
            this.damageEnemy(e, 48, Math.cos(ang) * 260, Math.sin(ang) * 260, true, true, undefined, 'LIGHTNING');
          }
        }
      } finally {
        this.releaseEnemySnap();
      }
    } else if (kind === 'AEGIS_WARD') {
      const dur = 6 * durMult;
      this.activePowerUp = { kind, remaining: dur, duration: dur };
      this.queueSoulHeartAfterHits();
      this.addComicCallout(p.x, p.y - 44, 'AEGIS!', '#e0f2fe', '#0284c7', 1.25);
      this.spawnShapeBurst(p.x, p.y, 'SHARD', 18, ['#38bdf8', '#bae6fd', '#facc15'], 270, 1.2);
      for (const proj of this.projectiles) {
        if (!proj.fromPlayer && dist(p.x, p.y, proj.x, proj.y) <= 240) {
          proj.fromPlayer = true;
          proj.deflected = true;
          const ang = Math.atan2(proj.y - p.y, proj.x - p.x);
          const spd = Math.hypot(proj.vx, proj.vy) * 1.6;
          proj.vx = Math.cos(ang) * spd;
          proj.vy = Math.sin(ang) * spd;
          proj.color = '#38bdf8';
          proj.life = proj.maxLife;
          this.spawnShapeBurst(proj.x, proj.y, 'SPARK', 6, ['#38bdf8', '#fef08a'], 180);
          this.onProjectileDeflected(proj.x, proj.y, false);
        }
      }
    } else if (kind === 'AMBROSIA_SURGE') {
      this.healPlayer(2);
      p.ammo = p.maxAmmo;
      p.isReloading = false;
      p.reloadTimer = 0;
      p.dashCharges = this.stats.maxDashCharges;
      p.dashRechargeTimer = 0;
      p.slamCooldown = 0;
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: 190,
        life: 0.34,
        maxLife: 0.34,
        color: '#facc15',
        lineWidth: 7,
      });
      this.spawnShapeBurst(p.x, p.y, 'HEART', 10, ['#34d399', '#6ee7b7', '#fef08a'], 220, 1.2, 1.35);
      this.spawnShapeBurst(p.x, p.y, 'STAR', 14, ['#facc15', '#a7f3d0', '#ffffff'], 270, 1.15);
      this.addComicCallout(p.x, p.y - 44, 'AMBROSIA!', '#d1fae5', '#059669', 1.25);
    } else if (kind === 'ARES_BLOODLUST') {
      const dur = 8 * durMult;
      this.activePowerUp = { kind, remaining: dur, duration: dur };
      this.spawnElementBurst(p.x, p.y, 'FIRE', 22, 300);
      this.spawnShapeBurst(p.x, p.y, 'SPARK', 14, ['#ef4444', '#facc15', '#ffffff'], 310, 1.2);
      this.addComicCallout(p.x, p.y - 44, 'WAR CRY!', '#fef08a', '#dc2626', 1.25);
    } else if (kind === 'BLADE_VORTEX') {
      const dur = 9 * durMult;
      this.activePowerUp = { kind, remaining: dur, duration: dur };
      this.swordHitCooldowns.clear();
      this.spawnShapeBurst(p.x, p.y, 'SPARK', 20, ['#c084fc', '#e9d5ff', '#facc15'], 290, 1.15);
      this.addComicCallout(p.x, p.y - 44, 'BLADE STORM!', '#f3e8ff', '#9333ea', 1.25);
    } else if (kind === 'RICOCHET_BLADE') {
      const dur = 30 * durMult;
      this.activePowerUp = { kind, remaining: dur, duration: dur };
      this.ricochetTimer = 10;
      this.spawnShapeBurst(p.x, p.y, 'STAR', 16, ['#2dd4bf', '#99f6e4', '#facc15'], 260, 1.15);
      this.addComicCallout(p.x, p.y - 44, 'RICOCHET!', '#ccfbf1', '#0d9488', 1.25);
      this.fireRicochetSword();
    }
  }

  private fireRicochetSword(): void {
    const p = this.player;
    let nearest: EnemyEntity | null = null;
    let bestDist = Infinity;
    for (const e of this.enemies) {
      const d = dist(p.x, p.y, e.x, e.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = e;
      }
    }

    const angle = nearest ? Math.atan2(nearest.y - p.y, nearest.x - p.x) : p.aimAngle;
    const speed = 640;
    const damage = Math.round(44 * this.stats.damageMult);

    this.addProjectile({
      id: this.nextId++,
      x: p.x + Math.cos(angle) * 24,
      y: p.y + Math.sin(angle) * 24,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 15,
      damage,
      fromPlayer: true,
      deflected: false,
      life: 4.5,
      maxLife: 4.5,
      color: '#2dd4bf',
      trail: [],
      shape: 'SWORD',
      spinAngle: angle,
      ricochetsLeft: 5,
      ricochetPair: null,
      targetEnemyId: nearest ? nearest.id : null,
    });

    soundEngine.playSlash(2);
    this.spawnBurst(p.x + Math.cos(angle) * 24, p.y + Math.sin(angle) * 24, 10, '#2dd4bf', 180);
  }

  public setViewportSize(w: number, h: number): void {
    this.viewW = Math.max(300, w);
    this.viewH = Math.max(300, h);
    const isPortraitPhone = this.viewW < 640 && this.viewW < this.viewH;
    const isLandscapePhone = this.viewH < 560 && this.viewW >= this.viewH;

    if (isPortraitPhone) {
      this.camScale = clamp(this.viewW / 600, 0.56, 0.92);
    } else if (isLandscapePhone) {
      this.camScale = clamp(this.viewH / 520, 0.62, 0.95);
    } else {
      const scaleX = this.viewW / (1360 + 90);
      const scaleY = this.viewH / (880 + 90);
      this.camScale = clamp(Math.min(scaleX, scaleY), 0.65, 1.25);
    }
  }

  public screenToWorld(sx: number, sy: number): { x: number; y: number } {
    const wx = (sx - this.viewW / 2) / this.camScale + this.camX;
    const wy = (sy - this.viewH / 2) / this.camScale + this.camY;
    return { x: wx, y: wy };
  }

  public update(rawDt: number): void {
    const dt = Math.min(rawDt, 0.05);
    this.time += dt;

    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer -= dt;
      if (this.waveBannerTimer <= 0) {
        this.waveBanner = null;
        this.emitHudSnapshot();
      }
    }

    // Decay trauma even during brief hitstop
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.1);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateParticles(dt * 0.25);
      return;
    }

    this.runStats.elapsedSeconds += dt;
    if (!this.endlessMode) {
      this.runStats.timeRemaining = Math.max(0, this.nightDuration - this.runStats.elapsedSeconds);
    }

    // Input buffers
    if (this.input.attackBuffer > 0) this.input.attackBuffer -= dt;
    if (this.input.dashBuffer > 0) {
      this.input.dashBuffer -= dt;
      if (this.input.dashBuffer <= 0) {
        this.dashHintX = 0;
        this.dashHintY = 0;
      }
    }
    if (this.input.slamBuffer > 0) this.input.slamBuffer -= dt;
    if (this.input.attackHeld && this.player.attackCooldown <= 0 && !this.player.isDashing && !this.player.isReloading) {
      this.input.attackBuffer = 0.06;
    }

    this.rebuildEnemyIndex();
    this.updatePlayer(dt);
    this.updatePetLizards(dt);
    this.updateBabyDragons(dt);
    this.updatePetCyclopses(dt);
    this.updatePetZeuses(dt);
    this.updateSummonedFamiliars(dt);
    this.updateSeerSpirits(dt);
    this.updatePowerUps(dt);
    this.updateStarfall(dt);
    this.updateGodBlessings(dt);
    this.updateAchillesBladestorm(dt);
    this.updateAchillesGiantSword(dt);
    this.updateVampireBlessings(dt);
    this.updateNewForgeBlessings(dt);
    if (this.nemesisFlashCooldown > 0) this.nemesisFlashCooldown = Math.max(0, this.nemesisFlashCooldown - dt);
    if (this.vsMagnetFlashTimer > 0) this.vsMagnetFlashTimer = Math.max(0, this.vsMagnetFlashTimer - dt);
    if (this.heraGemFlashCooldown > 0) this.heraGemFlashCooldown = Math.max(0, this.heraGemFlashCooldown - dt);
    this.updateWeaponDrops(dt);
    this.updateXpGems(dt);
    this.updateBossChests(dt);
    this.updateEnemies(dt);
    this.rebuildEnemyIndex();
    this.updateProjectiles(dt);
    this.updateHazards(dt);
    this.updateEffects(dt);
    this.updateParticles(dt);

    // Combo decay
    if (this.comboCount > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
      }
    }

    if (this.player.hp <= 0) {
      return;
    }

    // Hades Time Arena: Hades arrives and congratulates the champion when the countdown reaches 00:00
    if (!this.endlessMode && this.runStats.timeRemaining <= 0) {
      this.hadesVictoryActive = true;
      this.hadesVictoryX = clamp(this.player.x + 88, 130, ARENA_W - 130);
      this.hadesVictoryY = clamp(this.player.y - 14, 130, ARENA_H - 130);
      this.waveBanner = 'LORD HADES HAS RETURNED!';
      this.waveBannerTimer = 4.0;
      this.addShockwave({
        x: this.hadesVictoryX,
        y: this.hadesVictoryY,
        maxRadius: 210,
        life: 0.45,
        maxLife: 0.45,
        color: '#facc15',
        lineWidth: 9,
      });
      this.spawnBurst(this.hadesVictoryX, this.hadesVictoryY, 28, '#facc15', 240);
      this.emitHudSnapshot();
      this.callbacks.onVictory({ ...this.runStats });
      return;
    }

    // Continuous Survival Horde & Scheduled Boss Director
    const phaseCfg = getSurvivalPhase(
      this.runStats.elapsedSeconds,
      this.nightDuration,
      this.endlessMode
    );
    this.currentAggressionScale = phaseCfg.aggressionScale;
    this.currentProjSpeedScale = phaseCfg.projSpeedScale;
    this.currentThreatLevel = phaseCfg.threatLevel;
    this.currentThreatMult = phaseCfg.threatMult;
    this.runStats.wave = phaseCfg.phase;
    const phaseChanged = phaseCfg.phase > this.lastPhaseSeen;
    if (phaseChanged) {
      this.lastPhaseSeen = phaseCfg.phase;
      this.waveBanner =
        phaseCfg.threatLevel > 0
          ? `Phase ${phaseCfg.phase} · ${phaseCfg.title} · Threat ${phaseCfg.threatMult.toFixed(1)}x`
          : `Phase ${phaseCfg.phase} · ${phaseCfg.title}`;
      this.waveBannerTimer = 2.4;
    }

    if (phaseCfg.threatLevel > this.lastEscalationMinute) {
      this.lastEscalationMinute = phaseCfg.threatLevel;
      if (!phaseChanged) {
        this.waveBanner =
          phaseCfg.threatLevel === 1
            ? "1:00 PASSED · HADES' WRATH RISES!"
            : `MINUTE ${phaseCfg.threatLevel} · THREAT LV.${phaseCfg.threatLevel} (${phaseCfg.threatMult.toFixed(1)}x)`;
        this.waveBannerTimer = 2.6;
      }
      this.addComicCallout(
        this.player.x,
        this.player.y - 54,
        phaseCfg.threatLevel === 1 ? 'HORDE RISES!' : `THREAT LV.${phaseCfg.threatLevel}!`,
        '#fef08a',
        '#dc2626',
        1.25
      );
      this.addTrauma(0.2);
    }

    if (!this.endlessMode) {
      const milestones: { frac: number; scale: number; speedScale: number }[] = [
        { frac: 0.25, scale: 0.95, speedScale: 0.95 },
        { frac: 0.5, scale: 1.85, speedScale: 1.0 },
        { frac: 0.75, scale: 3.1, speedScale: 1.04 },
        { frac: 0.92, scale: 4.75, speedScale: 1.08 },
      ];
      for (let m = 0; m < milestones.length; m++) {
        if (!this.triggeredBossMilestones.has(m) && this.runStats.elapsedSeconds >= this.nightDuration * milestones[m].frac) {
          this.triggeredBossMilestones.add(m);
          const bossKind = this.runBossSchedule[m] ?? NEW_BOSS_KINDS[m % NEW_BOSS_KINDS.length];
          this.spawnScheduledBoss(
            bossKind,
            '',
            milestones[m].scale,
            milestones[m].speedScale
          );
        }
      }
    } else {
      this.endlessBossTimer -= dt;
      if (this.endlessBossTimer <= 0) {
        this.endlessBossTimer = 115;
        const bossKind = this.drawNextEndlessBossKind();
        const endlessIndex = Math.max(0, this.runStats.bossesDefeated - 3);
        const endlessMinutes = Math.max(0, (this.runStats.elapsedSeconds - this.nightDuration) / 60);
        const endlessHpScale = 5.2 + endlessIndex * 1.45 + endlessMinutes * 0.55;
        const endlessSpeedScale = Math.min(1.22, 1.08 + endlessIndex * 0.03);
        this.spawnScheduledBoss(bossKind, 'Endless Abyssal Boss', endlessHpScale, endlessSpeedScale);
      }
    }

    this.spawnPulseTimer -= dt;
    if (this.spawnPulseTimer <= 0) {
      const diffCfg = this.getDifficultyConfig();
      const modeSpawnMult = this.nightMode === '10MIN' ? 1.12 : 1.0;
      const escalated = this.runStats.elapsedSeconds >= 60;
      const effectiveCap =
        phaseCfg.maxActiveEnemies + (escalated || phaseCfg.phase >= 3 ? diffCfg.maxActiveBonus : 0);
      const effectivePack =
        phaseCfg.packSize + (escalated || phaseCfg.phase >= 3 ? diffCfg.extraPack : 0);
      this.spawnPulseTimer = Math.max(
        0.26,
        phaseCfg.spawnInterval / (diffCfg.spawnRateMult * modeSpawnMult)
      );
      if (this.enemies.length < effectiveCap) {
        const count = Math.min(effectivePack, effectiveCap - this.enemies.length);
        this.spawnSurvivalPack(
          phaseCfg.enemyPool,
          count,
          phaseCfg.hpScale,
          phaseCfg.speedScale,
          phaseCfg.eliteChance
        );
      }
    }

    this.shrineSpawnTimer -= dt;
    if (this.shrineSpawnTimer <= 0) {
      this.shrineSpawnTimer = 42;
      const ang = Math.random() * Math.PI * 2;
      const rx = clamp(this.player.x + Math.cos(ang) * 340, 130, ARENA_W - 130);
      const ry = clamp(this.player.y + Math.sin(ang) * 280, 130, ARENA_H - 130);
      this.spawnWeaponDrop(rx, ry);
    }

    // Level-Up Blessing Check (instant pause-and-pick like 20MTD)
    if (this.runStats.xp >= this.runStats.nextLevelXp && !this.pendingWaveClear) {
      this.runStats.xp -= this.runStats.nextLevelXp;
      this.runStats.level += 1;
      this.runStats.nextLevelXp = this.getXpForNextLevel(this.runStats.level);
      soundEngine.playWaveClear();
      hapticsEngine.waveClear();
      this.addComicCallout(this.player.x, this.player.y - 42, 'LEVEL UP!', '#fef08a', '#2563eb', 1.25);
      this.emitHudSnapshot();
      this.callbacks.onWaveClear(this.runStats.level, false);
      return;
    }

    // Camera smooth follow with subtle mouse or aim lead, clamped dynamically to keep player visible on any screen ratio
    if (this.input.hasMouseMoved && !this.input.touchMode) {
      const worldMouse = this.screenToWorld(this.input.mouseScreenX, this.input.mouseScreenY);
      this.input.mouseWorldX = worldMouse.x;
      this.input.mouseWorldY = worldMouse.y;
    }

    const useMouseLookahead = !this.autoAim && !this.autoPlay && this.input.hasMouseMoved && !this.input.touchMode;
    const leadX = useMouseLookahead
      ? clamp((this.input.mouseWorldX - this.player.x) * 0.14, -75, 75)
      : Math.cos(this.player.aimAngle) * 32;
    const leadY = useMouseLookahead
      ? clamp((this.input.mouseWorldY - this.player.y) * 0.14, -55, 55)
      : Math.sin(this.player.aimAngle) * 28;

    const halfVisW = this.viewW / 2 / this.camScale;
    const halfVisH = this.viewH / 2 / this.camScale;
    const margin = 52;
    const minCamX = halfVisW - margin;
    const maxCamX = ARENA_W + margin - halfVisW;
    const minCamY = halfVisH - margin;
    const maxCamY = ARENA_H + margin - halfVisH;

    const desiredX = this.player.x + leadX;
    const desiredY = this.player.y + leadY;
    const targetCamX = minCamX <= maxCamX ? clamp(desiredX, minCamX, maxCamX) : ARENA_W / 2;
    const targetCamY = minCamY <= maxCamY ? clamp(desiredY, minCamY, maxCamY) : ARENA_H / 2;

    const lerp = 1 - Math.exp(-8 * dt);
    this.camX += (targetCamX - this.camX) * lerp;
    this.camY += (targetCamY - this.camY) * lerp;

    // Dynamic music intensity driven by combo streak, wave, and boss rage
    const bossEntity = this.activeBoss;
    const comboHeat = clamp(this.comboCount / 14, 0, 0.75);
    const bossHeat = bossEntity?.phase === 2 ? 0.55 : bossEntity ? 0.25 : 0;
    const lowHpHeat = this.player.hp <= 1 ? 0.25 : 0;
    soundEngine.setCombatIntensity(clamp(comboHeat + bossHeat + lowHpHeat, 0, 1));

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.125) {
      this.hudSyncTimer = 0;
      this.emitHudSnapshot();
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

    if (p.invulnTimer > 0) p.invulnTimer -= dt;
    if (p.hitFlashTimer > 0) p.hitFlashTimer -= dt;
    if (p.attackCooldown > 0) p.attackCooldown -= dt;
    if (p.attackTimer > 0) p.attackTimer -= dt;
    if (p.comboResetTimer > 0) {
      p.comboResetTimer -= dt;
      if (p.comboResetTimer <= 0) p.comboStep = 0;
    }
    if (p.slamCooldown > 0) p.slamCooldown = Math.max(0, p.slamCooldown - dt);
    if (this.playerWebTimer > 0) this.playerWebTimer = Math.max(0, this.playerWebTimer - dt);
    if (this.spartanRoarTimer > 0) this.spartanRoarTimer = Math.max(0, this.spartanRoarTimer - dt);
    if (this.riposteTimer > 0) this.riposteTimer = Math.max(0, this.riposteTimer - dt);
    if (this.catchSurgeTimer > 0) this.catchSurgeTimer = Math.max(0, this.catchSurgeTimer - dt);
    if (this.laconiaFuryTimer > 0) this.laconiaFuryTimer = Math.max(0, this.laconiaFuryTimer - dt);
    if (this.packFrenzyTimer > 0) this.packFrenzyTimer = Math.max(0, this.packFrenzyTimer - dt);
    if (this.whipFuryTimer > 0) {
      this.whipFuryTimer = Math.max(0, this.whipFuryTimer - dt);
      if (this.whipFuryTimer <= 0) this.whipFuryStacks = 0;
    }
    if (this.shifterMorphCooldown > 0) {
      this.shifterMorphCooldown = Math.max(0, this.shifterMorphCooldown - dt);
    }
    if (this.shifterFuryTimer > 0) {
      this.shifterFuryTimer = Math.max(0, this.shifterFuryTimer - dt);
    }
    if (this.lyreTempoTimer > 0) {
      this.lyreTempoTimer = Math.max(0, this.lyreTempoTimer - dt);
      if (this.lyreTempoTimer <= 0) this.lyreTempoStacks = 0;
    }

    // Holy Aegis Shield Recharge
    if (this.stats.holyShieldCooldown > 0 && !p.holyShieldReady) {
      p.holyShieldTimer -= dt;
      if (p.holyShieldTimer <= 0) {
        p.holyShieldReady = true;
        p.holyShieldTimer = 0;
        soundEngine.playShieldClang();
        this.spawnBurst(p.x, p.y, 12, '#38bdf8', 180);
        this.addComicCallout(p.x, p.y - 38, 'AEGIS READY!', '#e0f2fe', '#0284c7', 0.9);
      }
    }

    // Weapon Reload Timer
    if (p.isReloading) {
      p.reloadTimer -= dt;
      if (p.reloadTimer <= 0) {
        p.isReloading = false;
        p.reloadTimer = 0;
        p.ammo = p.maxAmmo;
        if (this.selectedHero === 'SHIFTER') {
          this.shifterMorphCooldown = 0;
          this.triggerShapeshift();
        } else {
          soundEngine.playPowerUpPickup();
          this.spawnBurst(p.x, p.y, 8, '#facc15', 140);
        }

        if (this.stats.lightningOnReloadRank > 0) {
          const rank = this.stats.lightningOnReloadRank;
          this.addElementalFx({
            kind: 'LIGHTNING_CLOUD',
            x: p.x,
            y: p.y - 34,
            angle: 0,
            radius: 42 + rank * 10,
            life: 0.42,
            maxLife: 0.42,
            color: '#facc15',
          });
          this.addShockwave({
            x: p.x,
            y: p.y,
            maxRadius: 115 + rank * 25,
            life: 0.25,
            maxLife: 0.25,
            color: '#facc15',
            lineWidth: 6,
          });
          this.spawnElementBurst(p.x, p.y, 'LIGHTNING', 14, 240);
          this.triggerStormStrike(
            p.x,
            p.y,
            Math.round(24 * rank * this.stats.damageMult),
            3 * rank,
            340
          );
          this.addComicCallout(p.x, p.y - 40, 'STORM RELOAD!', '#fef08a', '#0284c7', 0.95);
        }
        if (this.stats.frostNovaRank > 0) {
          const rank = this.stats.frostNovaRank;
          const frostR = 105 + rank * 24;
          const frostDmg = Math.round(12 * rank * this.stats.damageMult);
          this.addShockwave({
            x: p.x,
            y: p.y,
            maxRadius: frostR,
            life: 0.28,
            maxLife: 0.28,
            color: '#38bdf8',
            lineWidth: 7,
          });
          this.addElementalFx({
            kind: 'WIND_SWIRL',
            x: p.x,
            y: p.y,
            angle: p.aimAngle,
            radius: frostR * 0.78,
            life: 0.3,
            maxLife: 0.3,
            color: '#bae6fd',
          });
          this.spawnElementBurst(p.x, p.y, 'ICE', 16, 230);
          this.spawnShapeBurst(p.x, p.y, 'GUST', 8, ['#bae6fd', '#e0f2fe'], 210, 1.05, 1, true);
          const frostSnap = this.borrowEnemySnap();
          try {
            for (const e of frostSnap) {
              if (e.hp <= 0) continue;
              if (dist(p.x, p.y, e.x, e.y) <= frostR + e.radius) {
                e.chillTimer = Math.max(e.chillTimer, 2.5);
                this.damageEnemy(e, frostDmg, 0, 0, false, true);
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
        }
      }
    }

    // Dash recharge
    const rechargeDur = p.dashRechargeDuration * this.stats.dashCooldownMult;
    if (p.dashCharges < this.stats.maxDashCharges) {
      p.dashRechargeTimer += dt;
      if (p.dashRechargeTimer >= rechargeDur) {
        p.dashRechargeTimer -= rechargeDur;
        p.dashCharges++;
        if (p.dashCharges >= this.stats.maxDashCharges) {
          p.dashRechargeTimer = 0;
        }
      }
    }

    // Input direction (keyboard + virtual analog joystick + Android/PC Gamepad)
    let ix = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    let iy = (this.input.down ? 1 : 0) - (this.input.up ? 1 : 0);
    if (this.input.joyActive) {
      ix += this.input.joyX;
      iy += this.input.joyY;
    }

    let gpAimX = 0;
    let gpAimY = 0;
    let gpHasAim = false;
    if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      const pads = navigator.getGamepads();
      for (let i = 0; i < pads.length; i++) {
        const gp = pads[i];
        if (!gp || !gp.connected) continue;
        const lx = Math.abs(gp.axes[0] ?? 0) > 0.18 ? gp.axes[0] : 0;
        const ly = Math.abs(gp.axes[1] ?? 0) > 0.18 ? gp.axes[1] : 0;
        const dpadX = (gp.buttons[15]?.pressed ? 1 : 0) - (gp.buttons[14]?.pressed ? 1 : 0);
        const dpadY = (gp.buttons[13]?.pressed ? 1 : 0) - (gp.buttons[12]?.pressed ? 1 : 0);
        if (lx !== 0 || ly !== 0 || dpadX !== 0 || dpadY !== 0) {
          ix += lx + dpadX;
          iy += ly + dpadY;
          this.gpActive = true;
        }
        const rx = gp.axes[2] ?? 0;
        const ry = gp.axes[3] ?? 0;
        if (Math.hypot(rx, ry) > 0.24) {
          gpAimX = rx;
          gpAimY = ry;
          gpHasAim = true;
          this.gpActive = true;
        }
        const atkDown = Boolean(gp.buttons[0]?.pressed || gp.buttons[7]?.pressed || (gp.buttons[7]?.value ?? 0) > 0.4);
        const dashDown = Boolean(gp.buttons[1]?.pressed || gp.buttons[5]?.pressed);
        const slamDown = Boolean(gp.buttons[2]?.pressed || gp.buttons[4]?.pressed);
        const pwrDown = Boolean(gp.buttons[3]?.pressed);

        if (atkDown) {
          this.gpActive = true;
          this.input.attackBuffer = 0.12;
        }
        if (dashDown && !this.gpDashWasDown) {
          this.gpActive = true;
          this.triggerDash();
        }
        if (slamDown && !this.gpSlamWasDown) {
          this.gpActive = true;
          this.triggerSlam();
        }
        if (pwrDown && !this.gpPowerWasDown) {
          this.gpActive = true;
          this.triggerPowerUp();
        }
        this.gpAttackWasDown = atkDown;
        this.gpDashWasDown = dashDown;
        this.gpSlamWasDown = slamDown;
        this.gpPowerWasDown = pwrDown;
        break;
      }
    }
    if (this.gpAttackWasDown) {
      this.input.attackBuffer = Math.max(this.input.attackBuffer, 0.06);
    }

    if (this.autoPlay) {
      const aiDir = this.computeAutoPlayDecision(dt);
      if (Math.hypot(ix, iy) < 0.08) {
        ix = aiDir.x;
        iy = aiDir.y;
      }
    }

    const ilen = Math.hypot(ix, iy);
    if (ilen > 1) {
      ix /= ilen;
      iy /= ilen;
    }

    // Update aim angle
    const useAutoAim = this.autoAim || this.autoPlay;
    const autoTarget = useAutoAim ? this.findAutoAimTarget(860) : null;
    if (autoTarget) {
      p.aimAngle = autoTarget.angle;
    } else if (gpHasAim) {
      p.aimAngle = Math.atan2(gpAimY, gpAimX);
    } else if (!useAutoAim && this.input.hasMouseMoved && !this.input.touchMode && !this.gpActive) {
      p.aimAngle = Math.atan2(this.input.mouseWorldY - p.y, this.input.mouseWorldX - p.x);
    } else if (ilen > 0.08) {
      p.aimAngle = Math.atan2(iy, ix);
    }

    // Check Dash activation
    if (this.input.dashBuffer > 0 && p.dashCharges > 0 && !p.isDashing && p.slamWindupTimer <= 0 && this.achillesLeapTimer <= 0) {
      this.input.dashBuffer = 0;
      const hintX = this.dashHintX;
      const hintY = this.dashHintY;
      this.dashHintX = 0;
      this.dashHintY = 0;
      p.dashCharges--;
      p.isDashing = true;
      p.dashTimer = 0.16;
      p.invulnTimer = Math.max(p.invulnTimer, 0.24);
      this.playerWebTimer = 0;
      if (ilen > 0.08) {
        p.dashDirX = ix / Math.min(1, ilen);
        p.dashDirY = iy / Math.min(1, ilen);
      } else if (hintX !== 0 || hintY !== 0) {
        p.dashDirX = hintX;
        p.dashDirY = hintY;
      } else {
        p.dashDirX = Math.cos(p.aimAngle);
        p.dashDirY = Math.sin(p.aimAngle);
      }
      p.squashX = 1.32;
      p.squashY = 0.76;
      soundEngine.playDash();
      hapticsEngine.dash();
      this.spawnBurst(p.x, p.y, 10, '#cbd5e1', 130);

      if (this.vsPinions.length > 0) {
        this.launchShadowPinions();
      }

      const dashStartX = p.x;
      const dashStartY = p.y;
      if (this.stats.thunderDashClonesRank > 0) {
        this.triggerThunderDashLine(dashStartX, dashStartY, p.dashDirX, p.dashDirY);
      }
      if (this.stats.echoMirageRank > 0) {
        this.spawnEchoMirage(dashStartX, dashStartY, p.dashDirX, p.dashDirY);
      }

      // Hermes' Sandals / Quicksilver Step (Air slipstream burst)
      if (this.stats.hermesDashReload > 0 || this.stats.maxDashCharges > 3 || this.stats.moveSpeedMult > 1.02) {
        if (this.stats.hermesDashReload > 0) {
          p.slamCooldown = Math.max(0, p.slamCooldown - this.stats.hermesDashReload);
        }
        this.addElementalFx({
          kind: 'WIND_SWIRL',
          x: p.x,
          y: p.y,
          angle: Math.atan2(p.dashDirY, p.dashDirX),
          radius: 56,
          life: 0.26,
          maxLife: 0.26,
          color: '#e0f2fe',
        });
        this.addElemental3dFx('WIND', p.x, p.y, 40);
        this.spawnShapeBurst(p.x, p.y, 'GUST', 9, ['#e0f2fe', '#7dd3fc', '#ffffff'], 220, 1.1, 1, true);
      }

      // Chronos Echo dash chime ring
      if (this.stats.slamCooldownMult < 0.99) {
        this.addShockwave({
          x: p.x,
          y: p.y,
          maxRadius: 72,
          life: 0.24,
          maxLife: 0.24,
          color: '#facc15',
          lineWidth: 4,
        });
      }

      // Boreal Ward (FROST_NOVA): Dashing unleashes a freezing frost ring
      if (this.stats.frostNovaRank > 0) {
        const rank = this.stats.frostNovaRank;
        const frostR = 120 + rank * 28;
        const frostDmg = Math.round(14 * rank * this.stats.damageMult);
        this.addShockwave({
          x: p.x,
          y: p.y,
          maxRadius: frostR,
          life: 0.3,
          maxLife: 0.3,
          color: '#38bdf8',
          lineWidth: 8,
        });
        this.addElementalFx({
          kind: 'WIND_SWIRL',
          x: p.x,
          y: p.y,
          angle: Math.atan2(p.dashDirY, p.dashDirX),
          radius: frostR * 0.72,
          life: 0.3,
          maxLife: 0.3,
          color: '#7dd3fc',
        });
        this.spawnElementBurst(p.x, p.y, 'ICE', 18, 250);
        this.spawnShapeBurst(p.x, p.y, 'GUST', 8, ['#bae6fd', '#e0f2fe'], 220, 1, 1, true);
        const frostSnap = this.borrowEnemySnap();
        try {
          for (const e of frostSnap) {
            if (e.hp <= 0) continue;
            if (dist(p.x, p.y, e.x, e.y) <= frostR + e.radius) {
              e.chillTimer = Math.max(e.chillTimer, 3.0);
              const kbAng = Math.atan2(e.y - p.y, e.x - p.x);
              this.damageEnemy(e, frostDmg, Math.cos(kbAng) * 140, Math.sin(kbAng) * 140, false, true, undefined, 'ICE');
            }
          }
        } finally {
          this.releaseEnemySnap();
        }
      }

      // Poseidon's Tide (POSEIDON_WAKE): Dashing unleashes a crashing tidal wave that knocks back and soaks foes
      if (this.stats.poseidonWakeRank > 0) {
        const rank = this.stats.poseidonWakeRank;
        const tideR = 132 + rank * 30;
        const tideDmg = Math.round(16 * rank * this.stats.damageMult);
        const dashAng = Math.atan2(p.dashDirY, p.dashDirX);
        this.addElementalFx({
          kind: 'TIDAL_WAVE',
          x: p.x,
          y: p.y,
          angle: dashAng,
          radius: tideR,
          life: 0.36,
          maxLife: 0.36,
          color: '#06b6d4',
        });
        this.addShockwave({
          x: p.x,
          y: p.y,
          maxRadius: tideR,
          life: 0.32,
          maxLife: 0.32,
          color: '#06b6d4',
          lineWidth: 9,
        });
        this.spawnElementBurst(p.x, p.y, 'WATER', 22, 275);
        this.spawnShapeBurst(p.x, p.y, 'BUBBLE', 10, ['#bae6fd', '#67e8f9', '#e0f2fe'], 210);
        const tideSnap = this.borrowEnemySnap();
        try {
          for (const e of tideSnap) {
            if (e.hp <= 0) continue;
            if (dist(p.x, p.y, e.x, e.y) <= tideR + e.radius) {
              e.soakTimer = Math.max(e.soakTimer, 3.2);
              const kbAng = Math.atan2(e.y - p.y, e.x - p.x);
              this.damageEnemy(e, tideDmg, Math.cos(kbAng) * 290, Math.sin(kbAng) * 290, false, true, undefined, 'WATER');
            }
          }
        } finally {
          this.releaseEnemySnap();
        }
      }

      // Prism Dash (IRIS_DASH): Dashing arcs static lightning into nearest enemies
      if (this.stats.irisDashRank > 0) {
        const rank = this.stats.irisDashRank;
        this.addElementalFx({
          kind: 'LIGHTNING_CLOUD',
          x: p.x,
          y: p.y - 24,
          angle: 0,
          radius: 38 + rank * 8,
          life: 0.3,
          maxLife: 0.3,
          color: '#38bdf8',
        });
        this.spawnElementBurst(p.x, p.y, 'LIGHTNING', 12, 245);
        this.spawnShapeBurst(p.x, p.y, 'SPARK', 10, ['#facc15', '#38bdf8', '#f472b6', '#ffffff'], 250, 1, 1, true);
        this.triggerStormStrike(
          p.x,
          p.y,
          Math.round(18 * rank * this.stats.damageMult),
          rank,
          310
        );
      }
    }

    // Check Heavy Slam activation
    if (this.input.slamBuffer > 0 && p.slamCooldown <= 0 && !p.isDashing && p.slamWindupTimer <= 0 && this.achillesLeapTimer <= 0) {
      this.input.slamBuffer = 0;
      const isPyreLeapReady = this.selectedHero === 'SWORD' && this.stats.achillesPyreLeapRank > 0;
      const leapCdMult = isPyreLeapReady && this.stats.achillesPyreLeapRank >= 2 ? 0.82 : 1;
      p.slamWindupTimer = isPyreLeapReady ? 0.08 : 0.14;
      p.slamCooldown = p.slamMaxCooldown * this.stats.slamCooldownMult * leapCdMult;
      p.invulnTimer = Math.max(p.invulnTimer, 0.26);
      p.squashX = isPyreLeapReady ? 1.24 : 0.8;
      p.squashY = isPyreLeapReady ? 0.72 : 1.28;
    }

    // Slam windup -> execute (or launch Pyre Leap for Achilles)
    if (p.slamWindupTimer > 0) {
      p.slamWindupTimer -= dt;
      p.vx *= 0.85;
      p.vy *= 0.85;
      if (p.slamWindupTimer <= 0) {
        if (this.selectedHero === 'SWORD' && this.stats.achillesPyreLeapRank > 0) {
          this.launchAchillesPyreLeap();
        } else {
          this.executePlayerSlam();
        }
      }
    } else if (p.isDashing) {
      p.dashTimer -= dt;
      const dashSpeed = 860;
      p.vx = p.dashDirX * dashSpeed;
      p.vy = p.dashDirY * dashSpeed;

      if (this.ghostTrails.length >= 20) this.ghostTrails.shift();
      this.ghostTrails.push({
        x: p.x,
        y: p.y,
        angle: p.aimAngle,
        life: 0.18,
        maxLife: 0.18,
        radius: p.radius,
        color: this.stats.moveSpeedMult > 1.02 || this.stats.dashCooldownMult < 0.99 ? '#e0f2fe' : '#38bdf8',
      });

      if (this.stats.emberTrail && Math.random() < 0.55) {
        let emberCount = 0;
        let firstEmberIdx = -1;
        for (let hi = 0; hi < this.hazards.length; hi++) {
          if (this.hazards[hi].kind === 'EMBER_POOL') {
            emberCount++;
            if (firstEmberIdx === -1) firstEmberIdx = hi;
          }
        }
        if (emberCount >= 16 && firstEmberIdx !== -1) {
          this.hazards.splice(firstEmberIdx, 1);
        }
        this.hazards.push({
          id: this.nextId++,
          kind: 'EMBER_POOL',
          x: p.x,
          y: p.y,
          radius: 34,
          timer: 2.2,
          duration: 2.2,
          damage: 10 * this.stats.damageMult,
          tickTimer: 0,
          triggered: false,
        });
        this.addElemental3dFx('FIRE', p.x, p.y, 28);
        this.spawnShapeBurst(p.x, p.y, 'FLAME', 6, ['#f97316', '#facc15', '#ef4444'], 145, 1.05, 1, true);
      }

      if (p.dashTimer <= 0) {
        p.isDashing = false;
        p.vx *= 0.45;
        p.vy *= 0.45;
      }
    } else {
      // Standard movement (also runs freely mid-air during Achilles' Pyre Leap!)
      const isAirborne = this.achillesLeapTimer > 0;
      const buffSpeed = this.activePowerUp?.kind === 'ARES_BLOODLUST' ? 1.38 : 1;
      const webSlow = this.playerWebTimer > 0 && !isAirborne ? 0.56 : 1;
      const pyreLeapSpeed = isAirborne ? (this.stats.achillesPyreLeapRank >= 2 ? 1.48 : 1.35) : 1;
      const spartanSpeed = this.spartanRoarTimer > 0 ? 1 + 0.2 * this.stats.spartanRoarRank : 1;
      const catchSpeed = this.catchSurgeTimer > 0 ? 1 + 0.2 * this.stats.huntressCatchRank : 1;
      const laconiaSpeed =
        this.laconiaFuryTimer > 0 ? (this.stats.spartanLaconiaRank >= 2 ? 1.4 : 1.25) : 1;
      const nikeSpeed =
        this.stats.nikeTriumphRank > 0 &&
        (p.hp >= p.maxHp || p.hp >= Math.ceil(p.maxHp * 0.75))
          ? 1 + 0.12 * this.stats.nikeTriumphRank
          : 1;
      const seerPossessed =
        this.selectedHero === 'SEER' &&
        (this.seerSpirits.length > 0 ||
          this.stats.seerZeusPoseidonRank > 0 ||
          this.stats.seerAresAthenaRank > 0 ||
          this.stats.seerHadesApolloRank > 0);
      const seerSpiritSpeed =
        seerPossessed && this.stats.seerAscensionRank > 0
          ? this.stats.seerAscensionRank >= 2
            ? 1.2
            : 1.12
          : 1;
      const shifterFormSpeed =
        this.selectedHero === 'SHIFTER'
          ? this.shifterForm === 'EAGLE'
            ? 1.22 + (this.stats.shifterSkyGaleRank > 0 ? 0.12 : 0)
            : this.shifterForm === 'WOLF'
              ? 1.14
              : this.shifterForm === 'LION'
                ? 1.05
                : 0.96
          : 1;
      const shifterFurySpeed =
        this.selectedHero === 'SHIFTER' && this.shifterFuryTimer > 0
          ? this.stats.shifterMorphBurstRank >= 2
            ? 1.35
            : 1.22
          : 1;
      const baseSpeed = 295 * this.stats.moveSpeedMult * buffSpeed * webSlow * pyreLeapSpeed * spartanSpeed * catchSpeed * laconiaSpeed * nikeSpeed * seerSpiritSpeed * shifterFormSpeed * shifterFurySpeed;
      const moveFactor = isAirborne ? 1 : p.attackTimer > 0 ? 0.65 : p.isReloading ? 0.88 : 1;
      const targetVx = ix * baseSpeed * moveFactor;
      const targetVy = iy * baseSpeed * moveFactor;
      const accel = 1 - Math.exp(-18 * dt);
      p.vx += (targetVx - p.vx) * accel;
      p.vy += (targetVy - p.vy) * accel;

      // Primary Slash / Shoot Attack
      if (!isAirborne && this.input.attackBuffer > 0 && p.attackCooldown <= 0 && !p.isReloading) {
        this.input.attackBuffer = 0;
        if (p.ammo <= 0) {
          if (this.selectedHero === 'SHIFTER') {
            p.reloadDuration = Math.max(0.24, this.getHeroAmmoConfig().reloadDuration / this.stats.reloadSpeedMult);
            p.reloadTimer = p.reloadDuration;
            p.isReloading = true;
            this.emitHudSnapshot();
          } else {
            this.triggerReload();
          }
        } else {
          this.executePlayerSlash();
        }
      }
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    this.constrainToArena(p);

    if (this.achillesLeapTimer > 0) {
      this.updateAchillesPyreLeap(dt);
    }

    // Subtle ambient elemental particles off the hero's equipped weapon
    if (this.equippedElement && Math.random() < dt * 11) {
      const tipX = p.x + Math.cos(p.aimAngle) * 26;
      const tipY = p.y + Math.sin(p.aimAngle) * 26;
      this.spawnElementBurst(tipX, tipY, this.equippedElement, 1, 55, p.aimAngle, Math.PI * 0.9);
    }
  }

  private computeAutoPlayDecision(dt: number): { x: number; y: number } {
    const p = this.player;
    const hero = this.selectedHero;

    this.autoPlayStrafeTimer -= dt;
    if (this.autoPlayStrafeTimer <= 0) {
      this.autoPlayStrafeTimer = 2.1 + Math.random() * 1.5;
      this.autoPlayStrafeDir *= -1;
    }

    // Determine combat range profile per hero
    let baseRange = 205;
    let idealRange = 108;
    let minSafeDist = 68;
    if (hero === 'SLINGSHOT' || hero === 'STAFF' || hero === 'SEER' || hero === 'LYRE') {
      baseRange = 540;
      idealRange = 285;
      minSafeDist = 175;
    } else if (hero === 'BOOMERANG' || hero === 'SCYTHE' || hero === 'SHIELD') {
      baseRange = 460;
      idealRange = 215;
      minSafeDist = 135;
    } else if (hero === 'WHIP') {
      baseRange = 290;
      idealRange = 185;
      minSafeDist = 115;
    } else if (hero === 'SPEAR') {
      baseRange = 255;
      idealRange = 140;
      minSafeDist = 88;
    } else if (hero === 'SHIFTER') {
      if (this.shifterForm === 'EAGLE' || this.shifterForm === 'WOLF') {
        baseRange = 480;
        idealRange = 240;
        minSafeDist = 150;
      } else {
        baseRange = 215;
        idealRange = 118;
        minSafeDist = 74;
      }
    }
    const attackRange = baseRange * this.stats.attackRangeMult;

    // 1. Mid-air Achilles Pyre Leap: steer directly onto nearest enemy cluster so Ring of Fire lands on foes
    if (this.achillesLeapTimer > 0) {
      const target = this.findAutoAimTarget(650);
      if (target) {
        const dx = target.x - p.x;
        const dy = target.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 14) {
          return { x: dx / d, y: dy / d };
        }
      }
      return { x: 0, y: 0 };
    }

    let steerX = 0;
    let steerY = 0;

    // 2. Scan nearby enemies for spacing, telegraphs, slam clustering, and emergency dodging
    this.collectNearbyEnemies(p.x, p.y, 260, this.scratchEnemies);
    let veryCloseCount = 0;
    let slamClusterCount = 0;
    let bossOrEliteClose = false;
    let emergencyDodge = false;
    let dodgeX = 0;
    let dodgeY = 0;

    for (let i = 0; i < this.scratchEnemies.length; i++) {
      const e = this.scratchEnemies[i];
      if (e.hp <= 0) continue;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const edgeDist = d - e.radius - p.radius;

      if (edgeDist < 105) veryCloseCount++;
      if (edgeDist < 155) {
        slamClusterCount++;
        if (e.isBoss || e.isElite) bossOrEliteClose = true;
      }

      const repelRange = minSafeDist + 34;
      if (edgeDist < repelRange) {
        const w = ((repelRange - edgeDist) / Math.max(40, repelRange)) * 2.1;
        steerX += (dx / d) * w;
        steerY += (dy / d) * w;
      }

      if (edgeDist < 26 && p.invulnTimer <= 0.04) {
        emergencyDodge = true;
        dodgeX += dx / d;
        dodgeY += dy / d;
      }

      // Telegraph avoidance during enemy WINDUP/ATTACK
      if (e.state === 'WINDUP' || e.state === 'ATTACK') {
        if (e.telegraphKind === 'LINE') {
          const tx = Math.cos(e.telegraphAngle);
          const ty = Math.sin(e.telegraphAngle);
          const px = p.x - e.x;
          const py = p.y - e.y;
          const along = px * tx + py * ty;
          const perp = -px * ty + py * tx;
          const halfW = e.telegraphWidth * 0.65 + p.radius + 32;
          if (along > -20 && along < e.telegraphLength + 40 && Math.abs(perp) < halfW) {
            const side = perp >= 0 ? 1 : -1;
            const nx = -ty * side;
            const ny = tx * side;
            steerX += nx * 3.2;
            steerY += ny * 3.2;
            if (Math.abs(perp) < halfW * 0.6 && e.stateTimer < 0.25 && p.invulnTimer <= 0.04) {
              emergencyDodge = true;
              dodgeX += nx * 1.4;
              dodgeY += ny * 1.4;
            }
          }
        } else if (e.telegraphKind === 'RING') {
          const ringClear = e.telegraphRadius + p.radius + 34;
          if (d < ringClear) {
            steerX += (dx / d) * 3.2;
            steerY += (dy / d) * 3.2;
            if (d < e.telegraphRadius + p.radius + 10 && e.stateTimer < 0.24 && p.invulnTimer <= 0.04) {
              emergencyDodge = true;
              dodgeX += dx / d;
              dodgeY += dy / d;
            }
          }
        } else if (e.telegraphKind === 'CONE') {
          if (d < e.telegraphLength + 36) {
            const angToP = Math.atan2(p.y - e.y, p.x - e.x);
            let diff = angToP - e.telegraphAngle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            if (Math.abs(diff) < 0.72) {
              const side = diff >= 0 ? 1 : -1;
              const tx = -dy / d;
              const ty = dx / d;
              steerX += (dx / d) * 1.8 + tx * side * 2.2;
              steerY += (dy / d) * 1.8 + ty * side * 2.2;
            }
          }
        }
      }
    }

    // 3. Dodge incoming enemy projectiles
    for (let i = 0; i < this.projectiles.length; i++) {
      const proj = this.projectiles[i];
      if (proj.fromPlayer) continue;
      const dx = p.x - proj.x;
      const dy = p.y - proj.y;
      const d = Math.hypot(dx, dy);
      if (d > 230 || d < 1) continue;
      const speed = Math.hypot(proj.vx, proj.vy);
      if (speed < 10) continue;
      const vx = proj.vx / speed;
      const vy = proj.vy / speed;
      const along = dx * vx + dy * vy;
      if (along < -12) continue;
      const perp = -dx * vy + dy * vx;
      const missMargin = proj.radius + p.radius + 36;
      if (Math.abs(perp) < missMargin) {
        const side = perp >= 0 ? 1 : -1;
        const nx = -vy * side;
        const ny = vx * side;
        const urg = 1 - d / 240;
        steerX += nx * (2.6 * urg + 0.9);
        steerY += ny * (2.6 * urg + 0.9);
        if (d < 82 && Math.abs(perp) < proj.radius + p.radius + 14 && p.invulnTimer <= 0.04) {
          emergencyDodge = true;
          dodgeX += nx * 1.6;
          dodgeY += ny * 1.6;
        }
      }
    }

    // 4. Avoid hazardous enemy floor zones (meteors & spider webs)
    for (let i = 0; i < this.hazards.length; i++) {
      const h = this.hazards[i];
      if (h.kind !== 'METEOR' && h.kind !== 'SPIDER_WEB') continue;
      const dx = p.x - h.x;
      const dy = p.y - h.y;
      const d = Math.hypot(dx, dy) || 1;
      const safeR = h.radius + p.radius + (h.kind === 'METEOR' ? 42 : 22);
      if (d < safeR) {
        const w = h.kind === 'METEOR' ? 3.5 : 1.5;
        steerX += (dx / d) * w;
        steerY += (dy / d) * w;
        if (h.kind === 'METEOR' && h.timer < 0.34 && d < h.radius + p.radius + 8 && p.invulnTimer <= 0.04) {
          emergencyDodge = true;
          dodgeX += (dx / d) * 1.8;
          dodgeY += (dy / d) * 1.8;
        }
      }
    }

    // 5. High-value pickups: Boss Chests > Power-Ups > Weapon Drops > XP Gems
    let goalX = 0;
    let goalY = 0;
    let hasPriorityPickup = false;

    if (this.bossChests.length > 0) {
      let bestChest = this.bossChests[0];
      let bestD = dist(p.x, p.y, bestChest.x, bestChest.y);
      for (let i = 1; i < this.bossChests.length; i++) {
        const cd = dist(p.x, p.y, this.bossChests[i].x, this.bossChests[i].y);
        if (cd < bestD) {
          bestD = cd;
          bestChest = this.bossChests[i];
        }
      }
      if (bestD < 1100 && bestD > 4) {
        goalX += ((bestChest.x - p.x) / bestD) * 2.5;
        goalY += ((bestChest.y - p.y) / bestD) * 2.5;
        hasPriorityPickup = true;
      }
    }

    if (!hasPriorityPickup && this.powerUps.length > 0 && (!this.storedPowerUp || p.hp < p.maxHp)) {
      let bestPu = this.powerUps[0];
      let bestD = dist(p.x, p.y, bestPu.x, bestPu.y);
      for (let i = 1; i < this.powerUps.length; i++) {
        const pd = dist(p.x, p.y, this.powerUps[i].x, this.powerUps[i].y);
        if (pd < bestD) {
          bestD = pd;
          bestPu = this.powerUps[i];
        }
      }
      if (bestD < 680 && bestD > 4) {
        const w = bestPu.kind === 'AMBROSIA_SURGE' && p.hp < p.maxHp ? 2.4 : 1.75;
        goalX += ((bestPu.x - p.x) / bestD) * w;
        goalY += ((bestPu.y - p.y) / bestD) * w;
        hasPriorityPickup = true;
      }
    }

    if (!hasPriorityPickup && !this.equippedElement && this.weaponDrops.length > 0) {
      const wd = this.weaponDrops[0];
      const wdDist = dist(p.x, p.y, wd.x, wd.y);
      if (wdDist < 540 && wdDist > 4) {
        goalX += ((wd.x - p.x) / wdDist) * 1.5;
        goalY += ((wd.y - p.y) / wdDist) * 1.5;
      }
    }

    if (this.xpGems.length > 0 && veryCloseCount === 0) {
      let bestGem: XpGemPickup | null = null;
      let bestScore = Infinity;
      const step = this.xpGems.length > 40 ? 2 : 1;
      for (let i = 0; i < this.xpGems.length; i += step) {
        const g = this.xpGems[i];
        const gd = dist(p.x, p.y, g.x, g.y);
        if (gd > 420) continue;
        const score = gd / (1 + Math.min(3, g.value / 15));
        if (score < bestScore) {
          bestScore = score;
          bestGem = g;
        }
      }
      if (bestGem) {
        const gx = bestGem.x - p.x;
        const gy = bestGem.y - p.y;
        const gd = Math.hypot(gx, gy) || 1;
        const gemW = hasPriorityPickup ? 0.4 : 1.25;
        goalX += (gx / gd) * gemW;
        goalY += (gy / gd) * gemW;
      }
    }

    // 6. Primary combat target pursuit, kiting, and strafing
    const combatTarget = this.findAutoAimTarget(1450);
    let targetDist = Infinity;
    if (combatTarget) {
      const tx = combatTarget.x - p.x;
      const ty = combatTarget.y - p.y;
      const td = Math.hypot(tx, ty) || 1;
      targetDist = td - combatTarget.radius;
      const rx = tx / td;
      const ry = ty / td;

      if (targetDist > idealRange + 32) {
        goalX += rx * 1.2;
        goalY += ry * 1.2;
      } else if (targetDist < minSafeDist) {
        goalX -= rx * 1.45;
        goalY -= ry * 1.45;
      }
      // Smooth strafe/orbit around enemies
      goalX += -ry * this.autoPlayStrafeDir * 0.92;
      goalY += rx * this.autoPlayStrafeDir * 0.92;
    } else if (!hasPriorityPickup) {
      // Drift gently back toward arena center between waves
      const cx = ARENA_W * 0.5 - p.x;
      const cy = ARENA_H * 0.5 - p.y;
      const cd = Math.hypot(cx, cy);
      if (cd > 140) {
        goalX += (cx / cd) * 0.8;
        goalY += (cy / cd) * 0.8;
      }
    }

    steerX += goalX;
    steerY += goalY;

    // 7. Smooth obstacle avoidance around intact arena pillars
    for (let i = 0; i < this.pillars.length; i++) {
      const pil = this.pillars[i];
      if (pil.destroyed) continue;
      const dx = p.x - pil.x;
      const dy = p.y - pil.y;
      const d = Math.hypot(dx, dy) || 1;
      const clear = pil.radius + p.radius + 42;
      if (d < clear) {
        const w = ((clear - d) / clear) * 2.5;
        steerX += (dx / d) * w + (-dy / d) * this.autoPlayStrafeDir * 0.9;
        steerY += (dy / d) * w + (dx / d) * this.autoPlayStrafeDir * 0.9;
      }
    }

    // 8. Arena perimeter & chamfer corner repulsion
    const wallMargin = 135;
    if (p.x < wallMargin) steerX += ((wallMargin - p.x) / wallMargin) * 2.8;
    if (p.x > ARENA_W - wallMargin) steerX -= ((p.x - (ARENA_W - wallMargin)) / wallMargin) * 2.8;
    if (p.y < wallMargin) steerY += ((wallMargin - p.y) / wallMargin) * 2.8;
    if (p.y > ARENA_H - wallMargin) steerY -= ((p.y - (ARENA_H - wallMargin)) / wallMargin) * 2.8;

    const cornerCheck = this.getArenaConfig().chamfer + 125;
    if (p.x + p.y < cornerCheck) {
      steerX += 2.2;
      steerY += 2.2;
    }
    if (ARENA_W - p.x + p.y < cornerCheck) {
      steerX -= 2.2;
      steerY += 2.2;
    }
    if (p.x + (ARENA_H - p.y) < cornerCheck) {
      steerX += 2.2;
      steerY -= 2.2;
    }
    if (ARENA_W - p.x + (ARENA_H - p.y) < cornerCheck) {
      steerX -= 2.2;
      steerY -= 2.2;
    }

    // Flip strafe direction if pushed tightly against a boundary
    if (
      (p.x < 105 || p.x > ARENA_W - 105 || p.y < 105 || p.y > ARENA_H - 105) &&
      this.autoPlayStrafeTimer < 1.8
    ) {
      this.autoPlayStrafeDir *= -1;
      this.autoPlayStrafeTimer = 2.0;
    }

    // 9. Autonomous Combat Actions (Attack, Reload, Slam, Dash, Power-Up, Shapeshift)
    const shouldAttack =
      combatTarget !== null &&
      (combatTarget.isEnemy ? targetDist <= Math.max(attackRange * 1.18, 220) : targetDist <= 165);

    if (shouldAttack && !p.isDashing && !p.isReloading) {
      if (p.ammo <= 0) {
        if (hero === 'SHIFTER') {
          p.reloadDuration = Math.max(0.24, this.getHeroAmmoConfig().reloadDuration / this.stats.reloadSpeedMult);
          p.reloadTimer = p.reloadDuration;
          p.isReloading = true;
          this.emitHudSnapshot();
        } else {
          this.triggerReload();
        }
      } else if (p.attackCooldown <= 0) {
        this.input.attackBuffer = Math.max(this.input.attackBuffer, 0.08);
      }
    }

    if (p.slamCooldown <= 0 && !p.isDashing && p.slamWindupTimer <= 0 && this.achillesLeapTimer <= 0) {
      if (slamClusterCount >= 3 || (bossOrEliteClose && targetDist < 175)) {
        this.triggerSlam();
      }
    }

    if (
      emergencyDodge &&
      p.dashCharges > 0 &&
      !p.isDashing &&
      p.slamWindupTimer <= 0 &&
      this.achillesLeapTimer <= 0 &&
      p.invulnTimer <= 0.04
    ) {
      const dl = Math.hypot(dodgeX, dodgeY);
      if (dl > 0.1) {
        this.triggerDash(dodgeX / dl, dodgeY / dl);
      } else {
        const sl = Math.hypot(steerX, steerY);
        this.triggerDash(sl > 0.1 ? steerX / sl : 1, sl > 0.1 ? steerY / sl : 0);
      }
    }

    if (this.storedPowerUp) {
      const puKind = this.storedPowerUp;
      const shouldUsePu =
        puKind === 'AMBROSIA_SURGE'
          ? p.hp < p.maxHp || veryCloseCount >= 4
          : this.enemies.length >= 6 || veryCloseCount >= 3 || bossOrEliteClose;
      if (shouldUsePu) {
        this.triggerPowerUp();
      }
    }

    if (hero === 'SHIFTER') {
      this.autoPlayShapeshiftTimer -= dt;
      if (this.autoPlayShapeshiftTimer <= 0 && this.shifterMorphCooldown <= 0) {
        this.autoPlayShapeshiftTimer = 5.5;
        if (veryCloseCount >= 3) {
          this.triggerShapeshift(this.shifterForm === 'BOAR' ? 'LION' : 'BOAR');
        } else if (targetDist > 250) {
          this.triggerShapeshift(this.shifterForm === 'EAGLE' ? 'WOLF' : 'EAGLE');
        } else {
          this.triggerShapeshift();
        }
      }
    }

    const len = Math.hypot(steerX, steerY);
    if (len < 0.08) return { x: 0, y: 0 };
    return { x: steerX / len, y: steerY / len };
  }

  private getAchillesLeapAirborneZ(): number {
    if (this.achillesLeapTimer <= 0 || this.achillesLeapDuration <= 0) return 0;
    const progress = clamp(1 - this.achillesLeapTimer / this.achillesLeapDuration, 0, 1);
    return Math.sin(progress * Math.PI) * 114;
  }

  private getAchillesPyreRingRadius(): number {
    const leapRank = Math.max(1, this.stats.achillesPyreLeapRank);
    return (225 + (leapRank - 1) * 60) * this.stats.slamRadiusMult * this.stats.attackRangeMult;
  }

  private launchAchillesPyreLeap(): void {
    const p = this.player;
    const leapRank = Math.max(1, this.stats.achillesPyreLeapRank);
    this.achillesLeapDuration = leapRank >= 2 ? 0.92 : 0.85;
    this.achillesLeapTimer = this.achillesLeapDuration;
    this.playerWebTimer = 0;
    p.isDashing = false;
    p.invulnTimer = Math.max(p.invulnTimer, this.achillesLeapDuration + 0.25);
    p.squashX = 0.72;
    p.squashY = 1.44;
    soundEngine.playDash();
    hapticsEngine.dash();
    this.addShockwave({
      x: p.x,
      y: p.y,
      maxRadius: 96,
      life: 0.28,
      maxLife: 0.28,
      color: '#f97316',
      lineWidth: 7,
    });
    this.addElemental3dFx('FIRE', p.x, p.y, 42);
    this.spawnElementBurst(p.x, p.y, 'FIRE', 16, 220);
    this.spawnShapeBurst(p.x, p.y, 'FLAME', 14, ['#fef08a', '#f97316', '#ef4444'], 210, 1.15, 1.1, true);
    this.addComicCallout(p.x, p.y - 38, 'PYRE LEAP!', '#fef08a', '#ea580c', 1.08);
  }

  private updateAchillesPyreLeap(dt: number): void {
    const p = this.player;
    const airborneZ = this.getAchillesLeapAirborneZ();
    if (this.graphicsQuality !== 'LOW' && Math.random() < dt * 26) {
      this.spawnShapeBurst(
        p.x + (Math.random() - 0.5) * 14,
        p.y - airborneZ + 12,
        'FLAME',
        2,
        ['#fef08a', '#f97316', '#ef4444'],
        105,
        0.95,
        1,
        true
      );
    }
    this.achillesLeapTimer -= dt;
    if (this.achillesLeapTimer <= 0) {
      this.achillesLeapTimer = 0;
      p.invulnTimer = Math.max(p.invulnTimer, 0.26);
      this.executePlayerSlam(true);
    }
  }

  private executePlayerSlash(): void {
    const prevComboStep = this.player.comboStep;
    this.performHeroAttack();
    if (this.player.comboStep !== prevComboStep) {
      this.onPrimaryAttackCommit();
    }
  }

  private performHeroAttack(): void {
    const p = this.player;
    const hero = this.selectedHero;

    // Smart auto-aim toward closest enemy or incoming projectile when Auto-Aim, Auto-Play, or Touch mode is enabled
    if (this.autoAim || this.autoPlay || this.input.touchMode || !this.input.hasMouseMoved) {
      const heroRange =
        hero === 'SLINGSHOT' || hero === 'STAFF' || hero === 'SEER'
          ? 560
          : hero === 'SHIELD' || hero === 'LYRE'
          ? 520
          : hero === 'BOOMERANG' || hero === 'SCYTHE'
          ? 480
          : hero === 'SHIFTER'
          ? this.shifterForm === 'EAGLE' || this.shifterForm === 'WOLF'
            ? 490
            : 245
          : hero === 'WHIP'
          ? 290
          : hero === 'SPEAR'
          ? 255
          : 215;

      const target = this.findAutoAimTarget(this.autoAim || this.autoPlay ? Math.max(heroRange, 860) : heroRange);
      if (target) {
        p.aimAngle = target.angle;
      }
    }

    const step = p.comboStep;
    const isFinisher = step === 2;
    const el = this.equippedElement;
    const elMeta = el ? ELEMENTAL_WEAPONS[hero][el] : null;
    const elSpdMult = el === 'LIGHTNING' ? 1.15 : 1;
    const elDmgMult = el === 'FIRE' ? 1.2 : el === 'ICE' || el === 'WATER' ? 1.12 : 1;
    const elReachMult = el === 'VENOM' ? 1.18 : 1;

    const comboBonusSpeed = 1 + Math.min(0.22, this.comboCount * 0.01);
    const frenzyStacks = this.stats.dionysusFrenzyRank > 0 ? Math.min(20, this.comboCount) : 0;
    const dionysusSpd = 1 + frenzyStacks * 0.02 * this.stats.dionysusFrenzyRank;
    const dionysusDmg = 1 + frenzyStacks * 0.015 * this.stats.dionysusFrenzyRank;
    const spartanAtkSpd = this.spartanRoarTimer > 0 ? 1 + 0.25 * this.stats.spartanRoarRank : 1;
    const riposteSpd = this.riposteTimer > 0 ? 1 + 0.25 * this.stats.parryOverdriveRank : 1;
    const catchAtkSpd = this.catchSurgeTimer > 0 ? 1 + 0.2 * this.stats.huntressCatchRank : 1;
    const laconiaAtkSpd =
      this.laconiaFuryTimer > 0 ? (this.stats.spartanLaconiaRank >= 2 ? 1.4 : 1.25) : 1;
    const buffSpd =
      (this.activePowerUp?.kind === 'ZEUS_FURY' ? 1.35 : 1) *
      (this.bloodMoonActiveTimer > 0 ? 1.35 : 1);
    const buffRange =
      (this.activePowerUp?.kind === 'ARES_BLOODLUST' ? 1.42 : 1) *
      (this.titanSurgeActiveTimer > 0 ? 1.4 : 1);
    const aresDmgMult = 1 + this.aresStacks * 0.05;
    const aresAtkSpd = 1 + this.aresStacks * 0.04;
    const titanDmgMult = this.titanSurgeActiveTimer > 0 ? 1.35 : 1;
    const buffDmg =
      (this.activePowerUp?.kind === 'ZEUS_FURY'
        ? 1.55
        : this.activePowerUp?.kind === 'ARES_BLOODLUST'
        ? 1.3
        : 1) *
      dionysusDmg *
      aresDmgMult *
      titanDmgMult;
    const seerPossessed =
      hero === 'SEER' &&
      (this.seerSpirits.length > 0 ||
        this.stats.seerZeusPoseidonRank > 0 ||
        this.stats.seerAresAthenaRank > 0 ||
        this.stats.seerHadesApolloRank > 0);
    const seerSpiritAtkSpd =
      seerPossessed && this.stats.seerAscensionRank > 0
        ? this.stats.seerAscensionRank >= 2
          ? 1.2
          : 1.12
        : 1;
    const whipFuryAtkSpd =
      hero === 'WHIP' && this.whipFuryStacks > 0
        ? 1 + this.whipFuryStacks * (this.stats.whipChimeraFuryRank >= 2 ? 0.2 : 0.12)
        : 1;
    const shifterAtkSpd =
      hero === 'SHIFTER'
        ? (this.shifterForm === 'WOLF'
            ? 1.22 + (this.stats.shifterSkyGaleRank > 0 ? 0.15 : 0)
            : this.shifterForm === 'EAGLE'
              ? 1.12
              : this.shifterForm === 'BOAR'
                ? 0.94
                : 1.04) *
          (this.shifterFuryTimer > 0
            ? this.stats.shifterMorphBurstRank >= 2
              ? 1.45
              : 1.25
            : 1)
        : 1;
    const heraclesAtkSpd =
      hero === 'GAUNTLETS' && this.stats.heraclesLaborsRank > 0 ? 1.15 : 1;
    const lyreTempoAtkSpd =
      hero === 'LYRE' && this.lyreTempoStacks > 0
        ? 1 + this.lyreTempoStacks * (this.stats.lyreTempoRank > 0 ? 0.12 : 0.08)
        : 1;
    const atkSpd =
      this.stats.attackSpeedMult *
      comboBonusSpeed *
      dionysusSpd *
      aresAtkSpd *
      spartanAtkSpd *
      riposteSpd *
      catchAtkSpd *
      laconiaAtkSpd *
      seerSpiritAtkSpd *
      whipFuryAtkSpd *
      shifterAtkSpd *
      heraclesAtkSpd *
      lyreTempoAtkSpd *
      buffSpd *
      elSpdMult;

    if (hero === 'BOOMERANG') {
      const maxBoomerangs = 2 + this.stats.twinCrescentRank + this.stats.extraProjectiles;
      const activeBoomerangs = this.projectiles.filter(
        (pr) => pr.fromPlayer && pr.shape === 'BOOMERANG'
      ).length;
      if (activeBoomerangs >= maxBoomerangs) {
        p.attackCooldown = 0.08;
        return;
      }
      if (p.ammo <= 0) {
        this.triggerReload();
        return;
      }
      p.ammo = Math.max(0, p.ammo - 1);

      this.boomerangThrowCount++;
      p.attackAngle = p.aimAngle;
      p.attackDuration = 0.16 / atkSpd;
      p.attackTimer = p.attackDuration;
      p.attackCooldown = 0.42 / atkSpd;
      p.comboResetTimer = 0.9;
      p.comboStep = (step + 1) % 3;
      p.squashX = 1.18;
      p.squashY = 0.86;

      // Close-range flick parry on throw
      const parryRange = 80 * this.stats.attackRangeMult;
      for (const proj of this.projectiles) {
        if (proj.fromPlayer) continue;
        const d = dist(p.x, p.y, proj.x, proj.y);
        if (d <= parryRange + proj.radius) {
          const angDiff = Math.abs(normalizeAngle(Math.atan2(proj.y - p.y, proj.x - p.x) - p.aimAngle));
          if (angDiff <= Math.PI * 0.55 || d < 36) {
            proj.fromPlayer = true;
            proj.deflected = true;
            const speed = Math.hypot(proj.vx, proj.vy) * 1.85;
            proj.vx = Math.cos(p.aimAngle) * speed;
            proj.vy = Math.sin(p.aimAngle) * speed;
            proj.snakeBaseAngle = p.aimAngle;
            proj.snakeSpeed = speed;
            proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
            proj.color = '#38bdf8';
            proj.life = proj.maxLife;
            this.runStats.deflects++;
            this.incrementCombo();
            soundEngine.playDeflect();
            hapticsEngine.deflect();
            this.spawnBurst(proj.x, proj.y, 12, '#38bdf8', 220);
            this.addComicCallout(proj.x, proj.y - 26, 'PARRY!', '#38bdf8', '#fef08a', 1.05);
            this.onProjectileDeflected(proj.x, proj.y);
          }
        }
      }

      const dmg = Math.round(28 * this.stats.damageMult * buffDmg * elDmgMult * (1 + 0.35 * this.stats.razorOrbitRank));
      const speed = 670 * (el === 'VENOM' ? 1.12 : 1);
      const outTime = clamp(0.48 * this.stats.attackRangeMult * buffRange * elReachMult, 0.38, 0.96);
      const shouldTwin =
        this.stats.twinCrescentRank >= 2 ||
        (this.stats.twinCrescentRank === 1 && this.boomerangThrowCount % 2 === 0);
      const boomCount = (shouldTwin ? 2 : 1) + this.stats.extraProjectiles;
      const boomSpread = 0.14;
      const throwOffsets = Array.from(
        { length: boomCount },
        (_, idx) => (idx - (boomCount - 1) / 2) * boomSpread
      );
      const hoverSaw = this.stats.razorOrbitRank > 0 ? 0.18 * this.stats.razorOrbitRank : 0;
      const baseCurve = this.boomerangThrowCount % 2 === 0 ? 1 : -1;

      for (let idx = 0; idx < throwOffsets.length; idx++) {
        const off = throwOffsets[idx];
        const curveDir = boomCount > 1 ? (idx % 2 === 0 ? baseCurve : -baseCurve) : baseCurve;
        const ang = p.aimAngle + off - curveDir * 0.28;
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(ang) * 20,
          y: p.y + Math.sin(ang) * 20,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          radius: 17 + this.stats.razorOrbitRank * 2,
          damage: dmg,
          fromPlayer: true,
          deflected: false,
          life: 3.6,
          maxLife: 3.6,
          color: elMeta ? elMeta.color : '#f59e0b',
          trail: [],
          shape: 'BOOMERANG',
          spinAngle: ang,
          boomerangReturning: false,
          boomerangOutTime: outTime,
          boomerangCurveDir: curveDir,
          scytheHoverTimer: hoverSaw,
          hitEnemyIds: [],
          totalHits: 0,
          element: el ?? undefined,
        });
      }
      if (el) {
        this.spawnElementBurst(
          p.x + Math.cos(p.aimAngle) * 22,
          p.y + Math.sin(p.aimAngle) * 22,
          el,
          7,
          170,
          p.aimAngle,
          0.9
        );
      }
      soundEngine.playSlash(1);
      if (isFinisher) {
        this.triggerFinisherBlessings();
      }
      if (p.ammo <= 0) {
        this.triggerReload();
      }
      return;
    }

    if (hero === 'SCYTHE') {
      if (p.ammo <= 0) {
        this.triggerReload();
        return;
      }
      p.ammo = Math.max(0, p.ammo - 1);

      p.attackAngle = p.aimAngle;
      p.attackDuration = (isFinisher ? 0.21 : 0.16) / atkSpd;
      p.attackTimer = p.attackDuration;
      p.attackCooldown = (isFinisher ? 0.36 : 0.28) / atkSpd;
      p.comboResetTimer = 0.95;
      p.comboStep = (step + 1) % 3;
      p.squashX = 1.22;
      p.squashY = 0.84;

      const harvestMult = 1 + 0.2 * this.stats.soulHarvestRank;
      const cleaveRange =
        (isFinisher ? 128 : 106) * this.stats.attackRangeMult * buffRange * elReachMult * harvestMult;
      const cleaveArc = Math.PI * (isFinisher ? 1.05 : 0.85);
      const cleaveDmg = Math.round(
        (isFinisher ? 32 : 22) * this.stats.damageMult * buffDmg * elDmgMult * harvestMult
      );

      // Reaping Melee Scythe Arc in front of Thanatos
      this.addSlashArc({
        x: p.x,
        y: p.y,
        angle: p.aimAngle,
        arc: cleaveArc,
        radius: cleaveRange,
        life: 0.18,
        maxLife: 0.18,
        flip: step === 1,
        color: elMeta ? elMeta.color : isFinisher ? '#f43f5e' : '#a855f7',
        isHeavy: isFinisher,
        weaponStyle: 'SCYTHE',
        element: el ?? undefined,
      });

      // Reaping Parry Sweep
      const parryRange = cleaveRange + 8;
      for (const proj of this.projectiles) {
        if (proj.fromPlayer) continue;
        const d = dist(p.x, p.y, proj.x, proj.y);
        if (d <= parryRange + proj.radius) {
          const angDiff = Math.abs(normalizeAngle(Math.atan2(proj.y - p.y, proj.x - p.x) - p.aimAngle));
          if (angDiff <= cleaveArc * 0.62 || d < 38) {
            proj.fromPlayer = true;
            proj.deflected = true;
            const speed = Math.hypot(proj.vx, proj.vy) * 1.85;
            proj.vx = Math.cos(p.aimAngle) * speed;
            proj.vy = Math.sin(p.aimAngle) * speed;
            proj.snakeBaseAngle = p.aimAngle;
            proj.snakeSpeed = speed;
            proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
            proj.color = '#38bdf8';
            proj.life = proj.maxLife;
            this.runStats.deflects++;
            this.incrementCombo();
            soundEngine.playDeflect();
            hapticsEngine.deflect();
            this.spawnBurst(proj.x, proj.y, 12, '#c084fc', 220);
            this.addComicCallout(proj.x, proj.y - 26, 'PARRY!', '#f0abfc', '#581c87', 1.05);
            this.onProjectileDeflected(proj.x, proj.y);
          }
        }
      }

      // Close-range Scythe Cleave pulls & reaps enemies
      let reapHits = 0;
      const reapSnap = this.borrowEnemySnap();
      try {
        for (const e of reapSnap) {
          if (e.hp <= 0) continue;
          const d = dist(p.x, p.y, e.x, e.y);
          if (d <= cleaveRange + e.radius) {
            const angToEnemy = Math.atan2(e.y - p.y, e.x - p.x);
            const angDiff = Math.abs(normalizeAngle(angToEnemy - p.aimAngle));
            if (angDiff <= cleaveArc * 0.56 || d < p.radius + e.radius + 12) {
              reapHits++;
              const pullKb = isFinisher ? -140 * this.stats.finisherKnockbackMult : -75;
              this.damageEnemy(
                e,
                cleaveDmg,
                Math.cos(angToEnemy) * pullKb,
                Math.sin(angToEnemy) * pullKb,
                isFinisher,
                false,
                el ?? undefined
              );
            }
          }
        }
      } finally {
        this.releaseEnemySnap();
      }

      // Deploy Stationary Spectral Reaper Vortex Trap(s) forward
      const maxVortices = 2 + this.stats.twinReapersRank + this.stats.extraProjectiles;
      const baseVortexCount =
        isFinisher && this.stats.twinReapersRank >= 2
          ? 3
          : isFinisher && this.stats.twinReapersRank === 1
          ? 2
          : 1;
      const totalVortices = baseVortexCount + this.stats.extraProjectiles;
      const activeVortices = this.projectiles.filter(
        (pr) => pr.fromPlayer && pr.shape === 'SCYTHE'
      );
      while (activeVortices.length + totalVortices > maxVortices && activeVortices.length > 0) {
        const oldest = activeVortices.shift()!;
        oldest.boomerangOutTime = 0;
        oldest.scytheHoverTimer = 0;
        oldest.life = 0;
      }

      const baseVortexDmg = isFinisher ? 26 : 19;
      const vortexDmg = Math.round(
        baseVortexDmg * this.stats.damageMult * buffDmg * elDmgMult * harvestMult
      );
      const speed = (isFinisher ? 780 : 740) * (el === 'VENOM' ? 1.12 : 1);
      const outTime = clamp(0.29 * this.stats.attackRangeMult * buffRange * elReachMult, 0.22, 0.56);
      const hoverTime = (isFinisher ? 0.85 : 0.65) + this.stats.deathVortexRank * 0.4;
      const scytheRadius = Math.round((isFinisher ? 30 : 25) * harvestMult);
      const scytheOffsets = Array.from(
        { length: totalVortices },
        (_, idx) => (idx - (totalVortices - 1) / 2) * 0.24
      );

      for (const off of scytheOffsets) {
        const ang = p.aimAngle + off;
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(ang) * 24,
          y: p.y + Math.sin(ang) * 24,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          radius: scytheRadius,
          damage: vortexDmg,
          fromPlayer: true,
          deflected: false,
          life: outTime + hoverTime + 0.15,
          maxLife: outTime + hoverTime + 0.15,
          color: elMeta ? elMeta.color : isFinisher ? '#f43f5e' : '#c084fc',
          trail: [],
          shape: 'SCYTHE',
          spinAngle: ang,
          boomerangReturning: false,
          boomerangOutTime: outTime,
          scytheHoverTimer: hoverTime,
          scytheVortex: true,
          scytheVortexTickTimer: 0,
          hitEnemyIds: [],
          totalHits: 0,
          element: el ?? undefined,
        });
      }

      if (el) {
        this.spawnElementBurst(
          p.x + Math.cos(p.aimAngle) * 28,
          p.y + Math.sin(p.aimAngle) * 28,
          el,
          isFinisher ? 11 : 7,
          185,
          p.aimAngle,
          0.95
        );
      } else {
        this.spawnBurst(
          p.x + Math.cos(p.aimAngle) * 28,
          p.y + Math.sin(p.aimAngle) * 28,
          isFinisher ? 10 : 6,
          isFinisher ? '#f43f5e' : '#c084fc',
          165
        );
      }
      soundEngine.playSlash(isFinisher ? 2 : 1);
      if (isFinisher) {
        this.triggerFinisherBlessings();
      }
      if (p.ammo <= 0) {
        this.triggerReload();
      }
      return;
    }

    if (hero === 'SHIELD') {
      if (p.ammo <= 0) {
        this.triggerReload();
        return;
      }
      p.ammo = Math.max(0, p.ammo - 1);

      p.attackAngle = p.aimAngle;
      p.attackDuration = (isFinisher ? 0.18 : 0.14) / atkSpd;
      p.attackTimer = p.attackDuration;
      p.attackCooldown = (isFinisher ? 0.34 : 0.27) / atkSpd;
      p.comboResetTimer = 0.9;
      p.comboStep = (step + 1) % 3;
      p.squashX = 1.2;
      p.squashY = 0.85;

      // Close-range frontal Aspis Shield Bash arc on throw
      const bashReach = 92 * this.stats.attackRangeMult * buffRange;
      const bashArc = Math.PI * 0.65;
      this.addSlashArc({
        x: p.x,
        y: p.y,
        angle: p.aimAngle,
        arc: bashArc,
        radius: bashReach * 0.92,
        life: 0.14,
        maxLife: 0.14,
        flip: false,
        color: elMeta ? elMeta.color : '#38bdf8',
        isHeavy: isFinisher,
        weaponStyle: 'SHIELD',
        element: el ?? undefined,
      });

      const bashDmg = Math.round((isFinisher ? 24 : 18) * this.stats.damageMult * buffDmg * elDmgMult);
      const bashSnap = this.borrowEnemySnap();
      try {
        for (const e of bashSnap) {
          if (e.hp <= 0) continue;
          const d = dist(p.x, p.y, e.x, e.y);
          if (d <= bashReach + e.radius) {
            const angTo = Math.atan2(e.y - p.y, e.x - p.x);
            const angDiff = Math.abs(normalizeAngle(angTo - p.aimAngle));
            if (angDiff <= bashArc * 0.56 || d < p.radius + e.radius + 10) {
              const kb = isFinisher ? 360 * this.stats.finisherKnockbackMult : 260;
              if (!e.isBoss && isFinisher) {
                e.state = 'STAGGERED';
                e.stateTimer = Math.max(e.stateTimer, 0.55);
                e.telegraphKind = 'NONE';
              }
              this.damageEnemy(
                e,
                bashDmg,
                Math.cos(angTo) * kb,
                Math.sin(angTo) * kb,
                isFinisher,
                false,
                el ?? undefined
              );
            }
          }
        }
      } finally {
        this.releaseEnemySnap();
      }

      // Close-range shield bash parry on throw
      const parryRange = 88 * this.stats.attackRangeMult;
      for (const proj of this.projectiles) {
        if (proj.fromPlayer) continue;
        const d = dist(p.x, p.y, proj.x, proj.y);
        if (d <= parryRange + proj.radius) {
          const angDiff = Math.abs(normalizeAngle(Math.atan2(proj.y - p.y, proj.x - p.x) - p.aimAngle));
          if (angDiff <= Math.PI * 0.6 || d < 38) {
            proj.fromPlayer = true;
            proj.deflected = true;
            const bSpd = Math.hypot(proj.vx, proj.vy) * 1.85;
            proj.vx = Math.cos(p.aimAngle) * bSpd;
            proj.vy = Math.sin(p.aimAngle) * bSpd;
            proj.snakeBaseAngle = p.aimAngle;
            proj.snakeSpeed = bSpd;
            proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
            proj.color = '#38bdf8';
            proj.life = proj.maxLife;
            this.runStats.deflects++;
            this.incrementCombo();
            soundEngine.playShieldClang();
            hapticsEngine.deflect();
            this.spawnBurst(proj.x, proj.y, 12, '#38bdf8', 220);
            this.addComicCallout(proj.x, proj.y - 26, 'PARRY!', '#38bdf8', '#fef08a', 1.05);
            this.onProjectileDeflected(proj.x, proj.y);
          }
        }
      }

      const baseShieldDmg = isFinisher ? 40 : 31;
      const dmg = Math.round(baseShieldDmg * this.stats.damageMult * buffDmg * elDmgMult);
      const speed = 740 * (1 + 0.15 * this.stats.shieldBastionRank) * (el === 'VENOM' ? 1.1 : 1);
      const shieldLife = clamp(1.85 * this.stats.attackRangeMult * buffRange, 1.4, 3.0);
      const shieldRadius = Math.round((isFinisher ? 19 : 16) * (1 + 0.15 * this.stats.shieldBastionRank));
      const shieldCount = 1 + this.stats.extraProjectiles;
      const shieldOffsets = Array.from(
        { length: shieldCount },
        (_, idx) => (idx - (shieldCount - 1) / 2) * 0.18
      );

      for (const off of shieldOffsets) {
        const ang = p.aimAngle + off;
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(ang) * 20,
          y: p.y + Math.sin(ang) * 20,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          radius: shieldRadius,
          damage: dmg,
          fromPlayer: true,
          deflected: false,
          life: shieldLife,
          maxLife: shieldLife,
          color: elMeta ? elMeta.color : '#38bdf8',
          trail: [],
          shape: 'SHIELD',
          spinAngle: ang,
          ricochetsLeft: 1 + (isFinisher ? 1 : 0) + this.stats.shieldBounceRank * 2,
          element: el ?? undefined,
        });
      }

      if (el) {
        this.spawnElementBurst(
          p.x + Math.cos(p.aimAngle) * 22,
          p.y + Math.sin(p.aimAngle) * 22,
          el,
          isFinisher ? 10 : 6,
          175,
          p.aimAngle,
          0.85
        );
      } else {
        this.spawnBurst(
          p.x + Math.cos(p.aimAngle) * 22,
          p.y + Math.sin(p.aimAngle) * 22,
          isFinisher ? 9 : 6,
          '#38bdf8',
          155
        );
      }
      soundEngine.playShieldClang();
      if (isFinisher) {
        this.triggerFinisherBlessings();
      }
      if (p.ammo <= 0) {
        this.triggerReload();
      }
      return;
    }

    if (hero === 'SLINGSHOT') {
      if (p.ammo <= 0) {
        this.triggerReload();
        return;
      }
      p.ammo = Math.max(0, p.ammo - 1);

      p.attackAngle = p.aimAngle;
      p.attackDuration = (isFinisher ? 0.15 : 0.11) / atkSpd;
      p.attackTimer = p.attackDuration;
      p.attackCooldown = (isFinisher ? 0.28 : 0.16) / atkSpd;
      p.comboResetTimer = 0.85;
      p.comboStep = (step + 1) % 3;
      p.squashX = 1.15;
      p.squashY = 0.88;

      // Close-range snap parry in front of slingshot
      const parryRange = 68 * this.stats.attackRangeMult;
      for (const proj of this.projectiles) {
        if (proj.fromPlayer) continue;
        const d = dist(p.x, p.y, proj.x, proj.y);
        if (d <= parryRange + proj.radius) {
          const angDiff = Math.abs(normalizeAngle(Math.atan2(proj.y - p.y, proj.x - p.x) - p.aimAngle));
          if (angDiff <= Math.PI * 0.48 || d < 32) {
            proj.fromPlayer = true;
            proj.deflected = true;
            const speed = Math.hypot(proj.vx, proj.vy) * 1.85;
            proj.vx = Math.cos(p.aimAngle) * speed;
            proj.vy = Math.sin(p.aimAngle) * speed;
            proj.snakeBaseAngle = p.aimAngle;
            proj.snakeSpeed = speed;
            proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
            proj.color = '#38bdf8';
            proj.life = proj.maxLife;
            this.runStats.deflects++;
            this.incrementCombo();
            soundEngine.playDeflect();
            hapticsEngine.deflect();
            this.spawnBurst(proj.x, proj.y, 12, '#38bdf8', 220);
            this.addComicCallout(proj.x, proj.y - 26, 'PARRY!', '#38bdf8', '#fef08a', 1.05);
            this.onProjectileDeflected(proj.x, proj.y);
          }
        }
      }

      const stoneCount = (isFinisher ? 4 : 1) + this.stats.hydraSlingRank * 2 + this.stats.extraProjectiles;
      const spread = stoneCount >= 5 ? 0.1 : 0.14;
      const baseDmg = isFinisher ? 20 : 21;
      const hydraMult = 1 + 0.18 * this.stats.hydraSlingRank;
      const damage = Math.round(baseDmg * this.stats.damageMult * buffDmg * elDmgMult * hydraMult);
      const speed = 860 * elReachMult;
      const stoneLife = clamp(0.85 * this.stats.attackRangeMult * buffRange, 0.65, 1.5);
      const stoneColor = elMeta ? elMeta.color : isFinisher ? '#facc15' : '#fde68a';
      const isShrapnel = isFinisher && this.stats.thunderPelletRank > 0;
      const stoneRadius = isShrapnel ? 12 + this.stats.thunderPelletRank * 2 : isFinisher ? 9 : 8;
      const splashRadius = isShrapnel ? 68 + this.stats.thunderPelletRank * 22 : undefined;

      for (let k = 0; k < stoneCount; k++) {
        const ang = p.aimAngle + (k - (stoneCount - 1) / 2) * spread;
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(ang) * 20,
          y: p.y + Math.sin(ang) * 20,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          radius: stoneRadius,
          damage,
          fromPlayer: true,
          deflected: false,
          life: stoneLife,
          maxLife: stoneLife,
          color: stoneColor,
          trail: [],
          shape: 'STONE',
          ricochetsLeft: 1 + this.stats.ricochetPebblesRank * 2,
          splashRadius,
          element: el ?? undefined,
        });
      }

      if (el) {
        this.spawnElementBurst(
          p.x + Math.cos(p.aimAngle) * 22,
          p.y + Math.sin(p.aimAngle) * 22,
          el,
          isFinisher ? 11 : 6,
          175,
          p.aimAngle,
          0.7
        );
      } else {
        this.spawnBurst(
          p.x + Math.cos(p.aimAngle) * 22,
          p.y + Math.sin(p.aimAngle) * 22,
          isFinisher ? 9 : 4,
          '#facc15',
          140
        );
      }
      soundEngine.playProjectileFire();
      if (isFinisher) {
        soundEngine.playSlash(2);
        this.triggerFinisherBlessings();
      }
      if (p.ammo <= 0) {
        this.triggerReload();
      }
      return;
    }

    if (hero === 'SPEAR') {
      if (p.ammo <= 0) {
        this.triggerReload();
        return;
      }
      p.ammo = Math.max(0, p.ammo - 1);
      this.spearThrustCount++;

      p.attackAngle = p.aimAngle;
      p.attackDuration = (isFinisher ? 0.19 : 0.14) / atkSpd;
      p.attackTimer = p.attackDuration;
      p.attackCooldown = (isFinisher ? 0.34 : 0.23) / atkSpd;
      p.comboResetTimer = 0.8;
      p.comboStep = (step + 1) % 3;

      const lunge = isFinisher ? 225 : 108;
      p.vx += Math.cos(p.aimAngle) * lunge;
      p.vy += Math.sin(p.aimAngle) * lunge;
      p.squashX = 1.24;
      p.squashY = 0.82;

      const phalanxRank = this.stats.spartanPhalanxRank;
      const reach =
        (isFinisher ? 245 : 195) *
        this.stats.attackRangeMult *
        buffRange *
        elReachMult *
        (1 + 0.18 * phalanxRank);
      const halfWidth = (isFinisher ? 40 : 31) * (1 + 0.28 * phalanxRank);
      const baseDmg = isFinisher ? 48 : step === 1 ? 31 : 27;
      const phalanxDmgMult = 1 + 0.18 * phalanxRank;
      const damage = Math.round(baseDmg * this.stats.damageMult * buffDmg * elDmgMult * phalanxDmgMult);

      this.addSlashArc({
        x: p.x,
        y: p.y,
        angle: p.aimAngle,
        arc: 0.4,
        radius: reach,
        life: 0.18,
        maxLife: 0.18,
        flip: step === 1,
        color: elMeta ? elMeta.color : isFinisher ? '#facc15' : '#ef4444',
        isHeavy: isFinisher,
        isThrust: true,
        thrustWidth: halfWidth * 2,
        weaponStyle: 'SPEAR',
        element: el ?? undefined,
      });

      const cosA = Math.cos(p.aimAngle);
      const sinA = Math.sin(p.aimAngle);

      if (el) {
        this.spawnElementBurst(
          p.x + cosA * reach * 0.52,
          p.y + sinA * reach * 0.52,
          el,
          isFinisher ? 11 : 7,
          210,
          p.aimAngle,
          0.45
        );
        this.spawnElementBurst(
          p.x + cosA * reach * 0.92,
          p.y + sinA * reach * 0.92,
          el,
          isFinisher ? 9 : 5,
          190,
          p.aimAngle,
          0.75
        );
      } else {
        this.spawnBurst(
          p.x + cosA * reach * 0.88,
          p.y + sinA * reach * 0.88,
          isFinisher ? 10 : 6,
          isFinisher ? '#facc15' : '#ef4444',
          170
        );
      }

      if (phalanxRank > 0) {
        // Hot Gates Phalanx bronze shield bash wave in front of Leonidas
        this.addSlashArc({
          x: p.x,
          y: p.y,
          angle: p.aimAngle,
          arc: Math.PI * (0.68 + 0.14 * phalanxRank),
          radius: 76 + 18 * phalanxRank,
          life: 0.14,
          maxLife: 0.14,
          flip: false,
          color: '#facc15',
          isHeavy: phalanxRank >= 2,
          weaponStyle: 'PHALANX_SHIELD',
          element: el ?? undefined,
        });
      }

      // Deflect enemy projectiles along the thrust corridor (and wider frontal bash arc with Hot Gates Phalanx)
      const bashRadius = 92 + 24 * phalanxRank;
      const bashHalfArc = Math.PI * (0.42 + 0.14 * phalanxRank);
      for (const proj of this.projectiles) {
        if (proj.fromPlayer) continue;
        const dx = proj.x - p.x;
        const dy = proj.y - p.y;
        const along = dx * cosA + dy * sinA;
        const perp = Math.abs(-dx * sinA + dy * cosA);
        const inThrustCorridor = along >= -8 && along <= reach + proj.radius && perp <= halfWidth + proj.radius;
        const d = Math.hypot(dx, dy);
        const angDiff = Math.abs(normalizeAngle(Math.atan2(dy, dx) - p.aimAngle));
        const inPhalanxBash = phalanxRank > 0 && d <= bashRadius + proj.radius && (angDiff <= bashHalfArc || d < 36);
        if (inThrustCorridor || inPhalanxBash) {
          proj.fromPlayer = true;
          proj.deflected = true;
          const speed = Math.hypot(proj.vx, proj.vy) * 1.9;
          proj.vx = cosA * speed;
          proj.vy = sinA * speed;
          proj.snakeBaseAngle = p.aimAngle;
          proj.snakeSpeed = speed;
          proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
          proj.color = '#38bdf8';
          proj.life = proj.maxLife;
          this.runStats.deflects++;
          this.incrementCombo();
          soundEngine.playDeflect();
          hapticsEngine.deflect();
          this.spawnBurst(proj.x, proj.y, 12, '#38bdf8', 220);
          this.addComicCallout(proj.x, proj.y - 26, 'PARRY!', '#38bdf8', '#fef08a', 1.05);
          this.onProjectileDeflected(proj.x, proj.y);
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.03);
        }
      }

      // Piercing linear damage against all enemies along the spear thrust corridor
      let hitCount = 0;
      const thrustSnap = this.borrowEnemySnap();
      try {
        for (const e of thrustSnap) {
          if (e.hp <= 0) continue;
          const dx = e.x - p.x;
          const dy = e.y - p.y;
          const along = dx * cosA + dy * sinA;
          const perp = Math.abs(-dx * sinA + dy * cosA);
          const d = Math.hypot(dx, dy);
          const inCorridor =
            along >= -14 &&
            along <= reach + e.radius &&
            perp <= halfWidth + e.radius;
          const inBash =
            phalanxRank > 0 &&
            d <= 78 + 16 * phalanxRank + e.radius &&
            Math.abs(normalizeAngle(Math.atan2(dy, dx) - p.aimAngle)) <= bashHalfArc;
          if (inCorridor || inBash || d < p.radius + e.radius + 10) {
            hitCount++;
            const kbForce = isFinisher ? 360 * this.stats.finisherKnockbackMult : 210 + (inBash && !inCorridor ? 120 : 0);
            this.damageEnemy(
              e,
              damage,
              cosA * kbForce,
              sinA * kbForce,
              isFinisher,
              false,
              el ?? undefined
            );
          }
        }
      } finally {
        this.releaseEnemySnap();
      }

      // Molon Labe (SPARTAN_LACONIA): hitting 3+ foes in one thrust triggers Laconia Fury
      if (this.stats.spartanLaconiaRank > 0 && hitCount >= 3) {
        const wasActive = this.laconiaFuryTimer > 0;
        this.laconiaFuryTimer = 3.0;
        if (!wasActive) {
          this.addComicCallout(p.x, p.y - 36, 'MOLON LABE!', '#fde047', '#dc2626', 1.05);
        }
        this.addShockwave({
          x: p.x,
          y: p.y,
          maxRadius: 95,
          life: 0.24,
          maxLife: 0.24,
          color: '#dc2626',
          lineWidth: 6,
        });
      }

      // 300 Javelin Rain (SPARTAN_VOLLEY) + Double Volley (TWIN_BARREL)
      const volleyRank = this.stats.spartanVolleyRank;
      const shouldThrowVolley =
        (volleyRank >= 2 && this.spearThrustCount % 2 === 0) ||
        (volleyRank === 1 && this.spearThrustCount % 3 === 0);
      const javelinCount =
        (shouldThrowVolley ? (volleyRank >= 2 ? 3 : 2) : 0) + this.stats.extraProjectiles;
      if (javelinCount > 0) {
        const javDmg = Math.round(32 * this.stats.damageMult * buffDmg * elDmgMult);
        const javSpd = 840;
        const javSpread = 0.14;
        for (let k = 0; k < javelinCount; k++) {
          const off = (k - (javelinCount - 1) / 2) * javSpread;
          const ang = p.aimAngle + off;
          this.addProjectile({
            id: this.nextId++,
            x: p.x + Math.cos(ang) * 26,
            y: p.y + Math.sin(ang) * 26,
            vx: Math.cos(ang) * javSpd,
            vy: Math.sin(ang) * javSpd,
            radius: 14,
            damage: javDmg,
            fromPlayer: true,
            deflected: false,
            life: 1.05,
            maxLife: 1.05,
            color: elMeta ? elMeta.color : '#dc2626',
            trail: [],
            shape: 'JAVELIN',
            spinAngle: ang,
            hitEnemyIds: [],
            element: el ?? undefined,
          });
        }
        soundEngine.playProjectileFire();
      }

      soundEngine.playSlash(step);
      if (isFinisher) {
        this.triggerFinisherBlessings();
        if (hitCount > 0) {
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.04);
          this.addTrauma(0.24);
          const tipX = p.x + cosA * Math.min(reach * 0.85, 165);
          const tipY = p.y + sinA * Math.min(reach * 0.85, 165);
          this.addShockwave({
            x: tipX,
            y: tipY,
            maxRadius: 88,
            life: 0.22,
            maxLife: 0.22,
            color: elMeta ? elMeta.color : '#facc15',
            lineWidth: 6,
          });
          const words = ['IMPALE!', 'SPARTA!', 'PIERCE!'];
          this.addComicCallout(
            tipX,
            tipY - 24,
            words[Math.floor(Math.random() * words.length)],
            '#facc15',
            '#dc2626',
            1.02
          );
        }
      }

      if (p.ammo <= 0) {
        this.triggerReload();
      }
      return;
    }

    if (hero === 'STAFF') {
      if (p.ammo <= 0) {
        this.triggerReload();
        return;
      }
      p.ammo = Math.max(0, p.ammo - 1);

      p.attackAngle = p.aimAngle;
      p.attackDuration = (isFinisher ? 0.19 : 0.14) / atkSpd;
      p.attackTimer = p.attackDuration;
      p.attackCooldown = (isFinisher ? 0.34 : 0.24) / atkSpd;
      p.comboResetTimer = 0.92;
      p.comboStep = (step + 1) % 3;
      p.squashX = 1.18;
      p.squashY = 0.86;

      // Close-range Arcane Ward parry pulse on staff cast
      const parryRange = 78 * this.stats.attackRangeMult;
      for (const proj of this.projectiles) {
        if (proj.fromPlayer) continue;
        const d = dist(p.x, p.y, proj.x, proj.y);
        if (d <= parryRange + proj.radius) {
          const angDiff = Math.abs(normalizeAngle(Math.atan2(proj.y - p.y, proj.x - p.x) - p.aimAngle));
          if (angDiff <= Math.PI * 0.55 || d < 36) {
            proj.fromPlayer = true;
            proj.deflected = true;
            const bSpd = Math.hypot(proj.vx, proj.vy) * 1.85;
            proj.vx = Math.cos(p.aimAngle) * bSpd;
            proj.vy = Math.sin(p.aimAngle) * bSpd;
            proj.snakeBaseAngle = p.aimAngle;
            proj.snakeSpeed = bSpd;
            proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
            proj.color = '#38bdf8';
            proj.life = proj.maxLife;
            this.runStats.deflects++;
            this.incrementCombo();
            soundEngine.playDeflect();
            hapticsEngine.deflect();
            this.spawnBurst(proj.x, proj.y, 12, '#2dd4bf', 220);
            this.addComicCallout(proj.x, proj.y - 26, 'PARRY!', '#5eead4', '#7c3aed', 1.0);
            this.onProjectileDeflected(proj.x, proj.y);
          }
        }
      }

      // Pack Frenzy (CIRCE_SOUL_BOND): casting surges summon speed
      if (this.stats.circeSoulBondRank > 0) {
        this.packFrenzyTimer = 3.0;
      }

      // Find nearest enemy in front to softly guide primary Arcane Staff bolts
      let guideTarget: EnemyEntity | null = null;
      let guideDist = 560;
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const d = dist(p.x, p.y, e.x, e.y);
        if (d < guideDist) {
          const angDiff = Math.abs(normalizeAngle(Math.atan2(e.y - p.y, e.x - p.x) - p.aimAngle));
          if (angDiff <= 0.72) {
            guideDist = d;
            guideTarget = e;
          }
        }
      }

      const baseBoltCount = isFinisher ? 3 : step === 1 ? 2 : 1;
      const boltCount = baseBoltCount + this.stats.extraProjectiles;
      const spread = boltCount >= 4 ? 0.18 : 0.24;
      const baseDmg = isFinisher ? 24 : step === 1 ? 18 : 26;
      const damage = Math.round(baseDmg * this.stats.damageMult * buffDmg * elDmgMult);
      const speed = 680 * elReachMult;
      const orbLife = clamp(1.25 * this.stats.attackRangeMult * buffRange, 0.95, 1.95);
      const orbColor = elMeta ? elMeta.color : isFinisher ? '#c084fc' : '#2dd4bf';
      const pierceLeft = this.stats.circeHexRank;
      const homingTurnRate = isFinisher ? 5.2 : step === 1 ? 4.4 : 4.8;

      for (let k = 0; k < boltCount; k++) {
        const off = (k - (boltCount - 1) / 2) * spread;
        const curveDir = boltCount > 1 ? (k % 2 === 0 ? -1 : 1) : 0;
        const ang = p.aimAngle + off;
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(ang) * 24,
          y: p.y + Math.sin(ang) * 24,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          radius: isFinisher ? 11 : 9,
          damage,
          fromPlayer: true,
          deflected: false,
          life: orbLife,
          maxLife: orbLife,
          color: orbColor,
          trail: [],
          shape: 'ARCANE_ORB',
          spinAngle: ang,
          targetEnemyId: guideTarget?.id ?? null,
          homingTurnRate,
          curveDir,
          pierceLeft,
          hitEnemyIds: [],
          element: el ?? undefined,
        });
      }

      // Command Bolt + Witch's Hex Wisp Volley from active summoned familiars!
      if (this.summonedFamiliars.length > 0 && (isFinisher || this.stats.circeHexRank > 0)) {
        const wispCount = isFinisher && this.stats.circeHexRank >= 2 ? 2 : 1;
        const wispDmg = Math.round(
          15 *
            this.stats.damageMult *
            (1 + 0.25 * this.stats.circeMenagerieRank) *
            elDmgMult
        );
        for (const fam of this.summonedFamiliars) {
          const aimX = p.x + Math.cos(p.aimAngle) * 260;
          const aimY = p.y + Math.sin(p.aimAngle) * 260;
          const baseAng = guideTarget
            ? Math.atan2(guideTarget.y - fam.y, guideTarget.x - fam.x)
            : Math.atan2(aimY - fam.y, aimX - fam.x);
          for (let w = 0; w < wispCount; w++) {
            const wAng = baseAng + (w - (wispCount - 1) / 2) * 0.16;
            this.addProjectile({
              id: this.nextId++,
              x: fam.x + Math.cos(wAng) * 14,
              y: fam.y + Math.sin(wAng) * 14,
              vx: Math.cos(wAng) * 760,
              vy: Math.sin(wAng) * 760,
              radius: 7,
              damage: wispDmg,
              fromPlayer: true,
              deflected: false,
              life: 0.9,
              maxLife: 0.9,
              color: elMeta ? elMeta.glowColor : '#5eead4',
              trail: [],
              shape: 'ARCANE_ORB',
              targetEnemyId: guideTarget?.id ?? null,
              hitEnemyIds: [],
              element: el ?? undefined,
            });
          }
          this.spawnBurst(fam.x, fam.y, 4, elMeta ? elMeta.color : '#2dd4bf', 120);
        }
      }

      // 3rd Cast Finisher: Summon Spectral Hound(s) into the arena!
      if (isFinisher) {
        const maxHounds = 1 + this.stats.circeMenagerieRank * 2;
        const spawnCount = this.stats.circeMenagerieRank >= 2 ? 2 : 1;
        const spawnX = clamp(p.x + Math.cos(p.aimAngle) * 78, 90, ARENA_W - 90);
        const spawnY = clamp(p.y + Math.sin(p.aimAngle) * 78, 90, ARENA_H - 90);
        for (let s = 0; s < spawnCount; s++) {
          const curHounds = this.summonedFamiliars.filter((f) => !f.isPermanent);
          if (curHounds.length >= maxHounds) {
            // Refresh the oldest spectral hound instead of wasting the summon
            let oldest = curHounds[0];
            for (const h of curHounds) {
              if (h.life < oldest.life) oldest = h;
            }
            oldest.x = spawnX + (s - 0.5) * 22;
            oldest.y = spawnY;
            oldest.life = oldest.maxLife;
            oldest.lungeTimer = 0.18;
            this.spawnBurst(oldest.x, oldest.y, 10, elMeta ? elMeta.color : '#2dd4bf', 180);
          } else {
            const hx = clamp(spawnX + (s - (spawnCount - 1) / 2) * 28, 90, ARENA_W - 90);
            const hy = clamp(spawnY + (s - (spawnCount - 1) / 2) * 18, 90, ARENA_H - 90);
            this.summonedFamiliars.push({
              id: this.nextId++,
              kind: 'HOUND',
              isPermanent: false,
              x: hx,
              y: hy,
              vx: Math.cos(p.aimAngle) * 260,
              vy: Math.sin(p.aimAngle) * 260,
              radius: 13,
              angle: p.aimAngle,
              attackTimer: 0.1,
              lungeTimer: 0.16,
              parryCooldown: 0,
              life: 11.5,
              maxLife: 11.5,
              phase: Math.random() * Math.PI * 2,
            });
            this.addShockwave({
              x: hx,
              y: hy,
              maxRadius: 56,
              life: 0.24,
              maxLife: 0.24,
              color: elMeta ? elMeta.color : '#2dd4bf',
              lineWidth: 5,
            });
            this.spawnBurst(hx, hy, 12, elMeta ? elMeta.glowColor : '#5eead4', 200);
          }
        }
        this.addComicCallout(spawnX, spawnY - 26, 'ARISE!', '#5eead4', '#7c3aed', 0.95);
        this.triggerFinisherBlessings();
      }

      if (el) {
        this.spawnElementBurst(
          p.x + Math.cos(p.aimAngle) * 28,
          p.y + Math.sin(p.aimAngle) * 28,
          el,
          isFinisher ? 11 : 6,
          185,
          p.aimAngle,
          0.75
        );
      } else {
        this.spawnBurst(
          p.x + Math.cos(p.aimAngle) * 28,
          p.y + Math.sin(p.aimAngle) * 28,
          isFinisher ? 10 : 5,
          isFinisher ? '#c084fc' : '#2dd4bf',
          165
        );
      }
      soundEngine.playProjectileFire();
      if (p.ammo <= 0) {
        this.triggerReload();
      }
      return;
    }

    if (hero === 'SEER') {
      if (p.ammo <= 0) {
        this.triggerReload();
        return;
      }
      p.ammo = Math.max(0, p.ammo - 1);
      this.seerAttackCount++;

      const spiritLife = 8.5 + this.stats.seerAscensionRank * 4.0;
      const maxActiveSpirits = 1 + this.stats.seerPantheonRank;
      const isGodSwitch = this.seerAttackCount % 12 === 0;

      if (isGodSwitch) {
        this.seerSpiritCycleIndex = (this.seerSpiritCycleIndex + 1) % SEER_GOD_SPIRIT_CYCLE.length;
        const manifestCount = 1 + this.stats.seerPantheonRank;
        const primarySpec = SEER_GOD_SPIRIT_CYCLE[this.seerSpiritCycleIndex];
        const eruptedKinds = new Set<GodSpiritKind>();

        // Push companion spirits first and the primary cycled God last so activeSpiritKind matches the new God
        for (let s = manifestCount - 1; s >= 0; s--) {
          const spec =
            SEER_GOD_SPIRIT_CYCLE[(this.seerSpiritCycleIndex + s) % SEER_GOD_SPIRIT_CYCLE.length];
          eruptedKinds.add(spec.kind);

          const existingIdx = this.seerSpirits.findIndex((sp) => sp.kind === spec.kind);
          if (existingIdx >= 0) {
            const [existing] = this.seerSpirits.splice(existingIdx, 1);
            existing.life = spiritLife;
            existing.maxLife = spiritLife;
            existing.pulseTimer = 1.65;
            this.seerSpirits.push(existing);
          } else {
            while (this.seerSpirits.length >= maxActiveSpirits) {
              this.seerSpirits.shift();
            }
            this.seerSpirits.push({
              kind: spec.kind,
              color: spec.color,
              life: spiritLife,
              maxLife: spiritLife,
              pulseTimer: 1.65,
            });
          }

          this.triggerSeerGodPower(spec.kind, true);
        }

        if (this.stats.seerProphecyRank > 0) {
          for (const sp of this.seerSpirits) {
            if (!eruptedKinds.has(sp.kind)) {
              eruptedKinds.add(sp.kind);
              this.triggerSeerGodPower(sp.kind, false);
            }
          }
          if (this.stats.seerZeusPoseidonRank >= 1 && !eruptedKinds.has('SPIRIT_ZEUS')) {
            eruptedKinds.add('SPIRIT_ZEUS');
            this.triggerSeerGodPower('SPIRIT_ZEUS', false);
          }
          if (this.stats.seerZeusPoseidonRank >= 2 && !eruptedKinds.has('SPIRIT_POSEIDON')) {
            eruptedKinds.add('SPIRIT_POSEIDON');
            this.triggerSeerGodPower('SPIRIT_POSEIDON', false);
          }
          if (this.stats.seerAresAthenaRank >= 1 && !eruptedKinds.has('SPIRIT_ARES')) {
            eruptedKinds.add('SPIRIT_ARES');
            this.triggerSeerGodPower('SPIRIT_ARES', false);
          }
          if (this.stats.seerAresAthenaRank >= 2 && !eruptedKinds.has('SPIRIT_ATHENA')) {
            eruptedKinds.add('SPIRIT_ATHENA');
            this.triggerSeerGodPower('SPIRIT_ATHENA', false);
          }
          if (this.stats.seerHadesApolloRank >= 1 && !eruptedKinds.has('SPIRIT_APOLLO')) {
            eruptedKinds.add('SPIRIT_APOLLO');
            this.triggerSeerGodPower('SPIRIT_APOLLO', false);
          }
          if (this.stats.seerHadesApolloRank >= 2 && !eruptedKinds.has('SPIRIT_HADES')) {
            eruptedKinds.add('SPIRIT_HADES');
            this.triggerSeerGodPower('SPIRIT_HADES', false);
          }
        }

        const swapEl = this.getSeerSpiritElement(primarySpec.kind);
        this.addElemental3dFx(swapEl, p.x, p.y, 46);
        this.spawnElementBurst(p.x, p.y, swapEl, 12, 230);
        this.addComicCallout(
          p.x,
          p.y - 46,
          manifestCount > 1 ? `DIVINE VESSEL · ${primarySpec.label}` : primarySpec.label,
          '#fef08a',
          '#4f46e5',
          1.08
        );
      } else if (this.seerSpirits.length === 0) {
        const curSpec = SEER_GOD_SPIRIT_CYCLE[this.seerSpiritCycleIndex % SEER_GOD_SPIRIT_CYCLE.length];
        this.seerSpirits.push({
          kind: curSpec.kind,
          color: curSpec.color,
          life: spiritLife,
          maxLife: spiritLife,
          pulseTimer: 1.65,
        });
      } else {
        for (const sp of this.seerSpirits) {
          sp.life = Math.max(sp.life, spiritLife * 0.72);
        }
      }

      const activeSpiritKind: GodSpiritKind | null =
        this.seerSpirits.length > 0 ? this.seerSpirits[this.seerSpirits.length - 1].kind : null;

      p.attackAngle = p.aimAngle;
      p.attackDuration = (isFinisher ? 0.2 : 0.14) / atkSpd;
      p.attackTimer = p.attackDuration;
      const apolloCadence = activeSpiritKind === 'SPIRIT_APOLLO' ? 0.82 : 1.0;
      p.attackCooldown = ((isFinisher ? 0.35 : 0.25) * apolloCadence) / atkSpd;
      p.comboResetTimer = 0.96;
      p.comboStep = (step + 1) % 3;
      p.squashX = 1.18;
      p.squashY = 0.86;

      // Close-range Oracle Ward parry pulse (Athena expands into a 360° Aegis dome)
      const isAthenaOut = activeSpiritKind === 'SPIRIT_ATHENA';
      const parryRange = (isAthenaOut ? 116 : 76) * this.stats.attackRangeMult * buffRange;
      for (const proj of this.projectiles) {
        if (proj.fromPlayer) continue;
        const d = dist(p.x, p.y, proj.x, proj.y);
        if (d <= parryRange + proj.radius) {
          const angDiff = Math.abs(normalizeAngle(Math.atan2(proj.y - p.y, proj.x - p.x) - p.aimAngle));
          if (isAthenaOut || angDiff <= Math.PI * 0.55 || d < 36) {
            proj.fromPlayer = true;
            proj.deflected = true;
            const bSpd = Math.hypot(proj.vx, proj.vy) * 1.85;
            proj.vx = Math.cos(p.aimAngle) * bSpd;
            proj.vy = Math.sin(p.aimAngle) * bSpd;
            proj.snakeBaseAngle = p.aimAngle;
            proj.snakeSpeed = bSpd;
            proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
            proj.color = '#fde047';
            proj.life = proj.maxLife;
            this.runStats.deflects++;
            this.incrementCombo();
            soundEngine.playDeflect();
            hapticsEngine.deflect();
            this.spawnBurst(proj.x, proj.y, 12, '#fde047', 220);
            this.addComicCallout(proj.x, proj.y - 26, isAthenaOut ? 'AEGIS PARRY!' : 'PARRY!', '#fef08a', '#4f46e5', 1.0);
            this.onProjectileDeflected(proj.x, proj.y);
          }
        }
      }

      // Guide primary target in front arc
      let guideTarget: EnemyEntity | null = null;
      let guideDist = 560;
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const d = dist(p.x, p.y, e.x, e.y);
        if (d < guideDist) {
          const angDiff = Math.abs(normalizeAngle(Math.atan2(e.y - p.y, e.x - p.x) - p.aimAngle));
          if (angDiff <= 0.85) {
            guideDist = d;
            guideTarget = e;
          }
        }
      }

      const baseBoltCount = isFinisher ? 3 : step === 1 ? 2 : 1;
      const boltCount = baseBoltCount + this.stats.extraProjectiles;
      const baseDmg = isFinisher ? 26 : step === 1 ? 19 : 27;
      const damage = Math.round(baseDmg * this.stats.damageMult * buffDmg * elDmgMult);
      const orbLife = clamp(1.3 * this.stats.attackRangeMult * buffRange, 1.0, 2.0);
      const prophecyPierce = this.stats.seerProphecyRank;
      const homingTurnRate =
        (isFinisher ? 5.6 : step === 1 ? 4.8 : 5.1) * (this.stats.seerProphecyRank > 0 ? 2.0 : 1.0);
      const muzzleX = p.x + Math.cos(p.aimAngle) * 30;
      const muzzleY = p.y + Math.sin(p.aimAngle) * 30;

      if (activeSpiritKind === 'SPIRIT_ZEUS') {
        // ZEUS: 3D Faceted Chain-Lightning Thunderbolts + Sky-Pillar Snap Strike
        const boltColor = elMeta ? elMeta.color : '#fde047';
        const castEl = el ?? 'LIGHTNING';
        const zSpeed = 900 * elReachMult;
        const spread = boltCount >= 4 ? 0.16 : 0.21;
        for (let k = 0; k < boltCount; k++) {
          const off = (k - (boltCount - 1) / 2) * spread;
          const ang = p.aimAngle + off;
          this.addProjectile({
            id: this.nextId++,
            x: p.x + Math.cos(ang) * 24,
            y: p.y + Math.sin(ang) * 24,
            vx: Math.cos(ang) * zSpeed,
            vy: Math.sin(ang) * zSpeed,
            radius: isFinisher ? 11.5 : 10,
            damage: Math.round(damage * 1.05),
            fromPlayer: true,
            deflected: false,
            life: orbLife * 0.85,
            maxLife: orbLife * 0.85,
            color: boltColor,
            trail: [],
            shape: 'THUNDERBOLT',
            spinAngle: ang,
            pierceLeft: prophecyPierce,
            hitEnemyIds: [],
            element: castEl,
            is3dFx: true,
          });
        }
        if (guideTarget && guideDist <= 260) {
          this.addLightningArc({
            x1: p.x + Math.cos(p.aimAngle) * 18,
            y1: p.y + Math.sin(p.aimAngle) * 18,
            x2: guideTarget.x,
            y2: guideTarget.y,
            life: 0.18,
            maxLife: 0.18,
          });
          this.addElemental3dFx('LIGHTNING', guideTarget.x, guideTarget.y, isFinisher ? 42 : 30);
          this.spawnElementBurst(guideTarget.x, guideTarget.y, 'LIGHTNING', 8, 210);
          this.damageEnemy(
            guideTarget,
            Math.round(damage * 0.55),
            Math.cos(p.aimAngle) * 90,
            Math.sin(p.aimAngle) * 90,
            false,
            false,
            castEl,
            'LIGHTNING'
          );
        }
        this.addElemental3dFx('LIGHTNING', muzzleX, muzzleY, isFinisher ? 34 : 24);
        this.spawnElementBurst(muzzleX, muzzleY, 'LIGHTNING', isFinisher ? 12 : 8, 215, p.aimAngle, 0.75);
        soundEngine.playChainLightning();
      } else if (activeSpiritKind === 'SPIRIT_POSEIDON') {
        // POSEIDON: 3D Cresting Tidal Surge Wave + Helical Aqua Tridents
        const tridentColor = elMeta ? elMeta.color : '#22d3ee';
        const castEl = el ?? 'WATER';
        const waveRange = 122 * this.stats.attackRangeMult * buffRange;
        this.addSlashArc({
          x: p.x,
          y: p.y,
          angle: p.aimAngle,
          arc: Math.PI * 0.9,
          radius: waveRange,
          life: 0.22,
          maxLife: 0.22,
          flip: step % 2 === 1,
          color: tridentColor,
          isHeavy: isFinisher,
          weaponStyle: 'SEER',
          element: 'WATER',
          is3dFx: true,
        });
        this.collectNearbyEnemies(p.x, p.y, waveRange + 46, this.scratchEnemies);
        for (let ei = 0; ei < this.scratchEnemies.length; ei++) {
          const e = this.scratchEnemies[ei];
          if (e.hp <= 0) continue;
          const d = dist(p.x, p.y, e.x, e.y);
          if (d <= waveRange + e.radius) {
            const angDiff = Math.abs(normalizeAngle(Math.atan2(e.y - p.y, e.x - p.x) - p.aimAngle));
            if (angDiff <= Math.PI * 0.52 || d < 42) {
              const kbAng = Math.atan2(e.y - p.y, e.x - p.x);
              e.soakTimer = Math.max(e.soakTimer, 2.8);
              this.addElemental3dFx('WATER', e.x, e.y, isFinisher ? 36 : 26);
              this.damageEnemy(
                e,
                Math.round(damage * 0.72),
                Math.cos(kbAng) * 260,
                Math.sin(kbAng) * 260,
                isFinisher,
                false,
                castEl,
                'WATER'
              );
            }
          }
        }
        const pSpeed = 790 * elReachMult;
        const spread = boltCount >= 4 ? 0.18 : 0.23;
        for (let k = 0; k < boltCount; k++) {
          const off = (k - (boltCount - 1) / 2) * spread;
          const ang = p.aimAngle + off;
          this.addProjectile({
            id: this.nextId++,
            x: p.x + Math.cos(ang) * 26,
            y: p.y + Math.sin(ang) * 26,
            vx: Math.cos(ang) * pSpeed,
            vy: Math.sin(ang) * pSpeed,
            radius: isFinisher ? 12 : 10.5,
            damage,
            fromPlayer: true,
            deflected: false,
            life: orbLife * 0.9,
            maxLife: orbLife * 0.9,
            color: tridentColor,
            trail: [],
            shape: 'TRIDENT',
            spinAngle: ang,
            pierceLeft: 2 + prophecyPierce,
            hitEnemyIds: [],
            element: castEl,
            is3dFx: true,
          });
        }
        this.addElemental3dFx('WATER', muzzleX, muzzleY, isFinisher ? 36 : 26);
        this.spawnElementBurst(muzzleX, muzzleY, 'WATER', isFinisher ? 14 : 9, 220, p.aimAngle, 0.95);
        soundEngine.playSlash(step);
      } else if (activeSpiritKind === 'SPIRIT_ARES') {
        // ARES: 3D Magma-Spire War Cleave + Bevelled Crimson Fire Crescents
        const warColor = elMeta ? elMeta.color : '#ef4444';
        const castEl = el ?? 'FIRE';
        const cleaveRange = (isFinisher ? 156 : 138) * this.stats.attackRangeMult * buffRange;
        this.addSlashArc({
          x: p.x,
          y: p.y,
          angle: p.aimAngle,
          arc: Math.PI * (isFinisher ? 1.2 : 0.96),
          radius: cleaveRange,
          life: 0.24,
          maxLife: 0.24,
          flip: step % 2 === 1,
          color: warColor,
          isHeavy: true,
          weaponStyle: 'SEER',
          element: 'FIRE',
          is3dFx: true,
        });
        this.collectNearbyEnemies(p.x, p.y, cleaveRange + 48, this.scratchEnemies);
        for (let ei = 0; ei < this.scratchEnemies.length; ei++) {
          const e = this.scratchEnemies[ei];
          if (e.hp <= 0) continue;
          const d = dist(p.x, p.y, e.x, e.y);
          if (d <= cleaveRange + e.radius) {
            const angDiff = Math.abs(normalizeAngle(Math.atan2(e.y - p.y, e.x - p.x) - p.aimAngle));
            if (angDiff <= Math.PI * 0.62 || d < 48) {
              const kbAng = Math.atan2(e.y - p.y, e.x - p.x);
              this.addElemental3dFx('FIRE', e.x, e.y, isFinisher ? 38 : 28);
              this.damageEnemy(
                e,
                Math.round(damage * 1.15),
                Math.cos(kbAng) * 290,
                Math.sin(kbAng) * 290,
                true,
                true,
                castEl,
                'FIRE'
              );
            }
          }
        }
        const crescentCount = Math.max(1, boltCount - (boltCount > 2 ? 1 : 0));
        const spread = 0.28;
        const cSpeed = 760 * elReachMult;
        for (let k = 0; k < crescentCount; k++) {
          const off = (k - (crescentCount - 1) / 2) * spread;
          const ang = p.aimAngle + off;
          this.addProjectile({
            id: this.nextId++,
            x: p.x + Math.cos(ang) * 26,
            y: p.y + Math.sin(ang) * 26,
            vx: Math.cos(ang) * cSpeed,
            vy: Math.sin(ang) * cSpeed,
            radius: 17,
            damage: Math.round(damage * 0.95),
            fromPlayer: true,
            deflected: false,
            life: orbLife * 0.72,
            maxLife: orbLife * 0.72,
            color: warColor,
            trail: [],
            shape: 'CRESCENT',
            spinAngle: ang,
            pierceLeft: 2 + prophecyPierce,
            hitEnemyIds: [],
            element: castEl,
            is3dFx: true,
          });
        }
        this.addElemental3dFx('FIRE', muzzleX, muzzleY, isFinisher ? 38 : 28);
        this.spawnElementBurst(muzzleX, muzzleY, 'FIRE', isFinisher ? 14 : 9, 225, p.aimAngle, 0.85);
        soundEngine.playSlash(2);
      } else if (activeSpiritKind === 'SPIRIT_ATHENA') {
        // ATHENA: 3D Faceted Crystal-Aegis Shield + Frost-Gold Javelins
        const aegisColor = elMeta ? elMeta.color : '#facc15';
        const castEl = el ?? 'ICE';
        const shieldSpeed = 820 * elReachMult;
        this.addShockwave({
          x: p.x,
          y: p.y,
          maxRadius: parryRange,
          life: 0.2,
          maxLife: 0.2,
          color: '#facc15',
          lineWidth: 4.5,
        });
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(p.aimAngle) * 26,
          y: p.y + Math.sin(p.aimAngle) * 26,
          vx: Math.cos(p.aimAngle) * shieldSpeed,
          vy: Math.sin(p.aimAngle) * shieldSpeed,
          radius: 13.5,
          damage: Math.round(damage * 1.12),
          fromPlayer: true,
          deflected: false,
          life: orbLife * 1.05,
          maxLife: orbLife * 1.05,
          color: aegisColor,
          trail: [],
          shape: 'SHIELD',
          spinAngle: p.aimAngle,
          ricochetsLeft: 3 + prophecyPierce,
          element: castEl,
          is3dFx: true,
        });
        const javCount = Math.max(0, boltCount - 1);
        for (let k = 0; k < javCount; k++) {
          const sideOff = (k % 2 === 0 ? -1 : 1) * (0.2 + Math.floor(k / 2) * 0.14);
          const ang = p.aimAngle + sideOff;
          this.addProjectile({
            id: this.nextId++,
            x: p.x + Math.cos(ang) * 24,
            y: p.y + Math.sin(ang) * 24,
            vx: Math.cos(ang) * 860 * elReachMult,
            vy: Math.sin(ang) * 860 * elReachMult,
            radius: 9.5,
            damage: Math.round(damage * 0.85),
            fromPlayer: true,
            deflected: false,
            life: orbLife * 0.85,
            maxLife: orbLife * 0.85,
            color: aegisColor,
            trail: [],
            shape: 'JAVELIN',
            spinAngle: ang,
            pierceLeft: 1 + prophecyPierce,
            hitEnemyIds: [],
            element: castEl,
            is3dFx: true,
          });
        }
        this.addElemental3dFx('ICE', muzzleX, muzzleY, isFinisher ? 38 : 28);
        this.spawnElementBurst(muzzleX, muzzleY, 'ICE', isFinisher ? 12 : 7, 200, p.aimAngle, 0.85);
        soundEngine.playShieldClang();
      } else if (activeSpiritKind === 'SPIRIT_APOLLO') {
        // APOLLO: 3D Blazing Solar Arrow Volley + Radiant Fire Bursts
        const sunColor = elMeta ? elMeta.color : '#fbbf24';
        const castEl = el ?? 'FIRE';
        const arrowCount = boltCount + 1;
        const spread = arrowCount >= 5 ? 0.12 : 0.15;
        const aSpeed = 980 * elReachMult;
        for (let k = 0; k < arrowCount; k++) {
          const off = (k - (arrowCount - 1) / 2) * spread;
          const ang = p.aimAngle + off;
          this.addProjectile({
            id: this.nextId++,
            x: p.x + Math.cos(ang) * 26,
            y: p.y + Math.sin(ang) * 26,
            vx: Math.cos(ang) * aSpeed,
            vy: Math.sin(ang) * aSpeed,
            radius: isFinisher ? 10 : 8.5,
            damage: Math.round(damage * 0.86),
            fromPlayer: true,
            deflected: false,
            life: orbLife * 0.9,
            maxLife: orbLife * 0.9,
            color: sunColor,
            trail: [],
            shape: 'ARROW',
            spinAngle: ang,
            pierceLeft: 2 + prophecyPierce,
            hitEnemyIds: [],
            element: castEl,
            is3dFx: true,
          });
        }
        this.addElemental3dFx('FIRE', muzzleX, muzzleY, isFinisher ? 36 : 26);
        this.spawnElementBurst(muzzleX, muzzleY, 'FIRE', isFinisher ? 14 : 8, 215, p.aimAngle, 0.65);
        soundEngine.playProjectileFire();
      } else if (activeSpiritKind === 'SPIRIT_HADES') {
        // HADES: 3D Soul-Reap Venom Crescent + Levitating 3D Spectral Soul Wisps
        const hadesColor = elMeta ? elMeta.color : '#c084fc';
        const castEl = el ?? 'VENOM';
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(p.aimAngle) * 26,
          y: p.y + Math.sin(p.aimAngle) * 26,
          vx: Math.cos(p.aimAngle) * 720 * elReachMult,
          vy: Math.sin(p.aimAngle) * 720 * elReachMult,
          radius: 17.5,
          damage: Math.round(damage * 1.05),
          fromPlayer: true,
          deflected: false,
          life: orbLife * 0.85,
          maxLife: orbLife * 0.85,
          color: hadesColor,
          trail: [],
          shape: 'CRESCENT',
          spinAngle: p.aimAngle,
          pierceLeft: 4 + prophecyPierce,
          hitEnemyIds: [],
          element: castEl,
          is3dFx: true,
        });
        const wispCount = Math.max(1, boltCount);
        const wispSpread = 0.32;
        for (let k = 0; k < wispCount; k++) {
          const off = (k - (wispCount - 1) / 2) * wispSpread;
          const curveDir = wispCount > 1 ? (k % 2 === 0 ? -1 : 1) : 0;
          const ang = p.aimAngle + off;
          this.addProjectile({
            id: this.nextId++,
            x: p.x + Math.cos(ang) * 22,
            y: p.y + Math.sin(ang) * 22,
            vx: Math.cos(ang) * 660 * elReachMult,
            vy: Math.sin(ang) * 660 * elReachMult,
            radius: 9.5,
            damage: Math.round(damage * 0.65),
            fromPlayer: true,
            deflected: false,
            life: orbLife * 1.15,
            maxLife: orbLife * 1.15,
            color: '#a855f7',
            trail: [],
            shape: 'GOD_SPIRIT',
            spinAngle: ang,
            targetEnemyId: guideTarget?.id ?? null,
            homingTurnRate: homingTurnRate * 1.35,
            curveDir,
            pierceLeft: 1 + prophecyPierce,
            hitEnemyIds: [],
            element: castEl,
            is3dFx: true,
          });
        }
        this.addElemental3dFx('VENOM', muzzleX, muzzleY, isFinisher ? 38 : 28);
        this.spawnElementBurst(muzzleX, muzzleY, 'VENOM', isFinisher ? 14 : 8, 205, p.aimAngle, 0.9);
        soundEngine.playProjectileFire();
      } else {
        // Fallback: 3D Astral Prophecy Bolts
        const spread = boltCount >= 4 ? 0.18 : 0.24;
        const speed = 700 * elReachMult;
        const orbColor = elMeta ? elMeta.color : isFinisher ? '#fde047' : '#818cf8';
        const castEl = el ?? 'LIGHTNING';

        for (let k = 0; k < boltCount; k++) {
          const off = (k - (boltCount - 1) / 2) * spread;
          const curveDir = boltCount > 1 ? (k % 2 === 0 ? -1 : 1) : 0;
          const ang = p.aimAngle + off;
          this.addProjectile({
            id: this.nextId++,
            x: p.x + Math.cos(ang) * 24,
            y: p.y + Math.sin(ang) * 24,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            radius: isFinisher ? 11.5 : 9.5,
            damage,
            fromPlayer: true,
            deflected: false,
            life: orbLife,
            maxLife: orbLife,
            color: orbColor,
            trail: [],
            shape: 'GOD_SPIRIT',
            spinAngle: ang,
            targetEnemyId: guideTarget?.id ?? null,
            homingTurnRate,
            curveDir,
            pierceLeft: prophecyPierce,
            hitEnemyIds: [],
            element: el ?? undefined,
            is3dFx: true,
          });
        }

        this.addElemental3dFx(castEl, muzzleX, muzzleY, isFinisher ? 34 : 24);
        this.spawnElementBurst(muzzleX, muzzleY, castEl, isFinisher ? 12 : 7, 195, p.aimAngle, 0.75);
        soundEngine.playProjectileFire();
      }

      // 3rd Cast Finisher: Empower current God & Delphic Prophecy echoes (God rotation happens every 12 attacks)
      if (isFinisher) {
        if (!isGodSwitch && activeSpiritKind) {
          this.triggerSeerGodPower(activeSpiritKind, false);
          if (this.stats.seerProphecyRank > 0) {
            const eruptedKinds = new Set<GodSpiritKind>([activeSpiritKind]);
            for (const sp of this.seerSpirits) {
              if (!eruptedKinds.has(sp.kind)) {
                eruptedKinds.add(sp.kind);
                this.triggerSeerGodPower(sp.kind, false);
              }
            }
            if (this.stats.seerZeusPoseidonRank >= 1 && !eruptedKinds.has('SPIRIT_ZEUS')) {
              eruptedKinds.add('SPIRIT_ZEUS');
              this.triggerSeerGodPower('SPIRIT_ZEUS', false);
            }
            if (this.stats.seerZeusPoseidonRank >= 2 && !eruptedKinds.has('SPIRIT_POSEIDON')) {
              eruptedKinds.add('SPIRIT_POSEIDON');
              this.triggerSeerGodPower('SPIRIT_POSEIDON', false);
            }
            if (this.stats.seerAresAthenaRank >= 1 && !eruptedKinds.has('SPIRIT_ARES')) {
              eruptedKinds.add('SPIRIT_ARES');
              this.triggerSeerGodPower('SPIRIT_ARES', false);
            }
            if (this.stats.seerAresAthenaRank >= 2 && !eruptedKinds.has('SPIRIT_ATHENA')) {
              eruptedKinds.add('SPIRIT_ATHENA');
              this.triggerSeerGodPower('SPIRIT_ATHENA', false);
            }
            if (this.stats.seerHadesApolloRank >= 1 && !eruptedKinds.has('SPIRIT_APOLLO')) {
              eruptedKinds.add('SPIRIT_APOLLO');
              this.triggerSeerGodPower('SPIRIT_APOLLO', false);
            }
            if (this.stats.seerHadesApolloRank >= 2 && !eruptedKinds.has('SPIRIT_HADES')) {
              eruptedKinds.add('SPIRIT_HADES');
              this.triggerSeerGodPower('SPIRIT_HADES', false);
            }
          }
        }
        this.triggerFinisherBlessings();
      }

      if (p.ammo <= 0) {
        this.triggerReload();
      }
      return;
    }

    if (hero === 'WHIP') {
      if (p.ammo <= 0) {
        this.triggerReload();
        return;
      }
      p.ammo = Math.max(0, p.ammo - 1);

      p.attackAngle = p.aimAngle;
      p.attackDuration = (isFinisher ? 0.2 : 0.13) / atkSpd;
      p.attackTimer = p.attackDuration;
      p.attackCooldown = (isFinisher ? 0.34 : 0.22) / atkSpd;
      p.comboResetTimer = 0.88;
      p.comboStep = (step + 1) % 3;

      const stepLunge = isFinisher ? 115 : 52;
      p.vx += Math.cos(p.aimAngle) * stepLunge;
      p.vy += Math.sin(p.aimAngle) * stepLunge;
      p.squashX = 1.22;
      p.squashY = 0.83;

      const twinRank = this.stats.whipTwinLashRank;
      const tipRank = this.stats.whipTipCrackRank;
      const coilRank = this.stats.whipSerpentCoilRank;
      const chainRank = this.stats.whipChainLightningRank;
      const chimeraRank = this.stats.whipChimeraFuryRank;

      const reach =
        (isFinisher ? 265 : 225) *
        this.stats.attackRangeMult *
        buffRange *
        elReachMult *
        (1 + 0.16 * twinRank);
      const lashHalfWidth = (isFinisher ? 34 : 26) * (1 + 0.12 * chainRank);
      const tipStartFrac = 0.64 - 0.1 * tipRank;
      const tipBonusRadius = (isFinisher ? 44 : 34) * (1 + 0.3 * tipRank);
      const tipCritMult = tipRank >= 2 ? 2.1 : tipRank === 1 ? 1.75 : 1.45;
      const baseDmg = isFinisher ? 38 : step === 1 ? 26 : 24;
      const lashDamage = Math.round(baseDmg * this.stats.damageMult * buffDmg * elDmgMult);

      const lashAngles: number[] =
        twinRank >= 2 && isFinisher
          ? [p.aimAngle - 0.36, p.aimAngle, p.aimAngle + 0.36]
          : twinRank >= 1
          ? [p.aimAngle - 0.26, p.aimAngle + 0.26]
          : [p.aimAngle];
      if (this.stats.extraProjectiles > 0) {
        for (let ex = 0; ex < this.stats.extraProjectiles; ex++) {
          const side = ex % 2 === 0 ? 1 : -1;
          lashAngles.push(p.aimAngle + side * (0.42 + Math.floor(ex / 2) * 0.16));
        }
      }

      const lashColor = elMeta ? elMeta.color : isFinisher ? '#facc15' : '#f59e0b';
      const parryHalfWidth = lashHalfWidth + 16 + chainRank * 18;
      const hitEnemyIds = new Set<number>();
      let hitCount = 0;
      let tipCritCount = 0;
      let firstTipX = p.x + Math.cos(p.aimAngle) * reach;
      let firstTipY = p.y + Math.sin(p.aimAngle) * reach;

      const lashSnap = this.borrowEnemySnap();
      try {
        for (let li = 0; li < lashAngles.length; li++) {
          const ang = lashAngles[li];
          const cosA = Math.cos(ang);
          const sinA = Math.sin(ang);
          const tipX = p.x + cosA * reach;
          const tipY = p.y + sinA * reach;
          if (li === 0) {
            firstTipX = tipX;
            firstTipY = tipY;
          }

          this.addSlashArc({
            x: p.x,
            y: p.y,
            angle: ang,
            arc: 0.5,
            radius: reach,
            life: isFinisher ? 0.2 : 0.16,
            maxLife: isFinisher ? 0.2 : 0.16,
            flip: (step + li) % 2 === 1,
            color: lashColor,
            isHeavy: isFinisher,
            isWhip: true,
            whipWidth: lashHalfWidth * 2,
            weaponStyle: 'WHIP',
            element: el ?? undefined,
            is3dFx: el !== null || coilRank > 0 || chimeraRank > 0 || chainRank > 0,
          });

          if (el) {
            this.spawnElementBurst(tipX, tipY, el, isFinisher ? 10 : 6, 210, ang, 0.85);
          } else {
            this.spawnBurst(tipX, tipY, isFinisher ? 11 : 6, isFinisher ? '#fef08a' : '#f59e0b', 195);
          }

          if (isFinisher || tipRank > 0) {
            this.addShockwave({
              x: tipX,
              y: tipY,
              maxRadius: tipBonusRadius * (isFinisher ? 1.45 : 1.15),
              life: 0.2,
              maxLife: 0.2,
              color: elMeta ? elMeta.glowColor : '#fef08a',
              lineWidth: isFinisher || tipRank >= 2 ? 6 : 4,
            });
          }

          // Deflect enemy projectiles along the whip lash & tip sweetspot
          for (const proj of this.projectiles) {
            if (proj.fromPlayer) continue;
            const dx = proj.x - p.x;
            const dy = proj.y - p.y;
            const along = dx * cosA + dy * sinA;
            const perp = Math.abs(-dx * sinA + dy * cosA);
            const tipDist = Math.hypot(proj.x - tipX, proj.y - tipY);
            const inCord = along >= -10 && along <= reach + proj.radius && perp <= parryHalfWidth + proj.radius;
            const inTip = tipDist <= tipBonusRadius + proj.radius;
            if (inCord || inTip) {
              proj.fromPlayer = true;
              proj.deflected = true;
              const speed = Math.hypot(proj.vx, proj.vy) * 1.9;
              proj.vx = cosA * speed;
              proj.vy = sinA * speed;
              proj.snakeBaseAngle = ang;
              proj.snakeSpeed = speed;
              proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
              proj.color = '#38bdf8';
              proj.life = proj.maxLife;
              this.runStats.deflects++;
              this.incrementCombo();
              soundEngine.playDeflect();
              hapticsEngine.deflect();
              this.spawnBurst(proj.x, proj.y, 12, '#38bdf8', 220);
              this.addComicCallout(proj.x, proj.y - 26, 'PARRY!', '#38bdf8', '#fef08a', 1.05);
              this.onProjectileDeflected(proj.x, proj.y);
              this.hitstopTimer = Math.max(this.hitstopTimer, 0.025);
            }
          }

          // Strike enemies along whip lash & tip sweetspot
          for (const e of lashSnap) {
            if (e.hp <= 0 || hitEnemyIds.has(e.id)) continue;
            const dx = e.x - p.x;
            const dy = e.y - p.y;
            const along = dx * cosA + dy * sinA;
            const perp = Math.abs(-dx * sinA + dy * cosA);
            const d = Math.hypot(dx, dy);
            const tipDist = Math.hypot(e.x - tipX, e.y - tipY);
            const inCord =
              along >= -10 &&
              along <= reach + e.radius &&
              perp <= lashHalfWidth + e.radius;
            const inTip = tipDist <= tipBonusRadius + e.radius;
            if (!inCord && !inTip && d >= p.radius + e.radius + 10) continue;

            hitEnemyIds.add(e.id);
            hitCount++;
            const isSweetspot = inTip || along >= reach * tipStartFrac;
            if (isSweetspot) tipCritCount++;

            const dealtDmg = isSweetspot ? Math.round(lashDamage * tipCritMult) : lashDamage;

            // Serpent Coil: pull outer enemies inward toward sweetspot & apply chill/stun
            let kbX = cosA * (isFinisher ? 220 : 120);
            let kbY = sinA * (isFinisher ? 220 : 120);
            if (coilRank > 0) {
              const pullTgtX = p.x + cosA * Math.min(reach * 0.72, 160);
              const pullTgtY = p.y + sinA * Math.min(reach * 0.72, 160);
              const pdx = pullTgtX - e.x;
              const pdy = pullTgtY - e.y;
              const pd = Math.hypot(pdx, pdy) || 1;
              kbX = (pdx / pd) * (240 + coilRank * 90);
              kbY = (pdy / pd) * (240 + coilRank * 90);
              e.chillTimer = Math.max(e.chillTimer, 2.4 + coilRank * 0.6);
              if (isSweetspot) {
                this.addElemental3dFx('ICE', e.x, e.y, 30);
              }
              if (coilRank >= 2 && isFinisher && !e.isBoss) {
                e.state = 'STAGGERED';
                e.stateTimer = Math.max(e.stateTimer, 0.65);
              }
            }

            if (chimeraRank > 0 && isSweetspot) {
              e.burnTimer = Math.max(e.burnTimer, 2.6 + chimeraRank * 0.6);
              this.addElemental3dFx('FIRE', e.x, e.y, 32);
            }

            this.damageEnemy(
              e,
              dealtDmg,
              kbX,
              kbY,
              isSweetspot || isFinisher,
              false,
              el ?? undefined
            );
          }

          // Aether Cord (WHIP_CHAIN_LIGHTNING): tip arcs chain lightning to nearby enemies
          if (chainRank > 0) {
            const boltDmg = Math.round(lashDamage * (0.48 + 0.16 * chainRank));
            this.triggerStormStrike(tipX, tipY, boltDmg, chainRank * 2, 230 + chainRank * 40);
          }
        }
      } finally {
        this.releaseEnemySnap();
      }

      if (chimeraRank > 0 && tipCritCount > 0) {
        this.whipFuryStacks = Math.min(4, this.whipFuryStacks + 1);
        this.whipFuryTimer = 3.2;
      }

      soundEngine.playWhipCrack(isFinisher);

      if (tipCritCount > 0 && (isFinisher || tipRank > 0)) {
        this.addComicCallout(
          firstTipX,
          firstTipY - 24,
          isFinisher ? 'SONIC CRACK!' : 'CRACK!',
          '#fef08a',
          '#b45309',
          isFinisher ? 1.08 : 0.94
        );
      }

      if (isFinisher) {
        this.triggerFinisherBlessings();
        if (hitCount > 0) {
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.035);
          this.addTrauma(0.22);
        }
      }

      if (p.ammo <= 0) {
        this.triggerReload();
      }
      return;
    }

    if (hero === 'SHIFTER') {
      if (p.ammo <= 0) {
        p.reloadDuration = Math.max(0.24, this.getHeroAmmoConfig().reloadDuration / this.stats.reloadSpeedMult);
        p.reloadTimer = p.reloadDuration;
        p.isReloading = true;
        this.emitHudSnapshot();
        return;
      }
      p.ammo = Math.max(0, p.ammo - 1);

      p.attackAngle = p.aimAngle;
      p.attackDuration = (isFinisher ? 0.19 : 0.13) / atkSpd;
      p.attackTimer = p.attackDuration;
      p.attackCooldown = (isFinisher ? 0.31 : 0.2) / atkSpd;
      p.comboResetTimer = 0.85;
      p.comboStep = (step + 1) % 3;
      p.squashX = 1.24;
      p.squashY = 0.82;

      this.executeBeastFormAttack(
        this.shifterForm,
        false,
        buffDmg,
        buffRange,
        el,
        elMeta,
        elDmgMult,
        elReachMult,
        step,
        isFinisher
      );

      // Chimeric Spirit (SHIFTER_CHIMERA_ECHO): Echo previous beast form strike(s)
      const echoRank = this.stats.shifterChimeraEchoRank;
      if (echoRank > 0 && this.shifterPrevForms.length > 0) {
        const echoCount = echoRank >= 2 ? Math.min(2, this.shifterPrevForms.length) : 1;
        const echoDmgScale = echoRank >= 2 ? 0.75 : 0.55;
        for (let ei = 0; ei < echoCount; ei++) {
          this.executeBeastFormAttack(
            this.shifterPrevForms[ei],
            true,
            buffDmg * echoDmgScale,
            buffRange,
            el,
            elMeta,
            elDmgMult,
            elReachMult,
            step,
            isFinisher
          );
        }
      }

      if (isFinisher) {
        this.triggerFinisherBlessings();
      }

      if (p.ammo <= 0) {
        p.reloadDuration = Math.max(0.24, this.getHeroAmmoConfig().reloadDuration / this.stats.reloadSpeedMult);
        p.reloadTimer = p.reloadDuration;
        p.isReloading = true;
        this.emitHudSnapshot();
      }
      return;
    }

    if (hero === 'GAUNTLETS') {
      if (p.ammo <= 0) {
        this.triggerReload();
        return;
      }
      p.ammo = Math.max(0, p.ammo - 1);

      p.attackAngle = p.aimAngle;
      p.attackDuration = (isFinisher ? 0.22 : 0.14) / atkSpd;
      p.attackTimer = p.attackDuration;
      p.attackCooldown = (isFinisher ? 0.36 : 0.21) / atkSpd;
      p.comboResetTimer = 0.85;
      p.comboStep = (step + 1) % 3;

      const lunge = isFinisher ? 260 : step === 1 ? 155 : 135;
      p.vx += Math.cos(p.aimAngle) * lunge;
      p.vy += Math.sin(p.aimAngle) * lunge;
      p.squashX = isFinisher ? 1.28 : 1.18;
      p.squashY = isFinisher ? 0.78 : 0.86;

      const mightMult = 1 + 0.22 * this.stats.heraclesMightRank;
      const kbBoost = 1 + 0.35 * this.stats.heraclesMightRank;
      const earthshakerRank = this.stats.heraclesEarthshakerRank;
      const earthshakerWidthMult =
        isFinisher && earthshakerRank > 0 ? (earthshakerRank >= 2 ? 1.55 : 1.3) : 1;

      const range =
        (isFinisher ? 114 : 88) *
        this.stats.attackRangeMult *
        buffRange *
        elReachMult *
        earthshakerWidthMult;
      const arc = isFinisher ? Math.PI * 0.92 : Math.PI * 0.68;
      const baseDmg = isFinisher ? 52 : step === 1 ? 32 : 28;
      const damage = Math.round(baseDmg * this.stats.damageMult * buffDmg * elDmgMult * mightMult);

      this.addSlashArc({
        x: p.x,
        y: p.y,
        angle: p.aimAngle,
        arc,
        radius: range,
        life: isFinisher ? 0.2 : 0.14,
        maxLife: isFinisher ? 0.2 : 0.14,
        flip: step === 1,
        color: elMeta ? elMeta.color : isFinisher ? '#f59e0b' : '#fbbf24',
        isHeavy: isFinisher,
        weaponStyle: 'GAUNTLETS',
        element: el ?? undefined,
      });

      const impactX = p.x + Math.cos(p.aimAngle) * (range * 0.62);
      const impactY = p.y + Math.sin(p.aimAngle) * (range * 0.62);

      if (isFinisher) {
        const craterR = range * 1.12;
        this.addShockwave({
          x: impactX,
          y: impactY,
          maxRadius: craterR,
          life: 0.26,
          maxLife: 0.26,
          color: elMeta ? elMeta.color : '#f59e0b',
          lineWidth: 7,
        });
        this.addElementalFx({
          kind: 'EARTH_CRACK',
          x: impactX,
          y: impactY,
          angle: p.aimAngle,
          radius: craterR * 0.85,
          life: 0.55,
          maxLife: 0.55,
          color: elMeta ? elMeta.color : '#d97706',
        });
        this.spawnShapeBurst(
          impactX,
          impactY,
          'ROCK',
          earthshakerRank > 0 ? 12 : 8,
          ['#d97706', '#f59e0b', '#a8a29e', '#fef08a'],
          260,
          1.1
        );
      }

      if (el) {
        this.spawnElementBurst(
          impactX,
          impactY,
          el,
          isFinisher ? 14 : 7,
          225,
          p.aimAngle,
          arc * 0.8
        );
      }

      soundEngine.playGauntletPunch(isFinisher);

      // Deflect projectiles in punch arc
      const parryRadius = range * (1 + 0.35 * this.stats.parryOverdriveRank) + 12;
      const parryHalfArc =
        this.stats.parryOverdriveRank >= 2
          ? Math.PI
          : this.stats.parryOverdriveRank === 1
          ? Math.PI * 0.85
          : arc * 0.62;
      for (const proj of this.projectiles) {
        if (proj.fromPlayer) continue;
        const d = dist(p.x, p.y, proj.x, proj.y);
        if (d <= parryRadius + proj.radius) {
          const angDiff = Math.abs(normalizeAngle(Math.atan2(proj.y - p.y, proj.x - p.x) - p.aimAngle));
          if (angDiff <= parryHalfArc || d < 38) {
            proj.fromPlayer = true;
            proj.deflected = true;
            const speed = Math.hypot(proj.vx, proj.vy) * 1.9;
            proj.vx = Math.cos(p.aimAngle) * speed;
            proj.vy = Math.sin(p.aimAngle) * speed;
            proj.snakeBaseAngle = p.aimAngle;
            proj.snakeSpeed = speed;
            proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
            proj.color = '#f59e0b';
            proj.life = proj.maxLife;
            this.runStats.deflects++;
            this.incrementCombo();
            soundEngine.playDeflect();
            hapticsEngine.deflect();
            this.spawnBurst(proj.x, proj.y, 12, '#fbbf24', 220);
            this.addComicCallout(proj.x, proj.y - 26, 'SMASH PARRY!', '#fbbf24', '#b45309', 1.05);
            this.onProjectileDeflected(proj.x, proj.y);
            this.hitstopTimer = Math.max(this.hitstopTimer, 0.03);
          }
        }
      }

      let hitAny = false;
      const punchSnap = this.borrowEnemySnap();
      try {
        for (const e of punchSnap) {
          if (e.hp <= 0) continue;
          const d = dist(p.x, p.y, e.x, e.y);
          const inCrater = isFinisher && dist(impactX, impactY, e.x, e.y) <= range * 0.85 + e.radius;
          if (d <= range + e.radius || inCrater) {
            const angleToEnemy = Math.atan2(e.y - p.y, e.x - p.x);
            const angDiff = Math.abs(normalizeAngle(angleToEnemy - p.aimAngle));
            if (inCrater || angDiff <= arc * 0.56 || d < p.radius + e.radius + 16) {
              hitAny = true;
              const baseKb = isFinisher ? 440 * this.stats.finisherKnockbackMult : 230;
              const knockback = baseKb * kbBoost;
              if (isFinisher && earthshakerRank > 0 && !e.isBoss) {
                e.state = 'STAGGERED';
                e.stateTimer = Math.max(e.stateTimer, 0.75 + earthshakerRank * 0.35);
                e.telegraphKind = 'NONE';
              }
              this.damageEnemy(
                e,
                damage,
                Math.cos(angleToEnemy) * knockback,
                Math.sin(angleToEnemy) * knockback,
                isFinisher,
                false,
                el ?? undefined
              );
            }
          }
        }
      } finally {
        this.releaseEnemySnap();
      }

      if (isFinisher) {
        this.triggerFinisherBlessings();
        if (hitAny) {
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
          this.addTrauma(0.28);
          const words = ['SMASH!', 'CRUSH!', 'KRAKOOM!'];
          this.addComicCallout(
            impactX,
            impactY - 26,
            words[Math.floor(Math.random() * words.length)],
            '#fef08a',
            '#b45309',
            1.1
          );
        }
      }

      if (p.ammo <= 0) {
        this.triggerReload();
      }
      return;
    }

    if (hero === 'LYRE') {
      if (p.ammo <= 0) {
        this.triggerReload();
        return;
      }
      p.ammo = Math.max(0, p.ammo - 1);

      p.attackAngle = p.aimAngle;
      p.attackDuration = (isFinisher ? 0.2 : 0.14) / atkSpd;
      p.attackTimer = p.attackDuration;
      p.attackCooldown = (isFinisher ? 0.34 : 0.23) / atkSpd;
      p.comboResetTimer = 0.95;
      p.comboStep = (step + 1) % 3;
      p.squashX = 1.15;
      p.squashY = 0.88;

      const maxTempo = this.stats.lyreTempoRank > 0 ? 8 : 5;
      this.lyreTempoStacks = Math.min(maxTempo, this.lyreTempoStacks + 1);
      this.lyreTempoTimer = 3.4;

      const crescendoRank = this.stats.lyreCrescendoRank;
      const harmonicRank = this.stats.lyreHarmonicChordRank;
      const tempoRank = this.stats.lyreTempoRank;

      const dmgMult = 1 + 0.24 * crescendoRank;
      const waveSpeedMult = crescendoRank >= 2 ? 1.45 : crescendoRank === 1 ? 1.25 : 1;
      const waveRadiusMult = crescendoRank >= 2 ? 1.45 : crescendoRank === 1 ? 1.25 : 1;

      const baseDmg = isFinisher ? 34 : 24;
      const waveDmg = Math.round(baseDmg * this.stats.damageMult * buffDmg * elDmgMult * dmgMult);
      const waveSpd = 610 * waveSpeedMult;
      const waveRadius = (isFinisher ? 26 : 21) * this.stats.attackRangeMult * buffRange * elReachMult * waveRadiusMult;
      const waveLife = (isFinisher ? 0.72 : 0.62) * Math.max(1, this.stats.attackRangeMult * 0.92);

      // Determine chord count & spread
      let chordCount = 1;
      let spreadStep = 0.24;
      if (isFinisher) {
        if (harmonicRank >= 2) {
          chordCount = 5;
          spreadStep = 0.19;
        } else if (harmonicRank >= 1) {
          chordCount = 3;
          spreadStep = 0.24;
        } else {
          chordCount = 1;
        }
      } else if (harmonicRank >= 2) {
        chordCount = 2;
        spreadStep = 0.2;
      }
      chordCount += this.stats.extraProjectiles;

      const waveColor = elMeta ? elMeta.color : isFinisher ? '#fbbf24' : '#fde047';
      for (let i = 0; i < chordCount; i++) {
        const angOffset = (i - (chordCount - 1) / 2) * spreadStep;
        const ang = p.aimAngle + angOffset;
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(ang) * 24,
          y: p.y + Math.sin(ang) * 24,
          vx: Math.cos(ang) * waveSpd,
          vy: Math.sin(ang) * waveSpd,
          radius: waveRadius,
          damage: waveDmg,
          fromPlayer: true,
          deflected: false,
          life: waveLife,
          maxLife: waveLife,
          color: waveColor,
          trail: [],
          shape: 'SOUNDWAVE',
          spinAngle: ang,
          hitEnemyIds: [],
          element: el ?? undefined,
          isHarmonicFinisher: isFinisher,
          is3dFx: el !== null,
        });
      }

      // Close-range sonic parry on strum
      const parryRadius = 86 * this.stats.attackRangeMult;
      for (const proj of this.projectiles) {
        if (proj.fromPlayer) continue;
        const d = dist(p.x, p.y, proj.x, proj.y);
        if (d <= parryRadius + proj.radius) {
          const angDiff = Math.abs(normalizeAngle(Math.atan2(proj.y - p.y, proj.x - p.x) - p.aimAngle));
          if (angDiff <= Math.PI * 0.65 || d < 40) {
            proj.fromPlayer = true;
            proj.deflected = true;
            const speed = Math.hypot(proj.vx, proj.vy) * 1.8;
            proj.vx = Math.cos(p.aimAngle) * speed;
            proj.vy = Math.sin(p.aimAngle) * speed;
            proj.snakeBaseAngle = p.aimAngle;
            proj.snakeSpeed = speed;
            proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
            proj.color = '#fde047';
            proj.life = proj.maxLife;
            this.runStats.deflects++;
            this.incrementCombo();
            soundEngine.playDeflect();
            hapticsEngine.deflect();
            this.spawnBurst(proj.x, proj.y, 10, '#fde047', 200);
            this.addComicCallout(proj.x, proj.y - 24, 'RESONANCE!', '#fef08a', '#b45309', 0.95);
            this.onProjectileDeflected(proj.x, proj.y);
          }
        }
      }

      soundEngine.playLyreChord(step, isFinisher);
      this.spawnShapeBurst(
        p.x + Math.cos(p.aimAngle) * 26,
        p.y + Math.sin(p.aimAngle) * 26,
        'STAR',
        isFinisher ? 8 : 4,
        ['#fde047', '#fef08a', '#fb7185'],
        180,
        0.95
      );
      if (el) {
        this.spawnElementBurst(
          p.x + Math.cos(p.aimAngle) * 32,
          p.y + Math.sin(p.aimAngle) * 32,
          el,
          isFinisher ? 10 : 5,
          190,
          p.aimAngle,
          0.7
        );
      }

      if (isFinisher) {
        const pulseR = 175 * this.stats.attackRangeMult;
        this.addShockwave({
          x: p.x,
          y: p.y,
          maxRadius: pulseR,
          life: 0.25,
          maxLife: 0.25,
          color: '#fde047',
          lineWidth: 5,
        });
        if (tempoRank > 0) {
          p.ammo = Math.min(this.getMaxAmmo(), p.ammo + 1);
          const stunSnap = this.borrowEnemySnap();
          try {
            for (const e of stunSnap) {
              if (e.hp <= 0) continue;
              if (dist(p.x, p.y, e.x, e.y) <= pulseR + e.radius) {
                e.chillTimer = Math.max(e.chillTimer, 2.5);
                if (!e.isBoss) {
                  e.state = 'STAGGERED';
                  e.stateTimer = Math.max(e.stateTimer, 0.8 + tempoRank * 0.25);
                  e.telegraphKind = 'NONE';
                }
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
          this.addComicCallout(p.x, p.y - 44, 'ENCORE! +1 AMMO', '#fef08a', '#be123c', 0.96);
        }
        this.triggerFinisherBlessings();
      }

      if (p.ammo <= 0) {
        this.triggerReload();
      }
      return;
    }

    if (p.ammo <= 0) {
      this.triggerReload();
      return;
    }
    p.ammo = Math.max(0, p.ammo - 1);

    p.attackAngle = p.aimAngle;
    p.attackDuration = (isFinisher ? 0.2 : 0.14) / atkSpd;
    p.attackTimer = p.attackDuration;
    p.attackCooldown = (isFinisher ? 0.34 : 0.21) / atkSpd;
    p.comboResetTimer = 0.72;
    p.comboStep = (step + 1) % 3;

    // Forward lunge step (enhanced by Myrmidon Whirlwind)
    const lunge = (isFinisher ? 220 : 120) + this.stats.achillesLungeRank * 50;
    p.vx += Math.cos(p.aimAngle) * lunge;
    p.vy += Math.sin(p.aimAngle) * lunge;
    p.squashX = 1.2;
    p.squashY = 0.85;

    const lungeRangeMult = 1 + 0.1 * this.stats.achillesLungeRank;
    const range = (isFinisher ? 116 : 96) * this.stats.attackRangeMult * buffRange * elReachMult * lungeRangeMult;
    const isWhirlwindFinisher = isFinisher && this.stats.achillesLungeRank > 0;
    const arc = isWhirlwindFinisher
      ? Math.PI * 2
      : (isFinisher ? Math.PI * 0.85 : Math.PI * 0.72) * (1 + 0.16 * this.stats.achillesLungeRank);
    const baseDmg = isFinisher ? 44 : step === 1 ? 29 : 25;
    const finisherBonus = isWhirlwindFinisher ? 1 + 0.15 * this.stats.achillesLungeRank : 1;
    const damage = Math.round(baseDmg * this.stats.damageMult * buffDmg * elDmgMult * finisherBonus);

    this.addSlashArc({
      x: p.x,
      y: p.y,
      angle: p.aimAngle,
      arc,
      radius: range,
      life: 0.17,
      maxLife: 0.17,
      flip: step === 1,
      color: elMeta ? elMeta.color : isFinisher ? '#fbbf24' : '#f8fafc',
      isHeavy: isFinisher,
      weaponStyle: 'SWORD',
      element: el ?? undefined,
    });

    if (isWhirlwindFinisher) {
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: range * 1.05,
        life: 0.24,
        maxLife: 0.24,
        color: elMeta ? elMeta.color : '#facc15',
        lineWidth: 6,
      });
    }

    if (el) {
      this.spawnElementBurst(
        p.x + Math.cos(p.aimAngle) * range * 0.58,
        p.y + Math.sin(p.aimAngle) * range * 0.58,
        el,
        isFinisher ? 12 : 7,
        210,
        p.aimAngle,
        arc * 0.85
      );
    }

    // Cyclone Blade (BLADE_TEMPEST) + Double Volley (TWIN_BARREL): fire razor wind arc(s)
    const swordEchoCount =
      (this.stats.bladeTempestRank >= 2 ? 3 : this.stats.bladeTempestRank === 1 ? 1 : 0) +
      this.stats.extraProjectiles;
    if (swordEchoCount > 0) {
      const tempestDmg = Math.round(18 * this.stats.damageMult * buffDmg * elDmgMult);
      const tempestSpd = 640;
      for (let k = 0; k < swordEchoCount; k++) {
        const off = (k - (swordEchoCount - 1) / 2) * 0.2;
        const ang = p.aimAngle + off;
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(ang) * 24,
          y: p.y + Math.sin(ang) * 24,
          vx: Math.cos(ang) * tempestSpd,
          vy: Math.sin(ang) * tempestSpd,
          radius: 19,
          damage: tempestDmg,
          fromPlayer: true,
          deflected: false,
          life: 0.46,
          maxLife: 0.46,
          color: elMeta ? elMeta.color : '#38bdf8',
          trail: [],
          shape: 'CRESCENT',
          spinAngle: ang,
          hitEnemyIds: [],
          element: el ?? undefined,
        });
      }
      if (this.stats.bladeTempestRank > 0) {
        this.spawnShapeBurst(
          p.x + Math.cos(p.aimAngle) * 24,
          p.y + Math.sin(p.aimAngle) * 24,
          'GUST',
          6,
          ['#e0f2fe', '#7dd3fc', '#ffffff'],
          210,
          1.0
        );
      }
    }

    soundEngine.playSlash(step);

    // Deflect projectiles in slash arc (expanded by Aegis Riposte)
    const parryRadius = range * (1 + 0.4 * this.stats.parryOverdriveRank) + 10;
    const parryHalfArc =
      this.stats.parryOverdriveRank >= 2
        ? Math.PI
        : this.stats.parryOverdriveRank === 1
        ? Math.PI * 0.85
        : arc * 0.65;
    for (const proj of this.projectiles) {
      if (proj.fromPlayer) continue;
      const d = dist(p.x, p.y, proj.x, proj.y);
      if (d <= parryRadius + proj.radius) {
        const angDiff = Math.abs(normalizeAngle(Math.atan2(proj.y - p.y, proj.x - p.x) - p.aimAngle));
        if (angDiff <= parryHalfArc || d < 36) {
          proj.fromPlayer = true;
          proj.deflected = true;
          const speed = Math.hypot(proj.vx, proj.vy) * 1.85;
          proj.vx = Math.cos(p.aimAngle) * speed;
          proj.vy = Math.sin(p.aimAngle) * speed;
          proj.snakeBaseAngle = p.aimAngle;
          proj.snakeSpeed = speed;
          proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
          proj.color = '#38bdf8';
          proj.life = proj.maxLife;
          this.runStats.deflects++;
          this.incrementCombo();
          soundEngine.playDeflect();
          hapticsEngine.deflect();
          this.spawnBurst(proj.x, proj.y, 12, '#38bdf8', 220);
          this.addComicCallout(proj.x, proj.y - 26, 'PARRY!', '#38bdf8', '#fef08a', 1.05);
          this.onProjectileDeflected(proj.x, proj.y);
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.03);
        }
      }
    }

    // Damage enemies in slash arc
    let hitAny = false;
    const slashSnap = this.borrowEnemySnap();
    try {
      for (const e of slashSnap) {
        if (e.hp <= 0) continue;
        const d = dist(p.x, p.y, e.x, e.y);
        if (d <= range + e.radius) {
          const angleToEnemy = Math.atan2(e.y - p.y, e.x - p.x);
          const angDiff = Math.abs(normalizeAngle(angleToEnemy - p.aimAngle));
          if (isWhirlwindFinisher || angDiff <= arc * 0.56 || d < p.radius + e.radius + 14) {
            hitAny = true;
            const knockback = isFinisher ? 340 * this.stats.finisherKnockbackMult : 185;
            this.damageEnemy(
              e,
              damage,
              Math.cos(angleToEnemy) * knockback,
              Math.sin(angleToEnemy) * knockback,
              isFinisher,
              false,
              el ?? undefined
            );
          }
        }
      }
    } finally {
      this.releaseEnemySnap();
    }

    if (isFinisher) {
      this.triggerFinisherBlessings();
      if (
        this.stats.achillesBladestormRank > 0 &&
        this.achillesBladestormTimer <= 0 &&
        this.achillesBladestormCooldown <= 0
      ) {
        this.achillesBladestormTimer = 2.0;
        this.achillesBladestormTickTimer = 0;
        this.achillesBladestormTickCount = 0;
        this.achillesBladestormSpinAngle = p.aimAngle;
        this.achillesBladestormCooldown = 3.0;
        this.addShockwave({
          x: p.x,
          y: p.y,
          maxRadius: 132 * this.stats.attackRangeMult,
          life: 0.34,
          maxLife: 0.34,
          color: elMeta ? elMeta.color : '#38bdf8',
          lineWidth: 8,
        });
        this.spawnShapeBurst(
          p.x,
          p.y,
          'STAR',
          10,
          [elMeta ? elMeta.glowColor : '#e0f2fe', '#facc15', '#ffffff'],
          240,
          1.15
        );
        this.addComicCallout(p.x, p.y - 42, 'BLADESTORM!', '#38bdf8', '#facc15', 1.14);
      }
    }

    if (hitAny && isFinisher) {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.038);
      this.addTrauma(0.22);
      const words = isWhirlwindFinisher ? ['WHIRLWIND!', 'KRAAK!', 'CLEAVE!'] : ['SLASH!', 'KRAAK!', 'SHING!'];
      this.addComicCallout(
        p.x + Math.cos(p.aimAngle) * 65,
        p.y + Math.sin(p.aimAngle) * 65 - 24,
        words[Math.floor(Math.random() * words.length)],
        '#facc15',
        '#ef4444',
        1.0
      );
    }

    if (p.ammo <= 0) {
      this.triggerReload();
    }
  }

  private triggerFinisherBlessings(): void {
    const p = this.player;
    // Crescent Gale (SHOCKWAVE_SLASH): fire piercing crescent energy wave(s)
    if (this.stats.crescentGaleRank > 0) {
      const rank = this.stats.crescentGaleRank;
      const offsets = rank >= 2 ? [-0.24, 0, 0.24] : [0];
      const dmg = Math.round(28 * this.stats.damageMult);
      const spd = 610;
      for (const off of offsets) {
        const ang = p.aimAngle + off;
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(ang) * 24,
          y: p.y + Math.sin(ang) * 24,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 22,
          damage: dmg,
          fromPlayer: true,
          deflected: false,
          life: 0.72,
          maxLife: 0.72,
          color: '#facc15',
          trail: [],
          shape: 'CRESCENT',
          spinAngle: ang,
          hitEnemyIds: [],
        });
      }
      this.addElementalFx({
        kind: 'WIND_SWIRL',
        x: p.x + Math.cos(p.aimAngle) * 24,
        y: p.y + Math.sin(p.aimAngle) * 24,
        angle: p.aimAngle,
        radius: 44,
        life: 0.24,
        maxLife: 0.24,
        color: '#fef08a',
      });
      this.spawnShapeBurst(
        p.x + Math.cos(p.aimAngle) * 22,
        p.y + Math.sin(p.aimAngle) * 22,
        'GUST',
        8,
        ['#fef08a', '#bae6fd', '#ffffff'],
        235,
        1.1
      );
      soundEngine.playSlash(2);
    }

    // Stormcaller's Spark (STORM_STRIKE): arc chain lightning on combo finisher
    if (this.stats.stormStrikes > 0) {
      this.triggerStormStrike(
        p.x,
        p.y,
        Math.round(18 * (this.stats.stormStrikes / 2) * this.stats.damageMult),
        this.stats.stormStrikes,
        290
      );
    }

    // Hydra's Spit (HYDRA_VENOM): spray venomous bolts on combo finisher
    if (this.stats.hydraVenomRank > 0) {
      const rank = this.stats.hydraVenomRank;
      const boltCount = 3 + (rank - 1) * 2;
      const spread = 0.24;
      const dmg = Math.round(17 * this.stats.damageMult);
      const spd = 640;
      for (let k = 0; k < boltCount; k++) {
        const ang = p.aimAngle + (k - (boltCount - 1) / 2) * spread;
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(ang) * 22,
          y: p.y + Math.sin(ang) * 22,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 8,
          damage: dmg,
          fromPlayer: true,
          deflected: false,
          life: 0.72,
          maxLife: 0.72,
          color: '#22c55e',
          trail: [],
          shape: 'STONE',
          element: 'VENOM',
          is3dFx: true,
        });
      }
      this.spawnElementBurst(p.x + Math.cos(p.aimAngle) * 24, p.y + Math.sin(p.aimAngle) * 24, 'VENOM', 10, 180, p.aimAngle, 0.8);
    }

    // Artemis' Arrows (ARTEMIS_VOLLEY): launch homing silver spirit arrows on combo finisher
    if (this.stats.artemisVolleyRank > 0) {
      const arrowCount = 2 * this.stats.artemisVolleyRank;
      const dmg = Math.round(22 * this.stats.damageMult);
      const spd = 760;
      const targets: EnemyEntity[] = [];
      this.findNearestEnemies(p.x, p.y, 580, arrowCount, targets);
      for (let k = 0; k < arrowCount; k++) {
        const target = targets.length > 0 ? targets[k % targets.length] : null;
        const ang = target
          ? Math.atan2(target.y - p.y, target.x - p.x) + (k >= targets.length ? (k % 2 === 0 ? 0.12 : -0.12) : 0)
          : p.aimAngle + (k - (arrowCount - 1) / 2) * 0.18;
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(ang) * 20,
          y: p.y + Math.sin(ang) * 20,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 9,
          damage: dmg,
          fromPlayer: true,
          deflected: false,
          life: 1.35,
          maxLife: 1.35,
          color: '#e2e8f0',
          trail: [],
          shape: 'ARROW',
          spinAngle: ang,
          targetEnemyId: target?.id ?? null,
        });
      }
      this.spawnBurst(p.x + Math.cos(p.aimAngle) * 20, p.y + Math.sin(p.aimAngle) * 20, 8, '#e2e8f0', 170);
      soundEngine.playProjectileFire();
    }
  }

  private getWeaponStyleHeroId(style: WeaponCleaveStyle): HeroId {
    if (style === 'PHALANX_SHIELD') return 'SPEAR';
    if (
      style === 'SHIFTER_LION' ||
      style === 'SHIFTER_BOAR' ||
      style === 'SHIFTER_EAGLE' ||
      style === 'SHIFTER_WOLF'
    ) {
      return 'SHIFTER';
    }
    return style;
  }

  private getPlayerWeaponCleaveStyle(): WeaponCleaveStyle {
    if (this.selectedHero === 'SHIFTER') {
      if (this.shifterForm === 'LION') return 'SHIFTER_LION';
      if (this.shifterForm === 'BOAR') return 'SHIFTER_BOAR';
      if (this.shifterForm === 'EAGLE') return 'SHIFTER_EAGLE';
      return 'SHIFTER_WOLF';
    }
    return this.selectedHero;
  }

  private onProjectileDeflected(projX: number, projY: number, healAllowed = true, parryAngle?: number): void {
    const el = this.equippedElement;
    const elMeta = el ? ELEMENTAL_WEAPONS[this.selectedHero][el] : null;
    const parryStyle = this.getPlayerWeaponCleaveStyle();
    const ang = parryAngle ?? Math.atan2(projY - this.player.y, projX - this.player.x);
    this.addSlashArc({
      x: projX,
      y: projY,
      angle: ang,
      arc: Math.PI * 0.9,
      radius: 44,
      life: 0.24,
      maxLife: 0.24,
      flip: this.runStats.deflects % 2 === 1,
      color: elMeta ? elMeta.color : '#38bdf8',
      isHeavy: true,
      isParry: true,
      weaponStyle: parryStyle,
      element: el ?? undefined,
      is3dFx: true,
    });

    if (healAllowed && this.stats.deflectHeal > 0) {
      const p = this.player;
      if (!p.isReloading && p.ammo < p.maxAmmo) {
        p.ammo = Math.min(p.maxAmmo, p.ammo + 2);
        this.addFloatingText(p.x, p.y - 26, '+2 AMMO', '#facc15', 0.9);
      }
      this.addShockwave({
        x: projX,
        y: projY,
        maxRadius: 58,
        life: 0.22,
        maxLife: 0.22,
        color: '#38bdf8',
        lineWidth: 5,
      });
      this.spawnShapeBurst(projX, projY, 'STAR', 6, ['#38bdf8', '#fef08a', '#ffffff'], 205, 0.95);
    }
    if (this.stats.parryOverdriveRank > 0 && this.selectedHero === 'SWORD') {
      const wasActive = this.riposteTimer > 0;
      this.riposteTimer = 3.0;
      if (!wasActive) {
        this.addComicCallout(this.player.x, this.player.y - 34, 'RIPOSTE!', '#fde047', '#dc2626', 0.95);
      }
      this.addShockwave({
        x: this.player.x,
        y: this.player.y,
        maxRadius: 72,
        life: 0.22,
        maxLife: 0.22,
        color: '#facc15',
        lineWidth: 5,
      });
    }
    if (this.stats.spartanLaconiaRank > 0 && this.selectedHero === 'SPEAR') {
      const wasActive = this.laconiaFuryTimer > 0;
      this.laconiaFuryTimer = 3.0;
      if (!wasActive) {
        this.addComicCallout(this.player.x, this.player.y - 36, 'MOLON LABE!', '#fde047', '#dc2626', 1.0);
      }
      this.addShockwave({
        x: this.player.x,
        y: this.player.y,
        maxRadius: 82,
        life: 0.22,
        maxLife: 0.22,
        color: '#dc2626',
        lineWidth: 5,
      });
    }
    if (this.stats.athenaParryRank > 0) {
      const rank = this.stats.athenaParryRank;
      this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.25 * rank);
      this.addElementalFx({
        kind: 'LIGHTNING_CLOUD',
        x: projX,
        y: projY - 18,
        angle: 0,
        radius: 34,
        life: 0.28,
        maxLife: 0.28,
        color: '#facc15',
      });
      this.spawnElementBurst(projX, projY, 'LIGHTNING', 10, 220);
      this.triggerStormStrike(
        projX,
        projY,
        Math.round(22 * rank * this.stats.damageMult),
        rank,
        360
      );
    }
  }

  private triggerStormStrike(
    originX: number,
    originY: number,
    damage: number,
    maxTargets: number,
    maxRange: number
  ): void {
    const targets: EnemyEntity[] = [];
    this.findNearestEnemies(originX, originY, maxRange, maxTargets, targets);

    if (targets.length === 0) return;

    let prevX = originX;
    let prevY = originY;
    for (const target of targets) {
      this.addLightningArc({
        x1: prevX,
        y1: prevY,
        x2: target.x,
        y2: target.y,
        life: 0.22,
        maxLife: 0.22,
      });
      this.addShockwave({
        x: target.x,
        y: target.y,
        maxRadius: 48,
        life: 0.18,
        maxLife: 0.18,
        color: '#facc15',
        lineWidth: 4,
      });
      this.spawnElementBurst(target.x, target.y, 'LIGHTNING', 9, 215);
      this.damageEnemy(target, damage, 0, 0, false, true, undefined, 'LIGHTNING');
      prevX = target.x;
      prevY = target.y;
    }
  }

  private executeBeastFormAttack(
    form: BeastFormId,
    isEcho: boolean,
    buffDmg: number,
    buffRange: number,
    el: WeaponElement | null,
    elMeta: { color: string; glowColor: string; accentColor: string } | null,
    elDmgMult: number,
    elReachMult: number,
    step: number,
    isFinisher: boolean
  ): void {
    const p = this.player;
    const ang = p.aimAngle;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const apexRank = this.stats.shifterApexRoarRank;
    const skyRank = this.stats.shifterSkyGaleRank;

    if (form === 'LION') {
      // NEMEAN LION: Ferocious wide twin claw cleave + deflect + bleed
      if (!isEcho) {
        const lunge = isFinisher ? 150 : 80;
        p.vx += cosA * lunge;
        p.vy += sinA * lunge;
      }
      const wideMult = apexRank >= 2 ? 1.55 : apexRank === 1 ? 1.3 : 1;
      const reach =
        (isFinisher ? 142 : 116) *
        this.stats.attackRangeMult *
        buffRange *
        elReachMult *
        (apexRank > 0 ? 1.12 : 1);
      const halfArc = (isFinisher ? 1.48 : 1.18) * wideMult;
      const dmg = Math.round(
        (isFinisher ? 40 : 28) * this.stats.damageMult * buffDmg * elDmgMult * 1.12
      );
      const slashCol = isEcho ? '#fde047' : elMeta ? elMeta.color : isFinisher ? '#dc2626' : '#f59e0b';

      this.addSlashArc({
        x: p.x,
        y: p.y,
        angle: ang,
        arc: halfArc * 2,
        radius: reach,
        life: isFinisher ? 0.19 : 0.14,
        maxLife: isFinisher ? 0.19 : 0.14,
        flip: step % 2 === 1,
        color: slashCol,
        isHeavy: isFinisher,
        weaponStyle: 'SHIFTER_LION',
        element: el ?? undefined,
        is3dFx: true,
      });
      if (!isEcho) {
        soundEngine.playSlash(step);
        this.spawnBurst(p.x + cosA * 38, p.y + sinA * 38, 9, slashCol, 195);
      }

      // Parry enemy projectiles inside Lion's claw cleave
      for (const proj of this.projectiles) {
        if (proj.fromPlayer) continue;
        const d = dist(p.x, p.y, proj.x, proj.y);
        if (d <= reach + proj.radius) {
          const pAng = Math.atan2(proj.y - p.y, proj.x - p.x);
          if (Math.abs(normalizeAngle(pAng - ang)) <= halfArc + 0.18 || d < p.radius + 26) {
            proj.fromPlayer = true;
            proj.deflected = true;
            const speed = Math.hypot(proj.vx, proj.vy) * 1.9;
            proj.vx = cosA * speed;
            proj.vy = sinA * speed;
            proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
            proj.color = '#f59e0b';
            proj.life = proj.maxLife;
            this.runStats.deflects++;
            this.incrementCombo();
            soundEngine.playDeflect();
            this.onProjectileDeflected(proj.x, proj.y);
          }
        }
      }

      const snap = this.borrowEnemySnap();
      try {
        for (const e of snap) {
          if (e.hp <= 0) continue;
          const d = dist(p.x, p.y, e.x, e.y);
          if (d <= reach + e.radius) {
            const eAng = Math.atan2(e.y - p.y, e.x - p.x);
            if (Math.abs(normalizeAngle(eAng - ang)) <= halfArc || d <= p.radius + e.radius + 14) {
              if (apexRank > 0) {
                e.burnTimer = Math.max(e.burnTimer, 2.4 + apexRank * 0.6);
              }
              const kb = isFinisher ? 260 : 140;
              this.damageEnemy(e, dmg, Math.cos(eAng) * kb, Math.sin(eAng) * kb, isFinisher, false, el ?? undefined);
            }
          }
        }
      } finally {
        this.releaseEnemySnap();
      }
    } else if (form === 'BOAR') {
      // ERYMANTHIAN BOAR: Heavy unstoppable tusk gore charge + shockwave + shield break
      if (!isEcho) {
        const goreLunge = isFinisher ? 260 : 175;
        p.vx += cosA * goreLunge;
        p.vy += sinA * goreLunge;
      }
      const boarBonus = apexRank >= 2 ? 1.65 : apexRank === 1 ? 1.35 : 1;
      const reach = (isFinisher ? 132 : 108) * this.stats.attackRangeMult * buffRange * elReachMult;
      const hitX = p.x + cosA * (reach * 0.62);
      const hitY = p.y + sinA * (reach * 0.62);
      const splashR = (isFinisher ? 92 : 72) * (apexRank > 0 ? 1.25 : 1);
      const dmg = Math.round(
        (isFinisher ? 44 : 31) * this.stats.damageMult * buffDmg * elDmgMult * boarBonus
      );
      const col = isEcho ? '#fdba74' : elMeta ? elMeta.color : '#ea580c';

      this.addSlashArc({
        x: p.x,
        y: p.y,
        angle: ang,
        arc: 0.72,
        radius: reach * 1.05,
        life: 0.16,
        maxLife: 0.16,
        flip: step % 2 === 1,
        color: col,
        isHeavy: true,
        isThrust: true,
        thrustWidth: splashR * 0.85,
        weaponStyle: 'SHIFTER_BOAR',
        element: el ?? undefined,
        is3dFx: true,
      });
      this.addShockwave({
        x: hitX,
        y: hitY,
        maxRadius: splashR,
        life: 0.22,
        maxLife: 0.22,
        color: col,
        lineWidth: isFinisher || apexRank > 0 ? 7 : 5,
      });
      if (!isEcho) {
        soundEngine.playSlam();
        this.spawnShapeBurst(hitX, hitY, 'ROCK', 7, ['#a8a29e', '#ea580c', '#fef08a'], 210, 0.95);
        if (isFinisher) this.addTrauma(0.22);
      }

      // Smash enemy projectiles in front gore zone
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const proj = this.projectiles[i];
        if (!proj.fromPlayer && dist(hitX, hitY, proj.x, proj.y) <= splashR * 0.85 + proj.radius) {
          this.spawnBurst(proj.x, proj.y, 6, col, 130);
          swapRemove(this.projectiles, i);
        }
      }

      const snap = this.borrowEnemySnap();
      try {
        for (const e of snap) {
          if (e.hp <= 0) continue;
          if (dist(hitX, hitY, e.x, e.y) <= splashR + e.radius || dist(p.x, p.y, e.x, e.y) <= p.radius + e.radius + 26) {
            const kbAng = Math.atan2(e.y - p.y, e.x - p.x);
            if (!e.isBoss && (isFinisher || apexRank >= 2)) {
              e.state = 'STAGGERED';
              e.stateTimer = Math.max(e.stateTimer, 0.75);
            }
            this.damageEnemy(e, dmg, Math.cos(kbAng) * 340, Math.sin(kbAng) * 340, true, true, el ?? undefined);
          }
        }
      } finally {
        this.releaseEnemySnap();
      }
    } else if (form === 'EAGLE') {
      // OLYMPIAN EAGLE: Piercing Razor Feather Volley + close wing buffet parry
      const count = 3 + skyRank * 2 + this.stats.extraProjectiles + (isFinisher ? 2 : 0);
      const spread = Math.min(0.95, 0.34 + count * 0.055);
      const featherDmg = Math.round(
        (isFinisher ? 24 : 18) * this.stats.damageMult * buffDmg * elDmgMult
      );
      const col = isEcho ? '#7dd3fc' : elMeta ? elMeta.color : '#facc15';
      const speed = 780 * (this.stats.attackRangeMult > 1 ? 1.08 : 1);
      const maxLife = (0.72 * this.stats.attackRangeMult * buffRange * elReachMult);

      if (!isEcho) {
        soundEngine.playSlash(1);
        this.spawnShapeBurst(p.x + cosA * 18, p.y + sinA * 18, 'SPARK', 6, ['#fef08a', '#38bdf8'], 180, 0.9);
      }

      // Close-range wing gust parry
      for (const proj of this.projectiles) {
        if (proj.fromPlayer) continue;
        if (dist(p.x, p.y, proj.x, proj.y) <= 78 + proj.radius) {
          proj.fromPlayer = true;
          proj.deflected = true;
          const pSpd = Math.hypot(proj.vx, proj.vy) * 1.9;
          proj.vx = cosA * pSpd;
          proj.vy = sinA * pSpd;
          proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
          proj.color = '#38bdf8';
          proj.life = proj.maxLife;
          this.runStats.deflects++;
          this.incrementCombo();
          soundEngine.playDeflect();
          this.onProjectileDeflected(proj.x, proj.y);
        }
      }

      for (let i = 0; i < count; i++) {
        const offset = count === 1 ? 0 : (i / (count - 1) - 0.5) * spread;
        const a = ang + offset;
        this.projectiles.push({
          id: this.nextId++,
          x: p.x + Math.cos(a) * 20,
          y: p.y + Math.sin(a) * 20,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          radius: 9,
          damage: featherDmg,
          fromPlayer: true,
          deflected: false,
          life: maxLife,
          maxLife,
          color: col,
          trail: [],
          shape: 'ARROW',
          pierceLeft: isFinisher ? 2 : 1,
          element: el ?? undefined,
          is3dFx: true,
        });
      }
    } else {
      // LYCAON WOLF: Rapid fang bite arc + homing moon-fang bolts
      if (!isEcho) {
        const stepLunge = isFinisher ? 130 : 75;
        p.vx += cosA * stepLunge;
        p.vy += sinA * stepLunge;
      }
      const biteReach = 96 * this.stats.attackRangeMult * buffRange * elReachMult;
      const biteDmg = Math.round(
        (isFinisher ? 28 : 20) * this.stats.damageMult * buffDmg * elDmgMult
      );
      const col = isEcho ? '#6ee7b7' : elMeta ? elMeta.color : '#10b981';

      this.addSlashArc({
        x: p.x,
        y: p.y,
        angle: ang,
        arc: 1.5,
        radius: biteReach,
        life: 0.13,
        maxLife: 0.13,
        flip: step % 2 === 1,
        color: col,
        isHeavy: isFinisher,
        weaponStyle: 'SHIFTER_WOLF',
        element: el ?? undefined,
        is3dFx: true,
      });
      if (!isEcho) {
        soundEngine.playSlash(step);
      }

      const snap = this.borrowEnemySnap();
      try {
        for (const e of snap) {
          if (e.hp <= 0) continue;
          const d = dist(p.x, p.y, e.x, e.y);
          if (d <= biteReach + e.radius) {
            const eAng = Math.atan2(e.y - p.y, e.x - p.x);
            if (Math.abs(normalizeAngle(eAng - ang)) <= 0.9 || d <= p.radius + e.radius + 14) {
              this.damageEnemy(e, biteDmg, Math.cos(eAng) * 140, Math.sin(eAng) * 140, isFinisher, false, el ?? undefined);
            }
          }
        }
      } finally {
        this.releaseEnemySnap();
      }

      const boltCount = 2 + skyRank + this.stats.extraProjectiles + (isFinisher ? 1 : 0);
      const boltDmg = Math.round(
        (isFinisher ? 22 : 17) * this.stats.damageMult * buffDmg * elDmgMult
      );
      const boltLife = 1.05 * this.stats.attackRangeMult * buffRange * elReachMult;
      const boltSpeed = 610;
      for (let b = 0; b < boltCount; b++) {
        const offset = boltCount === 1 ? 0 : (b / (boltCount - 1) - 0.5) * 0.54;
        const a = ang + offset;
        this.projectiles.push({
          id: this.nextId++,
          x: p.x + Math.cos(a) * 18,
          y: p.y + Math.sin(a) * 18,
          vx: Math.cos(a) * boltSpeed,
          vy: Math.sin(a) * boltSpeed,
          radius: 10,
          damage: boltDmg,
          fromPlayer: true,
          deflected: false,
          life: boltLife,
          maxLife: boltLife,
          color: col,
          trail: [],
          shape: 'CRESCENT',
          homingTurnRate: 5.4,
          pierceLeft: 0,
          element: el ?? undefined,
          is3dFx: true,
        });
      }
    }
  }

  private executePlayerSlam(isPyreLeap = false): void {
    const p = this.player;
    const isHeracles = this.selectedHero === 'GAUNTLETS';
    const leapRank = isPyreLeap ? Math.max(1, this.stats.achillesPyreLeapRank) : 0;
    const laborsSlamBonus = isHeracles && this.stats.heraclesLaborsRank >= 2 ? 1.3 : 1;
    const radius = isPyreLeap
      ? this.getAchillesPyreRingRadius()
      : 190 * this.stats.slamRadiusMult * (isHeracles ? 1.28 : 1);
    const damage = Math.round(
      (isPyreLeap ? 165 + (leapRank - 1) * 75 : 58) *
        this.stats.slamDamageMult *
        this.stats.damageMult *
        (isHeracles ? 1.25 * laborsSlamBonus : 1)
    );

    p.squashX = isPyreLeap ? 1.52 : isHeracles ? 1.46 : 1.35;
    p.squashY = isPyreLeap ? 0.56 : isHeracles ? 0.62 : 0.7;
    soundEngine.playSlam();
    if (isPyreLeap) {
      soundEngine.playPowerUpActivate();
    }
    hapticsEngine.slam();
    this.addTrauma(isPyreLeap ? 0.62 : isHeracles ? 0.58 : 0.45);
    this.hitstopTimer = Math.max(this.hitstopTimer, isPyreLeap || isHeracles ? 0.068 : 0.055);

    // Gravity Well Slam (GRAVITY_SLAM_PULL): Vacuum nearby foes inward right before slam detonation
    if (this.stats.gravitySlamPullRank > 0) {
      const gRank = this.stats.gravitySlamPullRank;
      const pullR = radius * (1.7 + 0.25 * gRank);
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: pullR,
        life: 0.3,
        maxLife: 0.3,
        color: '#a855f7',
        lineWidth: 7,
      });
      this.spawnShapeBurst(p.x, p.y, 'STAR', 10, ['#c084fc', '#facc15', '#ffffff'], 220, 1.0);
      this.addComicCallout(p.x, p.y - 62, 'GRAVITY WELL!', '#e9d5ff', '#7e22ce', 1.05);
      let tetherCount = 0;
      const pullSnap = this.borrowEnemySnap();
      try {
        for (const e of pullSnap) {
          if (e.hp <= 0) continue;
          const d = dist(p.x, p.y, e.x, e.y);
          if (d > radius * 0.35 && d <= pullR + e.radius) {
            const pullStrength = e.isBoss ? 0.22 : gRank >= 2 ? 0.68 : 0.52;
            e.x = clamp(e.x + (p.x - e.x) * pullStrength, 88, ARENA_W - 88);
            e.y = clamp(e.y + (p.y - e.y) * pullStrength, 88, ARENA_H - 88);
            if (tetherCount < 10) {
              tetherCount++;
              this.addLightningArc({
                x1: p.x,
                y1: p.y,
                x2: e.x,
                y2: e.y,
                life: 0.2,
                maxLife: 0.2,
              });
            }
          }
        }
      } finally {
        this.releaseEnemySnap();
      }
    }

    this.addShockwave({
      x: p.x,
      y: p.y,
      maxRadius: radius,
      life: isPyreLeap ? 0.44 : 0.34,
      maxLife: isPyreLeap ? 0.44 : 0.34,
      color: isPyreLeap ? '#ef4444' : '#f59e0b',
      lineWidth: isPyreLeap ? 15 : isHeracles ? 14 : 10,
    });
    if (this.stats.slamRadiusMult > 1.02) {
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: radius * 1.12,
        life: 0.38,
        maxLife: 0.38,
        color: '#ef4444',
        lineWidth: 6,
      });
    }
    if (this.stats.slamCooldownMult < 0.99) {
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: radius * 0.72,
        life: 0.28,
        maxLife: 0.28,
        color: '#38bdf8',
        lineWidth: 5,
      });
    }
    if (isPyreLeap) {
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: radius * 0.78,
        life: 0.34,
        maxLife: 0.34,
        color: '#fef08a',
        lineWidth: 9,
      });
      this.addElementalFx({
        kind: 'FIRE_RING',
        x: p.x,
        y: p.y,
        angle: p.aimAngle,
        radius,
        life: 0.75,
        maxLife: 0.75,
        color: '#f97316',
      });
      const pillarCount = leapRank >= 2 ? 12 : 9;
      for (let fp = 0; fp < pillarCount; fp++) {
        const ang = (Math.PI * 2 * fp) / pillarCount;
        const fx = clamp(p.x + Math.cos(ang) * radius * 0.84, 72, ARENA_W - 72);
        const fy = clamp(p.y + Math.sin(ang) * radius * 0.84, 72, ARENA_H - 72);
        this.addElemental3dFx('FIRE', fx, fy, 42);
      }
      const emberRingCount = leapRank >= 2 ? 8 : 6;
      const emberDur = leapRank >= 2 ? 3.2 : 2.4;
      for (let ep = 0; ep < emberRingCount; ep++) {
        let existingEmbers = 0;
        let firstIdx = -1;
        for (let hi = 0; hi < this.hazards.length; hi++) {
          if (this.hazards[hi].kind === 'EMBER_POOL') {
            existingEmbers++;
            if (firstIdx === -1) firstIdx = hi;
          }
        }
        if (existingEmbers >= 18 && firstIdx !== -1) {
          this.hazards.splice(firstIdx, 1);
        }
        const ang = (Math.PI * 2 * ep) / emberRingCount;
        const ex = clamp(p.x + Math.cos(ang) * radius * 0.78, 72, ARENA_W - 72);
        const ey = clamp(p.y + Math.sin(ang) * radius * 0.78, 72, ARENA_H - 72);
        this.hazards.push({
          id: this.nextId++,
          kind: 'EMBER_POOL',
          x: ex,
          y: ey,
          radius: leapRank >= 2 ? 50 : 42,
          timer: emberDur,
          duration: emberDur,
          damage: Math.round((16 + (leapRank - 1) * 10) * this.stats.damageMult),
          tickTimer: 0.15,
          triggered: false,
        });
      }
      this.spawnElementBurst(p.x, p.y, 'FIRE', 34, 380);
      this.spawnShapeBurst(p.x, p.y, 'FLAME', 28, ['#fef08a', '#f97316', '#ef4444'], 360, 1.35, 1.25, true);
      this.addFloorScorch(p.x, p.y, radius * 0.72, 0.56);
      this.addComicCallout(p.x, p.y - 46, 'RING OF FIRE!', '#fef08a', '#dc2626', 1.36);
    } else {
      if (isHeracles) {
        this.addShockwave({
          x: p.x,
          y: p.y,
          maxRadius: radius * 1.18,
          life: 0.42,
          maxLife: 0.42,
          color: '#fef08a',
          lineWidth: 7,
        });
      }
      this.addElementalFx({
        kind: 'EARTH_CRACK',
        x: p.x,
        y: p.y,
        angle: Math.random() * Math.PI * 2,
        radius: radius * 0.88,
        life: isHeracles ? 0.95 : 0.75,
        maxLife: isHeracles ? 0.95 : 0.75,
        color: isHeracles || this.stats.slamRadiusMult > 1 ? '#f59e0b' : '#a8a29e',
      });
      this.addFloorScorch(p.x, p.y, radius * 0.45, 0.42);

      this.spawnBurst(p.x, p.y, isHeracles ? 26 : 18, '#f59e0b', isHeracles ? 340 : 290);
      this.spawnShapeBurst(
        p.x,
        p.y,
        'ROCK',
        isHeracles ? 24 : this.stats.slamRadiusMult > 1 ? 18 : 11,
        ['#a8a29e', '#78716c', '#d6d3d1', '#f59e0b'],
        isHeracles ? 370 : 320,
        isHeracles ? 1.3 : 1.15
      );
      this.addComicCallout(
        p.x,
        p.y - 44,
        isHeracles ? 'NEMEAN CRATER!' : 'BOOM!',
        '#facc15',
        '#ea580c',
        isHeracles ? 1.32 : 1.25
      );
    }

    // Destroy enemy projectiles inside slam radius
    const slamR2 = radius * radius;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      if (!proj.fromPlayer && distSq(p.x, p.y, proj.x, proj.y) <= slamR2) {
        this.spawnBurst(proj.x, proj.y, 6, '#fb923c', 120);
        swapRemove(this.projectiles, i);
      }
    }

    // Damage & stagger all enemies in radius (bypasses front shields!)
    const staggerDur = 1.1 + this.stats.medusaGazeRank * 0.8;
    const slamSnap = this.borrowEnemySnap();
    try {
      for (const e of slamSnap) {
        if (e.hp <= 0) continue;
        const d = dist(p.x, p.y, e.x, e.y);
        if (d <= radius + e.radius) {
          const ang = Math.atan2(e.y - p.y, e.x - p.x);
          const kb = e.isBoss ? 140 : 420;
          if (!e.isBoss) {
            e.state = 'STAGGERED';
            e.stateTimer = staggerDur;
            e.telegraphKind = 'NONE';
          }
          if (this.stats.medusaGazeRank > 0) {
            e.chillTimer = Math.max(e.chillTimer, 2.5);
          }
          if (isPyreLeap) {
            e.burnTimer = Math.max(e.burnTimer, 4.5);
            // Non-boss enemies caught in Achilles' landing Ring of Fire are killed in a blaze of fire!
            const pyreDmg = e.isBoss ? damage : Math.max(damage, e.hp + 999);
            this.addElemental3dFx('FIRE', e.x, e.y, 32);
            this.damageEnemy(e, pyreDmg, Math.cos(ang) * kb, Math.sin(ang) * kb, true, true, undefined, 'FIRE');
          } else {
            this.damageEnemy(e, damage, Math.cos(ang) * kb, Math.sin(ang) * kb, true, true);
          }
        }
      }
    } finally {
      this.releaseEnemySnap();
    }

    // Gorgon's Gaze (MEDUSA_GAZE): Petrifying stone & chill pulse beyond primary slam radius
    if (this.stats.medusaGazeRank > 0) {
      const gazeR = radius * 1.18;
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: gazeR,
        life: 0.34,
        maxLife: 0.34,
        color: '#22c55e',
        lineWidth: 6,
      });
      this.addElementalFx({
        kind: 'EARTH_CRACK',
        x: p.x,
        y: p.y,
        angle: 0.5,
        radius: gazeR * 0.82,
        life: 0.65,
        maxLife: 0.65,
        color: '#4ade80',
      });
      this.addElemental3dFx('EARTH', p.x, p.y, Math.min(62, gazeR * 0.42));
      this.spawnElementBurst(p.x, p.y, 'ICE', 12, 230);
      this.spawnShapeBurst(p.x, p.y, 'ROCK', 14, ['#4ade80', '#86efac', '#78716c'], 265, 1.1, 1, true);
      for (const e of this.enemies) {
        if (dist(p.x, p.y, e.x, e.y) <= gazeR + e.radius) {
          e.chillTimer = Math.max(e.chillTimer, 2.5);
        }
      }
    }

    // Solar Flare (APOLLO_FLARE): Scorching sunbeam ring that ignites all enemies hit
    if (this.stats.apolloFlareRank > 0) {
      const rank = this.stats.apolloFlareRank;
      const flareR = radius * (1.12 + rank * 0.08);
      const flareDmg = Math.round(18 * rank * this.stats.damageMult);
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: flareR,
        life: 0.38,
        maxLife: 0.38,
        color: '#facc15',
        lineWidth: 11,
      });
      this.addElementalFx({
        kind: 'PHOENIX_WINGS',
        x: p.x,
        y: p.y,
        angle: p.aimAngle,
        radius: flareR * 0.55,
        life: 0.4,
        maxLife: 0.4,
        color: '#facc15',
      });
      this.spawnElementBurst(p.x, p.y, 'FIRE', 24, 315);
      this.spawnShapeBurst(p.x, p.y, 'STAR', 12, ['#fef08a', '#f97316', '#ffffff'], 290, 1.2, 1, true);
      this.addComicCallout(p.x, p.y - 68, 'SOLAR FLARE!', '#fef9c3', '#f59e0b', 1.05);
      const flareSnap = this.borrowEnemySnap();
      try {
        for (const e of flareSnap) {
          if (e.hp <= 0) continue;
          if (dist(p.x, p.y, e.x, e.y) <= flareR + e.radius) {
            e.burnTimer = Math.max(e.burnTimer, 3.0);
            this.damageEnemy(e, flareDmg, 0, 0, false, true, undefined, 'FIRE');
          }
        }
      } finally {
        this.releaseEnemySnap();
      }
    }

    // Spartan Warcry (SPARTAN_ROAR): 3s battle surge (+attack speed & +move speed)
    if (this.stats.spartanRoarRank > 0) {
      this.spartanRoarTimer = 3.0;
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: 150,
        life: 0.28,
        maxLife: 0.28,
        color: '#ef4444',
        lineWidth: 7,
      });
      this.addComicCallout(p.x, p.y - 72, 'WARCRY!', '#fecaca', '#dc2626', 1.1);
    }

    // Stormcaller's Spark: Slam chains lightning to nearby foes
    if (this.stats.stormStrikes > 0) {
      this.triggerStormStrike(
        p.x,
        p.y,
        Math.round(22 * (this.stats.stormStrikes / 2) * this.stats.damageMult),
        this.stats.stormStrikes + 1,
        340
      );
    }

    // Hephaestus Anvil (TITAN_METEOR): Slam calls down allied sky meteors
    if (this.stats.titanMeteorRank > 0) {
      const meteorCount = this.stats.titanMeteorRank;
      const meteorDmg = Math.round(54 * this.stats.damageMult);
      const sorted: EnemyEntity[] = [];
      this.findNearestEnemies(p.x, p.y, Infinity, meteorCount, sorted);
      for (let m = 0; m < meteorCount; m++) {
        const target = sorted.length > 0 ? sorted[m % sorted.length] : null;
        const mx = target
          ? clamp(target.x + (m > 0 && sorted.length === 1 ? 65 : 0), 95, ARENA_W - 95)
          : clamp(p.x + Math.cos(p.aimAngle + m * 1.4) * 150, 95, ARENA_W - 95);
        const my = target
          ? clamp(target.y + (m > 0 && sorted.length === 1 ? -45 : 0), 95, ARENA_H - 95)
          : clamp(p.y + Math.sin(p.aimAngle + m * 1.4) * 150, 95, ARENA_H - 95);
        this.hazards.push({
          id: this.nextId++,
          kind: 'ALLIED_METEOR',
          x: mx,
          y: my,
          radius: 96,
          timer: 0.46 + m * 0.14,
          duration: 0.46 + m * 0.14,
          damage: meteorDmg,
          tickTimer: 0,
          triggered: false,
        });
      }
    }
  }

  private damageEnemy(
    e: EnemyEntity,
    amount: number,
    kbX: number,
    kbY: number,
    isHeavy: boolean,
    bypassShield = false,
    element?: WeaponElement,
    fxElement?: WeaponElement,
    fromSummon = false
  ): void {
    if (!e || e.hp <= 0) return;
    // Check Iron Bastion directional shield
    if (!bypassShield && e.shieldArc > 0 && e.state !== 'STAGGERED' && e.state !== 'RECOVER') {
      const hitFromAngle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
      const diff = Math.abs(normalizeAngle(hitFromAngle - e.facing));
      if (diff <= e.shieldArc * 0.55) {
        soundEngine.playShieldClang();
        const sx = e.x + Math.cos(e.facing) * (e.radius + 4);
        const sy = e.y + Math.sin(e.facing) * (e.radius + 4);
        this.spawnBurst(sx, sy, 10, '#e2e8f0', 220);
        this.addComicCallout(sx, sy - 20, 'CLANG!', '#e2e8f0', '#64748b', 0.85);
        e.vx += kbX * 0.2;
        e.vy += kbY * 0.2;
        return;
      }
    }

    const soakMult = e.soakTimer > 0 ? 1.15 : 1;
    const charmMult =
      e.charmTimer > 0 ? (this.stats.aphroditeCharmRank >= 2 ? 1.45 : 1.3) : 1;
    const hexMult =
      fromSummon && e.hexTimer > 0
        ? 1 + (this.stats.circeHexRank >= 2 ? 0.45 : this.stats.circeHexRank === 1 ? 0.25 : 0.15)
        : 1;
    const nyxOuterMult =
      this.stats.nyxShroudRank > 0 && dist(this.player.x, this.player.y, e.x, e.y) > 220
        ? 1 + 0.25 * this.stats.nyxShroudRank
        : 1;
    const hasAffliction =
      e.state === 'STAGGERED' ||
      e.burnTimer > 0 ||
      e.chillTimer > 0 ||
      e.soakTimer > 0 ||
      e.poisonTimer > 0 ||
      e.charmTimer > 0 ||
      e.hexTimer > 0;
    const nemesisMult =
      this.stats.nemesisMarkRank > 0 && hasAffliction ? 1 + 0.25 * this.stats.nemesisMarkRank : 1;
    const boreasMult =
      this.stats.boreasGaleRank > 0 && e.chillTimer > 0 ? 1 + 0.2 * this.stats.boreasGaleRank : 1;
    const cerberusBossMult =
      this.stats.cerberusBiteRank > 0 && e.isBoss ? 1 + 0.1 * this.stats.cerberusBiteRank : 1;
    const nikeDmgMult =
      this.stats.nikeTriumphRank > 0 &&
      (this.player.hp >= this.player.maxHp || this.player.hp >= Math.ceil(this.player.maxHp * 0.75))
        ? 1 + 0.2 * this.stats.nikeTriumphRank
        : 1;
    const gildedMult = (e.gildedTimer ?? 0) > 0 ? 1.35 : 1;
    const baseFinal = e.state === 'STAGGERED' ? amount * 1.4 : amount;
    const vsCritChance =
      this.stats.vsCloverRank >= 2 ? 0.32 : this.stats.vsCloverRank === 1 ? 0.18 : 0;
    const bloodMoonCritChance = this.bloodMoonActiveTimer > 0 ? 0.25 : 0;
    const totalCritChance = Math.min(0.85, vsCritChance + bloodMoonCritChance);
    const isVsCrit = totalCritChance > 0 && Math.random() < totalCritChance;
    const vsCritMult = isVsCrit ? 2.0 : 1;
    const finalDmg = Math.round(
      baseFinal *
        soakMult *
        charmMult *
        hexMult *
        nyxOuterMult *
        nemesisMult *
        boreasMult *
        cerberusBossMult *
        nikeDmgMult *
        gildedMult *
        vsCritMult
    );
    if (this.stats.cerberusBiteRank > 0) {
      e.burnTimer = Math.max(e.burnTimer, 1.8);
      this.spawnShapeBurst(e.x, e.y, 'FLAME', 3, ['#f97316', '#ef4444', '#facc15'], 135, 0.85, 1, true);
      if (Math.random() < 0.35) {
        this.addElemental3dFx('FIRE', e.x, e.y, 26);
      }
    }
    if (this.stats.goldenMidasTouchRank > 0 && e.hp > 0) {
      const midasChance = this.stats.goldenMidasTouchRank >= 2 ? 0.28 : 0.16;
      if (Math.random() < midasChance) {
        const wasGilded = (e.gildedTimer ?? 0) > 0;
        e.gildedTimer = 2.8;
        this.spawnShapeBurst(e.x, e.y, 'STAR', 4, ['#fef08a', '#facc15', '#eab308'], 185, 0.9);
        if (!wasGilded) {
          this.addFloatingText(e.x, e.y - e.radius - 20, 'GILDED!', '#fde047', 0.95, '#b45309');
        }
      }
    }
    if (this.stats.nemesisMarkRank > 0 && hasAffliction && this.nemesisFlashCooldown <= 0) {
      this.nemesisFlashCooldown = 0.08;
      this.spawnShapeBurst(e.x, e.y, 'SPARK', 4, ['#f43f5e', '#a855f7', '#ffffff'], 200, 0.9);
    }
    e.hp -= finalDmg;
    e.hitFlashTimer = 0.075;
    e.squashX = 1.22;
    e.squashY = 0.8;
    const kbFactor = e.isBoss ? 0.16 : 1;
    e.vx += kbX * kbFactor;
    e.vy += kbY * kbFactor;

    this.incrementCombo();
    this.recordSoulHeartHit();
    soundEngine.playHit(isHeavy || isVsCrit);
    hapticsEngine.hit(isHeavy || isVsCrit);

    const isCrit = e.state === 'STAGGERED' || isHeavy || isVsCrit;
    if (isVsCrit) {
      const critCols =
        this.bloodMoonActiveTimer > 0
          ? ['#fb7185', '#ef4444', '#fef08a']
          : this.stats.vsCloverRank > 0
            ? ['#4ade80', '#facc15', '#fef08a']
            : ['#fef08a', '#facc15'];
      this.spawnShapeBurst(e.x, e.y, 'STAR', 5, critCols, 210, 1.0);
      this.addFloatingText(e.x, e.y - e.radius - 26, 'CRIT!', '#fde047', 1.12, '#b45309');
    } else if (isHeavy && this.stats.damageMult > 1.08) {
      this.spawnShapeBurst(e.x, e.y, 'SPARK', 3, ['#fef08a', '#f59e0b'], 175, 0.85);
    }
    const visElem = element ?? fxElement;
    const elemTextColor: Record<WeaponElement, string> = {
      FIRE: '#fdba74',
      WATER: '#67e8f9',
      ICE: '#bae6fd',
      VENOM: '#86efac',
      LIGHTNING: '#fef08a',
    };
    const elemShadowColor: Record<WeaponElement, string> = {
      FIRE: '#c2410c',
      WATER: '#0e7490',
      ICE: '#0369a1',
      VENOM: '#15803d',
      LIGHTNING: '#a16207',
    };
    this.addFloatingText(
      e.x + (Math.random() - 0.5) * 18,
      e.y - e.radius - 8,
      `${finalDmg}`,
      isCrit ? '#fbbf24' : visElem ? elemTextColor[visElem] : '#f8fafc',
      isCrit ? 1.2 : visElem ? 1.08 : 1,
      visElem ? elemShadowColor[visElem] : undefined
    );
    if (element) {
      this.spawnElementBurst(e.x, e.y, element, isHeavy ? 15 : 10, 235);
      this.applyWeaponElement(e, finalDmg, element);
    } else if (fxElement) {
      this.spawnElementBurst(e.x, e.y, fxElement, isHeavy ? 12 : 8, 220);
    } else {
      this.spawnBurst(e.x, e.y, isHeavy ? 14 : 8, isHeavy ? '#fbbf24' : '#ef4444', 210);
    }

    // Frostfire Convergence (FROSTFIRE_TEMPEST): Thermal shockwave when Fire meets Ice/Water
    if (this.stats.frostfireTempestRank > 0 && !this.frostfireLock && e.hp > 0) {
      const hitIsCold = element === 'ICE' || element === 'WATER' || fxElement === 'ICE' || fxElement === 'WATER';
      const hitIsFire = element === 'FIRE' || fxElement === 'FIRE';
      const triggeredThermal =
        (e.burnTimer > 0 && (hitIsCold || e.chillTimer > 0)) ||
        ((e.chillTimer > 0 || e.soakTimer > 0) && hitIsFire);
      if (triggeredThermal) {
        this.frostfireLock = true;
        try {
          e.burnTimer = Math.max(0, e.burnTimer - 1.2);
          e.chillTimer = Math.max(0, e.chillTimer - 1.2);
          const ffRank = this.stats.frostfireTempestRank;
          const ffRadius = 115 + ffRank * 30;
          const ffDmg = Math.round((28 + ffRank * 20) * this.stats.damageMult);
          this.addShockwave({
            x: e.x,
            y: e.y,
            maxRadius: ffRadius,
            life: 0.3,
            maxLife: 0.3,
            color: '#38bdf8',
            lineWidth: 8,
          });
          this.addShockwave({
            x: e.x,
            y: e.y,
            maxRadius: ffRadius * 0.65,
            life: 0.22,
            maxLife: 0.22,
            color: '#f97316',
            lineWidth: 6,
          });
          this.spawnElementBurst(e.x - 14, e.y, 'FIRE', 10, 240);
          this.spawnElementBurst(e.x + 14, e.y, 'ICE', 10, 240);
          this.addComicCallout(e.x, e.y - e.radius - 30, 'FROSTFIRE!', '#bae6fd', '#ea580c', 1.0);
          const ffSnap = this.borrowEnemySnap();
          try {
            for (const other of ffSnap) {
              if (other.hp <= 0) continue;
              if (dist(e.x, e.y, other.x, other.y) <= ffRadius + other.radius) {
                const kbAng = Math.atan2(other.y - e.y, other.x - e.x);
                this.damageEnemy(other, ffDmg, Math.cos(kbAng) * 200, Math.sin(kbAng) * 200, true, true);
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
        } finally {
          this.frostfireLock = false;
        }
      }
    }

    // Poseidon's Geyser (POSEIDON_RIPTIDE)
    if (
      this.stats.poseidonRiptideRank > 0 &&
      !this.geyserLock &&
      this.geyserCooldown <= 0 &&
      this.deathBurstDepth === 0 &&
      Math.random() < (this.stats.poseidonRiptideRank >= 2 ? 0.38 : 0.22)
    ) {
      this.triggerPoseidonGeyser(e.x, e.y, this.stats.poseidonRiptideRank);
    }

    // Boss phase 2 transition at 50% HP
    if (e.isBoss && e.phase === 1 && e.hp > 0 && e.hp <= e.maxHp * 0.5) {
      e.phase = 2;
      e.speed *= 1.32;
      if (e.state === 'STAGGERED' || e.state === 'RECOVER') {
        e.state = 'CHASE';
        e.stateTimer = 0.2;
        e.telegraphKind = 'NONE';
      }
      soundEngine.playBossPhase();
      hapticsEngine.bossPhase();
      this.addTrauma(0.6);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.08);
      this.addShockwave({
        x: e.x,
        y: e.y,
        maxRadius: 320,
        life: 0.48,
        maxLife: 0.48,
        color: '#ef4444',
        lineWidth: 14,
      });
      this.spawnBurst(e.x, e.y, 38, '#ef4444', 360);
      this.addComicCallout(e.x, e.y - e.radius - 36, 'ENRAGED!', '#facc15', '#dc2626', 1.45);
      const enrageOrbs = 12;
      for (let k = 0; k < enrageOrbs; k++) {
        this.fireProjectile(e.x, e.y, (Math.PI * 2 * k) / enrageOrbs, 340, 18, '#ef4444', 10.5);
      }
      if (dist(e.x, e.y, this.player.x, this.player.y) < 240) {
        const pushAng = Math.atan2(this.player.y - e.y, this.player.x - e.x);
        this.player.vx += Math.cos(pushAng) * 520;
        this.player.vy += Math.sin(pushAng) * 520;
      }
    }

    if (e.hp <= 0) {
      this.enemyById.delete(e.id);
      if (this.activeBoss === e) this.activeBoss = null;
      const idx = this.enemies.indexOf(e);
      if (idx !== -1) swapRemove(this.enemies, idx);
      this.handleEnemyDeath(e);
    }
  }

  private applyWeaponElement(e: EnemyEntity, dmg: number, element: WeaponElement): void {
    if (element === 'FIRE') {
      e.burnTimer = Math.max(e.burnTimer, 2.8);
      this.addShockwave({
        x: e.x,
        y: e.y,
        maxRadius: e.radius + 36,
        life: 0.18,
        maxLife: 0.18,
        color: '#f97316',
        lineWidth: 5,
      });
    } else if (element === 'WATER') {
      e.soakTimer = Math.max(e.soakTimer, 3.4);
      const splashR = 118;
      this.addShockwave({
        x: e.x,
        y: e.y,
        maxRadius: splashR,
        life: 0.26,
        maxLife: 0.26,
        color: '#06b6d4',
        lineWidth: 7,
      });
      this.spawnElementBurst(e.x, e.y, 'WATER', 14, 260);
      const splashDmg = Math.max(8, Math.round(dmg * 0.35));
      const waterSnap = this.borrowEnemySnap();
      try {
        for (const other of waterSnap) {
          if (other.id === e.id || other.hp <= 0) continue;
          if (dist(e.x, e.y, other.x, other.y) <= splashR + other.radius) {
            other.soakTimer = Math.max(other.soakTimer, 3.0);
            const ang = Math.atan2(other.y - e.y, other.x - e.x);
            this.damageEnemy(other, splashDmg, Math.cos(ang) * 210, Math.sin(ang) * 210, false, true, undefined, 'WATER');
          }
        }
      } finally {
        this.releaseEnemySnap();
      }
    } else if (element === 'ICE') {
      e.chillTimer = Math.max(e.chillTimer, 3.0);
      this.addShockwave({
        x: e.x,
        y: e.y,
        maxRadius: e.radius + 42,
        life: 0.2,
        maxLife: 0.2,
        color: '#38bdf8',
        lineWidth: 5,
      });
    } else if (element === 'VENOM') {
      e.poisonTimer = Math.max(e.poisonTimer, 3.5);
      this.addShockwave({
        x: e.x,
        y: e.y,
        maxRadius: e.radius + 36,
        life: 0.2,
        maxLife: 0.2,
        color: '#22c55e',
        lineWidth: 5,
      });
    } else if (element === 'LIGHTNING') {
      const chainBase = Math.max(8, Math.round(dmg * 0.42));
      const candidates: EnemyEntity[] = [];
      this.findNearestEnemies(e.x, e.y, 235, 2, candidates, e.id);

      for (const target of candidates) {
        this.addLightningArc({
          x1: e.x,
          y1: e.y,
          x2: target.x,
          y2: target.y,
          life: 0.16,
          maxLife: 0.16,
        });
        this.spawnElementBurst(target.x, target.y, 'LIGHTNING', 7, 195);
        const chainDmg = target.soakTimer > 0 ? Math.round(chainBase * 1.25) : chainBase;
        this.damageEnemy(target, chainDmg, 0, 0, false, true, undefined, 'LIGHTNING');
      }
    }
  }

  private handleEnemyDeath(e: EnemyEntity): void {
    soundEngine.playEnemyDie(e.isBoss);
    this.runStats.enemiesSlain++;

    // Ares' Bloodlust (ARES_CARNAGE): kill stacking surge
    if (this.stats.aresCarnageRank > 0) {
      const maxStacks = this.stats.aresCarnageRank >= 2 ? 14 : 8;
      this.aresStacks = Math.min(maxStacks, this.aresStacks + 1);
      this.aresTimer = 4.5;
    }

    // Bloodletter Seal: restore 1 Heart every N kills
    if (this.stats.killHealThreshold > 0) {
      this.killHealCounter++;
      if (this.graphicsQuality !== 'LOW') {
        this.spawnShapeBurst(e.x, e.y, 'HEART', 2, ['#ef4444', '#fb7185'], 135, 0.8);
      }
      if (this.killHealCounter >= this.stats.killHealThreshold) {
        this.killHealCounter = 0;
        this.healPlayer(1);
        this.addShockwave({
          x: this.player.x,
          y: this.player.y,
          maxRadius: 96,
          life: 0.28,
          maxLife: 0.28,
          color: '#ef4444',
          lineWidth: 6,
        });
        this.spawnShapeBurst(this.player.x, this.player.y, 'HEART', 8, ['#ef4444', '#fda4af', '#ffffff'], 185, 1.05);
      }
    }

    if (e.isBoss) {
      this.runStats.bossesDefeated++;
      this.hitstopTimer = 0.08;
      this.addTrauma(0.65);
      this.addShockwave({
        x: e.x,
        y: e.y,
        maxRadius: 340,
        life: 0.55,
        maxLife: 0.55,
        color: '#fbbf24',
        lineWidth: 14,
      });
      this.spawnBurst(e.x, e.y, 55, '#fbbf24', 390);
      this.spawnBurst(e.x, e.y, 35, '#ef4444', 280);
      this.addComicCallout(e.x, e.y - 30, 'K.O.!', '#fef08a', '#dc2626', 1.5);
      if (this.stats.phoenixAshRank > 0) {
        this.healPlayer(1);
        this.addElementalFx({
          kind: 'PHOENIX_WINGS',
          x: this.player.x,
          y: this.player.y,
          angle: 0,
          radius: 78,
          life: 0.5,
          maxLife: 0.5,
          color: '#f97316',
        });
        this.spawnShapeBurst(this.player.x, this.player.y, 'FLAME', 14, ['#f97316', '#facc15', '#ef4444'], 210);
        this.spawnShapeBurst(this.player.x, this.player.y, 'HEART', 6, ['#fb923c', '#fef08a'], 180);
      }
      // Drop Boss Tome Chest & generous XP gem burst
      this.bossChests.push({
        id: this.nextId++,
        x: clamp(e.x, 120, ARENA_W - 120),
        y: clamp(e.y, 120, ARENA_H - 120),
        radius: 22,
        bobPhase: 0,
      });
      const gildedXpMult = (e.gildedTimer ?? 0) > 0 ? 2 : 1;
      const bossGemXp = Number((45 * 0.93 * gildedXpMult).toFixed(2));
      this.spawnXpGem(e.x - 24, e.y + 18, bossGemXp, 'LARGE');
      this.spawnXpGem(e.x + 24, e.y + 18, bossGemXp, 'LARGE');
      if (this.weaponDrops.length < 2) {
        this.spawnWeaponDrop(e.x, e.y - 42);
      }
      this.spawnPowerUp(e.x, e.y + 42);
    } else {
      this.addTrauma(0.14);
      this.spawnBurst(e.x, e.y, 18, '#f97316', 240);

      // XP Gem Drop (7% reduced; doubled by Midas's Gilded Touch!)
      const isHeavyElite =
        e.kind === 'BASTION' ||
        e.kind === 'CHARGER' ||
        e.kind === 'CYCLOPS_BRUTE' ||
        e.kind === 'MINOTAUR_AXE' ||
        e.kind === 'MEDUSA' ||
        e.kind === 'HADES_DOG' ||
        e.kind === 'FORGE_CRUSHER';
      const isMediumElite =
        e.kind === 'ACOLYTE' ||
        e.kind === 'SIREN' ||
        e.kind === 'MYRMIDON' ||
        e.kind === 'CENTAUR' ||
        e.kind === 'STYGIAN_REAPER';
      const isGilded = (e.gildedTimer ?? 0) > 0;
      const xpTier: XpGemPickup['tier'] =
        isHeavyElite || e.isElite || isGilded ? 'LARGE' : isMediumElite ? 'MEDIUM' : 'SMALL';
      const baseXpVal = isHeavyElite ? 26 : isMediumElite ? 16 : 10;
      const rawXpVal = (e.isElite ? baseXpVal * 1.65 : baseXpVal) * (isGilded ? 2 : 1);
      const xpVal = Number((rawXpVal * 0.93).toFixed(2));
      this.spawnXpGem(e.x, e.y, xpVal, xpTier);
      if (isGilded) {
        this.spawnShapeBurst(e.x, e.y, 'STAR', 8, ['#fef08a', '#facc15', '#eab308'], 225, 1.0);
        this.addFloatingText(e.x, e.y - 18, '2X GOLD XP!', '#fde047', 1.0, '#b45309');
      }

      // Power-ups drop only from killing enemies (higher chance from elites + Tyche's Dice luck)
      const luckMult = 1 + this.stats.vsCloverRank * 0.45;
      const puChance = (e.isElite ? 0.14 : 0.05) * luckMult;
      if (this.powerUps.length < 3 && Math.random() < puChance) {
        this.spawnPowerUp(e.x, e.y);
      } else if (this.weaponDrops.length < 2 && Math.random() < 0.022 * luckMult) {
        this.spawnWeaponDrop(e.x, e.y);
      }
    }

    // On-death elemental & soulfire bursts (recursion-guarded)
    if (this.deathBurstDepth < 3) {
      this.deathBurstDepth++;
      try {
        // Venom Nova (VENOM_NOVA_RING): Poisoned foes burst in toxic green nova
        if (this.stats.venomNovaRingRank > 0 && e.poisonTimer > 0) {
          const rank = this.stats.venomNovaRingRank;
          const venomR = 125 + rank * 28;
          const venomDmg = Math.round((22 + rank * 16) * this.stats.damageMult);
          this.addShockwave({
            x: e.x,
            y: e.y,
            maxRadius: venomR,
            life: 0.28,
            maxLife: 0.28,
            color: '#22c55e',
            lineWidth: 8,
          });
          this.spawnElementBurst(e.x, e.y, 'VENOM', 18, 255);
          this.spawnShapeBurst(e.x, e.y, 'BUBBLE', 8, ['#86efac', '#22c55e', '#bef264'], 220, 1.05, 1, true);
          const snap = this.borrowEnemySnap();
          try {
            for (const other of snap) {
              if (other.hp <= 0) continue;
              if (dist(e.x, e.y, other.x, other.y) <= venomR + other.radius) {
                other.poisonTimer = Math.max(other.poisonTimer, 3.2);
                const ang = Math.atan2(other.y - e.y, other.x - e.x);
                this.damageEnemy(other, venomDmg, Math.cos(ang) * 140, Math.sin(ang) * 140, false, true, undefined, 'VENOM');
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
        }
        // Hades' Toll (HADES_HARVEST): Slain enemies detonate in underworld soulfire
        if (this.stats.hadesHarvestRank > 0) {
          const rank = this.stats.hadesHarvestRank;
          const detR = 120 + rank * 22;
          const detDmg = Math.round(24 * rank * this.stats.damageMult);
          this.addShockwave({
            x: e.x,
            y: e.y,
            maxRadius: detR,
            life: 0.28,
            maxLife: 0.28,
            color: '#a855f7',
            lineWidth: 8,
          });
          this.addElemental3dFx('SOULFIRE', e.x, e.y, Math.min(54, detR * 0.38));
          this.spawnShapeBurst(e.x, e.y, 'FLAME', 16, ['#a855f7', '#ec4899', '#f97316'], 255, 1.15, 1, true);
          this.spawnShapeBurst(e.x, e.y, 'SPARK', 8, ['#e9d5ff', '#facc15'], 235, 1, 1, true);
          const snap = this.borrowEnemySnap();
          try {
            for (const other of snap) {
              if (other.hp <= 0) continue;
              if (dist(e.x, e.y, other.x, other.y) <= detR + other.radius) {
                const ang = Math.atan2(other.y - e.y, other.x - e.x);
                this.damageEnemy(other, detDmg, Math.cos(ang) * 210, Math.sin(ang) * 210, false, true);
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
        }

        // Stolen Flame (PROMETHEUS_FIRE): Burning enemies burst into scorching embers on death
        if (this.stats.prometheusFireRank > 0 && e.burnTimer > 0) {
          const rank = this.stats.prometheusFireRank;
          const fireR = 115;
          const fireDmg = Math.round(18 * rank * this.stats.damageMult);
          this.addShockwave({
            x: e.x,
            y: e.y,
            maxRadius: fireR,
            life: 0.26,
            maxLife: 0.26,
            color: '#f97316',
            lineWidth: 7,
          });
          this.addShockwave({
            x: e.x,
            y: e.y,
            maxRadius: fireR * 0.58,
            life: 0.18,
            maxLife: 0.18,
            color: '#facc15',
            lineWidth: 4,
          });
          this.spawnElementBurst(e.x, e.y, 'FIRE', 18, 255);
          this.spawnShapeBurst(e.x, e.y, 'SPARK', 8, ['#fef08a', '#f97316'], 240, 1, 1, true);
          const snap = this.borrowEnemySnap();
          try {
            for (const other of snap) {
              if (other.hp <= 0) continue;
              if (dist(e.x, e.y, other.x, other.y) <= fireR + other.radius) {
                other.burnTimer = Math.max(other.burnTimer, 2.6);
                this.damageEnemy(other, fireDmg, 0, 0, false, true, undefined, 'FIRE');
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
        }

        // Winter's Bite (BOREAS_GALE): Chilled enemies shatter into ice shards & wind gusts on death
        if (this.stats.boreasGaleRank > 0 && e.chillTimer > 0) {
          const rank = this.stats.boreasGaleRank;
          const iceR = 120;
          const iceDmg = Math.round(20 * rank * this.stats.damageMult);
          this.addShockwave({
            x: e.x,
            y: e.y,
            maxRadius: iceR,
            life: 0.26,
            maxLife: 0.26,
            color: '#38bdf8',
            lineWidth: 7,
          });
          this.addElementalFx({
            kind: 'WIND_SWIRL',
            x: e.x,
            y: e.y,
            angle: Math.random() * Math.PI * 2,
            radius: iceR * 0.65,
            life: 0.28,
            maxLife: 0.28,
            color: '#bae6fd',
          });
          this.addElemental3dFx('WIND', e.x, e.y, 40);
          this.spawnElementBurst(e.x, e.y, 'ICE', 18, 265);
          this.spawnShapeBurst(e.x, e.y, 'GUST', 9, ['#bae6fd', '#e0f2fe', '#ffffff'], 245, 1, 1, true);
          const snap = this.borrowEnemySnap();
          try {
            for (const other of snap) {
              if (other.hp <= 0) continue;
              if (dist(e.x, e.y, other.x, other.y) <= iceR + other.radius) {
                other.chillTimer = Math.max(other.chillTimer, 2.5);
                this.damageEnemy(other, iceDmg, 0, 0, false, true, undefined, 'ICE');
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
        }
      } finally {
        this.deathBurstDepth--;
      }
    }

    const baseScore = e.isBoss
      ? 1200
      : e.kind === 'CYCLOPS_BRUTE'
      ? 190
      : e.kind === 'FORGE_CRUSHER'
      ? 175
      : e.kind === 'MINOTAUR_AXE'
      ? 170
      : e.kind === 'MEDUSA' || e.kind === 'HADES_DOG'
      ? 165
      : e.kind === 'CHARGER' || e.kind === 'BASTION'
      ? 160
      : e.kind === 'STYGIAN_REAPER'
      ? 155
      : e.kind === 'CENTAUR'
      ? 150
      : e.kind === 'ARACHNE'
      ? 135
      : e.kind === 'MYRMIDON' || e.kind === 'SATYR' || e.kind === 'SIREN'
      ? 130
      : e.kind === 'HYDRA_SPAWN'
      ? 110
      : 100;
    const mult = 1 + Math.min(2, this.comboCount * 0.05);
    this.runStats.score += Math.round(baseScore * mult * this.getDifficultyConfig().scoreMult);
  }

  private damagePlayer(_amount: number, sourceX: number, sourceY: number): void {
    const p = this.player;
    if (p.hp <= 0 || p.invulnTimer > 0 || this.achillesLeapTimer > 0 || this.activePowerUp?.kind === 'AEGIS_WARD') return;

    // Nyx's Veil (NYX_SHROUD): Phase-dodge incoming hit & unleash shadow nova
    if (
      this.stats.nyxShroudRank > 0 &&
      Math.random() < (this.stats.nyxShroudRank >= 2 ? 0.25 : 0.15)
    ) {
      p.invulnTimer = 0.7;
      p.hitFlashTimer = 0.1;
      soundEngine.playDash();
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: 165,
        life: 0.3,
        maxLife: 0.3,
        color: '#a855f7',
        lineWidth: 9,
      });
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: 95,
        life: 0.2,
        maxLife: 0.2,
        color: '#e9d5ff',
        lineWidth: 5,
      });
      this.spawnShapeBurst(p.x, p.y, 'STAR', 12, ['#c084fc', '#e9d5ff', '#312e81'], 260, 1.15);
      this.spawnShapeBurst(p.x, p.y, 'SPARK', 12, ['#a855f7', '#faf5ff'], 290);
      this.addComicCallout(p.x, p.y - 34, 'SHADOW DODGE!', '#e9d5ff', '#7e22ce', 0.95);
      const dodgeDmg = Math.round(22 * this.stats.nyxShroudRank * this.stats.damageMult);
      const snap = this.borrowEnemySnap();
      try {
        for (const e of snap) {
          if (e.hp <= 0) continue;
          if (dist(p.x, p.y, e.x, e.y) <= 155 + e.radius) {
            const kbAng = Math.atan2(e.y - p.y, e.x - p.x);
            this.damageEnemy(e, dodgeDmg, Math.cos(kbAng) * 260, Math.sin(kbAng) * 260, true, true);
          }
        }
      } finally {
        this.releaseEnemySnap();
      }
      return;
    }

    if (this.phalanxShieldTimer > 0) {
      p.invulnTimer = Math.max(p.invulnTimer, 0.25);
      soundEngine.playShieldClang();
      this.spawnBurst(p.x, p.y, 12, '#38bdf8', 220);
      this.addComicCallout(p.x, p.y - 34, 'BLOCKED!', '#e0f2fe', '#0284c7', 0.95);
      return;
    }

    // Erymanthian Boar Form Tough Hide: 22% block chance (36% while charging/attacking)
    if (
      this.selectedHero === 'SHIFTER' &&
      this.shifterForm === 'BOAR' &&
      Math.random() < (p.attackTimer > 0 ? 0.36 : 0.22)
    ) {
      p.invulnTimer = Math.max(p.invulnTimer, 0.32);
      soundEngine.playShieldClang();
      this.spawnBurst(p.x, p.y, 12, '#ea580c', 200);
      this.addComicCallout(p.x, p.y - 34, 'TOUGH HIDE!', '#fdba74', '#9a3412', 0.92);
      return;
    }

    if (p.holyShieldReady) {
      p.holyShieldReady = false;
      p.holyShieldTimer = this.stats.holyShieldCooldown;
      p.invulnTimer = 0.85;
      soundEngine.playShieldClang();
      this.addTrauma(0.25);
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: 140,
        life: 0.28,
        maxLife: 0.28,
        color: '#38bdf8',
        lineWidth: 8,
      });
      this.spawnBurst(p.x, p.y, 18, '#38bdf8', 240);
      this.addComicCallout(p.x, p.y - 36, 'AEGIS BLOCK!', '#e0f2fe', '#0284c7', 1.05);
      this.emitHudSnapshot();
      return;
    }

    if (p.soulHearts > 0) {
      p.soulHearts = Math.max(0, p.soulHearts - 1);
      this.spawnBurst(p.x, p.y, 14, '#38bdf8', 220);
      this.addFloatingText(p.x, p.y - 24, 'SHIELD BROKEN!', '#38bdf8', 1.2);
    } else {
      p.hp = Math.max(0, p.hp - 1);
      this.spawnBurst(p.x, p.y, 16, '#ef4444', 230);
      this.addFloatingText(p.x, p.y - 24, '-1 HEART', '#ef4444', 1.25);
    }

    p.invulnTimer = 1.0;
    p.hitFlashTimer = 0.16;
    p.squashX = 0.78;
    p.squashY = 1.25;
    this.comboCount = 0;

    const ang = Math.atan2(p.y - sourceY, p.x - sourceX);
    p.vx += Math.cos(ang) * 290;
    p.vy += Math.sin(ang) * 290;

    // Brief protective knockback pulse around player on hit
    for (const e of this.enemies) {
      if (e.isBoss || e.hp <= 0) continue;
      if (dist(p.x, p.y, e.x, e.y) <= 130 + e.radius) {
        const kbAng = Math.atan2(e.y - p.y, e.x - p.x);
        e.vx += Math.cos(kbAng) * 240;
        e.vy += Math.sin(kbAng) * 240;
      }
    }

    soundEngine.playPlayerHurt();
    hapticsEngine.hurt();
    this.addTrauma(0.42);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
    this.emitHudSnapshot();

    // Aegis Retribution (VENGEANCE_THORNS): Counter-shockwave & radial bolts on damage
    if (p.hp > 0 && this.stats.vengeanceThornsRank > 0) {
      const rank = this.stats.vengeanceThornsRank;
      const shockR = 175;
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: shockR,
        life: 0.3,
        maxLife: 0.3,
        color: '#ef4444',
        lineWidth: 9,
      });
      this.addComicCallout(p.x, p.y - 42, 'RETRIBUTION!', '#fef08a', '#dc2626', 1.0);
      const thornSnap = this.borrowEnemySnap();
      try {
        for (const e of thornSnap) {
          if (e.hp <= 0) continue;
          if (dist(p.x, p.y, e.x, e.y) <= shockR + e.radius) {
            const kbAng = Math.atan2(e.y - p.y, e.x - p.x);
            if (!e.isBoss) {
              e.state = 'STAGGERED';
              e.stateTimer = 0.85;
              e.telegraphKind = 'NONE';
            }
            this.damageEnemy(
              e,
              Math.round(18 * rank * this.stats.damageMult),
              Math.cos(kbAng) * 320,
              Math.sin(kbAng) * 320,
              true,
              true
            );
          }
        }
      } finally {
        this.releaseEnemySnap();
      }
      const boltCount = 6 * rank;
      const boltDmg = Math.round(18 * this.stats.damageMult);
      for (let b = 0; b < boltCount; b++) {
        const bAng = (Math.PI * 2 * b) / boltCount;
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(bAng) * 18,
          y: p.y + Math.sin(bAng) * 18,
          vx: Math.cos(bAng) * 620,
          vy: Math.sin(bAng) * 620,
          radius: 8,
          damage: boltDmg,
          fromPlayer: true,
          deflected: false,
          life: 0.85,
          maxLife: 0.85,
          color: '#f87171',
          trail: [],
          shape: 'STONE',
        });
      }
    }

    // Phoenix Mantle (PHOENIX_ASH): Taking damage erupts in fiery phoenix wings & ash
    if (p.hp > 0 && this.stats.phoenixAshRank > 0) {
      const rank = this.stats.phoenixAshRank;
      const ashR = 185;
      const ashDmg = Math.round(16 * rank * this.stats.damageMult);
      this.addElementalFx({
        kind: 'PHOENIX_WINGS',
        x: p.x,
        y: p.y,
        angle: p.aimAngle,
        radius: 86,
        life: 0.45,
        maxLife: 0.45,
        color: '#f97316',
      });
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: ashR,
        life: 0.34,
        maxLife: 0.34,
        color: '#f97316',
        lineWidth: 9,
      });
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: ashR * 0.56,
        life: 0.22,
        maxLife: 0.22,
        color: '#facc15',
        lineWidth: 5,
      });
      this.spawnElementBurst(p.x, p.y, 'FIRE', 26, 285);
      this.spawnShapeBurst(p.x, p.y, 'STAR', 10, ['#fef08a', '#f97316'], 250, 1.05, 1, true);
      this.addComicCallout(p.x, p.y - 46, 'PHOENIX!', '#fef08a', '#ea580c', 1.05);
      const ashSnap = this.borrowEnemySnap();
      try {
        for (const e of ashSnap) {
          if (e.hp <= 0) continue;
          if (dist(p.x, p.y, e.x, e.y) <= ashR + e.radius) {
            e.burnTimer = Math.max(e.burnTimer, 3.0);
            const kbAng = Math.atan2(e.y - p.y, e.x - p.x);
            this.damageEnemy(e, ashDmg, Math.cos(kbAng) * 230, Math.sin(kbAng) * 230, false, true);
          }
        }
      } finally {
        this.releaseEnemySnap();
      }
    }

    if (p.hp <= 0) {
      this.callbacks.onGameOver({ ...this.runStats });
    }
  }

  private healPlayer(hearts: number): void {
    const prev = this.player.hp;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + hearts);
    const gained = Math.round(this.player.hp - prev);
    if (gained > 0) {
      this.addFloatingText(this.player.x, this.player.y - 26, `+${gained} ♥`, '#10b981', 1.05);
      this.addShockwave({
        x: this.player.x,
        y: this.player.y,
        maxRadius: 72,
        life: 0.24,
        maxLife: 0.24,
        color: '#10b981',
        lineWidth: 5,
      });
      this.spawnShapeBurst(this.player.x, this.player.y, 'HEART', 5, ['#34d399', '#6ee7b7', '#ffffff'], 155, 0.95);
    }
  }

  private gainSoulHeart(count = 1): void {
    if (this.player.hp <= 0) return;
    const prev = this.player.soulHearts;
    this.player.soulHearts = Math.min(1, this.player.soulHearts + count);
    const gained = this.player.soulHearts - prev;
    if (gained > 0) {
      this.addFloatingText(this.player.x, this.player.y - 32, '+1 HEART SHIELD', '#38bdf8', 1.05);
      this.addShockwave({
        x: this.player.x,
        y: this.player.y,
        maxRadius: 84,
        life: 0.28,
        maxLife: 0.28,
        color: '#38bdf8',
        lineWidth: 6,
      });
      this.spawnShapeBurst(this.player.x, this.player.y, 'STAR', 6, ['#38bdf8', '#facc15', '#ffffff'], 175, 1.0);
    }
  }

  private queueSoulHeartAfterHits(): void {
    if (this.pendingSoulHeartCharges === 0) {
      this.pendingSoulHeartHits = 0;
    }
    this.pendingSoulHeartCharges += 1;
  }

  private recordSoulHeartHit(): void {
    const p = this.player;
    const hitReq = 200;
    if (this.pendingSoulHeartCharges > 0) {
      this.pendingSoulHeartHits++;
      if (this.pendingSoulHeartHits >= hitReq) {
        this.pendingSoulHeartHits -= hitReq;
        this.pendingSoulHeartCharges--;
        if (this.pendingSoulHeartCharges === 0) {
          this.pendingSoulHeartHits = 0;
        }
        this.gainSoulHeart(1);
        this.spawnBurst(p.x, p.y, 14, '#38bdf8', 190);
      }
    }
    if (this.stats.deflectHeal > 0) {
      this.deflectSoulCounter++;
      if (this.deflectSoulCounter >= hitReq) {
        this.deflectSoulCounter = 0;
        this.gainSoulHeart(1);
        this.spawnBurst(p.x, p.y, 12, '#38bdf8', 175);
      }
    }
    if (this.selectedHero === 'SCYTHE' && this.stats.soulHarvestRank > 0) {
      this.scytheCatchCounter++;
      if (this.scytheCatchCounter >= hitReq) {
        this.scytheCatchCounter = 0;
        this.gainSoulHeart(1);
        this.spawnBurst(p.x, p.y, 12, '#a855f7', 175);
      }
    }
    if (this.selectedHero === 'SHIELD' && this.stats.shieldBastionRank > 0) {
      this.shieldHitSoulCounter++;
      if (this.shieldHitSoulCounter >= hitReq) {
        this.shieldHitSoulCounter = 0;
        this.gainSoulHeart(1);
        this.spawnBurst(p.x, p.y, 12, '#38bdf8', 175);
      }
    }
    if (this.selectedHero === 'SPEAR' && this.stats.spartanLaconiaRank > 0) {
      this.spartanKillCounter++;
      if (this.spartanKillCounter >= hitReq) {
        this.spartanKillCounter = 0;
        this.gainSoulHeart(1);
        this.spawnBurst(p.x, p.y, 12, '#dc2626', 175);
      }
    }
    if (this.selectedHero === 'STAFF' && this.stats.circeSoulBondRank > 0) {
      this.circeKillCounter++;
      if (this.circeKillCounter >= hitReq) {
        this.circeKillCounter = 0;
        this.gainSoulHeart(1);
        this.spawnBurst(p.x, p.y, 12, '#2dd4bf', 180);
      }
    }
    if (this.selectedHero === 'SEER' && this.stats.seerAscensionRank > 0) {
      this.seerKillSoulCounter++;
      if (this.seerKillSoulCounter >= hitReq) {
        this.seerKillSoulCounter = 0;
        this.gainSoulHeart(1);
        this.spawnBurst(p.x, p.y, 12, '#fde047', 180);
      }
    }
    if (this.selectedHero === 'WHIP' && this.stats.whipChimeraFuryRank > 0) {
      this.whipKillSoulCounter++;
      if (this.whipKillSoulCounter >= hitReq) {
        this.whipKillSoulCounter = 0;
        this.gainSoulHeart(1);
        this.spawnBurst(p.x, p.y, 12, '#f59e0b', 180);
      }
    }
    if (this.selectedHero === 'SHIFTER' && this.stats.shifterMorphBurstRank > 0) {
      this.shifterMorphSoulHitCounter++;
      if (this.shifterMorphSoulHitCounter >= hitReq) {
        this.shifterMorphSoulHitCounter = 0;
        this.gainSoulHeart(1);
        this.spawnBurst(p.x, p.y, 14, '#38bdf8', 200);
        this.addComicCallout(p.x, p.y - 58, '+1 SHIELD!', '#bae6fd', '#0284c7', 0.95);
      }
    }
    if (this.selectedHero === 'SHIFTER' && this.stats.shifterBeastHeartRank > 0) {
      this.shifterKillSoulCounter++;
      if (this.shifterKillSoulCounter >= hitReq) {
        this.shifterKillSoulCounter = 0;
        this.gainSoulHeart(1);
        this.spawnBurst(p.x, p.y, 12, '#10b981', 180);
      }
    }
    if (this.selectedHero === 'GAUNTLETS' && this.stats.heraclesLaborsRank > 0) {
      this.heraclesKillSoulCounter++;
      if (this.heraclesKillSoulCounter >= hitReq) {
        this.heraclesKillSoulCounter = 0;
        this.gainSoulHeart(1);
        this.spawnBurst(p.x, p.y, 12, '#f59e0b', 180);
        this.addComicCallout(p.x, p.y - 54, '+1 NEMEAN SHIELD!', '#fef08a', '#b45309', 0.95);
      }
    }
    if (this.stats.hestiaHearthRank > 0) {
      this.hestiaSoulHitCounter++;
      if (this.hestiaSoulHitCounter >= hitReq) {
        this.hestiaSoulHitCounter = 0;
        this.gainSoulHeart(1);
        this.spawnBurst(p.x, p.y, 12, '#fb923c', 175);
      }
    }
    if (this.stats.vsBloodWhipRank > 0) {
      this.vsBloodWhipSoulHitCounter++;
      if (this.vsBloodWhipSoulHitCounter >= hitReq) {
        this.vsBloodWhipSoulHitCounter = 0;
        this.gainSoulHeart(1);
        this.spawnShapeBurst(p.x, p.y, 'HEART', 6, ['#38bdf8', '#22d3ee', '#bae6fd'], 175);
      }
    }
  }

  private getComboMaxTime(): number {
    return this.comboMaxTime + this.stats.dionysusFrenzyRank * 1.2;
  }

  private incrementCombo(): void {
    this.comboCount++;
    this.comboTimer = this.getComboMaxTime();
    if (this.comboCount > this.runStats.bestCombo) {
      this.runStats.bestCombo = this.comboCount;
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    const snapshot = this.borrowEnemySnap();
    try {
      for (let i = 0; i < snapshot.length; i++) {
        const e = snapshot[i];
        if (e.hp <= 0) continue;
        e.spawnAlpha = Math.min(1, e.spawnAlpha + dt * 3.5);
        e.squashX += (1 - e.squashX) * Math.min(1, dt * 12);
        e.squashY += (1 - e.squashY) * Math.min(1, dt * 12);
        if (e.hitFlashTimer > 0) e.hitFlashTimer -= dt;

        if (e.burnTimer > 0) {
          e.burnTimer -= dt;
          e.burnTickTimer -= dt;
          if (Math.random() < dt * 3.5 && this.isInView(e.x, e.y, 40)) {
            this.spawnElementBurst(e.x + (Math.random() - 0.5) * e.radius, e.y - 4, 'FIRE', 1, 55, -Math.PI / 2, 0.9);
          }
          if (e.burnTickTimer <= 0) {
            e.burnTickTimer = 0.4 / (1 + 0.6 * this.stats.prometheusFireRank);
            e.hp -= 8;
            this.addFloatingText(e.x, e.y - e.radius, '8', '#fdba74', 0.92, '#c2410c');
            this.spawnElementBurst(e.x, e.y, 'FIRE', 5, 130);
            if (e.hp <= 0) {
              this.enemyById.delete(e.id);
              const idx = this.enemies.indexOf(e);
              if (idx !== -1) swapRemove(this.enemies, idx);
              this.handleEnemyDeath(e);
              continue;
            }
          }
        }

        if (e.chillTimer > 0) {
          e.chillTimer = Math.max(0, e.chillTimer - dt);
          if (Math.random() < dt * 3.0 && this.isInView(e.x, e.y, 40)) {
            this.spawnElementBurst(e.x + (Math.random() - 0.5) * e.radius, e.y, 'ICE', 2, 55);
          }
        }

        if (e.soakTimer > 0) {
          e.soakTimer = Math.max(0, e.soakTimer - dt);
          if (Math.random() < dt * 3.2 && this.isInView(e.x, e.y, 40)) {
            this.spawnElementBurst(e.x + (Math.random() - 0.5) * e.radius, e.y, 'WATER', 2, 65, Math.PI / 2, 0.9);
          }
        }

        if (e.poisonTimer > 0) {
          e.poisonTimer -= dt;
          e.poisonTickTimer -= dt;
          if (Math.random() < dt * 3.2 && this.isInView(e.x, e.y, 40)) {
            this.spawnElementBurst(e.x + (Math.random() - 0.5) * e.radius, e.y, 'VENOM', 1, 45, -Math.PI / 2, 1.1);
          }
          if (e.poisonTickTimer <= 0) {
            e.poisonTickTimer = 0.45;
            const poisonDmg = Math.round(7 * (1 + 0.3 * this.stats.venomNovaRingRank));
            e.hp -= poisonDmg;
            this.addFloatingText(e.x, e.y - e.radius - 4, `${poisonDmg}`, '#86efac', 0.92, '#15803d');
            this.spawnElementBurst(e.x, e.y, 'VENOM', 5, 120);
            if (e.hp <= 0) {
              this.enemyById.delete(e.id);
              const idx = this.enemies.indexOf(e);
              if (idx !== -1) swapRemove(this.enemies, idx);
              this.handleEnemyDeath(e);
              continue;
            }
          }
        }

        if (e.charmTimer > 0) {
          e.charmTimer = Math.max(0, e.charmTimer - dt);
        }
        if (e.hexTimer > 0) {
          e.hexTimer = Math.max(0, e.hexTimer - dt);
        }
        if ((e.gildedTimer ?? 0) > 0) {
          e.gildedTimer = Math.max(0, (e.gildedTimer ?? 0) - dt);
        }

        const chillSlow = e.chillTimer > 0 ? (e.isBoss ? 0.85 : 0.52) : 1;
        const soakSlow = e.soakTimer > 0 ? (e.isBoss ? 0.92 : 0.76) : 1;
        const charmSlow = e.charmTimer > 0 ? (e.isBoss ? 0.90 : 0.7) : 1;
        const aiDt = dt * chillSlow * soakSlow * charmSlow;
        const toPlayerAngle = Math.atan2(p.y - e.y, p.x - e.x);
        const d = dist(e.x, e.y, p.x, p.y);
        const timerRate =
          e.state === 'WINDUP'
            ? 1 + (this.currentAggressionScale - 1) * 0.35
            : this.currentAggressionScale;
        e.stateTimer -= aiDt * timerRate;

        if (e.state === 'STAGGERED') {
          e.vx *= Math.exp(-8 * dt);
          e.vy *= Math.exp(-8 * dt);
          if (e.stateTimer <= 0) {
            e.state = 'CHASE';
            e.stateTimer = 0.5;
          }
        } else if (e.isBoss) {
          this.updateBossAI(e, aiDt, d, toPlayerAngle);
        } else {
          this.updateStandardEnemyAI(e, aiDt, d, toPlayerAngle);
        }

        // Spatial-grid soft separation between enemies (O(N) instead of O(N^2))
        const ecx = clamp(Math.floor(e.x / GRID_CELL), 0, GRID_COLS - 1);
        const ecy = clamp(Math.floor(e.y / GRID_CELL), 0, GRID_ROWS - 1);
        const minCx = Math.max(0, ecx - 1);
        const maxCx = Math.min(GRID_COLS - 1, ecx + 1);
        const minCy = Math.max(0, ecy - 1);
        const maxCy = Math.min(GRID_ROWS - 1, ecy + 1);
        for (let cy = minCy; cy <= maxCy; cy++) {
          const row = cy * GRID_COLS;
          for (let cx = minCx; cx <= maxCx; cx++) {
            const cell = this.enemyGrid[row + cx];
            for (let k = 0; k < cell.length; k++) {
              const other = cell[k];
              if (other.id <= e.id || other.hp <= 0) continue;
              const minD = e.radius + other.radius + 4;
              const dx = e.x - other.x;
              if (dx >= minD || dx <= -minD) continue;
              const dy = e.y - other.y;
              if (dy >= minD || dy <= -minD) continue;
              const d2 = dx * dx + dy * dy;
              if (d2 < minD * minD) {
                const dd = Math.sqrt(d2) || 1;
                const push = ((minD - dd) / minD) * 260 * dt;
                const inv = push / dd;
                e.x += dx * inv;
                e.y += dy * inv;
                other.x -= dx * inv;
                other.y -= dy * inv;
              }
            }
          }
        }

        e.x += e.vx * aiDt;
        e.y += e.vy * aiDt;
      const hitWall = this.constrainToArena(e);

        // Charger self-stuns when slamming into wall or pillar during attack
        if (hitWall && e.kind === 'CHARGER' && e.state === 'ATTACK') {
          e.state = 'STAGGERED';
          e.stateTimer = 1.25;
          e.telegraphKind = 'NONE';
          e.vx = -e.vx * 0.2;
          e.vy = -e.vy * 0.2;
          this.addTrauma(0.24);
          this.spawnBurst(e.x, e.y, 16, '#94a3b8', 220);
          this.addComicCallout(e.x, e.y - e.radius - 20, 'WHAM!', '#facc15', '#38bdf8', 1.05);
        }
      }
    } finally {
      this.releaseEnemySnap();
    }
  }

  private updateStandardEnemyAI(e: EnemyEntity, dt: number, d: number, toPlayer: number): void {
    const p = this.player;

    if (e.kind === 'STALKER') {
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.vx += (Math.cos(toPlayer) * e.speed - e.vx) * Math.min(1, dt * 8);
        e.vy += (Math.sin(toPlayer) * e.speed - e.vy) * Math.min(1, dt * 8);
        if (d < 135 && e.stateTimer <= 0) {
          e.state = 'WINDUP';
          e.stateDuration = 0.42;
          e.stateTimer = 0.42;
          e.telegraphKind = 'LINE';
          e.telegraphAngle = toPlayer;
          e.telegraphLength = 155;
          e.telegraphWidth = 26;
          e.vx *= 0.2;
          e.vy *= 0.2;
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-10 * dt);
        e.vy *= Math.exp(-10 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'ATTACK';
          e.stateDuration = 0.18;
          e.stateTimer = 0.18;
          e.telegraphKind = 'NONE';
          e.vx = Math.cos(e.telegraphAngle) * 560;
          e.vy = Math.sin(e.telegraphAngle) * 560;
          e.squashX = 1.3;
          e.squashY = 0.78;
        }
      } else if (e.state === 'ATTACK') {
        if (d < e.radius + p.radius + 14) {
          this.damagePlayer(14, e.x, e.y);
        }
        if (e.stateTimer <= 0) {
          e.state = 'RECOVER';
          e.stateTimer = 0.45;
        }
      } else if (e.state === 'RECOVER') {
        e.vx *= Math.exp(-8 * dt);
        e.vy *= Math.exp(-8 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'CHASE';
          e.stateTimer = 0.4;
        }
      }
    } else if (e.kind === 'BASTION') {
      if (e.state === 'CHASE') {
        const angleDiff = normalizeAngle(toPlayer - e.facing);
        e.facing += clamp(angleDiff, -dt * 2.4, dt * 2.4);
        e.vx += (Math.cos(e.facing) * e.speed - e.vx) * Math.min(1, dt * 6);
        e.vy += (Math.sin(e.facing) * e.speed - e.vy) * Math.min(1, dt * 6);
        if (d < 92 && e.stateTimer <= 0) {
          e.state = 'WINDUP';
          e.stateDuration = 0.65;
          e.stateTimer = 0.65;
          e.telegraphKind = 'CONE';
          e.telegraphAngle = toPlayer;
          e.telegraphRadius = 108;
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-10 * dt);
        e.vy *= Math.exp(-10 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'ATTACK';
          e.stateDuration = 0.14;
          e.stateTimer = 0.14;
          e.telegraphKind = 'NONE';
          this.shockwaves.push({
            x: e.x + Math.cos(e.telegraphAngle) * 38,
            y: e.y + Math.sin(e.telegraphAngle) * 38,
            maxRadius: 90,
            life: 0.24,
            maxLife: 0.24,
            color: '#ef4444',
            lineWidth: 6,
          });
          if (d < 108 + p.radius) {
            const diff = Math.abs(normalizeAngle(toPlayer - e.telegraphAngle));
            if (diff <= Math.PI * 0.45) {
              this.damagePlayer(20, e.x, e.y);
            }
          }
        }
      } else if (e.state === 'ATTACK' || e.state === 'RECOVER') {
        e.vx *= Math.exp(-8 * dt);
        e.vy *= Math.exp(-8 * dt);
        if (e.stateTimer <= 0) {
          if (e.state === 'ATTACK') {
            e.state = 'RECOVER';
            e.stateTimer = 0.55;
          } else {
            e.state = 'CHASE';
            e.stateTimer = 0.6;
          }
        }
      }
    } else if (e.kind === 'ACOLYTE') {
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.orbitAngle += dt * 1.1;
        const desiredDist = 340;
        let moveAngle = toPlayer;
        if (d < desiredDist - 55) moveAngle = toPlayer + Math.PI;
        else if (d < desiredDist + 65) moveAngle = toPlayer + Math.PI * 0.5 * Math.sin(e.orbitAngle);

        e.vx += (Math.cos(moveAngle) * e.speed - e.vx) * Math.min(1, dt * 5);
        e.vy += (Math.sin(moveAngle) * e.speed - e.vy) * Math.min(1, dt * 5);

        if (e.stateTimer <= 0 && d < 580) {
          e.state = 'WINDUP';
          e.stateDuration = 0.62;
          e.stateTimer = 0.62;
          e.telegraphKind = 'LINE';
          e.telegraphAngle = toPlayer;
          e.telegraphLength = 420;
          e.telegraphWidth = 10;
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-10 * dt);
        e.vy *= Math.exp(-10 * dt);
        e.telegraphAngle = toPlayer;
        e.facing = toPlayer;
        if (e.stateTimer <= 0) {
          e.state = 'RECOVER';
          e.stateTimer = 1.05;
          e.telegraphKind = 'NONE';
          const count = this.runStats.wave >= 7 ? 3 : 1;
          const spread = 0.22;
          for (let k = 0; k < count; k++) {
            const ang = e.telegraphAngle + (k - (count - 1) / 2) * spread;
            this.fireProjectile(e.x, e.y, ang, 310, 14, '#22c55e', 9);
          }
          soundEngine.playProjectileFire();
        }
      } else if (e.state === 'RECOVER') {
        e.vx *= Math.exp(-6 * dt);
        e.vy *= Math.exp(-6 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'CHASE';
          e.stateTimer = 0.6;
        }
      }
    } else if (e.kind === 'CHARGER') {
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.vx += (Math.cos(toPlayer) * e.speed - e.vx) * Math.min(1, dt * 5);
        e.vy += (Math.sin(toPlayer) * e.speed - e.vy) * Math.min(1, dt * 5);
        if (d < 360 && e.stateTimer <= 0) {
          e.state = 'WINDUP';
          e.stateDuration = 0.68;
          e.stateTimer = 0.68;
          e.telegraphKind = 'LINE';
          e.telegraphAngle = toPlayer;
          e.telegraphLength = 430;
          e.telegraphWidth = 44;
          e.facing = toPlayer;
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-12 * dt);
        e.vy *= Math.exp(-12 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'ATTACK';
          e.stateDuration = 0.62;
          e.stateTimer = 0.62;
          e.telegraphKind = 'NONE';
          e.vx = Math.cos(e.telegraphAngle) * 690;
          e.vy = Math.sin(e.telegraphAngle) * 690;
          e.squashX = 1.35;
          e.squashY = 0.75;
          soundEngine.playDash();
        }
      } else if (e.state === 'ATTACK') {
        if (Math.random() < 0.65) {
          this.spawnBurst(e.x, e.y, 1, '#fb923c', 60);
        }
        if (d < e.radius + p.radius + 6) {
          this.damagePlayer(22, e.x, e.y);
        }
        if (e.stateTimer <= 0) {
          e.state = 'RECOVER';
          e.stateTimer = 0.7;
        }
      } else if (e.state === 'RECOVER') {
        e.vx *= Math.exp(-7 * dt);
        e.vy *= Math.exp(-7 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'CHASE';
          e.stateTimer = 0.5;
        }
      }
    } else if (e.kind === 'SATYR') {
      // Satyr Skirmisher: agile kiting archer firing 3-arrow blazing spread
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.orbitAngle += dt * 1.9;
        const desiredDist = 275;
        let moveAngle = toPlayer;
        if (d < desiredDist - 55) moveAngle = toPlayer + Math.PI;
        else if (d < desiredDist + 65) moveAngle = toPlayer + Math.PI * 0.52 * Math.sin(e.orbitAngle);

        e.vx += (Math.cos(moveAngle) * e.speed - e.vx) * Math.min(1, dt * 6);
        e.vy += (Math.sin(moveAngle) * e.speed - e.vy) * Math.min(1, dt * 6);

        if (e.stateTimer <= 0 && d < 500) {
          e.state = 'WINDUP';
          e.stateDuration = 0.5;
          e.stateTimer = 0.5;
          e.telegraphKind = 'LINE';
          e.telegraphAngle = toPlayer;
          e.telegraphLength = 340;
          e.telegraphWidth = 14;
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-10 * dt);
        e.vy *= Math.exp(-10 * dt);
        e.telegraphAngle = toPlayer;
        e.facing = toPlayer;
        if (e.stateTimer <= 0) {
          e.state = 'RECOVER';
          e.stateTimer = 0.9;
          e.telegraphKind = 'NONE';
          for (let k = -1; k <= 1; k++) {
            this.fireProjectile(e.x, e.y, e.telegraphAngle + k * 0.16, 365, 10, '#fb923c', 7.5);
          }
          soundEngine.playProjectileFire();
        }
      } else if (e.state === 'RECOVER') {
        e.vx *= Math.exp(-7 * dt);
        e.vy *= Math.exp(-7 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'CHASE';
          e.stateTimer = 0.45;
        }
      }
    } else if (e.kind === 'SIREN') {
      // Siren Caller: sea witch who conjures delayed tidal vortex blasts under the player
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.orbitAngle += dt * 1.25;
        const desiredDist = 360;
        let moveAngle = toPlayer;
        if (d < desiredDist - 60) moveAngle = toPlayer + Math.PI;
        else if (d < desiredDist + 70) moveAngle = toPlayer + Math.PI * 0.5 * Math.cos(e.orbitAngle);

        e.vx += (Math.cos(moveAngle) * e.speed - e.vx) * Math.min(1, dt * 5);
        e.vy += (Math.sin(moveAngle) * e.speed - e.vy) * Math.min(1, dt * 5);

        if (e.stateTimer <= 0 && d < 620) {
          e.state = 'WINDUP';
          e.stateDuration = 0.65;
          e.stateTimer = 0.65;
          e.telegraphKind = 'RING';
          e.telegraphTargetX = clamp(p.x + p.vx * 0.18, 95, ARENA_W - 95);
          e.telegraphTargetY = clamp(p.y + p.vy * 0.18, 95, ARENA_H - 95);
          e.telegraphRadius = 74;
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-10 * dt);
        e.vy *= Math.exp(-10 * dt);
        e.facing = toPlayer;
        if (e.stateTimer <= 0) {
          e.state = 'RECOVER';
          e.stateTimer = 1.15;
          e.telegraphKind = 'NONE';
          this.hazards.push({
            id: this.nextId++,
            kind: 'METEOR',
            x: e.telegraphTargetX,
            y: e.telegraphTargetY,
            radius: 74,
            timer: 0.88,
            duration: 0.88,
            damage: 18,
            tickTimer: 0,
            triggered: false,
          });
          this.fireProjectile(e.x, e.y, toPlayer, 285, 13, '#22d3ee', 9);
          soundEngine.playProjectileFire();
        }
      } else if (e.state === 'RECOVER') {
        e.vx *= Math.exp(-6 * dt);
        e.vy *= Math.exp(-6 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'CHASE';
          e.stateTimer = 0.7;
        }
      }
    } else if (e.kind === 'CYCLOPS_BRUTE') {
      // Talos Automaton: bronze colossus that unleashes radial forge shockwaves & magma sparks
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.vx += (Math.cos(toPlayer) * e.speed - e.vx) * Math.min(1, dt * 4.5);
        e.vy += (Math.sin(toPlayer) * e.speed - e.vy) * Math.min(1, dt * 4.5);
        if (d < 126 && e.stateTimer <= 0) {
          e.state = 'WINDUP';
          e.stateDuration = 0.78;
          e.stateTimer = 0.78;
          e.telegraphKind = 'RING';
          e.telegraphTargetX = e.x;
          e.telegraphTargetY = e.y;
          e.telegraphRadius = 132;
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-12 * dt);
        e.vy *= Math.exp(-12 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'ATTACK';
          e.stateDuration = 0.16;
          e.stateTimer = 0.16;
          e.telegraphKind = 'NONE';
          soundEngine.playSlam();
          this.addTrauma(0.3);
          this.addShockwave({
            x: e.x,
            y: e.y,
            maxRadius: 132,
            life: 0.3,
            maxLife: 0.3,
            color: '#f97316',
            lineWidth: 9,
          });
          this.spawnBurst(e.x, e.y, 18, '#f97316', 230);
          if (d <= 132 + p.radius) {
            this.damagePlayer(22, e.x, e.y);
          }
          for (let k = 0; k < 4; k++) {
            this.fireProjectile(e.x, e.y, e.facing + (Math.PI * k) / 2, 215, 13, '#f97316', 8);
          }
        }
      } else if (e.state === 'ATTACK' || e.state === 'RECOVER') {
        e.vx *= Math.exp(-8 * dt);
        e.vy *= Math.exp(-8 * dt);
        if (e.stateTimer <= 0) {
          if (e.state === 'ATTACK') {
            e.state = 'RECOVER';
            e.stateTimer = 0.8;
          } else {
            e.state = 'CHASE';
            e.stateTimer = 0.6;
          }
        }
      }
    } else if (e.kind === 'MYRMIDON') {
      // Myrmidon Berserker: relentless twin-blade close-quarters duelist with lunging cleave
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.vx += (Math.cos(toPlayer) * e.speed - e.vx) * Math.min(1, dt * 8);
        e.vy += (Math.sin(toPlayer) * e.speed - e.vy) * Math.min(1, dt * 8);
        if (d < 98 && e.stateTimer <= 0) {
          e.state = 'WINDUP';
          e.stateDuration = 0.38;
          e.stateTimer = 0.38;
          e.telegraphKind = 'CONE';
          e.telegraphAngle = toPlayer;
          e.telegraphRadius = 102;
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-11 * dt);
        e.vy *= Math.exp(-11 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'ATTACK';
          e.stateDuration = 0.18;
          e.stateTimer = 0.18;
          e.telegraphKind = 'NONE';
          e.vx = Math.cos(e.telegraphAngle) * 320;
          e.vy = Math.sin(e.telegraphAngle) * 320;
          e.squashX = 1.28;
          e.squashY = 0.8;
          this.addSlashArc({
            x: e.x,
            y: e.y,
            angle: e.telegraphAngle,
            arc: Math.PI * 0.9,
            radius: 102,
            life: 0.2,
            maxLife: 0.2,
            flip: e.attackPattern % 2 === 1,
            color: '#f43f5e',
            isHeavy: true,
          });
          e.attackPattern++;
          soundEngine.playSlash(2);
          if (d < 102 + p.radius) {
            const diff = Math.abs(normalizeAngle(toPlayer - e.telegraphAngle));
            if (diff <= Math.PI * 0.45) {
              this.damagePlayer(16, e.x, e.y);
            }
          }
        }
      } else if (e.state === 'ATTACK' || e.state === 'RECOVER') {
        e.vx *= Math.exp(-8 * dt);
        e.vy *= Math.exp(-8 * dt);
        if (e.stateTimer <= 0) {
          if (e.state === 'ATTACK') {
            e.state = 'RECOVER';
            e.stateTimer = 0.38;
          } else {
            e.state = 'CHASE';
            e.stateTimer = 0.35;
          }
        }
      }
    } else if (e.kind === 'CENTAUR') {
      // Centaur Lancer: agile flanking cavalry that locks a high-speed bronze spear thrust
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.orbitAngle += dt * 1.65;
        const flankOffset = d > 175 ? Math.sin(e.orbitAngle) * 0.45 : 0;
        const moveAngle = toPlayer + flankOffset;
        e.vx += (Math.cos(moveAngle) * e.speed - e.vx) * Math.min(1, dt * 6);
        e.vy += (Math.sin(moveAngle) * e.speed - e.vy) * Math.min(1, dt * 6);
        if (d < 215 && e.stateTimer <= 0) {
          e.state = 'WINDUP';
          e.stateDuration = 0.48;
          e.stateTimer = 0.48;
          e.telegraphKind = 'LINE';
          e.telegraphAngle = toPlayer;
          e.telegraphLength = 225;
          e.telegraphWidth = 26;
          e.facing = toPlayer;
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-12 * dt);
        e.vy *= Math.exp(-12 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'ATTACK';
          e.stateDuration = 0.24;
          e.stateTimer = 0.24;
          e.telegraphKind = 'NONE';
          e.vx = Math.cos(e.telegraphAngle) * 630;
          e.vy = Math.sin(e.telegraphAngle) * 630;
          e.squashX = 1.32;
          e.squashY = 0.78;
          soundEngine.playDash();
        }
      } else if (e.state === 'ATTACK') {
        if (Math.random() < 0.55) {
          this.spawnBurst(e.x, e.y, 1, '#eab308', 65);
        }
        if (d < e.radius + p.radius + 20) {
          this.damagePlayer(18, e.x, e.y);
        }
        if (e.stateTimer <= 0) {
          e.state = 'RECOVER';
          e.stateTimer = 0.5;
        }
      } else if (e.state === 'RECOVER') {
        e.vx *= Math.exp(-8 * dt);
        e.vy *= Math.exp(-8 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'CHASE';
          e.stateTimer = 0.45;
        }
      }
    } else if (e.kind === 'HYDRA_SPAWN') {
      // Lernean Stalker: fast venomous pack beast with snapping melee bites
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.vx += (Math.cos(toPlayer) * e.speed - e.vx) * Math.min(1, dt * 9);
        e.vy += (Math.sin(toPlayer) * e.speed - e.vy) * Math.min(1, dt * 9);
        if (d < 80 && e.stateTimer <= 0) {
          e.state = 'WINDUP';
          e.stateDuration = 0.3;
          e.stateTimer = 0.3;
          e.telegraphKind = 'CONE';
          e.telegraphAngle = toPlayer;
          e.telegraphRadius = 84;
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-12 * dt);
        e.vy *= Math.exp(-12 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'ATTACK';
          e.stateDuration = 0.14;
          e.stateTimer = 0.14;
          e.telegraphKind = 'NONE';
          e.vx = Math.cos(e.telegraphAngle) * 260;
          e.vy = Math.sin(e.telegraphAngle) * 260;
          e.squashX = 1.24;
          e.squashY = 0.82;
          this.slashArcs.push({
            x: e.x,
            y: e.y,
            angle: e.telegraphAngle,
            arc: Math.PI * 0.75,
            radius: 84,
            life: 0.16,
            maxLife: 0.16,
            flip: false,
            color: '#a3e635',
            isHeavy: false,
          });
          soundEngine.playSlash(0);
          if (d < 84 + p.radius) {
            const diff = Math.abs(normalizeAngle(toPlayer - e.telegraphAngle));
            if (diff <= Math.PI * 0.45) {
              this.damagePlayer(12, e.x, e.y);
            }
          }
        }
      } else if (e.state === 'ATTACK' || e.state === 'RECOVER') {
        e.vx *= Math.exp(-9 * dt);
        e.vy *= Math.exp(-9 * dt);
        if (e.stateTimer <= 0) {
          if (e.state === 'ATTACK') {
            e.state = 'RECOVER';
            e.stateTimer = 0.3;
          } else {
            e.state = 'CHASE';
            e.stateTimer = 0.28;
          }
        }
      }
    } else if (e.kind === 'ARACHNE') {
      // Arachne Weaver: 8-legged Greek spider that scuttles & shoots sticky spider webs
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.orbitAngle += dt * 1.75;
        const desiredDist = 285;
        let moveAngle = toPlayer;
        if (d < desiredDist - 55) moveAngle = toPlayer + Math.PI;
        else if (d < desiredDist + 65) moveAngle = toPlayer + Math.PI * 0.52 * Math.sin(e.orbitAngle);

        e.vx += (Math.cos(moveAngle) * e.speed - e.vx) * Math.min(1, dt * 6.5);
        e.vy += (Math.sin(moveAngle) * e.speed - e.vy) * Math.min(1, dt * 6.5);

        if (e.stateTimer <= 0 && d < 540) {
          e.state = 'WINDUP';
          e.stateDuration = 0.5;
          e.stateTimer = 0.5;
          e.telegraphKind = 'LINE';
          e.telegraphAngle = toPlayer;
          e.telegraphLength = 370;
          e.telegraphWidth = 16;
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-10 * dt);
        e.vy *= Math.exp(-10 * dt);
        e.telegraphAngle = toPlayer;
        e.facing = toPlayer;
        if (e.stateTimer <= 0) {
          e.state = 'RECOVER';
          e.stateTimer = 0.95;
          e.telegraphKind = 'NONE';
          const count = this.runStats.wave >= 5 ? 2 : 1;
          const spread = 0.2;
          for (let k = 0; k < count; k++) {
            const ang = e.telegraphAngle + (k - (count - 1) / 2) * spread;
            this.fireProjectile(e.x, e.y, ang, 335, 10, '#f8fafc', 12, 'WEB', 1.45);
          }
          soundEngine.playProjectileFire();
        }
      } else if (e.state === 'RECOVER') {
        e.vx *= Math.exp(-7 * dt);
        e.vy *= Math.exp(-7 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'CHASE';
          e.stateTimer = 0.55;
        }
      }
    } else if (e.kind === 'MINOTAUR_AXE') {
      // Labrys Minotaur: heavily muscled bull warrior who heaves spinning double-headed battle-axes
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.orbitAngle += dt * 1.15;
        const desiredDist = 285;
        let moveAngle = toPlayer;
        if (d < desiredDist - 60) moveAngle = toPlayer + Math.PI;
        else if (d < desiredDist + 70) moveAngle = toPlayer + Math.PI * 0.45 * Math.sin(e.orbitAngle);

        e.vx += (Math.cos(moveAngle) * e.speed - e.vx) * Math.min(1, dt * 5.5);
        e.vy += (Math.sin(moveAngle) * e.speed - e.vy) * Math.min(1, dt * 5.5);

        if (e.stateTimer <= 0 && d < 520) {
          e.state = 'WINDUP';
          e.stateDuration = 0.58;
          e.stateTimer = 0.58;
          e.telegraphKind = 'LINE';
          e.telegraphAngle = toPlayer;
          e.telegraphLength = 460;
          e.telegraphWidth = 24;
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-10 * dt);
        e.vy *= Math.exp(-10 * dt);
        if (e.stateTimer > 0.16) {
          e.telegraphAngle = toPlayer;
        }
        e.facing = e.telegraphAngle;
        if (e.stateTimer <= 0) {
          e.state = 'RECOVER';
          e.stateTimer = 1.05;
          e.telegraphKind = 'NONE';
          e.squashX = 1.24;
          e.squashY = 0.82;
          this.fireProjectile(e.x, e.y, e.telegraphAngle, 425, 16, '#f97316', 15, 'AXE', 2.4);
          soundEngine.playSlash(2);
          soundEngine.playProjectileFire();
        }
      } else if (e.state === 'RECOVER') {
        e.vx *= Math.exp(-7 * dt);
        e.vy *= Math.exp(-7 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'CHASE';
          e.stateTimer = 0.45;
        }
      }
    } else if (e.kind === 'MEDUSA') {
      // Gorgon Medusa: slithers at mid-range and shoots live snakes out of her hair!
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.orbitAngle += dt * 1.65;
        const desiredDist = 290;
        let moveAngle = toPlayer;
        if (d < desiredDist - 55) moveAngle = toPlayer + Math.PI;
        else if (d < desiredDist + 65) moveAngle = toPlayer + Math.PI * 0.48 * Math.sin(e.orbitAngle);

        e.vx += (Math.cos(moveAngle) * e.speed - e.vx) * Math.min(1, dt * 6);
        e.vy += (Math.sin(moveAngle) * e.speed - e.vy) * Math.min(1, dt * 6);

        if (e.stateTimer <= 0 && d < 560) {
          e.attackPattern = (e.attackPattern + 1) % 2;
          e.state = 'WINDUP';
          e.stateDuration = e.attackPattern === 0 ? 0.56 : 0.44;
          e.stateTimer = e.stateDuration;
          e.telegraphKind = 'CONE';
          e.telegraphAngle = toPlayer;
          e.telegraphRadius = 115;
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-10 * dt);
        e.vy *= Math.exp(-10 * dt);
        e.telegraphAngle = toPlayer;
        e.facing = toPlayer;
        if (e.stateTimer <= 0) {
          e.state = 'RECOVER';
          e.stateTimer = e.attackPattern === 0 ? 1.05 : 0.8;
          e.telegraphKind = 'NONE';
          e.squashX = 1.2;
          e.squashY = 0.84;

          if (e.attackPattern === 0) {
            // Shoot 3 slithering snakes directly from Left, Center, and Right crown hair snakes
            const hairOffsets = [-0.85, 0, 0.85];
            const fanSpread = [-0.26, 0, 0.26];
            for (let k = 0; k < 3; k++) {
              this.fireHairSnake(
                e,
                hairOffsets[k],
                e.telegraphAngle + fanSpread[k],
                290,
                12
              );
            }
          } else {
            // Quick twin hair-viper snap from her temple snakes
            const hairOffsets = [-0.55, 0.55];
            const fanSpread = [-0.11, 0.11];
            for (let k = 0; k < 2; k++) {
              this.fireHairSnake(
                e,
                hairOffsets[k],
                e.telegraphAngle + fanSpread[k],
                335,
                11
              );
            }
          }
          soundEngine.playProjectileFire();
        }
      } else if (e.state === 'RECOVER') {
        e.vx *= Math.exp(-8 * dt);
        e.vy *= Math.exp(-8 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'CHASE';
          e.stateTimer = 0.45;
        }
      }
    } else if (e.kind === 'HADES_DOG') {
      // Hades Hellhound: fast obsidian underworld hound that alternates hellfire pounce & 3-fireball bark
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.orbitAngle += dt * 2.4;
        const weave = Math.sin(e.orbitAngle) * 0.35;
        const moveAng = d > 210 ? toPlayer + weave : toPlayer;
        e.vx += (Math.cos(moveAng) * e.speed - e.vx) * Math.min(1, dt * 8);
        e.vy += (Math.sin(moveAng) * e.speed - e.vy) * Math.min(1, dt * 8);

        if (e.stateTimer <= 0 && d < 350) {
          if (d < 215 || e.attackPattern === 0) {
            // Hellhound Pounce Lunge
            e.attackPattern = 1;
            e.state = 'WINDUP';
            e.stateDuration = 0.42;
            e.stateTimer = 0.42;
            e.telegraphKind = 'LINE';
            e.telegraphAngle = toPlayer;
            e.telegraphLength = 220;
            e.telegraphWidth = 34;
          } else {
            // Hellfire 3-Orb Bark
            e.attackPattern = 0;
            e.state = 'WINDUP';
            e.stateDuration = 0.5;
            e.stateTimer = 0.5;
            e.telegraphKind = 'CONE';
            e.telegraphAngle = toPlayer;
            e.telegraphRadius = 110;
          }
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-12 * dt);
        e.vy *= Math.exp(-12 * dt);
        e.facing = toPlayer;
        e.telegraphAngle = toPlayer;
        if (e.stateTimer <= 0) {
          if (e.telegraphKind === 'LINE') {
            e.state = 'ATTACK';
            e.stateDuration = 0.24;
            e.stateTimer = 0.24;
            e.telegraphKind = 'NONE';
            e.vx = Math.cos(e.telegraphAngle) * 630;
            e.vy = Math.sin(e.telegraphAngle) * 630;
            e.squashX = 1.32;
            e.squashY = 0.76;
            soundEngine.playDash();
            this.spawnBurst(e.x, e.y, 10, '#f97316', 170);
          } else {
            e.state = 'RECOVER';
            e.stateTimer = 0.72;
            e.telegraphKind = 'NONE';
            e.squashX = 1.2;
            e.squashY = 0.84;
            for (let k = -1; k <= 1; k++) {
              this.fireProjectile(
                e.x,
                e.y,
                e.telegraphAngle + k * 0.24,
                315,
                13,
                '#f97316',
                9
              );
            }
            this.spawnBurst(
              e.x + Math.cos(e.facing) * 20,
              e.y + Math.sin(e.facing) * 20,
              9,
              '#fb923c',
              160
            );
            soundEngine.playProjectileFire();
          }
        }
      } else if (e.state === 'ATTACK') {
        if (Math.random() < 0.75) {
          this.spawnBurst(e.x, e.y, 1, '#f97316', 85);
        }
        if (d < e.radius + p.radius + 14) {
          this.damagePlayer(16, e.x, e.y);
        }
        if (e.stateTimer <= 0) {
          e.state = 'RECOVER';
          e.stateTimer = 0.5;
        }
      } else if (e.state === 'RECOVER') {
        e.vx *= Math.exp(-9 * dt);
        e.vy *= Math.exp(-9 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'CHASE';
          e.stateTimer = 0.45;
        }
      }
    } else if (e.kind === 'STYGIAN_REAPER') {
      // Stygian Executioner (3D): weaving spectral reaper that shadow-steps forward with a wide scythe cleave
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.orbitAngle += dt * 3.1;
        const weave = d > 110 ? Math.sin(e.orbitAngle) * 0.42 : 0;
        const moveAng = toPlayer + weave;
        e.vx += (Math.cos(moveAng) * e.speed - e.vx) * Math.min(1, dt * 8);
        e.vy += (Math.sin(moveAng) * e.speed - e.vy) * Math.min(1, dt * 8);
        if (d < 195 && e.stateTimer <= 0) {
          e.state = 'WINDUP';
          e.stateDuration = 0.42;
          e.stateTimer = 0.42;
          e.telegraphKind = 'CONE';
          e.telegraphAngle = toPlayer;
          e.telegraphRadius = 116;
          e.facing = toPlayer;
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-11 * dt);
        e.vy *= Math.exp(-11 * dt);
        e.facing = e.telegraphAngle;
        if (e.stateTimer <= 0) {
          e.state = 'ATTACK';
          e.stateDuration = 0.2;
          e.stateTimer = 0.2;
          e.telegraphKind = 'NONE';
          e.vx = Math.cos(e.telegraphAngle) * 410;
          e.vy = Math.sin(e.telegraphAngle) * 410;
          e.squashX = 1.26;
          e.squashY = 0.82;
          this.addSlashArc({
            x: e.x,
            y: e.y,
            angle: e.telegraphAngle,
            arc: Math.PI * 0.95,
            radius: 116,
            life: 0.22,
            maxLife: 0.22,
            flip: e.attackPattern % 2 === 1,
            color: '#c084fc',
            isHeavy: true,
          });
          e.attackPattern++;
          this.spawnBurst(e.x, e.y, 10, '#a855f7', 175);
          soundEngine.playDash();
          soundEngine.playSlash(2);
          if (d < 116 + p.radius) {
            const diff = Math.abs(normalizeAngle(toPlayer - e.telegraphAngle));
            if (diff <= Math.PI * 0.48) {
              this.damagePlayer(17, e.x, e.y);
            }
          }
        }
      } else if (e.state === 'ATTACK' || e.state === 'RECOVER') {
        e.vx *= Math.exp(-8.5 * dt);
        e.vy *= Math.exp(-8.5 * dt);
        if (e.stateTimer <= 0) {
          if (e.state === 'ATTACK') {
            e.state = 'RECOVER';
            e.stateTimer = 0.42;
          } else {
            e.state = 'CHASE';
            e.stateTimer = 0.36;
          }
        }
      }
    } else if (e.kind === 'FORGE_CRUSHER') {
      // Hephaestian Hammerer (3D): armored volcanic golem executing directional overhead war-hammer slams
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.vx += (Math.cos(toPlayer) * e.speed - e.vx) * Math.min(1, dt * 5.2);
        e.vy += (Math.sin(toPlayer) * e.speed - e.vy) * Math.min(1, dt * 5.2);
        if (d < 120 && e.stateTimer <= 0) {
          e.state = 'WINDUP';
          e.stateDuration = 0.62;
          e.stateTimer = 0.62;
          e.telegraphKind = 'RING';
          e.telegraphAngle = toPlayer;
          e.telegraphTargetX = clamp(e.x + Math.cos(toPlayer) * 62, 95, ARENA_W - 95);
          e.telegraphTargetY = clamp(e.y + Math.sin(toPlayer) * 62, 95, ARENA_H - 95);
          e.telegraphRadius = 88;
          e.facing = toPlayer;
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-12 * dt);
        e.vy *= Math.exp(-12 * dt);
        e.facing = e.telegraphAngle;
        if (e.stateTimer <= 0) {
          e.state = 'ATTACK';
          e.stateDuration = 0.22;
          e.stateTimer = 0.22;
          e.telegraphKind = 'NONE';
          e.squashX = 1.24;
          e.squashY = 0.8;
          const slamX = e.telegraphTargetX;
          const slamY = e.telegraphTargetY;
          soundEngine.playSlam();
          this.addTrauma(0.18);
          this.addShockwave({
            x: slamX,
            y: slamY,
            maxRadius: 88,
            life: 0.26,
            maxLife: 0.26,
            color: '#f97316',
            lineWidth: 8,
          });
          this.spawnBurst(slamX, slamY, 16, '#facc15', 210);
          if (dist(p.x, p.y, slamX, slamY) <= 88 + p.radius) {
            this.damagePlayer(20, slamX, slamY);
          }
        }
      } else if (e.state === 'ATTACK' || e.state === 'RECOVER') {
        e.vx *= Math.exp(-9 * dt);
        e.vy *= Math.exp(-9 * dt);
        if (e.stateTimer <= 0) {
          if (e.state === 'ATTACK') {
            e.state = 'RECOVER';
            e.stateTimer = 0.56;
          } else {
            e.state = 'CHASE';
            e.stateTimer = 0.45;
          }
        }
      }
    }
  }

  private updateBossAI(e: EnemyEntity, dt: number, d: number, toPlayer: number): void {
    const p = this.player;
    const rage = (e.phase === 2 ? 1.72 : 1.32) * 1.045 * 0.93 * 0.88;

    if (e.kind === 'BOSS_JUGGERNAUT') {
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.vx += (Math.cos(toPlayer) * e.speed - e.vx) * Math.min(1, dt * 7);
        e.vy += (Math.sin(toPlayer) * e.speed - e.vy) * Math.min(1, dt * 7);

        if (e.stateTimer <= 0) {
          e.attackPattern = (e.attackPattern + 1) % 3;
          if (e.attackPattern === 0 && d < 275) {
            // Hammer Cleave Cone + Boulder Wave
            e.state = 'WINDUP';
            e.stateDuration = 0.48 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'CONE';
            e.telegraphAngle = toPlayer;
            e.telegraphRadius = 240;
          } else if (e.attackPattern === 1) {
            // Seismic Leap Ring
            e.state = 'WINDUP';
            e.stateDuration = 0.62 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'RING';
            e.telegraphTargetX = clamp(p.x + p.vx * 0.16, 120, ARENA_W - 120);
            e.telegraphTargetY = clamp(p.y + p.vy * 0.16, 120, ARENA_H - 120);
            e.telegraphRadius = e.phase === 2 ? 240 : 200;
          } else {
            // Juggernaut Bull Charge
            e.state = 'WINDUP';
            e.stateDuration = 0.52 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'LINE';
            e.telegraphAngle = toPlayer;
            e.telegraphLength = 640;
            e.telegraphWidth = 80;
          }
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-10 * dt);
        e.vy *= Math.exp(-10 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'ATTACK';
          if (e.telegraphKind === 'CONE') {
            e.stateTimer = 0.2;
            const cleaveAng = e.telegraphAngle;
            e.telegraphKind = 'NONE';
            this.addSlashArc({
              x: e.x,
              y: e.y,
              angle: cleaveAng,
              arc: Math.PI * 1.0,
              radius: 240,
              life: 0.25,
              maxLife: 0.25,
              flip: false,
              color: '#ef4444',
              isHeavy: true,
            });
            soundEngine.playSlam();
            this.addTrauma(0.4);
            if (d < 240 + p.radius) {
              const diff = Math.abs(normalizeAngle(toPlayer - cleaveAng));
              if (diff <= Math.PI * 0.52) {
                this.damagePlayer(31, e.x, e.y);
              }
            }
            // Hurl molten boulders forward in a dense fan
            const boulderCount = e.phase === 2 ? 8 : 5;
            for (let k = 0; k < boulderCount; k++) {
              const bAng = cleaveAng + (k - (boulderCount - 1) / 2) * 0.19;
              this.fireProjectile(e.x, e.y, bAng, 348, 17, '#f97316', 11.5, 'STONE');
            }
          } else if (e.telegraphKind === 'RING') {
            e.stateTimer = 0.22;
            e.x = e.telegraphTargetX;
            e.y = e.telegraphTargetY;
            const slamR = e.telegraphRadius;
            e.telegraphKind = 'NONE';
            soundEngine.playSlam();
            this.addTrauma(0.56);
            this.addShockwave({
              x: e.x,
              y: e.y,
              maxRadius: slamR,
              life: 0.36,
              maxLife: 0.36,
              color: '#ef4444',
              lineWidth: 12,
            });
            this.spawnBurst(e.x, e.y, 34, '#f97316', 320);
            if (dist(e.x, e.y, p.x, p.y) <= slamR + p.radius) {
              this.damagePlayer(33, e.x, e.y);
            }
            const orbCount = e.phase === 2 ? 16 : 10;
            for (let k = 0; k < orbCount; k++) {
              this.fireProjectile(e.x, e.y, (Math.PI * 2 * k) / orbCount, 323, 16, '#f97316', 10.5);
            }
            const meteorCount = e.phase === 2 ? 4 : 2;
            for (let m = 0; m < meteorCount; m++) {
              this.hazards.push({
                id: this.nextId++,
                kind: 'METEOR',
                x: clamp(p.x + (m === 0 ? 0 : (Math.random() - 0.5) * 165), 100, ARENA_W - 100),
                y: clamp(p.y + (m === 0 ? 0 : (Math.random() - 0.5) * 165), 100, ARENA_H - 100),
                radius: 88,
                timer: 0.86,
                duration: 0.86,
                damage: 28,
                tickTimer: 0,
                triggered: false,
              });
            }
          } else if (e.telegraphKind === 'LINE') {
            e.stateTimer = 0.56;
            e.telegraphKind = 'NONE';
            e.vx = Math.cos(e.telegraphAngle) * 973;
            e.vy = Math.sin(e.telegraphAngle) * 973;
            soundEngine.playDash();
          }
        }
      } else if (e.state === 'ATTACK') {
        if (Math.hypot(e.vx, e.vy) > 300) {
          if (Math.random() < 0.65) {
            this.spawnBurst(e.x, e.y, 2, '#f97316', 95);
          }
          if (d < e.radius + p.radius + 12) {
            this.damagePlayer(31, e.x, e.y);
          }
        }
        if (e.stateTimer <= 0) {
          if (Math.hypot(e.vx, e.vy) > 300) {
            // End charge with radial magma burst
            const burstCount = e.phase === 2 ? 12 : 8;
            for (let k = 0; k < burstCount; k++) {
              this.fireProjectile(e.x, e.y, e.facing + (Math.PI * 2 * k) / burstCount, 294, 14, '#f97316', 9.5);
            }
          }
          e.state = 'RECOVER';
          e.stateTimer = 0.34 / rage;
        }
      } else if (e.state === 'RECOVER') {
        e.vx *= Math.exp(-8 * dt);
        e.vy *= Math.exp(-8 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'CHASE';
          e.stateTimer = 0.3 / rage;
        }
      }
    } else if (e.kind === 'BOSS_SOVEREIGN') {
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        const desired = 310;
        let moveAng = toPlayer;
        if (d < desired - 60) moveAng = toPlayer + Math.PI;
        else if (d < desired + 70) moveAng = toPlayer + Math.PI * 0.5;
        e.vx += (Math.cos(moveAng) * e.speed - e.vx) * Math.min(1, dt * 7);
        e.vy += (Math.sin(moveAng) * e.speed - e.vy) * Math.min(1, dt * 7);

        if (e.stateTimer <= 0) {
          e.attackPattern = (e.attackPattern + 1) % 3;
          if (e.attackPattern === 0) {
            // Serpent Crown Snake Ring
            e.state = 'WINDUP';
            e.stateDuration = 0.4 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'RADIAL';
            e.telegraphRadius = 115;
          } else if (e.attackPattern === 1) {
            // Petrifying Gaze Beam + Snake Fan
            e.state = 'WINDUP';
            e.stateDuration = 0.54 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'LINE';
            e.telegraphAngle = toPlayer;
            e.telegraphLength = 840;
            e.telegraphWidth = 44;
          } else {
            // Meteor Storm + Gorgon Blink
            e.state = 'WINDUP';
            e.stateDuration = 0.48 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'RING';
            e.telegraphTargetX = e.x;
            e.telegraphTargetY = e.y;
            e.telegraphRadius = 165;
          }
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-10 * dt);
        e.vy *= Math.exp(-10 * dt);
        if (e.telegraphKind === 'LINE') {
          const diff = normalizeAngle(toPlayer - e.telegraphAngle);
          e.telegraphAngle += clamp(diff, -dt * 1.65, dt * 1.65);
        }
        if (e.stateTimer <= 0) {
          e.state = 'ATTACK';
          if (e.telegraphKind === 'RADIAL') {
            e.stateTimer = 0.22;
            e.telegraphKind = 'NONE';
            // Queen Medusa launches a relentless ring of live flying snakes out of her crown of hair!
            const snakes = e.phase === 2 ? 24 : 16;
            const offset = this.time * 1.6;
            for (let k = 0; k < snakes; k++) {
              const ang = offset + (Math.PI * 2 * k) / snakes;
              const hairOffset = -2.1 + (k % 7) * 0.7;
              this.fireHairSnake(e, hairOffset, ang, 337, 18);
            }
            // Extra aimed fangs toward the player
            for (let a = -2; a <= 2; a++) {
              this.fireHairSnake(e, a * 0.5, toPlayer + a * 0.12, 371, 17);
            }
            soundEngine.playProjectileFire();
          } else if (e.telegraphKind === 'LINE') {
            e.stateTimer = 0.2;
            const ang = e.telegraphAngle;
            const len = e.telegraphLength;
            e.telegraphKind = 'NONE';
            soundEngine.playSlam();
            this.addTrauma(0.42);
            // Spawn Petrifying Gaze particles along line & check hit
            for (let s = 30; s <= len; s += 30) {
              const bx = e.x + Math.cos(ang) * s;
              const by = e.y + Math.sin(ang) * s;
              this.spawnBurst(bx, by, 4, '#a3e635', 115);
              if (dist(bx, by, p.x, p.y) < 32 + p.radius) {
                this.playerWebTimer = Math.max(this.playerWebTimer, 0.75);
                this.damagePlayer(29, e.x, e.y);
              }
            }
            const fanCount = e.phase === 2 ? 7 : 5;
            for (let f = 0; f < fanCount; f++) {
              const spread = (f - (fanCount - 1) / 2) * 0.15;
              this.fireHairSnake(e, spread * 2, ang + spread, 352, 17);
            }
          } else if (e.telegraphKind === 'RING') {
            e.stateTimer = 0.2;
            e.telegraphKind = 'NONE';
            // Drop meteor circles around player
            const meteors = e.phase === 2 ? 9 : 6;
            for (let m = 0; m < meteors; m++) {
              const ma = (Math.PI * 2 * m) / Math.max(1, meteors - 1) + Math.random() * 0.4;
              const mr = m === 0 ? 0 : 88 + Math.random() * 105;
              this.hazards.push({
                id: this.nextId++,
                kind: 'METEOR',
                x: clamp(p.x + Math.cos(ma) * mr, 100, ARENA_W - 100),
                y: clamp(p.y + Math.sin(ma) * mr, 100, ARENA_H - 100),
                radius: 88,
                timer: 0.80,
                duration: 0.80,
                damage: 29,
                tickTimer: 0,
                triggered: false,
              });
            }
            // Blink to opposite side of arena and immediately ambush with snakes
            this.spawnBurst(e.x, e.y, 22, '#fb923c', 250);
            e.x = clamp(ARENA_W - p.x, 150, ARENA_W - 150);
            e.y = clamp(ARENA_H - p.y, 150, ARENA_H - 150);
            this.spawnBurst(e.x, e.y, 24, '#fbbf24', 250);
            const postBlinkAng = Math.atan2(p.y - e.y, p.x - e.x);
            const postSnakes = e.phase === 2 ? 7 : 5;
            for (let s = 0; s < postSnakes; s++) {
              const offsetAng = (s - (postSnakes - 1) / 2) * 0.14;
              this.fireHairSnake(e, offsetAng * 2, postBlinkAng + offsetAng, 348, 17);
            }
            soundEngine.playDash();
          }
        }
      } else if (e.state === 'ATTACK' || e.state === 'RECOVER') {
        e.vx *= Math.exp(-8 * dt);
        e.vy *= Math.exp(-8 * dt);
        if (e.stateTimer <= 0) {
          if (e.state === 'ATTACK') {
            e.state = 'RECOVER';
            e.stateTimer = 0.36 / rage;
          } else {
            e.state = 'CHASE';
            e.stateTimer = 0.3 / rage;
          }
        }
      }
    } else if (e.kind === 'BOSS_WARDEN') {
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.vx += (Math.cos(toPlayer) * e.speed - e.vx) * Math.min(1, dt * 9);
        e.vy += (Math.sin(toPlayer) * e.speed - e.vy) * Math.min(1, dt * 9);

        if (e.stateTimer <= 0) {
          e.attackPattern = (e.attackPattern + 1) % 3;
          if (e.attackPattern === 0) {
            // Crescent Dash Slash + Hellfire Snarl
            e.state = 'WINDUP';
            e.stateDuration = 0.34 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'CONE';
            e.telegraphAngle = toPlayer;
            e.telegraphRadius = 215;
          } else if (e.attackPattern === 1) {
            // Crucible Cross Slash
            e.state = 'WINDUP';
            e.stateDuration = 0.54 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'CROSS';
            e.telegraphAngle = e.phase === 2 ? Math.PI / 4 : 0;
            e.telegraphLength = 620;
            e.telegraphWidth = 54;
          } else {
            // Blade & Hellfire Tempest
            e.state = 'WINDUP';
            e.stateDuration = 0.44 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'RADIAL';
            e.telegraphRadius = 145;
          }
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-10 * dt);
        e.vy *= Math.exp(-10 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'ATTACK';
          if (e.telegraphKind === 'CONE') {
            e.stateTimer = 0.18;
            const ang = e.telegraphAngle;
            e.telegraphKind = 'NONE';
            e.vx = Math.cos(ang) * 834;
            e.vy = Math.sin(ang) * 834;
            this.slashArcs.push({
              x: e.x,
              y: e.y,
              angle: ang,
              arc: Math.PI * 0.98,
              radius: 215,
              life: 0.22,
              maxLife: 0.22,
              flip: false,
              color: '#ef4444',
              isHeavy: true,
            });
            soundEngine.playSlash(2);
            if (d < 215 + p.radius) {
              this.damagePlayer(29, e.x, e.y);
            }
            const fangs = e.phase === 2 ? 7 : 5;
            for (let k = 0; k < fangs; k++) {
              const fAng = ang + (k - (fangs - 1) / 2) * 0.18;
              this.fireProjectile(e.x, e.y, fAng, 403, 17, '#ef4444', 9.5);
            }
          } else if (e.telegraphKind === 'CROSS') {
            e.stateTimer = 0.22;
            const baseAng = e.telegraphAngle;
            e.telegraphKind = 'NONE';
            soundEngine.playSlam();
            this.addTrauma(0.55);
            const armCount = e.phase === 2 ? 8 : 4;
            for (let arm = 0; arm < armCount; arm++) {
              const a = baseAng + ((Math.PI * 2) / armCount) * arm;
              for (let s = 40; s <= 620; s += 42) {
                const bx = e.x + Math.cos(a) * s;
                const by = e.y + Math.sin(a) * s;
                this.spawnBurst(bx, by, 4, '#ef4444', 145);
                if (dist(bx, by, p.x, p.y) < 30 + p.radius) {
                  this.damagePlayer(31, e.x, e.y);
                }
              }
              if (e.phase === 2) {
                this.fireProjectile(e.x, e.y, a, 333, 17, '#f97316', 9.5);
              }
            }
            if (e.phase === 2) {
              for (let m = 0; m < 5; m++) {
                const ma = (Math.PI * 2 * m) / 5 + Math.random() * 0.5;
                this.hazards.push({
                  id: this.nextId++,
                  kind: 'METEOR',
                  x: clamp(p.x + Math.cos(ma) * (m === 0 ? 0 : 125), 100, ARENA_W - 100),
                  y: clamp(p.y + Math.sin(ma) * (m === 0 ? 0 : 125), 100, ARENA_H - 100),
                  radius: 88,
                  timer: 0.83,
                  duration: 0.83,
                  damage: 28,
                  tickTimer: 0,
                  triggered: false,
                });
              }
            }
          } else if (e.telegraphKind === 'RADIAL') {
            e.stateTimer = 0.2;
            e.telegraphKind = 'NONE';
            const blades = e.phase === 2 ? 28 : 18;
            for (let k = 0; k < blades; k++) {
              this.fireProjectile(e.x, e.y, (Math.PI * 2 * k) / blades, 392, 18, '#ef4444', 10);
            }
            // Extra 5-shot aimed barrage straight at the player
            for (let a = -2; a <= 2; a++) {
              this.fireProjectile(e.x, e.y, toPlayer + a * 0.13, 447, 18, '#f97316', 10.5);
            }
            soundEngine.playProjectileFire();
          }
        }
      } else if (e.state === 'ATTACK' || e.state === 'RECOVER') {
        e.vx *= Math.exp(-8 * dt);
        e.vy *= Math.exp(-8 * dt);
        if (e.stateTimer <= 0) {
          if (e.state === 'ATTACK') {
            e.state = 'RECOVER';
            e.stateTimer = 0.28 / rage;
          } else {
            e.state = 'CHASE';
            e.stateTimer = 0.24 / rage;
          }
        }
      }
    } else if (e.kind === 'BOSS_KRONOS') {
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.vx += (Math.cos(toPlayer) * e.speed - e.vx) * Math.min(1, dt * 8);
        e.vy += (Math.sin(toPlayer) * e.speed - e.vy) * Math.min(1, dt * 8);

        if (e.stateTimer <= 0) {
          e.attackPattern = (e.attackPattern + 1) % 3;
          if (e.attackPattern === 0 && d < 300) {
            // Temporal Scythe Cleave + Spinning Scythes
            e.state = 'WINDUP';
            e.stateDuration = 0.44 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'CONE';
            e.telegraphAngle = toPlayer;
            e.telegraphRadius = 245;
          } else if (e.attackPattern === 1) {
            // Paradox Spiral Ring
            e.state = 'WINDUP';
            e.stateDuration = 0.44 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'RADIAL';
            e.telegraphRadius = 140;
          } else {
            // Chronos Cross Rift + Time Blink
            e.state = 'WINDUP';
            e.stateDuration = 0.52 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'CROSS';
            e.telegraphAngle = e.phase === 2 ? Math.PI / 4 : 0;
            e.telegraphLength = 640;
            e.telegraphWidth = 52;
          }
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-10 * dt);
        e.vy *= Math.exp(-10 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'ATTACK';
          if (e.telegraphKind === 'CONE') {
            e.stateTimer = 0.2;
            const cleaveAng = e.telegraphAngle;
            e.telegraphKind = 'NONE';
            this.addSlashArc({
              x: e.x,
              y: e.y,
              angle: cleaveAng,
              arc: Math.PI * 1.05,
              radius: 245,
              life: 0.24,
              maxLife: 0.24,
              flip: false,
              color: '#22d3ee',
              isHeavy: true,
            });
            soundEngine.playSlash(2);
            this.addTrauma(0.36);
            if (d < 245 + p.radius && Math.abs(normalizeAngle(toPlayer - cleaveAng)) <= Math.PI * 0.55) {
              this.damagePlayer(30, e.x, e.y);
            }
            const scytheCount = e.phase === 2 ? 7 : 5;
            for (let k = 0; k < scytheCount; k++) {
              const sAng = cleaveAng + (k - (scytheCount - 1) / 2) * 0.18;
              this.fireProjectile(e.x, e.y, sAng, 368, 17, '#22d3ee', 15, 'SCYTHE', 2.8);
            }
          } else if (e.telegraphKind === 'RADIAL') {
            e.stateTimer = 0.22;
            e.telegraphKind = 'NONE';
            const ringCount = e.phase === 2 ? 22 : 16;
            const rot = this.time * 1.5;
            for (let k = 0; k < ringCount; k++) {
              const ang = rot + (Math.PI * 2 * k) / ringCount;
              const isScythe = k % 4 === 0;
              this.fireProjectile(
                e.x,
                e.y,
                ang,
                isScythe ? 355 : 320,
                16,
                isScythe ? '#facc15' : '#38bdf8',
                isScythe ? 14 : 9.5,
                isScythe ? 'SCYTHE' : 'ORB',
                3.0
              );
            }
            soundEngine.playProjectileFire();
          } else if (e.telegraphKind === 'CROSS') {
            e.stateTimer = 0.22;
            const baseAng = e.telegraphAngle;
            e.telegraphKind = 'NONE';
            soundEngine.playSlam();
            this.addTrauma(0.5);
            const arms = e.phase === 2 ? 8 : 4;
            for (let arm = 0; arm < arms; arm++) {
              const a = baseAng + ((Math.PI * 2) / arms) * arm;
              for (let s = 44; s <= 640; s += 44) {
                const bx = e.x + Math.cos(a) * s;
                const by = e.y + Math.sin(a) * s;
                this.spawnBurst(bx, by, 3, '#22d3ee', 140);
                if (dist(bx, by, p.x, p.y) < 30 + p.radius) {
                  this.damagePlayer(30, e.x, e.y);
                }
              }
            }
            // Time-rift meteors around player & blink reposition
            const rifts = e.phase === 2 ? 5 : 3;
            for (let m = 0; m < rifts; m++) {
              const ma = (Math.PI * 2 * m) / rifts;
              this.hazards.push({
                id: this.nextId++,
                kind: 'METEOR',
                x: clamp(p.x + Math.cos(ma) * (m === 0 ? 0 : 120), 100, ARENA_W - 100),
                y: clamp(p.y + Math.sin(ma) * (m === 0 ? 0 : 120), 100, ARENA_H - 100),
                radius: 86,
                timer: 0.85,
                duration: 0.85,
                damage: 28,
                tickTimer: 0,
                triggered: false,
              });
            }
            this.spawnBurst(e.x, e.y, 18, '#22d3ee', 240);
            const blinkAng = toPlayer + Math.PI * 0.75;
            e.x = clamp(p.x + Math.cos(blinkAng) * 320, 140, ARENA_W - 140);
            e.y = clamp(p.y + Math.sin(blinkAng) * 260, 140, ARENA_H - 140);
            this.spawnBurst(e.x, e.y, 20, '#facc15', 240);
          }
        }
      } else if (e.state === 'ATTACK' || e.state === 'RECOVER') {
        e.vx *= Math.exp(-8 * dt);
        e.vy *= Math.exp(-8 * dt);
        if (e.stateTimer <= 0) {
          if (e.state === 'ATTACK') {
            e.state = 'RECOVER';
            e.stateTimer = 0.3 / rage;
          } else {
            e.state = 'CHASE';
            e.stateTimer = 0.28 / rage;
          }
        }
      }
    } else if (e.kind === 'BOSS_HYDRA') {
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.vx += (Math.cos(toPlayer) * e.speed - e.vx) * Math.min(1, dt * 7);
        e.vy += (Math.sin(toPlayer) * e.speed - e.vy) * Math.min(1, dt * 7);

        if (e.stateTimer <= 0) {
          e.attackPattern = (e.attackPattern + 1) % 3;
          if (e.attackPattern === 0) {
            // Five-Head Venom Fan
            e.state = 'WINDUP';
            e.stateDuration = 0.42 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'CONE';
            e.telegraphAngle = toPlayer;
            e.telegraphRadius = 280;
          } else if (e.attackPattern === 1) {
            // Corrosive Meteor Deluge + Venom Ring
            e.state = 'WINDUP';
            e.stateDuration = 0.52 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'RING';
            e.telegraphTargetX = e.x;
            e.telegraphTargetY = e.y;
            e.telegraphRadius = 185;
          } else {
            // Serpentine Bull Charge
            e.state = 'WINDUP';
            e.stateDuration = 0.48 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'LINE';
            e.telegraphAngle = toPlayer;
            e.telegraphLength = 650;
            e.telegraphWidth = 76;
          }
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-10 * dt);
        e.vy *= Math.exp(-10 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'ATTACK';
          if (e.telegraphKind === 'CONE') {
            e.stateTimer = 0.2;
            const aimAng = e.telegraphAngle;
            e.telegraphKind = 'NONE';
            soundEngine.playProjectileFire();
            const heads = e.phase === 2 ? 9 : 5;
            for (let k = 0; k < heads; k++) {
              const hAng = aimAng + (k - (heads - 1) / 2) * 0.17;
              this.fireProjectile(
                e.x,
                e.y,
                hAng,
                345 + (k % 2) * 35,
                16,
                k % 2 === 0 ? '#a3e635' : '#10b981',
                10,
                k % 2 === 0 ? 'SNAKE' : 'ORB',
                3.1
              );
            }
          } else if (e.telegraphKind === 'RING') {
            e.stateTimer = 0.22;
            e.telegraphKind = 'NONE';
            soundEngine.playSlam();
            this.addTrauma(0.45);
            this.addShockwave({
              x: e.x,
              y: e.y,
              maxRadius: 195,
              life: 0.32,
              maxLife: 0.32,
              color: '#84cc16',
              lineWidth: 10,
            });
            const orbs = e.phase === 2 ? 18 : 12;
            for (let k = 0; k < orbs; k++) {
              this.fireProjectile(e.x, e.y, (Math.PI * 2 * k) / orbs, 315, 16, '#84cc16', 10);
            }
            const acidCount = e.phase === 2 ? 8 : 5;
            for (let m = 0; m < acidCount; m++) {
              const ma = (Math.PI * 2 * m) / Math.max(1, acidCount - 1) + Math.random() * 0.4;
              const mr = m === 0 ? 0 : 95 + Math.random() * 115;
              this.hazards.push({
                id: this.nextId++,
                kind: 'METEOR',
                x: clamp(p.x + Math.cos(ma) * mr, 100, ARENA_W - 100),
                y: clamp(p.y + Math.sin(ma) * mr, 100, ARENA_H - 100),
                radius: 86,
                timer: 0.84,
                duration: 0.84,
                damage: 27,
                tickTimer: 0,
                triggered: false,
              });
            }
          } else if (e.telegraphKind === 'LINE') {
            e.stateTimer = 0.52;
            e.telegraphKind = 'NONE';
            e.vx = Math.cos(e.telegraphAngle) * 920;
            e.vy = Math.sin(e.telegraphAngle) * 920;
            soundEngine.playDash();
          }
        }
      } else if (e.state === 'ATTACK') {
        if (Math.hypot(e.vx, e.vy) > 300) {
          if (Math.random() < 0.7) {
            this.spawnBurst(e.x, e.y, 2, '#a3e635', 100);
          }
          if (d < e.radius + p.radius + 12) {
            this.damagePlayer(30, e.x, e.y);
          }
        }
        if (e.stateTimer <= 0) {
          if (Math.hypot(e.vx, e.vy) > 300) {
            const fangs = e.phase === 2 ? 10 : 6;
            for (let k = 0; k < fangs; k++) {
              this.fireProjectile(e.x, e.y, e.facing + (Math.PI * 2 * k) / fangs, 300, 15, '#10b981', 9.5, 'SNAKE', 2.6);
            }
          }
          e.state = 'RECOVER';
          e.stateTimer = 0.34 / rage;
        }
      } else if (e.state === 'RECOVER') {
        e.vx *= Math.exp(-8 * dt);
        e.vy *= Math.exp(-8 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'CHASE';
          e.stateTimer = 0.3 / rage;
        }
      }
    } else if (e.kind === 'BOSS_MINOTAUR') {
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.vx += (Math.cos(toPlayer) * e.speed - e.vx) * Math.min(1, dt * 8);
        e.vy += (Math.sin(toPlayer) * e.speed - e.vy) * Math.min(1, dt * 8);

        if (e.stateTimer <= 0) {
          e.attackPattern = (e.attackPattern + 1) % 3;
          if (e.attackPattern === 0 && d < 280) {
            // Labrys Greataxe Cleave + Spinning Axes
            e.state = 'WINDUP';
            e.stateDuration = 0.46 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'CONE';
            e.telegraphAngle = toPlayer;
            e.telegraphRadius = 245;
          } else if (e.attackPattern === 1) {
            // Labyrinth Bull Stampede Charge
            e.state = 'WINDUP';
            e.stateDuration = 0.48 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'LINE';
            e.telegraphAngle = toPlayer;
            e.telegraphLength = 680;
            e.telegraphWidth = 84;
          } else {
            // Earthshaker Leap Slam
            e.state = 'WINDUP';
            e.stateDuration = 0.58 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'RING';
            e.telegraphTargetX = clamp(p.x + p.vx * 0.14, 120, ARENA_W - 120);
            e.telegraphTargetY = clamp(p.y + p.vy * 0.14, 120, ARENA_H - 120);
            e.telegraphRadius = e.phase === 2 ? 235 : 195;
          }
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-10 * dt);
        e.vy *= Math.exp(-10 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'ATTACK';
          if (e.telegraphKind === 'CONE') {
            e.stateTimer = 0.2;
            const cleaveAng = e.telegraphAngle;
            e.telegraphKind = 'NONE';
            this.addSlashArc({
              x: e.x,
              y: e.y,
              angle: cleaveAng,
              arc: Math.PI * 1.05,
              radius: 245,
              life: 0.25,
              maxLife: 0.25,
              flip: false,
              color: '#facc15',
              isHeavy: true,
            });
            soundEngine.playSlam();
            this.addTrauma(0.42);
            if (d < 245 + p.radius && Math.abs(normalizeAngle(toPlayer - cleaveAng)) <= Math.PI * 0.52) {
              this.damagePlayer(32, e.x, e.y);
            }
            const axeCount = e.phase === 2 ? 7 : 5;
            for (let k = 0; k < axeCount; k++) {
              const aAng = cleaveAng + (k - (axeCount - 1) / 2) * 0.2;
              this.fireProjectile(e.x, e.y, aAng, 390, 18, '#f59e0b', 15, 'AXE', 2.7);
            }
          } else if (e.telegraphKind === 'LINE') {
            e.stateTimer = 0.58;
            e.telegraphKind = 'NONE';
            e.vx = Math.cos(e.telegraphAngle) * 1020;
            e.vy = Math.sin(e.telegraphAngle) * 1020;
            soundEngine.playDash();
          } else if (e.telegraphKind === 'RING') {
            e.stateTimer = 0.22;
            e.x = e.telegraphTargetX;
            e.y = e.telegraphTargetY;
            const slamR = e.telegraphRadius;
            e.telegraphKind = 'NONE';
            soundEngine.playSlam();
            this.addTrauma(0.55);
            this.addShockwave({
              x: e.x,
              y: e.y,
              maxRadius: slamR,
              life: 0.35,
              maxLife: 0.35,
              color: '#f59e0b',
              lineWidth: 12,
            });
            this.spawnBurst(e.x, e.y, 30, '#f59e0b', 310);
            if (dist(e.x, e.y, p.x, p.y) <= slamR + p.radius) {
              this.damagePlayer(32, e.x, e.y);
            }
            const stoneCount = e.phase === 2 ? 16 : 10;
            for (let k = 0; k < stoneCount; k++) {
              this.fireProjectile(
                e.x,
                e.y,
                (Math.PI * 2 * k) / stoneCount,
                340,
                16,
                k % 2 === 0 ? '#f97316' : '#fbbf24',
                11,
                k % 2 === 0 ? 'STONE' : 'ORB'
              );
            }
          }
        }
      } else if (e.state === 'ATTACK') {
        if (Math.hypot(e.vx, e.vy) > 300) {
          if (Math.random() < 0.65) {
            this.spawnBurst(e.x, e.y, 2, '#f59e0b', 110);
          }
          if (d < e.radius + p.radius + 12) {
            this.damagePlayer(32, e.x, e.y);
          }
        }
        if (e.stateTimer <= 0) {
          if (Math.hypot(e.vx, e.vy) > 300) {
            const debrisCount = e.phase === 2 ? 12 : 8;
            for (let k = 0; k < debrisCount; k++) {
              this.fireProjectile(e.x, e.y, e.facing + (Math.PI * 2 * k) / debrisCount, 315, 15, '#f59e0b', 11, 'STONE');
            }
          }
          e.state = 'RECOVER';
          e.stateTimer = 0.32 / rage;
        }
      } else if (e.state === 'RECOVER') {
        e.vx *= Math.exp(-8 * dt);
        e.vy *= Math.exp(-8 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'CHASE';
          e.stateTimer = 0.28 / rage;
        }
      }
    } else if (e.kind === 'BOSS_TYPHON') {
      if (e.state === 'CHASE') {
        e.facing = toPlayer;
        e.vx += (Math.cos(toPlayer) * e.speed - e.vx) * Math.min(1, dt * 8.5);
        e.vy += (Math.sin(toPlayer) * e.speed - e.vy) * Math.min(1, dt * 8.5);

        if (e.stateTimer <= 0) {
          e.attackPattern = (e.attackPattern + 1) % 3;
          if (e.attackPattern === 0) {
            // Lightning Tempest Barrage
            e.state = 'WINDUP';
            e.stateDuration = 0.42 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'RADIAL';
            e.telegraphRadius = 150;
          } else if (e.attackPattern === 1) {
            // Skyfall Storm Dive Charge
            e.state = 'WINDUP';
            e.stateDuration = 0.46 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'LINE';
            e.telegraphAngle = toPlayer;
            e.telegraphLength = 700;
            e.telegraphWidth = 68;
          } else {
            // Cataclysm Cross Storm
            e.state = 'WINDUP';
            e.stateDuration = 0.54 / rage;
            e.stateTimer = e.stateDuration;
            e.telegraphKind = 'CROSS';
            e.telegraphAngle = e.phase === 2 ? Math.PI / 4 : 0;
            e.telegraphLength = 660;
            e.telegraphWidth = 54;
          }
        }
      } else if (e.state === 'WINDUP') {
        e.vx *= Math.exp(-10 * dt);
        e.vy *= Math.exp(-10 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'ATTACK';
          if (e.telegraphKind === 'RADIAL') {
            e.stateTimer = 0.2;
            e.telegraphKind = 'NONE';
            const bolts = e.phase === 2 ? 22 : 14;
            for (let k = 0; k < bolts; k++) {
              const ang = (Math.PI * 2 * k) / bolts;
              const isBolt = k % 2 === 0;
              this.fireProjectile(
                e.x,
                e.y,
                ang,
                isBolt ? 410 : 345,
                17,
                isBolt ? '#facc15' : '#38bdf8',
                isBolt ? 11 : 9.5,
                isBolt ? 'THUNDERBOLT' : 'ORB',
                2.9
              );
            }
            const aimed = e.phase === 2 ? 5 : 3;
            for (let a = 0; a < aimed; a++) {
              const offset = (a - (aimed - 1) / 2) * 0.15;
              this.fireProjectile(e.x, e.y, toPlayer + offset, 450, 18, '#fde047', 11, 'THUNDERBOLT', 2.8);
            }
            soundEngine.playLaserBeam();
          } else if (e.telegraphKind === 'LINE') {
            e.stateTimer = 0.52;
            e.telegraphKind = 'NONE';
            e.vx = Math.cos(e.telegraphAngle) * 980;
            e.vy = Math.sin(e.telegraphAngle) * 980;
            soundEngine.playDash();
            const strikes = e.phase === 2 ? 6 : 4;
            for (let m = 0; m < strikes; m++) {
              const ma = (Math.PI * 2 * m) / strikes;
              this.hazards.push({
                id: this.nextId++,
                kind: 'METEOR',
                x: clamp(p.x + Math.cos(ma) * (m === 0 ? 0 : 115), 100, ARENA_W - 100),
                y: clamp(p.y + Math.sin(ma) * (m === 0 ? 0 : 115), 100, ARENA_H - 100),
                radius: 86,
                timer: 0.82,
                duration: 0.82,
                damage: 28,
                tickTimer: 0,
                triggered: false,
              });
            }
          } else if (e.telegraphKind === 'CROSS') {
            e.stateTimer = 0.22;
            const baseAng = e.telegraphAngle;
            e.telegraphKind = 'NONE';
            soundEngine.playSlam();
            this.addTrauma(0.55);
            const armCount = e.phase === 2 ? 8 : 4;
            for (let arm = 0; arm < armCount; arm++) {
              const a = baseAng + ((Math.PI * 2) / armCount) * arm;
              for (let s = 44; s <= 660; s += 44) {
                const bx = e.x + Math.cos(a) * s;
                const by = e.y + Math.sin(a) * s;
                this.spawnBurst(bx, by, 4, '#38bdf8', 145);
                if (dist(bx, by, p.x, p.y) < 30 + p.radius) {
                  this.damagePlayer(31, e.x, e.y);
                }
              }
              this.fireProjectile(e.x, e.y, a, 370, 17, '#facc15', 10.5, 'THUNDERBOLT', 2.8);
            }
          }
        }
      } else if (e.state === 'ATTACK') {
        if (Math.hypot(e.vx, e.vy) > 300) {
          if (Math.random() < 0.7) {
            this.spawnBurst(e.x, e.y, 2, '#38bdf8', 120);
          }
          if (d < e.radius + p.radius + 12) {
            this.damagePlayer(31, e.x, e.y);
          }
        }
        if (e.stateTimer <= 0) {
          e.state = 'RECOVER';
          e.stateTimer = 0.28 / rage;
        }
      } else if (e.state === 'RECOVER') {
        e.vx *= Math.exp(-8 * dt);
        e.vy *= Math.exp(-8 * dt);
        if (e.stateTimer <= 0) {
          e.state = 'CHASE';
          e.stateTimer = 0.25 / rage;
        }
      }
    }
  }

  private spawnSpiderWebHazard(x: number, y: number): void {
    const existingWebs = this.hazards.filter((h) => h.kind === 'SPIDER_WEB');
    if (existingWebs.length >= 10) {
      const oldestIdx = this.hazards.findIndex((h) => h.kind === 'SPIDER_WEB');
      if (oldestIdx >= 0) this.hazards.splice(oldestIdx, 1);
    }
    this.hazards.push({
      id: this.nextId++,
      kind: 'SPIDER_WEB',
      x: clamp(x, 85, ARENA_W - 85),
      y: clamp(y, 85, ARENA_H - 85),
      radius: 64,
      timer: 4.5,
      duration: 4.5,
      damage: 0,
      tickTimer: 0,
      triggered: false,
    });
  }

  private fireHairSnake(
    e: EnemyEntity,
    hairAngleOffset: number,
    aimAngle: number,
    speed: number,
    damage: number
  ): void {
    const hairWorldAng = e.facing + hairAngleOffset;
    const tipDist = e.radius + 14;
    const sx = e.x + Math.cos(hairWorldAng) * tipDist;
    const sy = e.y + Math.sin(hairWorldAng) * tipDist;
    this.spawnBurst(sx, sy, 5, '#a3e635', 115);
    const scaledSpeed = speed * this.currentProjSpeedScale;
    this.addProjectile({
      id: this.nextId++,
      x: sx,
      y: sy,
      vx: Math.cos(aimAngle) * scaledSpeed,
      vy: Math.sin(aimAngle) * scaledSpeed,
      radius: 10,
      damage,
      fromPlayer: false,
      deflected: false,
      life: 3.1,
      maxLife: 3.1,
      color: '#22c55e',
      trail: [],
      shape: 'SNAKE',
      spinAngle: aimAngle,
      snakeBaseAngle: aimAngle,
      snakeSpeed: speed,
    });
  }

  private fireProjectile(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    color: string,
    radius: number,
    shape: 'ORB' | 'SWORD' | 'WEB' | 'AXE' | 'SNAKE' | 'STONE' | 'SCYTHE' | 'THUNDERBOLT' = 'ORB',
    life = 3.4
  ): void {
    const scaledSpeed = speed * this.currentProjSpeedScale;
    this.addProjectile({
      id: this.nextId++,
      x: x + Math.cos(angle) * 20,
      y: y + Math.sin(angle) * 20,
      vx: Math.cos(angle) * scaledSpeed,
      vy: Math.sin(angle) * scaledSpeed,
      radius,
      damage,
      fromPlayer: false,
      deflected: false,
      life,
      maxLife: life,
      color,
      trail: [],
      shape,
      spinAngle:
        shape === 'WEB' || shape === 'AXE' || shape === 'SCYTHE'
          ? Math.random() * Math.PI * 2
          : shape === 'SNAKE' || shape === 'THUNDERBOLT'
          ? angle
          : undefined,
      snakeBaseAngle: shape === 'SNAKE' ? angle : undefined,
      snakeSpeed: shape === 'SNAKE' ? scaledSpeed : undefined,
    });
  }

  private updateProjectiles(dt: number): void {
    const p = this.player;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];

      if (proj.shape === 'SNAKE') {
        const baseAng = proj.snakeBaseAngle ?? Math.atan2(proj.vy, proj.vx);
        const baseSpd = proj.snakeSpeed ?? Math.hypot(proj.vx, proj.vy);
        const slither = Math.cos(proj.life * 15 + proj.id * 1.7) * 95;
        const perp = baseAng + Math.PI / 2;
        proj.vx = Math.cos(baseAng) * baseSpd + Math.cos(perp) * slither;
        proj.vy = Math.sin(baseAng) * baseSpd + Math.sin(perp) * slither;
        proj.spinAngle = Math.atan2(proj.vy, proj.vx);
      }

      if (proj.vsGravity) {
        proj.vy += proj.vsGravity * dt;
      }

      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.life -= dt;

      if (proj.element && Math.random() < dt * 28) {
        this.spawnElementBurst(proj.x, proj.y, proj.element, 1, 70);
      }

      if (proj.shape === 'WEB') {
        proj.spinAngle = (proj.spinAngle ?? 0) + dt * 9;
      } else if (proj.shape === 'AXE') {
        proj.spinAngle = (proj.spinAngle ?? 0) + dt * 18;
      } else if (proj.shape === 'STONE' && proj.isBoneSpin) {
        proj.spinAngle = (proj.spinAngle ?? 0) + dt * 22;
      } else if (proj.shape === 'BOOMERANG') {
        proj.spinAngle = (proj.spinAngle ?? 0) + dt * 22;
        if (!proj.boomerangReturning) {
          proj.boomerangOutTime = (proj.boomerangOutTime ?? 0) - dt;
          if (proj.boomerangCurveDir) {
            const curSpd = Math.hypot(proj.vx, proj.vy) || 670;
            const curAng = Math.atan2(proj.vy, proj.vx) + proj.boomerangCurveDir * 2.05 * dt;
            proj.vx = Math.cos(curAng) * curSpd;
            proj.vy = Math.sin(curAng) * curSpd;
          }
          if (
            (proj.boomerangOutTime ?? 0) <= 0 ||
            this.isOutsideArena(proj.x, proj.y, proj.radius + 12)
          ) {
            if ((proj.scytheHoverTimer ?? 0) > 0) {
              if (proj.vx !== 0 || proj.vy !== 0) {
                proj.hitEnemyIds = [];
              }
              proj.vx *= Math.exp(-16 * dt);
              proj.vy *= Math.exp(-16 * dt);
              proj.scytheHoverTimer = (proj.scytheHoverTimer ?? 0) - dt;
              if (Math.random() < dt * 24) {
                this.spawnBurst(proj.x, proj.y, 1, proj.color || '#f59e0b', 125);
              }
              if ((proj.scytheHoverTimer ?? 0) <= 0) {
                proj.boomerangReturning = true;
                proj.hitEnemyIds = [];
              }
            } else {
              proj.boomerangReturning = true;
              proj.hitEnemyIds = [];
            }
          }
        } else {
          const retAng = Math.atan2(p.y - proj.y, p.x - proj.x);
          const retSpd = 700 * (1 + 0.2 * this.stats.twinCrescentRank);
          const curAng = Math.atan2(proj.vy, proj.vx);
          const angDiff = normalizeAngle(retAng - curAng);
          const steerAng = curAng + clamp(angDiff, -8.5 * dt, 8.5 * dt);
          proj.vx = Math.cos(steerAng) * retSpd;
          proj.vy = Math.sin(steerAng) * retSpd;
          const catchR = p.radius + 22;
          if (distSq(proj.x, proj.y, p.x, p.y) <= catchR * catchR) {
            p.attackCooldown = Math.min(p.attackCooldown, 0.06);
            if (!p.isReloading && p.ammo < p.maxAmmo) {
              p.ammo = Math.min(p.maxAmmo, p.ammo + 1);
            }
            this.spawnBurst(p.x, p.y, 6, '#fbbf24', 110);
            if (this.stats.huntressCatchRank > 0) {
              const rank = this.stats.huntressCatchRank;
              const wasActive = this.catchSurgeTimer > 0;
              this.catchSurgeTimer = 2.5;
              const dashShave = 0.5 * rank;
              if (p.dashCharges < this.stats.maxDashCharges) {
                const rechargeDur = p.dashRechargeDuration * this.stats.dashCooldownMult;
                p.dashRechargeTimer += dashShave;
                if (p.dashRechargeTimer >= rechargeDur) {
                  p.dashRechargeTimer -= rechargeDur;
                  p.dashCharges = Math.min(this.stats.maxDashCharges, p.dashCharges + 1);
                  if (p.dashCharges >= this.stats.maxDashCharges) p.dashRechargeTimer = 0;
                }
              }
              if (!wasActive) {
                this.addComicCallout(p.x, p.y - 32, 'CATCH!', '#6ee7b7', '#059669', 0.9);
              }
              this.addShockwave({
                x: p.x,
                y: p.y,
                maxRadius: 68,
                life: 0.2,
                maxLife: 0.2,
                color: '#34d399',
                lineWidth: 5,
              });
            }
            swapRemove(this.projectiles, i);
            continue;
          }
        }
        // Boomerang slices/parries enemy projectiles in flight
        for (const other of this.projectiles) {
          if (other.fromPlayer || other === proj) continue;
          if (dist(proj.x, proj.y, other.x, other.y) <= proj.radius + other.radius + 4) {
            other.fromPlayer = true;
            other.deflected = true;
            const bAng = Math.atan2(other.y - p.y, other.x - p.x);
            const bSpd = Math.hypot(other.vx, other.vy) * 1.65;
            other.vx = Math.cos(bAng) * bSpd;
            other.vy = Math.sin(bAng) * bSpd;
            other.snakeBaseAngle = bAng;
            other.snakeSpeed = bSpd;
            other.damage = Math.round(other.damage * this.stats.deflectDamageMult);
            other.color = '#38bdf8';
            other.life = other.maxLife;
            this.runStats.deflects++;
            this.incrementCombo();
            soundEngine.playDeflect();
            this.spawnBurst(other.x, other.y, 8, '#38bdf8', 180);
            this.onProjectileDeflected(other.x, other.y);
          }
        }
      } else if (proj.shape === 'SCYTHE' && !proj.fromPlayer) {
        proj.spinAngle = (proj.spinAngle ?? 0) + dt * 20;
      } else if (proj.shape === 'SCYTHE' && proj.fromPlayer) {
        proj.spinAngle = (proj.spinAngle ?? 0) + dt * 28;
        if ((proj.boomerangOutTime ?? 0) > 0 && proj.life > 0) {
          proj.boomerangOutTime = (proj.boomerangOutTime ?? 0) - dt;
          if (this.isOutsideArena(proj.x, proj.y, proj.radius + 12)) {
            proj.boomerangOutTime = 0;
          }
        } else {
          // Locked into Stationary Spinning Death Vortex!
          proj.vx *= Math.exp(-18 * dt);
          proj.vy *= Math.exp(-18 * dt);
          proj.scytheHoverTimer = (proj.scytheHoverTimer ?? 0) - dt;
          const tickInterval = this.stats.deathVortexRank > 0 ? 0.13 : 0.18;
          proj.scytheVortexTickTimer = (proj.scytheVortexTickTimer ?? 0) + dt;
          if (proj.scytheVortexTickTimer >= tickInterval) {
            proj.scytheVortexTickTimer -= tickInterval;
            proj.hitEnemyIds = [];
          }

          const pullR = 135 + this.stats.deathVortexRank * 50;
          const pullForce = 115 + this.stats.deathVortexRank * 80;
          this.collectNearbyEnemies(proj.x, proj.y, pullR + 48, this.scratchEnemies2);
          for (let ei = 0; ei < this.scratchEnemies2.length; ei++) {
            const e = this.scratchEnemies2[ei];
            const d2 = distSq(proj.x, proj.y, e.x, e.y);
            const maxPull = pullR + e.radius;
            if (d2 > 144 && d2 <= maxPull * maxPull) {
              const pAng = Math.atan2(proj.y - e.y, proj.x - e.x);
              const mult = e.isBoss ? 0.35 : 1;
              e.x += Math.cos(pAng) * pullForce * mult * dt;
              e.y += Math.sin(pAng) * pullForce * mult * dt;
            }
          }
          if (Math.random() < dt * 26) {
            const rAng = Math.random() * Math.PI * 2;
            this.spawnBurst(
              proj.x + Math.cos(rAng) * (proj.radius * 0.85),
              proj.y + Math.sin(rAng) * (proj.radius * 0.85),
              1,
              proj.color || '#c084fc',
              115
            );
          }

          if ((proj.scytheHoverTimer ?? 0) <= 0 || proj.life <= 0) {
            // Detonate in an Underworld Soulfire Blast
            const novaR = proj.radius * 2.3;
            const novaDmg = Math.round(proj.damage * 1.25);
            this.addShockwave({
              x: proj.x,
              y: proj.y,
              maxRadius: novaR,
              life: 0.24,
              maxLife: 0.24,
              color: proj.color || '#a855f7',
              lineWidth: 6,
            });
            this.spawnBurst(proj.x, proj.y, 12, proj.color || '#c084fc', 210);
            this.collectNearbyEnemies(proj.x, proj.y, novaR + 50, this.scratchEnemies2);
            for (let ei = 0; ei < this.scratchEnemies2.length; ei++) {
              const e = this.scratchEnemies2[ei];
              if (e.hp <= 0) continue;
              const hitR = novaR + e.radius;
              if (distSq(proj.x, proj.y, e.x, e.y) <= hitR * hitR) {
                const kAng = Math.atan2(e.y - proj.y, e.x - proj.x);
                this.damageEnemy(
                  e,
                  novaDmg,
                  Math.cos(kAng) * 180,
                  Math.sin(kAng) * 180,
                  true,
                  true,
                  proj.element
                );
                proj.totalHits = (proj.totalHits ?? 0) + 1;
              }
            }
            swapRemove(this.projectiles, i);
            continue;
          }
        }
        // Spinning Reaper Vortex slices enemy projectiles in flight
        for (const other of this.projectiles) {
          if (other.fromPlayer || other === proj) continue;
          if (dist(proj.x, proj.y, other.x, other.y) <= proj.radius + other.radius + 4) {
            other.fromPlayer = true;
            other.deflected = true;
            const bAng = Math.atan2(other.y - p.y, other.x - p.x);
            const bSpd = Math.hypot(other.vx, other.vy) * 1.65;
            other.vx = Math.cos(bAng) * bSpd;
            other.vy = Math.sin(bAng) * bSpd;
            other.snakeBaseAngle = bAng;
            other.snakeSpeed = bSpd;
            other.damage = Math.round(other.damage * this.stats.deflectDamageMult);
            other.color = '#38bdf8';
            other.life = other.maxLife;
            this.runStats.deflects++;
            this.incrementCombo();
            soundEngine.playDeflect();
            this.spawnBurst(other.x, other.y, 8, '#c084fc', 180);
            this.onProjectileDeflected(other.x, other.y);
          }
        }
      } else if (proj.shape === 'SOUNDWAVE') {
        proj.spinAngle = Math.atan2(proj.vy, proj.vx);
        proj.radius += dt * 42;
      } else if (proj.shape === 'SAWBLADE') {
        proj.spinAngle = (proj.spinAngle ?? 0) + dt * 26;
        if (Math.random() < dt * 16 && this.isInView(proj.x, proj.y, 40)) {
          this.spawnShapeBurst(proj.x, proj.y, 'SPARK', 1, ['#f97316', '#fef08a'], 110, 0.7);
        }
      } else if (proj.shape === 'FROST_ORB') {
        proj.spinAngle = (proj.spinAngle ?? 0) + dt * 6;
        proj.frostOrbTickTimer = (proj.frostOrbTickTimer ?? 0) - dt;
        if (proj.frostOrbTickTimer <= 0) {
          proj.frostOrbTickTimer = 0.34;
          const orbR = 205;
          const orbDmg = Math.max(8, Math.round(proj.damage * 0.68));
          let hits = 0;
          this.collectNearbyEnemies(proj.x, proj.y, orbR + 30, this.scratchEnemies2);
          for (let fi = 0; fi < this.scratchEnemies2.length && hits < 2; fi++) {
            const target = this.scratchEnemies2[fi];
            if (target.hp <= 0) continue;
            if (dist(proj.x, proj.y, target.x, target.y) <= orbR + target.radius) {
              hits++;
              target.chillTimer = Math.max(target.chillTimer, 2.2);
              this.addLightningArc({
                x1: proj.x,
                y1: proj.y,
                x2: target.x,
                y2: target.y,
                life: 0.18,
                maxLife: 0.18,
              });
              this.spawnElementBurst(target.x, target.y, 'ICE', 7, 185);
              this.damageEnemy(target, orbDmg, 0, 0, false, true, undefined, 'ICE');
            }
          }
          if (hits > 0 && this.isInView(proj.x, proj.y, 60)) {
            this.addElemental3dFx('ICE', proj.x, proj.y, 32);
            this.addShockwave({
              x: proj.x,
              y: proj.y,
              maxRadius: 56,
              life: 0.18,
              maxLife: 0.18,
              color: '#38bdf8',
              lineWidth: 4,
            });
          }
        }
      } else if (proj.shape === 'CHAKRAM' || proj.shape === 'COMET') {
        proj.spinAngle = proj.shape === 'CHAKRAM' ? (proj.spinAngle ?? 0) + dt * 28 : Math.atan2(proj.vy, proj.vx);
        if (proj.homingTurnRate) {
          let target = proj.targetEnemyId ? this.enemyById.get(proj.targetEnemyId) ?? null : null;
          if (!target || target.hp <= 0) {
            target = this.findNearestEnemy(proj.x, proj.y, 520, false, proj.lastHitEnemyId).enemy;
            proj.targetEnemyId = target?.id ?? null;
          }
          if (target && target.hp > 0) {
            const spd = Math.hypot(proj.vx, proj.vy) || 640;
            const curAng = Math.atan2(proj.vy, proj.vx);
            const desired = Math.atan2(target.y - proj.y, target.x - proj.x);
            const diff = normalizeAngle(desired - curAng);
            const nextAng = curAng + clamp(diff, -proj.homingTurnRate * dt, proj.homingTurnRate * dt);
            proj.vx = Math.cos(nextAng) * spd;
            proj.vy = Math.sin(nextAng) * spd;
          }
        }
        if (proj.shape === 'COMET' && Math.random() < dt * 24 && this.isInView(proj.x, proj.y, 40)) {
          this.spawnShapeBurst(proj.x, proj.y, 'STAR', 1, [proj.color || '#c084fc', '#fef08a'], 95, 0.75, 1, true);
        }
      } else if (
        proj.shape === 'SWORD' ||
        proj.shape === 'THUNDERBOLT' ||
        proj.shape === 'ARROW' ||
        proj.shape === 'SHIELD' ||
        proj.shape === 'TRIDENT' ||
        proj.shape === 'JAVELIN' ||
        proj.shape === 'ARCANE_ORB' ||
        proj.shape === 'GOD_SPIRIT'
      ) {
        if (
          proj.shape === 'SWORD' ||
          proj.shape === 'SHIELD' ||
          proj.shape === 'ARCANE_ORB' ||
          proj.shape === 'GOD_SPIRIT'
        ) {
          proj.spinAngle = (proj.spinAngle ?? 0) + dt * 20;
        } else {
          proj.spinAngle = Math.atan2(proj.vy, proj.vx);
          if (proj.shape === 'THUNDERBOLT' && Math.random() < dt * 32) {
            this.spawnElementBurst(proj.x, proj.y, 'LIGHTNING', 1, 90);
          } else if (proj.shape === 'TRIDENT' && Math.random() < dt * 26) {
            this.spawnElementBurst(proj.x, proj.y, 'WATER', 1, 75);
          } else if (proj.is3dFx && proj.element && Math.random() < dt * 24) {
            this.spawnElementBurst(proj.x, proj.y, proj.element, 1, 80);
          }
        }
        if (proj.is3dFx && proj.element && proj.shape === 'GOD_SPIRIT' && Math.random() < dt * 22) {
          this.spawnElementBurst(proj.x, proj.y, proj.element, 1, 75);
        }
        if (proj.shape === 'SHIELD' && this.stats.shieldBastionRank > 0) {
          for (const other of this.projectiles) {
            if (other.fromPlayer || other === proj) continue;
            if (dist(proj.x, proj.y, other.x, other.y) <= proj.radius + other.radius + 5) {
              other.fromPlayer = true;
              other.deflected = true;
              const bAng = Math.atan2(other.y - p.y, other.x - p.x);
              const bSpd = Math.hypot(other.vx, other.vy) * 1.65;
              other.vx = Math.cos(bAng) * bSpd;
              other.vy = Math.sin(bAng) * bSpd;
              other.snakeBaseAngle = bAng;
              other.snakeSpeed = bSpd;
              other.damage = Math.round(other.damage * this.stats.deflectDamageMult);
              other.color = '#38bdf8';
              other.life = other.maxLife;
              this.runStats.deflects++;
              this.incrementCombo();
              soundEngine.playShieldClang();
              this.spawnBurst(other.x, other.y, 8, '#38bdf8', 180);
              this.onProjectileDeflected(other.x, other.y);
            }
          }
        }
        if ((proj.shape === 'ARCANE_ORB' || proj.shape === 'GOD_SPIRIT') && proj.homingTurnRate) {
          let target = proj.targetEnemyId ? this.enemyById.get(proj.targetEnemyId) ?? null : null;
          if (!target || target.hp <= 0) {
            target = this.findNearestEnemy(proj.x, proj.y, 460, false).enemy;
            proj.targetEnemyId = target?.id ?? null;
          }
          const spd = Math.hypot(proj.vx, proj.vy) || 680;
          let curAng = Math.atan2(proj.vy, proj.vx);
          if (proj.curveDir && proj.maxLife - proj.life < 0.18) {
            curAng += proj.curveDir * 2.8 * dt;
          } else if (target && target.hp > 0) {
            const desired = Math.atan2(target.y - proj.y, target.x - proj.x);
            const diff = normalizeAngle(desired - curAng);
            curAng += clamp(diff, -proj.homingTurnRate * dt, proj.homingTurnRate * dt);
          }
          proj.vx = Math.cos(curAng) * spd;
          proj.vy = Math.sin(curAng) * spd;
        } else if (proj.targetEnemyId) {
          const target = this.enemyById.get(proj.targetEnemyId);
          if (target && target.hp > 0) {
            const ang = Math.atan2(target.y - proj.y, target.x - proj.x);
            const spd = Math.hypot(proj.vx, proj.vy) || (proj.shape === 'THUNDERBOLT' ? 880 : 720);
            proj.vx = Math.cos(ang) * spd;
            proj.vy = Math.sin(ang) * spd;
          }
        }
      }

      if (
        proj.ricochetWalls &&
        proj.life > 0 &&
        this.isOutsideArena(proj.x, proj.y, proj.radius)
      ) {
        const wallPad = 56 + proj.radius;
        let bounced = false;
        if (proj.x < wallPad) {
          proj.x = wallPad;
          proj.vx = Math.abs(proj.vx);
          bounced = true;
        } else if (proj.x > ARENA_W - wallPad) {
          proj.x = ARENA_W - wallPad;
          proj.vx = -Math.abs(proj.vx);
          bounced = true;
        }
        if (proj.y < wallPad) {
          proj.y = wallPad;
          proj.vy = Math.abs(proj.vy);
          bounced = true;
        } else if (proj.y > ARENA_H - wallPad) {
          proj.y = ARENA_H - wallPad;
          proj.vy = -Math.abs(proj.vy);
          bounced = true;
        }
        if (bounced) {
          proj.hitEnemyIds = [];
          if (this.isInView(proj.x, proj.y, 60)) {
            this.spawnBurst(proj.x, proj.y, 6, proj.color || '#38bdf8', 150);
          }
        }
      }

      if (
        (proj.shape === 'STONE' || proj.shape === 'SHIELD') &&
        (proj.ricochetsLeft ?? 0) > 0 &&
        proj.life > 0 &&
        this.isOutsideArena(proj.x, proj.y, proj.radius)
      ) {
        const wallPad = 56 + proj.radius;
        let bounced = false;
        if (proj.x < wallPad) {
          proj.x = wallPad;
          proj.vx = Math.abs(proj.vx);
          bounced = true;
        } else if (proj.x > ARENA_W - wallPad) {
          proj.x = ARENA_W - wallPad;
          proj.vx = -Math.abs(proj.vx);
          bounced = true;
        }
        if (proj.y < wallPad) {
          proj.y = wallPad;
          proj.vy = Math.abs(proj.vy);
          bounced = true;
        } else if (proj.y > ARENA_H - wallPad) {
          proj.y = ARENA_H - wallPad;
          proj.vy = -Math.abs(proj.vy);
          bounced = true;
        }
        if (bounced) {
          proj.ricochetsLeft = (proj.ricochetsLeft ?? 1) - 1;
          proj.lastHitEnemyId = undefined;
          if (proj.shape === 'STONE' && this.stats.ricochetPebblesRank > 0) {
            proj.damage = Math.round(proj.damage * (1 + 0.15 * this.stats.ricochetPebblesRank));
          }
          if (proj.shape === 'SHIELD') soundEngine.playShieldClang();
          else soundEngine.playDeflect();
          this.spawnBurst(proj.x, proj.y, 7, proj.shape === 'SHIELD' ? '#38bdf8' : '#facc15', 165);
        }
      }

      if (
        proj.shape !== 'BOOMERANG' &&
        !(proj.shape === 'SCYTHE' && proj.fromPlayer) &&
        (proj.life <= 0 || (!proj.vsGravity && !proj.ricochetWalls && this.isOutsideArena(proj.x, proj.y, proj.radius)))
      ) {
        if (proj.shape === 'WEB' && !proj.fromPlayer) {
          this.spawnSpiderWebHazard(proj.x, proj.y);
        }
        if (this.isInView(proj.x, proj.y, 40)) {
          this.spawnBurst(proj.x, proj.y, 6, proj.color, 110);
        }
        swapRemove(this.projectiles, i);
        continue;
      }

      if (proj.shape === 'BOOMERANG' && proj.life <= 0) {
        swapRemove(this.projectiles, i);
        continue;
      }

      // Pillar collision (ricochet swords, crescent waves, player thunderbolts, spirit arrows, tridents, chakrams, comets, frost orbs, player axes & reaper scythes soar over pillars)
      let hitPillar = false;
      if (
        proj.shape !== 'SWORD' &&
        proj.shape !== 'CRESCENT' &&
        proj.shape !== 'SOUNDWAVE' &&
        !(proj.shape === 'THUNDERBOLT' && proj.fromPlayer) &&
        proj.shape !== 'ARROW' &&
        proj.shape !== 'CHAKRAM' &&
        proj.shape !== 'COMET' &&
        proj.shape !== 'FROST_ORB' &&
        !(proj.shape === 'SCYTHE' && proj.fromPlayer) &&
        proj.shape !== 'TRIDENT' &&
        proj.shape !== 'JAVELIN' &&
        !(proj.shape === 'AXE' && proj.fromPlayer)
      ) {
        for (const pil of this.pillars) {
          if (pil.destroyed) continue;
          const minPilD = pil.radius + proj.radius;
          if (distSq(proj.x, proj.y, pil.x, pil.y) < minPilD * minPilD) {
            pil.hp -= proj.damage * (proj.shape === 'AXE' ? 1.5 : 0.6);
            pil.hitFlash = 0.08;
            this.spawnBurst(proj.x, proj.y, proj.shape === 'AXE' ? 12 : 8, proj.shape === 'AXE' ? '#f97316' : '#cbd5e1', 165);
            if (pil.hp <= 0) {
              pil.destroyed = true;
              this.spawnBurst(pil.x, pil.y, 24, '#94a3b8', 240);
              this.addTrauma(0.25);
            }
            if (proj.shape === 'BOOMERANG' && !proj.boomerangReturning) {
              proj.boomerangReturning = true;
              proj.hitEnemyIds = [];
              break;
            }
            if (proj.ricochetWalls || ((proj.shape === 'STONE' || proj.shape === 'SHIELD') && (proj.ricochetsLeft ?? 0) > 0)) {
              if (!proj.ricochetWalls) {
                proj.ricochetsLeft = (proj.ricochetsLeft ?? 1) - 1;
              } else {
                proj.hitEnemyIds = [];
              }
              if (proj.shape === 'STONE' && this.stats.ricochetPebblesRank > 0) {
                proj.damage = Math.round(proj.damage * (1 + 0.15 * this.stats.ricochetPebblesRank));
              }
              const nx = proj.x - pil.x;
              const ny = proj.y - pil.y;
              const nLen = Math.hypot(nx, ny) || 1;
              const unx = nx / nLen;
              const uny = ny / nLen;
              const dot = proj.vx * unx + proj.vy * uny;
              if (dot < 0) {
                proj.vx -= 2 * dot * unx;
                proj.vy -= 2 * dot * uny;
              }
              proj.x = pil.x + unx * (pil.radius + proj.radius + 2);
              proj.y = pil.y + uny * (pil.radius + proj.radius + 2);
              if (proj.shape === 'SHIELD') soundEngine.playShieldClang();
              else soundEngine.playDeflect();
              this.spawnBurst(proj.x, proj.y, 7, proj.shape === 'SHIELD' ? '#38bdf8' : '#facc15', 165);
              break;
            }
            hitPillar = true;
            break;
          }
        }
      }
      if (hitPillar) {
        if (proj.shape === 'WEB' && !proj.fromPlayer) {
          this.spawnSpiderWebHazard(proj.x, proj.y);
        }
        swapRemove(this.projectiles, i);
        continue;
      }

      if (proj.fromPlayer) {
        this.collectNearbyEnemies(proj.x, proj.y, proj.radius + 54, this.projHitCandidates);
        for (let ci = 0; ci < this.projHitCandidates.length; ci++) {
          const e = this.projHitCandidates[ci];
          if (e.hp <= 0) continue;
          if ((proj.shape === 'SWORD' || proj.shape === 'STONE' || proj.shape === 'SHIELD' || proj.shape === 'CHAKRAM') && e.id === proj.lastHitEnemyId) continue;
          if (
            (proj.shape === 'BOOMERANG' ||
              proj.shape === 'CRESCENT' ||
              proj.shape === 'SOUNDWAVE' ||
              proj.shape === 'SCYTHE' ||
              proj.shape === 'TRIDENT' ||
              proj.shape === 'JAVELIN' ||
              proj.shape === 'ARCANE_ORB' ||
              proj.shape === 'GOD_SPIRIT' ||
              proj.shape === 'SAWBLADE' ||
              proj.shape === 'FROST_ORB' ||
              (proj.pierceLeft ?? 0) > 0) &&
            proj.hitEnemyIds?.includes(e.id)
          )
            continue;
          const hitR = proj.radius + e.radius;
          if (distSq(proj.x, proj.y, e.x, e.y) < hitR * hitR) {
            if (proj.shape === 'ARCANE_ORB') {
              e.hexTimer = Math.max(e.hexTimer, 4.5);
            } else if (proj.shape === 'SOUNDWAVE' && proj.isHarmonicFinisher) {
              e.chillTimer = Math.max(e.chillTimer, 2.4);
              if (!e.isBoss) {
                e.state = 'STAGGERED';
                e.stateTimer = Math.max(e.stateTimer, 0.55);
                e.telegraphKind = 'NONE';
              }
            }
            this.damageEnemy(e, proj.damage, proj.vx * 0.3, proj.vy * 0.3, true, true, proj.element);
            if (proj.splashRadius && proj.splashRadius > 0) {
              const splashR = proj.splashRadius;
              const splashDmg = Math.round(proj.damage * 0.55 * Math.max(1, this.stats.thunderPelletRank));
              this.addElementalFx({
                kind: 'EARTH_CRACK',
                x: proj.x,
                y: proj.y,
                angle: Math.random() * Math.PI * 2,
                radius: splashR * 0.9,
                life: 0.55,
                maxLife: 0.55,
                color: '#d97706',
              });
              this.addShockwave({
                x: proj.x,
                y: proj.y,
                maxRadius: splashR,
                life: 0.26,
                maxLife: 0.26,
                color: proj.color || '#facc15',
                lineWidth: 7,
              });
              if (proj.element === 'FIRE') {
                this.addElemental3dFx('FIRE', proj.x, proj.y, Math.min(54, splashR * 0.7));
              } else {
                this.addElemental3dFx('EARTH', proj.x, proj.y, Math.min(50, splashR * 0.65));
              }
              this.spawnShapeBurst(proj.x, proj.y, 'ROCK', 12, ['#a8a29e', '#78716c', '#d6d3d1', '#f59e0b'], 245, 1.05, 1, true);
              this.spawnShapeBurst(proj.x, proj.y, 'SPARK', 8, ['#fef08a', '#f97316'], 230, 1, 1, true);
              this.collectNearbyEnemies(proj.x, proj.y, splashR + 52, this.scratchEnemies2);
              for (let si = 0; si < this.scratchEnemies2.length; si++) {
                const other = this.scratchEnemies2[si];
                if (other.id === e.id || other.hp <= 0) continue;
                const sR = splashR + other.radius;
                if (distSq(proj.x, proj.y, other.x, other.y) <= sR * sR) {
                  const kbAng = Math.atan2(other.y - proj.y, other.x - proj.x);
                  this.damageEnemy(
                    other,
                    splashDmg,
                    Math.cos(kbAng) * 210,
                    Math.sin(kbAng) * 210,
                    true,
                    true,
                    proj.element
                  );
                }
              }
            }
            if (proj.shape === 'WEB') {
              e.vx *= 0.15;
              e.vy *= 0.15;
              e.stateTimer = Math.max(e.stateTimer, 0.8);
              this.addComicCallout(e.x, e.y - e.radius - 16, 'SNARED!', '#f8fafc', '#475569', 0.8);
            }

            if (
              proj.shape === 'BOOMERANG' ||
              proj.shape === 'CRESCENT' ||
              proj.shape === 'SOUNDWAVE' ||
              proj.shape === 'SCYTHE' ||
              proj.shape === 'TRIDENT' ||
              proj.shape === 'JAVELIN'
            ) {
              if (!proj.hitEnemyIds) proj.hitEnemyIds = [];
              proj.hitEnemyIds.push(e.id);
              proj.totalHits = (proj.totalHits ?? 0) + 1;
              if (proj.is3dFx && proj.element) {
                this.spawnElementBurst(e.x, e.y, proj.element, 6, 195);
              } else {
                this.spawnBurst(proj.x, proj.y, 8, proj.color || '#f59e0b', 180);
              }
              continue;
            }

            if (proj.shape === 'STONE' && (proj.ricochetsLeft ?? 0) > 0) {
              const searchR = proj.isBoneSpin ? 460 : 380;
              const nextTarget = this.findNearestEnemy(proj.x, proj.y, searchR, false, e.id).enemy;
              if (nextTarget) {
                proj.ricochetsLeft = (proj.ricochetsLeft ?? 1) - 1;
                proj.lastHitEnemyId = e.id;
                if (this.stats.ricochetPebblesRank > 0) {
                  proj.damage = Math.round(proj.damage * (1 + 0.15 * this.stats.ricochetPebblesRank));
                }
                const bounceAng = Math.atan2(nextTarget.y - proj.y, nextTarget.x - proj.x);
                let spd = Math.hypot(proj.vx, proj.vy) || 860;
                if (proj.isBoneSpin) spd = Math.min(980, spd * 1.1);
                proj.vx = Math.cos(bounceAng) * spd;
                proj.vy = Math.sin(bounceAng) * spd;
                proj.life = Math.max(proj.life, proj.isBoneSpin ? 0.75 : 0.45);
                soundEngine.playDeflect();
                if (proj.isBoneSpin) {
                  this.spawnShapeBurst(proj.x, proj.y, 'SPARK', 6, ['#f8fafc', '#fde047'], 190, 0.85);
                } else {
                  this.spawnShapeBurst(proj.x, proj.y, 'ROCK', 6, ['#d6d3d1', '#a8a29e', '#facc15'], 190, 0.8);
                }
                break;
              }
            }

            if (proj.shape === 'SHIELD') {
              if (this.stats.shieldShockwaveRank > 0) {
                const sRank = this.stats.shieldShockwaveRank;
                const shockR = 85 + sRank * 30;
                const shockDmg = Math.round(proj.damage * (0.45 + 0.15 * sRank));
                if (!e.isBoss) {
                  e.state = 'STAGGERED';
                  e.stateTimer = Math.max(e.stateTimer, 0.7);
                  e.telegraphKind = 'NONE';
                }
                this.addElementalFx({
                  kind: 'EARTH_CRACK',
                  x: proj.x,
                  y: proj.y,
                  angle: Math.random() * Math.PI * 2,
                  radius: shockR * 0.78,
                  life: 0.42,
                  maxLife: 0.42,
                  color: proj.color || '#f59e0b',
                });
                this.addShockwave({
                  x: proj.x,
                  y: proj.y,
                  maxRadius: shockR,
                  life: 0.24,
                  maxLife: 0.24,
                  color: proj.color || '#38bdf8',
                  lineWidth: 6,
                });
                this.spawnShapeBurst(proj.x, proj.y, 'ROCK', 8, ['#d6d3d1', '#78716c', proj.color || '#38bdf8'], 215, 0.9);
                this.spawnShapeBurst(proj.x, proj.y, 'SPARK', 8, ['#fef08a', proj.color || '#38bdf8'], 230);
                this.collectNearbyEnemies(proj.x, proj.y, shockR + 52, this.scratchEnemies2);
                for (let si = 0; si < this.scratchEnemies2.length; si++) {
                  const other = this.scratchEnemies2[si];
                  if (other.id === e.id || other.hp <= 0) continue;
                  const sR = shockR + other.radius;
                  if (distSq(proj.x, proj.y, other.x, other.y) <= sR * sR) {
                    const kbAng = Math.atan2(other.y - proj.y, other.x - proj.x);
                    if (!other.isBoss) {
                      other.state = 'STAGGERED';
                      other.stateTimer = Math.max(other.stateTimer, 0.7);
                      other.telegraphKind = 'NONE';
                    }
                    this.damageEnemy(
                      other,
                      shockDmg,
                      Math.cos(kbAng) * (other.isBoss ? 110 : 280),
                      Math.sin(kbAng) * (other.isBoss ? 110 : 280),
                      true,
                      true,
                      proj.element
                    );
                  }
                }
              }
              if ((proj.ricochetsLeft ?? 0) > 0) {
                const nextTarget = this.findNearestEnemy(proj.x, proj.y, 460, false, e.id).enemy;
                if (nextTarget) {
                  proj.ricochetsLeft = (proj.ricochetsLeft ?? 1) - 1;
                  proj.lastHitEnemyId = e.id;
                  if (this.stats.shieldBounceRank > 0) {
                    proj.damage = Math.round(proj.damage * (1 + 0.18 * this.stats.shieldBounceRank));
                  }
                  const bounceAng = Math.atan2(nextTarget.y - proj.y, nextTarget.x - proj.x);
                  const spd = Math.hypot(proj.vx, proj.vy) || 740;
                  proj.vx = Math.cos(bounceAng) * spd;
                  proj.vy = Math.sin(bounceAng) * spd;
                  proj.life = Math.max(proj.life, 0.85);
                  soundEngine.playShieldClang();
                  if (proj.is3dFx && proj.element) {
                    this.spawnElementBurst(e.x, e.y, proj.element, 6, 195);
                  } else {
                    this.spawnBurst(proj.x, proj.y, 10, '#38bdf8', 200);
                  }
                  this.addComicCallout(e.x, e.y - e.radius - 16, 'CLANG!', '#bae6fd', '#0284c7', 0.85);
                  break;
                }
              }
              if (proj.is3dFx && proj.element) {
                this.spawnElementBurst(e.x, e.y, proj.element, 6, 195);
              }
            }

            if (proj.shape === 'SWORD' && (proj.ricochetsLeft ?? 0) > 0) {
              proj.ricochetsLeft = (proj.ricochetsLeft ?? 1) - 1;
              proj.lastHitEnemyId = e.id;

              let nextTarget: EnemyEntity | null = null;
              if (proj.ricochetPair) {
                const partnerId =
                  proj.ricochetPair[0] === e.id ? proj.ricochetPair[1] : proj.ricochetPair[0];
                const partner = this.enemyById.get(partnerId);
                nextTarget = partner && partner.hp > 0 ? partner : null;
              }

              if (!nextTarget) {
                nextTarget = this.findNearestEnemy(e.x, e.y, Infinity, false, e.id).enemy;
                if (nextTarget) {
                  proj.ricochetPair = [e.id, nextTarget.id];
                }
              }

              if (nextTarget) {
                const bounceAng = Math.atan2(nextTarget.y - proj.y, nextTarget.x - proj.x);
                const spd = 660;
                proj.vx = Math.cos(bounceAng) * spd;
                proj.vy = Math.sin(bounceAng) * spd;
                proj.targetEnemyId = nextTarget.id;
                proj.life = Math.max(proj.life, 2.2);
                soundEngine.playDeflect();
                this.spawnBurst(proj.x, proj.y, 10, '#2dd4bf', 200);
                this.addComicCallout(e.x, e.y - e.radius - 16, 'PING!', '#ccfbf1', '#0d9488', 0.8);
                break;
              }
            }

            if (proj.shape === 'THUNDERBOLT') {
              this.spawnElementBurst(e.x, e.y, 'LIGHTNING', 12, 230);
              const chainedIds = new Set<number>([e.id]);
              let prevX = e.x;
              let prevY = e.y;
              let hopDmg = Math.round(proj.damage * 0.72);
              for (let hop = 0; hop < 3; hop++) {
                let nextTarget: EnemyEntity | null = null;
                let bestD2 = Infinity;
                this.collectNearbyEnemies(prevX, prevY, 310, this.scratchEnemies2);
                for (let ci = 0; ci < this.scratchEnemies2.length; ci++) {
                  const cand = this.scratchEnemies2[ci];
                  if (cand.hp <= 0 || chainedIds.has(cand.id)) continue;
                  const maxD = 260 + cand.radius;
                  const d2 = distSq(prevX, prevY, cand.x, cand.y);
                  if (d2 <= maxD * maxD && d2 < bestD2) {
                    bestD2 = d2;
                    nextTarget = cand;
                  }
                }
                if (!nextTarget) break;
                chainedIds.add(nextTarget.id);
                this.addLightningArc({
                  x1: prevX,
                  y1: prevY,
                  x2: nextTarget.x,
                  y2: nextTarget.y,
                  life: 0.22,
                  maxLife: 0.22,
                });
                this.spawnElementBurst(nextTarget.x, nextTarget.y, 'LIGHTNING', 8, 190);
                const finalHopDmg = nextTarget.soakTimer > 0 ? Math.round(hopDmg * 1.25) : hopDmg;
                const nx = nextTarget.x;
                const ny = nextTarget.y;
                this.damageEnemy(nextTarget, finalHopDmg, 0, 0, false, true);
                prevX = nx;
                prevY = ny;
                hopDmg = Math.max(8, Math.round(hopDmg * 0.8));
              }
            }

            if (proj.isCatPounce) {
              this.spawnShapeBurst(e.x, e.y, 'SPARK', 6, ['#fbbf24', '#fef08a'], 210, 0.9);
            }

            if (proj.shape === 'CHAKRAM' && (proj.ricochetsLeft ?? 0) > 0) {
              const nextTarget = this.findNearestEnemy(proj.x, proj.y, 480, false, e.id).enemy;
              if (nextTarget) {
                proj.ricochetsLeft = (proj.ricochetsLeft ?? 1) - 1;
                proj.lastHitEnemyId = e.id;
                proj.damage = Math.round(proj.damage * 1.12);
                const bounceAng = Math.atan2(nextTarget.y - proj.y, nextTarget.x - proj.x);
                const spd = Math.hypot(proj.vx, proj.vy) || 760;
                proj.vx = Math.cos(bounceAng) * spd;
                proj.vy = Math.sin(bounceAng) * spd;
                proj.targetEnemyId = nextTarget.id;
                proj.life = Math.max(proj.life, 1.2);
                soundEngine.playDeflect();
                this.spawnShapeBurst(proj.x, proj.y, 'SPARK', 6, ['#38bdf8', '#e0f2fe', '#facc15'], 210, 0.9);
                break;
              }
            }

            if (proj.shape === 'COMET') {
              this.spawnShapeBurst(proj.x, proj.y, 'STAR', 10, ['#fef08a', '#c084fc', '#38bdf8'], 235, 1.05);
              this.addShockwave({
                x: proj.x,
                y: proj.y,
                maxRadius: 62,
                life: 0.22,
                maxLife: 0.22,
                color: proj.color || '#c084fc',
                lineWidth: 5,
              });
              const splashDmg = Math.round(proj.damage * 0.5);
              this.collectNearbyEnemies(proj.x, proj.y, 68, this.scratchEnemies2);
              for (let si = 0; si < this.scratchEnemies2.length; si++) {
                const other = this.scratchEnemies2[si];
                if (other.id === e.id || other.hp <= 0) continue;
                if (dist(proj.x, proj.y, other.x, other.y) <= 62 + other.radius) {
                  this.damageEnemy(other, splashDmg, 0, 0, false, true);
                }
              }
            }

            if (
              (proj.shape === 'ARCANE_ORB' ||
                proj.shape === 'ARROW' ||
                proj.shape === 'GOD_SPIRIT' ||
                proj.shape === 'AXE' ||
                proj.shape === 'ORB' ||
                proj.shape === 'SAWBLADE' ||
                proj.shape === 'FROST_ORB') &&
              (proj.pierceLeft ?? 0) > 0
            ) {
              proj.pierceLeft = (proj.pierceLeft ?? 1) - 1;
              if (!proj.hitEnemyIds) proj.hitEnemyIds = [];
              proj.hitEnemyIds.push(e.id);
              proj.targetEnemyId = null;
              if (proj.is3dFx && proj.element) {
                this.spawnElementBurst(e.x, e.y, proj.element, 5, 180);
              } else {
                this.spawnBurst(proj.x, proj.y, 7, proj.color || '#fde047', 165);
              }
              continue;
            }

            if (proj.is3dFx && proj.element && proj.shape !== 'THUNDERBOLT') {
              this.spawnElementBurst(e.x, e.y, proj.element, 5, 180);
            }
            swapRemove(this.projectiles, i);
            break;
          }
        }
      } else {
        const aegisBonus = this.activePowerUp?.kind === 'AEGIS_WARD' ? 18 : 0;
        const pHitR = proj.radius + p.radius - 2 + aegisBonus;
        if (this.achillesLeapTimer <= 0 && distSq(proj.x, proj.y, p.x, p.y) < pHitR * pHitR) {
          if (this.activePowerUp?.kind === 'AEGIS_WARD') {
            proj.fromPlayer = true;
            proj.deflected = true;
            const ang = Math.atan2(proj.y - p.y, proj.x - p.x);
            const spd = Math.hypot(proj.vx, proj.vy) * 1.65;
            proj.vx = Math.cos(ang) * spd;
            proj.vy = Math.sin(ang) * spd;
            proj.snakeBaseAngle = ang;
            proj.snakeSpeed = spd;
            proj.color = '#38bdf8';
            proj.life = proj.maxLife;
            soundEngine.playDeflect();
            this.spawnBurst(proj.x, proj.y, 8, '#38bdf8', 180);
            this.onProjectileDeflected(proj.x, proj.y, false);
          } else {
            if (proj.shape === 'WEB') {
              this.playerWebTimer = Math.max(this.playerWebTimer, 2.0);
              this.spawnSpiderWebHazard(p.x, p.y);
              this.spawnBurst(proj.x, proj.y, 12, '#f8fafc', 180);
              this.addComicCallout(p.x, p.y - 34, 'WEBBED!', '#f8fafc', '#64748b', 0.95);
            } else if (proj.shape === 'SNAKE') {
              this.spawnBurst(proj.x, proj.y, 10, '#22c55e', 175);
              this.addComicCallout(p.x, p.y - 32, 'HISSS!', '#bef264', '#15803d', 0.9);
            }
            this.damagePlayer(proj.damage, proj.x, proj.y);
            swapRemove(this.projectiles, i);
          }
        }
      }
    }
  }

  private updatePetLizards(dt: number): void {
    if (this.petLizards.length === 0) return;
    const p = this.player;

    for (let idx = 0; idx < this.petLizards.length; idx++) {
      const liz = this.petLizards[idx];
      if (liz.attackTimer > 0) liz.attackTimer -= dt;
      if (liz.lungeTimer > 0) liz.lungeTimer -= dt;

      let found = this.findNearestEnemy(liz.x, liz.y, 520, true);
      if (!found.enemy) {
        found = this.findNearestEnemy(liz.x, liz.y, Infinity, true);
      }
      const target = found.enemy;
      const bestDist = target ? Math.sqrt(found.distSq) : Infinity;

      if (liz.lungeTimer > 0) {
        liz.x += liz.vx * dt;
        liz.y += liz.vy * dt;
        liz.wagPhase += dt * 20;
        if (Math.random() < 0.6) {
          this.spawnBurst(liz.x, liz.y, 1, '#f97316', 65);
        }
        this.constrainToArena(liz);
        continue;
      }

      if (target) {
        const toTargetAng = Math.atan2(target.y - liz.y, target.x - liz.x);
        const edgeDist = bestDist - target.radius - liz.radius;

        if (edgeDist > 26) {
          const speed = 325;
          const weave = Math.sin(this.time * 7 + idx * 2.1) * 0.22;
          const moveAng = toTargetAng + weave;
          liz.vx += (Math.cos(moveAng) * speed - liz.vx) * Math.min(1, dt * 10);
          liz.vy += (Math.sin(moveAng) * speed - liz.vy) * Math.min(1, dt * 10);
        } else {
          liz.vx *= Math.exp(-10 * dt);
          liz.vy *= Math.exp(-10 * dt);
        }

        const turnDiff = normalizeAngle(toTargetAng - liz.angle);
        liz.angle += clamp(turnDiff, -dt * 12, dt * 12);

        if (liz.attackTimer <= 0) {
          if (bestDist <= 68 + target.radius) {
            // Fierce Lunge Bite
            liz.attackTimer = 0.62;
            liz.lungeTimer = 0.14;
            liz.vx = Math.cos(toTargetAng) * 520;
            liz.vy = Math.sin(toTargetAng) * 520;
            const biteDmg = Math.round(20 * this.stats.damageMult);
            target.burnTimer = Math.max(target.burnTimer, 1.5);
            this.damageEnemy(
              target,
              biteDmg,
              Math.cos(toTargetAng) * 185,
              Math.sin(toTargetAng) * 185,
              false,
              true,
              undefined,
              undefined,
              true
            );
            this.spawnBurst(target.x, target.y, 7, '#22c55e', 155);
            soundEngine.playHit(false);
          } else if (bestDist <= 290) {
            // Spit allied fiery ember bolt at minion
            liz.attackTimer = 0.85;
            const spitDmg = Math.round(15 * this.stats.damageMult);
            const spitSpeed = 580;
            this.addProjectile({
              id: this.nextId++,
              x: liz.x + Math.cos(toTargetAng) * 16,
              y: liz.y + Math.sin(toTargetAng) * 16,
              vx: Math.cos(toTargetAng) * spitSpeed,
              vy: Math.sin(toTargetAng) * spitSpeed,
              radius: 7,
              damage: spitDmg,
              fromPlayer: true,
              deflected: false,
              life: 0.9,
              maxLife: 0.9,
              color: '#f97316',
              trail: [],
              shape: 'STONE',
              element: 'FIRE',
              is3dFx: true,
            });
            this.spawnElementBurst(
              liz.x + Math.cos(toTargetAng) * 16,
              liz.y + Math.sin(toTargetAng) * 16,
              'FIRE',
              5,
              120
            );
          }
        }
      } else {
        // Trot alongside player when arena is clear
        const followAng = p.aimAngle + (idx === 0 ? 2.3 : -2.3);
        const homeX = p.x + Math.cos(followAng) * 48;
        const homeY = p.y + Math.sin(followAng) * 48;
        const dx = homeX - liz.x;
        const dy = homeY - liz.y;
        const dHome = Math.hypot(dx, dy);
        if (dHome > 12) {
          const moveAng = Math.atan2(dy, dx);
          const spd = Math.min(310, dHome * 5);
          liz.vx += (Math.cos(moveAng) * spd - liz.vx) * Math.min(1, dt * 8);
          liz.vy += (Math.sin(moveAng) * spd - liz.vy) * Math.min(1, dt * 8);
          const turnDiff = normalizeAngle(moveAng - liz.angle);
          liz.angle += clamp(turnDiff, -dt * 10, dt * 10);
        } else {
          liz.vx *= Math.exp(-10 * dt);
          liz.vy *= Math.exp(-10 * dt);
          const turnDiff = normalizeAngle(p.aimAngle - liz.angle);
          liz.angle += clamp(turnDiff, -dt * 8, dt * 8);
        }
      }

      liz.x += liz.vx * dt;
      liz.y += liz.vy * dt;
      liz.wagPhase += dt * (6 + Math.hypot(liz.vx, liz.vy) * 0.045);
      this.constrainToArena(liz);
    }
  }

  private updateBabyDragons(dt: number): void {
    if (this.babyDragons.length === 0) return;
    const p = this.player;

    for (let idx = 0; idx < this.babyDragons.length; idx++) {
      const dr = this.babyDragons[idx];
      if (dr.attackTimer > 0) dr.attackTimer -= dt;
      dr.wingPhase += dt * 15;
      dr.hoverPhase += dt * 3.8;

      let found = this.findNearestEnemy(dr.x, dr.y, 520);
      if (!found.enemy) {
        found = this.findNearestEnemy(dr.x, dr.y, Infinity);
      }
      const target = found.enemy;
      const bestDist = target ? Math.sqrt(found.distSq) : Infinity;

      // Hover dynamically around player's flank, leaning toward nearest threat
      const flankBase = (idx === 0 ? -1.85 : 1.85) + Math.sin(this.time * 1.4 + idx) * 0.25;
      const anchorAng = target ? Math.atan2(target.y - p.y, target.x - p.x) + flankBase * 0.35 : p.aimAngle + flankBase;
      const orbitDist = target ? 76 : 62;
      const desiredX = clamp(p.x + Math.cos(anchorAng) * orbitDist, 75, ARENA_W - 75);
      const desiredY = clamp(p.y + Math.sin(anchorAng) * orbitDist, 75, ARENA_H - 75);

      const dx = desiredX - dr.x;
      const dy = desiredY - dr.y;
      const dHome = Math.hypot(dx, dy);
      if (dHome > 4) {
        const moveAng = Math.atan2(dy, dx);
        const flySpeed = Math.min(430, Math.max(140, dHome * 5.2));
        dr.vx += (Math.cos(moveAng) * flySpeed - dr.vx) * Math.min(1, dt * 8);
        dr.vy += (Math.sin(moveAng) * flySpeed - dr.vy) * Math.min(1, dt * 8);
      } else {
        dr.vx *= Math.exp(-8 * dt);
        dr.vy *= Math.exp(-8 * dt);
      }

      dr.x += dr.vx * dt;
      dr.y += dr.vy * dt;

      const lookAng = target
        ? Math.atan2(target.y - dr.y, target.x - dr.x)
        : Math.hypot(dr.vx, dr.vy) > 30
        ? Math.atan2(dr.vy, dr.vx)
        : p.aimAngle;
      const turnDiff = normalizeAngle(lookAng - dr.angle);
      dr.angle += clamp(turnDiff, -dt * 12, dt * 12);

      // Shoot chain lightning directly from dragon snout!
      if (target && bestDist <= 470 + target.radius && dr.attackTimer <= 0) {
        dr.attackTimer = 0.92;
        const snoutX = dr.x + Math.cos(dr.angle) * 18;
        const snoutY = dr.y + Math.sin(dr.angle) * 18;
        const boltDmg = Math.round(22 * this.stats.damageMult);
        const chainDmg = Math.round(14 * this.stats.damageMult);

        this.addLightningArc({
          x1: snoutX,
          y1: snoutY,
          x2: target.x,
          y2: target.y,
          life: 0.2,
          maxLife: 0.2,
        });
        this.spawnElementBurst(snoutX, snoutY, 'LIGHTNING', 6, 155);
        this.spawnElementBurst(target.x, target.y, 'LIGHTNING', 10, 195);
        this.damageEnemy(target, boltDmg, 0, 0, false, true, undefined, 'LIGHTNING', true);

        // Chain to 1 nearby secondary enemy
        const chainTarget = this.findNearestEnemy(target.x, target.y, 220, false, target.id).enemy;

        if (chainTarget) {
          this.addLightningArc({
            x1: target.x,
            y1: target.y,
            x2: chainTarget.x,
            y2: chainTarget.y,
            life: 0.2,
            maxLife: 0.2,
          });
          this.spawnElementBurst(chainTarget.x, chainTarget.y, 'LIGHTNING', 7, 170);
          this.damageEnemy(chainTarget, chainDmg, 0, 0, false, true, undefined, 'LIGHTNING', true);
        }

        soundEngine.playHit(false);
      }
    }
  }

  private updatePetCyclopses(dt: number): void {
    if (this.petCyclopses.length === 0) return;
    const p = this.player;

    for (let idx = 0; idx < this.petCyclopses.length; idx++) {
      const cyc = this.petCyclopses[idx];
      if (cyc.attackTimer > 0) cyc.attackTimer -= dt;

      let found = this.findNearestEnemy(cyc.x, cyc.y, 600);
      if (!found.enemy) {
        found = this.findNearestEnemy(cyc.x, cyc.y, Infinity);
      }
      const target = found.enemy;
      const bestDist = target ? Math.sqrt(found.distSq) : Infinity;

      // Guard position alongside the player's flanks
      const flankBase = (idx === 0 ? 1.55 : -1.55) + Math.sin(this.time * 1.1 + idx) * 0.18;
      const anchorAng = target
        ? Math.atan2(target.y - p.y, target.x - p.x) + flankBase * 0.45
        : p.aimAngle + flankBase;
      const orbitDist = target ? 68 : 56;
      const desiredX = clamp(p.x + Math.cos(anchorAng) * orbitDist, 82, ARENA_W - 82);
      const desiredY = clamp(p.y + Math.sin(anchorAng) * orbitDist, 82, ARENA_H - 82);

      const dx = desiredX - cyc.x;
      const dy = desiredY - cyc.y;
      const dHome = Math.hypot(dx, dy);
      if (dHome > 6) {
        const moveAng = Math.atan2(dy, dx);
        const speed = Math.min(340, Math.max(120, dHome * 4.8));
        cyc.vx += (Math.cos(moveAng) * speed - cyc.vx) * Math.min(1, dt * 8);
        cyc.vy += (Math.sin(moveAng) * speed - cyc.vy) * Math.min(1, dt * 8);
      } else {
        cyc.vx *= Math.exp(-9 * dt);
        cyc.vy *= Math.exp(-9 * dt);
      }

      cyc.x += cyc.vx * dt;
      cyc.y += cyc.vy * dt;
      cyc.stridePhase += dt * (4 + Math.hypot(cyc.vx, cyc.vy) * 0.04);
      this.constrainToArena(cyc);

      const lookAng = target
        ? Math.atan2(target.y - cyc.y, target.x - cyc.x)
        : Math.hypot(cyc.vx, cyc.vy) > 25
        ? Math.atan2(cyc.vy, cyc.vx)
        : p.aimAngle;
      const turnDiff = normalizeAngle(lookAng - cyc.angle);
      cyc.angle += clamp(turnDiff, -dt * 10, dt * 10);

      // Fire piercing searing laser out of its eye
      if (target && bestDist <= 560 + target.radius && cyc.attackTimer <= 0) {
        cyc.attackTimer = 1.18;
        const eyeX = cyc.x + Math.cos(cyc.angle) * 11;
        const eyeY = cyc.y + Math.sin(cyc.angle) * 11;
        const beamAngle = Math.atan2(target.y - eyeY, target.x - eyeX);
        const cosA = Math.cos(beamAngle);
        const sinA = Math.sin(beamAngle);

        let beamLen = 540;
        if (cosA > 0.0001) beamLen = Math.min(beamLen, (ARENA_W - 48 - eyeX) / cosA);
        else if (cosA < -0.0001) beamLen = Math.min(beamLen, (48 - eyeX) / cosA);
        if (sinA > 0.0001) beamLen = Math.min(beamLen, (ARENA_H - 48 - eyeY) / sinA);
        else if (sinA < -0.0001) beamLen = Math.min(beamLen, (48 - eyeY) / sinA);
        beamLen = Math.max(beamLen, dist(eyeX, eyeY, target.x, target.y) + target.radius);

        const endX = eyeX + cosA * beamLen;
        const endY = eyeY + sinA * beamLen;

        this.addLaserBeam({
          x1: eyeX,
          y1: eyeY,
          x2: endX,
          y2: endY,
          life: 0.22,
          maxLife: 0.22,
          color: '#ef4444',
        });
        this.spawnElementBurst(eyeX, eyeY, 'FIRE', 6, 145);
        this.spawnElementBurst(endX, endY, 'FIRE', 8, 185);

        const beamDmg = Math.round(28 * this.stats.damageMult);
        const segDx = endX - eyeX;
        const segDy = endY - eyeY;
        const lenSq = segDx * segDx + segDy * segDy || 1;

        const beamSnap = this.borrowEnemySnap();
        try {
          for (const e of beamSnap) {
            if (e.hp <= 0) continue;
            const tProj = clamp(((e.x - eyeX) * segDx + (e.y - eyeY) * segDy) / lenSq, 0, 1);
            const closestX = eyeX + tProj * segDx;
            const closestY = eyeY + tProj * segDy;
            if (dist(e.x, e.y, closestX, closestY) <= 13 + e.radius) {
              e.burnTimer = Math.max(e.burnTimer, 1.2);
              this.spawnElementBurst(e.x, e.y, 'FIRE', 9, 195);
              this.damageEnemy(e, beamDmg, cosA * 120, sinA * 120, false, true, undefined, 'FIRE', true);
            }
          }
        } finally {
          this.releaseEnemySnap();
        }

        soundEngine.playLaserBeam();
      }
    }
  }

  private updatePetZeuses(dt: number): void {
    if (this.petZeuses.length === 0) return;
    const p = this.player;

    for (let idx = 0; idx < this.petZeuses.length; idx++) {
      const zeus = this.petZeuses[idx];
      if (zeus.attackTimer > 0) zeus.attackTimer -= dt;
      if (zeus.throwAnimTimer > 0) zeus.throwAnimTimer = Math.max(0, zeus.throwAnimTimer - dt);
      zeus.hoverPhase += dt * 4.2;

      let found = this.findNearestEnemy(zeus.x, zeus.y, 600);
      if (!found.enemy) {
        found = this.findNearestEnemy(zeus.x, zeus.y, Infinity);
      }
      const target = found.enemy;
      const bestDist = target ? Math.sqrt(found.distSq) : Infinity;

      // Float on storm cloud above/beside player, leaning toward threats
      const flankBase = (idx === 0 ? -0.95 : 0.95) + Math.sin(this.time * 1.5 + idx) * 0.2;
      const anchorAng = target
        ? Math.atan2(target.y - p.y, target.x - p.x) + flankBase * 0.45
        : p.aimAngle + flankBase;
      const orbitDist = target ? 84 : 66;
      const desiredX = clamp(p.x + Math.cos(anchorAng) * orbitDist, 75, ARENA_W - 75);
      const desiredY = clamp(p.y + Math.sin(anchorAng) * orbitDist, 75, ARENA_H - 75);

      const dx = desiredX - zeus.x;
      const dy = desiredY - zeus.y;
      const dHome = Math.hypot(dx, dy);
      if (dHome > 4) {
        const moveAng = Math.atan2(dy, dx);
        const flySpeed = Math.min(410, Math.max(130, dHome * 5));
        zeus.vx += (Math.cos(moveAng) * flySpeed - zeus.vx) * Math.min(1, dt * 8);
        zeus.vy += (Math.sin(moveAng) * flySpeed - zeus.vy) * Math.min(1, dt * 8);
      } else {
        zeus.vx *= Math.exp(-8 * dt);
        zeus.vy *= Math.exp(-8 * dt);
      }

      zeus.x += zeus.vx * dt;
      zeus.y += zeus.vy * dt;

      const lookAng = target
        ? Math.atan2(target.y - zeus.y, target.x - zeus.x)
        : Math.hypot(zeus.vx, zeus.vy) > 30
        ? Math.atan2(zeus.vy, zeus.vx)
        : p.aimAngle;
      const turnDiff = normalizeAngle(lookAng - zeus.angle);
      zeus.angle += clamp(turnDiff, -dt * 12, dt * 12);

      // Hurl a homing thunderbolt that chains lightning across up to 3 additional foes!
      if (target && bestDist <= 560 + target.radius && zeus.attackTimer <= 0) {
        zeus.attackTimer = 1.05;
        zeus.throwAnimTimer = 0.28;
        const handX = zeus.x + Math.cos(zeus.angle) * 18;
        const handY = zeus.y + Math.sin(zeus.angle) * 18 - 6;
        const throwAng = Math.atan2(target.y - handY, target.x - handX);
        const boltSpeed = 880;
        const boltDmg = Math.round(28 * this.stats.damageMult);

        this.addProjectile({
          id: this.nextId++,
          x: handX,
          y: handY,
          vx: Math.cos(throwAng) * boltSpeed,
          vy: Math.sin(throwAng) * boltSpeed,
          radius: 10,
          damage: boltDmg,
          fromPlayer: true,
          deflected: false,
          life: 1.4,
          maxLife: 1.4,
          color: '#facc15',
          trail: [],
          shape: 'THUNDERBOLT',
          spinAngle: throwAng,
          targetEnemyId: target.id,
          element: 'LIGHTNING',
          is3dFx: true,
        });
        this.spawnElementBurst(handX, handY, 'LIGHTNING', 8, 175, throwAng, 0.7);
        soundEngine.playChainLightning();
      }
    }
  }

  private syncSummonedFamiliars(): void {
    if (this.selectedHero !== 'STAFF') return;
    const p = this.player;
    const desiredGuardians = 1 + this.stats.circeMenagerieRank;
    const currentGuardians = this.summonedFamiliars.filter(
      (f) => f.isPermanent && f.kind === 'GUARDIAN'
    ).length;
    for (let k = currentGuardians; k < desiredGuardians; k++) {
      const ang = p.aimAngle + (k % 2 === 0 ? 1.8 : -1.8) + k * 0.35;
      const gx = clamp(p.x + Math.cos(ang) * 56, 90, ARENA_W - 90);
      const gy = clamp(p.y + Math.sin(ang) * 56, 90, ARENA_H - 90);
      this.summonedFamiliars.push({
        id: this.nextId++,
        kind: 'GUARDIAN',
        isPermanent: true,
        x: gx,
        y: gy,
        vx: 0,
        vy: 0,
        radius: 15,
        angle: p.aimAngle,
        attackTimer: 0.2,
        lungeTimer: 0,
        parryCooldown: 0,
        life: 9999,
        maxLife: 9999,
        phase: Math.random() * Math.PI * 2,
      });
      this.spawnBurst(gx, gy, 12, '#2dd4bf', 175);
    }

    for (let s = 0; s < CIRCE_CREATURE_SPECS.length; s++) {
      const spec = CIRCE_CREATURE_SPECS[s];
      const desired = this.stats.circeCreatures[spec.kind] || 0;
      if (desired <= 0) continue;
      const existing = this.summonedFamiliars.filter(
        (f) => f.isPermanent && f.kind === spec.kind
      ).length;
      for (let k = existing; k < desired; k++) {
        const ang = p.aimAngle + s * 0.55 + k * 1.4;
        const gx = clamp(p.x + Math.cos(ang) * 68, 90, ARENA_W - 90);
        const gy = clamp(p.y + Math.sin(ang) * 68, 90, ARENA_H - 90);
        this.summonedFamiliars.push({
          id: this.nextId++,
          kind: spec.kind,
          isPermanent: true,
          x: gx,
          y: gy,
          vx: 0,
          vy: 0,
          radius: spec.radius,
          angle: p.aimAngle,
          attackTimer: 0.25,
          lungeTimer: 0,
          parryCooldown: 0,
          life: 9999,
          maxLife: 9999,
          phase: Math.random() * Math.PI * 2,
        });
        this.spawnBurst(gx, gy, 14, spec.color, 185);
      }
    }
  }

  private updateSummonedFamiliars(dt: number): void {
    if (this.summonedFamiliars.length === 0) return;
    const p = this.player;
    const el = this.equippedElement;
    const elMeta = el ? ELEMENTAL_WEAPONS[this.selectedHero][el] : null;
    const menagerieMult = 1 + 0.25 * this.stats.circeMenagerieRank;
    let satyrCount = 0;
    for (let fi = 0; fi < this.summonedFamiliars.length; fi++) {
      if (this.summonedFamiliars[fi].kind === 'SATYR') satyrCount++;
    }
    const satyrHaste = 1 + Math.min(0.3, satyrCount * 0.1);
    const frenzyMult =
      (this.packFrenzyTimer > 0 ? 1 + 0.35 * Math.max(1, this.stats.circeSoulBondRank) : 1) *
      satyrHaste;

    for (let i = this.summonedFamiliars.length - 1; i >= 0; i--) {
      const fam = this.summonedFamiliars[i];
      if (!fam.isPermanent) {
        fam.life -= dt;
        if (fam.life <= 0) {
          this.spawnBurst(fam.x, fam.y, 12, elMeta ? elMeta.color : '#2dd4bf', 170);
          swapRemove(this.summonedFamiliars, i);
          continue;
        }
      }

      if (fam.attackTimer > 0) fam.attackTimer -= dt * frenzyMult;
      if (fam.lungeTimer > 0) fam.lungeTimer -= dt;
      if (fam.parryCooldown > 0) fam.parryCooldown -= dt;
      fam.phase += dt * 7;

      // Familiar Soul Bond (CIRCE_SOUL_BOND) & Nemean Lion golden hide parry
      const canParry = this.stats.circeSoulBondRank > 0 || fam.kind === 'NEMEAN_LION';
      if (canParry && fam.parryCooldown <= 0) {
        const parryR =
          fam.radius +
          (fam.kind === 'NEMEAN_LION' ? 42 : 32) +
          this.stats.circeSoulBondRank * 10;
        for (let pi = 0; pi < this.projectiles.length; pi++) {
          const proj = this.projectiles[pi];
          if (proj.fromPlayer) continue;
          const totalR = parryR + proj.radius;
          if (distSq(fam.x, fam.y, proj.x, proj.y) <= totalR * totalR) {
            proj.fromPlayer = true;
            proj.deflected = true;
            const bAng = Math.atan2(proj.y - fam.y, proj.x - fam.x);
            const bSpd = Math.hypot(proj.vx, proj.vy) * 1.75;
            proj.vx = Math.cos(bAng) * bSpd;
            proj.vy = Math.sin(bAng) * bSpd;
            proj.snakeBaseAngle = bAng;
            proj.snakeSpeed = bSpd;
            proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
            proj.color = fam.kind === 'NEMEAN_LION' ? '#fbbf24' : '#5eead4';
            proj.life = proj.maxLife;
            fam.parryCooldown =
              fam.kind === 'NEMEAN_LION'
                ? this.stats.circeSoulBondRank > 0
                  ? 0.75
                  : 1.15
                : this.stats.circeSoulBondRank >= 2
                ? 1.1
                : 1.8;
            this.runStats.deflects++;
            this.incrementCombo();
            soundEngine.playDeflect();
            this.spawnBurst(proj.x, proj.y, 8, proj.color, 175);
            this.onProjectileDeflected(proj.x, proj.y);
            break;
          }
        }
      }

      let target: EnemyEntity | null = null;
      let bestDist = Infinity;
      if (fam.kind === 'GRIFFIN') {
        let bestScore = -Infinity;
        this.collectNearbyEnemies(fam.x, fam.y, 540, this.scratchEnemies);
        for (let ei = 0; ei < this.scratchEnemies.length; ei++) {
          const e = this.scratchEnemies[ei];
          if (e.hp <= 0) continue;
          const d = dist(fam.x, fam.y, e.x, e.y);
          if (d < 540) {
            const score = e.hp - d * 0.25;
            if (score > bestScore) {
              bestScore = score;
              bestDist = d;
              target = e;
            }
          }
        }
        if (!target) {
          const found = this.findNearestEnemy(fam.x, fam.y, Infinity);
          target = found.enemy;
          bestDist = target ? Math.sqrt(found.distSq) : Infinity;
        }
      } else {
        let found = this.findNearestEnemy(fam.x, fam.y, 540);
        if (!found.enemy) {
          found = this.findNearestEnemy(fam.x, fam.y, Infinity);
        }
        target = found.enemy;
        bestDist = target ? Math.sqrt(found.distSq) : Infinity;
      }

      if (fam.lungeTimer > 0) {
        fam.x += fam.vx * dt;
        fam.y += fam.vy * dt;
        this.constrainToArena(fam);
        continue;
      }

      if (target) {
        const toAng = Math.atan2(target.y - fam.y, target.x - fam.x);
        const edgeDist = bestDist - target.radius - fam.radius;
        const isRangedKiter =
          fam.kind === 'CYCLOPS' ||
          fam.kind === 'SIREN' ||
          fam.kind === 'CENTAUR' ||
          fam.kind === 'SATYR' ||
          fam.kind === 'ARACHNE' ||
          fam.kind === 'GORGON' ||
          fam.kind === 'HYDRA' ||
          fam.kind === 'SPHINX' ||
          fam.kind === 'MANTICORE';
        const baseSpeed =
          fam.kind === 'HARPY' || fam.kind === 'PEGASUS' || fam.kind === 'PHOENIX'
            ? 435
            : fam.kind === 'HOUND' || fam.kind === 'CENTAUR'
            ? 380
            : fam.kind === 'MINOTAUR' || fam.kind === 'TALOS'
            ? 315
            : 345;
        const desiredSpeed = baseSpeed * frenzyMult;

        if (isRangedKiter) {
          const idealRange = fam.kind === 'CENTAUR' || fam.kind === 'CYCLOPS' ? 235 : 185;
          if (bestDist > idealRange + 35) {
            const weave = Math.sin(this.time * 5 + i * 1.4) * 0.22;
            fam.vx += (Math.cos(toAng + weave) * desiredSpeed - fam.vx) * Math.min(1, dt * 8);
            fam.vy += (Math.sin(toAng + weave) * desiredSpeed - fam.vy) * Math.min(1, dt * 8);
          } else if (bestDist < idealRange - 45) {
            fam.vx += (-Math.cos(toAng) * desiredSpeed * 0.85 - fam.vx) * Math.min(1, dt * 8);
            fam.vy += (-Math.sin(toAng) * desiredSpeed * 0.85 - fam.vy) * Math.min(1, dt * 8);
          } else {
            const strafeAng = toAng + (i % 2 === 0 ? 1 : -1) * Math.PI * 0.5;
            fam.vx += (Math.cos(strafeAng) * desiredSpeed * 0.65 - fam.vx) * Math.min(1, dt * 6);
            fam.vy += (Math.sin(strafeAng) * desiredSpeed * 0.65 - fam.vy) * Math.min(1, dt * 6);
          }
        } else if (edgeDist > 24) {
          const weave = Math.sin(this.time * 6 + i * 1.7) * 0.2;
          const moveAng = toAng + weave;
          fam.vx += (Math.cos(moveAng) * desiredSpeed - fam.vx) * Math.min(1, dt * 10);
          fam.vy += (Math.sin(moveAng) * desiredSpeed - fam.vy) * Math.min(1, dt * 10);
        } else {
          fam.vx *= Math.exp(-10 * dt);
          fam.vy *= Math.exp(-10 * dt);
        }

        const turnDiff = normalizeAngle(toAng - fam.angle);
        fam.angle += clamp(turnDiff, -dt * 12, dt * 12);

        if (fam.attackTimer <= 0) {
          const dmgScale = this.stats.damageMult * menagerieMult;

          if (fam.kind === 'GUARDIAN' || fam.kind === 'HOUND') {
            if (bestDist <= 70 + target.radius) {
              fam.attackTimer = fam.kind === 'HOUND' ? 0.56 : 0.65;
              fam.lungeTimer = 0.14;
              fam.vx = Math.cos(toAng) * 530;
              fam.vy = Math.sin(toAng) * 530;
              const biteDmg = Math.round((fam.kind === 'GUARDIAN' ? 23 : 19) * dmgScale);
              this.damageEnemy(
                target,
                biteDmg,
                Math.cos(toAng) * 180,
                Math.sin(toAng) * 180,
                false,
                true,
                el ?? undefined,
                el ?? undefined,
                true
              );
              this.spawnBurst(target.x, target.y, 6, elMeta ? elMeta.color : '#2dd4bf', 150);
              soundEngine.playHit(false);
            } else if (fam.kind === 'GUARDIAN' && bestDist <= 370) {
              fam.attackTimer = 0.9;
              const boltDmg = Math.round(18 * dmgScale);
              this.addProjectile({
                id: this.nextId++,
                x: fam.x + Math.cos(toAng) * 16,
                y: fam.y + Math.sin(toAng) * 16,
                vx: Math.cos(toAng) * 660,
                vy: Math.sin(toAng) * 660,
                radius: 7,
                damage: boltDmg,
                fromPlayer: true,
                deflected: false,
                life: 0.9,
                maxLife: 0.9,
                color: elMeta ? elMeta.color : '#5eead4',
                trail: [],
                shape: 'ARCANE_ORB',
                targetEnemyId: target.id,
                hitEnemyIds: [],
                element: el ?? undefined,
              });
            }
          } else if (fam.kind === 'CERBERUS') {
            if (bestDist <= 86 + target.radius) {
              fam.attackTimer = 0.62;
              fam.lungeTimer = 0.15;
              fam.vx = Math.cos(toAng) * 540;
              fam.vy = Math.sin(toAng) * 540;
              this.damageEnemy(
                target,
                Math.round(30 * dmgScale),
                Math.cos(toAng) * 210,
                Math.sin(toAng) * 210,
                false,
                true,
                'FIRE',
                'FIRE',
                true
              );
              this.spawnElementBurst(target.x, target.y, 'FIRE', 8, 170);
              soundEngine.playHit(false);
            } else if (bestDist <= 380) {
              fam.attackTimer = 0.95;
              const orbDmg = Math.round(17 * dmgScale);
              for (let k = -1; k <= 1; k++) {
                const a = toAng + k * 0.2;
                this.addProjectile({
                  id: this.nextId++,
                  x: fam.x + Math.cos(a) * 16,
                  y: fam.y + Math.sin(a) * 16,
                  vx: Math.cos(a) * 590,
                  vy: Math.sin(a) * 590,
                  radius: 7.5,
                  damage: orbDmg,
                  fromPlayer: true,
                  deflected: false,
                  life: 0.85,
                  maxLife: 0.85,
                  color: '#f97316',
                  trail: [],
                  shape: 'ORB',
                  element: 'FIRE',
                  is3dFx: true,
                });
              }
              soundEngine.playProjectileFire();
            }
          } else if (fam.kind === 'HYDRA' && bestDist <= 420) {
            fam.attackTimer = 0.92;
            const vDmg = Math.round(16 * dmgScale);
            for (let k = -1; k <= 1; k++) {
              const a = toAng + k * 0.18;
              this.addProjectile({
                id: this.nextId++,
                x: fam.x + Math.cos(a) * 16,
                y: fam.y + Math.sin(a) * 16,
                vx: Math.cos(a) * 610,
                vy: Math.sin(a) * 610,
                radius: 7.5,
                damage: vDmg,
                fromPlayer: true,
                deflected: false,
                life: 0.85,
                maxLife: 0.85,
                color: '#22c55e',
                trail: [],
                shape: 'ORB',
                element: 'VENOM',
                is3dFx: true,
              });
            }
            this.spawnElementBurst(fam.x, fam.y, 'VENOM', 6, 130);
            soundEngine.playProjectileFire();
          } else if (fam.kind === 'GORGON' && bestDist <= 440) {
            fam.attackTimer = 0.98;
            const sDmg = Math.round(21 * dmgScale);
            for (const offset of [-0.14, 0.14]) {
              const a = toAng + offset;
              this.addProjectile({
                id: this.nextId++,
                x: fam.x + Math.cos(a) * 16,
                y: fam.y + Math.sin(a) * 16,
                vx: Math.cos(a) * 520,
                vy: Math.sin(a) * 520,
                radius: 8,
                damage: sDmg,
                fromPlayer: true,
                deflected: false,
                life: 1.0,
                maxLife: 1.0,
                color: '#4ade80',
                trail: [],
                shape: 'SNAKE',
                spinAngle: a,
                snakeBaseAngle: a,
                snakeSpeed: 520,
                element: 'ICE',
                is3dFx: true,
              });
            }
            soundEngine.playProjectileFire();
          } else if (fam.kind === 'MINOTAUR' && bestDist <= 145 + target.radius) {
            fam.attackTimer = 0.82;
            fam.lungeTimer = 0.18;
            fam.vx = Math.cos(toAng) * 620;
            fam.vy = Math.sin(toAng) * 620;
            const cleaveDmg = Math.round(34 * dmgScale);
            this.addShockwave({
              x: fam.x,
              y: fam.y,
              maxRadius: 96,
              life: 0.24,
              maxLife: 0.24,
              color: '#dc2626',
              lineWidth: 6,
            });
            this.collectNearbyEnemies(fam.x, fam.y, 144, this.scratchEnemies2);
            for (let ei = 0; ei < this.scratchEnemies2.length; ei++) {
              const e = this.scratchEnemies2[ei];
              if (e.hp <= 0) continue;
              const cleaveR = 96 + e.radius;
              if (distSq(fam.x, fam.y, e.x, e.y) <= cleaveR * cleaveR) {
                const kb = Math.atan2(e.y - fam.y, e.x - fam.x);
                this.damageEnemy(e, cleaveDmg, Math.cos(kb) * 260, Math.sin(kb) * 260, false, true, el ?? undefined, el ?? undefined, true);
              }
            }
            soundEngine.playSlash(2);
          } else if (fam.kind === 'CYCLOPS' && bestDist <= 520 + target.radius) {
            fam.attackTimer = 1.15;
            const eyeX = fam.x + Math.cos(toAng) * 12;
            const eyeY = fam.y + Math.sin(toAng) * 12;
            const cosA = Math.cos(toAng);
            const sinA = Math.sin(toAng);
            const beamLen = 500;
            const endX = clamp(eyeX + cosA * beamLen, 48, ARENA_W - 48);
            const endY = clamp(eyeY + sinA * beamLen, 48, ARENA_H - 48);
            this.addLaserBeam({ x1: eyeX, y1: eyeY, x2: endX, y2: endY, life: 0.22, maxLife: 0.22, color: '#f59e0b' });
            this.spawnElementBurst(eyeX, eyeY, 'FIRE', 5, 130);
            const beamDmg = Math.round(30 * dmgScale);
            const segDx = endX - eyeX;
            const segDy = endY - eyeY;
            const lenSq = segDx * segDx + segDy * segDy || 1;
            const snap = this.borrowEnemySnap();
            try {
              for (const e of snap) {
                if (e.hp <= 0) continue;
                const tProj = clamp(((e.x - eyeX) * segDx + (e.y - eyeY) * segDy) / lenSq, 0, 1);
                if (dist(e.x, e.y, eyeX + tProj * segDx, eyeY + tProj * segDy) <= 15 + e.radius) {
                  this.damageEnemy(e, beamDmg, cosA * 120, sinA * 120, false, true, 'FIRE', 'FIRE', true);
                }
              }
            } finally {
              this.releaseEnemySnap();
            }
            soundEngine.playLaserBeam();
          } else if (fam.kind === 'HARPY' && bestDist <= 135 + target.radius) {
            fam.attackTimer = 0.52;
            fam.lungeTimer = 0.13;
            fam.vx = Math.cos(toAng) * 650;
            fam.vy = Math.sin(toAng) * 650;
            this.addSlashArc({
              x: fam.x,
              y: fam.y,
              angle: toAng,
              arc: Math.PI * 0.9,
              radius: 76,
              life: 0.16,
              maxLife: 0.16,
              flip: fam.id % 2 === 0,
              color: '#fb7185',
              isHeavy: false,
            });
            this.damageEnemy(target, Math.round(22 * dmgScale), Math.cos(toAng) * 190, Math.sin(toAng) * 190, false, true, el ?? undefined, el ?? undefined, true);
            this.addProjectile({
              id: this.nextId++,
              x: fam.x + Math.cos(toAng) * 14,
              y: fam.y + Math.sin(toAng) * 14,
              vx: Math.cos(toAng) * 680,
              vy: Math.sin(toAng) * 680,
              radius: 16,
              damage: Math.round(16 * dmgScale),
              fromPlayer: true,
              deflected: false,
              life: 0.48,
              maxLife: 0.48,
              color: '#fda4af',
              trail: [],
              shape: 'CRESCENT',
              spinAngle: toAng,
              hitEnemyIds: [],
            });
            soundEngine.playSlash(1);
          } else if (fam.kind === 'SIREN' && bestDist <= 440) {
            fam.attackTimer = 1.02;
            this.addShockwave({
              x: fam.x,
              y: fam.y,
              maxRadius: 118,
              life: 0.28,
              maxLife: 0.28,
              color: '#22d3ee',
              lineWidth: 5,
            });
            this.spawnElementBurst(fam.x, fam.y, 'WATER', 8, 175);
            this.collectNearbyEnemies(fam.x, fam.y, 166, this.scratchEnemies2);
            for (let ei = 0; ei < this.scratchEnemies2.length; ei++) {
              const e = this.scratchEnemies2[ei];
              if (e.hp <= 0) continue;
              const charmR = 118 + e.radius;
              if (distSq(fam.x, fam.y, e.x, e.y) <= charmR * charmR) {
                e.charmTimer = Math.max(e.charmTimer, 2.5);
                e.soakTimer = Math.max(e.soakTimer, 2.5);
              }
            }
            this.addProjectile({
              id: this.nextId++,
              x: fam.x + Math.cos(toAng) * 16,
              y: fam.y + Math.sin(toAng) * 16,
              vx: Math.cos(toAng) * 630,
              vy: Math.sin(toAng) * 630,
              radius: 9,
              damage: Math.round(24 * dmgScale),
              fromPlayer: true,
              deflected: false,
              life: 0.95,
              maxLife: 0.95,
              color: '#22d3ee',
              trail: [],
              shape: 'ORB',
              element: 'WATER',
              is3dFx: true,
            });
            soundEngine.playProjectileFire();
          } else if (fam.kind === 'CENTAUR' && bestDist <= 500) {
            fam.attackTimer = 0.68;
            this.addProjectile({
              id: this.nextId++,
              x: fam.x + Math.cos(toAng) * 18,
              y: fam.y + Math.sin(toAng) * 18,
              vx: Math.cos(toAng) * 820,
              vy: Math.sin(toAng) * 820,
              radius: 8,
              damage: Math.round(26 * dmgScale),
              fromPlayer: true,
              deflected: false,
              life: 0.9,
              maxLife: 0.9,
              color: '#eab308',
              trail: [],
              shape: 'ARROW',
              spinAngle: toAng,
              pierceLeft: 2,
              hitEnemyIds: [],
            });
            soundEngine.playProjectileFire();
          } else if (fam.kind === 'SATYR' && bestDist <= 420) {
            fam.attackTimer = 0.88;
            const sDmg = Math.round(14 * dmgScale);
            for (let k = -1; k <= 1; k++) {
              const a = toAng + k * 0.16;
              this.addProjectile({
                id: this.nextId++,
                x: fam.x + Math.cos(a) * 14,
                y: fam.y + Math.sin(a) * 14,
                vx: Math.cos(a) * 690,
                vy: Math.sin(a) * 690,
                radius: 7,
                damage: sDmg,
                fromPlayer: true,
                deflected: false,
                life: 0.85,
                maxLife: 0.85,
                color: '#fb923c',
                trail: [],
                shape: 'ARROW',
                spinAngle: a,
                element: 'FIRE',
                is3dFx: true,
              });
            }
            soundEngine.playProjectileFire();
          } else if (fam.kind === 'ARACHNE' && bestDist <= 440) {
            fam.attackTimer = 0.95;
            this.addProjectile({
              id: this.nextId++,
              x: fam.x + Math.cos(toAng) * 16,
              y: fam.y + Math.sin(toAng) * 16,
              vx: Math.cos(toAng) * 580,
              vy: Math.sin(toAng) * 580,
              radius: 10,
              damage: Math.round(20 * dmgScale),
              fromPlayer: true,
              deflected: false,
              life: 0.95,
              maxLife: 0.95,
              color: '#e9d5ff',
              trail: [],
              shape: 'WEB',
              spinAngle: toAng,
              element: 'VENOM',
              is3dFx: true,
            });
            soundEngine.playProjectileFire();
          } else if (fam.kind === 'PEGASUS' && bestDist <= 280) {
            fam.attackTimer = 0.86;
            fam.lungeTimer = 0.16;
            fam.vx = Math.cos(toAng) * 720;
            fam.vy = Math.sin(toAng) * 720;
            this.addLightningArc({ x1: fam.x, y1: fam.y, x2: target.x, y2: target.y, life: 0.2, maxLife: 0.2 });
            this.damageEnemy(target, Math.round(28 * dmgScale), Math.cos(toAng) * 160, Math.sin(toAng) * 160, false, true, 'LIGHTNING', 'LIGHTNING', true);
            // Chain lightning to up to 2 extra foes
            this.findNearestEnemies(target.x, target.y, 210, 2, this.scratchEnemies2, target.id);
            for (let ci = 0; ci < this.scratchEnemies2.length; ci++) {
              const other = this.scratchEnemies2[ci];
              if (other.hp <= 0) continue;
              this.addLightningArc({ x1: target.x, y1: target.y, x2: other.x, y2: other.y, life: 0.18, maxLife: 0.18 });
              this.damageEnemy(other, Math.round(18 * dmgScale), 0, 0, false, true, 'LIGHTNING', 'LIGHTNING', true);
            }
            soundEngine.playChainLightning();
          } else if (fam.kind === 'PHOENIX' && bestDist <= 380) {
            fam.attackTimer = 0.82;
            this.addShockwave({
              x: fam.x,
              y: fam.y,
              maxRadius: 95,
              life: 0.25,
              maxLife: 0.25,
              color: '#f97316',
              lineWidth: 5,
            });
            this.spawnElementBurst(fam.x, fam.y, 'FIRE', 8, 175);
            this.addProjectile({
              id: this.nextId++,
              x: fam.x + Math.cos(toAng) * 16,
              y: fam.y + Math.sin(toAng) * 16,
              vx: Math.cos(toAng) * 670,
              vy: Math.sin(toAng) * 670,
              radius: 9.5,
              damage: Math.round(28 * dmgScale),
              fromPlayer: true,
              deflected: false,
              life: 0.9,
              maxLife: 0.9,
              color: '#ef4444',
              trail: [],
              shape: 'ORB',
              splashRadius: 68,
              element: 'FIRE',
              is3dFx: true,
            });
            soundEngine.playProjectileFire();
          } else if (fam.kind === 'CHIMERA') {
            if (bestDist <= 85 + target.radius) {
              fam.attackTimer = 0.65;
              fam.lungeTimer = 0.15;
              fam.vx = Math.cos(toAng) * 560;
              fam.vy = Math.sin(toAng) * 560;
              this.damageEnemy(target, Math.round(27 * dmgScale), Math.cos(toAng) * 200, Math.sin(toAng) * 200, false, true, 'FIRE', 'FIRE', true);
              target.poisonTimer = Math.max(target.poisonTimer, 2.5);
              soundEngine.playHit(false);
            } else if (bestDist <= 360) {
              fam.attackTimer = 0.92;
              for (let k = -1; k <= 1; k++) {
                const a = toAng + k * 0.2;
                const elem = k === 0 ? 'FIRE' : 'VENOM';
                this.addProjectile({
                  id: this.nextId++,
                  x: fam.x + Math.cos(a) * 16,
                  y: fam.y + Math.sin(a) * 16,
                  vx: Math.cos(a) * 610,
                  vy: Math.sin(a) * 610,
                  radius: 8,
                  damage: Math.round(17 * dmgScale),
                  fromPlayer: true,
                  deflected: false,
                  life: 0.8,
                  maxLife: 0.8,
                  color: elem === 'FIRE' ? '#f97316' : '#22c55e',
                  trail: [],
                  shape: 'ORB',
                  element: elem,
                  is3dFx: true,
                });
              }
              soundEngine.playProjectileFire();
            }
          } else if (fam.kind === 'GRIFFIN' && bestDist <= 320) {
            fam.attackTimer = 0.84;
            fam.lungeTimer = 0.15;
            fam.vx = Math.cos(toAng) * 680;
            fam.vy = Math.sin(toAng) * 680;
            this.addProjectile({
              id: this.nextId++,
              x: fam.x + Math.cos(toAng) * 16,
              y: fam.y + Math.sin(toAng) * 16,
              vx: Math.cos(toAng) * 760,
              vy: Math.sin(toAng) * 760,
              radius: 9,
              damage: Math.round(32 * dmgScale),
              fromPlayer: true,
              deflected: false,
              life: 0.75,
              maxLife: 0.75,
              color: '#facc15',
              trail: [],
              shape: 'THUNDERBOLT',
              spinAngle: toAng,
              targetEnemyId: target.id,
              element: 'LIGHTNING',
              is3dFx: true,
            });
            soundEngine.playChainLightning();
          } else if (fam.kind === 'SPHINX' && bestDist <= 460) {
            fam.attackTimer = 0.9;
            this.addShockwave({
              x: fam.x,
              y: fam.y,
              maxRadius: 95,
              life: 0.24,
              maxLife: 0.24,
              color: '#c084fc',
              lineWidth: 5,
            });
            for (const off of [-0.14, 0.14]) {
              const a = toAng + off;
              this.addProjectile({
                id: this.nextId++,
                x: fam.x + Math.cos(a) * 16,
                y: fam.y + Math.sin(a) * 16,
                vx: Math.cos(a) * 670,
                vy: Math.sin(a) * 670,
                radius: 8,
                damage: Math.round(21 * dmgScale),
                fromPlayer: true,
                deflected: false,
                life: 1.0,
                maxLife: 1.0,
                color: '#c084fc',
                trail: [],
                shape: 'ARCANE_ORB',
                targetEnemyId: target.id,
                pierceLeft: 1,
                hitEnemyIds: [],
                element: el ?? undefined,
                is3dFx: true,
              });
            }
            soundEngine.playProjectileFire();
          } else if (fam.kind === 'MANTICORE' && bestDist <= 460) {
            fam.attackTimer = 0.88;
            const sDmg = Math.round(16 * dmgScale);
            for (let k = -1; k <= 1; k++) {
              const a = toAng + k * 0.16;
              this.addProjectile({
                id: this.nextId++,
                x: fam.x + Math.cos(a) * 16,
                y: fam.y + Math.sin(a) * 16,
                vx: Math.cos(a) * 740,
                vy: Math.sin(a) * 740,
                radius: 7.5,
                damage: sDmg,
                fromPlayer: true,
                deflected: false,
                life: 0.85,
                maxLife: 0.85,
                color: '#e11d48',
                trail: [],
                shape: 'JAVELIN',
                spinAngle: a,
                hitEnemyIds: [],
                element: 'VENOM',
                is3dFx: true,
              });
            }
            soundEngine.playProjectileFire();
          } else if (fam.kind === 'SCYLLA' && bestDist <= 145 + target.radius) {
            fam.attackTimer = 0.78;
            const wDmg = Math.round(26 * dmgScale);
            this.addShockwave({
              x: fam.x,
              y: fam.y,
              maxRadius: 112,
              life: 0.28,
              maxLife: 0.28,
              color: '#06b6d4',
              lineWidth: 6,
            });
            this.spawnElementBurst(fam.x, fam.y, 'WATER', 10, 190);
            this.collectNearbyEnemies(fam.x, fam.y, 160, this.scratchEnemies2);
            for (let ei = 0; ei < this.scratchEnemies2.length; ei++) {
              const e = this.scratchEnemies2[ei];
              if (e.hp <= 0) continue;
              const splashR = 112 + e.radius;
              if (distSq(fam.x, fam.y, e.x, e.y) <= splashR * splashR) {
                const kb = Math.atan2(e.y - fam.y, e.x - fam.x);
                this.damageEnemy(e, wDmg, Math.cos(kb) * 190, Math.sin(kb) * 190, false, true, 'WATER', 'WATER', true);
              }
            }
            soundEngine.playHit(false);
          } else if (fam.kind === 'NEMEAN_LION' && bestDist <= 105 + target.radius) {
            fam.attackTimer = 0.58;
            fam.lungeTimer = 0.14;
            fam.vx = Math.cos(toAng) * 580;
            fam.vy = Math.sin(toAng) * 580;
            this.addSlashArc({
              x: fam.x,
              y: fam.y,
              angle: toAng,
              arc: Math.PI * 0.95,
              radius: 82,
              life: 0.18,
              maxLife: 0.18,
              flip: fam.id % 2 === 0,
              color: '#fbbf24',
              isHeavy: true,
            });
            this.damageEnemy(target, Math.round(34 * dmgScale), Math.cos(toAng) * 230, Math.sin(toAng) * 230, false, true, el ?? undefined, el ?? undefined, true);
            soundEngine.playSlash(2);
          } else if (fam.kind === 'COLCHIAN_DRAGON' && bestDist <= 420) {
            fam.attackTimer = 0.85;
            for (const off of [-0.14, 0, 0.14]) {
              const a = toAng + off;
              const elem = off === 0 ? 'FIRE' : 'VENOM';
              this.addProjectile({
                id: this.nextId++,
                x: fam.x + Math.cos(a) * 18,
                y: fam.y + Math.sin(a) * 18,
                vx: Math.cos(a) * 650,
                vy: Math.sin(a) * 650,
                radius: 8.5,
                damage: Math.round(20 * dmgScale),
                fromPlayer: true,
                deflected: false,
                life: 0.9,
                maxLife: 0.9,
                color: elem === 'FIRE' ? '#f97316' : '#10b981',
                trail: [],
                shape: 'ORB',
                element: elem,
                is3dFx: true,
              });
            }
            soundEngine.playProjectileFire();
          } else if (fam.kind === 'TALOS' && bestDist <= 180 + target.radius) {
            fam.attackTimer = 1.05;
            const slamDmg = Math.round(36 * dmgScale);
            this.addShockwave({
              x: fam.x,
              y: fam.y,
              maxRadius: 118,
              life: 0.3,
              maxLife: 0.3,
              color: '#f59e0b',
              lineWidth: 7,
            });
            this.spawnElementBurst(fam.x, fam.y, 'FIRE', 10, 200);
            this.collectNearbyEnemies(fam.x, fam.y, 166, this.scratchEnemies2);
            for (let ei = 0; ei < this.scratchEnemies2.length; ei++) {
              const e = this.scratchEnemies2[ei];
              if (e.hp <= 0) continue;
              const slamR = 118 + e.radius;
              if (distSq(fam.x, fam.y, e.x, e.y) <= slamR * slamR) {
                const kb = Math.atan2(e.y - fam.y, e.x - fam.x);
                this.damageEnemy(e, slamDmg, Math.cos(kb) * 260, Math.sin(kb) * 260, false, true, 'FIRE', 'FIRE', true);
              }
            }
            for (let k = 0; k < 4; k++) {
              const a = fam.angle + (Math.PI * k) / 2;
              this.addProjectile({
                id: this.nextId++,
                x: fam.x + Math.cos(a) * 16,
                y: fam.y + Math.sin(a) * 16,
                vx: Math.cos(a) * 480,
                vy: Math.sin(a) * 480,
                radius: 7.5,
                damage: Math.round(16 * dmgScale),
                fromPlayer: true,
                deflected: false,
                life: 0.65,
                maxLife: 0.65,
                color: '#f59e0b',
                trail: [],
                shape: 'ORB',
                element: 'FIRE',
                is3dFx: true,
              });
            }
            soundEngine.playSlam();
          }
        }
      } else {
        // Orbit Circe gracefully when arena is clear
        const orbitAng = p.aimAngle + (i % 2 === 0 ? 1.9 : -1.9) + Math.sin(this.time * 1.8 + i) * 0.35;
        const orbitR = fam.isPermanent ? 56 + (i % 3) * 16 : 82 + (i % 3) * 12;
        const homeX = p.x + Math.cos(orbitAng) * orbitR;
        const homeY = p.y + Math.sin(orbitAng) * orbitR;
        const dx = homeX - fam.x;
        const dy = homeY - fam.y;
        const dHome = Math.hypot(dx, dy);
        if (dHome > 10) {
          const moveAng = Math.atan2(dy, dx);
          const spd = Math.min(340, dHome * 5.2);
          fam.vx += (Math.cos(moveAng) * spd - fam.vx) * Math.min(1, dt * 8);
          fam.vy += (Math.sin(moveAng) * spd - fam.vy) * Math.min(1, dt * 8);
          const turnDiff = normalizeAngle(moveAng - fam.angle);
          fam.angle += clamp(turnDiff, -dt * 10, dt * 10);
        } else {
          fam.vx *= Math.exp(-10 * dt);
          fam.vy *= Math.exp(-10 * dt);
          const turnDiff = normalizeAngle(p.aimAngle - fam.angle);
          fam.angle += clamp(turnDiff, -dt * 8, dt * 8);
        }
      }

      fam.x += fam.vx * dt;
      fam.y += fam.vy * dt;
      this.constrainToArena(fam);
    }
  }

  private getSeerSpiritElement(kind: GodSpiritKind): WeaponElement {
    switch (kind) {
      case 'SPIRIT_ZEUS':
        return 'LIGHTNING';
      case 'SPIRIT_POSEIDON':
        return 'WATER';
      case 'SPIRIT_ARES':
      case 'SPIRIT_APOLLO':
        return 'FIRE';
      case 'SPIRIT_ATHENA':
        return 'ICE';
      case 'SPIRIT_HADES':
        return 'VENOM';
    }
  }

  private pushSeerSpiritFlash(kind: GodSpiritKind, color: string): void {
    if (this.seerSpirits.some((sp) => sp.kind === kind)) return;
    const existing = this.seerSpiritFlashes.find((fl) => fl.kind === kind);
    if (existing) {
      existing.life = 1.05;
      existing.maxLife = 1.05;
      return;
    }
    if (this.seerSpiritFlashes.length >= 3) {
      this.seerSpiritFlashes.shift();
    }
    this.seerSpiritFlashes.push({ kind, color, life: 1.05, maxLife: 1.05 });
  }

  private triggerSeerGodPower(kind: GodSpiritKind, fromFinisher: boolean): void {
    const p = this.player;
    const spiritDmgMult = 1 + 0.3 * this.stats.seerPantheonRank;
    const dmgScale = this.stats.damageMult * spiritDmgMult;
    const nearest = this.findNearestEnemy(p.x, p.y, 540);
    const target = nearest.enemy;
    const fireAng = target ? Math.atan2(target.y - p.y, target.x - p.x) : p.aimAngle;
    const meta = SEER_GOD_SPIRIT_CYCLE.find((s) => s.kind === kind) ?? SEER_GOD_SPIRIT_CYCLE[0];
    this.pushSeerSpiritFlash(kind, meta.color);

    if (kind === 'SPIRIT_ZEUS') {
      const boltCount = fromFinisher ? 2 : 1;
      for (let b = 0; b < boltCount; b++) {
        const ang = fireAng + (b - (boltCount - 1) / 2) * 0.24;
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(ang) * 20,
          y: p.y + Math.sin(ang) * 20,
          vx: Math.cos(ang) * 860,
          vy: Math.sin(ang) * 860,
          radius: 10.5,
          damage: Math.round(32 * dmgScale),
          fromPlayer: true,
          deflected: false,
          life: 0.95,
          maxLife: 0.95,
          color: '#fde047',
          trail: [],
          shape: 'THUNDERBOLT',
          spinAngle: ang,
          targetEnemyId: target?.id ?? null,
          element: 'LIGHTNING',
          is3dFx: true,
        });
      }
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: fromFinisher ? 115 : 78,
        life: 0.24,
        maxLife: 0.24,
        color: '#fde047',
        lineWidth: 5,
      });
      this.spawnElementBurst(p.x, p.y, 'LIGHTNING', 8, 210);
      soundEngine.playChainLightning();
    } else if (kind === 'SPIRIT_POSEIDON') {
      const tridentCount = fromFinisher ? 2 : 1;
      for (let t = 0; t < tridentCount; t++) {
        const ang = fireAng + (t - (tridentCount - 1) / 2) * 0.22;
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(ang) * 20,
          y: p.y + Math.sin(ang) * 20,
          vx: Math.cos(ang) * 780,
          vy: Math.sin(ang) * 780,
          radius: 11.5,
          damage: Math.round(30 * dmgScale),
          fromPlayer: true,
          deflected: false,
          life: 0.9,
          maxLife: 0.9,
          color: '#22d3ee',
          trail: [],
          shape: 'TRIDENT',
          spinAngle: ang,
          hitEnemyIds: [],
          element: 'WATER',
          is3dFx: true,
        });
      }
      const waveR = fromFinisher ? 148 : 118;
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: waveR,
        life: 0.3,
        maxLife: 0.3,
        color: '#22d3ee',
        lineWidth: 7,
      });
      this.spawnElementBurst(p.x, p.y, 'WATER', 12, 220);
      this.collectNearbyEnemies(p.x, p.y, waveR + 48, this.scratchEnemies2);
      for (let ei = 0; ei < this.scratchEnemies2.length; ei++) {
        const e = this.scratchEnemies2[ei];
        if (e.hp <= 0) continue;
        const sr = waveR + e.radius;
        if (distSq(p.x, p.y, e.x, e.y) <= sr * sr) {
          const kb = Math.atan2(e.y - p.y, e.x - p.x);
          e.soakTimer = Math.max(e.soakTimer, 3.0);
          this.damageEnemy(e, Math.round(24 * dmgScale), Math.cos(kb) * 250, Math.sin(kb) * 250, true, true, 'WATER', 'WATER', true);
        }
      }
      soundEngine.playProjectileFire();
    } else if (kind === 'SPIRIT_ARES') {
      const cleaveR = fromFinisher ? 158 : 132;
      this.addSlashArc({
        x: p.x,
        y: p.y,
        angle: fireAng,
        arc: Math.PI * 1.45,
        radius: cleaveR,
        life: 0.22,
        maxLife: 0.22,
        flip: fromFinisher,
        color: '#ef4444',
        isHeavy: true,
        weaponStyle: 'SEER',
        element: 'FIRE',
        is3dFx: true,
      });
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: cleaveR,
        life: 0.24,
        maxLife: 0.24,
        color: '#ef4444',
        lineWidth: 6,
      });
      this.spawnElementBurst(p.x, p.y, 'FIRE', 12, 240);
      const aresDmg = Math.round(36 * dmgScale);
      this.collectNearbyEnemies(p.x, p.y, cleaveR + 48, this.scratchEnemies2);
      for (let ei = 0; ei < this.scratchEnemies2.length; ei++) {
        const e = this.scratchEnemies2[ei];
        if (e.hp <= 0) continue;
        const sr = cleaveR + e.radius;
        if (distSq(p.x, p.y, e.x, e.y) <= sr * sr) {
          const kb = Math.atan2(e.y - p.y, e.x - p.x);
          this.damageEnemy(e, aresDmg, Math.cos(kb) * 280, Math.sin(kb) * 280, true, true, 'FIRE', 'FIRE', true);
        }
      }
      soundEngine.playSlash(2);
    } else if (kind === 'SPIRIT_ATHENA') {
      const parryR = fromFinisher ? 148 : 115;
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: parryR,
        life: 0.26,
        maxLife: 0.26,
        color: '#facc15',
        lineWidth: 6,
      });
      this.spawnElementBurst(p.x, p.y, 'ICE', 10, 210);
      for (let pi = 0; pi < this.projectiles.length; pi++) {
        const proj = this.projectiles[pi];
        if (proj.fromPlayer) continue;
        if (distSq(p.x, p.y, proj.x, proj.y) <= (parryR + proj.radius) ** 2) {
          proj.fromPlayer = true;
          proj.deflected = true;
          const bAng = Math.atan2(proj.y - p.y, proj.x - p.x);
          const bSpd = Math.hypot(proj.vx, proj.vy) * 1.85;
          proj.vx = Math.cos(bAng) * bSpd;
          proj.vy = Math.sin(bAng) * bSpd;
          proj.snakeBaseAngle = bAng;
          proj.snakeSpeed = bSpd;
          proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
          proj.color = '#facc15';
          proj.life = proj.maxLife;
          this.runStats.deflects++;
          this.incrementCombo();
          this.onProjectileDeflected(proj.x, proj.y);
        }
      }
      const javCount = fromFinisher ? 3 : 2;
      for (let j = 0; j < javCount; j++) {
        const ang = fireAng + (j - (javCount - 1) / 2) * 0.2;
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(ang) * 20,
          y: p.y + Math.sin(ang) * 20,
          vx: Math.cos(ang) * 840,
          vy: Math.sin(ang) * 840,
          radius: 9.5,
          damage: Math.round(28 * dmgScale),
          fromPlayer: true,
          deflected: false,
          life: 0.9,
          maxLife: 0.9,
          color: '#facc15',
          trail: [],
          shape: 'JAVELIN',
          spinAngle: ang,
          hitEnemyIds: [],
          element: this.equippedElement ?? 'ICE',
          is3dFx: true,
        });
      }
      soundEngine.playShieldClang();
    } else if (kind === 'SPIRIT_APOLLO') {
      const arrowCount = fromFinisher ? 4 : 3;
      for (let a = 0; a < arrowCount; a++) {
        const ang = fireAng + (a - (arrowCount - 1) / 2) * 0.16;
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(ang) * 20,
          y: p.y + Math.sin(ang) * 20,
          vx: Math.cos(ang) * 880,
          vy: Math.sin(ang) * 880,
          radius: 8.5,
          damage: Math.round(23 * dmgScale),
          fromPlayer: true,
          deflected: false,
          life: 0.95,
          maxLife: 0.95,
          color: '#fde047',
          trail: [],
          shape: 'ARROW',
          spinAngle: ang,
          pierceLeft: 2,
          hitEnemyIds: [],
          element: 'FIRE',
          is3dFx: true,
        });
      }
      this.spawnElementBurst(p.x, p.y, 'FIRE', 10, 210);
      soundEngine.playProjectileFire();
    } else if (kind === 'SPIRIT_HADES') {
      const novaR = fromFinisher ? 156 : 124;
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: novaR,
        life: 0.3,
        maxLife: 0.3,
        color: '#c084fc',
        lineWidth: 7,
      });
      this.spawnElementBurst(p.x, p.y, 'VENOM', 14, 220);
      const hadesDmg = Math.round(32 * dmgScale);
      this.collectNearbyEnemies(p.x, p.y, novaR + 48, this.scratchEnemies2);
      for (let ei = 0; ei < this.scratchEnemies2.length; ei++) {
        const e = this.scratchEnemies2[ei];
        if (e.hp <= 0) continue;
        const sr = novaR + e.radius;
        if (distSq(p.x, p.y, e.x, e.y) <= sr * sr) {
          const kb = Math.atan2(e.y - p.y, e.x - p.x);
          e.poisonTimer = Math.max(e.poisonTimer, 3.2);
          this.damageEnemy(e, hadesDmg, Math.cos(kb) * 220, Math.sin(kb) * 220, true, true, 'VENOM', 'VENOM', true);
        }
      }
      for (const off of [-0.22, 0.22]) {
        const ang = fireAng + off;
        this.addProjectile({
          id: this.nextId++,
          x: p.x + Math.cos(ang) * 20,
          y: p.y + Math.sin(ang) * 20,
          vx: Math.cos(ang) * 700,
          vy: Math.sin(ang) * 700,
          radius: 9,
          damage: Math.round(22 * dmgScale),
          fromPlayer: true,
          deflected: false,
          life: 1.0,
          maxLife: 1.0,
          color: '#c084fc',
          trail: [],
          shape: 'GOD_SPIRIT',
          targetEnemyId: target?.id ?? null,
          homingTurnRate: 6.5,
          pierceLeft: 1,
          hitEnemyIds: [],
          element: 'VENOM',
          is3dFx: true,
        });
      }
      soundEngine.playHit(false);
    }
  }

  private updateSeerSpirits(dt: number): void {
    if (this.selectedHero !== 'SEER') return;
    const p = this.player;

    // Update channeled God Spirits emerging from the Seer's body
    for (let i = this.seerSpirits.length - 1; i >= 0; i--) {
      const sp = this.seerSpirits[i];
      sp.life -= dt;
      if (sp.life <= 0) {
        this.spawnBurst(p.x, p.y - 12, 10, sp.color, 160);
        this.seerSpirits.splice(i, 1);
        continue;
      }
      sp.pulseTimer -= dt;
      if (sp.pulseTimer <= 0) {
        sp.pulseTimer = 1.75;
        if (this.enemies.length > 0) {
          this.triggerSeerGodPower(sp.kind, false);
        }
      }
    }

    // Update brief spectral flash manifestations for awakened passive blessings
    for (let i = this.seerSpiritFlashes.length - 1; i >= 0; i--) {
      this.seerSpiritFlashes[i].life -= dt;
      if (this.seerSpiritFlashes[i].life <= 0) {
        this.seerSpiritFlashes.splice(i, 1);
      }
    }

    // Avatar of Storm & Sea (SEER_ZEUS_POSEIDON)
    if (this.stats.seerZeusPoseidonRank > 0) {
      this.seerStormTimer -= dt;
      if (this.seerStormTimer <= 0) {
        this.seerStormTimer = 2.2;
        if (this.enemies.length > 0) {
          this.triggerSeerGodPower('SPIRIT_ZEUS', false);
          if (this.stats.seerZeusPoseidonRank >= 2) {
            this.triggerSeerGodPower('SPIRIT_POSEIDON', false);
          }
        }
      }
    }

    // Avatar of War & Aegis (SEER_ARES_ATHENA)
    if (this.stats.seerAresAthenaRank > 0) {
      this.seerWarTimer -= dt;
      if (this.seerWarTimer <= 0) {
        this.seerWarTimer = 2.1;
        if (this.enemies.length > 0) {
          this.triggerSeerGodPower('SPIRIT_ARES', false);
          if (this.stats.seerAresAthenaRank >= 2) {
            this.triggerSeerGodPower('SPIRIT_ATHENA', false);
          }
        }
      }
      if (this.stats.seerAresAthenaRank >= 2) {
        if (this.seerAthenaParryCooldown > 0) this.seerAthenaParryCooldown -= dt;
        if (this.seerAthenaParryCooldown <= 0) {
          const parryR = p.radius + 54;
          for (let pi = 0; pi < this.projectiles.length; pi++) {
            const proj = this.projectiles[pi];
            if (proj.fromPlayer) continue;
            if (distSq(p.x, p.y, proj.x, proj.y) <= (parryR + proj.radius) ** 2) {
              proj.fromPlayer = true;
              proj.deflected = true;
              const bAng = Math.atan2(proj.y - p.y, proj.x - p.x);
              const bSpd = Math.hypot(proj.vx, proj.vy) * 1.8;
              proj.vx = Math.cos(bAng) * bSpd;
              proj.vy = Math.sin(bAng) * bSpd;
              proj.snakeBaseAngle = bAng;
              proj.snakeSpeed = bSpd;
              proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
              proj.color = '#facc15';
              proj.life = proj.maxLife;
              this.seerAthenaParryCooldown = 0.85;
              this.runStats.deflects++;
              this.incrementCombo();
              this.pushSeerSpiritFlash('SPIRIT_ATHENA', '#facc15');
              soundEngine.playDeflect();
              this.spawnBurst(proj.x, proj.y, 8, '#facc15', 180);
              this.onProjectileDeflected(proj.x, proj.y);
              break;
            }
          }
        }
      }
    }

    // Avatar of Sun & Shadow (SEER_HADES_APOLLO)
    if (this.stats.seerHadesApolloRank > 0) {
      this.seerSolarTimer -= dt;
      if (this.seerSolarTimer <= 0) {
        this.seerSolarTimer = 2.2;
        if (this.enemies.length > 0) {
          this.triggerSeerGodPower('SPIRIT_APOLLO', false);
          if (this.stats.seerHadesApolloRank >= 2) {
            this.triggerSeerGodPower('SPIRIT_HADES', false);
          }
        }
      }
    }
  }

  private updatePowerUps(dt: number): void {
    const p = this.player;
    const hasVortex = this.activePowerUp?.kind === 'BLADE_VORTEX';
    if (hasVortex || this.stats.phantomBlades > 0) {
      this.updateOrbitingBlades(dt, hasVortex);
    }
    if (this.stats.aegisPhalanxRank > 0) {
      this.updatePhalanxShields(dt);
    }

    if (this.activePowerUp) {
      this.activePowerUp.remaining -= dt;
      this.powerUpAmbientTimer -= dt;
      if (this.powerUpAmbientTimer <= 0) {
        this.powerUpAmbientTimer = 0.16;
        const kind = this.activePowerUp.kind;
        if (kind === 'ZEUS_FURY') {
          const ang = Math.random() * Math.PI * 2;
          const r = p.radius + 14;
          this.addLightningArc({
            x1: p.x + Math.cos(ang) * r,
            y1: p.y + Math.sin(ang) * r,
            x2: p.x + Math.cos(ang + 1.1) * (r + 10),
            y2: p.y + Math.sin(ang + 1.1) * (r + 10),
            life: 0.11,
            maxLife: 0.11,
          });
          this.spawnShapeBurst(p.x, p.y, 'SPARK', 3, ['#facc15', '#fef08a'], 135, 0.85);
        } else if (kind === 'AEGIS_WARD') {
          this.spawnShapeBurst(p.x, p.y, 'SHARD', 2, ['#38bdf8', '#bae6fd'], 110, 0.85);
        } else if (kind === 'ARES_BLOODLUST') {
          this.spawnShapeBurst(p.x, p.y, 'FLAME', 3, ['#ef4444', '#f97316', '#facc15'], 125, 0.95);
        } else if (kind === 'BLADE_VORTEX') {
          const bAng = this.swordSpinAngle + Math.random() * Math.PI * 2;
          this.spawnShapeBurst(
            p.x + Math.cos(bAng) * 72,
            p.y + Math.sin(bAng) * 72,
            'SPARK',
            2,
            ['#c084fc', '#faf5ff'],
            120,
            0.8
          );
        } else if (kind === 'RICOCHET_BLADE') {
          this.spawnShapeBurst(p.x, p.y, 'STAR', 2, ['#2dd4bf', '#99f6e4'], 105, 0.8);
        }
      }

      if (this.activePowerUp.kind === 'ZEUS_FURY') {
        this.zeusFuryBoltTimer -= dt;
        if (this.zeusFuryBoltTimer <= 0) {
          this.zeusFuryBoltTimer = 0.65;
          let target: EnemyEntity | null = null;
          let bestDist = 360;
          for (const e of this.enemies) {
            if (e.hp <= 0) continue;
            const d = dist(p.x, p.y, e.x, e.y);
            if (d < bestDist) {
              bestDist = d;
              target = e;
            }
          }
          if (target) {
            this.addLightningArc({
              x1: p.x,
              y1: p.y,
              x2: target.x,
              y2: target.y,
              life: 0.18,
              maxLife: 0.18,
            });
            this.spawnElementBurst(target.x, target.y, 'LIGHTNING', 7, 190);
            this.damageEnemy(target, Math.round(18 * this.stats.damageMult), 0, 0, true, true);
          }
        }
      }

      if (this.activePowerUp.kind === 'RICOCHET_BLADE') {
        this.ricochetTimer -= dt;
        if (this.ricochetTimer <= 0 && this.activePowerUp.remaining > 0.25) {
          this.ricochetTimer += 10;
          this.fireRicochetSword();
        }
      }
      if (this.activePowerUp.remaining <= 0) {
        this.activePowerUp = null;
        if (this.stats.phantomBlades <= 0) {
          this.swordHitCooldowns.clear();
        }
        this.ricochetTimer = 0;
        this.zeusFuryBoltTimer = 0;
      }
    }

    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const pu = this.powerUps[i];
      pu.life -= dt;
      pu.bobPhase += dt * 4.5;
      if (pu.life <= 0) {
        this.powerUps.splice(i, 1);
        continue;
      }

      const d = dist(p.x, p.y, pu.x, pu.y);
      if (d < 92) {
        const pull = (1 - d / 92) * 320 * dt;
        const ang = Math.atan2(p.y - pu.y, p.x - pu.x);
        pu.x += Math.cos(ang) * pull;
        pu.y += Math.sin(ang) * pull;
      }

      if (d <= p.radius + pu.radius + 8) {
        this.powerUps.splice(i, 1);
        const color = this.getPowerUpColor(pu.kind);
        soundEngine.playPowerUpPickup();
        this.spawnBurst(pu.x, pu.y, 16, color, 220);
        this.spawnShapeBurst(pu.x, pu.y, 'STAR', 8, [color, '#fef08a', '#ffffff'], 200);
        this.addShockwave({
          x: pu.x,
          y: pu.y,
          maxRadius: 72,
          life: 0.22,
          maxLife: 0.22,
          color,
          lineWidth: 5,
        });
        if (this.storedPowerUp === null) {
          this.storedPowerUp = pu.kind;
          this.addComicCallout(pu.x, pu.y - 24, 'STORED!', '#fef08a', '#2563eb', 0.95);
        } else {
          this.activatePowerUp(pu.kind);
        }
        this.emitHudSnapshot();
      }
    }
  }

  private updateStarfall(dt: number): void {
    const rank = this.stats.starfallRank;
    if (rank <= 0) return;

    if (this.starfallTimer > 0) {
      this.starfallTimer -= dt;
    }
    if (this.starfallTimer > 0 || this.enemies.length === 0) return;

    this.starfallTimer = 5.0;
    const starCount = rank * 3;
    const starDmg = Math.round(42 * this.stats.damageMult);
    const p = this.player;
    this.findNearestEnemies(p.x, p.y, Infinity, Math.min(starCount, this.enemies.length), this.scratchEnemies2);
    const sorted = this.scratchEnemies2;
    if (sorted.length === 0) return;

    for (let k = 0; k < starCount; k++) {
      const target = sorted[k % sorted.length];
      const jitterR = k >= sorted.length ? 55 : 0;
      const jitterAng = k * 2.1;
      const sx = clamp(target.x + Math.cos(jitterAng) * jitterR, 95, ARENA_W - 95);
      const sy = clamp(target.y + Math.sin(jitterAng) * jitterR, 95, ARENA_H - 95);
      const dropDur = 0.4 + k * 0.12;
      this.hazards.push({
        id: this.nextId++,
        kind: 'STARFALL',
        x: sx,
        y: sy,
        radius: 92,
        timer: dropDur,
        duration: dropDur,
        damage: starDmg,
        tickTimer: k === 0 ? 1 : 0,
        triggered: false,
      });
    }
  }

  private triggerPoseidonGeyser(x: number, y: number, rank: number): void {
    this.geyserCooldown = 0.35;
    this.geyserLock = true;
    try {
      const r = 105 + rank * 22;
      const dmg = Math.round(24 * rank * this.stats.damageMult);
      this.addElementalFx({
        kind: 'GEYSER_SPOUT',
        x,
        y,
        angle: 0,
        radius: r * 0.72,
        life: 0.44,
        maxLife: 0.44,
        color: '#06b6d4',
      });
      this.addShockwave({
        x,
        y,
        maxRadius: r,
        life: 0.32,
        maxLife: 0.32,
        color: '#06b6d4',
        lineWidth: 9,
      });
      this.addShockwave({
        x,
        y,
        maxRadius: r * 0.65,
        life: 0.22,
        maxLife: 0.22,
        color: '#bae6fd',
        lineWidth: 6,
      });
      this.spawnElementBurst(x, y, 'WATER', 22, 290);
      this.spawnShapeBurst(x, y, 'BUBBLE', 12, ['#bae6fd', '#67e8f9', '#e0f2fe'], 220, 1.15, 1, true);
      this.addComicCallout(x, y - 24, 'GEYSER!', '#a5f3fc', '#0284c7', 0.95);
      const snap = this.borrowEnemySnap();
      try {
        for (const other of snap) {
          if (other.hp <= 0) continue;
          if (dist(x, y, other.x, other.y) <= r + other.radius) {
            other.soakTimer = Math.max(other.soakTimer, 3.2);
            const ang = Math.atan2(other.y - y, other.x - x);
            this.damageEnemy(
              other,
              dmg,
              Math.cos(ang) * (other.isBoss ? 90 : 280),
              Math.sin(ang) * (other.isBoss ? 90 : 280),
              true,
              true,
              undefined,
              'WATER'
            );
          }
        }
      } finally {
        this.releaseEnemySnap();
      }
    } finally {
      this.geyserLock = false;
    }
  }

  private updateGodBlessings(dt: number): void {
    const p = this.player;

    if (this.geyserCooldown > 0) {
      this.geyserCooldown = Math.max(0, this.geyserCooldown - dt);
    }

    if (this.aresTimer > 0) {
      this.aresTimer -= dt;
      if (this.aresTimer <= 0) {
        this.aresTimer = 0;
        this.aresStacks = 0;
      }
    }

    // Zeus's Judgment (ZEUS_THUNDERBOLT)
    if (this.stats.zeusThunderboltRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.zeusThunderboltRank;
      this.zeusBoltTimer -= dt;
      if (this.zeusBoltTimer <= 0) {
        this.zeusBoltTimer = rank >= 2 ? 2.5 : 4.0;
        let bestTarget: EnemyEntity | null = null;
        let bestHp = -1;
        const maxZeusR2 = 700 * 700;
        for (let ei = 0; ei < this.enemies.length; ei++) {
          const e = this.enemies[ei];
          if (e.hp <= 0) continue;
          if (distSq(p.x, p.y, e.x, e.y) <= maxZeusR2 && e.hp > bestHp) {
            bestHp = e.hp;
            bestTarget = e;
          }
        }
        if (bestTarget) {
          const strikeDmg = Math.round(52 * rank * this.stats.damageMult);
          this.addLightningArc({
            x1: bestTarget.x + (Math.random() - 0.5) * 34,
            y1: bestTarget.y - 340,
            x2: bestTarget.x,
            y2: bestTarget.y,
            life: 0.3,
            maxLife: 0.3,
          });
          this.addLightningArc({
            x1: bestTarget.x + (Math.random() - 0.5) * 80,
            y1: bestTarget.y - 260,
            x2: bestTarget.x + (Math.random() - 0.5) * 28,
            y2: bestTarget.y,
            life: 0.22,
            maxLife: 0.22,
          });
          this.addShockwave({
            x: bestTarget.x,
            y: bestTarget.y,
            maxRadius: 112,
            life: 0.28,
            maxLife: 0.28,
            color: '#facc15',
            lineWidth: 8,
          });
          this.addShockwave({
            x: bestTarget.x,
            y: bestTarget.y,
            maxRadius: 68,
            life: 0.18,
            maxLife: 0.18,
            color: '#e0f2fe',
            lineWidth: 5,
          });
          this.addFloorScorch(bestTarget.x, bestTarget.y, 34, 0.32);
          soundEngine.playChainLightning();
          this.spawnElementBurst(bestTarget.x, bestTarget.y, 'LIGHTNING', 20, 270);
          this.spawnShapeBurst(bestTarget.x, bestTarget.y, 'STAR', 7, ['#fef08a', '#ffffff'], 220);
          this.addComicCallout(bestTarget.x, bestTarget.y - bestTarget.radius - 20, 'SMITE!', '#fef08a', '#0284c7', 1.05);
          this.damageEnemy(bestTarget, strikeDmg, 0, 0, true, true, undefined, 'LIGHTNING');
          this.triggerStormStrike(
            bestTarget.x,
            bestTarget.y,
            Math.round(30 * rank * this.stats.damageMult),
            3,
            260
          );
        }
      }
    }

    // Poseidon Trident (POSEIDON_TRIDENT): Every 3.5s shoots a piercing sea trident (2 at Rank 2)
    if (this.stats.poseidonTridentRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.poseidonTridentRank;
      this.poseidonTridentTimer -= dt;
      if (this.poseidonTridentTimer <= 0) {
        this.poseidonTridentTimer = 3.5;
        const tridentCount = rank >= 2 ? 2 : 1;
        this.findNearestEnemies(p.x, p.y, 780, tridentCount, this.scratchEnemies2);
        const sortedTargets = this.scratchEnemies2;
        const baseAng =
          sortedTargets.length > 0
            ? Math.atan2(sortedTargets[0].y - p.y, sortedTargets[0].x - p.x)
            : p.aimAngle;
        const tridentDmg = Math.round(48 * rank * this.stats.damageMult);
        const speed = 880;
        for (let tIdx = 0; tIdx < tridentCount; tIdx++) {
          const target = sortedTargets[tIdx];
          const ang =
            target
              ? Math.atan2(target.y - p.y, target.x - p.x)
              : baseAng + (tridentCount === 2 ? (tIdx === 0 ? -0.14 : 0.14) : 0);
          const sx = p.x + Math.cos(ang) * 24;
          const sy = p.y + Math.sin(ang) * 24;
          this.addProjectile({
            id: this.nextId++,
            x: sx,
            y: sy,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            radius: 20,
            damage: tridentDmg,
            fromPlayer: true,
            deflected: false,
            life: 1.15,
            maxLife: 1.15,
            color: '#22d3ee',
            trail: [],
            shape: 'TRIDENT',
            spinAngle: ang,
            hitEnemyIds: [],
            element: 'WATER',
            is3dFx: true,
          });
        }
        soundEngine.playProjectileFire();
        this.addElementalFx({
          kind: 'TIDAL_WAVE',
          x: p.x + Math.cos(baseAng) * 22,
          y: p.y + Math.sin(baseAng) * 22,
          angle: baseAng,
          radius: 72,
          life: 0.28,
          maxLife: 0.28,
          color: '#06b6d4',
        });
        this.spawnElementBurst(
          p.x + Math.cos(baseAng) * 24,
          p.y + Math.sin(baseAng) * 24,
          'WATER',
          12,
          230,
          baseAng,
          0.9
        );
        this.addComicCallout(p.x, p.y - 42, 'TRIDENT!', '#a5f3fc', '#0284c7', 0.9);
      }
    }

    // Aphrodite's Allure (APHRODITE_CHARM)
    if (this.stats.aphroditeCharmRank > 0) {
      const rank = this.stats.aphroditeCharmRank;
      this.aphroditePulseTimer -= dt;
      if (this.aphroditePulseTimer <= 0) {
        this.aphroditePulseTimer = rank >= 2 ? 4.0 : 6.0;
        const charmR = 250 + rank * 50;
        this.addShockwave({
          x: p.x,
          y: p.y,
          maxRadius: charmR,
          life: 0.38,
          maxLife: 0.38,
          color: '#f472b6',
          lineWidth: 8,
        });
        this.addShockwave({
          x: p.x,
          y: p.y,
          maxRadius: charmR * 0.65,
          life: 0.26,
          maxLife: 0.26,
          color: '#fef08a',
          lineWidth: 5,
        });
        this.spawnShapeBurst(p.x, p.y, 'HEART', 16, ['#f472b6', '#fbcfe8', '#fb7185'], 240, 1.25, 1.45);
        this.spawnShapeBurst(p.x, p.y, 'STAR', 8, ['#fbcfe8', '#fef08a'], 210);
        this.addComicCallout(p.x, p.y - 36, 'ALLURE!', '#fbcfe8', '#db2777', 0.95);
        this.collectNearbyEnemies(p.x, p.y, charmR + 48, this.scratchEnemies2);
        for (let ei = 0; ei < this.scratchEnemies2.length; ei++) {
          const e = this.scratchEnemies2[ei];
          if (e.hp <= 0) continue;
          const totalR = charmR + e.radius;
          if (distSq(p.x, p.y, e.x, e.y) <= totalR * totalR) {
            e.charmTimer = Math.max(e.charmTimer, 4.0);
          }
        }
      }
    }

    // Demeter's Frost (DEMETER_HARVEST)
    if (this.stats.demeterHarvestRank > 0) {
      const rank = this.stats.demeterHarvestRank;
      this.demeterPulseTimer -= dt;
      if (this.demeterPulseTimer <= 0) {
        this.demeterPulseTimer = rank >= 2 ? 4.5 : 7.0;
        const frostR = 230 + rank * 45;
        const frostDmg = Math.round(16 * rank * this.stats.damageMult);
        this.addShockwave({
          x: p.x,
          y: p.y,
          maxRadius: frostR,
          life: 0.35,
          maxLife: 0.35,
          color: '#67e8f9',
          lineWidth: 8,
        });
        this.addShockwave({
          x: p.x,
          y: p.y,
          maxRadius: frostR * 0.62,
          life: 0.24,
          maxLife: 0.24,
          color: '#facc15',
          lineWidth: 5,
        });
        this.spawnElementBurst(p.x, p.y, 'ICE', 22, 260);
        this.spawnShapeBurst(p.x, p.y, 'STAR', 10, ['#fef08a', '#bae6fd', '#ffffff'], 230, 1.1, 1.15, true);
        this.addComicCallout(p.x, p.y - 36, 'HARVEST!', '#cffafe', '#0891b2', 0.95);
        this.collectNearbyEnemies(p.x, p.y, frostR + 48, this.scratchEnemies2);
        for (let ei = 0; ei < this.scratchEnemies2.length; ei++) {
          const e = this.scratchEnemies2[ei];
          if (e.hp <= 0) continue;
          const totalR = frostR + e.radius;
          if (distSq(p.x, p.y, e.x, e.y) <= totalR * totalR) {
            e.chillTimer = Math.max(e.chillTimer, 3.5);
            this.damageEnemy(e, frostDmg, 0, 0, false, true, undefined, 'ICE');
          }
        }
      }
    }

    // Hestia's Hearth (HESTIA_HEARTH)
    if (this.stats.hestiaHearthRank > 0) {
      const rank = this.stats.hestiaHearthRank;
      this.hestiaTickTimer -= dt;
      if (this.hestiaTickTimer <= 0) {
        this.hestiaTickTimer = 0.75;
        const hearthR = 145 + rank * 25;
        const hearthDmg = Math.round(14 * rank * this.stats.damageMult);
        const emberAng = Math.random() * Math.PI * 2;
        const ex = p.x + Math.cos(emberAng) * (hearthR * 0.65);
        const ey = p.y + Math.sin(emberAng) * (hearthR * 0.65);
        this.spawnShapeBurst(
          ex,
          ey,
          'FLAME',
          3,
          ['#fb923c', '#facc15', '#ef4444'],
          95,
          0.95,
          1,
          true
        );
        if (Math.random() < 0.35) {
          this.addElemental3dFx('FIRE', ex, ey, 34);
        }
        this.collectNearbyEnemies(p.x, p.y, hearthR + 48, this.scratchEnemies2);
        for (let ei = 0; ei < this.scratchEnemies2.length; ei++) {
          const e = this.scratchEnemies2[ei];
          if (e.hp <= 0) continue;
          const totalR = hearthR + e.radius;
          if (distSq(p.x, p.y, e.x, e.y) <= totalR * totalR) {
            e.burnTimer = Math.max(e.burnTimer, 2.0);
            this.damageEnemy(e, hearthDmg, 0, 0, false, true, undefined, 'FIRE');
          }
        }
      }

      this.hestiaHealTimer -= dt;
      if (this.hestiaHealTimer <= 0) {
        this.hestiaHealTimer = rank >= 2 ? 28 : 40;
        if (p.hp < p.maxHp) {
          this.healPlayer(1);
        }
        this.addShockwave({
          x: p.x,
          y: p.y,
          maxRadius: 155 + rank * 20,
          life: 0.32,
          maxLife: 0.32,
          color: '#fb923c',
          lineWidth: 7,
        });
        this.spawnShapeBurst(p.x, p.y, 'HEART', 8, ['#fb923c', '#facc15', '#fed7aa'], 185, 1.15, 1.3, true);
        this.spawnElementBurst(p.x, p.y, 'FIRE', 14, 195);
        this.addComicCallout(p.x, p.y - 38, 'HEARTH WARMTH!', '#fed7aa', '#ea580c', 1.0);
      }
    }
  }

  private launchShadowPinions(): void {
    if (this.vsPinions.length === 0) return;
    const p = this.player;
    const rank = Math.max(1, this.stats.vsShadowPinionRank);
    const area = this.stats.vsAreaMult;
    const dmg = Math.round(28 * rank * this.stats.damageMult);
    const speed = 820;
    const baseTarget = this.findNearestEnemy(p.x, p.y, 720, false).enemy;
    const launchAng = baseTarget ? Math.atan2(baseTarget.y - p.y, baseTarget.x - p.x) : p.aimAngle;

    for (let i = 0; i < this.vsPinions.length; i++) {
      const feather = this.vsPinions[i];
      const ang = launchAng + (Math.random() - 0.5) * 0.22;
      this.addProjectile({
        id: this.nextId++,
        x: feather.x,
        y: feather.y,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        radius: 11 * area,
        damage: dmg,
        fromPlayer: true,
        deflected: false,
        life: 1.05,
        maxLife: 1.05,
        color: '#38bdf8',
        trail: [],
        shape: 'ARROW',
        spinAngle: ang,
        pierceLeft: 5,
        hitEnemyIds: [],
      });
    }
    soundEngine.playProjectileFire();
    this.spawnShapeBurst(p.x, p.y, 'SPARK', 10, ['#38bdf8', '#e0f2fe', '#facc15'], 240, 1.0);
    this.addComicCallout(p.x, p.y - 38, 'PINION SALVO!', '#bae6fd', '#0284c7', 0.95);
    this.vsPinions.length = 0;
  }

  private updateVampireBlessings(dt: number): void {
    const p = this.player;
    const area = this.stats.vsAreaMult;

    if (this.vsClockLancetFlashTimer > 0) {
      this.vsClockLancetFlashTimer = Math.max(0, this.vsClockLancetFlashTimer - dt);
    }

    // 1. Labrys Arc (VS_AXE_TOSS)
    if (this.stats.vsAxeRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.vsAxeRank;
      this.vsAxeTimer -= dt;
      if (this.vsAxeTimer <= 0) {
        this.vsAxeTimer = rank >= 2 ? 1.7 : 2.4;
        const count = rank >= 2 ? 4 : 2;
        const dmg = Math.round(36 * rank * this.stats.damageMult);
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 0.24;
          const ang = -Math.PI / 2 + spread;
          const spd = 650;
          this.addProjectile({
            id: this.nextId++,
            x: p.x + spread * 24,
            y: p.y - 12,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 22 * area,
            damage: dmg,
            fromPlayer: true,
            deflected: false,
            life: 2.0,
            maxLife: 2.0,
            color: '#ef4444',
            trail: [],
            shape: 'AXE',
            spinAngle: Math.random() * Math.PI * 2,
            pierceLeft: 99,
            hitEnemyIds: [],
            vsGravity: 760,
          });
        }
        soundEngine.playSlash(1);
      }
    }

    // 2. Styx Vials (VS_HOLY_WATER)
    if (this.stats.vsHolyWaterRank > 0) {
      const rank = this.stats.vsHolyWaterRank;
      this.vsHolyWaterTimer -= dt;
      if (this.vsHolyWaterTimer <= 0) {
        this.vsHolyWaterTimer = rank >= 2 ? 2.2 : 3.2;
        const count = rank >= 2 ? 4 : 2;
        const poolDmg = Math.round(14 * rank * this.stats.damageMult);
        const poolR = 68 * area;
        this.findNearestEnemies(p.x, p.y, 560, count, this.scratchEnemies2);
        for (let i = 0; i < count; i++) {
          const target = this.scratchEnemies2[i];
          const tx = target ? target.x : p.x + Math.cos((Math.PI * 2 * i) / count + this.time) * 165;
          const ty = target ? target.y : p.y + Math.sin((Math.PI * 2 * i) / count + this.time) * 165;
          const hx = clamp(tx, 90, ARENA_W - 90);
          const hy = clamp(ty, 90, ARENA_H - 90);
          this.hazards.push({
            id: this.nextId++,
            kind: 'STYX_POOL',
            x: hx,
            y: hy,
            radius: poolR,
            timer: 4.0,
            duration: 4.0,
            damage: poolDmg,
            tickTimer: 0,
            triggered: false,
          });
          this.addShockwave({
            x: hx,
            y: hy,
            maxRadius: poolR,
            life: 0.24,
            maxLife: 0.24,
            color: '#38bdf8',
            lineWidth: 5,
          });
          this.spawnElementBurst(hx, hy, 'WATER', 10, 180);
          this.spawnShapeBurst(hx, hy, 'BUBBLE', 6, ['#67e8f9', '#bae6fd', '#ffffff'], 160, 0.9, 1, true);
        }
        soundEngine.playDeflect();
      }
    }

    // 3. Aether Ricochet (VS_RUNETRACER)
    if (this.stats.vsRunetracerRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.vsRunetracerRank;
      this.vsRunetracerTimer -= dt;
      if (this.vsRunetracerTimer <= 0) {
        this.vsRunetracerTimer = rank >= 2 ? 1.8 : 2.6;
        const count = rank >= 2 ? 3 : 2;
        const dmg = Math.round(28 * rank * this.stats.damageMult);
        this.findNearestEnemies(p.x, p.y, 640, count, this.scratchEnemies2);
        for (let i = 0; i < count; i++) {
          const t = this.scratchEnemies2[i % Math.max(1, this.scratchEnemies2.length)];
          const ang = t ? Math.atan2(t.y - p.y, t.x - p.x) + (i - 0.5) * 0.28 : p.aimAngle + i * 1.1;
          const spd = 560;
          this.addProjectile({
            id: this.nextId++,
            x: p.x,
            y: p.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 11 * area,
            damage: dmg,
            fromPlayer: true,
            deflected: false,
            life: 3.2,
            maxLife: 3.2,
            color: '#38bdf8',
            trail: [],
            shape: 'ORB',
            pierceLeft: 99,
            hitEnemyIds: [],
            ricochetWalls: true,
          });
        }
        soundEngine.playProjectileFire();
      }
    }

    // 4. Titan Aura (VS_GARLIC_PULSE)
    if (this.stats.vsGarlicRank > 0) {
      const rank = this.stats.vsGarlicRank;
      this.vsGarlicTimer -= dt;
      if (this.vsGarlicTimer <= 0) {
        this.vsGarlicTimer = 0.45;
        const auraR = (135 + rank * 35) * area;
        const auraDmg = Math.round(12 * rank * this.stats.damageMult);
        const snap = this.borrowEnemySnap();
        try {
          for (const e of snap) {
            if (e.hp <= 0) continue;
            const totalR = auraR + e.radius;
            if (distSq(p.x, p.y, e.x, e.y) <= totalR * totalR) {
              const kbAng = Math.atan2(e.y - p.y, e.x - p.x);
              const kbForce = e.isBoss ? 80 : 190;
              this.damageEnemy(e, auraDmg, Math.cos(kbAng) * kbForce, Math.sin(kbAng) * kbForce, false, true);
            }
          }
        } finally {
          this.releaseEnemySnap();
        }
      }
    }

    // 5. Sun Cross (VS_CROSS_BOOMERANG)
    if (this.stats.vsCrossRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.vsCrossRank;
      this.vsCrossTimer -= dt;
      if (this.vsCrossTimer <= 0) {
        this.vsCrossTimer = rank >= 2 ? 1.8 : 2.5;
        const count = rank >= 2 ? 2 : 1;
        const dmg = Math.round(38 * rank * this.stats.damageMult);
        this.findNearestEnemies(p.x, p.y, 700, count, this.scratchEnemies2);
        for (let i = 0; i < count; i++) {
          const target = this.scratchEnemies2[i];
          const ang = target ? Math.atan2(target.y - p.y, target.x - p.x) : p.aimAngle + (i === 1 ? Math.PI : 0);
          const spd = 620;
          this.addProjectile({
            id: this.nextId++,
            x: p.x + Math.cos(ang) * 18,
            y: p.y + Math.sin(ang) * 18,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 24 * area,
            damage: dmg,
            fromPlayer: true,
            deflected: false,
            life: 2.3,
            maxLife: 2.3,
            color: '#fde047',
            trail: [],
            shape: 'BOOMERANG',
            spinAngle: 0,
            boomerangReturning: false,
            boomerangOutTime: 0.72,
            hitEnemyIds: [],
            isSunCross: true,
          });
        }
        soundEngine.playSlash(1);
      }
    }

    // 6. Erebus Eclipse (VS_PENTAGRAM_PURGE)
    if (this.stats.vsPentagramRank > 0) {
      const rank = this.stats.vsPentagramRank;
      this.vsPentagramTimer -= dt;
      if (this.vsPentagramTimer <= 0) {
        this.vsPentagramTimer = rank >= 2 ? 13 : 18;
        const purgeR = 680 * area;
        const bossDmg = Math.round(180 * rank * this.stats.damageMult);
        this.addTrauma(0.55);
        this.addShockwave({
          x: p.x,
          y: p.y,
          maxRadius: purgeR,
          life: 0.55,
          maxLife: 0.55,
          color: '#dc2626',
          lineWidth: 14,
        });
        this.addShockwave({
          x: p.x,
          y: p.y,
          maxRadius: purgeR * 0.65,
          life: 0.4,
          maxLife: 0.4,
          color: '#a855f7',
          lineWidth: 10,
        });
        this.spawnShapeBurst(p.x, p.y, 'STAR', 20, ['#ef4444', '#a855f7', '#fef08a'], 360, 1.35);
        this.addComicCallout(p.x, p.y - 46, 'ECLIPSE!', '#fca5a5', '#991b1b', 1.35);
        soundEngine.playBossPhase();
        const snap = this.borrowEnemySnap();
        try {
          for (const e of snap) {
            if (e.hp <= 0) continue;
            if (dist(p.x, p.y, e.x, e.y) <= purgeR + e.radius) {
              const dmg = e.isBoss ? bossDmg : Math.max(9999, e.hp + 100);
              this.damageEnemy(e, dmg, 0, 0, true, true);
            }
          }
        } finally {
          this.releaseEnemySnap();
        }
        this.vacuumAllXpGems();
      }
    }

    // 7. Oracle Barrage (VS_MAGIC_WAND)
    if (this.stats.vsMagicWandRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.vsMagicWandRank;
      this.vsMagicWandTimer -= dt;
      if (this.vsMagicWandTimer <= 0) {
        this.vsMagicWandTimer = rank >= 2 ? 0.55 : 0.85;
        const count = rank >= 2 ? 4 : 2;
        const dmg = Math.round(20 * rank * this.stats.damageMult);
        this.findNearestEnemies(p.x, p.y, 680, count, this.scratchEnemies2);
        if (this.scratchEnemies2.length > 0) {
          for (let i = 0; i < count; i++) {
            const target = this.scratchEnemies2[i % this.scratchEnemies2.length];
            const ang = Math.atan2(target.y - p.y, target.x - p.x) + (i > 1 ? (i % 2 === 0 ? 0.14 : -0.14) : 0);
            const spd = 720;
            this.addProjectile({
              id: this.nextId++,
              x: p.x + Math.cos(ang) * 16,
              y: p.y + Math.sin(ang) * 16,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              radius: 9 * area,
              damage: dmg,
              fromPlayer: true,
              deflected: false,
              life: 1.35,
              maxLife: 1.35,
              color: '#38bdf8',
              trail: [],
              shape: 'ARCANE_ORB',
              targetEnemyId: target.id,
              homingTurnRate: 8,
            });
          }
          soundEngine.playProjectileFire();
        }
      }
    }

    // 8. Pyre Cannon (VS_FIRE_WAND)
    if (this.stats.vsFireWandRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.vsFireWandRank;
      this.vsFireWandTimer -= dt;
      if (this.vsFireWandTimer <= 0) {
        this.vsFireWandTimer = rank >= 2 ? 1.6 : 2.3;
        const count = rank >= 2 ? 5 : 3;
        const dmg = Math.round(34 * rank * this.stats.damageMult);
        const nearest = this.findNearestEnemy(p.x, p.y, 700, false).enemy;
        const baseAng = nearest ? Math.atan2(nearest.y - p.y, nearest.x - p.x) : p.aimAngle;
        const spd = 610;
        for (let i = 0; i < count; i++) {
          const ang = baseAng + (i - (count - 1) / 2) * 0.18;
          this.addProjectile({
            id: this.nextId++,
            x: p.x + Math.cos(ang) * 18,
            y: p.y + Math.sin(ang) * 18,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 13 * area,
            damage: dmg,
            fromPlayer: true,
            deflected: false,
            life: 1.3,
            maxLife: 1.3,
            color: '#f97316',
            trail: [],
            shape: 'ORB',
            element: 'FIRE',
            is3dFx: true,
            splashRadius: 68 * area,
          });
        }
        soundEngine.playProjectileFire();
        this.spawnElementBurst(p.x + Math.cos(baseAng) * 20, p.y + Math.sin(baseAng) * 20, 'FIRE', 8, 190);
      }
    }

    // 9. Chronos Freeze (VS_CLOCK_LANCET)
    if (this.stats.vsClockLancetRank > 0) {
      const rank = this.stats.vsClockLancetRank;
      this.vsClockLancetTimer -= dt;
      if (this.vsClockLancetTimer <= 0) {
        this.vsClockLancetTimer = rank >= 2 ? 1.35 : 2.0;
        this.vsClockLancetAngle = (this.vsClockLancetAngle + Math.PI / 6) % (Math.PI * 2);
        this.vsClockLancetFlashTimer = 0.25;
        const beamLen = 420 * area;
        const beamHalfW = 48 * area;
        const cosA = Math.cos(this.vsClockLancetAngle);
        const sinA = Math.sin(this.vsClockLancetAngle);
        const lancetDmg = Math.round(10 * rank * this.stats.damageMult);
        this.spawnElementBurst(p.x + cosA * 120, p.y + sinA * 120, 'ICE', 10, 175, this.vsClockLancetAngle, 0.5);
        let frostFxCount = 0;
        const snap = this.borrowEnemySnap();
        try {
          for (const e of snap) {
            if (e.hp <= 0) continue;
            const dx = e.x - p.x;
            const dy = e.y - p.y;
            const projAlong = dx * cosA + dy * sinA;
            if (projAlong < -10 || projAlong > beamLen + e.radius) continue;
            const perpDist = Math.abs(-dx * sinA + dy * cosA);
            if (perpDist <= beamHalfW + e.radius) {
              e.chillTimer = Math.max(e.chillTimer, 3.5);
              if (!e.isBoss) {
                e.state = 'STAGGERED';
                e.stateTimer = Math.max(e.stateTimer, 1.35);
                e.telegraphKind = 'NONE';
              }
              if (frostFxCount < 3) {
                frostFxCount++;
                this.addElemental3dFx('ICE', e.x, e.y, 32);
              }
              this.damageEnemy(e, lancetDmg, 0, 0, false, true, undefined, 'ICE');
            }
          }
        } finally {
          this.releaseEnemySnap();
        }
      }
    }

    // 10. Charon's Bones (VS_BONE_SPIN)
    if (this.stats.vsBoneRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.vsBoneRank;
      this.vsBoneTimer -= dt;
      if (this.vsBoneTimer <= 0) {
        this.vsBoneTimer = rank >= 2 ? 1.3 : 1.9;
        const count = rank >= 2 ? 4 : 2;
        const dmg = Math.round(24 * rank * this.stats.damageMult);
        this.findNearestEnemies(p.x, p.y, 640, count, this.scratchEnemies2);
        for (let i = 0; i < count; i++) {
          const target = this.scratchEnemies2[i % Math.max(1, this.scratchEnemies2.length)];
          const ang = target ? Math.atan2(target.y - p.y, target.x - p.x) + (i >= 2 ? 0.25 : 0) : p.aimAngle + i * 0.4;
          const spd = 620;
          this.addProjectile({
            id: this.nextId++,
            x: p.x + Math.cos(ang) * 16,
            y: p.y + Math.sin(ang) * 16,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 12 * area,
            damage: dmg,
            fromPlayer: true,
            deflected: false,
            life: 2.8,
            maxLife: 2.8,
            color: '#f8fafc',
            trail: [],
            shape: 'STONE',
            spinAngle: 0,
            ricochetsLeft: 5,
            isBoneSpin: true,
          });
        }
        soundEngine.playProjectileFire();
      }
    }

    // 11. Zephyr Vortex (VS_TORNADO_GALE)
    if (this.stats.vsTornadoRank > 0) {
      const rank = this.stats.vsTornadoRank;
      this.vsTornadoTimer -= dt;
      if (this.vsTornadoTimer <= 0) {
        this.vsTornadoTimer = rank >= 2 ? 3.0 : 4.2;
        const count = rank >= 2 ? 2 : 1;
        const vortexDmg = Math.round(16 * rank * this.stats.damageMult);
        for (let i = 0; i < count; i++) {
          const ang = p.aimAngle + (i === 1 ? Math.PI : 0);
          const vx = clamp(p.x + Math.cos(ang) * 110, 100, ARENA_W - 100);
          const vy = clamp(p.y + Math.sin(ang) * 110, 100, ARENA_H - 100);
          this.hazards.push({
            id: this.nextId++,
            kind: 'VORTEX_GALE',
            x: vx,
            y: vy,
            radius: 78 * area,
            timer: 3.4,
            duration: 3.4,
            damage: vortexDmg,
            tickTimer: 0,
            triggered: false,
          });
          this.addElemental3dFx('WIND', vx, vy, 46);
          this.spawnShapeBurst(vx, vy, 'GUST', 10, ['#a7f3d0', '#e0f2fe', '#ffffff'], 200, 1.05, 1.1, true);
        }
        soundEngine.playDash();
      }
    }

    // 12. Poseidon's Tentacles (VS_BLOOD_WHIP)
    if (this.stats.vsBloodWhipRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.vsBloodWhipRank;
      this.vsBloodWhipTimer -= dt;
      if (this.vsBloodWhipTimer <= 0) {
        const tentacleCount = rank >= 2 ? 4 : 2;
        const searchRange = 360 * area;
        this.findNearestEnemies(p.x, p.y, searchRange, tentacleCount, this.poseidonTentacleCandidates);
        if (this.poseidonTentacleCandidates.length > 0) {
          this.vsBloodWhipTimer = rank >= 2 ? 1.25 : 1.8;
          const tentacleDmg = Math.round(36 * rank * this.stats.damageMult);
          const impactRadius = 52 * area;
          for (let i = 0; i < tentacleCount; i++) {
            const target = this.poseidonTentacleCandidates[i % this.poseidonTentacleCandidates.length];
            const ang = Math.atan2(target.y - p.y, target.x - p.x);
            const sideJitter = (i % 2 === 0 ? 1 : -1) * 0.36;
            const startX = clamp(p.x + Math.cos(ang + sideJitter) * 28, 70, ARENA_W - 70);
            const startY = clamp(p.y + Math.sin(ang + sideJitter) * 24, 70, ARENA_H - 70);
            if (this.poseidonTentacles.length >= 8) {
              this.poseidonTentacles.shift();
            }
            this.poseidonTentacles.push({
              id: this.nextId++,
              startX,
              startY,
              targetX: target.x,
              targetY: target.y,
              targetEnemyId: target.id,
              bendSign: i % 2 === 0 ? 1 : -1,
              elapsed: -i * 0.045,
              duration: 0.58,
              hitTime: 0.17,
              hitApplied: false,
              damage: tentacleDmg,
              radius: impactRadius,
              rank,
            });
          }
          soundEngine.playSlash(1);
        } else {
          this.vsBloodWhipTimer = 0.2;
        }
      }
    }

    // 13. Tesla Spire (VS_LIGHTNING_RING)
    if (this.stats.vsLightningRingRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.vsLightningRingRank;
      this.vsLightningRingTimer -= dt;
      if (this.vsLightningRingTimer <= 0) {
        this.vsLightningRingTimer = rank >= 2 ? 1.5 : 2.2;
        const strikeCount = rank >= 2 ? 7 : 4;
        const strikeDmg = Math.round(32 * rank * this.stats.damageMult);
        const strikeR = 64 * area;
        this.collectNearbyEnemies(p.x, p.y, 640, this.scratchEnemies2);
        if (this.scratchEnemies2.length > 0) {
          const pool = this.scratchEnemies2.slice();
          for (let k = 0; k < strikeCount && pool.length > 0; k++) {
            const pickIdx = Math.floor(Math.random() * pool.length);
            const target = pool.splice(pickIdx, 1)[0];
            if (!target || target.hp <= 0) continue;
            const sx = target.x;
            const sy = target.y;
            this.addLightningArc({
              x1: sx + (Math.random() - 0.5) * 40,
              y1: sy - 270,
              x2: sx,
              y2: sy,
              life: 0.22,
              maxLife: 0.22,
            });
            this.addShockwave({
              x: sx,
              y: sy,
              maxRadius: strikeR,
              life: 0.22,
              maxLife: 0.22,
              color: '#facc15',
              lineWidth: 6,
            });
            this.spawnElementBurst(sx, sy, 'LIGHTNING', 10, 210);
            const snap = this.borrowEnemySnap();
            try {
              for (const other of snap) {
                if (other.hp <= 0) continue;
                if (dist(sx, sy, other.x, other.y) <= strikeR + other.radius) {
                  this.damageEnemy(other, strikeDmg, 0, 0, false, true, undefined, 'LIGHTNING');
                }
              }
            } finally {
              this.releaseEnemySnap();
            }
          }
          soundEngine.playChainLightning();
        }
      }
    }

    // 14. Twin Owls of Athena (VS_BIRDS_DUO)
    if (this.stats.vsBirdsDuoRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.vsBirdsDuoRank;
      this.vsBirdsDuoTimer -= dt;
      if (this.vsBirdsDuoTimer <= 0) {
        this.vsBirdsDuoTimer = rank >= 2 ? 1.9 : 2.8;
        const zoneCount = rank >= 2 ? 3 : 2;
        const blastDmg = Math.round(42 * rank * this.stats.damageMult);
        const blastR = 82 * area;
        this.findNearestEnemies(p.x, p.y, 580, zoneCount, this.scratchEnemies2);
        for (let i = 0; i < zoneCount; i++) {
          const target = this.scratchEnemies2[i % Math.max(1, this.scratchEnemies2.length)];
          const tx = target ? target.x + (Math.random() - 0.5) * 40 : p.x + (Math.random() - 0.5) * 260;
          const ty = target ? target.y + (Math.random() - 0.5) * 40 : p.y + (Math.random() - 0.5) * 260;
          this.hazards.push({
            id: this.nextId++,
            kind: 'OWL_BLAST',
            x: clamp(tx, 90, ARENA_W - 90),
            y: clamp(ty, 90, ARENA_H - 90),
            radius: blastR,
            timer: 0.7,
            duration: 0.7,
            damage: blastDmg,
            tickTimer: 0,
            triggered: false,
          });
        }
        soundEngine.playProjectileFire();
      }
    }

    // 15. Bastet's Pounce (VS_CAT_SWARM)
    if (this.stats.vsCatSwarmRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.vsCatSwarmRank;
      this.vsCatSwarmTimer -= dt;
      if (this.vsCatSwarmTimer <= 0) {
        this.vsCatSwarmTimer = rank >= 2 ? 2.5 : 3.6;
        const count = rank >= 2 ? 4 : 2;
        const dmg = Math.round(28 * rank * this.stats.damageMult);
        this.findNearestEnemies(p.x, p.y, 650, count, this.scratchEnemies2);
        for (let i = 0; i < count; i++) {
          const target = this.scratchEnemies2[i % Math.max(1, this.scratchEnemies2.length)];
          const ang = target ? Math.atan2(target.y - p.y, target.x - p.x) + (i - 1) * 0.2 : Math.random() * Math.PI * 2;
          const spd = 520;
          this.addProjectile({
            id: this.nextId++,
            x: p.x,
            y: p.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 15 * area,
            damage: dmg,
            fromPlayer: true,
            deflected: false,
            life: 2.6,
            maxLife: 2.6,
            color: '#fbbf24',
            trail: [],
            shape: 'ORB',
            pierceLeft: 99,
            hitEnemyIds: [],
            ricochetWalls: true,
            isCatPounce: true,
          });
        }
        soundEngine.playSlash(0);
      }
    }

    // 16. Sole Solution (VS_VICTORY_SWORD)
    if (this.stats.vsVictorySwordRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.vsVictorySwordRank;
      this.vsVictorySwordTimer -= dt;
      if (this.vsVictorySwordTimer <= 0) {
        this.vsVictorySwordTimer = rank >= 2 ? 1.1 : 1.6;
        const nearest = this.findNearestEnemy(p.x, p.y, 380, false).enemy;
        if (nearest) {
          this.vsVictorySwordCount++;
          const isNova = this.vsVictorySwordCount % 8 === 0;
          const ang = Math.atan2(nearest.y - p.y, nearest.x - p.x);
          if (isNova) {
            const novaR = 300 * area;
            const novaDmg = Math.round(78 * rank * this.stats.damageMult);
            this.addShockwave({
              x: p.x,
              y: p.y,
              maxRadius: novaR,
              life: 0.38,
              maxLife: 0.38,
              color: '#facc15',
              lineWidth: 11,
            });
            this.spawnShapeBurst(p.x, p.y, 'STAR', 16, ['#fef08a', '#facc15', '#ffffff'], 310, 1.25);
            this.addComicCallout(p.x, p.y - 44, 'SOLE SOLUTION!', '#fef08a', '#b45309', 1.25);
            soundEngine.playSlam();
            const snap = this.borrowEnemySnap();
            try {
              for (const e of snap) {
                if (e.hp <= 0) continue;
                if (dist(p.x, p.y, e.x, e.y) <= novaR + e.radius) {
                  const kAng = Math.atan2(e.y - p.y, e.x - p.x);
                  this.damageEnemy(e, novaDmg, Math.cos(kAng) * 280, Math.sin(kAng) * 280, true, true);
                }
              }
            } finally {
              this.releaseEnemySnap();
            }
          } else {
            const cleaveR = 185 * area;
            const cleaveDmg = Math.round(36 * rank * this.stats.damageMult);
            this.addSlashArc({
              x: p.x,
              y: p.y,
              angle: ang,
              arc: Math.PI * 0.95,
              radius: cleaveR,
              life: 0.2,
              maxLife: 0.2,
              flip: this.vsVictorySwordCount % 2 === 0,
              color: '#facc15',
              isHeavy: true,
              weaponStyle: 'SWORD',
            });
            soundEngine.playSlash(1);
            const snap = this.borrowEnemySnap();
            try {
              for (const e of snap) {
                if (e.hp <= 0) continue;
                if (dist(p.x, p.y, e.x, e.y) <= cleaveR + e.radius) {
                  const diff = Math.abs(normalizeAngle(Math.atan2(e.y - p.y, e.x - p.x) - ang));
                  if (diff <= Math.PI * 0.52) {
                    this.damageEnemy(e, cleaveDmg, Math.cos(ang) * 200, Math.sin(ang) * 200, true, true);
                  }
                }
              }
            } finally {
              this.releaseEnemySnap();
            }
          }
        }
      }
    }

    // 17. Magnetite Lodestone (VS_ATTRACTOR_ORB)
    if (this.stats.vsAttractorRank > 0) {
      const rank = this.stats.vsAttractorRank;
      this.vsAttractorTimer -= dt;
      if (this.vsAttractorTimer <= 0) {
        this.vsAttractorTimer = rank >= 2 ? 16 : 25;
        this.vacuumAllXpGems();
        this.addShockwave({
          x: p.x,
          y: p.y,
          maxRadius: 240,
          life: 0.34,
          maxLife: 0.34,
          color: '#34d399',
          lineWidth: 7,
        });
        this.addComicCallout(p.x, p.y - 38, 'LODESTONE!', '#a7f3d0', '#059669', 0.95);
        soundEngine.playPowerUpPickup();
      }
    }

    // 18. Icarus Pinions (VS_SHADOW_PINION)
    if (this.stats.vsShadowPinionRank > 0) {
      const rank = this.stats.vsShadowPinionRank;
      const maxPinions = rank >= 2 ? 16 : 10;
      const moveSpd = Math.hypot(p.vx, p.vy);
      if (moveSpd > 95 && !p.isDashing) {
        this.vsPinionDropTimer -= dt;
        if (this.vsPinionDropTimer <= 0 && this.vsPinions.length < maxPinions) {
          this.vsPinionDropTimer = 0.11;
          this.vsPinions.push({
            x: p.x + (Math.random() - 0.5) * 22,
            y: p.y + (Math.random() - 0.5) * 22,
            angle: p.aimAngle,
          });
        }
      } else if (moveSpd <= 55 && !p.isDashing && this.vsPinions.length > 0) {
        this.launchShadowPinions();
      }
    }
  }

  private onPrimaryAttackCommit(): void {
    const p = this.player;

    // Berserk Shockwave (BERSERK_SHOCKWAVE)
    if (this.stats.berserkShockwaveRank > 0) {
      const rank = this.stats.berserkShockwaveRank;
      const threshold = rank >= 2 ? 7 : 10;
      this.berserkAttackCounter++;
      if (this.berserkAttackCounter >= threshold) {
        this.berserkAttackCounter = 0;
        const dmg = Math.round((34 + rank * 18) * this.stats.damageMult);
        const blastR = 148 + rank * 26;
        soundEngine.playSlam();
        this.addTrauma(0.32);
        this.addShockwave({
          x: p.x,
          y: p.y,
          maxRadius: blastR,
          life: 0.3,
          maxLife: 0.3,
          color: '#f97316',
          lineWidth: 9,
        });
        this.addElemental3dFx('EARTH', p.x, p.y, 50);
        this.addComicCallout(p.x, p.y - 42, 'BERSERK!', '#fef08a', '#dc2626', 1.12);
        for (let k = -1; k <= 1; k++) {
          const ang = p.aimAngle + k * 0.48;
          const cx = p.x + Math.cos(ang) * 76;
          const cy = p.y + Math.sin(ang) * 76;
          this.addElementalFx({
            kind: 'EARTH_CRACK',
            x: cx,
            y: cy,
            angle: ang,
            radius: 74,
            life: 0.55,
            maxLife: 0.55,
            color: '#f97316',
          });
          this.addElemental3dFx('FIRE', cx, cy, 40);
          this.spawnShapeBurst(cx, cy, 'FLAME', 7, ['#f97316', '#ef4444', '#facc15'], 220, 1.05, 1.1, true);
        }
        const snap = this.borrowEnemySnap();
        try {
          for (const e of snap) {
            if (e.hp <= 0) continue;
            if (dist(p.x, p.y, e.x, e.y) <= blastR + e.radius) {
              if (!e.isBoss) {
                e.state = 'STAGGERED';
                e.stateTimer = Math.max(e.stateTimer, 0.85);
                e.telegraphKind = 'NONE';
              }
              const kbAng = Math.atan2(e.y - p.y, e.x - p.x);
              this.damageEnemy(e, dmg, Math.cos(kbAng) * 300, Math.sin(kbAng) * 300, true, true, undefined, 'FIRE');
            }
          }
        } finally {
          this.releaseEnemySnap();
        }
      }
    }

    // Blood Moon Frenzy (BLOOD_MOON_FRENZY): launch crimson moon crescent wave on each strike
    if (this.bloodMoonActiveTimer > 0) {
      const bmDmg = Math.round((20 + 8 * this.stats.bloodMoonFrenzyRank) * this.stats.damageMult);
      this.addProjectile({
        id: this.nextId++,
        x: p.x + Math.cos(p.aimAngle) * 24,
        y: p.y + Math.sin(p.aimAngle) * 24,
        vx: Math.cos(p.aimAngle) * 680,
        vy: Math.sin(p.aimAngle) * 680,
        radius: 18,
        damage: bmDmg,
        fromPlayer: true,
        deflected: false,
        life: 0.55,
        maxLife: 0.55,
        color: '#fb7185',
        trail: [],
        shape: 'CRESCENT',
        spinAngle: p.aimAngle,
        hitEnemyIds: [],
      });
    }
  }

  private triggerThunderDashLine(startX: number, startY: number, dirX: number, dirY: number): void {
    const rank = Math.max(1, this.stats.thunderDashClonesRank);
    const len = 148;
    const endX = clamp(startX + dirX * len, 76, ARENA_W - 76);
    const endY = clamp(startY + dirY * len, 76, ARENA_H - 76);
    const dmg = Math.round((26 + rank * 18) * this.stats.damageMult);

    this.addLightningArc({
      x1: startX,
      y1: startY,
      x2: endX,
      y2: endY,
      life: 0.28,
      maxLife: 0.28,
    });
    this.addLightningArc({
      x1: startX + (Math.random() - 0.5) * 18,
      y1: startY + (Math.random() - 0.5) * 18,
      x2: endX,
      y2: endY,
      life: 0.22,
      maxLife: 0.22,
    });
    this.spawnElementBurst((startX + endX) * 0.5, (startY + endY) * 0.5, 'LIGHTNING', 12, 235);
    soundEngine.playChainLightning();

    const dx = endX - startX;
    const dy = endY - startY;
    const lenSq = Math.max(1, dx * dx + dy * dy);
    let struckAny = false;
    const snap = this.borrowEnemySnap();
    try {
      for (const e of snap) {
        if (e.hp <= 0) continue;
        const t = clamp(((e.x - startX) * dx + (e.y - startY) * dy) / lenSq, 0, 1);
        const cx = startX + dx * t;
        const cy = startY + dy * t;
        if (dist(cx, cy, e.x, e.y) <= 58 + e.radius) {
          struckAny = true;
          this.damageEnemy(e, dmg, 0, 0, true, true, undefined, 'LIGHTNING');
        }
      }
    } finally {
      this.releaseEnemySnap();
    }
    if (rank >= 2 && struckAny) {
      this.triggerStormStrike(endX, endY, Math.round(dmg * 0.75), 2, 260);
    }
  }

  private spawnEchoMirage(startX: number, startY: number, dirX: number, dirY: number): void {
    const rank = Math.max(1, this.stats.echoMirageRank);
    const count = rank >= 2 ? 2 : 1;
    const dmg = Math.round((34 + rank * 20) * this.stats.damageMult);
    for (let k = 0; k < count; k++) {
      const mx = clamp(startX + dirX * (k * 64), 90, ARENA_W - 90);
      const my = clamp(startY + dirY * (k * 64), 90, ARENA_H - 90);
      this.hazards.push({
        id: this.nextId++,
        kind: 'ECHO_MIRAGE',
        x: mx,
        y: my,
        radius: 105 + rank * 18,
        timer: 1.15,
        duration: 1.15,
        damage: dmg,
        tickTimer: 0,
        triggered: false,
      });
    }
  }

  private updateNewForgeBlessings(dt: number): void {
    const p = this.player;

    // 1. Olympian Singularity (OLYMPIAN_BLACKHOLE)
    if (this.stats.olympianBlackholeRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.olympianBlackholeRank;
      this.olympianBlackholeTimer -= dt;
      if (this.olympianBlackholeTimer <= 0) {
        this.olympianBlackholeTimer = rank >= 2 ? 7.5 : 10.5;
        const target = this.findNearestEnemy(p.x, p.y, 580, false).enemy;
        const bx = clamp(target ? target.x : p.x + Math.cos(p.aimAngle) * 180, 120, ARENA_W - 120);
        const by = clamp(target ? target.y : p.y + Math.sin(p.aimAngle) * 180, 120, ARENA_H - 120);
        this.hazards.push({
          id: this.nextId++,
          kind: 'BLACK_HOLE',
          x: bx,
          y: by,
          radius: 112 + rank * 22,
          timer: 3.2,
          duration: 3.2,
          damage: Math.round((16 + rank * 10) * this.stats.damageMult),
          tickTimer: 0.12,
          triggered: false,
        });
        this.addComicCallout(bx, by - 36, 'SINGULARITY!', '#e9d5ff', '#7e22ce', 1.0);
        soundEngine.playPowerUpPickup();
      }
    }

    // 2. Hephaestus Sawblades (BOUNCE_SAWBLADES)
    if (this.stats.bounceSawbladesRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.bounceSawbladesRank;
      this.bounceSawbladeTimer -= dt;
      if (this.bounceSawbladeTimer <= 0) {
        this.bounceSawbladeTimer = rank >= 2 ? 2.4 : 3.4;
        const count = rank >= 2 ? 4 : 2;
        const dmg = Math.round((24 + rank * 10) * this.stats.damageMult);
        const target = this.findNearestEnemy(p.x, p.y, 650, false).enemy;
        const baseAng = target ? Math.atan2(target.y - p.y, target.x - p.x) : p.aimAngle;
        for (let i = 0; i < count; i++) {
          const ang = baseAng + (i - (count - 1) / 2) * 0.42;
          const spd = 610;
          this.addProjectile({
            id: this.nextId++,
            x: p.x + Math.cos(ang) * 20,
            y: p.y + Math.sin(ang) * 20,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 17,
            damage: dmg,
            fromPlayer: true,
            deflected: false,
            life: 3.1,
            maxLife: 3.1,
            color: '#f97316',
            trail: [],
            shape: 'SAWBLADE',
            spinAngle: 0,
            pierceLeft: 99,
            hitEnemyIds: [],
            ricochetWalls: true,
          });
        }
        soundEngine.playSlash(1);
      }
    }

    // 3. Celestial Meteor Shower (METEOR_RAIN)
    if (this.stats.meteorRainRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.meteorRainRank;
      this.meteorRainTimer -= dt;
      if (this.meteorRainTimer <= 0) {
        this.meteorRainTimer = rank >= 2 ? 6.0 : 8.5;
        const count = rank >= 2 ? 8 : 5;
        const dmg = Math.round((54 + rank * 22) * this.stats.damageMult);
        this.findNearestEnemies(p.x, p.y, 640, count, this.scratchEnemies2);
        for (let i = 0; i < count; i++) {
          const target = this.scratchEnemies2[i % Math.max(1, this.scratchEnemies2.length)];
          const mx = clamp(
            target ? target.x + (Math.random() - 0.5) * 65 : p.x + (Math.random() - 0.5) * 320,
            100,
            ARENA_W - 100
          );
          const my = clamp(
            target ? target.y + (Math.random() - 0.5) * 65 : p.y + (Math.random() - 0.5) * 320,
            100,
            ARENA_H - 100
          );
          const delay = 0.42 + i * 0.14;
          this.hazards.push({
            id: this.nextId++,
            kind: 'ALLIED_METEOR',
            x: mx,
            y: my,
            radius: 96,
            timer: delay,
            duration: delay,
            damage: dmg,
            tickTimer: 0,
            triggered: false,
          });
        }
        this.addComicCallout(p.x, p.y - 44, 'METEOR SHOWER!', '#fef08a', '#ea580c', 1.1);
      }
    }

    // 4. Boreal Frost Orb (CHAIN_FROST_ORB)
    if (this.stats.chainFrostOrbRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.chainFrostOrbRank;
      this.chainFrostOrbTimer -= dt;
      if (this.chainFrostOrbTimer <= 0) {
        this.chainFrostOrbTimer = rank >= 2 ? 4.6 : 6.4;
        const count = rank >= 2 ? 2 : 1;
        const dmg = Math.round((22 + rank * 12) * this.stats.damageMult);
        const target = this.findNearestEnemy(p.x, p.y, 640, false).enemy;
        const baseAng = target ? Math.atan2(target.y - p.y, target.x - p.x) : p.aimAngle;
        for (let i = 0; i < count; i++) {
          const ang = baseAng + (i - (count - 1) / 2) * 0.48;
          const spd = 215;
          this.addProjectile({
            id: this.nextId++,
            x: p.x + Math.cos(ang) * 20,
            y: p.y + Math.sin(ang) * 20,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 18,
            damage: dmg,
            fromPlayer: true,
            deflected: false,
            life: 4.2,
            maxLife: 4.2,
            color: '#38bdf8',
            trail: [],
            shape: 'FROST_ORB',
            element: 'ICE',
            is3dFx: true,
            frostOrbTickTimer: 0.15,
            pierceLeft: 99,
            hitEnemyIds: [],
          });
        }
        soundEngine.playProjectileFire();
      }
    }

    // 5. Helios Solar Beam (SOLAR_LASER)
    if (this.stats.solarLaserRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.solarLaserRank;
      this.solarLaserTimer -= dt;
      if (this.solarLaserTimer <= 0) {
        this.solarLaserTimer = rank >= 2 ? 3.3 : 4.8;
        const beams = rank >= 2 ? 2 : 1;
        const dmg = Math.round((48 + rank * 28) * this.stats.damageMult);
        this.findNearestEnemies(p.x, p.y, 700, beams, this.scratchEnemies2);
        const beamTargets = this.scratchEnemies2.slice();
        for (let b = 0; b < beams; b++) {
          const target = beamTargets[b % Math.max(1, beamTargets.length)];
          const ang = target ? Math.atan2(target.y - p.y, target.x - p.x) : p.aimAngle + b * 0.35;
          const range = 680;
          const x2 = clamp(p.x + Math.cos(ang) * range, 60, ARENA_W - 60);
          const y2 = clamp(p.y + Math.sin(ang) * range, 60, ARENA_H - 60);
          this.addLaserBeam({
            x1: p.x,
            y1: p.y,
            x2,
            y2,
            life: 0.32,
            maxLife: 0.32,
            color: '#f97316',
          });
          this.addElemental3dFx('FIRE', p.x + Math.cos(ang) * 32, p.y + Math.sin(ang) * 32, 34);
          this.addElemental3dFx('FIRE', x2, y2, 46);
          const dx = x2 - p.x;
          const dy = y2 - p.y;
          const lenSq = Math.max(1, dx * dx + dy * dy);
          const snap = this.borrowEnemySnap();
          try {
            for (const e of snap) {
              if (e.hp <= 0) continue;
              const t = clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / lenSq, 0, 1);
              const cx = p.x + dx * t;
              const cy = p.y + dy * t;
              if (dist(cx, cy, e.x, e.y) <= 28 + e.radius) {
                e.burnTimer = Math.max(e.burnTimer, 3.0);
                this.damageEnemy(e, dmg, Math.cos(ang) * 160, Math.sin(ang) * 160, true, true, undefined, 'FIRE');
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
        }
        soundEngine.playChainLightning();
        this.addComicCallout(p.x, p.y - 42, 'SOLAR BEAM!', '#fef08a', '#ea580c', 1.0);
      }
    }

    // 6. Blood Moon Frenzy (BLOOD_MOON_FRENZY)
    if (this.stats.bloodMoonFrenzyRank > 0) {
      const rank = this.stats.bloodMoonFrenzyRank;
      if (this.bloodMoonActiveTimer > 0) {
        this.bloodMoonActiveTimer = Math.max(0, this.bloodMoonActiveTimer - dt);
        if (Math.random() < dt * 12) {
          this.spawnShapeBurst(p.x, p.y, 'SPARK', 1, ['#fb7185', '#ef4444', '#fef08a'], 120, 0.85);
        }
      } else {
        this.bloodMoonTimer -= dt;
        if (this.bloodMoonTimer <= 0) {
          this.bloodMoonTimer = rank >= 2 ? 11.0 : 16.0;
          this.bloodMoonActiveTimer = 4.5;
          this.addShockwave({
            x: p.x,
            y: p.y,
            maxRadius: 145,
            life: 0.32,
            maxLife: 0.32,
            color: '#ef4444',
            lineWidth: 9,
          });
          this.addComicCallout(p.x, p.y - 44, 'BLOOD MOON!', '#fda4af', '#dc2626', 1.15);
          soundEngine.playBossPhase();
        }
      }
    }

    // 7. Hecate Rune Mines (ARCANE_MINEFIELD)
    if (this.stats.arcaneMinefieldRank > 0) {
      const rank = this.stats.arcaneMinefieldRank;
      const moveSpd = Math.hypot(p.vx, p.vy);
      if (moveSpd > 90) {
        this.arcaneMineTimer -= dt;
        if (this.arcaneMineTimer <= 0) {
          this.arcaneMineTimer = rank >= 2 ? 0.78 : 1.25;
          let mineCount = 0;
          let oldestIdx = -1;
          for (let hi = 0; hi < this.hazards.length; hi++) {
            if (this.hazards[hi].kind === 'ARCANE_RUNE') {
              mineCount++;
              if (oldestIdx === -1) oldestIdx = hi;
            }
          }
          if (mineCount >= 7 && oldestIdx !== -1) {
            this.hazards.splice(oldestIdx, 1);
          }
          this.hazards.push({
            id: this.nextId++,
            kind: 'ARCANE_RUNE',
            x: clamp(p.x, 90, ARENA_W - 90),
            y: clamp(p.y, 90, ARENA_H - 90),
            radius: 30,
            timer: 9.0,
            duration: 9.0,
            damage: Math.round((40 + rank * 24) * this.stats.damageMult),
            tickTimer: 0,
            triggered: false,
          });
        }
      }
    }

    // 8. Moon Chakram (RICOCHET_GLAIVES)
    if (this.stats.ricochetGlaivesRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.ricochetGlaivesRank;
      this.ricochetGlaiveTimer -= dt;
      if (this.ricochetGlaiveTimer <= 0) {
        this.ricochetGlaiveTimer = rank >= 2 ? 1.75 : 2.6;
        const count = rank >= 2 ? 2 : 1;
        const dmg = Math.round((28 + rank * 12) * this.stats.damageMult);
        this.findNearestEnemies(p.x, p.y, 620, count, this.scratchEnemies2);
        for (let i = 0; i < count; i++) {
          const target = this.scratchEnemies2[i % Math.max(1, this.scratchEnemies2.length)];
          const ang = target ? Math.atan2(target.y - p.y, target.x - p.x) : p.aimAngle + i * 0.5;
          const spd = 760;
          this.addProjectile({
            id: this.nextId++,
            x: p.x + Math.cos(ang) * 20,
            y: p.y + Math.sin(ang) * 20,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 16,
            damage: dmg,
            fromPlayer: true,
            deflected: false,
            life: 2.2,
            maxLife: 2.2,
            color: '#38bdf8',
            trail: [],
            shape: 'CHAKRAM',
            spinAngle: 0,
            ricochetsLeft: 5 + rank * 2,
            targetEnemyId: target?.id ?? null,
          });
        }
        soundEngine.playSlash(2);
      }
    }

    // 9. Stygian Soul Tether (SOUL_SIPHON_BEAM)
    if (this.stats.soulSiphonBeamRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.soulSiphonBeamRank;
      this.soulSiphonTimer -= dt;
      if (this.soulSiphonTimer <= 0) {
        this.soulSiphonTimer = 0.48;
        const maxTargets = rank >= 2 ? 4 : 2;
        const dmg = Math.round((13 + rank * 7) * this.stats.damageMult);
        this.findNearestEnemies(p.x, p.y, 330, maxTargets, this.scratchEnemies2);
        const snap = this.scratchEnemies2.slice();
        for (const e of snap) {
          if (e.hp <= 0) continue;
          this.soulSiphonBeams.push({
            x1: p.x,
            y1: p.y - 6,
            x2: e.x,
            y2: e.y - 4,
            life: 0.24,
            maxLife: 0.24,
          });
          this.damageEnemy(e, dmg, 0, 0, false, true);
          this.soulSiphonTickCounter++;
          if (this.soulSiphonTickCounter >= 180) {
            this.soulSiphonTickCounter = 0;
            this.gainSoulHeart(1);
          }
        }
      }
    }

    // 10. Zephyr Cyclone Ring (TEMPEST_CYCLONE_RING)
    if (this.stats.tempestCycloneRingRank > 0) {
      const rank = this.stats.tempestCycloneRingRank;
      const count = rank >= 2 ? 5 : 3;
      const orbitR = 96;
      const dmg = Math.round((18 + rank * 10) * this.stats.damageMult);
      this.tempestCycloneAngle += dt * (rank >= 2 ? 4.4 : 3.4);

      for (const [eid, cd] of this.tempestHitCooldowns.entries()) {
        if (cd - dt <= 0) this.tempestHitCooldowns.delete(eid);
        else this.tempestHitCooldowns.set(eid, cd - dt);
      }

      for (let c = 0; c < count; c++) {
        const ang = this.tempestCycloneAngle + (Math.PI * 2 * c) / count;
        const cx = p.x + Math.cos(ang) * orbitR;
        const cy = p.y + Math.sin(ang) * orbitR;

        // Shred incoming enemy projectiles touching wind cyclone
        for (let pi = this.projectiles.length - 1; pi >= 0; pi--) {
          const pr = this.projectiles[pi];
          if (pr.fromPlayer) continue;
          if (dist(cx, cy, pr.x, pr.y) <= 22 + pr.radius) {
            this.spawnShapeBurst(pr.x, pr.y, 'GUST', 5, ['#34d399', '#e0f2fe', '#ffffff'], 165, 0.8, 1, true);
            if (Math.random() < 0.35) {
              this.addElemental3dFx('WIND', pr.x, pr.y, 28);
            }
            swapRemove(this.projectiles, pi);
          }
        }

        // Knockback & damage enemies
        this.collectNearbyEnemies(cx, cy, 34 + 36, this.scratchEnemies2);
        const snap = this.scratchEnemies2.slice();
        for (const e of snap) {
          if (e.hp <= 0 || this.tempestHitCooldowns.has(e.id)) continue;
          if (dist(cx, cy, e.x, e.y) <= 24 + e.radius) {
            this.tempestHitCooldowns.set(e.id, 0.34);
            if (Math.random() < 0.35) {
              this.addElemental3dFx('WIND', cx, cy, 30);
            }
            const kbAng = Math.atan2(e.y - p.y, e.x - p.x);
            this.damageEnemy(e, dmg, Math.cos(kbAng) * 240, Math.sin(kbAng) * 240, false, true);
          }
        }
      }
    }

    // 11. Astral Comet Barrage (STARDUST_BARRAGE)
    if (this.stats.stardustBarrageRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.stardustBarrageRank;
      this.stardustBarrageTimer -= dt;
      if (this.stardustBarrageTimer <= 0) {
        this.stardustBarrageTimer = rank >= 2 ? 2.2 : 3.2;
        const count = rank >= 2 ? 7 : 4;
        const dmg = Math.round((20 + rank * 11) * this.stats.damageMult);
        this.findNearestEnemies(p.x, p.y, 680, count, this.scratchEnemies2);
        const palette = ['#facc15', '#38bdf8', '#c084fc', '#fb7185'];
        for (let i = 0; i < count; i++) {
          const target = this.scratchEnemies2[i % Math.max(1, this.scratchEnemies2.length)];
          const launchAng = p.aimAngle + (i - (count - 1) / 2) * 0.42;
          const spd = 650;
          this.addProjectile({
            id: this.nextId++,
            x: p.x + Math.cos(launchAng) * 18,
            y: p.y + Math.sin(launchAng) * 18,
            vx: Math.cos(launchAng) * spd,
            vy: Math.sin(launchAng) * spd,
            radius: 11,
            damage: dmg,
            fromPlayer: true,
            deflected: false,
            life: 1.75,
            maxLife: 1.75,
            color: palette[i % palette.length],
            trail: [],
            shape: 'COMET',
            is3dFx: true,
            spinAngle: launchAng,
            homingTurnRate: 7.5,
            targetEnemyId: target?.id ?? null,
          });
        }
        soundEngine.playProjectileFire();
      }
    }

    // 12. Nike Spirit Valkyrie (SPIRIT_VALKYRIE)
    if (this.stats.spiritValkyrieRank > 0) {
      const rank = this.stats.spiritValkyrieRank;
      this.valkyrieOrbitAngle += dt * 2.1;
      if (this.enemies.length > 0) {
        this.valkyrieShotTimer -= dt;
        if (this.valkyrieShotTimer <= 0) {
          this.valkyrieShotTimer = rank >= 2 ? 0.85 : 1.25;
          const count = rank >= 2 ? 2 : 1;
          const dmg = Math.round((24 + rank * 10) * this.stats.damageMult);
          for (let v = 0; v < count; v++) {
            const oAng = this.valkyrieOrbitAngle + (Math.PI * 2 * v) / count;
            const vx = p.x + Math.cos(oAng) * 58;
            const vy = p.y + Math.sin(oAng) * 58 - 18;
            const target = this.findNearestEnemy(vx, vy, 620, false).enemy;
            const ang = target ? Math.atan2(target.y - vy, target.x - vx) : p.aimAngle;
            this.addProjectile({
              id: this.nextId++,
              x: vx,
              y: vy,
              vx: Math.cos(ang) * 760,
              vy: Math.sin(ang) * 760,
              radius: 16,
              damage: dmg,
              fromPlayer: true,
              deflected: false,
              life: 0.9,
              maxLife: 0.9,
              color: '#facc15',
              trail: [],
              shape: 'CRESCENT',
              spinAngle: ang,
              hitEnemyIds: [],
            });
          }
          soundEngine.playProjectileFire();
        }
      }
    }

    // 13. Atlas Colossus Surge (TITAN_COLOSSUS_SURGE)
    if (this.stats.titanColossusSurgeRank > 0) {
      const rank = this.stats.titanColossusSurgeRank;
      if (this.titanSurgeActiveTimer > 0) {
        this.titanSurgeActiveTimer = Math.max(0, this.titanSurgeActiveTimer - dt);
        const moveSpd = Math.hypot(p.vx, p.vy);
        if (moveSpd > 90) {
          this.titanStepTimer -= dt;
          if (this.titanStepTimer <= 0) {
            this.titanStepTimer = 0.34;
            const stompR = 115 + rank * 20;
            const stompDmg = Math.round((22 + rank * 12) * this.stats.damageMult);
            this.addShockwave({
              x: p.x,
              y: p.y,
              maxRadius: stompR,
              life: 0.24,
              maxLife: 0.24,
              color: '#34d399',
              lineWidth: 7,
            });
            this.addElemental3dFx('EARTH', p.x, p.y, 44);
            this.spawnShapeBurst(p.x, p.y, 'ROCK', 6, ['#34d399', '#facc15', '#a8a29e'], 210, 0.95, 1.1, true);
            const snap = this.borrowEnemySnap();
            try {
              for (const e of snap) {
                if (e.hp <= 0) continue;
                if (dist(p.x, p.y, e.x, e.y) <= stompR + e.radius) {
                  const kbAng = Math.atan2(e.y - p.y, e.x - p.x);
                  this.damageEnemy(e, stompDmg, Math.cos(kbAng) * 240, Math.sin(kbAng) * 240, false, true);
                }
              }
            } finally {
              this.releaseEnemySnap();
            }
          }
        }
      } else {
        this.titanSurgeTimer -= dt;
        if (this.titanSurgeTimer <= 0) {
          this.titanSurgeTimer = rank >= 2 ? 10.0 : 14.0;
          this.titanSurgeActiveTimer = 4.0;
          this.titanStepTimer = 0.05;
          this.addShockwave({
            x: p.x,
            y: p.y,
            maxRadius: 155,
            life: 0.34,
            maxLife: 0.34,
            color: '#34d399',
            lineWidth: 9,
          });
          this.addElemental3dFx('EARTH', p.x, p.y, 52);
          this.addComicCallout(p.x, p.y - 46, 'COLOSSUS!', '#a7f3d0', '#059669', 1.15);
          soundEngine.playSlam();
        }
      }
    }

    // 14. Jaws of the Ketea (ABYSSAL_KETEA)
    if (this.stats.abyssalKeteaRank > 0 && this.enemies.length > 0) {
      const rank = this.stats.abyssalKeteaRank;
      this.keteaTimer -= dt;
      if (this.keteaTimer <= 0) {
        this.keteaTimer = rank >= 2 ? 3.4 : 5.2;
        const count = rank >= 2 ? 4 : 2;
        const biteRadius = 74 + rank * 16;
        const chompDamage = Math.round((85 + rank * 55) * this.stats.damageMult);
        this.findNearestEnemies(p.x, p.y, 640, count * 3, this.keteaCandidates);
        const candidates = this.keteaCandidates;
        const chosenSpots: { x: number; y: number }[] = [];

        for (let ci = 0; ci < candidates.length && chosenSpots.length < count; ci++) {
          const cand = candidates[ci];
          let tooClose = false;
          for (let si = 0; si < chosenSpots.length; si++) {
            if (dist(chosenSpots[si].x, chosenSpots[si].y, cand.x, cand.y) < 88) {
              tooClose = true;
              break;
            }
          }
          if (!tooClose) {
            chosenSpots.push({
              x: clamp(cand.x, 110, ARENA_W - 110),
              y: clamp(cand.y, 110, ARENA_H - 110),
            });
          }
        }
        for (let ci = 0; ci < candidates.length && chosenSpots.length < count; ci++) {
          const cand = candidates[ci];
          chosenSpots.push({
            x: clamp(cand.x + (Math.random() - 0.5) * 90, 110, ARENA_W - 110),
            y: clamp(cand.y + (Math.random() - 0.5) * 90, 110, ARENA_H - 110),
          });
        }
        if (chosenSpots.length === 0) {
          chosenSpots.push({
            x: clamp(p.x + Math.cos(p.aimAngle) * 160, 110, ARENA_W - 110),
            y: clamp(p.y + Math.sin(p.aimAngle) * 160, 110, ARENA_H - 110),
          });
        }

        for (let i = 0; i < chosenSpots.length; i++) {
          const spot = chosenSpots[i];
          if (this.keteaEruptions.length >= 6) {
            this.keteaEruptions.shift();
          }
          const yawSign = i % 2 === 0 ? 0.52 : Math.PI - 0.52;
          this.keteaEruptions.push({
            id: this.nextId++,
            x: spot.x,
            y: spot.y,
            yaw: yawSign + (Math.random() - 0.5) * 0.42,
            radius: biteRadius,
            elapsed: -i * 0.14,
            duration: 1.24,
            chompTime: 0.44,
            chomped: false,
            damage: chompDamage,
            rank,
            swallowedCount: 0,
          });
          if (this.graphicsQuality !== 'LOW') {
            this.spawnShapeBurst(spot.x, spot.y, 'BUBBLE', 4, ['#22d3ee', '#38bdf8', '#818cf8'], 155, 0.85, 1.0, true);
          }
        }

        const firstSpot = chosenSpots[0];
        if (firstSpot) {
          this.addComicCallout(firstSpot.x, firstSpot.y - 44, 'KETEA!', '#a5f3fc', '#0e7490', 1.08);
        }
        soundEngine.playPowerUpActivate();
      }
    }

    this.updateKeteaEruptions(dt);
    this.updatePoseidonTentacles(dt);
  }

  private updateKeteaEruptions(dt: number): void {
    for (let i = this.keteaEruptions.length - 1; i >= 0; i--) {
      const k = this.keteaEruptions[i];
      k.elapsed += dt;
      if (k.elapsed < 0) continue;

      if (!k.chomped) {
        // Pull nearby non-boss enemies inward toward the cracking abyssal rift before snapping shut
        if (k.elapsed > 0.08) {
          this.collectNearbyEnemies(k.x, k.y, k.radius * 1.18 + 32, this.keteaCandidates);
          const pull = 105 * dt;
          const pullR = k.radius * 1.18;
          for (let ci = 0; ci < this.keteaCandidates.length; ci++) {
            const e = this.keteaCandidates[ci];
            if (e.hp <= 0 || e.isBoss) continue;
            const dx = k.x - e.x;
            const dy = k.y - e.y;
            const maxD = pullR + e.radius;
            const d2 = dx * dx + dy * dy;
            if (d2 > 36 && d2 <= maxD * maxD) {
              const d = Math.sqrt(d2);
              e.x += (dx / d) * pull;
              e.y += (dy / d) * pull;
            }
          }
        }

        if (this.graphicsQuality === 'HIGH' && Math.random() < dt * 6) {
          this.spawnShapeBurst(k.x, k.y, 'BUBBLE', 1, ['#67e8f9', '#818cf8'], 105, 0.78);
        }

        if (k.elapsed >= k.chompTime) {
          k.chomped = true;
          soundEngine.playSlam();
          soundEngine.playHit(true);
          this.addTrauma(0.2);
          this.addShockwave({
            x: k.x,
            y: k.y,
            maxRadius: k.radius * 1.25,
            life: 0.26,
            maxLife: 0.26,
            color: '#22d3ee',
            lineWidth: 8,
          });
          if (this.graphicsQuality !== 'LOW') {
            this.addElemental3dFx('WATER', k.x, k.y, k.radius * 0.64);
          }
          this.spawnElementBurst(k.x, k.y, 'WATER', 10, 260);
          this.spawnShapeBurst(k.x, k.y, 'ROCK', 4, ['#38bdf8', '#0e7490', '#e2e8f0'], 210, 0.95, 1.0, true);

          this.collectNearbyEnemies(k.x, k.y, k.radius + 56, this.keteaCandidates);
          let hitAny = false;
          let fxTagged = 0;

          for (let ci = 0; ci < this.keteaCandidates.length; ci++) {
            const e = this.keteaCandidates[ci];
            if (e.hp <= 0) continue;
            if (dist(k.x, k.y, e.x, e.y) <= k.radius + e.radius) {
              hitAny = true;
              e.soakTimer = Math.max(e.soakTimer, 2.6);
              let hitDmg = k.damage;
              if (!e.isBoss) {
                if (!e.isElite || e.hp <= e.maxHp * (k.rank >= 2 ? 0.75 : 0.55)) {
                  // Non-boss (and weakened elite) enemies are eaten whole!
                  hitDmg = Math.max(k.damage, Math.ceil(e.hp) + 999);
                } else {
                  hitDmg = Math.round(k.damage * 1.85);
                }
              }
              const wasAlive = e.hp > 0;
              const fxEl = fxTagged < 2 ? 'WATER' : undefined;
              fxTagged++;
              this.damageEnemy(e, hitDmg, 0, 0, true, true, undefined, fxEl);
              if (wasAlive && e.hp <= 0) {
                k.swallowedCount++;
              }
            }
          }

          if (k.swallowedCount >= 2) {
            this.addComicCallout(k.x, k.y - 46, `DEVOURED x${k.swallowedCount}!`, '#a5f3fc', '#0e7490', 1.14);
          } else if (k.swallowedCount === 1) {
            this.addComicCallout(k.x, k.y - 42, 'GULP!', '#a5f3fc', '#0891b2', 1.02);
          } else if (hitAny) {
            this.addComicCallout(k.x, k.y - 42, 'CHOMP!', '#bae6fd', '#0284c7', 1.0);
          }
        }
      }

      if (k.elapsed >= k.duration) {
        this.keteaEruptions.splice(i, 1);
      }
    }
  }

  private updatePoseidonTentacles(dt: number): void {
    const p = this.player;
    for (let i = this.poseidonTentacles.length - 1; i >= 0; i--) {
      const s = this.poseidonTentacles[i];
      s.elapsed += dt;
      if (s.elapsed < 0) continue;

      if (!s.hitApplied) {
        if (s.targetEnemyId !== null && s.elapsed < s.hitTime * 0.92) {
          const target = this.enemyById.get(s.targetEnemyId);
          if (target && target.hp > 0) {
            s.targetX = target.x;
            s.targetY = target.y;
          }
        }

        if (s.elapsed >= s.hitTime) {
          s.hitApplied = true;
          soundEngine.playWhipCrack(true);
          this.addShockwave({
            x: s.targetX,
            y: s.targetY,
            maxRadius: s.radius * 1.12,
            life: 0.2,
            maxLife: 0.2,
            color: '#22d3ee',
            lineWidth: 5,
          });
          if (this.graphicsQuality !== 'LOW') {
            this.spawnElementBurst(s.targetX, s.targetY, 'WATER', 7, 210);
          }

          this.collectNearbyEnemies(s.targetX, s.targetY, s.radius + 54, this.poseidonTentacleCandidates);
          const healThreshold = s.rank >= 2 ? 10 : 18;
          let fxTagged = 0;

          for (let ci = 0; ci < this.poseidonTentacleCandidates.length; ci++) {
            const e = this.poseidonTentacleCandidates[ci];
            if (e.hp <= 0) continue;
            if (dist(s.targetX, s.targetY, e.x, e.y) <= s.radius + e.radius) {
              e.soakTimer = Math.max(e.soakTimer, 2.2);
              const kAng = Math.atan2(e.y - s.startY, e.x - s.startX);
              const fxEl = fxTagged < 2 ? 'WATER' : undefined;
              fxTagged++;
              this.damageEnemy(
                e,
                s.damage,
                Math.cos(kAng) * 195,
                Math.sin(kAng) * 195,
                true,
                true,
                undefined,
                fxEl
              );
              this.vsBloodWhipHitCounter++;
              if (this.vsBloodWhipHitCounter >= healThreshold) {
                this.vsBloodWhipHitCounter = 0;
                if (p.hp < p.maxHp) {
                  this.healPlayer(1);
                  this.spawnShapeBurst(p.x, p.y, 'HEART', 6, ['#38bdf8', '#22d3ee', '#bae6fd'], 175);
                }
              }
            }
          }
        }
      }

      if (s.elapsed >= s.duration) {
        this.poseidonTentacles.splice(i, 1);
      }
    }
  }

  private updateWeaponDrops(dt: number): void {
    const p = this.player;
    for (let i = this.weaponDrops.length - 1; i >= 0; i--) {
      const wd = this.weaponDrops[i];
      wd.life -= dt;
      wd.bobPhase += dt * 4.2;
      if (wd.life <= 0) {
        this.weaponDrops.splice(i, 1);
        continue;
      }

      const d = dist(p.x, p.y, wd.x, wd.y);
      if (d < 88) {
        const pull = (1 - d / 88) * 300 * dt;
        const ang = Math.atan2(p.y - wd.y, p.x - wd.x);
        wd.x += Math.cos(ang) * pull;
        wd.y += Math.sin(ang) * pull;
      }

      if (d <= p.radius + wd.radius + 8) {
        this.weaponDrops.splice(i, 1);
        this.equippedElement = wd.element;
        const meta = ELEMENTAL_WEAPONS[this.selectedHero][wd.element];
        soundEngine.playPowerUpPickup();
        this.spawnElementBurst(wd.x, wd.y, wd.element, 22, 245);
        this.addShockwave({
          x: wd.x,
          y: wd.y,
          maxRadius: 110,
          life: 0.25,
          maxLife: 0.25,
          color: meta.color,
          lineWidth: 7,
        });
        this.addComicCallout(wd.x, wd.y - 26, `${wd.element}!`, meta.glowColor, meta.accentColor, 1.05);
        this.addFloatingText(p.x, p.y - 38, meta.name.toUpperCase(), meta.color, 1.1);
        this.emitHudSnapshot();
      }
    }
  }

  private spawnXpGem(x: number, y: number, value: number, tier: XpGemPickup['tier']): void {
    const gx = clamp(x + (Math.random() - 0.5) * 18, 95, ARENA_W - 95);
    const gy = clamp(y + (Math.random() - 0.5) * 18, 95, ARENA_H - 95);
    if (this.xpGems.length >= 140) {
      let closest = this.xpGems[0];
      let bestD = Infinity;
      for (let i = 0; i < this.xpGems.length; i++) {
        const g = this.xpGems[i];
        const d = (g.x - gx) * (g.x - gx) + (g.y - gy) * (g.y - gy);
        if (d < bestD) {
          bestD = d;
          closest = g;
        }
      }
      if (closest) {
        closest.value += value;
        if (closest.value >= 24) closest.tier = 'LARGE';
        else if (closest.value >= 14) closest.tier = 'MEDIUM';
      }
      return;
    }
    this.xpGems.push({
      id: this.nextId++,
      x: gx,
      y: gy,
      value,
      tier,
      magnetized: false,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  private grantXp(amount: number): void {
    const exact = amount * this.stats.xpGainMult + this.xpRemainder;
    const whole = Math.floor(exact);
    this.xpRemainder = exact - whole;
    if (whole > 0) {
      this.runStats.xp += whole;
    }
  }

  private vacuumAllXpGems(): void {
    for (let i = 0; i < this.xpGems.length; i++) {
      this.xpGems[i].magnetized = true;
    }
    this.vsMagnetFlashTimer = 0.55;
  }

  private updateXpGems(dt: number): void {
    const p = this.player;
    const magnetRadius = 135 * this.stats.magnetRadiusMult;
    const magnetR2 = magnetRadius * magnetRadius;
    const collectR = p.radius + 14;
    const collectR2 = collectR * collectR;
    for (let i = this.xpGems.length - 1; i >= 0; i--) {
      const gem = this.xpGems[i];
      gem.bobPhase += dt * 5;
      const dx = p.x - gem.x;
      const dy = p.y - gem.y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= magnetR2) {
        gem.magnetized = true;
      }
      if (gem.magnetized) {
        const d = Math.sqrt(d2);
        const spd = 540 + (d < 140 ? 220 : 0);
        const invD = d > 0.001 ? 1 / d : 0;
        gem.x += dx * invD * spd * dt;
        gem.y += dy * invD * spd * dt;
      }
      if (distSq(p.x, p.y, gem.x, gem.y) <= collectR2) {
        swapRemove(this.xpGems, i);
        this.grantXp(gem.value);
        this.runStats.score += 5;
        this.spawnBurst(p.x, p.y, 3, gem.tier === 'LARGE' ? '#facc15' : '#38bdf8', 95);
        if (this.stats.heraSovereigntyRank > 0 && this.heraGemFlashCooldown <= 0) {
          this.heraGemFlashCooldown = 0.14;
          this.spawnShapeBurst(p.x, p.y, 'STAR', 3, ['#facc15', '#2dd4bf', '#fef08a'], 140, 0.85);
        }
      }
    }
  }

  private updateBossChests(dt: number): void {
    const p = this.player;
    for (let i = this.bossChests.length - 1; i >= 0; i--) {
      const chest = this.bossChests[i];
      chest.bobPhase += dt * 3.8;
      if (dist(p.x, p.y, chest.x, chest.y) <= p.radius + chest.radius + 10) {
        this.bossChests.splice(i, 1);
        this.vacuumAllXpGems();
        this.healPlayer(1);
        if (this.weaponDrops.length < 2) {
          this.spawnWeaponDrop(chest.x + 36, chest.y);
        }
        soundEngine.playWaveClear();
        hapticsEngine.waveClear();
        this.addShockwave({
          x: chest.x,
          y: chest.y,
          maxRadius: 190,
          life: 0.35,
          maxLife: 0.35,
          color: '#facc15',
          lineWidth: 9,
        });
        this.spawnBurst(chest.x, chest.y, 26, '#facc15', 260);
        this.addComicCallout(chest.x, chest.y - 34, 'TOME CHEST!', '#fef08a', '#b45309', 1.25);
        this.emitHudSnapshot();
        this.callbacks.onWaveClear(this.runStats.level, true);
        return;
      }
    }
  }

  private updateOrbitingBlades(dt: number, hasVortex: boolean): void {
    const p = this.player;
    this.swordSpinAngle += dt * (hasVortex ? 7.5 : 5.6);

    // Tick down per-enemy hit cooldowns
    for (const [id, cd] of this.swordHitCooldowns.entries()) {
      if (cd - dt <= 0) this.swordHitCooldowns.delete(id);
      else this.swordHitCooldowns.set(id, cd - dt);
    }

    const vortexCount = hasVortex ? 4 : 0;
    const astralCount = this.stats.phantomBlades;
    const bladeCount = vortexCount + astralCount;
    if (bladeCount <= 0) return;

    const orbitR = hasVortex ? 74 : 68;
    const dmg = Math.round((hasVortex ? 28 : 19) * this.stats.damageMult);

    const bladeSnap = this.borrowEnemySnap();
    try {
      for (let b = 0; b < bladeCount; b++) {
        const ang = this.swordSpinAngle + (Math.PI * 2 * b) / bladeCount;
        const sx = p.x + Math.cos(ang) * orbitR;
        const sy = p.y + Math.sin(ang) * orbitR;
        const isAstral = b >= vortexCount;

        // Slice nearby enemies
        for (const e of bladeSnap) {
          if (e.hp <= 0 || this.swordHitCooldowns.has(e.id)) continue;
          if (dist(sx, sy, e.x, e.y) <= 30 + e.radius) {
            this.swordHitCooldowns.set(e.id, hasVortex ? 0.25 : 0.34);
            const kbAng = Math.atan2(e.y - p.y, e.x - p.x);
            this.damageEnemy(e, dmg, Math.cos(kbAng) * 185, Math.sin(kbAng) * 185, false, false);
            this.spawnBurst(sx, sy, 6, isAstral ? '#fde047' : '#e9d5ff', 170);
          }
        }

        // Automatically parry & deflect enemy projectiles touched by the spinning blades
        for (const proj of this.projectiles) {
          if (!proj.fromPlayer && dist(sx, sy, proj.x, proj.y) <= 26 + proj.radius) {
            proj.fromPlayer = true;
            proj.deflected = true;
            const outAng = Math.atan2(proj.y - p.y, proj.x - p.x);
            const spd = Math.hypot(proj.vx, proj.vy) * 1.6;
            proj.vx = Math.cos(outAng) * spd;
            proj.vy = Math.sin(outAng) * spd;
            proj.snakeBaseAngle = outAng;
            proj.snakeSpeed = spd;
            proj.damage = Math.max(Math.round(proj.damage * this.stats.deflectDamageMult), 32);
            proj.color = isAstral ? '#facc15' : '#c084fc';
            proj.life = proj.maxLife;
            this.runStats.deflects++;
            soundEngine.playDeflect();
            this.spawnBurst(proj.x, proj.y, 10, isAstral ? '#fde047' : '#e9d5ff', 210);
            this.addComicCallout(
              proj.x,
              proj.y - 18,
              'PARRY!',
              isAstral ? '#fef08a' : '#f3e8ff',
              isAstral ? '#d97706' : '#9333ea',
              0.85
            );
            this.onProjectileDeflected(proj.x, proj.y);
          }
        }
      }
    } finally {
      this.releaseEnemySnap();
    }
  }

  private updateAchillesBladestorm(dt: number): void {
    if (this.selectedHero !== 'SWORD' || this.stats.achillesBladestormRank <= 0) {
      this.achillesBladestormTimer = 0;
      return;
    }
    if (this.achillesBladestormTimer <= 0) {
      if (this.achillesBladestormCooldown > 0) {
        this.achillesBladestormCooldown = Math.max(0, this.achillesBladestormCooldown - dt);
      }
      return;
    }

    const p = this.player;
    const rank = this.stats.achillesBladestormRank;
    const el = this.equippedElement;
    const elMeta = el ? ELEMENTAL_WEAPONS.SWORD[el] : null;
    const elDmgMult = el === 'FIRE' ? 1.2 : el === 'ICE' || el === 'WATER' ? 1.12 : 1;
    const elReachMult = el === 'VENOM' ? 1.18 : 1;

    this.achillesBladestormTimer = Math.max(0, this.achillesBladestormTimer - dt);
    const spinSpeed = (rank >= 2 ? 27 : 22) * Math.max(1, this.stats.attackSpeedMult * 0.85);
    this.achillesBladestormSpinAngle += spinSpeed * dt;

    const stormRadius =
      118 * this.stats.attackRangeMult * elReachMult * (rank >= 2 ? 1.25 : 1.0);

    // Emit blade-tip sparks while whirling
    if (this.graphicsQuality !== 'LOW' && Math.random() < dt * 28) {
      const tipAng = this.achillesBladestormSpinAngle;
      const tipR = stormRadius * 0.86;
      const tx = p.x + Math.cos(tipAng) * tipR;
      const ty = p.y + Math.sin(tipAng) * tipR;
      this.spawnShapeBurst(
        tx,
        ty,
        'SPARK',
        2,
        [elMeta ? elMeta.glowColor : '#bae6fd', '#fef08a', '#ffffff'],
        160,
        0.85
      );
    }

    const tickInterval = rank >= 2 ? 0.125 : 0.155;
    this.achillesBladestormTickTimer -= dt;
    while (this.achillesBladestormTickTimer <= 0) {
      this.achillesBladestormTickTimer += tickInterval;
      this.achillesBladestormTickCount++;

      if (this.achillesBladestormTickCount % 2 === 1) {
        soundEngine.playSlash(this.achillesBladestormTickCount % 3);
      }

      if (this.achillesBladestormTickCount % 3 === 1) {
        this.addSlashArc({
          x: p.x,
          y: p.y,
          angle: this.achillesBladestormSpinAngle,
          arc: Math.PI * 1.65,
          radius: stormRadius * 0.96,
          life: 0.2,
          maxLife: 0.2,
          flip: this.achillesBladestormTickCount % 2 === 0,
          color: elMeta ? elMeta.color : this.achillesBladestormTickCount % 2 === 0 ? '#facc15' : '#38bdf8',
          isHeavy: true,
          weaponStyle: 'SWORD',
          element: el ?? undefined,
          is3dFx: true,
        });
      }

      // Rank 2 launches twin outward cyclone crescents every 4th slice
      if (rank >= 2 && this.achillesBladestormTickCount % 4 === 0) {
        const waveDmg = Math.round(22 * this.stats.damageMult * elDmgMult);
        for (const side of [0, Math.PI]) {
          const ang = this.achillesBladestormSpinAngle + side;
          this.addProjectile({
            id: this.nextId++,
            x: p.x + Math.cos(ang) * 26,
            y: p.y + Math.sin(ang) * 26,
            vx: Math.cos(ang) * 620,
            vy: Math.sin(ang) * 620,
            radius: 18,
            damage: waveDmg,
            fromPlayer: true,
            deflected: false,
            life: 0.42,
            maxLife: 0.42,
            color: elMeta ? elMeta.color : '#38bdf8',
            trail: [],
            shape: 'CRESCENT',
            spinAngle: ang,
            hitEnemyIds: [],
            element: el ?? undefined,
          });
        }
      }

      // 360-degree spinning blade parry
      for (const proj of this.projectiles) {
        if (proj.fromPlayer) continue;
        const d = dist(p.x, p.y, proj.x, proj.y);
        if (d <= stormRadius * 1.05 + proj.radius) {
          proj.fromPlayer = true;
          proj.deflected = true;
          const outAng = Math.atan2(proj.y - p.y, proj.x - p.x);
          const speed = Math.hypot(proj.vx, proj.vy) * 1.85;
          proj.vx = Math.cos(outAng) * speed;
          proj.vy = Math.sin(outAng) * speed;
          proj.snakeBaseAngle = outAng;
          proj.snakeSpeed = speed;
          proj.damage = Math.round(proj.damage * this.stats.deflectDamageMult);
          proj.color = '#38bdf8';
          proj.life = proj.maxLife;
          this.runStats.deflects++;
          this.incrementCombo();
          soundEngine.playDeflect();
          hapticsEngine.deflect();
          this.spawnBurst(proj.x, proj.y, 10, '#38bdf8', 200);
          this.addComicCallout(proj.x, proj.y - 24, 'PARRY!', '#38bdf8', '#fef08a', 0.96);
          this.onProjectileDeflected(proj.x, proj.y);
        }
      }

      // 360-degree spinning sword damage
      const spinDmg = Math.round((rank >= 2 ? 27 : 20) * this.stats.damageMult * elDmgMult);
      const snap = this.borrowEnemySnap();
      try {
        for (const e of snap) {
          if (e.hp <= 0) continue;
          const d = dist(p.x, p.y, e.x, e.y);
          if (d <= stormRadius + e.radius) {
            const ang = Math.atan2(e.y - p.y, e.x - p.x);
            this.damageEnemy(
              e,
              spinDmg,
              Math.cos(ang) * 95,
              Math.sin(ang) * 95,
              false,
              false,
              el ?? undefined
            );
          }
        }
      } finally {
        this.releaseEnemySnap();
      }
    }
  }

  private updateAchillesGiantSword(dt: number): void {
    const p = this.player;
    if (this.selectedHero === 'SWORD' && this.stats.achillesTitanCleaveRank > 0) {
      const rank = this.stats.achillesTitanCleaveRank;
      this.achillesGiantSwordTimer -= dt;
      if (this.achillesGiantSwordTimer <= 0) {
        this.achillesGiantSwordTimer = 5.0;
        const reach = (rank >= 2 ? 235 : 190) * Math.max(1, this.stats.attackRangeMult * 0.92);
        const width = rank >= 2 ? 84 : 66;
        const cosA = Math.cos(p.aimAngle);
        const sinA = Math.sin(p.aimAngle);
        const hiltX = clamp(p.x + cosA * 24, 60, ARENA_W - 60);
        const hiltY = clamp(p.y + sinA * 24, 60, ARENA_H - 60);
        const impactX = hiltX + cosA * (reach * 0.56);
        const impactY = hiltY + sinA * (reach * 0.56);
        const el = this.equippedElement;
        const elDmgMult = el === 'FIRE' ? 1.2 : el === 'ICE' || el === 'WATER' ? 1.12 : 1;
        const dmg = Math.round((rank >= 2 ? 205 : 140) * this.stats.damageMult * elDmgMult);

        if (this.giantSwordChops.length >= 4) {
          this.giantSwordChops.shift();
        }
        this.giantSwordChops.push({
          id: this.nextId++,
          x: impactX,
          y: impactY,
          hiltX,
          hiltY,
          angle: p.aimAngle,
          reach,
          width,
          elapsed: 0,
          duration: 0.94,
          chopTime: 0.25,
          chopped: false,
          damage: dmg,
          rank,
        });
        soundEngine.playSlash(2);
      }
    }

    for (let i = this.giantSwordChops.length - 1; i >= 0; i--) {
      const c = this.giantSwordChops[i];
      c.elapsed += dt;

      if (!c.chopped && c.elapsed >= c.chopTime) {
        c.chopped = true;
        soundEngine.playSlam();
        soundEngine.playHit(true);
        hapticsEngine.slam();
        this.addTrauma(0.32);
        this.hitstopTimer = Math.max(this.hitstopTimer, 0.03);

        const cosA = Math.cos(c.angle);
        const sinA = Math.sin(c.angle);
        const ax = c.hiltX + cosA * 18;
        const ay = c.hiltY + sinA * 18;
        const bx = c.hiltX + cosA * c.reach;
        const by = c.hiltY + sinA * c.reach;
        const segDx = bx - ax;
        const segDy = by - ay;
        const segLenSq = Math.max(1, segDx * segDx + segDy * segDy);

        this.addShockwave({
          x: c.x,
          y: c.y,
          maxRadius: c.reach * 0.76,
          life: 0.28,
          maxLife: 0.28,
          color: c.rank >= 2 ? '#fb923c' : '#facc15',
          lineWidth: 10,
        });
        this.addFloorScorch(c.x, c.y, c.width * 0.85, 0.55);
        this.spawnShapeBurst(c.x, c.y, 'SPARK', 8, ['#fef08a', '#facc15', '#ffffff'], 270, 0.95, 1.1, true);
        if (this.graphicsQuality !== 'LOW') {
          this.addElemental3dFx('EARTH', c.x, c.y, Math.min(52, c.width * 0.72));
        }

        // Shatter incoming enemy projectiles inside the giant cleave zone
        for (let pi = this.projectiles.length - 1; pi >= 0; pi--) {
          const pr = this.projectiles[pi];
          if (pr.fromPlayer) continue;
          const projT = clamp(((pr.x - ax) * segDx + (pr.y - ay) * segDy) / segLenSq, 0, 1);
          const cx = ax + segDx * projT;
          const cy = ay + segDy * projT;
          if (dist(pr.x, pr.y, cx, cy) <= c.width + pr.radius) {
            this.spawnShapeBurst(pr.x, pr.y, 'SPARK', 4, ['#fef08a', '#facc15'], 170, 0.8);
            swapRemove(this.projectiles, pi);
          }
        }

        // Cleave enemies in the chop footprint in front of Achilles
        const el = this.equippedElement ?? undefined;
        this.collectNearbyEnemies(c.x, c.y, c.reach * 0.65 + c.width + 48, this.giantSwordCandidates);
        let hitAny = false;
        for (let ci = 0; ci < this.giantSwordCandidates.length; ci++) {
          const e = this.giantSwordCandidates[ci];
          if (e.hp <= 0) continue;
          const projT = clamp(((e.x - ax) * segDx + (e.y - ay) * segDy) / segLenSq, 0, 1);
          const cx = ax + segDx * projT;
          const cy = ay + segDy * projT;
          if (dist(e.x, e.y, cx, cy) <= c.width + e.radius) {
            hitAny = true;
            const kbAng = Math.atan2(e.y - c.hiltY, e.x - c.hiltX);
            this.damageEnemy(e, c.damage, Math.cos(kbAng) * 320, Math.sin(kbAng) * 320, true, true, el);
            if (!e.isBoss && e.hp > 0 && e.state !== 'STAGGERED') {
              e.state = 'STAGGERED';
              e.stateTimer = Math.max(e.stateTimer, 0.5);
              e.telegraphKind = 'NONE';
            }
          }
        }

        if (c.rank >= 2) {
          // Rank 2 launches a seismic golden crescent shockwave forward from the chop!
          this.addProjectile({
            id: this.nextId++,
            x: bx,
            y: by,
            vx: cosA * 680,
            vy: sinA * 680,
            radius: 26,
            damage: Math.round(c.damage * 0.45),
            fromPlayer: true,
            deflected: false,
            life: 0.48,
            maxLife: 0.48,
            color: '#fb923c',
            trail: [],
            shape: 'CRESCENT',
            spinAngle: c.angle,
            hitEnemyIds: [],
            element: el,
            is3dFx: true,
          });
        }

        if (hitAny) {
          this.addComicCallout(
            c.x,
            c.y - 44,
            c.rank >= 2 ? 'TITAN CLEAVE!' : 'CHOP!',
            '#fef08a',
            c.rank >= 2 ? '#ea580c' : '#d97706',
            1.15
          );
        }
      }

      if (c.elapsed >= c.duration) {
        this.giantSwordChops.splice(i, 1);
      }
    }
  }

  private updatePhalanxShields(dt: number): void {
    const p = this.player;
    const rank = this.stats.aegisPhalanxRank;
    if (rank <= 0) return;

    this.phalanxCycleTimer -= dt;
    if (this.phalanxCycleTimer <= 0) {
      this.phalanxCycleTimer = 10.0;
      this.phalanxShieldTimer = 3.0;
      this.phalanxHitCooldowns.clear();
      soundEngine.playShieldClang();
      this.addShockwave({
        x: p.x,
        y: p.y,
        maxRadius: 96,
        life: 0.3,
        maxLife: 0.3,
        color: '#38bdf8',
        lineWidth: 8,
      });
      this.spawnBurst(p.x, p.y, 16, '#38bdf8', 210);
      this.addComicCallout(p.x, p.y - 42, 'PHALANX!', '#e0f2fe', '#0284c7', 1.0);
    }

    if (this.phalanxShieldTimer <= 0) return;
    this.phalanxShieldTimer = Math.max(0, this.phalanxShieldTimer - dt);
    this.phalanxSpinAngle -= dt * 4.4;

    for (const [id, cd] of this.phalanxHitCooldowns.entries()) {
      if (cd - dt <= 0) this.phalanxHitCooldowns.delete(id);
      else this.phalanxHitCooldowns.set(id, cd - dt);
    }

    const shieldCount = 1 + rank * 2; // 3 at Rank 1, 5 at Rank 2
    const orbitR = 54;
    const bashDmg = Math.round(18 * rank * this.stats.damageMult);

    const phalanxSnap = this.borrowEnemySnap();
    try {
      for (let s = 0; s < shieldCount; s++) {
        const ang = this.phalanxSpinAngle + (Math.PI * 2 * s) / shieldCount;
        const sx = p.x + Math.cos(ang) * orbitR;
        const sy = p.y + Math.sin(ang) * orbitR;

        // Bash & knock back nearby enemies
        for (const e of phalanxSnap) {
          if (e.hp <= 0 || this.phalanxHitCooldowns.has(e.id)) continue;
          if (dist(sx, sy, e.x, e.y) <= 22 + e.radius) {
            this.phalanxHitCooldowns.set(e.id, 0.42);
            const kbAng = Math.atan2(e.y - p.y, e.x - p.x);
            this.damageEnemy(e, bashDmg, Math.cos(kbAng) * 290, Math.sin(kbAng) * 290, false, true);
            soundEngine.playShieldClang();
            this.spawnBurst(sx, sy, 8, '#facc15', 180);
          }
        }

        // Block & deflect enemy projectiles
        for (const proj of this.projectiles) {
          if (!proj.fromPlayer && dist(sx, sy, proj.x, proj.y) <= 24 + proj.radius) {
            proj.fromPlayer = true;
            proj.deflected = true;
            const outAng = Math.atan2(proj.y - p.y, proj.x - p.x);
            const spd = Math.hypot(proj.vx, proj.vy) * 1.7;
            proj.vx = Math.cos(outAng) * spd;
            proj.vy = Math.sin(outAng) * spd;
            proj.snakeBaseAngle = outAng;
            proj.snakeSpeed = spd;
            proj.damage = Math.max(Math.round(proj.damage * this.stats.deflectDamageMult), 32);
            proj.color = '#38bdf8';
            proj.life = proj.maxLife;
            this.runStats.deflects++;
            soundEngine.playDeflect();
            this.spawnBurst(proj.x, proj.y, 10, '#38bdf8', 210);
            this.addComicCallout(proj.x, proj.y - 18, 'PARRY!', '#e0f2fe', '#0284c7', 0.85);
            this.onProjectileDeflected(proj.x, proj.y);
          }
        }
      }
    } finally {
      this.releaseEnemySnap();
    }
  }

  private updateHazards(dt: number): void {
    const p = this.player;
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.timer -= dt;
      if (h.kind === 'METEOR') {
        if (h.timer <= 0 && !h.triggered) {
          h.triggered = true;
          soundEngine.playSlam();
          this.addTrauma(0.28);
          this.addShockwave({
            x: h.x,
            y: h.y,
            maxRadius: h.radius,
            life: 0.28,
            maxLife: 0.28,
            color: '#ef4444',
            lineWidth: 8,
          });
          this.spawnBurst(h.x, h.y, 20, '#f97316', 250);
          this.addFloorScorch(h.x, h.y, h.radius * 0.55, 0.38);
          if (dist(h.x, h.y, p.x, p.y) <= h.radius + p.radius - 6) {
            this.damagePlayer(h.damage, h.x, h.y);
          }
          this.hazards.splice(i, 1);
        }
      } else if (h.kind === 'ALLIED_METEOR') {
        if (h.timer <= 0 && !h.triggered) {
          h.triggered = true;
          soundEngine.playSlam();
          this.addTrauma(0.32);
          this.addShockwave({
            x: h.x,
            y: h.y,
            maxRadius: h.radius,
            life: 0.34,
            maxLife: 0.34,
            color: '#facc15',
            lineWidth: 10,
          });
          this.addShockwave({
            x: h.x,
            y: h.y,
            maxRadius: h.radius * 0.6,
            life: 0.22,
            maxLife: 0.22,
            color: '#f97316',
            lineWidth: 6,
          });
          this.spawnElementBurst(h.x, h.y, 'FIRE', 22, 290);
          this.addElemental3dFx('EARTH', h.x, h.y, 52);
          this.spawnShapeBurst(h.x, h.y, 'ROCK', 12, ['#78716c', '#a8a29e', '#ea580c'], 265, 1.15, 1.15, true);
          this.spawnShapeBurst(h.x, h.y, 'SPARK', 12, ['#fef08a', '#f97316', '#ffffff'], 310, 1, 1, true);
          this.addElementalFx({
            kind: 'EARTH_CRACK',
            x: h.x,
            y: h.y,
            angle: Math.random() * Math.PI * 2,
            radius: h.radius * 0.88,
            life: 0.7,
            maxLife: 0.7,
            color: '#f97316',
          });
          this.addFloorScorch(h.x, h.y, h.radius * 0.58, 0.44);
          this.addComicCallout(h.x, h.y - 28, 'SMASH!', '#fef08a', '#ea580c', 1.05);
          const snap = this.borrowEnemySnap();
          try {
            for (const e of snap) {
              if (e.hp <= 0) continue;
              if (dist(h.x, h.y, e.x, e.y) <= h.radius + e.radius) {
                e.burnTimer = Math.max(e.burnTimer, 2.2);
                const kbAng = Math.atan2(e.y - h.y, e.x - h.x);
                this.damageEnemy(
                  e,
                  h.damage,
                  Math.cos(kbAng) * 260,
                  Math.sin(kbAng) * 260,
                  true,
                  true
                );
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
          this.hazards.splice(i, 1);
        }
      } else if (h.kind === 'STARFALL') {
        if (h.timer <= 0 && !h.triggered) {
          h.triggered = true;
          soundEngine.playChainLightning();
          this.addTrauma(0.24);
          this.addShockwave({
            x: h.x,
            y: h.y,
            maxRadius: h.radius,
            life: 0.32,
            maxLife: 0.32,
            color: '#facc15',
            lineWidth: 8,
          });
          this.addShockwave({
            x: h.x,
            y: h.y,
            maxRadius: h.radius * 0.58,
            life: 0.2,
            maxLife: 0.2,
            color: '#38bdf8',
            lineWidth: 5,
          });
          this.addElemental3dFx('STARFALL', h.x, h.y, 48);
          this.spawnShapeBurst(h.x, h.y, 'STAR', 14, ['#fef08a', '#facc15', '#38bdf8'], 270, 1.15, 1.15, true);
          this.spawnShapeBurst(h.x, h.y, 'SPARK', 10, ['#ffffff', '#bae6fd'], 250, 1, 1, true);
          this.addFloorScorch(h.x, h.y, h.radius * 0.44, 0.3);
          if (h.tickTimer === 1) {
            this.addComicCallout(h.x, h.y - 28, 'STARFALL!', '#fef9c3', '#f59e0b', 0.95);
          }
          const snap = this.borrowEnemySnap();
          try {
            for (const e of snap) {
              if (e.hp <= 0) continue;
              if (dist(h.x, h.y, e.x, e.y) <= h.radius + e.radius) {
                const kbAng = Math.atan2(e.y - h.y, e.x - h.x);
                this.damageEnemy(
                  e,
                  h.damage,
                  Math.cos(kbAng) * 200,
                  Math.sin(kbAng) * 200,
                  true,
                  true
                );
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
          this.hazards.splice(i, 1);
        }
      } else if (h.kind === 'EMBER_POOL') {
        h.tickTimer -= dt;
        if (h.tickTimer <= 0) {
          h.tickTimer = 0.35;
          if (Math.random() < 0.45) {
            const ang = Math.random() * Math.PI * 2;
            const r = Math.random() * h.radius * 0.72;
            this.spawnShapeBurst(
              h.x + Math.cos(ang) * r,
              h.y + Math.sin(ang) * r,
              'FLAME',
              2,
              ['#fb923c', '#facc15', '#ef4444'],
              80,
              0.9,
              1,
              true
            );
          }
          const snap = this.borrowEnemySnap();
          try {
            for (const e of snap) {
              if (e.hp <= 0) continue;
              if (dist(h.x, h.y, e.x, e.y) <= h.radius + e.radius) {
                e.burnTimer = Math.max(e.burnTimer, 1.4);
                this.damageEnemy(e, Math.round(h.damage), 0, 0, false, true);
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
        }
        if (h.timer <= 0) {
          this.hazards.splice(i, 1);
        }
      } else if (h.kind === 'SPIDER_WEB') {
        if (
          !p.isDashing &&
          this.achillesLeapTimer <= 0 &&
          this.activePowerUp?.kind !== 'AEGIS_WARD' &&
          dist(h.x, h.y, p.x, p.y) <= h.radius + p.radius * 0.5
        ) {
          this.playerWebTimer = Math.max(this.playerWebTimer, 0.25);
        }
        if (h.timer <= 0) {
          this.hazards.splice(i, 1);
        }
      } else if (h.kind === 'STYX_POOL') {
        h.tickTimer -= dt;
        if (h.tickTimer <= 0) {
          h.tickTimer = 0.38;
          if (Math.random() < 0.45) {
            const ang = Math.random() * Math.PI * 2;
            const r = Math.random() * h.radius * 0.72;
            this.spawnShapeBurst(
              h.x + Math.cos(ang) * r,
              h.y + Math.sin(ang) * r,
              'BUBBLE',
              2,
              ['#67e8f9', '#bae6fd', '#ffffff'],
              75,
              0.85,
              1,
              true
            );
          }
          const snap = this.borrowEnemySnap();
          try {
            for (const e of snap) {
              if (e.hp <= 0) continue;
              if (dist(h.x, h.y, e.x, e.y) <= h.radius + e.radius) {
                e.chillTimer = Math.max(e.chillTimer, 1.5);
                this.damageEnemy(e, Math.round(h.damage), 0, 0, false, true, undefined, 'WATER');
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
        }
        if (h.timer <= 0) {
          this.hazards.splice(i, 1);
        }
      } else if (h.kind === 'VORTEX_GALE') {
        const nearest = this.findNearestEnemy(h.x, h.y, 480, false).enemy;
        if (nearest) {
          const ang = Math.atan2(nearest.y - h.y, nearest.x - h.x);
          h.x = clamp(h.x + Math.cos(ang) * 155 * dt, 90, ARENA_W - 90);
          h.y = clamp(h.y + Math.sin(ang) * 155 * dt, 90, ARENA_H - 90);
        }
        const pullR = h.radius * 1.65;
        this.collectNearbyEnemies(h.x, h.y, pullR + 40, this.scratchEnemies2);
        for (let ei = 0; ei < this.scratchEnemies2.length; ei++) {
          const e = this.scratchEnemies2[ei];
          if (e.hp <= 0) continue;
          const d = dist(h.x, h.y, e.x, e.y);
          if (d > 14 && d <= pullR + e.radius) {
            const pAng = Math.atan2(h.y - e.y, h.x - e.x);
            const pullMult = e.isBoss ? 0.25 : 1;
            e.x += Math.cos(pAng) * 195 * pullMult * dt;
            e.y += Math.sin(pAng) * 195 * pullMult * dt;
          }
        }
        h.tickTimer -= dt;
        if (h.tickTimer <= 0) {
          h.tickTimer = 0.25;
          if (Math.random() < 0.5) {
            this.spawnShapeBurst(h.x, h.y, 'GUST', 2, ['#a7f3d0', '#e0f2fe', '#ffffff'], 115, 0.8, 1, true);
          }
          const snap = this.borrowEnemySnap();
          try {
            for (const e of snap) {
              if (e.hp <= 0) continue;
              if (dist(h.x, h.y, e.x, e.y) <= h.radius + e.radius) {
                this.damageEnemy(e, Math.round(h.damage), 0, 0, false, true);
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
        }
        if (h.timer <= 0) {
          this.hazards.splice(i, 1);
        }
      } else if (h.kind === 'OWL_BLAST') {
        if (h.timer <= 0 && !h.triggered) {
          h.triggered = true;
          soundEngine.playSlam();
          this.addShockwave({
            x: h.x,
            y: h.y,
            maxRadius: h.radius,
            life: 0.3,
            maxLife: 0.3,
            color: '#38bdf8',
            lineWidth: 8,
          });
          this.spawnShapeBurst(h.x, h.y, 'STAR', 10, ['#fde047', '#38bdf8', '#a855f7'], 240, 1.1);
          const snap = this.borrowEnemySnap();
          try {
            for (const e of snap) {
              if (e.hp <= 0) continue;
              if (dist(h.x, h.y, e.x, e.y) <= h.radius + e.radius) {
                const kbAng = Math.atan2(e.y - h.y, e.x - h.x);
                this.damageEnemy(e, Math.round(h.damage), Math.cos(kbAng) * 210, Math.sin(kbAng) * 210, true, true);
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
          this.hazards.splice(i, 1);
        }
      } else if (h.kind === 'BLACK_HOLE') {
        const pullR = h.radius * 2.15;
        this.collectNearbyEnemies(h.x, h.y, pullR + 40, this.scratchEnemies2);
        for (let ei = 0; ei < this.scratchEnemies2.length; ei++) {
          const e = this.scratchEnemies2[ei];
          if (e.hp <= 0) continue;
          const d = dist(h.x, h.y, e.x, e.y);
          if (d > 10 && d <= pullR + e.radius) {
            const pAng = Math.atan2(h.y - e.y, h.x - e.x);
            const pullMult = e.isBoss ? 0.28 : 1;
            e.x += Math.cos(pAng) * 235 * pullMult * dt;
            e.y += Math.sin(pAng) * 235 * pullMult * dt;
          }
        }
        h.tickTimer -= dt;
        if (h.tickTimer <= 0) {
          h.tickTimer = 0.25;
          const snap = this.borrowEnemySnap();
          try {
            for (const e of snap) {
              if (e.hp <= 0) continue;
              if (dist(h.x, h.y, e.x, e.y) <= h.radius + e.radius) {
                this.damageEnemy(e, Math.round(h.damage), 0, 0, false, true);
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
        }
        if (h.timer <= 0 && !h.triggered) {
          h.triggered = true;
          const implosionR = h.radius * 1.45;
          const implosionDmg = Math.round(h.damage * 2.6);
          this.addShockwave({
            x: h.x,
            y: h.y,
            maxRadius: implosionR,
            life: 0.36,
            maxLife: 0.36,
            color: '#a855f7',
            lineWidth: 10,
          });
          this.addElemental3dFx('SOULFIRE', h.x, h.y, 58);
          this.spawnShapeBurst(h.x, h.y, 'STAR', 14, ['#c084fc', '#facc15', '#ffffff'], 280, 1.15, 1.15, true);
          soundEngine.playSlam();
          const snap = this.borrowEnemySnap();
          try {
            for (const e of snap) {
              if (e.hp <= 0) continue;
              if (dist(h.x, h.y, e.x, e.y) <= implosionR + e.radius) {
                const kbAng = Math.atan2(e.y - h.y, e.x - h.x);
                this.damageEnemy(e, implosionDmg, Math.cos(kbAng) * 240, Math.sin(kbAng) * 240, true, true);
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
          this.hazards.splice(i, 1);
        }
      } else if (h.kind === 'ECHO_MIRAGE') {
        const pullR = h.radius * 1.45;
        this.collectNearbyEnemies(h.x, h.y, pullR, this.scratchEnemies2);
        for (let ei = 0; ei < this.scratchEnemies2.length; ei++) {
          const e = this.scratchEnemies2[ei];
          if (e.hp <= 0 || e.isBoss) continue;
          const d = dist(h.x, h.y, e.x, e.y);
          if (d > 14) {
            const pAng = Math.atan2(h.y - e.y, h.x - e.x);
            e.x += Math.cos(pAng) * 115 * dt;
            e.y += Math.sin(pAng) * 115 * dt;
          }
        }
        if (h.timer <= 0 && !h.triggered) {
          h.triggered = true;
          this.addShockwave({
            x: h.x,
            y: h.y,
            maxRadius: h.radius,
            life: 0.28,
            maxLife: 0.28,
            color: '#38bdf8',
            lineWidth: 8,
          });
          this.spawnShapeBurst(h.x, h.y, 'STAR', 10, ['#38bdf8', '#c084fc', '#ffffff'], 240, 1.05);
          soundEngine.playDeflect();
          const snap = this.borrowEnemySnap();
          try {
            for (const e of snap) {
              if (e.hp <= 0) continue;
              if (dist(h.x, h.y, e.x, e.y) <= h.radius + e.radius) {
                const kbAng = Math.atan2(e.y - h.y, e.x - h.x);
                this.damageEnemy(e, Math.round(h.damage), Math.cos(kbAng) * 230, Math.sin(kbAng) * 230, true, true);
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
          this.hazards.splice(i, 1);
        }
      } else if (h.kind === 'ARCANE_RUNE') {
        let tripped = false;
        this.collectNearbyEnemies(h.x, h.y, h.radius + 46, this.scratchEnemies2);
        for (let ei = 0; ei < this.scratchEnemies2.length; ei++) {
          const e = this.scratchEnemies2[ei];
          if (e.hp > 0 && dist(h.x, h.y, e.x, e.y) <= h.radius + e.radius) {
            tripped = true;
            break;
          }
        }
        if (tripped) {
          const blastR = h.radius * 3.1;
          this.addShockwave({
            x: h.x,
            y: h.y,
            maxRadius: blastR,
            life: 0.28,
            maxLife: 0.28,
            color: '#a855f7',
            lineWidth: 8,
          });
          this.addElemental3dFx('SOULFIRE', h.x, h.y, 44);
          this.spawnShapeBurst(h.x, h.y, 'STAR', 12, ['#c084fc', '#facc15', '#ffffff'], 250, 1.05, 1.1, true);
          soundEngine.playSlam();
          const snap = this.borrowEnemySnap();
          try {
            for (const e of snap) {
              if (e.hp <= 0) continue;
              if (dist(h.x, h.y, e.x, e.y) <= blastR + e.radius) {
                const kbAng = Math.atan2(e.y - h.y, e.x - h.x);
                this.damageEnemy(e, Math.round(h.damage), Math.cos(kbAng) * 250, Math.sin(kbAng) * 250, true, true);
              }
            }
          } finally {
            this.releaseEnemySnap();
          }
          this.hazards.splice(i, 1);
        } else if (h.timer <= 0) {
          this.hazards.splice(i, 1);
        }
      }
    }
  }

  private updateEffects(dt: number): void {
    for (const pil of this.pillars) {
      if (pil.hitFlash > 0) pil.hitFlash -= dt;
    }
    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      this.slashArcs[i].life -= dt;
      if (this.slashArcs[i].life <= 0) swapRemove(this.slashArcs, i);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].life -= dt;
      if (this.shockwaves[i].life <= 0) swapRemove(this.shockwaves, i);
    }
    for (let i = this.ghostTrails.length - 1; i >= 0; i--) {
      this.ghostTrails[i].life -= dt;
      if (this.ghostTrails[i].life <= 0) swapRemove(this.ghostTrails, i);
    }
    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      this.lightningArcs[i].life -= dt;
      if (this.lightningArcs[i].life <= 0) swapRemove(this.lightningArcs, i);
    }
    for (let i = this.laserBeams.length - 1; i >= 0; i--) {
      this.laserBeams[i].life -= dt;
      if (this.laserBeams[i].life <= 0) swapRemove(this.laserBeams, i);
    }
    for (let i = this.soulSiphonBeams.length - 1; i >= 0; i--) {
      this.soulSiphonBeams[i].life -= dt;
      if (this.soulSiphonBeams[i].life <= 0) swapRemove(this.soulSiphonBeams, i);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.vy *= Math.exp(-3 * dt);
      ft.life -= dt;
      if (ft.life <= 0) swapRemove(this.floatingTexts, i);
    }
    for (let i = this.comicCallouts.length - 1; i >= 0; i--) {
      const cc = this.comicCallouts[i];
      cc.y += cc.vy * dt;
      cc.vy *= Math.exp(-5 * dt);
      cc.life -= dt;
      if (cc.life <= 0) swapRemove(this.comicCallouts, i);
    }
    for (let i = this.elementalFx.length - 1; i >= 0; i--) {
      this.elementalFx[i].life -= dt;
      if (this.elementalFx[i].life <= 0) swapRemove(this.elementalFx, i);
    }
    for (let i = this.elemental3dFx.length - 1; i >= 0; i--) {
      this.elemental3dFx[i].life -= dt;
      if (this.elemental3dFx[i].life <= 0) swapRemove(this.elemental3dFx, i);
    }
  }

  private updateParticles(dt: number): void {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      const damp = Math.exp(-pt.drag * dt);
      pt.vx *= damp;
      pt.vy *= damp;
      if (pt.is3D) {
        const grav = pt.shape === 'FLAME' || pt.shape === 'BUBBLE' ? 320 : 680;
        pt.vz = (pt.vz ?? 0) - grav * dt;
        pt.z = (pt.z ?? 0) + pt.vz * dt;
        if (pt.z < 0) {
          pt.z = 0;
          pt.vz = Math.abs(pt.vz) * 0.42;
        }
        pt.rot = (pt.rot ?? 0) + (pt.vrot ?? 0) * dt;
      }
      pt.life -= dt;
      if (pt.life <= 0) pt.active = false;
    }
  }

  private borrowEnemySnap(): EnemyEntity[] {
    if (this.enemySnapDepth >= this.enemySnapPool.length) {
      return [...this.enemies];
    }
    const buf = this.enemySnapPool[this.enemySnapDepth++];
    buf.length = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      buf.push(this.enemies[i]);
    }
    return buf;
  }

  private releaseEnemySnap(): void {
    if (this.enemySnapDepth > 0) this.enemySnapDepth--;
  }

  private addShockwave(sw: ShockwaveEffect): void {
    if (this.shockwaves.length >= 22) this.shockwaves.shift();
    this.shockwaves.push(sw);
  }

  private addSlashArc(arc: SlashArcEffect): void {
    if (this.slashArcs.length >= 34) this.slashArcs.shift();
    this.slashArcs.push(arc);
  }

  private addLightningArc(arc: { x1: number; y1: number; x2: number; y2: number; life: number; maxLife: number }): void {
    if (this.lightningArcs.length >= 22) this.lightningArcs.shift();
    this.lightningArcs.push(arc);
  }

  private addLaserBeam(beam: { x1: number; y1: number; x2: number; y2: number; life: number; maxLife: number; color: string }): void {
    if (this.laserBeams.length >= 12) this.laserBeams.shift();
    this.laserBeams.push(beam);
  }

  private addProjectile(proj: ProjectileEntity): void {
    if (!proj.fromPlayer && this.projectiles.length >= 100) {
      const idx = this.projectiles.findIndex((pr) => !pr.fromPlayer);
      if (idx !== -1) this.projectiles.splice(idx, 1);
    } else if (this.projectiles.length >= 130) {
      const idx = this.projectiles.findIndex((pr) => pr.shape !== 'BOOMERANG' && pr.shape !== 'SCYTHE');
      if (idx !== -1) this.projectiles.splice(idx, 1);
    }
    this.projectiles.push(proj);
  }

  private spawnBurst(x: number, y: number, count: number, color: string, speed: number): void {
    if (!this.isInView(x, y, 140)) return;
    const scaledCount =
      this.graphicsQuality === 'LOW'
        ? Math.max(1, Math.round(count * 0.3))
        : this.graphicsQuality === 'MEDIUM'
          ? Math.max(1, Math.round(count * 0.6))
          : count;
    let spawned = 0;
    const total = this.particles.length;
    for (let i = 0; i < total; i++) {
      const idx = (this.particleCursor + i) % total;
      const pt = this.particles[idx];
      if (pt.active) continue;
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * speed;
      pt.active = true;
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(ang) * spd;
      pt.vy = Math.sin(ang) * spd;
      pt.is3D = false;
      pt.z = 0;
      pt.vz = 0;
      pt.rot = 0;
      pt.vrot = 0;
      pt.size = 2.6 + Math.random() * 4.0;
      pt.maxLife = 0.22 + Math.random() * 0.28;
      pt.life = pt.maxLife;
      pt.color = color;
      pt.drag = 4.5 + Math.random() * 3;
      pt.glow = true;
      pt.shape = 'CIRCLE';
      spawned++;
      if (spawned >= scaledCount) {
        this.particleCursor = (idx + 1) % total;
        break;
      }
    }
  }

  private spawnElementBurst(
    x: number,
    y: number,
    element: WeaponElement,
    count: number,
    speed: number,
    dirAngle?: number,
    coneSpread = Math.PI * 2
  ): void {
    if (!this.isInView(x, y, 140)) return;
    const scaledCount =
      this.graphicsQuality === 'LOW'
        ? Math.max(1, Math.round(count * 0.3))
        : this.graphicsQuality === 'MEDIUM'
          ? Math.max(1, Math.round(count * 0.6))
          : count;
    if (count >= 4 && this.graphicsQuality !== 'LOW') {
      this.addElemental3dFx(element, x, y, Math.min(58, 24 + count * 1.4));
    }
    const palette: Record<WeaponElement, { colors: string[]; shape: ParticleShape }> = {
      FIRE: { colors: ['#f97316', '#facc15', '#ef4444'], shape: 'FLAME' },
      WATER: { colors: ['#06b6d4', '#67e8f9', '#bae6fd'], shape: 'DROP' },
      ICE: { colors: ['#38bdf8', '#bae6fd', '#e0f2fe'], shape: 'SHARD' },
      VENOM: { colors: ['#22c55e', '#86efac', '#a3e635'], shape: 'BUBBLE' },
      LIGHTNING: { colors: ['#facc15', '#fef08a', '#ffffff'], shape: 'SPARK' },
    };
    const cfg = palette[element];
    let spawned = 0;
    const total = this.particles.length;
    for (let i = 0; i < total; i++) {
      const idx = (this.particleCursor + i) % total;
      const pt = this.particles[idx];
      if (pt.active) continue;
      const ang =
        dirAngle !== undefined
          ? dirAngle + (Math.random() - 0.5) * coneSpread
          : Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.7) * speed;
      pt.active = true;
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(ang) * spd;
      pt.vy = Math.sin(ang) * spd;
      pt.is3D = true;
      pt.z = 5 + Math.random() * 14;
      pt.vz =
        element === 'FIRE' || element === 'VENOM'
          ? 185 + Math.random() * 195
          : 145 + Math.random() * 185;
      pt.rot = Math.random() * Math.PI * 2;
      pt.vrot = (Math.random() - 0.5) * 14;
      pt.size = 3.2 + Math.random() * 4.3;
      pt.maxLife = (count >= 4 ? 0.28 : 0.22) + Math.random() * 0.28;
      pt.life = pt.maxLife;
      pt.color = cfg.colors[Math.floor(Math.random() * cfg.colors.length)];
      pt.drag = element === 'LIGHTNING' ? 6.2 : 4.0 + Math.random() * 2.4;
      pt.glow = true;
      pt.shape = cfg.shape;
      spawned++;
      if (spawned >= scaledCount) {
        this.particleCursor = (idx + 1) % total;
        break;
      }
    }
  }

  private spawnShapeBurst(
    x: number,
    y: number,
    shape: ParticleShape,
    count: number,
    colors: string[],
    speed: number,
    sizeScale = 1,
    maxLifeScale = 1,
    is3D = false
  ): void {
    if (!this.isInView(x, y, 160)) return;
    let spawned = 0;
    const total = this.particles.length;
    for (let i = 0; i < total; i++) {
      const idx = (this.particleCursor + i) % total;
      const pt = this.particles[idx];
      if (pt.active) continue;
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.7) * speed;
      pt.active = true;
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(ang) * spd;
      pt.vy = Math.sin(ang) * spd;
      pt.is3D = is3D;
      pt.z = is3D ? 4 + Math.random() * 14 : 0;
      pt.vz = is3D ? 150 + Math.random() * 180 : 0;
      pt.rot = is3D ? Math.random() * Math.PI * 2 : 0;
      pt.vrot = is3D ? (Math.random() - 0.5) * 12 : 0;
      pt.size = (3.2 + Math.random() * 4.0) * sizeScale;
      pt.maxLife = (0.26 + Math.random() * 0.28) * maxLifeScale;
      pt.life = pt.maxLife;
      pt.color = colors[Math.floor(Math.random() * colors.length)];
      pt.drag = shape === 'HEART' ? 3.2 : shape === 'SPARK' ? 6.2 : 4.2 + Math.random() * 2.5;
      pt.glow = true;
      pt.shape = shape;
      spawned++;
      if (spawned >= count) {
        this.particleCursor = (idx + 1) % total;
        break;
      }
    }
  }

  private addFloorScorch(x: number, y: number, r: number, alpha: number): void {
    this.floorScorches.push({ x, y, r, alpha });
    if (this.floorScorches.length > 18) {
      this.floorScorches.shift();
    }
  }

  private addElementalFx(fx: ElementalFx): void {
    if (!this.isInView(fx.x, fx.y, fx.radius + 140)) return;
    if (this.elementalFx.length >= 28) {
      this.elementalFx.shift();
    }
    this.elementalFx.push(fx);
  }

  private addElemental3dFx(element: Elemental3dKind, x: number, y: number, radius: number): void {
    if (!this.isInView(x, y, radius + 120)) return;
    for (let i = this.elemental3dFx.length - 1; i >= 0; i--) {
      const existing = this.elemental3dFx[i];
      if (
        existing.element === element &&
        existing.life / Math.max(0.001, existing.maxLife) > 0.85 &&
        dist(existing.x, existing.y, x, y) < 16
      ) {
        existing.radius = Math.max(existing.radius, radius);
        return;
      }
    }
    if (this.elemental3dFx.length >= 34) {
      this.elemental3dFx.shift();
    }
    const maxLife = element === 'LIGHTNING' ? 0.34 : element === 'ICE' || element === 'EARTH' ? 0.52 : 0.44;
    this.elemental3dFx.push({
      element,
      x,
      y,
      radius: Math.max(16, radius),
      life: maxLife,
      maxLife,
      seed: Math.random() * Math.PI * 2,
    });
  }

  private isInView(x: number, y: number, pad = 90): boolean {
    const halfW = this.viewW / 2 / this.camScale + pad;
    const halfH = this.viewH / 2 / this.camScale + pad;
    return (
      x >= this.camX - halfW &&
      x <= this.camX + halfW &&
      y >= this.camY - halfH &&
      y <= this.camY + halfH
    );
  }

  private addFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    scale = 1,
    shadowColor?: string
  ): void {
    if (this.floatingTexts.length >= 36) {
      this.floatingTexts.shift();
    }
    this.floatingTexts.push({
      x,
      y,
      vy: -65,
      text,
      color,
      shadowColor,
      life: 0.7,
      maxLife: 0.7,
      scale,
    });
  }

  private addComicCallout(
    x: number,
    y: number,
    text: string,
    fillColor: string,
    burstColor: string,
    scale = 1
  ): void {
    if (this.comicCallouts.length >= 14) {
      this.comicCallouts.shift();
    }
    this.comicCallouts.push({
      x,
      y,
      vy: -42,
      text,
      fillColor,
      burstColor,
      rotation: (Math.random() - 0.5) * 0.34,
      life: 0.62,
      maxLife: 0.62,
      scale,
      spikes: 9,
    });
  }

  private addTrauma(amount: number): void {
    this.shakeTrauma = Math.min(1, this.shakeTrauma + amount);
  }

  private isOutsideArena(x: number, y: number, r: number): boolean {
    const pad = 42 + r;
    if (x < pad || x > ARENA_W - pad || y < pad || y > ARENA_H - pad) return true;
    const c = this.getArenaConfig().chamfer + 42 + r;
    if (x + y < c) return true;
    if (ARENA_W - x + y < c) return true;
    if (x + (ARENA_H - y) < c) return true;
    if (ARENA_W - x + (ARENA_H - y) < c) return true;
    return false;
  }

  private constrainToArena(ent: { x: number; y: number; radius: number }): boolean {
    let hit = false;
    const pad = 44 + ent.radius;
    if (ent.x < pad) {
      ent.x = pad;
      hit = true;
    }
    if (ent.x > ARENA_W - pad) {
      ent.x = ARENA_W - pad;
      hit = true;
    }
    if (ent.y < pad) {
      ent.y = pad;
      hit = true;
    }
    if (ent.y > ARENA_H - pad) {
      ent.y = ARENA_H - pad;
      hit = true;
    }

    // Chamfered corner planes
    const c = this.getArenaConfig().chamfer + 44 + ent.radius * 1.3;
    if (ent.x + ent.y < c) {
      const diff = (c - (ent.x + ent.y)) * 0.5;
      ent.x += diff;
      ent.y += diff;
      hit = true;
    }
    if (ARENA_W - ent.x + ent.y < c) {
      const diff = (c - (ARENA_W - ent.x + ent.y)) * 0.5;
      ent.x -= diff;
      ent.y += diff;
      hit = true;
    }
    if (ent.x + (ARENA_H - ent.y) < c) {
      const diff = (c - (ent.x + (ARENA_H - ent.y))) * 0.5;
      ent.x += diff;
      ent.y -= diff;
      hit = true;
    }
    if (ARENA_W - ent.x + (ARENA_H - ent.y) < c) {
      const diff = (c - (ARENA_W - ent.x + (ARENA_H - ent.y))) * 0.5;
      ent.x -= diff;
      ent.y -= diff;
      hit = true;
    }

    // Pillar collisions
    for (const pil of this.pillars) {
      if (pil.destroyed) continue;
      const dx = ent.x - pil.x;
      const dy = ent.y - pil.y;
      const d = Math.hypot(dx, dy) || 1;
      const minD = ent.radius + pil.radius;
      if (d < minD) {
        ent.x = pil.x + (dx / d) * minD;
        ent.y = pil.y + (dy / d) * minD;
        hit = true;
      }
    }

    return hit;
  }

  public emitHudSnapshot(): void {
    const bossEntity = this.activeBoss;
    const rechargeDur = this.player.dashRechargeDuration * this.stats.dashCooldownMult;
    const hasHolyShield = this.stats.holyShieldCooldown > 0;
    const holyShieldProgress = !hasHolyShield
      ? 0
      : this.player.holyShieldReady
      ? 1
      : clamp(1 - this.player.holyShieldTimer / this.stats.holyShieldCooldown, 0, 1);
    const reloadProgress = this.player.isReloading
      ? clamp(1 - this.player.reloadTimer / Math.max(0.05, this.player.reloadDuration), 0, 1)
      : 1;

    this.callbacks.onHudUpdate({
      hero: this.selectedHero,
      beastForm: this.selectedHero === 'SHIFTER' ? this.shifterForm : undefined,
      nightMode: this.nightMode,
      arenaId: this.arenaId,
      arenaName: this.getArenaConfig().name,
      equippedElement: this.equippedElement,
      hp: Math.max(0, Math.round(this.player.hp)),
      maxHp: this.player.maxHp,
      soulHearts: this.player.soulHearts,
      holyShieldReady: this.player.holyShieldReady,
      holyShieldProgress,
      hasHolyShield,
      ammo: this.player.ammo,
      maxAmmo: this.player.maxAmmo,
      isReloading: this.player.isReloading,
      reloadProgress,
      dashCharges: this.player.dashCharges,
      maxDashCharges: this.stats.maxDashCharges,
      dashRechargeProgress:
        this.player.dashCharges >= this.stats.maxDashCharges
          ? 1
          : clamp(this.player.dashRechargeTimer / rechargeDur, 0, 1),
      slamCooldown: this.player.slamCooldown,
      slamMaxCooldown: this.player.slamMaxCooldown * this.stats.slamCooldownMult,
      wave: this.runStats.wave,
      level: this.runStats.level,
      xp: this.runStats.xp,
      nextLevelXp: this.runStats.nextLevelXp,
      timeRemaining: this.runStats.timeRemaining,
      nightDuration: this.nightDuration,
      endlessMode: this.endlessMode,
      isBossWave: Boolean(bossEntity),
      enemiesRemaining: this.enemies.length,
      threatLevel: this.currentThreatLevel,
      threatMult: this.currentThreatMult,
      score: this.runStats.score,
      combo: this.comboCount,
      comboTimerProgress: this.comboCount > 0 ? clamp(this.comboTimer / this.getComboMaxTime(), 0, 1) : 0,
      boss: bossEntity
        ? {
            name: bossEntity.name,
            title: bossEntity.title,
            hp: Math.max(0, Math.ceil(bossEntity.hp)),
            maxHp: bossEntity.maxHp,
            phase: bossEntity.phase,
          }
        : null,
      relics: { ...this.relics },
      waveBanner: this.waveBanner,
      storedPowerUp: this.storedPowerUp,
      activePowerUp: this.activePowerUp ? { ...this.activePowerUp } : null,
      stats: { ...this.runStats },
    });
  }

  private getHalftonePattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
    if (this.halftonePattern) return this.halftonePattern;
    const patCanvas = document.createElement('canvas');
    patCanvas.width = 12;
    patCanvas.height = 12;
    const pctx = patCanvas.getContext('2d');
    if (!pctx) return null;
    pctx.fillStyle = 'rgba(10, 10, 12, 0.22)';
    pctx.beginPath();
    pctx.arc(3, 3, 1.8, 0, Math.PI * 2);
    pctx.arc(9, 9, 1.8, 0, Math.PI * 2);
    pctx.fill();
    this.halftonePattern = ctx.createPattern(patCanvas, 'repeat');
    return this.halftonePattern;
  }

  public render(ctx: CanvasRenderingContext2D, dpr: number): void {
    const w = this.viewW;
    const h = this.viewH;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Inked Comic Gutter Background
    ctx.fillStyle = this.getArenaConfig().gutterBg;
    ctx.fillRect(0, 0, w, h);

    // Camera Shake
    const shake = this.shakeTrauma * this.shakeTrauma;
    const shakeX = (Math.random() * 2 - 1) * 16 * shake;
    const shakeY = (Math.random() * 2 - 1) * 16 * shake;

    ctx.save();
    ctx.translate(w / 2 + shakeX, h / 2 + shakeY);
    ctx.scale(this.camScale, this.camScale);
    ctx.translate(-this.camX, -this.camY);

    this.drawArenaFloor(ctx);
    this.drawElementalFx(ctx, 'FLOOR');
    this.drawHazards(ctx);
    this.drawKeteaRifts(ctx);
    this.drawGiantSwordFloors(ctx);
    this.drawTelegraphs(ctx);
    this.drawPillars(ctx);
    this.drawXpGems(ctx);
    this.drawBossChests(ctx);
    this.drawPowerUps(ctx);
    this.drawWeaponDrops(ctx);
    if (this.graphicsQuality !== 'LOW') {
      this.drawGhostTrails(ctx);
    }
    this.drawPetLizards(ctx);
    this.drawPetCyclopses(ctx);
    this.drawSummonedFamiliars(ctx);
    this.drawPlayer(ctx);
    this.drawEnemies(ctx);
    this.drawKeteaMonsters(ctx);
    this.drawGiantSwordChops(ctx);
    this.drawPoseidonTentacles(ctx);
    if (this.hadesVictoryActive) {
      this.drawHadesArrival(ctx);
    }
    this.drawBabyDragons(ctx);
    this.drawPetZeuses(ctx);
    this.drawProjectiles(ctx);
    this.drawSlashArcs(ctx);
    this.drawLightningArcs(ctx);
    this.drawLaserBeams(ctx);
    this.drawSoulSiphonBeams(ctx);
    this.drawShockwaves(ctx);
    if (this.graphicsQuality !== 'LOW') {
      this.drawElementalFx(ctx, 'AIR');
      this.drawElemental3dFx(ctx);
    }
    this.drawParticles(ctx);

    ctx.restore();

    // Midnight Torchlight Vision Veil (half-res cached offscreen mask)
    this.drawNightVeil(ctx, w, h, shakeX, shakeY);

    // Crisp Callouts, Damage Numbers & Aim Reticle above the darkness veil
    ctx.save();
    ctx.translate(w / 2 + shakeX, h / 2 + shakeY);
    ctx.scale(this.camScale, this.camScale);
    ctx.translate(-this.camX, -this.camY);
    if (this.hadesVictoryActive) {
      this.drawHadesVictoryBubble(ctx);
    }
    this.drawFloatingTexts(ctx);
    this.drawComicCallouts(ctx);
    this.drawAimReticle(ctx);
    ctx.restore();

    // Screen-space Comic Book Panel Frame & Action Speed Lines
    this.drawComicPanelFrame(ctx, w, h, shake);

    ctx.restore();
  }

  private drawComicPanelFrame(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    shake: number
  ): void {
    // Action speed lines around border during impacts or dashes (High quality only)
    const intensity = Math.max(shake * 1.4, this.player.isDashing ? 0.55 : 0);
    if (this.graphicsQuality === 'HIGH' && intensity > 0.08) {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      const count = 28;
      ctx.strokeStyle = `rgba(250, 243, 224, ${Math.min(0.45, intensity * 0.5)})`;
      ctx.lineWidth = 2.5;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + Math.sin(this.time * 18 + i) * 0.04;
        const inner = Math.min(w, h) * (0.42 - intensity * 0.06);
        const outer = Math.max(w, h) * 0.78;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Thick Comic Panel Ink Border
    ctx.strokeStyle = '#0a0a0c';
    ctx.lineWidth = 14;
    ctx.strokeRect(0, 0, w, h);

    // Subtle Newsprint Inner Hairline
    ctx.strokeStyle = 'rgba(250, 243, 224, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, w - 16, h - 16);
  }

  private traceArenaOctagon(ctx: CanvasRenderingContext2D, inset: number): void {
    const c = this.getArenaConfig().chamfer + inset * 0.42;
    const x0 = inset;
    const y0 = inset;
    const x1 = ARENA_W - inset;
    const y1 = ARENA_H - inset;

    ctx.beginPath();
    ctx.moveTo(x0 + c, y0);
    ctx.lineTo(x1 - c, y0);
    ctx.lineTo(x1, y0 + c);
    ctx.lineTo(x1, y1 - c);
    ctx.lineTo(x1 - c, y1);
    ctx.lineTo(x0 + c, y1);
    ctx.lineTo(x0, y1 - c);
    ctx.lineTo(x0, y0 + c);
    ctx.closePath();
  }

  private getArenaFloorCache(): HTMLCanvasElement | null {
    if (this.floorCacheCanvas) return this.floorCacheCanvas;
    if (typeof document === 'undefined') return null;

    const cfg = this.getArenaConfig();
    const cache = document.createElement('canvas');
    cache.width = ARENA_W;
    cache.height = ARENA_H;
    const cctx = cache.getContext('2d');
    if (!cctx) return null;

    // Outer wall with bold comic ink outline
    this.traceArenaOctagon(cctx, 18);
    cctx.fillStyle = cfg.wallBg;
    cctx.fill();
    cctx.lineWidth = 14;
    cctx.strokeStyle = '#0a0a0c';
    cctx.stroke();

    // Inner playable pit floor
    cctx.save();
    this.traceArenaOctagon(cctx, 40);
    cctx.clip();

    // Cel-shaded comic base
    cctx.fillStyle = cfg.floorBase;
    cctx.fillRect(0, 0, ARENA_W, ARENA_H);

    // Hard two-tone cel center spotlight
    cctx.fillStyle = cfg.floorCenter;
    cctx.beginPath();
    cctx.ellipse(ARENA_W / 2, ARENA_H / 2, 770, 484, 0, 0, Math.PI * 2);
    cctx.fill();

    // Ben-Day halftone pattern overlay across floor
    const pat = this.getHalftonePattern(cctx);
    if (pat) {
      cctx.fillStyle = pat;
      cctx.fillRect(0, 0, ARENA_W, ARENA_H);
    }

    const cx = ARENA_W / 2;
    const cy = ARENA_H / 2;

    if (cfg.id === 'OLYMPUS_SANCTUM') {
      // Diagonal celestial marble diamond grid
      cctx.strokeStyle = cfg.gridColor;
      cctx.lineWidth = 2.2;
      const step = 110;
      for (let d = -ARENA_H; d < ARENA_W + ARENA_H; d += step) {
        cctx.beginPath();
        cctx.moveTo(d, 0);
        cctx.lineTo(d + ARENA_H, ARENA_H);
        cctx.stroke();

        cctx.beginPath();
        cctx.moveTo(d, ARENA_H);
        cctx.lineTo(d + ARENA_H, 0);
        cctx.stroke();
      }

      // Radiant Olympus 8-point starburst rays at center
      cctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      cctx.lineWidth = 3;
      for (let r = 0; r < 8; r++) {
        const ang = (Math.PI * 2 * r) / 8;
        cctx.beginPath();
        cctx.moveTo(cx + Math.cos(ang) * 90, cy + Math.sin(ang) * 90);
        cctx.lineTo(cx + Math.cos(ang) * 484, cy + Math.sin(ang) * 484);
        cctx.stroke();
      }
    } else if (cfg.id === 'STYX_FORGE') {
      // Staggered volcanic basalt brick tiles
      cctx.strokeStyle = cfg.gridColor;
      cctx.lineWidth = 2.8;
      const rowH = 72;
      const brickW = 110;
      for (let row = 0; row * rowH < ARENA_H; row++) {
        const y = row * rowH;
        cctx.beginPath();
        cctx.moveTo(0, y);
        cctx.lineTo(ARENA_W, y);
        cctx.stroke();
        const offset = (row % 2) * (brickW / 2);
        for (let x = offset; x < ARENA_W; x += brickW) {
          cctx.beginPath();
          cctx.moveTo(x, y);
          cctx.lineTo(x, y + rowH);
          cctx.stroke();
        }
      }

      // Glowing magma fissures radiating across the crucible floor
      cctx.strokeStyle = 'rgba(249, 115, 22, 0.34)';
      cctx.lineWidth = 5;
      cctx.lineCap = 'round';
      for (let v = 0; v < 6; v++) {
        const ang = (Math.PI * 2 * v) / 6 + 0.3;
        cctx.beginPath();
        cctx.moveTo(cx + Math.cos(ang) * 140, cy + Math.sin(ang) * 140);
        cctx.lineTo(cx + Math.cos(ang + 0.08) * 320, cy + Math.sin(ang + 0.08) * 320);
        cctx.lineTo(cx + Math.cos(ang - 0.05) * 560, cy + Math.sin(ang - 0.05) * 470);
        cctx.stroke();
      }
    } else {
      // Inked flagstone square grid
      cctx.strokeStyle = cfg.gridColor;
      cctx.lineWidth = 2.5;
      const tile = 80;
      for (let x = 40; x < ARENA_W; x += tile) {
        cctx.beginPath();
        cctx.moveTo(x, 0);
        cctx.lineTo(x, ARENA_H);
        cctx.stroke();
      }
      for (let y = 40; y < ARENA_H; y += tile) {
        cctx.beginPath();
        cctx.moveTo(0, y);
        cctx.lineTo(ARENA_W, y);
        cctx.stroke();
      }
    }

    // Concentric inked arena medallion rings
    cctx.strokeStyle = cfg.ringColor;
    cctx.lineWidth = 4;
    cctx.beginPath();
    cctx.arc(cx, cy, 200, 0, Math.PI * 2);
    cctx.stroke();

    cctx.strokeStyle = 'rgba(10, 10, 12, 0.5)';
    cctx.lineWidth = 2;
    cctx.beginPath();
    cctx.arc(cx, cy, 204, 0, Math.PI * 2);
    cctx.stroke();

    cctx.strokeStyle = cfg.ringColor;
    cctx.lineWidth = 3;
    cctx.setLineDash([16, 10]);
    cctx.beginPath();
    cctx.arc(cx, cy, 430, 0, Math.PI * 2);
    cctx.stroke();
    cctx.setLineDash([]);

    cctx.restore();

    // Bold black ink inner pit border + themed trim
    this.traceArenaOctagon(cctx, 40);
    cctx.lineWidth = 6;
    cctx.strokeStyle = '#0a0a0c';
    cctx.stroke();

    this.traceArenaOctagon(cctx, 44);
    cctx.lineWidth = 2.5;
    cctx.strokeStyle = cfg.trimColor;
    cctx.stroke();

    this.floorCacheCanvas = cache;
    return cache;
  }

  private drawArenaFloor(ctx: CanvasRenderingContext2D): void {
    const cache = this.getArenaFloorCache();
    if (cache) {
      const halfW = this.viewW / 2 / this.camScale + 40;
      const halfH = this.viewH / 2 / this.camScale + 40;
      const sx = Math.max(0, Math.floor(this.camX - halfW));
      const sy = Math.max(0, Math.floor(this.camY - halfH));
      const ex = Math.min(ARENA_W, Math.ceil(this.camX + halfW));
      const ey = Math.min(ARENA_H, Math.ceil(this.camY + halfH));
      const sw = ex - sx;
      const sh = ey - sy;
      if (sw > 0 && sh > 0) {
        ctx.drawImage(cache, sx, sy, sw, sh, sx, sy, sw, sh);
      }
    }

    // Inked scorches from slams & meteors (viewport culled)
    if (this.graphicsQuality !== 'LOW' && this.floorScorches.length > 0) {
      ctx.save();
      this.traceArenaOctagon(ctx, 40);
      ctx.clip();
      for (const sc of this.floorScorches) {
        if (!this.isInView(sc.x, sc.y, sc.r + 12)) continue;
        ctx.fillStyle = `rgba(10, 10, 12, ${sc.alpha * 0.85})`;
        ctx.beginPath();
        ctx.arc(sc.x, sc.y, sc.r * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(10, 10, 12, ${sc.alpha})`;
        ctx.lineWidth = 2;
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI * 2 * k) / 6 + sc.x * 0.01;
          ctx.beginPath();
          ctx.moveTo(sc.x + Math.cos(ang) * sc.r * 0.5, sc.y + Math.sin(ang) * sc.r * 0.5);
          ctx.lineTo(sc.x + Math.cos(ang) * sc.r * 1.05, sc.y + Math.sin(ang) * sc.r * 1.05);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Comic Braziers with hard cel light pools & inked flame tongues (viewport culled)
    const cfg = this.getArenaConfig();
    for (let i = 0; i < ARENA_BRAZIERS.length; i++) {
      const [bx, by] = ARENA_BRAZIERS[i];
      if (!this.isInView(bx, by, 80)) continue;
      const flicker = 0.88 + Math.sin(this.time * 10 + i * 1.7) * 0.12;

      // Hard cel-shaded glow disc
      ctx.fillStyle = cfg.brazierGlow;
      ctx.beginPath();
      ctx.arc(bx, by, 68 * flicker, 0, Math.PI * 2);
      ctx.fill();

      // Inked brazier bowl
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(bx, by, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Comic jagged flame
      ctx.fillStyle = cfg.brazierFlameOuter;
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bx, by, 8.5 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = cfg.brazierFlameInner;
      ctx.beginPath();
      ctx.arc(bx, by - 1, 4.5 * flicker, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawPillars(ctx: CanvasRenderingContext2D): void {
    const cfg = this.getArenaConfig();
    for (const pil of this.pillars) {
      if (pil.destroyed) {
        ctx.fillStyle = '#1e222e';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pil.x, pil.y, pil.radius * 0.68, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        continue;
      }

      // Hard Ink Offset Shadow
      ctx.fillStyle = '#0a0a0c';
      ctx.beginPath();
      ctx.arc(pil.x + 7, pil.y + 9, pil.radius + 1, 0, Math.PI * 2);
      ctx.fill();

      // Pillar Base
      ctx.fillStyle = pil.hitFlash > 0 ? '#ffffff' : cfg.pillarBase;
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(pil.x, pil.y, pil.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cel-shaded Top Cap
      ctx.fillStyle = pil.hitFlash > 0 ? '#ffffff' : cfg.pillarCap;
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pil.x - 2, pil.y - 4, pil.radius * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Themed Accent Ring
      ctx.strokeStyle = cfg.pillarTrim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pil.x - 2, pil.y - 4, pil.radius * 0.48, -Math.PI * 0.9, -Math.PI * 0.15);
      ctx.stroke();

      // Comic Ink Cracks if damaged
      if (pil.hp < pil.maxHp * 0.75) {
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pil.x - 16, pil.y - 12);
        ctx.lineTo(pil.x + 1, pil.y + 3);
        ctx.lineTo(pil.x + 16, pil.y - 6);
        ctx.stroke();
      }
    }
  }

  private drawHazards(ctx: CanvasRenderingContext2D): void {
    for (const h of this.hazards) {
      const safeDur = Math.max(0.001, h.duration);
      const safeRadius = Math.max(1, h.radius);
      if (!this.isInView(h.x, h.y, safeRadius + (h.kind === 'STARFALL' || h.kind === 'ALLIED_METEOR' ? 310 : 40))) continue;
      if (h.kind === 'EMBER_POOL') {
        const alpha = clamp(h.timer / safeDur, 0, 1);
        const pulse = 1 + Math.sin(this.time * 9 + h.id) * 0.04;
        const rx = safeRadius * pulse;
        const ry = rx * 0.72;
        ctx.save();
        ctx.globalAlpha = alpha * 0.42;
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.ellipse(h.x, h.y + 7, rx * 1.04, ry * 1.04, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = alpha * 0.9;
        ctx.fillStyle = '#9a3412';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 3D raised molten crater ring & glowing core
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.ellipse(h.x, h.y - 2, Math.max(0.5, rx * 0.78), Math.max(0.5, ry * 0.76), 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(h.x, h.y - 3, Math.max(0.5, rx * 0.46), Math.max(0.5, ry * 0.44), 0, 0, Math.PI * 2);
        ctx.fill();

        // 3D bubbling magma domes rising off surface with ground shadows
        for (let b = 0; b < 4; b++) {
          const bAng = h.id * 1.7 + b * 1.57 + this.time * 0.9;
          const bDist = safeRadius * (0.34 + (b % 2) * 0.25);
          const bx = h.x + Math.cos(bAng) * bDist;
          const by = h.y + Math.sin(bAng) * bDist * 0.72;
          const bz = 3 + Math.abs(Math.sin(this.time * 5 + b * 1.9)) * 7;
          const br = Math.max(1.5, 3.6 + Math.sin(this.time * 12 + b * 2.3) * 2.1);

          ctx.globalAlpha = alpha * 0.35;
          ctx.fillStyle = '#0a0a0c';
          ctx.beginPath();
          ctx.ellipse(bx, by + 2, br * 0.95, br * 0.46, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = alpha * 0.96;
          ctx.fillStyle = '#ea580c';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(bx, by - bz, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(bx - br * 0.2, by - bz - br * 0.22, Math.max(0.8, br * 0.52), 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(bx, by - bz, br, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      } else if (h.kind === 'METEOR' || h.kind === 'ALLIED_METEOR') {
        const isAllied = h.kind === 'ALLIED_METEOR';
        const progress = 1 - clamp(h.timer / safeDur, 0, 1);
        const rx = safeRadius;
        const ry = safeRadius * 0.68;

        ctx.save();
        ctx.fillStyle = isAllied ? 'rgba(250, 204, 21, 0.22)' : 'rgba(239, 68, 68, 0.22)';
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.strokeStyle = isAllied ? '#f59e0b' : '#ef4444';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = isAllied ? 'rgba(249, 115, 22, 0.52)' : 'rgba(250, 204, 21, 0.45)';
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, Math.max(0.5, rx * progress), Math.max(0.5, ry * progress), 0, 0, Math.PI * 2);
        ctx.fill();

        // Dark impact ground shadow directly beneath incoming meteor
        const fallDist = 1 - progress;
        const shadowScale = 0.35 + progress * 0.65;
        ctx.fillStyle = 'rgba(10, 10, 12, 0.45)';
        ctx.beginPath();
        ctx.ellipse(h.x + 18 * fallDist, h.y + 3, 22 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();

        if (isAllied) {
          // 3D faceted blazing meteor boulder streaking from sky
          const metX = h.x + 88 * fallDist;
          const metY = h.y - 290 * fallDist;
          // Outer crimson-orange 3D flame plume
          ctx.strokeStyle = 'rgba(249, 115, 22, 0.86)';
          ctx.lineWidth = 20;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(metX, metY);
          ctx.lineTo(metX + 36, metY - 122);
          ctx.stroke();

          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 8.5;
          ctx.beginPath();
          ctx.moveTo(metX, metY);
          ctx.lineTo(metX + 24, metY - 82);
          ctx.stroke();

          ctx.translate(metX, metY);
          ctx.rotate(this.time * 5 + h.id);
          // Dark shadowed boulder underside + bright magma top facets
          ctx.fillStyle = '#7c2d12';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          for (let pt = 0; pt < 8; pt++) {
            const a = (Math.PI * 2 * pt) / 8;
            const r = pt % 2 === 0 ? 22 : 15;
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r;
            if (pt === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#ea580c';
          ctx.beginPath();
          ctx.moveTo(-14, -4);
          ctx.lineTo(-4, -18);
          ctx.lineTo(14, -10);
          ctx.lineTo(10, 6);
          ctx.lineTo(-6, 4);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(-2, -3, 7.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (h.kind === 'STARFALL') {
        const progress = 1 - clamp(h.timer / safeDur, 0, 1);
        const rx = safeRadius;
        const ry = safeRadius * 0.68;
        ctx.save();
        ctx.fillStyle = 'rgba(250, 204, 21, 0.2)';
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 4.5;
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Spinning 4-point celestial rune in perspective plane
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.scale(1, 0.68);
        ctx.rotate(this.time * 2.5 + h.id);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
        ctx.lineWidth = 2.2;
        for (let a = 0; a < 4; a++) {
          const ang = (Math.PI / 2) * a;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * (safeRadius * 0.45), Math.sin(ang) * (safeRadius * 0.45));
          ctx.lineTo(Math.cos(ang) * (safeRadius * 0.92), Math.sin(ang) * (safeRadius * 0.92));
          ctx.stroke();
        }
        ctx.restore();

        ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, Math.max(0.5, rx * progress), Math.max(0.5, ry * progress), 0, 0, Math.PI * 2);
        ctx.fill();

        const fallDist = 1 - progress;
        const shadowScale = 0.35 + progress * 0.65;
        ctx.fillStyle = 'rgba(10, 10, 12, 0.4)';
        ctx.beginPath();
        ctx.ellipse(h.x - 16 * fallDist, h.y + 2, 18 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Falling 3D beveled 5-point comic star streaking down from sky
        const starX = h.x - 105 * fallDist;
        const starY = h.y - 280 * fallDist;

        ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(starX, starY);
        ctx.lineTo(starX - 46, starY - 122);
        ctx.stroke();

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(starX, starY);
        ctx.lineTo(starX - 30, starY - 82);
        ctx.stroke();

        ctx.translate(starX, starY);
        ctx.rotate(this.time * 8 + h.id);
        // 3D dark amber shadow extrusion layer behind star
        ctx.fillStyle = '#d97706';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let pt = 0; pt < 10; pt++) {
          const r = pt % 2 === 0 ? 19 : 8.5;
          const a = (Math.PI * pt) / 5 - Math.PI / 2;
          const px = Math.cos(a) * r + 3;
          const py = Math.sin(a) * r + 4;
          if (pt === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Lit front golden 5-point star + white-hot core
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        for (let pt = 0; pt < 10; pt++) {
          const r = pt % 2 === 0 ? 19 : 8.5;
          const a = (Math.PI * pt) / 5 - Math.PI / 2;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (pt === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-1, -1, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (h.kind === 'SPIDER_WEB') {
        const alpha = clamp(h.timer / 1.1, 0, 1) * 0.85;
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.globalAlpha = alpha;

        // Soft ink shadow pool beneath silk web
        ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
        ctx.beginPath();
        ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
        ctx.fill();

        // Radial web spokes
        const spokes = 8;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 4.5;
        for (let k = 0; k < spokes; k++) {
          const ang = (Math.PI * 2 * k) / spokes;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ang) * h.radius, Math.sin(ang) * h.radius);
          ctx.stroke();
        }
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2;
        for (let k = 0; k < spokes; k++) {
          const ang = (Math.PI * 2 * k) / spokes;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ang) * h.radius, Math.sin(ang) * h.radius);
          ctx.stroke();
        }

        // Concentric octagonal silk rings
        for (const ringFrac of [0.38, 0.68, 0.96]) {
          const rr = h.radius * ringFrac;
          ctx.beginPath();
          for (let k = 0; k <= spokes; k++) {
            const ang = (Math.PI * 2 * k) / spokes;
            const px = Math.cos(ang) * rr;
            const py = Math.sin(ang) * rr;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }

        ctx.restore();
      } else if (h.kind === 'STYX_POOL') {
        const alpha = clamp(h.timer / Math.min(1.0, safeDur), 0, 1) * 0.88;
        const pulse = 1 + Math.sin(this.time * 8 + h.id) * 0.04;
        const rx = safeRadius * pulse;
        const ry = rx * 0.72;
        ctx.save();
        ctx.globalAlpha = alpha * 0.4;
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.ellipse(h.x, h.y + 6, rx * 1.03, ry * 1.03, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(14, 165, 233, 0.42)';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.ellipse(h.x, h.y - 1, Math.max(2, rx * 0.78), Math.max(2, ry * 0.78), 0, this.time * 1.6, this.time * 1.6 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Raised 3D shimmering central Styx dome
        const domeR = Math.max(4, safeRadius * 0.3);
        ctx.fillStyle = '#0284c7';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, domeR, domeR * 0.55, 0, 0, Math.PI);
        ctx.quadraticCurveTo(h.x - domeR, h.y - domeR * 0.9, h.x, h.y - domeR * 0.9);
        ctx.quadraticCurveTo(h.x + domeR, h.y - domeR * 0.9, h.x + domeR, h.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#bae6fd';
        ctx.beginPath();
        ctx.arc(h.x - domeR * 0.22, h.y - domeR * 0.44, domeR * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (h.kind === 'VORTEX_GALE') {
        const alpha = clamp(h.timer / Math.min(0.8, safeDur), 0, 1) * 0.92;
        ctx.save();
        ctx.translate(h.x, h.y);
        // 3D floor cast shadow beneath vortex funnel
        ctx.globalAlpha = alpha * 0.36;
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.ellipse(0, 7, safeRadius * 0.95, safeRadius * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
        ctx.beginPath();
        ctx.ellipse(0, 0, safeRadius, safeRadius * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();

        // 4 ascending 3D stacked cyclone funnel rings
        for (let ring = 0; ring < 4; ring++) {
          const rx = Math.max(8, safeRadius * (0.38 + ring * 0.2));
          const ry = rx * 0.46;
          const z = ring * 13;
          const rot = this.time * (10 - ring * 1.8) + h.id + ring * 1.4;
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 5.4;
          ctx.beginPath();
          ctx.ellipse(0, -z, rx, ry, 0, rot, rot + Math.PI * 1.38);
          ctx.stroke();

          ctx.strokeStyle = ring % 2 === 0 ? '#ecfdf5' : '#34d399';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        ctx.restore();
      } else if (h.kind === 'OWL_BLAST') {
        const progress = 1 - clamp(h.timer / safeDur, 0, 1);
        ctx.save();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(h.x, h.y, safeRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, Math.max(1, safeRadius * progress), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (h.kind === 'BLACK_HOLE') {
        const fade = clamp(h.timer / Math.min(0.65, safeDur), 0, 1);
        const pulse = 1 + Math.sin(this.time * 12 + h.id) * 0.05;
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.globalAlpha = fade;

        // 3D perspective gravitational well disc
        ctx.fillStyle = 'rgba(88, 28, 135, 0.26)';
        ctx.beginPath();
        ctx.ellipse(0, 4, safeRadius * pulse, safeRadius * 0.62 * pulse, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 2.8;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.ellipse(0, 2, Math.max(8, safeRadius * 0.85), Math.max(6, safeRadius * 0.52), 0, -this.time * 3.2, -this.time * 3.2 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Tilted 3D accretion swirl arms
        for (let arm = 0; arm < 4; arm++) {
          const baseAng = -this.time * 5.2 + (Math.PI * 2 * arm) / 4;
          ctx.strokeStyle = arm % 2 === 0 ? '#c084fc' : '#f472b6';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.ellipse(0, -6, Math.max(12, safeRadius * 0.48), Math.max(6, safeRadius * 0.24), 0.16, baseAng, baseAng + Math.PI * 0.68);
          ctx.stroke();
        }

        // Floor shadow under levitating singularity orb
        ctx.fillStyle = 'rgba(10, 10, 12, 0.45)';
        ctx.beginPath();
        ctx.ellipse(0, 10, 20 * pulse, 9 * pulse, 0, 0, Math.PI * 2);
        ctx.fill();

        // Levitating 3D accretion sphere
        ctx.fillStyle = '#0a0a0c';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.arc(0, -8, 22 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-3, -10, 14 * pulse, this.time * 6, this.time * 6 + Math.PI * 1.4);
        ctx.stroke();
        ctx.restore();
      } else if (h.kind === 'ECHO_MIRAGE') {
        const fade = clamp(h.timer / Math.min(0.6, safeDur), 0, 1);
        const bob = Math.sin(this.time * 8 + h.id) * 3;
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.globalAlpha = 0.82 * fade;

        // Taunt decoy dashed aura ring
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.beginPath();
        ctx.arc(0, 0, safeRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, safeRadius * 0.88, this.time * 2.4, this.time * 2.4 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Shimmering holographic mirage silhouette
        ctx.translate(0, bob);
        ctx.fillStyle = 'rgba(129, 140, 248, 0.68)';
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(0, -16, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Floating diamond beacon above decoy
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -34);
        ctx.lineTo(5, -28);
        ctx.lineTo(0, -22);
        ctx.lineTo(-5, -28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (h.kind === 'ARCANE_RUNE') {
        const fade = clamp(h.timer / Math.min(0.8, safeDur), 0, 1);
        const pulse = 1 + Math.sin(this.time * 10 + h.id) * 0.06;
        const bob = Math.sin(this.time * 6 + h.id) * 3;
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.globalAlpha = 0.92 * fade;

        // 3D perspective violet floor sigil
        ctx.fillStyle = 'rgba(139, 92, 246, 0.28)';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(0, 2, safeRadius * pulse, safeRadius * 0.64 * pulse, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Rotating arcane hexagram triangles projected into floor plane
        ctx.save();
        ctx.scale(1, 0.64);
        ctx.rotate(this.time * 1.4 + h.id);
        const r = Math.max(8, safeRadius * 0.72);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.2;
        for (let t = 0; t < 2; t++) {
          ctx.beginPath();
          for (let k = 0; k < 3; k++) {
            const ang = (Math.PI * 2 * k) / 3 + t * (Math.PI / 3);
            const px = Math.cos(ang) * r;
            const py = Math.sin(ang) * r;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
        ctx.restore();

        // Levitating 3D faceted arcane rune crystal hovering above sigil
        const cy = -14 + bob;
        ctx.fillStyle = '#0a0a0c';
        ctx.globalAlpha = 0.35 * fade;
        ctx.beginPath();
        ctx.ellipse(0, 3, 7, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.96 * fade;
        ctx.fillStyle = '#a855f7';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, cy - 11);
        ctx.lineTo(7, cy);
        ctx.lineTo(0, cy + 9);
        ctx.lineTo(-7, cy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(0, cy - 11);
        ctx.lineTo(0, cy + 9);
        ctx.lineTo(-7, cy);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  private drawTelegraphs(ctx: CanvasRenderingContext2D): void {
    for (const e of this.enemies) {
      if (e.state !== 'WINDUP' || e.telegraphKind === 'NONE') continue;
      const progress = 1 - clamp(e.stateTimer / Math.max(0.001, e.stateDuration), 0, 1);
      const safeRadius = Math.max(1, e.telegraphRadius);

      if (e.telegraphKind === 'LINE') {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.telegraphAngle);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
        ctx.fillRect(0, -e.telegraphWidth / 2, e.telegraphLength, e.telegraphWidth);

        ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
        ctx.fillRect(0, -e.telegraphWidth / 2, e.telegraphLength * progress, e.telegraphWidth);

        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 4;
        ctx.strokeRect(0, -e.telegraphWidth / 2, e.telegraphLength, e.telegraphWidth);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, -e.telegraphWidth / 2, e.telegraphLength, e.telegraphWidth);
        ctx.restore();
      } else if (e.telegraphKind === 'CONE') {
        const half = Math.PI * 0.45;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.arc(e.x, e.y, safeRadius, e.telegraphAngle - half, e.telegraphAngle + half);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(250, 204, 21, 0.42)';
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.arc(e.x, e.y, Math.max(0.5, safeRadius * progress), e.telegraphAngle - half, e.telegraphAngle + half);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.arc(e.x, e.y, safeRadius, e.telegraphAngle - half, e.telegraphAngle + half);
        ctx.closePath();
        ctx.stroke();

        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (e.telegraphKind === 'RING') {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
        ctx.beginPath();
        ctx.arc(e.telegraphTargetX, e.telegraphTargetY, safeRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(250, 204, 21, 0.4)';
        ctx.beginPath();
        ctx.arc(e.telegraphTargetX, e.telegraphTargetY, Math.max(0.5, safeRadius * progress), 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(e.telegraphTargetX, e.telegraphTargetY, safeRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (e.telegraphKind === 'RADIAL') {
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(e.x, e.y, Math.max(0.5, safeRadius * (1 - progress * 0.45)), 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else if (e.telegraphKind === 'CROSS') {
        const armCount = e.phase === 2 ? 8 : 4;
        for (let arm = 0; arm < armCount; arm++) {
          ctx.save();
          ctx.translate(e.x, e.y);
          ctx.rotate(e.telegraphAngle + ((Math.PI * 2) / armCount) * arm);
          ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
          ctx.fillRect(0, -e.telegraphWidth / 2, e.telegraphLength, e.telegraphWidth);
          ctx.fillStyle = 'rgba(250, 204, 21, 0.44)';
          ctx.fillRect(0, -e.telegraphWidth / 2, e.telegraphLength * progress, e.telegraphWidth);
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 4;
          ctx.strokeRect(0, -e.telegraphWidth / 2, e.telegraphLength, e.telegraphWidth);
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2;
          ctx.strokeRect(0, -e.telegraphWidth / 2, e.telegraphLength, e.telegraphWidth);
          ctx.restore();
        }
      }
    }
  }

  private drawGhostTrails(ctx: CanvasRenderingContext2D): void {
    for (const g of this.ghostTrails) {
      const alpha = clamp(g.life / g.maxLife, 0, 1) * 0.55;
      ctx.fillStyle = `rgba(56, 189, 248, ${alpha})`;
      ctx.strokeStyle = `rgba(10, 10, 12, ${alpha})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  private drawPowerUps(ctx: CanvasRenderingContext2D): void {
    for (const pu of this.powerUps) {
      if (pu.life < 4 && Math.floor(this.time * 12) % 2 === 0) continue;
      const bob = Math.sin(pu.bobPhase) * 4;
      const color = this.getPowerUpColor(pu.kind);
      const label =
        pu.kind === 'ZEUS_FURY'
          ? 'ZEUS'
          : pu.kind === 'AEGIS_WARD'
          ? 'AEGIS'
          : pu.kind === 'AMBROSIA_SURGE'
          ? 'NECTAR'
          : pu.kind === 'BLADE_VORTEX'
          ? 'SWORDS'
          : pu.kind === 'RICOCHET_BLADE'
          ? 'RICOCHET'
          : 'ARES';

      ctx.save();
      ctx.translate(pu.x, pu.y + bob);

      // Rotating divine sunburst rays behind orb
      const pulse = 1 + Math.sin(pu.bobPhase * 1.3) * 0.14;
      const auraR = Math.max(2, pu.radius * 1.55 * pulse);
      ctx.save();
      ctx.rotate(this.time * 1.4);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.24;
      for (let ray = 0; ray < 6; ray++) {
        const a = (Math.PI * 2 * ray) / 6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a - 0.16) * (auraR + 9), Math.sin(a - 0.16) * (auraR + 9));
        ctx.lineTo(Math.cos(a + 0.16) * (auraR + 9), Math.sin(a + 0.16) * (auraR + 9));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Segmented rotating energy ring on floor
      ctx.save();
      ctx.translate(0, -bob);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.8;
      ctx.globalAlpha = 0.7;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, auraR, this.time * 2.2, this.time * 2.2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Orbiting golden/comic glints around orb
      for (let m = 0; m < 3; m++) {
        const ma = this.time * 3.4 + (Math.PI * 2 * m) / 3;
        const mx = Math.cos(ma) * (pu.radius + 7);
        const my = Math.sin(ma) * (pu.radius + 7) * 0.65;
        ctx.fillStyle = '#fef9c3';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(mx, my, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Hard comic ink shadow
      ctx.fillStyle = '#0a0a0c';
      ctx.beginPath();
      ctx.arc(3, 5, pu.radius + 1, 0, Math.PI * 2);
      ctx.fill();

      // Main orb
      ctx.fillStyle = color;
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, pu.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glossy top-left specular crescent highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.beginPath();
      ctx.ellipse(-pu.radius * 0.28, -pu.radius * 0.32, pu.radius * 0.42, pu.radius * 0.22, -0.55, 0, Math.PI * 2);
      ctx.fill();

      // Crisp inner highlight & emblem
      ctx.fillStyle = '#faf3e0';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2;
      if (pu.kind === 'ZEUS_FURY') {
        ctx.beginPath();
        ctx.moveTo(2, -9);
        ctx.lineTo(-6, 1);
        ctx.lineTo(0, 1);
        ctx.lineTo(-2, 9);
        ctx.lineTo(6, -1);
        ctx.lineTo(0, -1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (pu.kind === 'AEGIS_WARD') {
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(7, -4);
        ctx.lineTo(6, 3);
        ctx.lineTo(0, 9);
        ctx.lineTo(-6, 3);
        ctx.lineTo(-7, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (pu.kind === 'AMBROSIA_SURGE') {
        ctx.fillRect(-2.5, -7, 5, 14);
        ctx.fillRect(-7, -2.5, 14, 5);
        ctx.strokeRect(-2.5, -7, 5, 14);
        ctx.strokeRect(-7, -2.5, 14, 5);
      } else if (pu.kind === 'BLADE_VORTEX') {
        // Crossed twin blades emblem
        for (const dir of [-1, 1]) {
          ctx.save();
          ctx.rotate(dir * 0.72);
          ctx.beginPath();
          ctx.moveTo(-2, 7);
          ctx.lineTo(-2, -5);
          ctx.lineTo(0, -10);
          ctx.lineTo(2, -5);
          ctx.lineTo(2, 7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-4.5, 3, 9, 2.5);
          ctx.strokeRect(-4.5, 3, 9, 2.5);
          ctx.fillStyle = '#faf3e0';
          ctx.restore();
        }
      } else if (pu.kind === 'RICOCHET_BLADE') {
        // Flying diagonal blade + bounce arc emblem
        ctx.save();
        ctx.rotate(-0.65);
        ctx.beginPath();
        ctx.moveTo(-2.5, 7);
        ctx.lineTo(-2.5, -5);
        ctx.lineTo(0, -10);
        ctx.lineTo(2.5, -5);
        ctx.lineTo(2.5, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-5, 2.5, 10, 2.5);
        ctx.strokeRect(-5, 2.5, 10, 2.5);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(7, 2);
        ctx.lineTo(2, 2);
        ctx.lineTo(4, 9);
        ctx.lineTo(-4, 9);
        ctx.lineTo(-2, 2);
        ctx.lineTo(-7, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Comic pill banner beneath orb
      ctx.font = '700 11px "Bangers", Impact, sans-serif';
      const labelW = Math.max(38, ctx.measureText(label).width + 12);
      const pillY = pu.radius + 5;
      ctx.fillStyle = '#0a0a0c';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-labelW / 2, pillY, labelW, 14, 4);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#faf3e0';
      ctx.fillText(label, 0, pillY + 7.5);

      ctx.restore();
    }
  }

  private drawWeaponDrops(ctx: CanvasRenderingContext2D): void {
    for (const wd of this.weaponDrops) {
      if (wd.life < 4 && Math.floor(this.time * 12) % 2 === 0) continue;
      const bob = Math.sin(wd.bobPhase) * 4;
      const meta = ELEMENTAL_WEAPONS[wd.hero][wd.element];

      ctx.save();
      ctx.translate(wd.x, wd.y + bob);

      // Pulsing elemental aura ring + element-specific emblem flare
      const pulse = 1 + Math.sin(wd.bobPhase * 1.4) * 0.13;
      const auraR = wd.radius * 1.48 * pulse;
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(0, -bob, auraR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Orbiting elemental crest around pickup orb
      ctx.save();
      ctx.translate(0, -bob);
      if (wd.element === 'FIRE') {
        for (let k = 0; k < 6; k++) {
          const ang = this.time * 2.4 + (Math.PI * 2 * k) / 6;
          const fx = Math.cos(ang) * (auraR + 2);
          const fy = Math.sin(ang) * (auraR + 2);
          ctx.fillStyle = k % 2 === 0 ? '#f97316' : '#facc15';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(fx, fy - 5);
          ctx.lineTo(fx + 3.5, fy + 2);
          ctx.lineTo(fx - 3.5, fy + 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (wd.element === 'WATER') {
        for (let k = 0; k < 4; k++) {
          const ang = this.time * 2.8 + (Math.PI * 2 * k) / 4;
          const wx = Math.cos(ang) * auraR;
          const wy = Math.sin(ang) * auraR;
          ctx.fillStyle = '#a5f3fc';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(wx, wy, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (wd.element === 'ICE') {
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 2.2;
        for (let k = 0; k < 6; k++) {
          const ang = this.time * 1.4 + (Math.PI * 2 * k) / 6;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * (auraR - 3), Math.sin(ang) * (auraR - 3));
          ctx.lineTo(Math.cos(ang) * (auraR + 6), Math.sin(ang) * (auraR + 6));
          ctx.stroke();
        }
      } else if (wd.element === 'VENOM') {
        for (let k = 0; k < 5; k++) {
          const ang = this.time * 2.2 + (Math.PI * 2 * k) / 5;
          const bx = Math.cos(ang) * (auraR + Math.sin(this.time * 5 + k) * 2);
          const by = Math.sin(ang) * (auraR + Math.sin(this.time * 5 + k) * 2);
          ctx.fillStyle = k % 2 === 0 ? '#22c55e' : '#a3e635';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(bx, by, 3.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (wd.element === 'LIGHTNING') {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        for (let k = 0; k < 4; k++) {
          const ang = this.time * 4 + (Math.PI * 2 * k) / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * (auraR - 4), Math.sin(ang) * (auraR - 4));
          ctx.lineTo(Math.cos(ang + 0.25) * (auraR + 4), Math.sin(ang + 0.25) * (auraR + 4));
          ctx.lineTo(Math.cos(ang + 0.45) * (auraR - 1), Math.sin(ang + 0.45) * (auraR - 1));
          ctx.stroke();
        }
      }
      ctx.restore();

      // Hard comic ink shadow
      ctx.fillStyle = '#0a0a0c';
      ctx.beginPath();
      ctx.arc(3, 5, wd.radius + 1, 0, Math.PI * 2);
      ctx.fill();

      // Dark inked badge disc
      ctx.fillStyle = '#181b26';
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, wd.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, wd.radius + 2.5, 0, Math.PI * 2);
      ctx.stroke();

      // Weapon silhouette matched to selected character
      ctx.save();
      ctx.rotate(-0.55);
      if (wd.hero === 'SWORD') {
        ctx.fillStyle = meta.glowColor;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-2.5, 9);
        ctx.lineTo(-2.5, -7);
        ctx.lineTo(0, -13);
        ctx.lineTo(2.5, -7);
        ctx.lineTo(2.5, 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = meta.color;
        ctx.fillRect(-6, 4, 12, 3);
        ctx.strokeRect(-6, 4, 12, 3);
      } else if (wd.hero === 'BOOMERANG') {
        ctx.rotate(0.45);
        ctx.fillStyle = meta.color;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-8, -11);
        ctx.quadraticCurveTo(13, 0, -8, 11);
        ctx.quadraticCurveTo(1, 0, -8, -11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = meta.glowColor;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-4, -7);
        ctx.quadraticCurveTo(7, 0, -4, 7);
        ctx.stroke();
      } else if (wd.hero === 'SCYTHE') {
        ctx.rotate(0.45);
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 11);
        ctx.lineTo(0, -10);
        ctx.stroke();
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = meta.glowColor;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.quadraticCurveTo(-11, -13, -13, -3);
        ctx.quadraticCurveTo(-6, -8, 0, -7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (wd.hero === 'SHIELD') {
        ctx.rotate(0.55);
        ctx.fillStyle = meta.color;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = meta.glowColor;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = meta.glowColor;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (wd.hero === 'SPEAR') {
        ctx.rotate(0.15);
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 13);
        ctx.lineTo(0, -6);
        ctx.stroke();
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(-5, 2);
        ctx.lineTo(0, 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = meta.glowColor;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -15);
        ctx.lineTo(4, -5);
        ctx.lineTo(-4, -5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (wd.hero === 'STAFF') {
        ctx.rotate(0.25);
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 13);
        ctx.lineTo(0, -5);
        ctx.stroke();
        ctx.strokeStyle = '#7c3aed';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, -9, 6.5, 0.3, Math.PI - 0.3, true);
        ctx.stroke();
        ctx.fillStyle = meta.glowColor;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -10, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (wd.hero === 'SEER') {
        ctx.rotate(0.45);
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.strokeStyle = meta.glowColor;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.lineTo(0, 12);
        ctx.moveTo(-12, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();
        ctx.fillStyle = meta.glowColor;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (wd.hero === 'WHIP') {
        ctx.rotate(0.25);
        // 3D Coiled Leather-Bronze Whip Loops
        for (let coil = 0; coil < 2; coil++) {
          const cy = 2 - coil * 3.2;
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 5.4;
          ctx.beginPath();
          ctx.ellipse(0, cy, 9.5 - coil * 1.4, 5.2 - coil * 0.7, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = coil === 0 ? meta.accentColor : meta.color;
          ctx.lineWidth = 2.8;
          ctx.stroke();
          ctx.strokeStyle = meta.glowColor;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.ellipse(-0.6, cy - 0.6, 8.2 - coil * 1.2, 4.1 - coil * 0.5, 0, Math.PI * 1.05, Math.PI * 1.85);
          ctx.stroke();
        }
        // Tapered Lash Tail + Handle
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 5.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-10, 12);
        ctx.lineTo(-4, 4);
        ctx.stroke();
        ctx.strokeStyle = '#9a3412';
        ctx.lineWidth = 2.8;
        ctx.stroke();
        ctx.fillStyle = meta.glowColor;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(10, -7, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (wd.hero === 'SHIFTER') {
        // Triple Primal Beast Claw Slash Crest
        for (let c = -1; c <= 1; c++) {
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 5.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-7 + c * 4, 10 - Math.abs(c) * 2);
          ctx.quadraticCurveTo(c * 4, 0, 7 + c * 4, -10 + Math.abs(c) * 2);
          ctx.stroke();
          ctx.strokeStyle = c === 0 ? meta.glowColor : meta.color;
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }
      } else if (wd.hero === 'GAUNTLETS') {
        // Spiked Nemean Bronze Gauntlet Fist Pickup
        ctx.fillStyle = meta.color;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(-8, -7, 16, 15, 4);
        ctx.fill();
        ctx.stroke();
        // Knuckle spikes
        ctx.fillStyle = meta.glowColor;
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.arc(k * 4.5, -8, 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        // Wrist cuff
        ctx.fillStyle = meta.accentColor;
        ctx.beginPath();
        ctx.roundRect(-6.5, 4, 13, 5, 2);
        ctx.fill();
        ctx.stroke();
      } else if (wd.hero === 'LYRE') {
        // Golden Curved 7-Stringed Lyre Pickup
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 5.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-8, -9);
        ctx.quadraticCurveTo(-10, 8, 0, 10);
        ctx.quadraticCurveTo(10, 8, 8, -9);
        ctx.stroke();
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = 2.8;
        ctx.stroke();
        // Crossbar
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(-9, -7);
        ctx.lineTo(9, -7);
        ctx.stroke();
        ctx.strokeStyle = meta.glowColor;
        ctx.lineWidth = 2.0;
        ctx.stroke();
        // Strings
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.0;
        for (let s = -1; s <= 1; s++) {
          ctx.beginPath();
          ctx.moveTo(s * 3.2, -6);
          ctx.lineTo(s * 2.2, 8);
          ctx.stroke();
        }
      } else {
        ctx.rotate(0.55);
        ctx.strokeStyle = meta.glowColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-5, -8);
        ctx.lineTo(-9, 0);
        ctx.lineTo(5, -8);
        ctx.stroke();
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 11);
        ctx.lineTo(0, 1);
        ctx.lineTo(-6, -8);
        ctx.moveTo(0, 1);
        ctx.lineTo(6, -8);
        ctx.stroke();
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = 2.8;
        ctx.stroke();
      }
      ctx.restore();

      // Comic weapon name below pickup
      ctx.font = '700 11px "Bangers", Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#0a0a0c';
      ctx.strokeText(meta.name.toUpperCase(), 0, wd.radius + 12);
      ctx.fillStyle = meta.glowColor;
      ctx.fillText(meta.name.toUpperCase(), 0, wd.radius + 12);

      ctx.restore();
    }
  }

  private drawPetLizards(ctx: CanvasRenderingContext2D): void {
    for (const liz of this.petLizards) {
      if (!this.isInView(liz.x, liz.y, 56)) continue;
      drawSummon3DModel(ctx, {
        kind: 'PET_LIZARD',
        x: liz.x,
        y: liz.y,
        angle: liz.angle,
        radius: liz.radius,
        time: this.time,
        phase: liz.wagPhase,
        stridePhase: liz.wagPhase * 1.2,
        id: liz.id,
      });
    }
  }

  private drawBabyDragons(ctx: CanvasRenderingContext2D): void {
    for (const dr of this.babyDragons) {
      if (!this.isInView(dr.x, dr.y, 56)) continue;
      drawSummon3DModel(ctx, {
        kind: 'BABY_DRAGON',
        x: dr.x,
        y: dr.y,
        angle: dr.angle,
        radius: dr.radius,
        time: this.time,
        phase: dr.hoverPhase,
        wingPhase: dr.wingPhase,
        hoverPhase: dr.hoverPhase,
        charging: dr.attackTimer < 0.22 && this.enemies.length > 0,
        id: dr.id,
      });
    }
  }

  private drawPetCyclopses(ctx: CanvasRenderingContext2D): void {
    for (const cyc of this.petCyclopses) {
      if (!this.isInView(cyc.x, cyc.y, 56)) continue;
      drawSummon3DModel(ctx, {
        kind: 'PET_CYCLOPS',
        x: cyc.x,
        y: cyc.y,
        angle: cyc.angle,
        radius: cyc.radius,
        time: this.time,
        phase: cyc.stridePhase,
        stridePhase: cyc.stridePhase,
        charging: cyc.attackTimer < 0.28 && this.enemies.length > 0,
        id: cyc.id,
      });
    }
  }

  private drawPetZeuses(ctx: CanvasRenderingContext2D): void {
    for (const zeus of this.petZeuses) {
      if (!this.isInView(zeus.x, zeus.y, 60)) continue;
      drawSummon3DModel(ctx, {
        kind: 'PET_ZEUS',
        x: zeus.x,
        y: zeus.y,
        angle: zeus.angle,
        radius: zeus.radius,
        time: this.time,
        phase: zeus.hoverPhase,
        hoverPhase: zeus.hoverPhase,
        throwing: zeus.throwAnimTimer > 0,
        charging: zeus.attackTimer < 0.24 && this.enemies.length > 0,
        id: zeus.id,
      });
    }
  }

  private drawSummonedFamiliars(ctx: CanvasRenderingContext2D): void {
    if (this.summonedFamiliars.length === 0) return;
    const elMeta = this.equippedElement ? ELEMENTAL_WEAPONS[this.selectedHero][this.equippedElement] : null;
    for (const fam of this.summonedFamiliars) {
      if (!this.isInView(fam.x, fam.y, 64)) continue;
      const fadeAlpha = !fam.isPermanent && fam.life < 1.5 ? clamp(fam.life / 1.5, 0.25, 1) : 1;
      drawSummon3DModel(ctx, {
        kind: fam.kind,
        x: fam.x,
        y: fam.y,
        angle: fam.angle,
        radius: fam.radius,
        time: this.time,
        phase: fam.phase,
        wingPhase: fam.phase * 1.4,
        hoverPhase: fam.phase * 0.6,
        stridePhase: fam.phase,
        alpha: fadeAlpha,
        bodyColor: fam.kind === 'GUARDIAN' || fam.kind === 'HOUND' ? elMeta?.color : undefined,
        glowColor: fam.kind === 'GUARDIAN' || fam.kind === 'HOUND' ? elMeta?.glowColor : undefined,
        charging: fam.attackTimer < 0.2 && this.enemies.length > 0,
        id: fam.id,
      });
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const p = this.player;

    // Titan Aura (VS_GARLIC_PULSE) Halo
    if (this.stats.vsGarlicRank > 0) {
      const garlicR = (135 + this.stats.vsGarlicRank * 35) * this.stats.vsAreaMult;
      const pulse = 1 + Math.sin(this.time * 9) * 0.03;
      ctx.save();
      ctx.fillStyle = 'rgba(52, 211, 153, 0.07)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, garlicR * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, garlicR * pulse, -this.time * 0.7, -this.time * 0.7 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Hestia's Hearth Sacred Fire Aura on Floor
    if (this.stats.hestiaHearthRank > 0) {
      const hearthR = Math.max(10, 145 + this.stats.hestiaHearthRank * 25);
      const pulse = 1 + Math.sin(this.time * 7) * 0.03;
      const curR = hearthR * pulse;
      ctx.save();
      ctx.fillStyle = 'rgba(251, 146, 60, 0.08)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, curR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(249, 115, 22, 0.45)';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([14, 9]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, curR, this.time * 0.85, this.time * 0.85 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Orbiting flickering sacred flame tongues along perimeter
      const flameCount = 6 + this.stats.hestiaHearthRank * 2;
      for (let f = 0; f < flameCount; f++) {
        const ang = this.time * 0.85 + (Math.PI * 2 * f) / flameCount;
        const fx = p.x + Math.cos(ang) * curR;
        const fy = p.y + Math.sin(ang) * curR;
        const fh = 8 + Math.sin(this.time * 14 + f * 2.1) * 3;
        ctx.fillStyle = f % 2 === 0 ? '#fb923c' : '#facc15';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(fx - 4, fy + 2);
        ctx.lineTo(fx, fy - fh);
        ctx.lineTo(fx + 4, fy + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Ares's Bloodlust stack rage aura around player feet
    if (this.aresStacks > 0) {
      const rageR = Math.max(12, p.radius + 17 + Math.sin(this.time * 12) * 2);
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rageR, 0, Math.PI * 2);
      ctx.stroke();
      for (let s = 0; s < this.aresStacks; s++) {
        const ang = -this.time * 3.2 + (Math.PI * 2 * s) / Math.max(1, this.aresStacks);
        const sx = p.x + Math.cos(ang) * (rageR + 4);
        const sy = p.y + Math.sin(ang) * (rageR + 4);
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Nyx's Veil subtle shadow-moon shroud ring
    if (this.stats.nyxShroudRank > 0) {
      const shroudR = Math.max(10, p.radius + 15);
      ctx.save();
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 12]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, shroudR, -this.time * 1.9, -this.time * 1.9 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Active Power-Up Detailed Comic Aura
    if (this.activePowerUp) {
      const kind = this.activePowerUp.kind;
      const auraColor = this.getPowerUpColor(kind);
      const pulse = 1 + Math.sin(this.time * 14) * 0.08;
      const auraR = Math.max(10, (p.radius + 14) * pulse);
      ctx.save();

      if (kind === 'AEGIS_WARD') {
        // Hexagonal Azure Force-Field Dome + rotating barrier nodes
        const domeR = p.radius + 22;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 5;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = this.time * 1.2 + (Math.PI * 2 * k) / 6;
          const hx = p.x + Math.cos(a) * domeR;
          const hy = p.y + Math.sin(a) * domeR;
          if (k === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        for (let k = 0; k < 6; k++) {
          const a = this.time * 1.2 + (Math.PI * 2 * k) / 6;
          ctx.fillStyle = k % 2 === 0 ? '#facc15' : '#e0f2fe';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(p.x + Math.cos(a) * domeR, p.y + Math.sin(a) * domeR, 3.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (kind === 'ZEUS_FURY') {
        // Jagged crackling lightning crown ring
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 6;
        ctx.beginPath();
        const segs = 14;
        for (let k = 0; k <= segs; k++) {
          const a = this.time * 4 + (Math.PI * 2 * k) / segs;
          const j = (k % 2 === 0 ? 5 : -3) * Math.sin(this.time * 28 + k);
          const rx = p.x + Math.cos(a) * (auraR + j);
          const ry = p.y + Math.sin(a) * (auraR + j);
          if (k === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (kind === 'ARES_BLOODLUST') {
        // Spiked crimson-gold battle aura
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, auraR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3.5;
        ctx.stroke();
        for (let k = 0; k < 8; k++) {
          const a = this.time * 5 + (Math.PI * 2 * k) / 8;
          ctx.fillStyle = k % 2 === 0 ? '#facc15' : '#ef4444';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(p.x + Math.cos(a - 0.14) * auraR, p.y + Math.sin(a - 0.14) * auraR);
          ctx.lineTo(p.x + Math.cos(a) * (auraR + 9), p.y + Math.sin(a) * (auraR + 9));
          ctx.lineTo(p.x + Math.cos(a + 0.14) * auraR, p.y + Math.sin(a + 0.14) * auraR);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, auraR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = auraColor;
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    const hero = this.selectedHero;
    const airborneZ = hero === 'SWORD' ? this.getAchillesLeapAirborneZ() : 0;

    // Fiery ground landing reticle while Achilles is airborne in Pyre Leap
    if (airborneZ > 2) {
      const ringR = this.getAchillesPyreRingRadius();
      const prog = clamp(1 - this.achillesLeapTimer / Math.max(0.001, this.achillesLeapDuration), 0, 1);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(1, 0.78);
      ctx.globalAlpha = 0.32 + 0.38 * prog;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 6;
      ctx.setLineDash([18, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, ringR, this.time * 2.5, this.time * 2.5 + Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.setLineDash([]);

      // Converging inner timing ring showing exact touchdown moment
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.45 + 0.5 * prog;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(12, ringR * prog), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Soft Ink Offset Shadow (shrinks slightly as Achilles rises high into the air)
    const shadowScale = airborneZ > 0 ? 1 - clamp(airborneZ / 114, 0, 1) * 0.42 : 1;
    ctx.save();
    ctx.globalAlpha = airborneZ > 0 ? 0.24 + 0.16 * shadowScale : 0.38;
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.arc(p.x + 4, p.y + 6, (p.radius + 1) * shadowScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Comic Speed Lines behind player when dashing
    if (p.isDashing) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        const perpX = -p.dashDirY * i * 7;
        const perpY = p.dashDirX * i * 7;
        ctx.beginPath();
        ctx.moveTo(p.x + perpX - p.dashDirX * 14, p.y + perpY - p.dashDirY * 14);
        ctx.lineTo(p.x + perpX - p.dashDirX * 52, p.y + perpY - p.dashDirY * 52);
        ctx.stroke();
      }
    }

    const equippedMeta = this.equippedElement
      ? ELEMENTAL_WEAPONS[hero][this.equippedElement]
      : null;

    let weaponOut = false;
    if (hero === 'BOOMERANG') {
      let activeBooms = 0;
      for (let pi = 0; pi < this.projectiles.length; pi++) {
        const pr = this.projectiles[pi];
        if (pr.fromPlayer && pr.shape === 'BOOMERANG') {
          activeBooms++;
          if (activeBooms >= 2) {
            weaponOut = true;
            break;
          }
        }
      }
    }

    const alpha =
      p.invulnTimer > 0 && Math.floor(this.time * 24) % 2 === 0 && !p.isDashing ? 0.7 : 1;

    if (hero === 'SEER' && (this.seerSpirits.length > 0 || this.seerSpiritFlashes.length > 0)) {
      const renderList: { kind: GodSpiritKind; color: string; alpha: number }[] = [];
      for (const sp of this.seerSpirits) {
        const fade = sp.life < 1.2 ? clamp(sp.life / 1.2, 0.25, 1) : 1;
        renderList.push({ kind: sp.kind, color: sp.color, alpha: 0.64 * fade });
      }
      for (const fl of this.seerSpiritFlashes) {
        if (!renderList.some((r) => r.kind === fl.kind)) {
          const fade = clamp(fl.life / fl.maxLife, 0.15, 1);
          renderList.push({ kind: fl.kind, color: fl.color, alpha: 0.56 * fade });
        }
      }

      if (renderList.length > 0) {
        const auraLead = renderList[0];
        const backAng = p.aimAngle + Math.PI;
        const spiritAuraR = p.radius + 18 + Math.sin(this.time * 8) * 2;
        ctx.save();
        ctx.strokeStyle = auraLead.color;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, spiritAuraR, this.time * 2.2, this.time * 2.2 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        for (let si = 0; si < renderList.length; si++) {
          const item = renderList[si];
          const spreadAng = backAng + (si - (renderList.length - 1) / 2) * 0.72;
          const sx = p.x + Math.cos(spreadAng) * 24;
          const sy = p.y + Math.sin(spreadAng) * 20 - 18;

          // Ethereal spirit conduit emerging directly out of the Seer's body
          ctx.save();
          ctx.globalAlpha = item.alpha * 0.85;
          ctx.strokeStyle = item.color;
          ctx.lineWidth = 7;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - 6);
          ctx.quadraticCurveTo(
            (p.x + sx) * 0.5,
            (p.y + sy) * 0.5 + 8,
            sx,
            sy + 4
          );
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.4;
          ctx.stroke();
          ctx.restore();

          drawSummon3DModel(ctx, {
            kind: item.kind,
            x: sx,
            y: sy,
            angle: p.aimAngle,
            radius: 16,
            time: this.time,
            phase: this.time * 5 + si * 1.4,
            wingPhase: this.time * 6 + si,
            hoverPhase: this.time * 4 + si,
            stridePhase: this.time * 4 + si,
            scale: 1.12,
            alpha: item.alpha,
            glowColor: item.color,
            charging: true,
            id: 9000 + si,
          });
        }
      }
    }

    if (hero === 'SWORD' && this.achillesBladestormTimer > 0) {
      this.drawAchillesBladestorm(ctx);
    }

    drawHero3DModel(ctx, {
      hero,
      beastForm: hero === 'SHIFTER' ? this.shifterForm : undefined,
      x: p.x,
      y: p.y - airborneZ,
      angle: p.aimAngle,
      radius: p.radius,
      time: this.time,
      vx: p.vx,
      vy: p.vy,
      squashX: p.squashX,
      squashY: p.squashY,
      alpha,
      hitFlash: p.hitFlashTimer > 0,
      attackTimer: p.attackTimer,
      attackDuration: p.attackDuration,
      comboStep: p.comboStep,
      element: this.equippedElement,
      elementMeta: equippedMeta,
      weaponOut,
      bladestormActive: hero === 'SWORD' && this.achillesBladestormTimer > 0,
      bladestormAngle: this.achillesBladestormSpinAngle,
      airborneZ,
    });

    if (this.playerWebTimer > 0) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      for (const [x1, y1, x2, y2] of [
        [-16, -14, 16, 12],
        [-14, 14, 16, -12],
        [-18, 0, 18, 2],
      ]) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.2;
      for (const [x1, y1, x2, y2] of [
        [-16, -14, 16, 12],
        [-14, 14, 16, -12],
        [-18, 0, 18, 2],
      ]) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (this.activePowerUp?.kind === 'BLADE_VORTEX' || this.stats.phantomBlades > 0) {
      this.drawOrbitingBlades(ctx, this.activePowerUp?.kind === 'BLADE_VORTEX');
    }
    if (this.phalanxShieldTimer > 0 && this.stats.aegisPhalanxRank > 0) {
      this.drawPhalanxShields(ctx);
    }

    // Chronos Freeze (VS_CLOCK_LANCET) sweeping 3D frost clock-hand crystal beam
    if (this.vsClockLancetFlashTimer > 0) {
      const alpha = clamp(this.vsClockLancetFlashTimer / 0.25, 0, 1);
      const beamLen = 420 * this.stats.vsAreaMult;
      const cosA = Math.cos(this.vsClockLancetAngle);
      const sinA = Math.sin(this.vsClockLancetAngle);
      ctx.save();
      ctx.globalAlpha = alpha * 0.36;
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 20;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + 14);
      ctx.lineTo(p.x + cosA * beamLen, p.y + sinA * beamLen + 14);
      ctx.stroke();

      ctx.translate(p.x, p.y - 6);
      ctx.rotate(this.vsClockLancetAngle);
      ctx.globalAlpha = alpha * 0.88;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
      ctx.fillRect(0, -34, beamLen, 68);

      // 3D beveled frost clock-hand crystal spine
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(beamLen - 16, 11);
      ctx.lineTo(beamLen, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(beamLen - 16, -11);
      ctx.lineTo(beamLen, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Hovering 3D frost crystal diamonds along the beam
      for (let k = 1; k <= 3; k++) {
        const kx = (beamLen * k) / 3.6;
        ctx.fillStyle = '#bae6fd';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(kx, -14);
        ctx.lineTo(kx + 8, 0);
        ctx.lineTo(kx, 14);
        ctx.lineTo(kx - 8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Twin Owls of Athena (VS_BIRDS_DUO) orbiting familiars
    if (this.stats.vsBirdsDuoRank > 0) {
      for (let owlIdx = 0; owlIdx < 2; owlIdx++) {
        const ang = this.time * 2.4 + owlIdx * Math.PI;
        const ox = p.x + Math.cos(ang) * 76;
        const oy = p.y + Math.sin(ang) * 76 + Math.sin(this.time * 7 + owlIdx * 2) * 5;
        const flap = Math.sin(this.time * 16 + owlIdx * 2) * 5;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.fillStyle = owlIdx === 0 ? '#facc15' : '#6366f1';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.4;
        // Wings
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(-15, -6 + flap);
        ctx.lineTo(-11, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.lineTo(15, -6 + flap);
        ctx.lineTo(11, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Body
        ctx.beginPath();
        ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-2.5, -2, 1.8, 0, Math.PI * 2);
        ctx.arc(2.5, -2, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Icarus Pinions (VS_SHADOW_PINION) hovering feathers
    if (this.vsPinions.length > 0) {
      for (let fIdx = 0; fIdx < this.vsPinions.length; fIdx++) {
        const feather = this.vsPinions[fIdx];
        ctx.save();
        ctx.translate(feather.x, feather.y + Math.sin(this.time * 9 + fIdx) * 3);
        ctx.rotate(feather.angle);
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-7, -4.5);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-7, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Holy Aegis regenerating barrier ring
    if (p.holyShieldReady) {
      const pulseR = p.radius + 10 + Math.sin(this.time * 7) * 1.6;
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, pulseR, this.time * 1.4, this.time * 1.4 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    this.drawForgeBlessingVisuals(ctx);

    // Compact comic reload progress bar beneath player
    if (p.isReloading) {
      const barW = 38;
      const barH = 6;
      const bx = p.x - barW / 2;
      const by = p.y + p.radius + 14;
      const pct = clamp(1 - p.reloadTimer / Math.max(0.05, p.reloadDuration), 0, 1);
      ctx.fillStyle = '#0a0a0c';
      ctx.fillRect(bx - 1.5, by - 1.5, barW + 3, barH + 3);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx, by, barW, barH);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(bx, by, barW * pct, barH);
    }
  }

  private drawForgeBlessingVisuals(ctx: CanvasRenderingContext2D): void {
    const p = this.player;

    // 1. TEMPEST_CYCLONE_RING: 3 or 5 orbiting 3D emerald wind cyclone funnels
    if (this.stats.tempestCycloneRingRank > 0) {
      const count = this.stats.tempestCycloneRingRank >= 2 ? 5 : 3;
      const orbitR = 96;
      for (let c = 0; c < count; c++) {
        const ang = this.tempestCycloneAngle + (Math.PI * 2 * c) / count;
        const cx = p.x + Math.cos(ang) * orbitR;
        const cy = p.y + Math.sin(ang) * orbitR;
        ctx.save();
        ctx.translate(cx, cy);
        // 3D floor shadow ellipse beneath cyclone funnel
        ctx.globalAlpha = 0.36;
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.ellipse(0, 13, 18, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.95;
        ctx.fillStyle = 'rgba(52, 211, 153, 0.24)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 20, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        for (let ring = 0; ring < 3; ring++) {
          const z = ring * 8.5;
          const rx = 10 + ring * 4.5;
          const ry = rx * 0.48;
          const rot = this.time * (13 - ring * 2.5) + c * 1.3 + ring * 1.1;
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 4.8;
          ctx.beginPath();
          ctx.ellipse(0, -z, rx, ry, 0, rot, rot + Math.PI * 1.45);
          ctx.stroke();

          ctx.strokeStyle = ring === 2 ? '#ecfdf5' : '#34d399';
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }
        ctx.fillStyle = '#ecfdf5';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, -18, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 2. SPIRIT_VALKYRIE: hovering golden winged Nike Valkyrie emblems
    if (this.stats.spiritValkyrieRank > 0) {
      const count = this.stats.spiritValkyrieRank >= 2 ? 2 : 1;
      for (let v = 0; v < count; v++) {
        const oAng = this.valkyrieOrbitAngle + (Math.PI * 2 * v) / count;
        const vx = p.x + Math.cos(oAng) * 58;
        const vy = p.y + Math.sin(oAng) * 58 - 18 + Math.sin(this.time * 7 + v * 2) * 3.5;
        const flap = Math.sin(this.time * 15 + v * 2) * 4.5;
        ctx.save();
        ctx.translate(vx, vy);
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.2;
        // Left & Right golden wings
        ctx.beginPath();
        ctx.moveTo(-3, 0);
        ctx.lineTo(-16, -7 + flap);
        ctx.lineTo(-11, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(3, 0);
        ctx.lineTo(16, -7 + flap);
        ctx.lineTo(11, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Spirit core + halo
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, -10, 6, 2.2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. BLOOD_MOON_FRENZY: glowing crimson Blood Moon crescent halo while active
    if (this.bloodMoonActiveTimer > 0) {
      const alpha = clamp(this.bloodMoonActiveTimer / 0.5, 0.25, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 20 + Math.sin(this.time * 14) * 2, 0, Math.PI * 2);
      ctx.stroke();

      // Overhead crimson crescent moon
      ctx.translate(p.x, p.y - p.radius - 24);
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 10, -Math.PI * 0.7, Math.PI * 0.7);
      ctx.arc(4, 0, 8, Math.PI * 0.6, -Math.PI * 0.6, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 4. TITAN_COLOSSUS_SURGE: pulsing emerald-gold titanic rune ring while active
    if (this.titanSurgeActiveTimer > 0) {
      const r = p.radius + 26 + Math.sin(this.time * 11) * 3;
      ctx.save();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([12, 6]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, this.time * 2.5, this.time * 2.5 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r - 5, -this.time * 1.8, -this.time * 1.8 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. VS_ATTRACTOR_ORB magnet vacuum flash ring
    if (this.vsMagnetFlashTimer > 0) {
      const t = 1 - clamp(this.vsMagnetFlashTimer / 0.55, 0, 1);
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 16 + t * 115, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Existing Passive/Stat/Combat Forge Blessings — crisp lightweight comic signifiers
    if (this.relics.TEMPERED_EDGE > 0) {
      ctx.save();
      for (let i = 0; i < 2; i++) {
        const a = this.time * 2.6 + i * Math.PI;
        const gx = p.x + Math.cos(a) * (p.radius + 15);
        const gy = p.y + Math.sin(a) * (p.radius + 15);
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(gx, gy - 4.5);
        ctx.lineTo(gx + 3.2, gy);
        ctx.lineTo(gx, gy + 4.5);
        ctx.lineTo(gx - 3.2, gy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    if (this.relics.QUICKSILVER_STEP > 0 && Math.hypot(p.vx, p.vy) > 60) {
      const moveAng = Math.atan2(p.vy, p.vx);
      ctx.save();
      ctx.translate(p.x - Math.cos(moveAng) * 20, p.y - Math.sin(moveAng) * 20);
      ctx.rotate(moveAng);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-6, -6);
      ctx.lineTo(0, 0);
      ctx.lineTo(-6, 6);
      ctx.stroke();
      ctx.restore();
    }

    if (this.relics.BULWARK_CREST > 0) {
      ctx.save();
      for (let b = 0; b < 3; b++) {
        const a = -this.time * 1.4 + (Math.PI * 2 * b) / 3;
        const bx = p.x + Math.cos(a) * (p.radius + 14);
        const by = p.y + Math.sin(a) * (p.radius + 14);
        ctx.fillStyle = '#34d399';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(bx - 3, by - 3);
        ctx.lineTo(bx + 3, by - 3);
        ctx.lineTo(bx + 3, by + 1);
        ctx.lineTo(bx, by + 4.5);
        ctx.lineTo(bx - 3, by + 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    if (this.relics.WHIRLWIND_REACH > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
      ctx.lineWidth = 2;
      for (let w = 0; w < 2; w++) {
        const sa = this.time * 3.8 + w * Math.PI;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + 20, sa, sa + 0.85);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (this.relics.HEPHAESTUS_FORGE > 0) {
      ctx.save();
      for (let e = 0; e < 3; e++) {
        const a = this.time * 2.9 + (Math.PI * 2 * e) / 3;
        const ex = p.x + Math.cos(a) * (p.radius + 16);
        const ey = p.y + Math.sin(a) * (p.radius + 16) - Math.abs(Math.sin(this.time * 6 + e)) * 5;
        ctx.fillStyle = e % 2 === 0 ? '#f97316' : '#facc15';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (this.stats.chronosEchoRank > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 12, this.time * 1.5, this.time * 1.5 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (this.stats.dionysusFrenzyRank > 0 && this.comboCount >= 3) {
      const pips = Math.min(5, Math.floor(this.comboCount / 4) + 1);
      ctx.save();
      for (let d = 0; d < pips; d++) {
        const a = -this.time * 3.5 + (Math.PI * 2 * d) / pips;
        ctx.fillStyle = d % 2 === 0 ? '#c084fc' : '#facc15';
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * (p.radius + 18), p.y + Math.sin(a) * (p.radius + 18), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (this.stats.nikeTriumphRank > 0 && p.hp >= p.maxHp * 0.75) {
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - p.radius - 11, 11, 4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (this.stats.heraSovereigntyRank > 0) {
      ctx.save();
      const ha = this.time * 1.8;
      const hx = p.x + Math.cos(ha) * (p.radius + 22);
      const hy = p.y + Math.sin(ha) * (p.radius + 22) - 4;
      ctx.fillStyle = '#2dd4bf';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(hx, hy, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (this.relics.TORCH_MAGNET > 0 || this.stats.vsAttractorRank > 0) {
      ctx.save();
      const ta = -this.time * 2.1 + 1.2;
      const tx = p.x + Math.cos(ta) * (p.radius + 21);
      const ty = p.y + Math.sin(ta) * (p.radius + 21);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(tx, ty, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (this.stats.vsSpinachRank > 0) {
      ctx.save();
      for (let m = 0; m < 2; m++) {
        const phase = (this.time * 1.6 + m * 0.5) % 1;
        const mx = p.x + (m === 0 ? -12 : 12);
        const my = p.y + 8 - phase * 26;
        ctx.globalAlpha = 1 - phase;
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(mx, my, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (this.stats.vsCloverRank > 0) {
      ctx.save();
      const ca = this.time * 2.3 + 2.4;
      const cx = p.x + Math.cos(ca) * (p.radius + 20);
      const cy = p.y + Math.sin(ca) * (p.radius + 20);
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let pt = 0; pt < 8; pt++) {
        const r = pt % 2 === 0 ? 4.8 : 2;
        const a = (Math.PI * pt) / 4;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (pt === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (
      this.spartanRoarTimer > 0 ||
      this.riposteTimer > 0 ||
      this.catchSurgeTimer > 0 ||
      this.laconiaFuryTimer > 0 ||
      this.shifterFuryTimer > 0 ||
      this.lyreTempoStacks > 0
    ) {
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let s = 0; s < 6; s++) {
        const a = this.time * 6 + (Math.PI * 2 * s) / 6;
        const r1 = p.radius + 11;
        const r2 = p.radius + 17;
        ctx.moveTo(p.x + Math.cos(a) * r1, p.y + Math.sin(a) * r1);
        ctx.lineTo(p.x + Math.cos(a) * r2, p.y + Math.sin(a) * r2);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawOrbitingBlades(ctx: CanvasRenderingContext2D, hasVortex: boolean): void {
    const p = this.player;
    const vortexCount = hasVortex ? 4 : 0;
    const astralCount = this.stats.phantomBlades;
    const bladeCount = vortexCount + astralCount;
    if (bladeCount <= 0) return;

    const orbitR = hasVortex ? 74 : 68;

    ctx.save();
    // Subtle inked vortex track ring + inner shimmer ring
    ctx.strokeStyle = hasVortex ? 'rgba(192, 132, 252, 0.42)' : 'rgba(250, 204, 21, 0.34)';
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, orbitR, this.swordSpinAngle, this.swordSpinAngle + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let b = 0; b < bladeCount; b++) {
      const ang = this.swordSpinAngle + (Math.PI * 2 * b) / bladeCount;
      const sx = p.x + Math.cos(ang) * orbitR;
      const sy = p.y + Math.sin(ang) * orbitR;
      const isAstral = b >= vortexCount;

      // Spinning Gladius Sword pointing tangentially along rotation
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(ang + Math.PI / 2);

      // Blade aura halo
      ctx.fillStyle = isAstral ? 'rgba(56, 189, 248, 0.32)' : 'rgba(192, 132, 252, 0.32)';
      ctx.beginPath();
      ctx.ellipse(3, 0, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Blade body
      ctx.fillStyle = isAstral ? '#fef9c3' : '#faf3e0';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, -4);
      ctx.lineTo(14, -3.5);
      ctx.lineTo(24, 0);
      ctx.lineTo(14, 3.5);
      ctx.lineTo(-14, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Astral sky-cyan or Vortex purple fuller & gold crossguard
      ctx.strokeStyle = isAstral ? '#0284c7' : '#a855f7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(13, 0);
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-16, -8, 5, 16);
      ctx.strokeRect(-16, -8, 5, 16);

      ctx.restore();
    }

    ctx.restore();
  }

  private drawAchillesBladestorm(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    const rank = this.stats.achillesBladestormRank;
    const el = this.equippedElement;
    const elMeta = el ? ELEMENTAL_WEAPONS.SWORD[el] : null;
    const elReachMult = el === 'VENOM' ? 1.18 : 1;
    const baseR = 118 * this.stats.attackRangeMult * elReachMult * (rank >= 2 ? 1.25 : 1.0);

    const elapsed = 2.0 - this.achillesBladestormTimer;
    const rampIn = clamp(elapsed / 0.12, 0.25, 1);
    const rampOut = clamp(this.achillesBladestormTimer / 0.24, 0, 1);
    const env = Math.min(rampIn, rampOut);
    const stormR = baseR * (0.88 + 0.12 * rampIn);
    const spin = this.achillesBladestormSpinAngle;

    const primaryCol = elMeta ? elMeta.color : '#38bdf8';
    const accentCol = elMeta ? elMeta.glowColor : '#facc15';

    ctx.save();
    ctx.translate(p.x, p.y - this.getAchillesLeapAirborneZ());
    ctx.globalAlpha = 0.92 * env;

    // 1. Ground Cyclone Shadow & Spinning Wind Ring
    ctx.save();
    ctx.scale(1, 0.78);
    ctx.fillStyle = 'rgba(10, 10, 12, 0.24)';
    ctx.beginPath();
    ctx.arc(0, 10, stormR * 0.96, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = primaryCol;
    ctx.globalAlpha = 0.42 * env;
    ctx.lineWidth = 4;
    ctx.setLineDash([18, 12]);
    ctx.beginPath();
    ctx.arc(0, 4, stormR * 0.62, -spin * 1.4, -spin * 1.4 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 2. Twin Overlapping Tapered 250-degree Comic Ribbon Slash Trails
    for (let layer = 0; layer < 2; layer++) {
      const leadAng = spin + layer * Math.PI;
      const tailLen = Math.PI * 1.38;
      const layerR = stormR * (layer === 0 ? 0.88 : 0.74);
      const ribbonCol = layer === 0 ? primaryCol : accentCol;
      const segs = 14;

      // Bold black comic outer ribbon
      for (let i = 0; i < segs; i++) {
        const u0 = i / segs;
        const u1 = (i + 1) / segs;
        const a0 = leadAng - (1 - u0) * tailLen;
        const a1 = leadAng - (1 - u1) * tailLen;
        const w = (14 + 10 * u1) * u1 * env;

        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = w + 5.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, layerR, a0, a1);
        ctx.stroke();

        ctx.strokeStyle = ribbonCol;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.arc(0, 0, layerR, a0, a1);
        ctx.stroke();

        if (u1 > 0.45) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1.5, w * 0.34);
          ctx.beginPath();
          ctx.arc(0, 0, layerR + w * 0.18, a0, a1);
          ctx.stroke();
        }
      }
    }

    // 3. Orbiting Razor Crescent Shock Blades along Perimeter
    const crescentCount = rank >= 2 ? 4 : 3;
    for (let c = 0; c < crescentCount; c++) {
      const ca = spin + (Math.PI * 2 * c) / crescentCount;
      ctx.save();
      ctx.rotate(ca);
      ctx.translate(stormR * 0.94, 0);
      ctx.fillStyle = c % 2 === 0 ? '#ffffff' : accentCol;
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.quadraticCurveTo(-4, -15, -14, -22);
      ctx.quadraticCurveTo(-2, -6, -2, 0);
      ctx.quadraticCurveTo(-2, 6, -14, 22);
      ctx.quadraticCurveTo(-4, 15, 10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 4. Blade-Tip Starburst Flash & High-Speed Radial Wind Streaks
    const tipX = Math.cos(spin) * stormR * 0.88;
    const tipY = Math.sin(spin) * stormR * 0.88;
    const starR = 14 * env;
    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(spin * 2);
    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = '#0a0a0c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      const rad = i % 2 === 0 ? starR : starR * 0.38;
      const sx = Math.cos(a) * rad;
      const sy = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  private drawPhalanxShields(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    const rank = this.stats.aegisPhalanxRank;
    const shieldCount = 1 + rank * 2;
    const orbitR = 54;
    const blinkAlpha =
      this.phalanxShieldTimer < 0.65
        ? 0.45 + 0.55 * Math.abs(Math.sin(this.phalanxShieldTimer * 18))
        : 1;

    ctx.save();
    ctx.globalAlpha = blinkAlpha;

    // Protective azure & gold phalanx energy ring
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.46)';
    ctx.lineWidth = 4.5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, orbitR, this.phalanxSpinAngle, this.phalanxSpinAngle + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let s = 0; s < shieldCount; s++) {
      const ang = this.phalanxSpinAngle + (Math.PI * 2 * s) / shieldCount;
      const sx = p.x + Math.cos(ang) * orbitR;
      const sy = p.y + Math.sin(ang) * orbitR;

      // Comic Greek Aspis Shield facing outward
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(ang);

      // Curved bronze/gold outer rim
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Azure Aegis shield face
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(1, 0, 5.2, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Central golden boss
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(1.5, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    ctx.restore();
  }

  private drawEnemies(ctx: CanvasRenderingContext2D): void {
    for (const e of this.enemies) {
      if (!this.isInView(e.x, e.y, e.isBoss ? e.radius + 120 : e.radius + 70)) continue;
      ctx.save();
      ctx.globalAlpha = e.spawnAlpha;

      // Hard Ink Offset Shadow
      ctx.fillStyle = '#0a0a0c';
      ctx.beginPath();
      ctx.arc(e.x + 5, e.y + 7, e.radius + 1, 0, Math.PI * 2);
      ctx.fill();

      // Frenzied Elite Post-1-Minute Aura Ring
      if (e.isElite && !e.isBoss) {
        const elitePulse = 1 + Math.sin(this.time * 10 + e.id) * 0.08;
        ctx.save();
        ctx.strokeStyle = '#ef4444';
        ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        const spikes = 10;
        for (let s = 0; s < spikes * 2; s++) {
          const r = (s % 2 === 0 ? e.radius * 1.42 : e.radius * 1.12) * elitePulse;
          const a = (Math.PI * s) / spikes + this.time * 2.4;
          if (s === 0) ctx.moveTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r);
          else ctx.lineTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Phase 2 Enrage Jagged Comic Aura
      if (e.isBoss && e.phase === 2) {
        const pulse = 1 + Math.sin(this.time * 12) * 0.08;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        const spikes = 14;
        for (let s = 0; s < spikes * 2; s++) {
          const r = (s % 2 === 0 ? e.radius * 1.55 : e.radius * 1.15) * pulse;
          const a = (Math.PI * s) / spikes + this.time * 2;
          if (s === 0) ctx.moveTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r);
          else ctx.lineTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      if (e.isBoss) {
        drawBoss3DModel(ctx, { enemy: e, time: this.time });
      } else if (e.kind === 'STYGIAN_REAPER' || e.kind === 'FORGE_CRUSHER') {
        drawMinion3DModel(ctx, { enemy: e, time: this.time });
      } else {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.facing);
        ctx.scale(e.squashX, e.squashY);

        const flash = e.hitFlashTimer > 0;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineJoin = 'round';

      if (e.kind === 'STALKER') {
        // Harpy Fury — Layered feathered wings, tail fan, clawed golden talons, glaring eyes & hooked beak
        const flap = Math.sin(this.time * 17 + e.id) * 5;
        // Feathered Tail Fan
        ctx.fillStyle = flash ? '#ffffff' : '#881337';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(-22, -7);
        ctx.lineTo(-19, 0);
        ctx.lineTo(-22, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Outer Primary Wings
        ctx.fillStyle = flash ? '#ffffff' : '#9f1239';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(3, -5);
        ctx.lineTo(-9, -27 + flap);
        ctx.lineTo(-20, -17 + flap * 0.6);
        ctx.lineTo(-13, -5);
        ctx.lineTo(-20, 17 - flap * 0.6);
        ctx.lineTo(-9, 27 - flap);
        ctx.lineTo(3, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner Crimson Feather Layer
        if (!flash) {
          ctx.fillStyle = '#fb7185';
          ctx.beginPath();
          ctx.moveTo(1, -4);
          ctx.lineTo(-7, -18 + flap * 0.7);
          ctx.lineTo(-13, -10 + flap * 0.4);
          ctx.lineTo(-9, 0);
          ctx.lineTo(-13, 10 - flap * 0.4);
          ctx.lineTo(-7, 18 - flap * 0.7);
          ctx.lineTo(1, 4);
          ctx.closePath();
          ctx.fill();
        }

        // Golden Forward Talons
        ctx.fillStyle = flash ? '#ffffff' : '#facc15';
        ctx.lineWidth = 2.2;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(9, side * 7);
          ctx.lineTo(18, side * 10);
          ctx.lineTo(14, side * 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Feathered Body & Head Crest
        ctx.fillStyle = flash ? '#ffffff' : '#e11d48';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Hooked Golden Beak
        ctx.fillStyle = flash ? '#ffffff' : '#facc15';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(10, -5);
        ctx.lineTo(24, 0);
        ctx.lineTo(10, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Fierce Glowing Yellow Harpy Eyes
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(6, -5.2, 2.3, 0, Math.PI * 2);
        ctx.arc(6, 5.2, 2.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'BASTION') {
        // Spartoi Hoplite — Armored skeleton warrior, ash spear, bronze straps, Corinthian helm & ornate Aspis
        const stride = Math.sin(this.time * 10 + e.id) * 3;
        // Striding Iron Greaves
        ctx.fillStyle = flash ? '#ffffff' : '#334155';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(3 + stride, -11, 5.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(3 - stride, 11, 5.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Wooden Spear Shaft + Leaf-Shaped Steel Tip
        ctx.fillStyle = '#78350f';
        ctx.lineWidth = 2.5;
        ctx.fillRect(-4, 12, 30, 4);
        ctx.strokeRect(-4, 12, 30, 4);

        ctx.fillStyle = flash ? '#ffffff' : '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(26, 9.5);
        ctx.lineTo(40, 14);
        ctx.lineTo(26, 18.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Iron Scale Cuirass + Shoulder Pauldrons
        ctx.fillStyle = flash ? '#ffffff' : '#475569';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = flash ? '#ffffff' : '#94a3b8';
        ctx.lineWidth = 2.8;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(-2, side * (e.radius * 0.7), 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Bronze Corinthian Helm, Visor Slit & Crimson Crest
        ctx.fillStyle = flash ? '#ffffff' : '#d97706';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(1, 0, e.radius * 0.62, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.arc(6, 0, 6.2, -0.8, 0.8);
        ctx.fill();

        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(8, -3, 1.5, 0, Math.PI * 2);
        ctx.arc(8, 3, 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-10, -3.2, 19, 6.4);
        ctx.lineWidth = 2;
        ctx.strokeRect(-10, -3.2, 19, 6.4);

        // Front Greek Aspis Shield Arc with Rivets
        if (e.state !== 'STAGGERED') {
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 12;
          ctx.beginPath();
          ctx.arc(0, 0, e.radius + 5.5, -e.shieldArc * 0.5, e.shieldArc * 0.5);
          ctx.stroke();

          ctx.strokeStyle = flash ? '#ffffff' : '#d97706';
          ctx.lineWidth = 6.5;
          ctx.stroke();

          ctx.strokeStyle = flash ? '#ffffff' : '#fef08a';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      } else if (e.kind === 'ACOLYTE') {
        // Gorgon Hexer — Jade serpent-haired caster with tattered robes, detailed viper hair & glowing staff
        const winding = e.state === 'WINDUP';
        // Tattered Cultist Cloak Tail
        ctx.fillStyle = flash ? '#ffffff' : '#14532d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-5, -13);
        ctx.lineTo(-22, -9);
        ctx.lineTo(-17, 0);
        ctx.lineTo(-22, 9);
        ctx.lineTo(-5, 13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 5 Detailed Hair Snakes with Tiny Viper Heads
        for (let s = 0; s < 5; s++) {
          const baseAng = -1.7 + s * 0.85;
          const wiggle = Math.sin(this.time * 9 + s * 1.4 + e.id) * 4.5;
          const midX = Math.cos(baseAng) * (e.radius + 4) + wiggle * 0.3;
          const midY = Math.sin(baseAng) * (e.radius + 4) - wiggle * 0.3;
          const sx = Math.cos(baseAng) * (e.radius + 11);
          const sy = Math.sin(baseAng) * (e.radius + 11) + wiggle * 0.4;
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 5.5;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(midX, midY, sx, sy);
          ctx.stroke();
          ctx.strokeStyle = flash ? '#ffffff' : '#22c55e';
          ctx.lineWidth = 2.8;
          ctx.stroke();

          ctx.fillStyle = flash ? '#ffffff' : '#84cc16';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Robed Torso & Hood
        ctx.fillStyle = flash ? '#ffffff' : '#15803d';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Hood Shadow & Glowing Venom Eyes
        ctx.fillStyle = '#052e16';
        ctx.beginPath();
        ctx.arc(5, 0, e.radius * 0.52, -1.1, 1.1);
        ctx.fill();
        ctx.fillStyle = winding ? '#fef08a' : '#a3e635';
        ctx.beginPath();
        ctx.arc(8, -4, 2.2, 0, Math.PI * 2);
        ctx.arc(8, 4, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Gnarled Staff Shaft & Glowing Venom Orb
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-6, 8);
        ctx.lineTo(e.radius + 8, 9);
        ctx.stroke();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        ctx.fillStyle = '#a3e635';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(e.radius + 9, 9, winding ? 8 : 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(e.radius + 10, 8, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'CHARGER') {
        // Cretan Minotaur — Muscular bull-headed beast with leather harness, bristled mane, glaring eyes & ivory horns
        const stride = Math.sin(this.time * 13 + e.id) * 4;
        // Heavy Cloven Hooves
        ctx.fillStyle = '#1c1917';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.4;
        for (const [hx, hy] of [
          [6 + stride, -17],
          [6 - stride, 17],
        ]) {
          ctx.beginPath();
          ctx.ellipse(hx, hy, 5.5, 3.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Muscular Bull Torso
        ctx.fillStyle = flash ? '#ffffff' : '#7c2d12';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Iron-Studded Shoulder Harness & Mane
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-10, -14);
        ctx.lineTo(4, 14);
        ctx.moveTo(-10, 14);
        ctx.lineTo(4, -14);
        ctx.stroke();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Snout & Gold Nose Ring
        ctx.fillStyle = flash ? '#ffffff' : '#9a3412';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(e.radius * 0.55, 0, 10.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Flared Nostrils
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.arc(e.radius * 0.78, -3.5, 1.8, 0, Math.PI * 2);
        ctx.arc(e.radius * 0.78, 3.5, 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(e.radius * 0.96, 0, 4.8, 0, Math.PI * 2);
        ctx.stroke();

        // Curved Ivory Bull Horns with Shaded Base
        ctx.strokeStyle = '#0a0a0c';
        ctx.fillStyle = flash ? '#ffffff' : '#faf3e0';
        ctx.lineWidth = 3;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(6, side * 15);
          ctx.quadraticCurveTo(22, side * 29, 33, side * 16);
          ctx.lineTo(15, side * 7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Fierce Glowing Crimson Bull Eyes
        ctx.fillStyle = e.state === 'WINDUP' ? '#fef08a' : '#ef4444';
        ctx.beginPath();
        ctx.arc(10, -7, 2.6, 0, Math.PI * 2);
        ctx.arc(10, 7, 2.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'SATYR') {
        // Satyr Skirmisher — Woodland archer with arrow quiver, pointed ears, ram horns, taut bow & blazing arrow
        // Arrow Quiver on Back
        ctx.fillStyle = '#78350f';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.4;
        ctx.save();
        ctx.translate(-9, -6);
        ctx.rotate(-0.45);
        ctx.fillRect(-4, -7, 8, 14);
        ctx.strokeRect(-4, -7, 8, 14);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-2, -10, 4, 3.5);
        ctx.restore();

        // Pointed Woodland Ears
        ctx.fillStyle = flash ? '#ffffff' : '#d97706';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.2;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(1, side * 12);
          ctx.lineTo(-4, side * 20);
          ctx.lineTo(6, side * 14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        ctx.fillStyle = flash ? '#ffffff' : '#b45309';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Swept Ridged Ram Horns
        ctx.fillStyle = flash ? '#ffffff' : '#fef3c7';
        ctx.lineWidth = 2.5;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(2, side * 11);
          ctx.quadraticCurveTo(-12, side * 24, -19, side * 10);
          ctx.lineTo(-4, side * 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Glowing Amber Eyes
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(7, -4.5, 2.2, 0, Math.PI * 2);
        ctx.arc(7, 4.5, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Taut Bowstring + Drawn Golden Bow + Blazing Arrow
        const bowPull = e.state === 'WINDUP' ? -3 : 2;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(13, -13);
        ctx.lineTo(bowPull, 0);
        ctx.lineTo(13, 13);
        ctx.stroke();

        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.arc(e.radius * 0.45, 0, 14.5, -1.1, 1.1);
        ctx.stroke();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(bowPull, 0);
        ctx.lineTo(e.radius + 13, 0);
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(e.radius + 10, -3.5);
        ctx.lineTo(e.radius + 17, 0);
        ctx.lineTo(e.radius + 10, 3.5);
        ctx.closePath();
        ctx.fill();
      } else if (e.kind === 'SIREN') {
        // Siren Caller — Aquatic sea-crest, iridescent layered tail/fins, pearl circlet & glowing abyssal orb
        const finWave = Math.sin(this.time * 11 + e.id) * 4;
        // Flowing Sea-Serpent Tail
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.quadraticCurveTo(-22, finWave, -32, -finWave * 0.7);
        ctx.stroke();
        ctx.strokeStyle = flash ? '#ffffff' : '#0e7490';
        ctx.lineWidth = 7;
        ctx.stroke();

        // Swept Translucent Sea Fins
        ctx.fillStyle = flash ? '#ffffff' : '#0891b2';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(2, -e.radius * 0.72);
        ctx.lineTo(-16, -24 + finWave);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-16, 24 - finWave);
        ctx.lineTo(2, e.radius * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Scaled Sea-Witch Body
        ctx.fillStyle = flash ? '#ffffff' : '#06b6d4';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Pearl Tiara & Glowing Cyan Eyes
        ctx.strokeStyle = '#cffafe';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(3, 0, e.radius * 0.56, -1.05, 1.05);
        ctx.stroke();

        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(8, -4.5, 2.3, 0, Math.PI * 2);
        ctx.arc(8, 4.5, 2.3, 0, Math.PI * 2);
        ctx.fill();

        // Glowing Pearl Focus & Energy Ring
        ctx.fillStyle = '#67e8f9';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(e.radius + 7, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(e.radius + 8, -1.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'CYCLOPS_BRUTE') {
        // Talos Automaton — Riveted bronze colossus, articulated spiked fists, armor seams & furnace eye-core
        const punch = Math.sin(this.time * 9 + e.id) * 4;
        // Rear Exhaust Vents
        ctx.fillStyle = '#7c2d12';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.5;
        ctx.fillRect(-e.radius - 4, -12, 8, 7);
        ctx.strokeRect(-e.radius - 4, -12, 8, 7);
        ctx.fillRect(-e.radius - 4, 5, 8, 7);
        ctx.strokeRect(-e.radius - 4, 5, 8, 7);

        // Riveted Bronze Chassis
        ctx.fillStyle = flash ? '#ffffff' : '#92400e';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Armor Plate Seam Lines & Brass Rivets
        if (!flash) {
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, e.radius - 6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#facc15';
          for (let r = 0; r < 6; r++) {
            const ra = (Math.PI * 2 * r) / 6;
            ctx.beginPath();
            ctx.arc(Math.cos(ra) * (e.radius - 6), Math.sin(ra) * (e.radius - 6), 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Twin Heavy Bronze Gauntlet Fists with Knuckle Spikes
        ctx.fillStyle = flash ? '#ffffff' : '#d97706';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3.5;
        for (const [fx, fy] of [
          [11 + punch, -e.radius + 1],
          [11 - punch, e.radius - 1],
        ]) {
          ctx.beginPath();
          ctx.arc(fx, fy, 10.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Glowing Molten Forge Furnace Core / Visor Eye
        ctx.fillStyle = '#f97316';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(7, 0, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(8, 0, 4.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'MYRMIDON') {
        // Myrmidon Berserker — Tattered war-cloak, spiky pauldrons, twin serrated kopis blades & visor eyes
        // Tattered Crimson War-Cloak
        ctx.fillStyle = flash ? '#ffffff' : '#7f1d1d';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-4, -12);
        ctx.lineTo(-22, -10);
        ctx.lineTo(-18, 0);
        ctx.lineTo(-22, 10);
        ctx.lineTo(-4, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Twin Curved Kopis Blades with Fuller Highlights
        ctx.fillStyle = flash ? '#ffffff' : '#f8fafc';
        ctx.lineWidth = 2.6;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(4, side * 13);
          ctx.quadraticCurveTo(23, side * 21, 33, side * 8);
          ctx.lineTo(14, side * 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Dark Obsidian & Crimson Cuirass
        ctx.fillStyle = flash ? '#ffffff' : '#991b1b';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Spiked Gold Shoulder Pauldrons
        ctx.fillStyle = flash ? '#ffffff' : '#d97706';
        ctx.lineWidth = 2.5;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(-2, side * 11, 6.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Helm Visor + Glowing Eyes + Gold Plumed Crest
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.arc(5, 0, 6.5, -0.85, 0.85);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(8, -2.8, 1.6, 0, Math.PI * 2);
        ctx.arc(8, 2.8, 1.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = flash ? '#ffffff' : '#facc15';
        ctx.lineWidth = 2.4;
        ctx.fillRect(-11, -3.5, 21, 7);
        ctx.strokeRect(-11, -3.5, 21, 7);
      } else if (e.kind === 'CENTAUR') {
        // Centaur Lancer — Animated hooves, flowing horse tail, leather saddle, pelta shield, helm & cavalry lance
        const gallop = Math.sin(this.time * 16 + e.id) * 5;
        const tailWag = Math.sin(this.time * 10 + e.id) * 6;
        // Flowing Horse Tail
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-24, 0);
        ctx.quadraticCurveTo(-34, tailWag * 0.7, -42, -tailWag);
        ctx.stroke();
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 4.5;
        ctx.stroke();

        // Galloping Equine Hooves
        ctx.fillStyle = '#1c1917';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.2;
        for (const [hx, hy] of [
          [11 + gallop, -13],
          [11 - gallop, 13],
          [-14 - gallop, -12],
          [-14 + gallop, 12],
        ]) {
          ctx.beginPath();
          ctx.ellipse(hx, hy, 4.5, 2.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Long Bronze Spear protruding forward
        ctx.fillStyle = '#78350f';
        ctx.lineWidth = 2.5;
        ctx.fillRect(-6, 11, 34, 4);
        ctx.strokeRect(-6, 11, 34, 4);

        ctx.fillStyle = flash ? '#ffffff' : '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(28, 7.5);
        ctx.lineTo(46, 13);
        ctx.lineTo(28, 18.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Equine Body Oval + Crimson Saddle Cloth
        ctx.fillStyle = flash ? '#ffffff' : '#78350f';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(-4, 0, e.radius * 1.15, e.radius * 0.78, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (!flash) {
          ctx.fillStyle = '#991b1b';
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(-8, 0, 10, 11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Off-hand Pelta Shield
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(8, -13, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Bronze Warrior Torso, Visor & Plumed Crest
        ctx.fillStyle = flash ? '#ffffff' : '#d97706';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(7, 0, e.radius * 0.56, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.arc(11, 0, 5, -0.75, 0.75);
        ctx.fill();

        ctx.fillStyle = '#dc2626';
        ctx.lineWidth = 2;
        ctx.fillRect(0, -3, 13, 6);
        ctx.strokeRect(0, -3, 13, 6);
      } else if (e.kind === 'HYDRA_SPAWN') {
        // Lernean Stalker — Whipping tail, splayed claws, dorsal ridge scales, acid frills & snapping fangs
        const tailWag = Math.sin(this.time * 16 + e.id) * 6;
        const stride = Math.sin(this.time * 16 + e.id) * 3.5;
        // Whipping Scaled Tail
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 7.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.quadraticCurveTo(-20, tailWag, -28, -tailWag * 0.6);
        ctx.stroke();
        ctx.strokeStyle = flash ? '#ffffff' : '#15803d';
        ctx.lineWidth = 4;
        ctx.stroke();

        // 4 Splayed Reptile Claws
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 4.5;
        for (const [x1, y1, x2, y2] of [
          [5, -8, 10 + stride, -17],
          [5, 8, 10 - stride, 17],
          [-6, -8, -9 - stride, -17],
          [-6, 8, -9 + stride, 17],
        ]) {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
        ctx.strokeStyle = flash ? '#ffffff' : '#22c55e';
        ctx.lineWidth = 2.2;
        for (const [x1, y1, x2, y2] of [
          [5, -8, 10 + stride, -17],
          [5, 8, 10 - stride, 17],
          [-6, -8, -9 - stride, -17],
          [-6, 8, -9 + stride, 17],
        ]) {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }

        // Jagged Venom Frills
        ctx.fillStyle = flash ? '#ffffff' : '#84cc16';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-2, -12);
        ctx.lineTo(-17, -16);
        ctx.lineTo(-11, 0);
        ctx.lineTo(-17, 16);
        ctx.lineTo(-2, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Scaled Body + Dorsal Spots
        ctx.fillStyle = flash ? '#ffffff' : '#16a34a';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (!flash) {
          ctx.fillStyle = '#bef264';
          for (const sx of [-6, 0]) {
            ctx.beginPath();
            ctx.arc(sx, 0, 2.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Flicking Forked Tongue
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(13, 0);
        ctx.lineTo(22, 0);
        ctx.lineTo(25, -2.5);
        ctx.moveTo(22, 0);
        ctx.lineTo(25, 2.5);
        ctx.stroke();

        // Snapping Ivory Fangs & Glowing Reptile Eyes
        ctx.fillStyle = flash ? '#ffffff' : '#fef9c3';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.2;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(9, side * 8);
          ctx.lineTo(23, side * 4);
          ctx.lineTo(10, side * 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(7, -5, 2.6, 0, Math.PI * 2);
        ctx.arc(7, 5, 2.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'ARACHNE') {
        // Arachne Weaver — 8-legged comic Greek spider with violet abdomen, hourglass mark & fangs
        // 4 pairs of jointed scuttling legs
        for (let side = -1; side <= 1; side += 2) {
          for (let leg = 0; leg < 4; leg++) {
            const stride = Math.sin(this.time * 15 + e.id + leg * 1.4 + (side > 0 ? 0 : Math.PI)) * 3.5;
            const baseX = 7 - leg * 5.5;
            const midX = baseX + (1.5 - leg) * 4 + stride * 0.5;
            const midY = side * (e.radius + 7);
            const tipX = baseX + (1.5 - leg) * 8 + stride;
            const tipY = side * (e.radius + 14);

            ctx.strokeStyle = '#0a0a0c';
            ctx.lineWidth = 5.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(baseX, side * 5);
            ctx.lineTo(midX, midY);
            ctx.lineTo(tipX, tipY);
            ctx.stroke();

            ctx.strokeStyle = flash ? '#ffffff' : '#6b21a8';
            ctx.lineWidth = 2.5;
            ctx.stroke();
          }
        }

        // Bulbous Abdomen (rear)
        ctx.fillStyle = flash ? '#ffffff' : '#3b0764';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(-9, 0, 13.5, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Crimson Hourglass Emblem on abdomen
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.moveTo(-14, -4);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-14, 4);
        ctx.lineTo(-6, 4);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-6, -4);
        ctx.closePath();
        ctx.fill();

        // Cephalothorax (front head)
        ctx.fillStyle = flash ? '#ffffff' : '#581c87';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(8, 0, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Front Mandibles / Chelicerae
        ctx.fillStyle = flash ? '#ffffff' : '#faf3e0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(15, -6);
        ctx.lineTo(23, -3);
        ctx.lineTo(16, -1.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(15, 6);
        ctx.lineTo(23, 3);
        ctx.lineTo(16, 1.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Cluster of glowing spider eyes
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(13, -3.5, 2.2, 0, Math.PI * 2);
        ctx.arc(13, 3.5, 2.2, 0, Math.PI * 2);
        ctx.arc(10, -5.5, 1.6, 0, Math.PI * 2);
        ctx.arc(10, 5.5, 1.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'MINOTAUR_AXE') {
        // Labrys Minotaur — Dark umber bull warrior with bronze pauldron, horns & double-headed battle-axe
        // Hold Double-Headed Labrys Axe when ready or winding up
        if (e.state !== 'RECOVER') {
          ctx.save();
          const windOffset = e.state === 'WINDUP' ? -0.55 : 0.25;
          ctx.translate(6, 17);
          ctx.rotate(windOffset);

          // Wooden Haft
          ctx.fillStyle = '#92400e';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2.5;
          ctx.fillRect(-16, -2.5, 36, 5);
          ctx.strokeRect(-16, -2.5, 36, 5);

          // Double Crescent Labrys Blades
          ctx.fillStyle = flash ? '#ffffff' : '#e2e8f0';
          ctx.beginPath();
          ctx.moveTo(8, -14);
          ctx.quadraticCurveTo(18, -7, 15, 0);
          ctx.quadraticCurveTo(18, 7, 8, 14);
          ctx.lineTo(3, 6);
          ctx.lineTo(3, -6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(16, -14);
          ctx.quadraticCurveTo(26, -7, 23, 0);
          ctx.quadraticCurveTo(26, 7, 16, 14);
          ctx.lineTo(13, 6);
          ctx.lineTo(13, -6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Muscular Bull Body
        ctx.fillStyle = flash ? '#ffffff' : '#451a03';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Bronze Shoulder Armor Plates
        ctx.fillStyle = flash ? '#ffffff' : '#d97706';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(-4, -e.radius * 0.72, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-4, e.radius * 0.72, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Snout & Gold Nose Ring
        ctx.fillStyle = flash ? '#ffffff' : '#78350f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(e.radius * 0.55, 0, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(e.radius * 0.94, 0, 4.5, 0, Math.PI * 2);
        ctx.stroke();

        // Curved Ivory Bull Horns
        ctx.strokeStyle = '#0a0a0c';
        ctx.fillStyle = flash ? '#ffffff' : '#faf3e0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(5, -14);
        ctx.quadraticCurveTo(20, -27, 30, -15);
        ctx.lineTo(14, -7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(5, 14);
        ctx.quadraticCurveTo(20, 27, 30, 15);
        ctx.lineTo(14, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (e.kind === 'MEDUSA') {
        // Gorgon Medusa — Slithering serpent tail, jade armor, golden eyes, and crown of living hair snakes
        const winding = e.state === 'WINDUP';
        // Serpent tail behind
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 13;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.quadraticCurveTo(-24, Math.sin(this.time * 6 + e.id) * 12, -36, -Math.sin(this.time * 6 + e.id) * 10);
        ctx.stroke();
        ctx.strokeStyle = flash ? '#ffffff' : '#15803d';
        ctx.lineWidth = 7.5;
        ctx.stroke();

        // 6 Writhing Hair Snakes sprouting around her head
        for (let s = 0; s < 6; s++) {
          const sa = -1.9 + s * 0.76;
          const wag = Math.sin(this.time * (winding ? 16 : 9) + s * 1.3 + e.id) * (winding ? 6 : 4);
          const midX = Math.cos(sa) * (e.radius + 6) + Math.cos(sa + 1.5) * wag * 0.5;
          const midY = Math.sin(sa) * (e.radius + 6) + Math.sin(sa + 1.5) * wag * 0.5;
          const tipX = Math.cos(sa) * (e.radius + (winding ? 21 : 16));
          const tipY = Math.sin(sa) * (e.radius + (winding ? 21 : 16)) + wag * 0.4;

          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(midX, midY, tipX, tipY);
          ctx.stroke();

          ctx.strokeStyle = flash ? '#ffffff' : winding ? '#a3e635' : '#22c55e';
          ctx.lineWidth = 3.2;
          ctx.stroke();

          // Tiny Viper Head & Forked Tongue at tip of each hair snake
          ctx.fillStyle = flash ? '#ffffff' : winding ? '#bef264' : '#16a34a';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(tipX, tipY, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(tipX + Math.cos(sa) * 3, tipY + Math.sin(sa) * 3);
          ctx.lineTo(tipX + Math.cos(sa) * 7, tipY + Math.sin(sa) * 7);
          ctx.stroke();
        }

        // Gorgon Torso & Head
        ctx.fillStyle = flash ? '#ffffff' : '#166534';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Golden Gorgon Circlet
        ctx.fillStyle = '#facc15';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(3, 0, e.radius * 0.52, -1.05, 1.05);
        ctx.fill();
        ctx.stroke();

        // Glowing Viper Eyes
        ctx.fillStyle = winding ? '#fef08a' : '#bef264';
        ctx.beginPath();
        ctx.arc(10, -5, 3, 0, Math.PI * 2);
        ctx.arc(10, 5, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'HADES_DOG') {
        // Hades Hellhound — Obsidian underworld hound with fiery spiked mane, spiked collar, wagging flame tail & glowing eyes
        const winding = e.state === 'WINDUP';
        const wag = Math.sin(this.time * (winding ? 18 : 11) + e.id) * 9;

        // Fiery Whipping Tail
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.quadraticCurveTo(-24, wag * 0.6, -34, wag);
        ctx.stroke();
        ctx.strokeStyle = flash ? '#ffffff' : '#f97316';
        ctx.lineWidth = 5;
        ctx.stroke();

        // Paws striding on flanks
        const stride = Math.sin(this.time * 12 + e.id) * 5;
        ctx.fillStyle = flash ? '#ffffff' : '#18181b';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.6;
        for (const [px, py] of [
          [7 + stride, -15],
          [7 - stride, 15],
          [-9 - stride, -14],
          [-9 + stride, 14],
        ]) {
          ctx.beginPath();
          ctx.ellipse(px, py, 5.5, 3.6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Muscular Obsidian Hound Torso
        ctx.fillStyle = flash ? '#ffffff' : '#18181b';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.ellipse(-2, 0, e.radius * 1.05, e.radius * 0.82, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Blazing Hellfire Ridge / Mane
        ctx.fillStyle = flash ? '#ffffff' : winding ? '#facc15' : '#ea580c';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-14, -7);
        ctx.lineTo(-4, -14);
        ctx.lineTo(4, -7);
        ctx.lineTo(10, -13);
        ctx.lineTo(13, 0);
        ctx.lineTo(10, 13);
        ctx.lineTo(4, 7);
        ctx.lineTo(-4, 14);
        ctx.lineTo(-14, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Spiked Iron & Brass Underworld Collar
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(6, 0, 11, -1.3, 1.3);
        ctx.stroke();

        // Snarling Hound Head & Pointed Wolf Ears
        ctx.fillStyle = flash ? '#ffffff' : '#27272a';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(4, -11);
        ctx.lineTo(-2, -18); // Left pointed ear
        ctx.lineTo(12, -10);
        ctx.lineTo(29, -5); // Snout
        ctx.lineTo(32, 0);
        ctx.lineTo(29, 5);
        ctx.lineTo(12, 10);
        ctx.lineTo(-2, 18); // Right pointed ear
        ctx.lineTo(4, 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Sharp White Fangs
        ctx.fillStyle = '#faf3e0';
        ctx.beginPath();
        ctx.moveTo(22, -5);
        ctx.lineTo(26, -7);
        ctx.lineTo(25, -3);
        ctx.moveTo(22, 5);
        ctx.lineTo(26, 7);
        ctx.lineTo(25, 3);
        ctx.fill();

        // Glowing Hellfire Eyes
        ctx.fillStyle = winding ? '#fef08a' : '#ef4444';
        ctx.beginPath();
        ctx.arc(17, -4.5, 2.7, 0, Math.PI * 2);
        ctx.arc(17, 4.5, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      }

      // Detailed Elemental Status Overlays (Burn / Soak / Chill / Poison)
      if (e.burnTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2.8;
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        for (let f = 0; f < 5; f++) {
          const ang = this.time * 3.5 + (Math.PI * 2 * f) / 5;
          const fx = e.x + Math.cos(ang) * (e.radius + 4);
          const fy = e.y + Math.sin(ang) * (e.radius + 4);
          const h = 6 + Math.sin(this.time * 18 + f * 2) * 2.5;
          ctx.fillStyle = f % 2 === 0 ? '#f97316' : '#facc15';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(fx - 3.2, fy + 2);
          ctx.lineTo(fx, fy - h);
          ctx.lineTo(fx + 3.2, fy + 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      if (e.soakTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.78;
        ctx.setLineDash([8, 4]);
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 6, this.time * 3, this.time * 3 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        for (let w = 0; w < 4; w++) {
          const ang = -this.time * 3.2 + (Math.PI * 2 * w) / 4;
          const wx = e.x + Math.cos(ang) * (e.radius + 6);
          const wy = e.y + Math.sin(ang) * (e.radius + 6);
          ctx.fillStyle = '#a5f3fc';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(wx, wy, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      if (e.charmTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 2.8;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#f472b6';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.5;
        for (let h = 0; h < 3; h++) {
          const ang = this.time * 2.8 + (Math.PI * 2 * h) / 3;
          const hx = e.x + Math.cos(ang) * (e.radius + 10);
          const hy = e.y + Math.sin(ang) * (e.radius + 10) + Math.sin(this.time * 8 + h) * 1.8;
          const hs = 3.8;
          ctx.beginPath();
          ctx.moveTo(hx, hy + hs * 0.9);
          ctx.bezierCurveTo(hx - hs * 1.4, hy, hx - hs * 0.9, hy - hs * 1.1, hx, hy - hs * 0.35);
          ctx.bezierCurveTo(hx + hs * 0.9, hy - hs * 1.1, hx + hs * 1.4, hy, hx, hy + hs * 0.9);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      if (e.hexTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#2dd4bf';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 9, this.time * 2.2, this.time * 2.2 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      if (e.chillTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        // Jagged frost crystal spikes around enemy
        ctx.fillStyle = '#bae6fd';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.6;
        for (let c = 0; c < 6; c++) {
          const ang = (Math.PI * 2 * c) / 6 + 0.3;
          const bx = e.x + Math.cos(ang) * (e.radius + 2);
          const by = e.y + Math.sin(ang) * (e.radius + 2);
          const tx = e.x + Math.cos(ang) * (e.radius + 10);
          const ty = e.y + Math.sin(ang) * (e.radius + 10);
          const px = -Math.sin(ang) * 3;
          const py = Math.cos(ang) * 3;
          ctx.beginPath();
          ctx.moveTo(bx + px, by + py);
          ctx.lineTo(tx, ty);
          ctx.lineTo(bx - px, by - py);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      if (e.poisonTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2.8;
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        for (let b = 0; b < 4; b++) {
          const phase = (this.time * 2.2 + b * 0.25) % 1;
          const bx = e.x + Math.sin(b * 2.4 + this.time * 2) * (e.radius * 0.85);
          const by = e.y + e.radius * 0.5 - phase * (e.radius * 1.6);
          ctx.fillStyle = b % 2 === 0 ? '#22c55e' : '#a3e635';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(bx, by, 2.8 + (1 - phase) * 1.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      if ((e.gildedTimer ?? 0) > 0) {
        ctx.save();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 6, 0, Math.PI * 2);
        ctx.stroke();
        for (let g = 0; g < 3; g++) {
          const ang = this.time * 3.8 + (Math.PI * 2 * g) / 3;
          const gx = e.x + Math.cos(ang) * (e.radius + 9);
          const gy = e.y + Math.sin(ang) * (e.radius + 9);
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(gx, gy - 4.2);
          ctx.lineTo(gx + 3.2, gy);
          ctx.lineTo(gx, gy + 4.2);
          ctx.lineTo(gx - 3.2, gy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Staggered comic stars ring
      if (e.state === 'STAGGERED') {
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 4;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 10, this.time * 4, this.time * 4 + Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Comic-inked health bar above damaged enemies
      if (!e.isBoss && e.hp < e.maxHp) {
        const bw = 40;
        const bh = 6;
        const bx = e.x - bw / 2;
        const by = e.y - e.radius - 17;
        ctx.fillStyle = '#0a0a0c';
        ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(bx, by, bw * clamp(e.hp / e.maxHp, 0, 1), bh);
      }

      ctx.restore();
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const proj of this.projectiles) {
      if (!this.isInView(proj.x, proj.y, Math.max(55, proj.radius + 40))) continue;

      if (proj.shape === 'SWORD') {
        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(proj.spinAngle ?? 0);

        // Spinning Teal/Cream Comic Gladius Blade
        ctx.fillStyle = '#faf3e0';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-16, -4.5);
        ctx.lineTo(14, -4);
        ctx.lineTo(25, 0);
        ctx.lineTo(14, 4);
        ctx.lineTo(-16, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#14b8a6';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.lineTo(14, 0);
        ctx.stroke();

        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.5;
        ctx.fillRect(-18, -9, 5, 18);
        ctx.strokeRect(-18, -9, 5, 18);

        ctx.restore();
        continue;
      }

      if (proj.shape === 'WEB') {
        if (proj.is3dFx) {
          ctx.save();
          ctx.globalAlpha = 0.3;
          ctx.fillStyle = '#0a0a0c';
          ctx.beginPath();
          ctx.ellipse(proj.x, proj.y + 13, proj.radius + 3, (proj.radius + 3) * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(proj.spinAngle ?? 0);

        const r = proj.radius + 3;
        ctx.fillStyle = proj.is3dFx ? 'rgba(226, 232, 240, 0.45)' : 'rgba(248, 250, 252, 0.28)';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Radial web spokes & inner silk ring
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3.2;
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI * 2 * k) / 6;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
          ctx.stroke();
        }
        ctx.strokeStyle = proj.deflected ? '#38bdf8' : '#f8fafc';
        ctx.lineWidth = 1.8;
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI * 2 * k) / 6;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
        ctx.stroke();

        if (proj.is3dFx) {
          ctx.fillStyle = '#f8fafc';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        ctx.restore();
        continue;
      }

      if (proj.shape === 'AXE') {
        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(proj.spinAngle ?? 0);

        // Haft
        ctx.fillStyle = '#92400e';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3;
        ctx.fillRect(-15, -3, 30, 6);
        ctx.strokeRect(-15, -3, 30, 6);

        // Twin Crescent Labrys Axe Blades
        ctx.fillStyle = proj.deflected ? '#e0f2fe' : '#f8fafc';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-11, -15);
        ctx.quadraticCurveTo(0, -8, 11, -15);
        ctx.lineTo(7, -3);
        ctx.lineTo(-7, -3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-11, 15);
        ctx.quadraticCurveTo(0, 8, 11, 15);
        ctx.lineTo(7, 3);
        ctx.lineTo(-7, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing hot/parried blade edge highlight
        ctx.strokeStyle = proj.deflected ? '#38bdf8' : '#f97316';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-9, -13);
        ctx.quadraticCurveTo(0, -7, 9, -13);
        ctx.moveTo(-9, 13);
        ctx.quadraticCurveTo(0, 7, 9, 13);
        ctx.stroke();

        ctx.restore();
        continue;
      }

      if (proj.shape === 'BOOMERANG') {
        if (proj.isSunCross) {
          ctx.save();
          ctx.translate(proj.x, proj.y);
          ctx.rotate(proj.spinAngle ?? 0);
          const r = proj.radius;
          ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
          ctx.beginPath();
          ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 3;
          for (let arm = 0; arm < 4; arm++) {
            ctx.save();
            ctx.rotate((Math.PI / 2) * arm);
            ctx.beginPath();
            ctx.moveTo(-4.5, 0);
            ctx.lineTo(-6.5, -r);
            ctx.lineTo(0, -r - 4);
            ctx.lineTo(6.5, -r);
            ctx.lineTo(4.5, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          continue;
        }
        const elMeta = proj.element ? ELEMENTAL_WEAPONS.BOOMERANG[proj.element] : null;
        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(proj.spinAngle ?? 0);

        // Element-specific spinning trail crests around Boomerang
        if (proj.element === 'FIRE') {
          ctx.fillStyle = '#f97316';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.6;
          for (let k = 0; k < 3; k++) {
            const ang = (Math.PI * 2 * k) / 3;
            ctx.beginPath();
            ctx.arc(Math.cos(ang) * (proj.radius + 3), Math.sin(ang) * (proj.radius + 3), 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else if (proj.element === 'WATER') {
          ctx.strokeStyle = '#a5f3fc';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, 0, proj.radius + 6, 0.5, 2.2);
          ctx.stroke();
        } else if (proj.element === 'ICE') {
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2.2;
          for (let k = 0; k < 4; k++) {
            const ang = (Math.PI * k) / 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * (proj.radius - 1), Math.sin(ang) * (proj.radius - 1));
            ctx.lineTo(Math.cos(ang) * (proj.radius + 7), Math.sin(ang) * (proj.radius + 7));
            ctx.stroke();
          }
        } else if (proj.element === 'VENOM') {
          ctx.fillStyle = '#a3e635';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.5;
          for (let k = 0; k < 3; k++) {
            const ang = (Math.PI * 2 * k) / 3;
            ctx.beginPath();
            ctx.arc(Math.cos(ang) * (proj.radius + 4), Math.sin(ang) * (proj.radius + 4), 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else if (proj.element === 'LIGHTNING') {
          ctx.strokeStyle = '#fef9c3';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-10, -12);
          ctx.lineTo(4, -3);
          ctx.lineTo(-2, 4);
          ctx.lineTo(-10, 12);
          ctx.stroke();
        }

        // Curved Crescent Comic Boomerang
        ctx.fillStyle = elMeta ? elMeta.color : '#facc15';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-12, -14);
        ctx.quadraticCurveTo(16, 0, -12, 14);
        ctx.quadraticCurveTo(2, 0, -12, -14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = elMeta ? elMeta.glowColor : '#d97706';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-8, -9);
        ctx.quadraticCurveTo(8, 0, -8, 9);
        ctx.stroke();

        ctx.restore();
        continue;
      }

      if (proj.shape === 'SCYTHE') {
        const elMeta = proj.element ? ELEMENTAL_WEAPONS.SCYTHE[proj.element] : null;
        const scale = proj.radius / 22;
        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.scale(scale, scale);
        ctx.rotate(proj.spinAngle ?? 0);

        // Swirling spectral reaper vortex aura (+ Reaper's Vortex wind cyclone rings)
        if (proj.fromPlayer && this.stats.deathVortexRank > 0) {
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 34, this.time * 4, this.time * 4 + Math.PI * 1.25);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, 29, this.time * 4 + Math.PI, this.time * 4 + Math.PI * 2.2);
          ctx.stroke();
        }

        // Spinning Polearm Shaft
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-20, 4);
        ctx.lineTo(18, -4);
        ctx.stroke();
        ctx.strokeStyle = elMeta ? elMeta.accentColor : '#6b21a8';
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // Razor Crescent Scythe Blade
        ctx.fillStyle = elMeta ? elMeta.glowColor : '#f8fafc';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(16, -4);
        ctx.quadraticCurveTo(6, -27, -17, -18);
        ctx.quadraticCurveTo(1, -14, 10, -1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing cutting edge trim
        ctx.strokeStyle = elMeta ? elMeta.color : '#f43f5e';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(13, -7);
        ctx.quadraticCurveTo(3, -22, -12, -17);
        ctx.stroke();

        // Golden Collar Mount
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(14, -3, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
        continue;
      }

      if (proj.shape === 'SHIELD') {
        const elMeta = proj.element ? ELEMENTAL_WEAPONS.SHIELD[proj.element] : null;
        const r = proj.radius;
        if (proj.is3dFx) {
          ctx.save();
          ctx.globalAlpha = 0.34;
          ctx.fillStyle = '#0a0a0c';
          ctx.beginPath();
          ctx.ellipse(proj.x, proj.y + 15, r * 0.92, r * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.translate(proj.x, proj.y);
        if (proj.is3dFx) {
          // 3D foreshortened beveled disc rim & raised central Aegis dome
          const tilt = Math.sin(this.time * 10 + proj.id) * 0.14;
          ctx.scale(1, 0.78 + Math.abs(tilt) * 0.4);
          ctx.rotate(proj.spinAngle ?? 0);
          ctx.fillStyle = '#78350f';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, 4.5, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.rotate(proj.spinAngle ?? 0);
        }

        // Main Aspis Shield Disc
        ctx.fillStyle = elMeta ? elMeta.color : proj.color || '#38bdf8';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Bronze / Elemental Rim Band
        ctx.strokeStyle = elMeta ? elMeta.glowColor : '#facc15';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
        ctx.stroke();

        // Greek Cross / Star Emblem Spokes
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-r * 0.55, 0);
        ctx.lineTo(r * 0.55, 0);
        ctx.moveTo(0, -r * 0.55);
        ctx.lineTo(0, r * 0.55);
        ctx.stroke();

        // Center Shield Boss
        ctx.fillStyle = elMeta ? elMeta.accentColor : '#fef08a';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, proj.is3dFx ? -1.5 : 0, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (proj.is3dFx) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(-r * 0.12, -3, r * 0.14, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
        continue;
      }

      if (proj.shape === 'STONE') {
        if (proj.isBoneSpin) {
          ctx.save();
          ctx.translate(proj.x, proj.y);
          ctx.rotate(proj.spinAngle ?? 0);
          ctx.fillStyle = '#f8fafc';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.roundRect(-11, -3.5, 22, 7, 3);
          ctx.fill();
          ctx.stroke();
          for (const bx of [-11, 11]) {
            for (const by of [-3.8, 3.8]) {
              ctx.beginPath();
              ctx.arc(bx, by, 4, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
          }
          ctx.restore();
          continue;
        }
        if (proj.is3dFx) {
          ctx.save();
          ctx.globalAlpha = 0.34;
          ctx.fillStyle = '#0a0a0c';
          ctx.beginPath();
          ctx.ellipse(proj.x, proj.y + 14, proj.radius * 1.15, proj.radius * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.translate(proj.x, proj.y);
        const flightAng = Math.atan2(proj.vy, proj.vx);
        if (proj.element === 'FIRE') {
          ctx.rotate(flightAng);
          // 3D comet flame cone + glowing cel-shaded fireball core
          ctx.fillStyle = '#dc2626';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(proj.radius + 3, 0);
          ctx.quadraticCurveTo(0, -proj.radius - 3, -proj.radius * 2.5, -3);
          ctx.lineTo(-proj.radius * 1.6, 0);
          ctx.lineTo(-proj.radius * 2.5, 3);
          ctx.quadraticCurveTo(0, proj.radius + 3, proj.radius + 3, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fb923c';
          ctx.beginPath();
          ctx.arc(1, -1, proj.radius * 0.78, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(2, -1.5, proj.radius * 0.48, 0, Math.PI * 2);
          ctx.fill();
        } else if (proj.element === 'WATER') {
          ctx.rotate(flightAng);
          // 3D cel-shaded tidal orb with glossy aqua highlight
          ctx.fillStyle = '#0284c7';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(proj.radius + 3, 0);
          ctx.quadraticCurveTo(2, -proj.radius - 2, -proj.radius * 1.9, 0);
          ctx.quadraticCurveTo(2, proj.radius + 2, proj.radius + 3, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#22d3ee';
          ctx.beginPath();
          ctx.arc(0, -1.2, proj.radius * 0.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(1, -1, proj.radius * 0.58, -1.2, 1.1);
          ctx.stroke();
        } else if (proj.element === 'ICE') {
          ctx.rotate(this.time * 10 + proj.id);
          // 3D multi-faceted frost crystal spire
          ctx.fillStyle = '#0284c7';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (let s = 0; s < 6; s++) {
            const ang = (Math.PI * 2 * s) / 6;
            const r = s % 2 === 0 ? proj.radius + 4.5 : proj.radius * 0.68;
            if (s === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
            else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#7dd3fc';
          ctx.beginPath();
          ctx.moveTo(0, -(proj.radius + 3));
          ctx.lineTo(proj.radius * 0.65, 0);
          ctx.lineTo(-proj.radius * 0.65, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(-1, -1, proj.radius * 0.36, 0, Math.PI * 2);
          ctx.fill();
        } else if (proj.element === 'VENOM') {
          // 3D cel-lit acid sphere with deep shadow base & glossy specular beads
          ctx.fillStyle = '#15803d';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(0, 0, proj.radius + 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(-1.2, -1.2, proj.radius * 0.84, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#bef264';
          ctx.beginPath();
          ctx.arc(-2.5, -2.5, proj.radius * 0.42, 0, Math.PI * 2);
          ctx.arc(3, 2, proj.radius * 0.22, 0, Math.PI * 2);
          ctx.fill();
        } else if (proj.element === 'LIGHTNING') {
          // 3D crackling thunder sphere + tilted plasma ring
          ctx.fillStyle = '#eab308';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(0, 0, proj.radius + 1, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.arc(-1.5, -1.5, proj.radius * 0.56, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, proj.radius + 5, proj.radius * 0.5, this.time * 12 + proj.id, 0, Math.PI * 2);
          ctx.stroke();
        } else if (proj.splashRadius && proj.splashRadius > 0) {
          // 3D faceted shaded Earth/Magma boulder
          ctx.rotate(this.time * 9 + proj.id);
          ctx.fillStyle = '#57534e';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let k = 0; k < 7; k++) {
            const ang = (Math.PI * 2 * k) / 7;
            const br = proj.radius * (k % 2 === 0 ? 1.18 : 0.88);
            const bx = Math.cos(ang) * br;
            const by = Math.sin(ang) * br;
            if (k === 0) ctx.moveTo(bx, by);
            else ctx.lineTo(bx, by);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#a8a29e';
          ctx.beginPath();
          ctx.moveTo(-proj.radius * 0.75, -proj.radius * 0.25);
          ctx.lineTo(0, -proj.radius * 0.95);
          ctx.lineTo(proj.radius * 0.65, -proj.radius * 0.15);
          ctx.lineTo(0, proj.radius * 0.15);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-proj.radius * 0.45, -proj.radius * 0.35);
          ctx.lineTo(0, 0);
          ctx.lineTo(proj.radius * 0.5, proj.radius * 0.25);
          ctx.stroke();
        } else {
          ctx.fillStyle = proj.color;
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(-1.8, -1.8, proj.radius * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        continue;
      }

      if (proj.shape === 'SNAKE') {
        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(proj.spinAngle ?? Math.atan2(proj.vy, proj.vx));

        const wiggle = Math.sin(this.time * 22 + proj.id * 1.7);
        const bodyColor = proj.deflected ? '#38bdf8' : '#22c55e';
        const bellyColor = proj.deflected ? '#e0f2fe' : '#a3e635';

        // Undulating S-curved serpent body behind the viper head
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 10.5;
        ctx.beginPath();
        ctx.moveTo(-24, wiggle * 5);
        ctx.bezierCurveTo(-16, -wiggle * 7, -8, wiggle * 7, 2, 0);
        ctx.stroke();

        ctx.strokeStyle = bodyColor;
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.strokeStyle = bellyColor;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Flicking red forked tongue
        const tongueExt = 8 + Math.max(0, Math.sin(this.time * 28 + proj.id)) * 5;
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(9 + tongueExt, 0);
        ctx.lineTo(12 + tongueExt, -2.5);
        ctx.moveTo(9 + tongueExt, 0);
        ctx.lineTo(12 + tongueExt, 2.5);
        ctx.stroke();

        // Triangular Viper Head
        ctx.fillStyle = bodyColor;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-2, -6.5);
        ctx.lineTo(11, -3);
        ctx.lineTo(13, 0);
        ctx.lineTo(11, 3);
        ctx.lineTo(-2, 6.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing golden viper eyes
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(5, -2.8, 1.8, 0, Math.PI * 2);
        ctx.arc(5, 2.8, 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        continue;
      }

      if (proj.shape === 'CRESCENT') {
        const waveColor = proj.color || '#facc15';
        if (proj.is3dFx) {
          ctx.save();
          ctx.globalAlpha = 0.32;
          ctx.fillStyle = '#0a0a0c';
          ctx.beginPath();
          ctx.ellipse(proj.x, proj.y + 15, 16, 7.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(proj.spinAngle ?? Math.atan2(proj.vy, proj.vx));

        if (proj.is3dFx) {
          // 3D beveled underside extrusion
          ctx.fillStyle = proj.element === 'VENOM' ? '#581c87' : '#7f1d1d';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-11, -24);
          ctx.quadraticCurveTo(20, 3, -11, 24);
          ctx.quadraticCurveTo(2, 3, -11, -24);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        ctx.fillStyle = waveColor;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-8, -24);
        ctx.quadraticCurveTo(22, 0, -8, 24);
        ctx.quadraticCurveTo(6, 0, -8, -24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-3, -17);
        ctx.quadraticCurveTo(15, 0, -3, 17);
        ctx.stroke();

        if (proj.is3dFx) {
          // 3D elemental crest orbs along blade spine
          const orbCol = proj.element === 'VENOM' ? '#a3e635' : '#fef08a';
          for (const oy of [-12, 0, 12]) {
            ctx.fillStyle = orbCol;
            ctx.strokeStyle = '#0a0a0c';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(oy === 0 ? 8 : 1, oy, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }

        ctx.restore();
        continue;
      }

      if (proj.shape === 'TRIDENT') {
        if (proj.is3dFx) {
          ctx.save();
          ctx.globalAlpha = 0.34;
          ctx.fillStyle = '#0a0a0c';
          ctx.beginPath();
          ctx.ellipse(proj.x, proj.y + 16, 22, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(proj.spinAngle ?? Math.atan2(proj.vy, proj.vx));

        // Sea-cyan energy aura
        ctx.fillStyle = 'rgba(34, 211, 238, 0.28)';
        ctx.beginPath();
        ctx.ellipse(2, 0, 28, 13, 0, 0, Math.PI * 2);
        ctx.fill();

        if (proj.is3dFx) {
          // 3D perspective helical water rings spiraling around shaft
          const spin = this.time * 16 + proj.id;
          for (let h = 0; h < 2; h++) {
            const hx = -14 + h * 15 + Math.sin(spin + h) * 2;
            ctx.strokeStyle = h === 0 ? '#67e8f9' : '#e0f2fe';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(hx, 0, 3.5, 10.5, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // Main shaft
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(-24, 0);
        ctx.lineTo(14, 0);
        ctx.stroke();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Ocean gem crossbar collar
        ctx.fillStyle = '#06b6d4';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(4, -7, 6, 14, 2);
        ctx.fill();
        ctx.stroke();

        // Outer curved trident prongs (top & bottom)
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 5.4;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.quadraticCurveTo(10, -11, 22, -9);
        ctx.moveTo(8, 0);
        ctx.quadraticCurveTo(10, 11, 22, 9);
        ctx.stroke();

        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.8;
        ctx.stroke();

        // Center piercing spearhead prong
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(10, -4);
        ctx.lineTo(29, 0);
        ctx.lineTo(10, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Twin barbed side tips
        for (const side of [-1, 1]) {
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.moveTo(18, side * 6.5);
          ctx.lineTo(26, side * 9.5);
          ctx.lineTo(18, side * 11.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        ctx.restore();
        continue;
      }

      if (proj.shape === 'THUNDERBOLT') {
        if (proj.is3dFx) {
          ctx.save();
          ctx.globalAlpha = 0.32;
          ctx.fillStyle = '#0a0a0c';
          ctx.beginPath();
          ctx.ellipse(proj.x, proj.y + 15, 17, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(proj.spinAngle ?? Math.atan2(proj.vy, proj.vx));

        // Crackling electric halo
        ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 20, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        if (proj.is3dFx) {
          // Tilted 3D plasma helix ring around flying thunderbolt
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(2, 0, 5, 13, 0.25, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Comic-inked zig-zag Greek thunderbolt spear
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(-16, 2);
        ctx.lineTo(-5, -5);
        ctx.lineTo(2, 4);
        ctx.lineTo(15, -1);
        ctx.stroke();

        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 4.5;
        ctx.stroke();

        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = 2;
        ctx.stroke();

        if (proj.is3dFx) {
          // 3D faceted lightning spearhead crystal
          ctx.fillStyle = '#bae6fd';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(22, 0);
          ctx.lineTo(10, -5);
          ctx.lineTo(13, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.moveTo(22, 0);
          ctx.lineTo(13, 0);
          ctx.lineTo(10, 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        ctx.restore();
        continue;
      }

      if (proj.shape === 'ARROW') {
        if (proj.is3dFx) {
          ctx.save();
          ctx.globalAlpha = 0.3;
          ctx.fillStyle = '#0a0a0c';
          ctx.beginPath();
          ctx.ellipse(proj.x, proj.y + 14, 15, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(proj.spinAngle ?? Math.atan2(proj.vy, proj.vx));

        ctx.fillStyle = proj.is3dFx ? 'rgba(251, 146, 60, 0.38)' : 'rgba(226, 232, 240, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        if (proj.is3dFx) {
          // Blazing 3D conical solar-fire sheath & ring
          ctx.fillStyle = 'rgba(249, 115, 22, 0.72)';
          ctx.beginPath();
          ctx.moveTo(20, 0);
          ctx.lineTo(-10, -8);
          ctx.lineTo(-5, 0);
          ctx.lineTo(-10, 8);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(-4, 0, 3.2, 8.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();

        ctx.strokeStyle = proj.is3dFx ? '#fef08a' : '#f8fafc';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Arrowhead & crescent fletching
        ctx.fillStyle = proj.is3dFx ? '#f97316' : '#38bdf8';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(6, -5);
        ctx.lineTo(8, 0);
        ctx.lineTo(6, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = proj.is3dFx ? '#facc15' : '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-11, 0);
        ctx.lineTo(-16, -4.5);
        ctx.moveTo(-11, 0);
        ctx.lineTo(-16, 4.5);
        ctx.stroke();

        ctx.restore();
        continue;
      }

      if (proj.shape === 'JAVELIN') {
        const elMeta = proj.element ? ELEMENTAL_WEAPONS.SPEAR[proj.element] : null;
        if (proj.is3dFx) {
          ctx.save();
          ctx.globalAlpha = 0.32;
          ctx.fillStyle = '#0a0a0c';
          ctx.beginPath();
          ctx.ellipse(proj.x, proj.y + 15, 20, 6.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(proj.spinAngle ?? Math.atan2(proj.vy, proj.vx));

        if (proj.is3dFx) {
          ctx.strokeStyle = '#bae6fd';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(0, 0, 4, 10, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Ashwood javelin shaft
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 5.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-22, 0);
        ctx.lineTo(13, 0);
        ctx.stroke();
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 2.8;
        ctx.stroke();

        // Crimson Spartan plume streamer
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(8, 1);
        ctx.lineTo(-4, 7.5);
        ctx.lineTo(2, 1.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Barbed spear tip
        ctx.fillStyle = elMeta ? elMeta.glowColor : '#f8fafc';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(23, 0);
        ctx.lineTo(8, -5);
        ctx.lineTo(11, 0);
        ctx.lineTo(8, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
        continue;
      }

      if (proj.shape === 'ARCANE_ORB') {
        const elMeta = proj.element ? ELEMENTAL_WEAPONS.STAFF[proj.element] : null;
        const orbCol = elMeta ? elMeta.color : proj.color || '#2dd4bf';
        const glowCol = elMeta ? elMeta.glowColor : '#99f6e4';
        if (proj.is3dFx) {
          ctx.save();
          ctx.globalAlpha = 0.32;
          ctx.fillStyle = '#0a0a0c';
          ctx.beginPath();
          ctx.ellipse(proj.x, proj.y + 13, proj.radius + 3, (proj.radius + 3) * 0.46, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.translate(proj.x, proj.y);
        if (proj.is3dFx) {
          ctx.strokeStyle = glowCol;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, proj.radius + 6, (proj.radius + 6) * 0.44, this.time * 8 + proj.id, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.rotate(proj.spinAngle ?? this.time * 12);

        // Soft arcane aura + spinning 4-point mystic star
        ctx.fillStyle = glowCol;
        ctx.globalAlpha = 0.36;
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius + 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.fillStyle = orbCol;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let pIdx = 0; pIdx < 8; pIdx++) {
          const ang = (Math.PI * 2 * pIdx) / 8;
          const r = pIdx % 2 === 0 ? proj.radius + 3 : proj.radius * 0.55;
          if (pIdx === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
          else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(proj.is3dFx ? -1.4 : 0, proj.is3dFx ? -1.4 : 0, Math.max(2, proj.radius * 0.4), 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        continue;
      }

      if (proj.shape === 'GOD_SPIRIT') {
        const elMeta = proj.element ? ELEMENTAL_WEAPONS.SEER[proj.element] : null;
        const spiritCol = elMeta ? elMeta.color : proj.color || '#fde047';
        const glowCol = elMeta ? elMeta.glowColor : '#a5b4fc';
        const heading = Math.atan2(proj.vy, proj.vx);
        if (proj.is3dFx) {
          ctx.save();
          ctx.globalAlpha = 0.34;
          ctx.fillStyle = '#0a0a0c';
          ctx.beginPath();
          ctx.ellipse(proj.x, proj.y + 15, proj.radius * 1.15, proj.radius * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.translate(proj.x, proj.y);

        // Luminous divine aura halo
        ctx.fillStyle = glowCol;
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius + 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        if (proj.is3dFx) {
          // 3D perspective tilted elemental orbit ring
          ctx.strokeStyle = glowCol;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(0, 0, proj.radius + 7, (proj.radius + 7) * 0.44, this.time * 7 + proj.id, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Twin astral spirit wings trailing behind flight direction
        ctx.save();
        ctx.rotate(heading);
        ctx.fillStyle = glowCol;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(2, -3);
        ctx.quadraticCurveTo(-12, -13, -15, -4);
        ctx.quadraticCurveTo(-7, -3, -4, 0);
        ctx.quadraticCurveTo(-7, 3, -15, 4);
        ctx.quadraticCurveTo(-12, 13, 2, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Spinning 6-point prophetic sun-star core
        ctx.rotate(proj.spinAngle ?? this.time * 12);
        ctx.fillStyle = spiritCol;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let pIdx = 0; pIdx < 12; pIdx++) {
          const ang = (Math.PI * 2 * pIdx) / 12;
          const r = pIdx % 2 === 0 ? proj.radius + 3.5 : proj.radius * 0.56;
          if (pIdx === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
          else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(proj.is3dFx ? -1.4 : 0, proj.is3dFx ? -1.4 : 0, Math.max(2.2, proj.radius * 0.42), 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        continue;
      }

      if (proj.shape === 'SOUNDWAVE') {
        const elMeta = proj.element ? ELEMENTAL_WEAPONS.LYRE[proj.element] : null;
        const waveCol = elMeta ? elMeta.color : proj.color || '#fde047';
        const glowCol = elMeta ? elMeta.glowColor : '#fef08a';
        const lifeT = clamp(proj.life / Math.max(0.01, proj.maxLife), 0, 1);
        const arcR = Math.max(16, proj.radius * 0.98);
        const halfSpread = proj.isHarmonicFinisher ? 0.88 : 0.74;

        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(proj.spinAngle ?? Math.atan2(proj.vy, proj.vx));
        ctx.globalAlpha = Math.min(1, 0.35 + lifeT * 0.65);

        // Soft outer golden resonance halo
        ctx.strokeStyle = glowCol;
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.globalAlpha *= 0.36;
        ctx.beginPath();
        ctx.arc(-arcR * 0.35, 0, arcR, -halfSpread, halfSpread);
        ctx.stroke();

        // Trailing harmonic ripple
        ctx.strokeStyle = waveCol;
        ctx.lineWidth = 3.2;
        ctx.globalAlpha = Math.min(1, 0.28 + lifeT * 0.45);
        ctx.beginPath();
        ctx.arc(-arcR * 0.56, 0, arcR * 0.78, -halfSpread * 0.85, halfSpread * 0.85);
        ctx.stroke();

        // Primary inked soundwave crescent arc
        ctx.globalAlpha = Math.min(1, 0.4 + lifeT * 0.6);
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 7.4;
        ctx.beginPath();
        ctx.arc(-arcR * 0.35, 0, arcR, -halfSpread, halfSpread);
        ctx.stroke();

        ctx.strokeStyle = waveCol;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.arc(-arcR * 0.35, 0, arcR, -halfSpread, halfSpread);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(-arcR * 0.3, 0, arcR - 1, -halfSpread * 0.82, halfSpread * 0.82);
        ctx.stroke();

        ctx.restore();
        continue;
      }

      if (proj.shape === 'SAWBLADE') {
        const spin = proj.spinAngle ?? this.time * 24;
        const r = Math.max(10, proj.radius);
        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(spin);
        ctx.fillStyle = '#fb923c';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.6;
        const teeth = 10;
        ctx.beginPath();
        for (let t = 0; t < teeth * 2; t++) {
          const rad = t % 2 === 0 ? r + 4 : r - 3;
          const a = (Math.PI * t) / teeth;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (t === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        continue;
      }

      if (proj.shape === 'FROST_ORB') {
        const r = Math.max(10, proj.radius);
        ctx.save();
        ctx.globalAlpha = 0.34;
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.ellipse(proj.x, proj.y + 15, r * 1.1, r * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.beginPath();
        ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
        ctx.fill();

        // 3D cel-shaded frost sphere (deep shadow base, bright ice midtone, glossy core)
        ctx.fillStyle = '#0284c7';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(-r * 0.14, -r * 0.14, r * 0.78, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        // Tilted 3D equatorial frost halo ring
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, r + 7, (r + 7) * 0.42, this.time * 4 + proj.id, 0, Math.PI * 2);
        ctx.stroke();

        // Orbiting 3D frost shards
        for (let k = 0; k < 3; k++) {
          const a = (proj.spinAngle ?? this.time * 6) + (Math.PI * 2 * k) / 3;
          const sx = Math.cos(a) * (r + 6);
          const sy = Math.sin(a) * (r + 6) * 0.72;
          ctx.fillStyle = '#e0f2fe';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(sx, sy - 4.5);
          ctx.lineTo(sx + 3.8, sy);
          ctx.lineTo(sx, sy + 4.5);
          ctx.lineTo(sx - 3.8, sy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-r * 0.28, -r * 0.28, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      if (proj.shape === 'CHAKRAM') {
        const spin = proj.spinAngle ?? this.time * 26;
        const r = Math.max(11, proj.radius);
        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(spin);
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.4;
        for (let b = 0; b < 4; b++) {
          ctx.save();
          ctx.rotate((Math.PI * b) / 2);
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.35);
          ctx.lineTo(r + 4, -2);
          ctx.lineTo(r * 0.55, r * 0.35);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        continue;
      }

      if (proj.shape === 'COMET') {
        const heading = Math.atan2(proj.vy, proj.vx);
        const r = Math.max(9, proj.radius);
        ctx.save();
        ctx.globalAlpha = 0.32;
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.ellipse(proj.x, proj.y + 14, r * 1.15, r * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(heading);
        // Glowing 3D conical stardust tail
        ctx.fillStyle = proj.color || '#facc15';
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.72);
        ctx.lineTo(-r * 2.6, 0);
        ctx.lineTo(0, r * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;

        // 3D beveled shadow layer behind 4-point star comet
        ctx.fillStyle = '#b45309';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let pt = 0; pt < 8; pt++) {
          const rad = pt % 2 === 0 ? r + 2.5 : r * 0.5;
          const a = (Math.PI * pt) / 4;
          const px = Math.cos(a) * rad + 2;
          const py = Math.sin(a) * rad + 2.5;
          if (pt === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Lit front 4-point star comet head
        ctx.fillStyle = proj.color || '#facc15';
        ctx.beginPath();
        for (let pt = 0; pt < 8; pt++) {
          const rad = pt % 2 === 0 ? r + 2.5 : r * 0.5;
          const a = (Math.PI * pt) / 4;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (pt === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-1, -1, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      if (proj.isCatPounce) {
        const heading = Math.atan2(proj.vy, proj.vx);
        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(heading);
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.8;
        // Spectral lynx head + ears + leaping claws
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(2, -9);
        ctx.lineTo(5, -15);
        ctx.lineTo(-4, -8);
        ctx.lineTo(-14, -5);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-14, 5);
        ctx.lineTo(-4, 8);
        ctx.lineTo(5, 15);
        ctx.lineTo(2, 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(6, -3, 2.2, 0, Math.PI * 2);
        ctx.arc(6, 3, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      if (proj.ricochetWalls) {
        const heading = Math.atan2(proj.vy, proj.vx);
        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(heading);
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(0, -6.5);
        ctx.lineTo(-14, 0);
        ctx.lineTo(0, 6.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(2, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      if (proj.is3dFx) {
        // 3D floor cast shadow + cel-shaded elemental orb sphere + orbiting ring (e.g. VS_FIRE_WAND, Circe orbs)
        ctx.save();
        ctx.globalAlpha = 0.34;
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.ellipse(proj.x, proj.y + 13, proj.radius * 1.1, proj.radius * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(proj.x, proj.y);
        const rimCol = proj.element === 'FIRE' ? '#b91c1c' : proj.element === 'VENOM' ? '#15803d' : proj.element === 'ICE' ? '#0284c7' : proj.color;
        ctx.fillStyle = rimCol;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = proj.color;
        ctx.beginPath();
        ctx.arc(-proj.radius * 0.14, -proj.radius * 0.14, Math.max(1, proj.radius * 0.78), 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = proj.element === 'FIRE' ? '#fde047' : '#e0f2fe';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.ellipse(0, 0, proj.radius + 5, (proj.radius + 5) * 0.42, this.time * 9 + proj.id, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-proj.radius * 0.28, -proj.radius * 0.28, Math.max(1.2, proj.radius * 0.34), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = proj.color;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(proj.x - 1.5, proj.y - 1.5, proj.radius * 0.38, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawLightningArcs(ctx: CanvasRenderingContext2D): void {
    for (const arc of this.lightningArcs) {
      const alpha = clamp(arc.life / Math.max(0.001, arc.maxLife), 0, 1);
      const dx = arc.x2 - arc.x1;
      const dy = arc.y2 - arc.y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const segs = len > 180 ? 7 : 5;
      const jitterAmp = len > 180 ? 34 : 24;

      const ptsX: number[] = [arc.x1];
      const ptsY: number[] = [arc.y1];
      let midX = arc.x1 + dx * 0.5;
      let midY = arc.y1 + dy * 0.5;

      for (let i = 1; i < segs; i++) {
        const t = i / segs;
        const jitter = (Math.random() - 0.5) * jitterAmp;
        const px = arc.x1 + dx * t + nx * jitter;
        const py = arc.y1 + dy * t + ny * jitter;
        ptsX.push(px);
        ptsY.push(py);
        if (i === Math.floor(segs / 2)) {
          midX = px;
          midY = py;
        }
      }
      ptsX.push(arc.x2);
      ptsY.push(arc.y2);

      const hasBranch = len > 75;
      const branchSide = Math.random() < 0.5 ? 1 : -1;
      const bx1 = midX + nx * branchSide * (len * 0.14) + dx * 0.12;
      const by1 = midY + ny * branchSide * (len * 0.14) + dy * 0.12;
      const bx2 = bx1 + nx * branchSide * (len * 0.16) + dx * 0.15;
      const by2 = by1 + ny * branchSide * (len * 0.16) + dy * 0.15;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // 3D ground cast shadow bolt offset +13px beneath elevated lightning arc
      ctx.globalAlpha = alpha * 0.3;
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.moveTo(ptsX[0], ptsY[0] + 13);
      for (let i = 1; i < ptsX.length; i++) ctx.lineTo(ptsX[i], ptsY[i] + 13);
      if (hasBranch) {
        ctx.moveTo(midX, midY + 13);
        ctx.lineTo(bx1, by1 + 13);
        ctx.lineTo(bx2, by2 + 13);
      }
      ctx.stroke();

      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(ptsX[0], ptsY[0]);
      for (let i = 1; i < ptsX.length; i++) ctx.lineTo(ptsX[i], ptsY[i]);
      if (hasBranch) {
        ctx.moveTo(midX, midY);
        ctx.lineTo(bx1, by1);
        ctx.lineTo(bx2, by2);
      }

      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 7.5;
      ctx.stroke();

      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4.2;
      ctx.stroke();

      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 1.9;
      ctx.stroke();

      // 3D endpoint electric corona sphere + ground shadow
      const endR = Math.max(0.8, 6 * alpha);
      ctx.globalAlpha = alpha * 0.34;
      ctx.fillStyle = '#0a0a0c';
      ctx.beginPath();
      ctx.ellipse(arc.x2, arc.y2 + 13, endR * 1.1, endR * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(arc.x2, arc.y2, endR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(arc.x2 - endR * 0.25, arc.y2 - endR * 0.25, Math.max(0.5, endR * 0.45), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawLaserBeams(ctx: CanvasRenderingContext2D): void {
    for (const beam of this.laserBeams) {
      const alpha = clamp(beam.life / Math.max(0.001, beam.maxLife), 0, 1);
      const shrink = 0.45 + 0.55 * alpha;

      ctx.save();
      ctx.lineCap = 'round';

      // 3D ground cast shadow beam offset +14px below laser
      ctx.globalAlpha = alpha * 0.34;
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 17 * shrink;
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1 + 14);
      ctx.lineTo(beam.x2, beam.y2 + 14);
      ctx.stroke();

      ctx.globalAlpha = alpha;

      // Comic Ink Outer Outline
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 15 * shrink;
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();

      // Searing Crimson/Amber Outer Beam
      ctx.strokeStyle = beam.color;
      ctx.lineWidth = 10 * shrink;
      ctx.stroke();

      // Hot Amber Mid Beam
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 5 * shrink;
      ctx.stroke();

      // White-Hot Laser Core
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2 * shrink;
      ctx.stroke();

      // 3D eye muzzle & endpoint shaded spheres + tilted heat rings
      for (const [fx, fy, r] of [
        [beam.x1, beam.y1, Math.max(0.5, 9.5 * shrink)],
        [beam.x2, beam.y2, Math.max(0.5, 13 * shrink)],
      ] as [number, number, number][]) {
        ctx.fillStyle = beam.color;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(fx, fy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(fx, fy, r * 1.45, r * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(fx - r * 0.22, fy - r * 0.22, Math.max(0.25, r * 0.48), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawSoulSiphonBeams(ctx: CanvasRenderingContext2D): void {
    for (const beam of this.soulSiphonBeams) {
      const alpha = clamp(beam.life / Math.max(0.001, beam.maxLife), 0, 1);
      const midX = (beam.x1 + beam.x2) * 0.5 + Math.sin(this.time * 24 + beam.x2) * 14;
      const midY = (beam.y1 + beam.y2) * 0.5 + Math.cos(this.time * 24 + beam.y2) * 14;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = 'round';

      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.quadraticCurveTo(midX, midY, beam.x2, beam.y2);
      ctx.stroke();

      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.strokeStyle = '#f5d0fe';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#f0abfc';
      ctx.beginPath();
      ctx.arc(beam.x2, beam.y2, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawHeroWeaponSilhouette(
    ctx: CanvasRenderingContext2D,
    style: WeaponCleaveStyle,
    scale: number,
    mainColor: string,
    glowColor: string,
    flip = false
  ): void {
    ctx.save();
    ctx.scale(scale, flip ? -scale : scale);

    if (style === 'SWORD') {
      // Achilles' Valkyrie Gladius
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-11, 0, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 5.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(1, 0);
      ctx.stroke();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Wide diamond gold crossguard
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-1, -10.5);
      ctx.lineTo(5.5, -7.5);
      ctx.lineTo(5.5, 7.5);
      ctx.lineTo(-1, 10.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Two-tone beveled blade
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.lineTo(36, 0);
      ctx.lineTo(46, 0);
      ctx.lineTo(36, -4.6);
      ctx.lineTo(4, -5.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = mainColor;
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.lineTo(36, 0);
      ctx.lineTo(46, 0);
      ctx.lineTo(36, 4.6);
      ctx.lineTo(4, 5.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style === 'SCYTHE') {
      // Thanatos' Crescent Reaper Scythe
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 6.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(24, 0);
      ctx.stroke();
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 3.4;
      ctx.stroke();

      // Bone crescent reaper blade
      ctx.fillStyle = glowColor === '#ffffff' ? '#fef3c7' : glowColor;
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(22, -2);
      ctx.quadraticCurveTo(15, -31, -11, -26);
      ctx.quadraticCurveTo(8, -17, 15, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Magenta / elemental inner edge vein
      ctx.strokeStyle = mainColor === '#ffffff' ? '#ec4899' : mainColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(19, -5.5);
      ctx.quadraticCurveTo(12, -22, -4, -22);
      ctx.stroke();

      // Gold collar ring
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(20, 0, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (style === 'SHIELD') {
      // Ajax's Crenellated Tower Bastion Shield (convex outward toward +x)
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(3, -18);
      ctx.lineTo(13, -16);
      ctx.lineTo(18, -8);
      ctx.lineTo(18, 8);
      ctx.lineTo(13, 16);
      ctx.lineTo(3, 18);
      ctx.lineTo(6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner copper/orange armor face + gold crenellations
      ctx.fillStyle = mainColor === '#38bdf8' || mainColor === '#ffffff' ? '#f97316' : mainColor;
      ctx.beginPath();
      ctx.moveTo(6, -13);
      ctx.lineTo(13, -11);
      ctx.lineTo(15.5, 0);
      ctx.lineTo(13, 11);
      ctx.lineTo(6, 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      for (const cy of [-13, 0, 13]) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(14, cy - 2.6, 5.2, 5.2);
        ctx.strokeRect(14, cy - 2.6, 5.2, 5.2);
      }

      // Raised crimson-gold center boss
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(13, 0, 5.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(13, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'PHALANX_SHIELD') {
      // Leonidas' Round Spartan Lambda Hoplon Shield
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(10, 0, 16.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(10, 0, 13.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cobalt center boss & bold gold Lambda emblem
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.arc(10, 0, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(4, -7.5);
      ctx.lineTo(17, 0);
      ctx.lineTo(4, 7.5);
      ctx.stroke();
    } else if (style === 'SPEAR') {
      // Leonidas' Spartan Dory Spear
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.lineTo(28, 0);
      ctx.stroke();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 3.0;
      ctx.stroke();

      // Rear gold counterweight spike
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-25, -2.8);
      ctx.lineTo(-33, 0);
      ctx.lineTo(-25, 2.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crimson horsehair tassel streaming behind spearhead
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(24, 1.5);
      ctx.lineTo(13, 10.5);
      ctx.lineTo(19, 3.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Gold collar
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(26, 0, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Two-tone diamond-leaf Spartan spearhead
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.moveTo(27, -5.8);
      ctx.lineTo(49, 0);
      ctx.lineTo(27, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = mainColor;
      ctx.beginPath();
      ctx.moveTo(27, 0);
      ctx.lineTo(49, 0);
      ctx.lineTo(27, 5.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style === 'BOOMERANG') {
      // Atalanta's Golden Crescent Hunting Boomerang
      ctx.fillStyle = mainColor === '#38bdf8' || mainColor === '#ffffff' ? '#facc15' : mainColor;
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-9, -19);
      ctx.quadraticCurveTo(17, 0, -9, 19);
      ctx.quadraticCurveTo(3, 0, -9, -19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(1, -4.5);
      ctx.lineTo(3, 4.5);
      ctx.stroke();
    } else if (style === 'SLINGSHOT') {
      // Odysseus' Y-Forked Naval Slingshot + Aegean Orb
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(2, 0);
      ctx.lineTo(15, -11);
      ctx.moveTo(2, 0);
      ctx.lineTo(15, 11);
      ctx.stroke();

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      ctx.strokeStyle = glowColor === '#ffffff' ? '#fef08a' : glowColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(15, -11);
      ctx.lineTo(-4, 0);
      ctx.lineTo(15, 11);
      ctx.stroke();

      ctx.fillStyle = mainColor === '#38bdf8' || mainColor === '#ffffff' ? '#2dd4bf' : mainColor;
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(-4, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (style === 'STAFF') {
      // Circe's Rose-Gold Crescent Moon Staff + Aquamarine Orb
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 6.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(15, 0);
      ctx.stroke();
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 3.0;
      ctx.stroke();

      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 5.2;
      ctx.beginPath();
      ctx.arc(19, 0, 8.8, -Math.PI * 0.72, Math.PI * 0.72, true);
      ctx.stroke();
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.fillStyle = mainColor === '#38bdf8' || mainColor === '#ffffff' ? '#2dd4bf' : mainColor;
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(21, 0, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(19.5, -1.6, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'SEER') {
      // Prophet's Spinning Golden Astrolabe / Zodiac Relic Ring
      ctx.save();
      ctx.translate(8, 0);
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 5.0;
      ctx.beginPath();
      ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = mainColor === '#38bdf8' || mainColor === '#ffffff' ? '#fde047' : mainColor;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.strokeStyle = glowColor === '#ffffff' ? '#22d3ee' : glowColor;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 5, 0.55, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-13, 0);
      ctx.lineTo(13, 0);
      ctx.moveTo(0, -13);
      ctx.lineTo(0, 13);
      ctx.stroke();

      ctx.fillStyle = '#22d3ee';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (style === 'WHIP') {
      // Bellerophon's Braided Crimson-Gold Whip + Barbed Tip
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 5.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(-5, 0);
      ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 5.2;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.bezierCurveTo(4, -13, 12, 13, 22, 0);
      ctx.stroke();
      ctx.strokeStyle = mainColor === '#38bdf8' || mainColor === '#ffffff' ? '#f59e0b' : mainColor;
      ctx.lineWidth = 2.8;
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-5, 0, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = glowColor === '#ffffff' ? '#fef08a' : glowColor;
      ctx.beginPath();
      ctx.moveTo(21, -3.5);
      ctx.lineTo(31, 0);
      ctx.lineTo(21, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style === 'GAUNTLETS') {
      // Heracles' Spiked Sun-Gold Nemean Gauntlet Fist
      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.2;
      ctx.fillRect(-10, -7, 8, 14);
      ctx.strokeRect(-10, -7, 8, 14);

      for (const ky of [-5.5, 0, 5.5]) {
        ctx.fillStyle = ky === 0 ? '#fef08a' : '#ef4444';
        ctx.beginPath();
        ctx.moveTo(12, ky - 2.6);
        ctx.lineTo(26, ky * 1.15);
        ctx.lineTo(12, ky + 2.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = mainColor === '#38bdf8' || mainColor === '#ffffff' ? '#facc15' : mainColor;
      ctx.beginPath();
      ctx.arc(6, 0, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = glowColor === '#ffffff' ? '#fef08a' : glowColor;
      ctx.beginPath();
      ctx.arc(8, -2, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'LYRE') {
      // Orpheus' Ruby & Gold Apollo Lyre
      ctx.fillStyle = '#e11d48';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-7, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 5.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, -5);
      ctx.quadraticCurveTo(4, -13, 14, -10);
      ctx.moveTo(-4, 5);
      ctx.quadraticCurveTo(4, 13, 14, 10);
      ctx.stroke();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(14, -11.5);
      ctx.lineTo(14, 11.5);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.4;
      for (const sy of [-6, -2, 2, 6]) {
        ctx.beginPath();
        ctx.moveTo(-2, sy * 0.7);
        ctx.lineTo(14, sy);
        ctx.stroke();
      }
      for (const fy of [-11.5, 11.5]) {
        ctx.fillStyle = '#2dd4bf';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(14, fy, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (style === 'SHIFTER_LION') {
      // Nemean Lion Triple Sun-Gold Claws
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.2;
      for (const cy of [-9, 0, 9]) {
        const len = cy === 0 ? 30 : 25;
        ctx.fillStyle = cy === 0 ? '#fef08a' : '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(-8, cy - 3.0);
        ctx.quadraticCurveTo(10, cy - 4.2, len, cy + 2.5);
        ctx.quadraticCurveTo(8, cy + 1.4, -8, cy + 2.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (style === 'SHIFTER_BOAR') {
      // Erymanthian Boar Twin Curving Ivory Tusks
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.3;
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(-4, side * 4.5);
        ctx.quadraticCurveTo(16, side * 12.5, 29, side * 4.2);
        ctx.quadraticCurveTo(13, side * 6.5, -4, side * 8.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(10, side * 8.2, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (style === 'SHIFTER_EAGLE') {
      // Olympian Eagle Cerulean-White & Gold Pinion Wing
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.2;
      const feathers: readonly [number, number, string][] = [
        [-10, 26, '#0ea5e9'],
        [0, 29, '#ffffff'],
        [10, 24, '#facc15'],
      ];
      for (const [fy, fl, fcol] of feathers) {
        ctx.fillStyle = fcol;
        ctx.beginPath();
        ctx.moveTo(-10, fy * 0.35);
        ctx.lineTo(fl, fy * 0.85);
        ctx.lineTo(fl * 0.65, fy + 4);
        ctx.lineTo(-10, fy * 0.65);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (style === 'SHIFTER_WOLF') {
      // Lycaon Wolf Lunar-Silver & Emerald Fang Jaws
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2.2;
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#f1f5f9';
        ctx.beginPath();
        ctx.moveTo(-8, side * 12);
        ctx.lineTo(24, side * 3.5);
        ctx.lineTo(13, side * 8.5);
        ctx.lineTo(2, side * 4.5);
        ctx.lineTo(-8, side * 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.moveTo(11, side * 6.5);
        ctx.lineTo(22, side * 1.2);
        ctx.lineTo(15, side * 9.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private drawSlashArcs(ctx: CanvasRenderingContext2D): void {
    for (const s of this.slashArcs) {
      if (!this.isInView(s.x, s.y, s.radius + 44)) continue;
      const t = clamp(s.life / Math.max(0.001, s.maxLife), 0, 1);
      const progress = 1 - t;
      const r = Math.max(1, s.radius * 0.78);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.globalAlpha = t;

      if (s.isParry && s.weaponStyle) {
        const elMeta = s.element ? ELEMENTAL_WEAPONS[this.getWeaponStyleHeroId(s.weaponStyle)][s.element] : null;
        const mainCol = elMeta ? elMeta.color : s.color;
        const glowCol = elMeta ? elMeta.glowColor : '#fef08a';
        const clashR = s.radius * (0.55 + 0.45 * progress);

        // Defensive parry wave arc in front of the deflected projectile
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 11 * t;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-8, 0, clashR, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();

        ctx.strokeStyle = mainCol;
        ctx.lineWidth = 6.5 * t;
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.6 * t;
        ctx.stroke();

        // Hero's actual held weapon striking/guarding at the parry point
        ctx.save();
        const parryTilt = (s.flip ? -1 : 1) * (0.52 - progress * 0.48);
        ctx.rotate(parryTilt);
        this.drawHeroWeaponSilhouette(ctx, s.weaponStyle, 1.28 * (0.85 + 0.15 * t), mainCol, glowCol, s.flip);
        ctx.restore();

        // Bright clash starburst at impact face
        const starR = 13 * t;
        ctx.fillStyle = glowCol;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * 2 * i) / 8 + progress * 0.6;
          const rad = i % 2 === 0 ? starR : starR * 0.36;
          const px = 14 + Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
        continue;
      }

      if (s.isThrust) {
        const reach = Math.max(40, s.radius);
        const halfW = Math.max(12, (s.thrustWidth ?? 60) * 0.48 * (0.45 + 0.55 * t));

        // Bold Black Ink Outer Spear Lance Cone
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.moveTo(12, -halfW * 0.65);
        ctx.lineTo(reach, 0);
        ctx.lineTo(12, halfW * 0.65);
        ctx.closePath();
        ctx.fill();

        // Comic Color Fill Spear Beam
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(16, -halfW * 0.45);
        ctx.lineTo(reach - 6, 0);
        ctx.lineTo(16, halfW * 0.45);
        ctx.closePath();
        ctx.fill();

        // Crisp White Piercing Core
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(22, -halfW * 0.2);
        ctx.lineTo(reach - 10, 0);
        ctx.lineTo(22, halfW * 0.2);
        ctx.closePath();
        ctx.fill();

        // Flanking Velocity Streak Lines
        ctx.strokeStyle = s.isHeavy ? '#fef08a' : s.color;
        ctx.lineWidth = Math.max(1.5, 3 * t);
        ctx.lineCap = 'round';
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(26, side * halfW * 0.78);
          ctx.lineTo(reach * 0.86, side * halfW * 0.22);
          ctx.stroke();
        }

        // Actual Hero Thrusting Weapon along the strike vector
        if (s.weaponStyle === 'SPEAR') {
          const elMeta = s.element ? ELEMENTAL_WEAPONS.SPEAR[s.element] : null;
          const spearHeadCol = elMeta ? elMeta.glowColor : '#f8fafc';
          const spearShadeCol = elMeta ? elMeta.color : '#94a3b8';
          const shaftStart = reach * 0.16;
          const collarX = reach * 0.74;
          const tipX = reach + 4;

          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 7.5 * (0.65 + 0.35 * t);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(shaftStart, 0);
          ctx.lineTo(collarX, 0);
          ctx.stroke();
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 3.8 * (0.65 + 0.35 * t);
          ctx.stroke();

          // Crimson horsehair tassel
          ctx.fillStyle = '#dc2626';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(collarX - 3, 2);
          ctx.lineTo(collarX - 24, 15 * (0.65 + 0.35 * t));
          ctx.lineTo(collarX - 11, 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Gold collar
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(collarX, 0, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Two-tone Spartan Dory Spearhead
          const headW = Math.min(11, halfW * 0.34);
          ctx.fillStyle = spearHeadCol;
          ctx.beginPath();
          ctx.moveTo(collarX + 2, -headW);
          ctx.lineTo(tipX, 0);
          ctx.lineTo(collarX + 2, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = spearShadeCol;
          ctx.beginPath();
          ctx.moveTo(collarX + 2, 0);
          ctx.lineTo(tipX, 0);
          ctx.lineTo(collarX + 2, headW);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (s.weaponStyle === 'SHIFTER_BOAR') {
          ctx.save();
          ctx.translate(reach * 0.62, 0);
          this.drawHeroWeaponSilhouette(
            ctx,
            'SHIFTER_BOAR',
            Math.max(1.2, reach / 68),
            s.color,
            '#fef08a',
            s.flip
          );
          ctx.restore();
        }

        // Starburst Piercing Tip Impact
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(reach + 10, 0);
        ctx.lineTo(reach - 10, -halfW * 0.35);
        ctx.lineTo(reach - 4, 0);
        ctx.lineTo(reach - 10, halfW * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
        continue;
      }

      if (s.isWhip) {
        const reach = Math.max(48, s.radius);
        const amp = (s.isHeavy ? 26 : 19) * (s.flip ? -1 : 1) * (0.4 + 0.6 * t);
        const segs = 12;

        // Ground Drop-Shadow underneath the whipping 3D cord
        ctx.save();
        ctx.globalAlpha *= 0.32;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = (s.isHeavy ? 9 : 7) * t;
        ctx.beginPath();
        ctx.moveTo(16, 8);
        ctx.bezierCurveTo(reach * 0.34, -amp * 1.15 + 9, reach * 0.68, amp * 1.1 + 7, reach, 5);
        ctx.stroke();
        ctx.restore();

        // Crimson & Gold Whip Hilt Handle when wielded by Bellerophon
        if (s.weaponStyle === 'WHIP') {
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 7.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(2, 0);
          ctx.lineTo(18, 0);
          ctx.stroke();
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 4.0;
          ctx.stroke();
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(17, 0, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Tapered 3D Cylindrical Whip Segments (thick at hilt -> razor thin at tip)
        const evalWhip = (u: number): [number, number] => {
          const inv = 1 - u;
          const p0x = 16;
          const p0y = 0;
          const p1x = reach * 0.34;
          const p1y = -amp * 1.4;
          const p2x = reach * 0.68;
          const p2y = amp * 1.35;
          const p3x = reach;
          const p3y = 0;
          const px = inv * inv * inv * p0x + 3 * inv * inv * u * p1x + 3 * inv * u * u * p2x + u * u * u * p3x;
          const py = inv * inv * inv * p0y + 3 * inv * inv * u * p1y + 3 * inv * u * u * p2y + u * u * u * p3y;
          return [px, py];
        };

        ctx.lineCap = 'round';
        for (let i = 0; i < segs; i++) {
          const u0 = i / segs;
          const u1 = (i + 1) / segs;
          const [x0, y0] = evalWhip(u0);
          const [x1, y1] = evalWhip(u1);
          const taper = 1 - u0 * 0.72;
          const baseW = (s.isHeavy ? 10.5 : 8.2) * taper * t;

          // Ink outline
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = baseW + 4.2 * t;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();

          // Cylindrical body color (alternating crimson/amber braids for Bellerophon's whip)
          ctx.strokeStyle =
            s.weaponStyle === 'WHIP' && !s.element
              ? i % 2 === 0
                ? '#f59e0b'
                : '#ef4444'
              : s.color;
          ctx.lineWidth = baseW;
          ctx.stroke();

          // Upper specular 3D ridge highlight
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1.0, baseW * 0.34);
          ctx.beginPath();
          ctx.moveTo(x0, y0 - baseW * 0.2);
          ctx.lineTo(x1, y1 - baseW * 0.2);
          ctx.stroke();

          // Brass ferrule bands every 3 segments
          if (i === 3 || i === 6 || i === 9) {
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#0a0a0c';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(x0, y0, Math.max(2.2, baseW * 0.58), 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }

        // Pointed barbed spearhead tip at end of Bellerophon's lash
        if (s.weaponStyle === 'WHIP') {
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(reach - 6, -4.8);
          ctx.lineTo(reach + 10, 0);
          ctx.lineTo(reach - 6, 4.8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Supersonic Tip Sweetspot Starburst
        const starR = (s.isHeavy ? 18 : 13) * (0.5 + 0.5 * t);
        ctx.fillStyle = s.isHeavy ? '#fef08a' : '#ffffff';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * 2 * i) / 8;
          const rad = i % 2 === 0 ? starR : starR * 0.42;
          const px = reach + Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (s.element) {
          ctx.fillStyle = s.color;
          for (let k = 1; k <= 4; k++) {
            const [px, py] = evalWhip(k / 5);
            ctx.beginPath();
            ctx.arc(px, py, 3.6 * t, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
        continue;
      }

      if (s.is3dFx) {
        // 3D floor shadow arc underneath the hovering elemental slash/wave
        ctx.save();
        ctx.translate(0, 12);
        ctx.globalAlpha = t * 0.34;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = (s.isHeavy ? 26 : 20) * t;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, r, -s.arc * 0.5, s.arc * 0.5);
        ctx.stroke();
        ctx.restore();
      }

      // Bold Black Ink Outer Swoosh
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = (s.isHeavy ? 24 : 18) * t;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r, -s.arc * 0.5, s.arc * 0.5);
      ctx.stroke();

      // Comic Color Fill Swoosh
      ctx.strokeStyle = s.color;
      ctx.lineWidth = (s.isHeavy ? 16 : 11) * t;
      ctx.beginPath();
      ctx.arc(0, 0, r, -s.arc * 0.5, s.arc * 0.5);
      ctx.stroke();

      // Crisp White Highlight Edge
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4 * t;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.85, -s.arc * 0.42, s.arc * 0.42);
      ctx.stroke();

      // Sweeping Playable Character Weapon Silhouette along the cleave arc
      if (s.weaponStyle) {
        const elMeta = s.element ? ELEMENTAL_WEAPONS[this.getWeaponStyleHeroId(s.weaponStyle)][s.element] : null;
        const wMainCol = elMeta ? elMeta.color : s.color;
        const wGlowCol = elMeta ? elMeta.glowColor : '#f8fafc';
        const leadDir = s.flip ? -1 : 1;
        const isFullWhirl = s.arc >= Math.PI * 1.5;
        const sweepAng = isFullWhirl
          ? (-Math.PI * 0.7 + progress * Math.PI * 1.85) * leadDir
          : (-0.42 + progress * 0.88) * s.arc * leadDir;
        const wScale = clamp(r / 64, 1.0, 1.85);
        const orbitR =
          s.weaponStyle === 'SHIELD' || s.weaponStyle === 'PHALANX_SHIELD'
            ? r * 0.72
            : r * 0.54;
        const tiltAdjust =
          s.weaponStyle === 'SHIELD' || s.weaponStyle === 'PHALANX_SHIELD'
            ? 0
            : 0.24 * leadDir;

        if (isFullWhirl) {
          ctx.save();
          ctx.globalAlpha = t * 0.52;
          const echoAng = sweepAng - 0.92 * leadDir;
          ctx.translate(Math.cos(echoAng) * orbitR, Math.sin(echoAng) * orbitR);
          ctx.rotate(echoAng + tiltAdjust);
          this.drawHeroWeaponSilhouette(ctx, s.weaponStyle, wScale * 0.92, wMainCol, wGlowCol, s.flip);
          ctx.restore();
        }

        ctx.save();
        ctx.translate(Math.cos(sweepAng) * orbitR, Math.sin(sweepAng) * orbitR);
        ctx.rotate(sweepAng + tiltAdjust);
        this.drawHeroWeaponSilhouette(ctx, s.weaponStyle, wScale, wMainCol, wGlowCol, s.flip);
        ctx.restore();
      }

      // Elemental Slash Detail Overlays
      if (s.element === 'FIRE') {
        const spikes = s.isHeavy ? 7 : 5;
        for (let i = 0; i < spikes; i++) {
          const frac = (i + 0.5) / spikes - 0.5;
          const a = frac * s.arc;
          const bx = Math.cos(a) * (r + 4);
          const by = Math.sin(a) * (r + 4);
          const tx = Math.cos(a) * (r + (s.is3dFx ? 26 : 19) * t);
          const ty = Math.sin(a) * (r + (s.is3dFx ? 26 : 19) * t) - (s.is3dFx ? 8 * t : 0);
          if (s.is3dFx) {
            // 3D two-tone crimson & bright-gold magma flame spire
            ctx.fillStyle = '#dc2626';
            ctx.strokeStyle = '#0a0a0c';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(tx, ty);
            ctx.lineTo(bx + Math.sin(a) * 6, by - Math.cos(a) * 6);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.moveTo(bx - Math.sin(a) * 6, by + Math.cos(a) * 6);
            ctx.lineTo(tx, ty);
            ctx.lineTo(bx, by);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#0a0a0c';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(bx - Math.sin(a) * 5, by + Math.cos(a) * 5);
            ctx.lineTo(tx, ty);
            ctx.lineTo(bx + Math.sin(a) * 5, by - Math.cos(a) * 5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }
      } else if (s.element === 'WATER') {
        if (s.is3dFx) {
          // 3D raised curling ocean wall band + crest foam droplets
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 10 * t;
          ctx.beginPath();
          ctx.arc(0, 2, r + 5, -s.arc * 0.48, s.arc * 0.48);
          ctx.stroke();
        }
        ctx.strokeStyle = '#a5f3fc';
        ctx.lineWidth = (s.is3dFx ? 6 : 5) * t;
        ctx.beginPath();
        ctx.arc(0, s.is3dFx ? -3 : 0, r + 9, -s.arc * 0.44, s.arc * 0.44);
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 6; i++) {
          const a = ((i + 0.5) / 6 - 0.5) * s.arc;
          const dx = Math.cos(a) * (r + 14);
          const dy = Math.sin(a) * (r + 14) - (s.is3dFx ? 5 * t : 0);
          ctx.beginPath();
          ctx.arc(dx, dy, (s.is3dFx ? 4.4 : 3.6) * t, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (s.element === 'ICE') {
        const shards = s.isHeavy ? 8 : 6;
        ctx.fillStyle = '#bae6fd';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.8;
        for (let i = 0; i < shards; i++) {
          const a = ((i + 0.5) / shards - 0.5) * s.arc;
          const bx = Math.cos(a) * r;
          const by = Math.sin(a) * r;
          const tx = Math.cos(a) * (r + 17 * t);
          const ty = Math.sin(a) * (r + 17 * t);
          const px = -Math.sin(a) * 4;
          const py = Math.cos(a) * 4;
          ctx.beginPath();
          ctx.moveTo(bx + px, by + py);
          ctx.lineTo(tx, ty);
          ctx.lineTo(bx - px, by - py);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (s.element === 'VENOM') {
        const drops = s.isHeavy ? 7 : 5;
        ctx.fillStyle = '#a3e635';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.8;
        for (let i = 0; i < drops; i++) {
          const a = ((i + 0.5) / drops - 0.5) * s.arc;
          const dr = r + (i % 2 === 0 ? 13 : 6);
          ctx.beginPath();
          ctx.arc(Math.cos(a) * dr, Math.sin(a) * dr, 4.2 * t, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (s.element === 'LIGHTNING') {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3.2 * t;
        ctx.beginPath();
        const segs = 8;
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs - 0.5) * s.arc;
          const j = i === 0 || i === segs ? 0 : (i % 2 === 0 ? 1 : -1) * 9;
          const px = Math.cos(a) * (r + j);
          const py = Math.sin(a) * (r + j);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawShockwaves(ctx: CanvasRenderingContext2D): void {
    for (const sw of this.shockwaves) {
      if (!this.isInView(sw.x, sw.y, sw.maxRadius + 24)) continue;
      const progress = 1 - clamp(sw.life / Math.max(0.001, sw.maxLife), 0, 1);
      const r = Math.max(0.5, sw.maxRadius * (0.2 + 0.8 * progress));
      const fade = 1 - progress;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = Math.max(0.5, (sw.lineWidth + 6) * (1 - progress * 0.5));
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = sw.color;
      ctx.lineWidth = Math.max(0.5, sw.lineWidth * (1 - progress * 0.6));
      ctx.stroke();

      // Inner white-hot echo ring
      if (r > 12) {
        ctx.globalAlpha = fade * 0.72;
        ctx.strokeStyle = '#faf3e0';
        ctx.lineWidth = Math.max(0.5, sw.lineWidth * 0.34 * (1 - progress * 0.5));
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, Math.max(0.5, r * 0.84), 0, Math.PI * 2);
        ctx.stroke();
      }

      // 8 radial comic impact speed-ticks on large shockwaves
      if (sw.maxRadius >= 110 && progress < 0.75) {
        ctx.globalAlpha = fade * 0.85;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        for (let k = 0; k < 8; k++) {
          const ang = (Math.PI * 2 * k) / 8 + 0.22;
          ctx.beginPath();
          ctx.moveTo(sw.x + Math.cos(ang) * (r * 0.9), sw.y + Math.sin(ang) * (r * 0.9));
          ctx.lineTo(sw.x + Math.cos(ang) * (r + 10), sw.y + Math.sin(ang) * (r + 10));
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  private drawElementalFx(ctx: CanvasRenderingContext2D, layer: 'FLOOR' | 'AIR'): void {
    for (const fx of this.elementalFx) {
      const isFloor = fx.kind === 'EARTH_CRACK';
      if ((layer === 'FLOOR' && !isFloor) || (layer === 'AIR' && isFloor)) continue;
      if (!this.isInView(fx.x, fx.y, fx.radius + 90)) continue;

      const t = clamp(fx.life / Math.max(0.001, fx.maxLife), 0, 1);
      const progress = 1 - t;

      ctx.save();
      ctx.translate(fx.x, fx.y);

      if (fx.kind === 'EARTH_CRACK') {
        // 3D perspective radiating ground fissures + extruded basalt spikes
        ctx.save();
        ctx.scale(1, 0.7);
        ctx.rotate(fx.angle);
        ctx.globalAlpha = clamp(t * 1.4, 0, 0.94);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const arms = 6;
        const r = fx.radius * Math.min(1, 0.35 + progress * 2.2);
        for (let a = 0; a < arms; a++) {
          const ang = (Math.PI * 2 * a) / arms + (a % 2 === 0 ? 0.14 : -0.14);
          const x1 = Math.cos(ang) * (r * 0.38);
          const y1 = Math.sin(ang) * (r * 0.38);
          const x2 = Math.cos(ang + 0.18) * (r * 0.72);
          const y2 = Math.sin(ang + 0.18) * (r * 0.72);
          const x3 = Math.cos(ang - 0.08) * r;
          const y3 = Math.sin(ang - 0.08) * r;

          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 6.5;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.lineTo(x3, y3);
          ctx.stroke();

          ctx.strokeStyle = fx.color;
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }
        ctx.restore();

        // 3D erupting stone spikes rising vertically out of fissures
        ctx.globalAlpha = clamp(t * 1.3, 0, 0.96);
        const popH = Math.sin(Math.min(1, progress * 1.8) * Math.PI * 0.75);
        for (let s = 0; s < 3; s++) {
          const ang = fx.angle + s * 2.1;
          const distR = fx.radius * (0.28 + s * 0.18);
          const sx = Math.cos(ang) * distR;
          const sy = Math.sin(ang) * distR * 0.7;
          const sh = Math.max(8, (22 - s * 3) * popH);
          ctx.fillStyle = '#57534e';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sx - 6, sy + 2);
          ctx.lineTo(sx, sy - sh);
          ctx.lineTo(sx + 6, sy + 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#a8a29e';
          ctx.beginPath();
          ctx.moveTo(sx - 6, sy + 2);
          ctx.lineTo(sx, sy - sh);
          ctx.lineTo(sx, sy + 2);
          ctx.closePath();
          ctx.fill();
        }
      } else if (fx.kind === 'TIDAL_WAVE') {
        // 3D floor wake shadow + raised curling ocean wave wall
        const reach = fx.radius * (0.3 + 0.7 * progress);
        ctx.globalAlpha = t * 0.32;
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.ellipse(0, 10, Math.max(8, reach * 0.9), Math.max(5, reach * 0.45), 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(fx.angle);
        ctx.globalAlpha = t * 0.92;
        // Deep sea lower wall extrusion
        ctx.fillStyle = 'rgba(2, 132, 199, 0.84)';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 5, Math.max(8, reach), -0.95, 0.95);
        ctx.arc(0, 5, Math.max(4, reach * 0.62), 0.85, -0.85, true);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Lit aqua upper crest
        ctx.fillStyle = 'rgba(34, 211, 238, 0.82)';
        ctx.beginPath();
        ctx.arc(0, -3, Math.max(8, reach), -0.95, 0.95);
        ctx.arc(0, -3, Math.max(4, reach * 0.68), 0.85, -0.85, true);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Frothy white 3D sea-foam crest
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, -4, Math.max(8, reach - 2), -0.88, 0.88);
        ctx.stroke();
      } else if (fx.kind === 'GEYSER_SPOUT') {
        // 3D floor splash pool ring + erupting volumetric water cylinder column
        const height = fx.radius * 1.42 * Math.sin(Math.min(1, progress * 1.3) * Math.PI * 0.78);
        const w = Math.max(10, fx.radius * 0.38 * t);
        ctx.globalAlpha = t * 0.55;
        ctx.fillStyle = 'rgba(14, 165, 233, 0.35)';
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, 3, w * 1.65, w * 0.78, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.globalAlpha = t;
        // Shadowed right cylinder water face
        ctx.fillStyle = '#0284c7';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-w, 0);
        ctx.quadraticCurveTo(-w * 0.45, -height * 0.55, -w * 1.2, -height);
        ctx.quadraticCurveTo(0, -height - 20, w * 1.2, -height);
        ctx.quadraticCurveTo(w * 0.45, -height * 0.55, w, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Lit aqua left face
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.moveTo(-w, 0);
        ctx.quadraticCurveTo(-w * 0.45, -height * 0.55, -w * 1.2, -height);
        ctx.quadraticCurveTo(-w * 0.2, -height - 16, 0, -height - 16);
        ctx.lineTo(0, 2);
        ctx.closePath();
        ctx.fill();

        // 3D foamy crown disc on top
        ctx.fillStyle = '#e0f2fe';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -height, w * 1.15, Math.max(4, w * 0.46), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (fx.kind === 'WIND_SWIRL') {
        // 3D ground shadow + stacked ascending perspective wind cyclone rings
        ctx.globalAlpha = t * 0.32;
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.ellipse(0, 10, fx.radius * 0.95, fx.radius * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = t * 0.9;
        ctx.lineCap = 'round';
        for (let s = 0; s < 3; s++) {
          const z = s * 11;
          const sr = Math.max(8, fx.radius * (0.48 + 0.5 * progress) * (0.72 + s * 0.18));
          const rot = fx.angle + progress * 5.2 + (Math.PI * 2 * s) / 3;
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 5.5;
          ctx.beginPath();
          ctx.ellipse(0, -z, sr, sr * 0.48, 0, rot, rot + 1.45);
          ctx.stroke();

          ctx.strokeStyle = s === 2 ? '#ecfdf5' : fx.color;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      } else if (fx.kind === 'PHOENIX_WINGS') {
        // 3D floor shadow + layered blazing phoenix wings
        const spread = fx.radius * (0.45 + 0.65 * progress);
        ctx.globalAlpha = t * 0.32;
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.ellipse(0, 14, spread * 0.95, spread * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(fx.angle + Math.PI / 2);
        ctx.globalAlpha = t * 0.95;
        for (const side of [-1, 1]) {
          // Deep crimson 3D lower plume extrusion
          ctx.fillStyle = '#dc2626';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(0, 5);
          ctx.quadraticCurveTo(side * spread * 0.62, -spread * 0.46, side * spread * 1.04, -spread * 0.16);
          ctx.lineTo(side * spread * 0.44, spread * 0.28);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Upper blazing orange feather layer
          ctx.fillStyle = '#f97316';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(side * spread * 0.6, -spread * 0.55, side * spread, -spread * 0.25);
          ctx.lineTo(side * spread * 0.72, spread * 0.08);
          ctx.lineTo(side * spread * 0.88, spread * 0.28);
          ctx.lineTo(side * spread * 0.42, spread * 0.22);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(side * spread * 0.42, -spread * 0.34, side * spread * 0.68, -spread * 0.14);
          ctx.lineTo(side * spread * 0.32, spread * 0.12);
          ctx.closePath();
          ctx.fill();
        }
      } else if (fx.kind === 'LIGHTNING_CLOUD') {
        // 3D cel-shaded billowing thundercloud puff + floor shadow + crackling 3D bolt
        const r = Math.max(8, fx.radius);
        ctx.globalAlpha = t * 0.35;
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.ellipse(0, 32, r * 0.82, r * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = t;
        // Dark shadow cloud base
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 3;
        for (const [cx, cy, cr] of [
          [-r * 0.36, 4, r * 0.34],
          [0, -2, r * 0.42],
          [r * 0.36, 4, r * 0.34],
        ] as [number, number, number][]) {
          ctx.beginPath();
          ctx.arc(cx, cy, cr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        // Lit slate upper cloud puffs
        ctx.fillStyle = '#475569';
        for (const [cx, cy, cr] of [
          [-r * 0.28, -2, r * 0.26],
          [0, -9, r * 0.32],
          [r * 0.28, -2, r * 0.24],
        ] as [number, number, number][]) {
          ctx.beginPath();
          ctx.arc(cx, cy, cr, 0, Math.PI * 2);
          ctx.fill();
        }
        // Jagged inked electric bolt striking downward
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 5;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-4, 6);
        ctx.lineTo(-10, 18);
        ctx.lineTo(2, 18);
        ctx.lineTo(-4, 32);
        ctx.stroke();
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 2.6;
        ctx.stroke();
      } else if (fx.kind === 'FIRE_RING') {
        // 3D perspective Ring of Fire expanding across the floor with towering inked flame spires
        const expand = Math.min(1, 0.25 + progress * 1.45);
        const ringR = Math.max(14, fx.radius * expand);
        const thickness = Math.max(8, 28 * t);
        const flames = 16;

        // Ground scorched glow ring (squashed perspective)
        ctx.save();
        ctx.scale(1, 0.78);
        ctx.globalAlpha = t * 0.92;
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = thickness + 8;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = thickness;
        ctx.stroke();

        ctx.strokeStyle = fx.color;
        ctx.lineWidth = thickness * 0.62;
        ctx.stroke();

        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = Math.max(3, thickness * 0.28);
        ctx.stroke();
        ctx.restore();

        // 3D cel-shaded fire pillars erupting upward around the ring perimeter
        const flameH = Math.max(14, 58 * Math.sin(Math.min(1, progress * 1.6) * Math.PI * 0.85) * t + 14 * t);
        ctx.globalAlpha = clamp(t * 1.35, 0, 0.96);
        for (let f = 0; f < flames; f++) {
          const ang = fx.angle + (Math.PI * 2 * f) / flames + progress * 0.45;
          const px = Math.cos(ang) * ringR;
          const py = Math.sin(ang) * ringR * 0.78;
          const w = 12 + (f % 2) * 4;
          const fh = flameH * (0.82 + (f % 3) * 0.16);

          ctx.fillStyle = f % 2 === 0 ? '#ef4444' : '#f97316';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(px - w, py + 2);
          ctx.quadraticCurveTo(px - w * 0.45, py - fh * 0.55, px, py - fh);
          ctx.quadraticCurveTo(px + w * 0.45, py - fh * 0.55, px + w, py + 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.moveTo(px - w * 0.48, py + 1);
          ctx.quadraticCurveTo(px - w * 0.2, py - fh * 0.35, px, py - fh * 0.68);
          ctx.quadraticCurveTo(px + w * 0.2, py - fh * 0.35, px + w * 0.48, py + 1);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  private drawKeteaRifts(ctx: CanvasRenderingContext2D): void {
    for (const k of this.keteaEruptions) {
      if (!this.isInView(k.x, k.y, k.radius + 110)) continue;
      drawKeteaRiftFloor(ctx, k, this.time);
    }
  }

  private drawKeteaMonsters(ctx: CanvasRenderingContext2D): void {
    for (const k of this.keteaEruptions) {
      if (!this.isInView(k.x, k.y, k.radius + 140)) continue;
      drawKeteaEruption3d(ctx, k, this.time);
    }
  }

  private drawGiantSwordFloors(ctx: CanvasRenderingContext2D): void {
    for (const c of this.giantSwordChops) {
      if (!this.isInView(c.x, c.y, c.reach + 90)) continue;
      drawGiantSwordFloor(ctx, c);
    }
  }

  private drawGiantSwordChops(ctx: CanvasRenderingContext2D): void {
    for (const c of this.giantSwordChops) {
      if (!this.isInView(c.x, c.y, c.reach + 140)) continue;
      drawGiantSwordChop3d(ctx, c);
    }
  }

  private drawPoseidonTentacles(ctx: CanvasRenderingContext2D): void {
    for (const s of this.poseidonTentacles) {
      const mx = (s.startX + s.targetX) * 0.5;
      const my = (s.startY + s.targetY) * 0.5;
      const span = dist(s.startX, s.startY, s.targetX, s.targetY) * 0.5 + s.radius + 140;
      if (!this.isInView(mx, my, span)) continue;
      drawPoseidonTentacle3d(ctx, s, this.time);
    }
  }

  private drawElemental3dFx(ctx: CanvasRenderingContext2D): void {
    for (const fx of this.elemental3dFx) {
      if (!this.isInView(fx.x, fx.y, fx.radius + 110)) continue;
      const t = clamp(fx.life / Math.max(0.001, fx.maxLife), 0, 1);
      const progress = 1 - t;
      const pop = Math.sin(Math.min(1, progress * 1.45) * Math.PI * 0.75);
      const baseR = Math.max(8, fx.radius * (0.6 + 0.55 * progress));

      ctx.save();
      ctx.translate(fx.x, fx.y);

      if (fx.element === 'FIRE') {
        // 3D perspective lava base shadow & glowing ring
        ctx.globalAlpha = t * 0.45;
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.ellipse(0, 4, Math.max(1, baseR * 0.95), Math.max(0.8, baseR * 0.44), 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = t * 0.85;
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 2, Math.max(1, baseR * 0.86), Math.max(0.8, baseR * 0.4), 0, 0, Math.PI * 2);
        ctx.stroke();

        // Towering 3D faceted flame cone / magma spire
        const h = Math.max(18, fx.radius * 2.15 * pop);
        const w = Math.max(8, fx.radius * 0.58 * (0.45 + 0.55 * t));
        const sway = Math.sin(fx.seed + progress * 9) * 5;

        // Right shadowed crimson face
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(0, 5);
        ctx.lineTo(w, 0);
        ctx.quadraticCurveTo(w * 0.55, -h * 0.55, sway, -h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Left lit bright-orange face
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(0, 5);
        ctx.lineTo(-w, 0);
        ctx.quadraticCurveTo(-w * 0.55, -h * 0.55, sway, -h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner white-gold volumetric core
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.quadraticCurveTo(-w * 0.42, -h * 0.25, sway * 0.6, -h * 0.68);
        ctx.quadraticCurveTo(w * 0.42, -h * 0.25, 0, 2);
        ctx.closePath();
        ctx.fill();

        // 3D orbiting glowing magma spheres with cast shadows
        for (let i = 0; i < 3; i++) {
          const ang = fx.seed + progress * 6.5 + (Math.PI * 2 * i) / 3;
          const ox = Math.cos(ang) * baseR * 0.72;
          const oy = Math.sin(ang) * baseR * 0.34;
          const oz = 10 + progress * 28 + i * 6;
          const orbR = Math.max(1.5, 4.5 * t);
          ctx.globalAlpha = t * 0.35;
          ctx.fillStyle = '#0a0a0c';
          ctx.beginPath();
          ctx.ellipse(ox, oy + 3, orbR * 0.9, orbR * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = t;
          ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#fb923c';
          ctx.beginPath();
          ctx.arc(ox, oy - oz, orbR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      } else if (fx.element === 'WATER') {
        // 3D perspective concentric water ripples on floor
        ctx.globalAlpha = t * 0.78;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(0, 3, Math.max(1, baseR * 1.15), Math.max(0.8, baseR * 0.52), 0, 0, Math.PI * 2);
        ctx.stroke();

        // Rising 3D cel-shaded translucent aqua splash dome (no per-frame gradient allocation)
        const domeR = Math.max(8, fx.radius * 0.78 * pop);
        const domeH = domeR * 0.95;

        ctx.globalAlpha = t * 0.86;
        ctx.fillStyle = 'rgba(8, 145, 178, 0.85)';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 2, domeR, Math.max(2, domeR * 0.45), 0, 0, Math.PI);
        ctx.quadraticCurveTo(-domeR, -domeH * 1.15, 0, -domeH * 1.15);
        ctx.quadraticCurveTo(domeR, -domeH * 1.15, domeR, 2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(34, 211, 238, 0.76)';
        ctx.beginPath();
        ctx.ellipse(-domeR * 0.14, -domeH * 0.36, Math.max(2, domeR * 0.68), Math.max(2, domeH * 0.64), -0.15, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
        ctx.beginPath();
        ctx.ellipse(-domeR * 0.28, -domeH * 0.62, Math.max(1.5, domeR * 0.32), Math.max(1.5, domeH * 0.26), -0.25, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(0, 2, domeR, Math.max(2, domeR * 0.45), 0, 0, Math.PI);
        ctx.quadraticCurveTo(-domeR, -domeH * 1.15, 0, -domeH * 1.15);
        ctx.quadraticCurveTo(domeR, -domeH * 1.15, domeR, 2);
        ctx.closePath();
        ctx.stroke();

        // Glossy 3D dome specular highlight
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-domeR * 0.2, -domeH * 0.42, Math.max(3, domeR * 0.48), Math.PI * 1.08, Math.PI * 1.52);
        ctx.stroke();

        // Arched 3D water crown jets around dome
        for (let i = 0; i < 4; i++) {
          const ang = fx.seed + (Math.PI * 2 * i) / 4;
          const jx = Math.cos(ang) * baseR * 0.78;
          const jy = Math.sin(ang) * baseR * 0.36;
          const jz = Math.sin(progress * Math.PI) * 28;
          const jr = Math.max(1.5, 4.2 * t);
          ctx.fillStyle = '#67e8f9';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(jx, jy - jz, jr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (fx.element === 'ICE') {
        // 3D frosted floor shadow ellipse
        ctx.globalAlpha = t * 0.42;
        ctx.fillStyle = '#0c4a6e';
        ctx.beginPath();
        ctx.ellipse(0, 4, Math.max(1, baseR * 0.92), Math.max(0.8, baseR * 0.42), 0, 0, Math.PI * 2);
        ctx.fill();

        // 3D faceted frost crystal spires erupting vertically
        ctx.globalAlpha = t * 0.95;
        const spires: [number, number, number, number][] = [
          [-fx.radius * 0.34, 2, fx.radius * 0.24, fx.radius * 0.98 * pop],
          [fx.radius * 0.34, 2, fx.radius * 0.24, fx.radius * 0.92 * pop],
          [0, 5, fx.radius * 0.34, fx.radius * 1.65 * pop],
        ];
        for (const [sx, sy, sw, sh] of spires) {
          const h = Math.max(10, sh);
          const w = Math.max(5, sw);
          const ridgeX = sx - w * 0.16;

          // Left sunlit ice facet
          ctx.fillStyle = '#e0f2fe';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(sx - w, sy - h * 0.2);
          ctx.lineTo(sx, sy - h);
          ctx.lineTo(ridgeX, sy + 2);
          ctx.lineTo(sx - w * 0.72, sy + 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Front mid-tone ice facet
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.moveTo(ridgeX, sy + 2);
          ctx.lineTo(sx, sy - h);
          ctx.lineTo(sx + w * 0.46, sy + 3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Right deep-shadow crystal facet
          ctx.fillStyle = '#0284c7';
          ctx.beginPath();
          ctx.moveTo(sx + w * 0.46, sy + 3);
          ctx.lineTo(sx, sy - h);
          ctx.lineTo(sx + w, sy - h * 0.18);
          ctx.lineTo(sx + w * 0.78, sy + 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (fx.element === 'VENOM') {
        // 3D bubbling toxic floor pool ellipse
        ctx.globalAlpha = t * 0.55;
        ctx.fillStyle = '#14532d';
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, 3, Math.max(1, baseR * 0.92), Math.max(0.8, baseR * 0.42), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 3 levitating 3D shaded glossy acid spheres sorted back-to-front
        const orbs: { x: number; y: number; z: number; r: number; depth: number }[] = [];
        for (let i = 0; i < 3; i++) {
          const ang = fx.seed + progress * 4.5 + (Math.PI * 2 * i) / 3;
          const ox = Math.cos(ang) * baseR * 0.52;
          const oy = Math.sin(ang) * baseR * 0.24;
          const oz = 12 + progress * 34 + i * 7;
          orbs.push({ x: ox, y: oy, z: oz, r: Math.max(3, (6.5 + (i % 2) * 2.5) * t), depth: Math.sin(ang) });
        }
        orbs.sort((a, b) => a.depth - b.depth);
        for (const orb of orbs) {
          // Ground shadow below orb
          ctx.globalAlpha = t * 0.36;
          ctx.fillStyle = '#052e16';
          ctx.beginPath();
          ctx.ellipse(orb.x, orb.y + 3, orb.r * 0.9, orb.r * 0.44, 0, 0, Math.PI * 2);
          ctx.fill();

          // 3D cel-lit venom sphere (no per-frame gradient allocation)
          ctx.globalAlpha = t * 0.96;
          const sy = orb.y - orb.z;
          const orR = Math.max(1.2, orb.r);
          ctx.fillStyle = '#15803d';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(orb.x, sy, orR, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4ade80';
          ctx.beginPath();
          ctx.arc(orb.x - orR * 0.14, sy - orR * 0.14, Math.max(0.8, orR * 0.76), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ecfccb';
          ctx.beginPath();
          ctx.arc(orb.x - orR * 0.34, sy - orR * 0.36, Math.max(0.6, orR * 0.28), 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(orb.x, sy, orR, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (fx.element === 'LIGHTNING') {
        // 3D perspective electric corona disc on floor
        ctx.globalAlpha = t * 0.85;
        ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(0, 3, Math.max(1, baseR * 0.98), Math.max(0.8, baseR * 0.45), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Vertical 3D volumetric sky-to-ground plasma cylinder beam (layered cel bands)
        const beamH = Math.max(60, fx.radius * 3.1);
        const beamW = Math.max(4, fx.radius * 0.38 * t);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.fillRect(-beamW, -beamH, beamW * 2, beamH + 4);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.76)';
        ctx.fillRect(-beamW * 0.56, -beamH, beamW * 1.12, beamH + 4);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.fillRect(-beamW * 0.22, -beamH, beamW * 0.44, beamH + 4);

        // Tilted 3D plasma helix ring orbiting the beam
        const ringZ = 18 + progress * 32;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, -ringZ, Math.max(4, baseR * 0.65), Math.max(2, baseR * 0.24), 0.18, 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.element === 'WIND') {
        // 3D ground shadow ellipse + ascending emerald/cyan stacked cyclone funnel
        ctx.globalAlpha = t * 0.38;
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.ellipse(0, 5, Math.max(1, baseR * 0.92), Math.max(0.8, baseR * 0.42), 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = t * 0.92;
        for (let ring = 0; ring < 4; ring++) {
          const z = 4 + ring * 13 * pop;
          const rx = Math.max(6, baseR * (0.36 + ring * 0.2));
          const ry = rx * 0.44;
          const rot = fx.seed + progress * (11 - ring * 2) + ring * 1.3;
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 4.6;
          ctx.beginPath();
          ctx.ellipse(0, -z, rx, ry, 0, rot, rot + Math.PI * 1.45);
          ctx.stroke();
          ctx.strokeStyle = ring % 2 === 0 ? '#ecfdf5' : '#34d399';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
        // Orbiting 3D wind-blade streaks
        for (let i = 0; i < 3; i++) {
          const ang = fx.seed + progress * 8 + (Math.PI * 2 * i) / 3;
          const wx = Math.cos(ang) * baseR * 0.78;
          const wy = Math.sin(ang) * baseR * 0.34 - (14 + progress * 26);
          ctx.fillStyle = '#a7f3d0';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(wx, wy, 6, 2.5, ang + Math.PI / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (fx.element === 'EARTH') {
        // 3D crater shadow + erupting multi-faceted basalt obelisk spires + levitating boulders
        ctx.globalAlpha = t * 0.44;
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.ellipse(0, 5, Math.max(1, baseR * 1.05), Math.max(0.8, baseR * 0.48), 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = t * 0.96;
        const pillars: [number, number, number, number][] = [
          [-fx.radius * 0.38, 2, fx.radius * 0.24, fx.radius * 0.95 * pop],
          [fx.radius * 0.38, 2, fx.radius * 0.24, fx.radius * 0.9 * pop],
          [0, 5, fx.radius * 0.34, fx.radius * 1.55 * pop],
        ];
        for (const [px, py, pw, ph] of pillars) {
          const h = Math.max(10, ph);
          const w = Math.max(6, pw);
          ctx.fillStyle = '#a8a29e';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(px - w, py);
          ctx.lineTo(px, py - h);
          ctx.lineTo(px, py + 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#57534e';
          ctx.beginPath();
          ctx.moveTo(px, py + 4);
          ctx.lineTo(px, py - h);
          ctx.lineTo(px + w, py);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        // Orbiting 3D levitating boulders with ground shadows
        for (let i = 0; i < 3; i++) {
          const ang = fx.seed + progress * 4.5 + (Math.PI * 2 * i) / 3;
          const bx = Math.cos(ang) * baseR * 0.78;
          const by = Math.sin(ang) * baseR * 0.35;
          const bz = 14 + Math.sin(progress * Math.PI) * 26;
          ctx.globalAlpha = t * 0.35;
          ctx.fillStyle = '#0a0a0c';
          ctx.beginPath();
          ctx.ellipse(bx, by + 3, 5.5, 2.8, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = t * 0.96;
          ctx.fillStyle = i === 0 ? '#f97316' : '#78716c';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(bx, by - bz, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (fx.element === 'SOULFIRE') {
        // 3D arcane rune ellipse + towering spectral violet-gold soulflame cone + orbiting soul wisps
        ctx.globalAlpha = t * 0.72;
        ctx.fillStyle = 'rgba(139, 92, 246, 0.28)';
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, 3, Math.max(1, baseR * 0.96), Math.max(0.8, baseR * 0.44), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const h = Math.max(18, fx.radius * 1.95 * pop);
        const w = Math.max(8, fx.radius * 0.48 * (0.45 + 0.55 * t));
        ctx.globalAlpha = t * 0.94;
        ctx.fillStyle = '#7e22ce';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.lineTo(w, 0);
        ctx.lineTo(0, -h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#c084fc';
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.lineTo(-w, 0);
        ctx.lineTo(0, -h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-w * 0.35, -h * 0.25);
        ctx.lineTo(0, -h * 0.65);
        ctx.lineTo(w * 0.35, -h * 0.25);
        ctx.closePath();
        ctx.fill();

        for (let i = 0; i < 3; i++) {
          const ang = fx.seed - progress * 6 + (Math.PI * 2 * i) / 3;
          const ox = Math.cos(ang) * baseR * 0.68;
          const oy = Math.sin(ang) * baseR * 0.32 - (12 + progress * 28);
          ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#e9d5ff';
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(ox, oy, Math.max(1.5, 4.5 * t), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (fx.element === 'STARFALL') {
        // 3D celestial impact glyph ellipse + descending faceted golden star obelisk + ascending orbit rings
        ctx.globalAlpha = t * 0.78;
        ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, 3, Math.max(1, baseR * 0.96), Math.max(0.8, baseR * 0.44), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Towering golden-cyan 3D crystal star column
        const h = Math.max(20, fx.radius * 2.1 * pop);
        const w = Math.max(8, fx.radius * 0.44 * t);
        ctx.globalAlpha = t * 0.95;
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(w, -h * 0.32);
        ctx.lineTo(0, -h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(-w, -h * 0.32);
        ctx.lineTo(0, -h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Ascending 3D star-dust rings
        const ringZ = 10 + progress * 34;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, -ringZ, Math.max(5, baseR * 0.64), Math.max(2, baseR * 0.26), -0.15, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    ctx.strokeStyle = '#0a0a0c';
    ctx.lineWidth = 1.6;
    for (const pt of this.particles) {
      if (!pt.active || !this.isInView(pt.x, pt.y, pt.size * 3 + 24)) continue;
      const t = clamp(pt.life / Math.max(0.001, pt.maxLife), 0, 1);
      const z = pt.is3D ? Math.max(0, pt.z ?? 0) : 0;
      const persp = pt.is3D ? 1 + Math.min(0.65, z * 0.0085) : 1;
      const py = pt.y - z;
      const r = Math.max(0.5, pt.size * (0.45 + 0.55 * t) * persp);
      const doStroke = r >= 2.6 && t >= 0.45;

      if (pt.is3D) {
        const shadowScale = Math.max(0.35, 1 - z * 0.011);
        ctx.globalAlpha = t * 0.36;
        ctx.fillStyle = '#0a0a0c';
        ctx.beginPath();
        ctx.ellipse(
          pt.x,
          pt.y + 3,
          Math.max(0.8, r * 0.9 * shadowScale),
          Math.max(0.5, r * 0.42 * shadowScale),
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      ctx.globalAlpha = t;
      ctx.fillStyle = pt.color;

      const shape = pt.shape ?? 'CIRCLE';
      if (shape === 'FLAME') {
        ctx.beginPath();
        ctx.moveTo(pt.x, py - r * 1.6);
        ctx.quadraticCurveTo(pt.x + r * 1.1, py, pt.x, py + r * 0.9);
        ctx.quadraticCurveTo(pt.x - r * 1.1, py, pt.x, py - r * 1.6);
        ctx.fill();
        if (doStroke) ctx.stroke();
        if (pt.is3D && r >= 2.6) {
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.arc(pt.x, py + r * 0.1, Math.max(0.8, r * 0.42), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (shape === 'DROP') {
        const ang = Math.atan2(pt.vy - (pt.vz ?? 0) * 0.25, pt.vx);
        ctx.save();
        ctx.translate(pt.x, py);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(r * 1.4, 0);
        ctx.quadraticCurveTo(0, -r * 0.95, -r * 1.2, 0);
        ctx.quadraticCurveTo(0, r * 0.95, r * 1.4, 0);
        ctx.fill();
        if (doStroke) ctx.stroke();
        if (pt.is3D && r >= 2.6) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(r * 0.15, -r * 0.28, Math.max(0.7, r * 0.28), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (shape === 'SHARD') {
        if (pt.is3D) {
          ctx.save();
          ctx.translate(pt.x, py);
          ctx.rotate(pt.rot ?? 0);
          // 3D faceted frost crystal octahedron
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.moveTo(0, -r * 1.45);
          ctx.lineTo(0, r * 0.15);
          ctx.lineTo(-r * 0.9, 0);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.moveTo(0, -r * 1.45);
          ctx.lineTo(r * 0.9, 0);
          ctx.lineTo(0, r * 0.15);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#0284c7';
          ctx.beginPath();
          ctx.moveTo(-r * 0.9, 0);
          ctx.lineTo(0, r * 0.15);
          ctx.lineTo(r * 0.9, 0);
          ctx.lineTo(0, r * 1.45);
          ctx.closePath();
          ctx.fill();

          if (doStroke) {
            ctx.beginPath();
            ctx.moveTo(0, -r * 1.45);
            ctx.lineTo(r * 0.9, 0);
            ctx.lineTo(0, r * 1.45);
            ctx.lineTo(-r * 0.9, 0);
            ctx.closePath();
            ctx.stroke();
          }
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.moveTo(pt.x, py - r * 1.4);
          ctx.lineTo(pt.x + r * 0.85, py);
          ctx.lineTo(pt.x, py + r * 1.4);
          ctx.lineTo(pt.x - r * 0.85, py);
          ctx.closePath();
          ctx.fill();
          if (doStroke) ctx.stroke();
        }
      } else if (shape === 'BUBBLE') {
        ctx.beginPath();
        ctx.arc(pt.x, py, r, 0, Math.PI * 2);
        ctx.fill();
        if (pt.is3D && r >= 2.2) {
          // 3D lower shadow crescent
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.arc(pt.x, py, r * 0.92, 0.2, Math.PI - 0.1);
          ctx.fill();
        }
        if (doStroke) {
          ctx.beginPath();
          ctx.arc(pt.x, py, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (doStroke) {
          ctx.fillStyle = '#ecfccb';
          ctx.beginPath();
          ctx.arc(pt.x - r * 0.32, py - r * 0.32, Math.max(0.6, r * 0.32), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (shape === 'SPARK') {
        const ang = Math.atan2(pt.vy - (pt.vz ?? 0) * 0.2, pt.vx);
        const len = r * 2.1;
        ctx.beginPath();
        ctx.moveTo(pt.x - Math.cos(ang) * len, py - Math.sin(ang) * len);
        ctx.lineTo(pt.x + Math.cos(ang) * len, py + Math.sin(ang) * len);
        if (doStroke) {
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = 4;
          ctx.stroke();
        }
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        if (pt.is3D) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.6;
      } else if (shape === 'HEART') {
        const hs = r * 1.05;
        ctx.beginPath();
        ctx.moveTo(pt.x, py + hs * 0.9);
        ctx.bezierCurveTo(pt.x - hs * 1.4, py, pt.x - hs * 0.9, py - hs * 1.1, pt.x, py - hs * 0.35);
        ctx.bezierCurveTo(pt.x + hs * 0.9, py - hs * 1.1, pt.x + hs * 1.4, py, pt.x, py + hs * 0.9);
        ctx.fill();
        if (doStroke) ctx.stroke();
      } else if (shape === 'STAR') {
        const sr = r * 1.35;
        ctx.beginPath();
        ctx.moveTo(pt.x, py - sr);
        ctx.lineTo(pt.x + sr * 0.32, py - sr * 0.32);
        ctx.lineTo(pt.x + sr, py);
        ctx.lineTo(pt.x + sr * 0.32, py + sr * 0.32);
        ctx.lineTo(pt.x, py + sr);
        ctx.lineTo(pt.x - sr * 0.32, py + sr * 0.32);
        ctx.lineTo(pt.x - sr, py);
        ctx.lineTo(pt.x - sr * 0.32, py - sr * 0.32);
        ctx.closePath();
        ctx.fill();
        if (doStroke) ctx.stroke();
        if (pt.is3D && r >= 2.2) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(pt.x, py, Math.max(0.8, sr * 0.28), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (shape === 'RING') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pt.x, py, r * 1.25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#0a0a0c';
        ctx.lineWidth = 1.6;
      } else if (shape === 'ROCK') {
        // 3D faceted shaded stone chunk
        if (pt.is3D) {
          ctx.save();
          ctx.translate(pt.x, py);
          ctx.rotate(pt.rot ?? 0);
          ctx.fillStyle = '#57534e';
          ctx.beginPath();
          ctx.moveTo(-r * 0.9, -r * 0.45);
          ctx.lineTo(r * 0.2, -r * 1.15);
          ctx.lineTo(r * 1.05, -r * 0.2);
          ctx.lineTo(r * 0.55, r * 0.95);
          ctx.lineTo(-r * 0.8, r * 0.75);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.moveTo(-r * 0.9, -r * 0.45);
          ctx.lineTo(r * 0.2, -r * 1.15);
          ctx.lineTo(r * 1.05, -r * 0.2);
          ctx.lineTo(0, r * 0.15);
          ctx.closePath();
          ctx.fill();

          if (doStroke) {
            ctx.beginPath();
            ctx.moveTo(-r * 0.9, -r * 0.45);
            ctx.lineTo(r * 0.2, -r * 1.15);
            ctx.lineTo(r * 1.05, -r * 0.2);
            ctx.lineTo(r * 0.55, r * 0.95);
            ctx.lineTo(-r * 0.8, r * 0.75);
            ctx.closePath();
            ctx.stroke();
          }
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.moveTo(pt.x - r * 0.9, py - r * 0.5);
          ctx.lineTo(pt.x + r * 0.2, py - r * 1.15);
          ctx.lineTo(pt.x + r * 1.05, py - r * 0.2);
          ctx.lineTo(pt.x + r * 0.55, py + r * 0.95);
          ctx.lineTo(pt.x - r * 0.8, py + r * 0.75);
          ctx.closePath();
          ctx.fill();
          if (doStroke) ctx.stroke();
        }
      } else if (shape === 'GUST') {
        // Curved 3D wind-ribbon air streak
        const ang = Math.atan2(pt.vy - (pt.vz ?? 0) * 0.2, pt.vx);
        ctx.save();
        ctx.translate(pt.x, py);
        ctx.rotate(ang);
        ctx.lineCap = 'round';
        if (pt.is3D && doStroke) {
          ctx.strokeStyle = '#0a0a0c';
          ctx.lineWidth = Math.max(2.6, r * 0.85);
          ctx.beginPath();
          ctx.moveTo(-r * 1.9, 0);
          ctx.quadraticCurveTo(0, -r * 0.95, r * 1.8, 0);
          ctx.stroke();
        }
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1.5, r * 0.55);
        ctx.beginPath();
        ctx.moveTo(-r * 1.9, 0);
        ctx.quadraticCurveTo(0, -r * 0.95, r * 1.8, 0);
        ctx.stroke();
        if (pt.is3D) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(0.8, r * 0.24);
          ctx.beginPath();
          ctx.moveTo(-r * 1.2, -r * 0.2);
          ctx.quadraticCurveTo(0, -r * 0.85, r * 1.2, -r * 0.2);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, py, r, 0, Math.PI * 2);
        ctx.fill();
        if (doStroke) ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D): void {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0a0a0c';
    let lastFontSize = -1;
    for (const ft of this.floatingTexts) {
      if (!this.isInView(ft.x, ft.y, 48)) continue;
      const alpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      const fontSize = Math.round(16 * ft.scale);
      if (fontSize !== lastFontSize) {
        lastFontSize = fontSize;
        ctx.font = `700 ${fontSize}px "Bangers", Impact, sans-serif`;
      }
      if (ft.shadowColor) {
        ctx.fillStyle = ft.shadowColor;
        ctx.fillText(ft.text, ft.x + 2.5, ft.y + 3);
      }
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
  }

  private drawComicCallouts(ctx: CanvasRenderingContext2D): void {
    for (const cc of this.comicCallouts) {
      if (!this.isInView(cc.x, cc.y, 90)) continue;
      const progress = 1 - clamp(cc.life / cc.maxLife, 0, 1);
      const popScale =
        progress < 0.18
          ? 0.65 + (progress / 0.18) * 0.55
          : 1.2 - (progress - 0.18) * 0.25;
      const alpha = progress > 0.72 ? (1 - progress) / 0.28 : 1;

      ctx.save();
      ctx.translate(cc.x, cc.y);
      ctx.rotate(cc.rotation);
      ctx.scale(cc.scale * popScale, cc.scale * popScale);
      ctx.globalAlpha = clamp(alpha, 0, 1);

      // Spiky Comic Starburst Polygon
      const rx = 38;
      const ry = 22;
      ctx.beginPath();
      const total = cc.spikes * 2;
      for (let i = 0; i < total; i++) {
        const ang = (Math.PI * 2 * i) / total;
        const mult = i % 2 === 0 ? 1.22 : 0.72;
        const px = Math.cos(ang) * rx * mult;
        const py = Math.sin(ang) * ry * mult;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = cc.burstColor;
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#0a0a0c';
      ctx.stroke();

      // Bold Comic Onomatopoeia Lettering
      ctx.font = `400 24px "Bangers", Impact, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#0a0a0c';
      ctx.strokeText(cc.text, 0, 1);
      ctx.fillStyle = cc.fillColor;
      ctx.fillText(cc.text, 0, 1);

      ctx.restore();
    }
  }

  private drawAimReticle(ctx: CanvasRenderingContext2D): void {
    if (this.autoAim) {
      const target = this.findAutoAimTarget(820);
      if (!target) return;
      const pulse = 1 + Math.sin(this.time * 10) * 0.1;
      const ringR = Math.max(14, target.radius * 0.72) * pulse;
      ctx.save();
      ctx.translate(target.x, target.y);
      ctx.rotate(this.time * 1.8);
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (ringR - 4), Math.sin(a) * (ringR - 4));
        ctx.lineTo(Math.cos(a) * (ringR + 5), Math.sin(a) * (ringR + 5));
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (!this.input.hasMouseMoved || this.input.touchMode) return;
    const rx = this.input.mouseWorldX;
    const ry = this.input.mouseWorldY;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.strokeStyle = '#0a0a0c';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#0a0a0c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawXpGems(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.xpGems.length; i++) {
      const g = this.xpGems[i];
      if (!this.isInView(g.x, g.y, 18)) continue;
      const bob = Math.sin(g.bobPhase) * 2.2;
      const sz = g.tier === 'LARGE' ? 8.5 : g.tier === 'MEDIUM' ? 6.8 : 5.2;
      const fill = g.tier === 'LARGE' ? '#facc15' : g.tier === 'MEDIUM' ? '#34d399' : '#38bdf8';

      ctx.save();
      ctx.translate(g.x, g.y + bob);
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -sz);
      ctx.lineTo(sz * 0.78, 0);
      ctx.lineTo(0, sz);
      ctx.lineTo(-sz * 0.78, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawBossChests(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.bossChests.length; i++) {
      const c = this.bossChests[i];
      const bob = Math.sin(c.bobPhase) * 4;
      const pulse = 1 + Math.sin(c.bobPhase * 1.5) * 0.12;

      ctx.save();
      ctx.translate(c.x, c.y + bob);

      // Golden beacon ring
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -bob, 30 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Drop shadow
      ctx.fillStyle = 'rgba(10, 10, 12, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 18 - bob, 18, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tome Chest body
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 3.2;
      ctx.fillRect(-16, -11, 32, 22);
      ctx.strokeRect(-16, -11, 32, 22);

      // Gold lid & clasp
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-17, -14, 34, 9);
      ctx.strokeRect(-17, -14, 34, 9);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-4, -8, 8, 9);
      ctx.strokeRect(-4, -8, 8, 9);

      ctx.restore();
    }
  }

  private drawNightVeil(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    shakeX: number,
    shakeY: number
  ): void {
    if (this.graphicsQuality === 'LOW') {
      // Lightweight border shadow frame without offscreen compositing
      ctx.fillStyle = 'rgba(6, 8, 20, 0.24)';
      const edgeW = Math.round(w * 0.09);
      const edgeH = Math.round(h * 0.09);
      ctx.fillRect(0, 0, w, edgeH);
      ctx.fillRect(0, h - edgeH, w, edgeH);
      ctx.fillRect(0, edgeH, edgeW, h - edgeH * 2);
      ctx.fillRect(w - edgeW, edgeH, edgeW, h - edgeH * 2);
      return;
    }
    if (typeof document === 'undefined') return;
    const scale = this.graphicsQuality === 'MEDIUM' ? 0.33 : 0.5;
    const lw = Math.max(1, Math.floor(w * scale));
    const lh = Math.max(1, Math.floor(h * scale));
    if (!this.lightCanvas) {
      this.lightCanvas = document.createElement('canvas');
      this.lightCtx = this.lightCanvas.getContext('2d');
    }
    if (!this.lightCanvas || !this.lightCtx) return;
    if (this.lightCanvas.width !== lw || this.lightCanvas.height !== lh) {
      this.lightCanvas.width = lw;
      this.lightCanvas.height = lh;
    }

    if (!this.lightStampCanvas) {
      const stamp = document.createElement('canvas');
      stamp.width = 128;
      stamp.height = 128;
      const sctx = stamp.getContext('2d');
      if (sctx) {
        const g = sctx.createRadialGradient(64, 64, 64 * 0.12, 64, 64, 64);
        g.addColorStop(0, 'rgba(0, 0, 0, 1)');
        g.addColorStop(0.58, 'rgba(0, 0, 0, 0.82)');
        g.addColorStop(0.84, 'rgba(0, 0, 0, 0.32)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        sctx.fillStyle = g;
        sctx.fillRect(0, 0, 128, 128);
      }
      this.lightStampCanvas = stamp;
    }

    const lctx = this.lightCtx;
    const stamp = this.lightStampCanvas;
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, lw, lh);
    lctx.fillStyle = 'rgba(6, 8, 20, 0.74)';
    lctx.fillRect(0, 0, lw, lh);

    const toLightX = (wx: number) => ((wx - this.camX) * this.camScale + w / 2 + shakeX) * scale;
    const toLightY = (wy: number) => ((wy - this.camY) * this.camScale + h / 2 + shakeY) * scale;
    const punchLight = (wx: number, wy: number, worldRadius: number, strength = 1) => {
      const lx = toLightX(wx);
      const ly = toLightY(wy);
      const lr = worldRadius * this.camScale * scale;
      if (lx + lr < 0 || lx - lr > lw || ly + lr < 0 || ly - lr > lh || lr <= 1) return;
      lctx.globalAlpha = strength;
      lctx.drawImage(stamp, lx - lr, ly - lr, lr * 2, lr * 2);
    };

    lctx.globalCompositeOperation = 'destination-out';

    // Player Torchlight Pool
    const p = this.player;
    const torchPulse = 1 + Math.sin(this.time * 6) * 0.02;
    punchLight(p.x, p.y, 325 * this.stats.visionRadiusMult * torchPulse, 1);

    // Arena Perimeter Braziers
    for (let i = 0; i < ARENA_BRAZIERS.length; i++) {
      punchLight(ARENA_BRAZIERS[i][0], ARENA_BRAZIERS[i][1], 145, 0.72);
    }

    // Bosses & Boss Chests
    if (this.activeBoss) {
      punchLight(this.activeBoss.x, this.activeBoss.y, 190, 0.75);
    }
    if (this.hadesVictoryActive) {
      punchLight(this.hadesVictoryX, this.hadesVictoryY, 270, 1);
    }
    for (let i = 0; i < this.bossChests.length; i++) {
      punchLight(this.bossChests[i].x, this.bossChests[i].y, 130, 0.85);
    }
    for (let i = 0; i < this.weaponDrops.length; i++) {
      punchLight(this.weaponDrops[i].x, this.weaponDrops[i].y, 95, 0.75);
    }
    for (let i = 0; i < this.powerUps.length; i++) {
      punchLight(this.powerUps[i].x, this.powerUps[i].y, 85, 0.7);
    }

    // Active bright combat effects (capped)
    let fxLights = 0;
    for (let i = 0; i < this.hazards.length && fxLights < 10; i++) {
      const hz = this.hazards[i];
      if (hz.kind === 'STARFALL' || hz.kind === 'ALLIED_METEOR' || hz.kind === 'METEOR') {
        punchLight(hz.x, hz.y, hz.radius * 1.4, 0.78);
        fxLights++;
      }
    }
    for (let i = 0; i < this.projectiles.length && fxLights < 20; i++) {
      const pr = this.projectiles[i];
      if (pr.element === 'FIRE' || pr.element === 'LIGHTNING' || pr.shape === 'THUNDERBOLT') {
        punchLight(pr.x, pr.y, 70, 0.55);
        fxLights++;
      }
    }

    lctx.globalAlpha = 1;
    lctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.lightCanvas, 0, 0, w, h);
  }

  private drawHadesArrival(ctx: CanvasRenderingContext2D): void {
    const hx = this.hadesVictoryX;
    const hy = this.hadesVictoryY;
    const facing = Math.atan2(this.player.y - hy, this.player.x - hx);
    const hover = Math.sin(this.time * 3.5) * 2;

    // Glowing Underworld Portal Ring beneath Lord Hades
    ctx.save();
    ctx.translate(hx, hy + 10);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 56, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 42, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 3D Lord Hades Sovereign Model
    const mb = new MeshBuilder3D(facing, 1.35, 0);
    // Obsidian Shadow Robe & Crimson Mantle
    mb.poly(
      [
        [-8, -14, 2],
        [8, -12, 2],
        [10, 0, 22 + hover],
        [8, 12, 2],
        [-8, 14, 2],
      ],
      '#1e1b4b',
      { outline: 2.5, doubleSided: true }
    );
    mb.poly(
      [
        [-3, -12, 22 + hover],
        [-18, -16, 4],
        [-20, 0, 2],
        [-18, 16, 4],
        [-3, 12, 22 + hover],
      ],
      '#991b1b',
      { outline: 2.4, doubleSided: true }
    );
    // Torso & Golden Underworld Cuirass
    mb.sphere(0, 0, 17 + hover, 13.5, '#0f172a', { hiColor: '#334155', loColor: '#020617', outline: 2.7 });
    mb.poly(
      [
        [9, -8, 22 + hover],
        [13, 0, 23 + hover],
        [9, 8, 22 + hover],
        [7, 0, 10 + hover],
      ],
      '#eab308',
      { outline: 2.1, doubleSided: true }
    );
    // Spiked Gold & Obsidian Pauldrons
    for (const side of [-1, 1]) {
      mb.sphere(0, side * 14.5, 22 + hover, 6.4, '#eab308', { outline: 2.2 });
      mb.cone(0, side * 14.5, 25 + hover, -2, side * 19, 34 + hover, 2.3, '#fef08a', 1.7);
    }
    // Head, Sovereign Beard, Iron-Gold Crown & Glowing Amber Eyes
    const hz = 32 + hover;
    mb.sphere(2, 0, hz, 8.6, '#334155', { hiColor: '#64748b', loColor: '#0f172a', outline: 2.5 });
    mb.cone(7.5, 0, hz - 3, 10, 0, hz - 11, 3.6, '#1e293b', 1.8);
    // Crown Spires
    for (let s = -2; s <= 2; s++) {
      const sy = s * 3.4;
      mb.cone(3, sy, hz + 5, 4, sy * 1.15, hz + 14 - Math.abs(s) * 1.4, 1.8, '#facc15', 1.6);
    }
    for (const side of [-1, 1]) {
      mb.sphere(9.4, side * 3.0, hz + 1.0, 1.9, '#fde047', { outline: 1.2, unlit: true });
    }
    // Right Arm & Golden Two-Pronged Bident of Hades
    mb.limb([2, 14, 20 + hover], [11, 15, 16 + hover], 3.8, 3.2, '#1e293b', 2.1);
    mb.limb([11, 15, 2 + hover], [13, 15, 39 + hover], 2.2, 2.2, '#facc15', 2.0);
    mb.limb([13, 12, 39 + hover], [13, 18, 39 + hover], 2.0, 2.0, '#facc15', 1.9);
    mb.cone(13, 11.5, 39 + hover, 13, 11, 51 + hover, 1.9, '#fef08a', 1.7);
    mb.cone(13, 18.5, 39 + hover, 13, 19, 51 + hover, 1.9, '#fef08a', 1.7);
    // Left Hand Welcoming Gesture with Golden Underworld Flame
    mb.limb([2, -14, 20 + hover], [13, -13, 19 + hover], 3.8, 3.2, '#1e293b', 2.1);
    mb.sphere(15, -13, 21 + hover, 4.2, '#facc15', { outline: 1.8, unlit: true });

    ctx.save();
    ctx.translate(hx, hy);
    mb.render(ctx);
    ctx.restore();
  }

  private drawHadesVictoryBubble(ctx: CanvasRenderingContext2D): void {
    const hx = this.hadesVictoryX;
    const hy = this.hadesVictoryY - 96;
    ctx.save();
    ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
    const text = 'WELL FOUGHT, CHAMPION!';
    const tw = ctx.measureText(text).width + 24;
    const th = 28;
    ctx.fillStyle = '#faf3e0';
    ctx.strokeStyle = '#0a0a0c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(hx - tw / 2, hy - th / 2, tw, th, 4);
    ctx.fill();
    ctx.stroke();

    // Pointer tail
    ctx.beginPath();
    ctx.moveTo(hx - 6, hy + th / 2 - 1);
    ctx.lineTo(hx, hy + th / 2 + 10);
    ctx.lineTo(hx + 8, hy + th / 2 - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0a0a0c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, hx, hy + 1);
    ctx.restore();
  }
}
