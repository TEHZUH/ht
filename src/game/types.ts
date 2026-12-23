export type GamePhase = 'TITLE' | 'PLAYING' | 'UPGRADE' | 'BLESSINGS' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type DifficultyId = 'EASY' | 'NORMAL' | 'HARD';

export type NightMode = '20MIN' | '10MIN';

export type GraphicsQuality = 'HIGH' | 'MEDIUM' | 'LOW';

export type FpsLimit = 0 | 120 | 60 | 30;

export type ArenaId = 'TARTARUS_PIT' | 'OLYMPUS_SANCTUM' | 'STYX_FORGE';

export type HeroId = 'SWORD' | 'BOOMERANG' | 'SLINGSHOT' | 'SCYTHE' | 'SHIELD' | 'SPEAR' | 'STAFF' | 'SEER' | 'WHIP' | 'SHIFTER' | 'GAUNTLETS' | 'LYRE';

export type BeastFormId = 'LION' | 'BOAR' | 'EAGLE' | 'WOLF';

export type WeaponElement = 'FIRE' | 'WATER' | 'ICE' | 'LIGHTNING' | 'VENOM';

export interface WeaponDropPickup {
  id: number;
  hero: HeroId;
  element: WeaponElement;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  bobPhase: number;
}

export interface XpGemPickup {
  id: number;
  x: number;
  y: number;
  value: number;
  tier: 'SMALL' | 'MEDIUM' | 'LARGE';
  magnetized: boolean;
  bobPhase: number;
}

export interface BossChestPickup {
  id: number;
  x: number;
  y: number;
  radius: number;
  bobPhase: number;
}

export type EnemyKind =
  | 'STALKER'
  | 'BASTION'
  | 'ACOLYTE'
  | 'CHARGER'
  | 'SATYR'
  | 'SIREN'
  | 'CYCLOPS_BRUTE'
  | 'MYRMIDON'
  | 'CENTAUR'
  | 'HYDRA_SPAWN'
  | 'ARACHNE'
  | 'MINOTAUR_AXE'
  | 'MEDUSA'
  | 'HADES_DOG'
  | 'STYGIAN_REAPER'
  | 'FORGE_CRUSHER'
  | 'BOSS_JUGGERNAUT'
  | 'BOSS_SOVEREIGN'
  | 'BOSS_WARDEN'
  | 'BOSS_KRONOS'
  | 'BOSS_HYDRA'
  | 'BOSS_MINOTAUR'
  | 'BOSS_TYPHON';

export type UpgradeId =
  | 'TEMPERED_EDGE'
  | 'QUICKSILVER_STEP'
  | 'SHATTERING_SLAM'
  | 'VAMPIRIC_STEEL'
  | 'DEFLECTORS_WRIST'
  | 'BULWARK_CREST'
  | 'WHIRLWIND_REACH'
  | 'EMBER_WAKE'
  | 'STORM_STRIKE'
  | 'FROST_NOVA'
  | 'SHOCKWAVE_SLASH'
  | 'PHANTOM_BLADES'
  | 'VENGEANCE_THORNS'
  | 'TITAN_METEOR'
  | 'PET_LIZARD'
  | 'BABY_DRAGON'
  | 'PET_CYCLOPS'
  | 'PET_ZEUS'
  | 'POSEIDON_WAKE'
  | 'HYDRA_VENOM'
  | 'PHOENIX_ASH'
  | 'HERMES_WING'
  | 'APOLLO_FLARE'
  | 'HADES_HARVEST'
  | 'ATHENA_PARRY'
  | 'DIONYSUS_FRENZY'
  | 'ARTEMIS_VOLLEY'
  | 'HEPHAESTUS_FORGE'
  | 'CHRONOS_ECHO'
  | 'MEDUSA_GAZE'
  | 'NEMESIS_MARK'
  | 'IRIS_DASH'
  | 'CERBERUS_BITE'
  | 'NIKE_TRIUMPH'
  | 'PROMETHEUS_FIRE'
  | 'BOREAS_GALE'
  | 'ACHILLES_GUARD'
  | 'SPARTAN_ROAR'
  | 'AEGIS_PHALANX'
  | 'STARFALL'
  | 'TWIN_BARREL'
  | 'LIGHTNING_RELOAD'
  | 'TORCH_MAGNET'
  | 'ACHILLES_LUNGE'
  | 'BLADE_TEMPEST'
  | 'PARRY_OVERDRIVE'
  | 'ACHILLES_BLADESTORM'
  | 'ACHILLES_PYRE_LEAP'
  | 'ACHILLES_TITAN_CLEAVE'
  | 'TWIN_CRESCENT'
  | 'RAZOR_ORBIT'
  | 'HUNTRESS_CATCH'
  | 'HYDRA_SLING'
  | 'RICOCHET_PEBBLES'
  | 'THUNDER_PELLET'
  | 'TWIN_REAPERS'
  | 'DEATH_VORTEX'
  | 'SOUL_HARVEST'
  | 'SHIELD_RICOCHET'
  | 'SHIELD_SHOCKWAVE'
  | 'SHIELD_BASTION'
  | 'SPARTAN_PHALANX'
  | 'SPARTAN_VOLLEY'
  | 'SPARTAN_LACONIA'
  | 'CIRCE_MENAGERIE'
  | 'CIRCE_HEX_COMMAND'
  | 'CIRCE_SOUL_BOND'
  | 'CIRCE_CERBERUS'
  | 'CIRCE_HYDRA'
  | 'CIRCE_GORGON'
  | 'CIRCE_MINOTAUR'
  | 'CIRCE_CYCLOPS'
  | 'CIRCE_HARPY'
  | 'CIRCE_SIREN'
  | 'CIRCE_CENTAUR'
  | 'CIRCE_SATYR'
  | 'CIRCE_ARACHNE'
  | 'CIRCE_PEGASUS'
  | 'CIRCE_PHOENIX'
  | 'CIRCE_CHIMERA'
  | 'CIRCE_GRIFFIN'
  | 'CIRCE_SPHINX'
  | 'CIRCE_MANTICORE'
  | 'CIRCE_SCYLLA'
  | 'CIRCE_NEMEAN_LION'
  | 'CIRCE_DRAGON'
  | 'CIRCE_TALOS'
  | 'ZEUS_THUNDERBOLT'
  | 'POSEIDON_RIPTIDE'
  | 'POSEIDON_TRIDENT'
  | 'ARES_CARNAGE'
  | 'APHRODITE_CHARM'
  | 'DEMETER_HARVEST'
  | 'HERA_SOVEREIGNTY'
  | 'HESTIA_HEARTH'
  | 'NYX_SHROUD'
  | 'SEER_PANTHEON'
  | 'SEER_ZEUS_POSEIDON'
  | 'SEER_ARES_ATHENA'
  | 'SEER_HADES_APOLLO'
  | 'SEER_PROPHECY_ECHO'
  | 'SEER_ASTRAL_ASCENSION'
  | 'WHIP_TIP_CRACK'
  | 'WHIP_SERPENT_COIL'
  | 'WHIP_TWIN_LASH'
  | 'WHIP_CHAIN_LIGHTNING'
  | 'WHIP_CHIMERA_FURY'
  | 'SHIFTER_APEX_ROAR'
  | 'SHIFTER_SKY_GALE'
  | 'SHIFTER_MORPH_BURST'
  | 'SHIFTER_CHIMERA_ECHO'
  | 'SHIFTER_BEAST_HEART'
  | 'HERACLES_LION_MIGHT'
  | 'HERACLES_EARTHSHAKER'
  | 'HERACLES_TWELVE_LABORS'
  | 'LYRE_CRESCENDO'
  | 'LYRE_HARMONIC_CHORD'
  | 'LYRE_SIREN_TEMPO'
  | 'VS_AXE_TOSS'
  | 'VS_HOLY_WATER'
  | 'VS_RUNETRACER'
  | 'VS_GARLIC_PULSE'
  | 'VS_CROSS_BOOMERANG'
  | 'VS_PENTAGRAM_PURGE'
  | 'VS_MAGIC_WAND'
  | 'VS_FIRE_WAND'
  | 'VS_CLOCK_LANCET'
  | 'VS_BONE_SPIN'
  | 'VS_TORNADO_GALE'
  | 'VS_BLOOD_WHIP'
  | 'VS_LIGHTNING_RING'
  | 'VS_BIRDS_DUO'
  | 'VS_CAT_SWARM'
  | 'VS_VICTORY_SWORD'
  | 'VS_SPINACH_MIGHT'
  | 'VS_ATTRACTOR_ORB'
  | 'VS_CLOVER_CRIT'
  | 'VS_SHADOW_PINION'
  | 'OLYMPIAN_BLACKHOLE'
  | 'BOUNCE_SAWBLADES'
  | 'METEOR_RAIN'
  | 'CHAIN_FROST_ORB'
  | 'BERSERK_SHOCKWAVE'
  | 'ECHO_MIRAGE'
  | 'SOLAR_LASER'
  | 'VENOM_NOVA_RING'
  | 'GOLDEN_MIDAS_TOUCH'
  | 'THUNDER_DASH_CLONES'
  | 'SPIRIT_VALKYRIE'
  | 'GRAVITY_SLAM_PULL'
  | 'BLOOD_MOON_FRENZY'
  | 'ARCANE_MINEFIELD'
  | 'FROSTFIRE_TEMPEST'
  | 'RICOCHET_GLAIVES'
  | 'SOUL_SIPHON_BEAM'
  | 'TEMPEST_CYCLONE_RING'
  | 'STARDUST_BARRAGE'
  | 'TITAN_COLOSSUS_SURGE'
  | 'ABYSSAL_KETEA';

export interface UpgradeOption {
  id: UpgradeId;
  name: string;
  summary: string;
  accent: 'amber' | 'crimson' | 'sky' | 'emerald';
  maxStacks: number;
  hero?: HeroId;
}

export type PowerUpKind =
  | 'ZEUS_FURY'
  | 'AEGIS_WARD'
  | 'AMBROSIA_SURGE'
  | 'ARES_BLOODLUST'
  | 'BLADE_VORTEX'
  | 'RICOCHET_BLADE';

export interface PowerUpPickup {
  id: number;
  kind: PowerUpKind;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  bobPhase: number;
}

export interface PlayerStats {
  damageMult: number;
  attackRangeMult: number;
  attackSpeedMult: number;
  moveSpeedMult: number;
  maxDashCharges: number;
  dashCooldownMult: number;
  slamRadiusMult: number;
  slamDamageMult: number;
  lifestealOnKill: number;
  killHealThreshold: number;
  deflectDamageMult: number;
  deflectHeal: number;
  emberTrail: boolean;
  stormStrikes: number;
  frostNovaRank: number;
  crescentGaleRank: number;
  phantomBlades: number;
  vengeanceThornsRank: number;
  titanMeteorRank: number;
  slamCooldownMult: number;
  petLizardCount: number;
  babyDragonCount: number;
  petCyclopsCount: number;
  petZeusCount: number;
  poseidonWakeRank: number;
  hydraVenomRank: number;
  phoenixAshRank: number;
  hermesDashReload: number;
  apolloFlareRank: number;
  hadesHarvestRank: number;
  athenaParryRank: number;
  dionysusFrenzyRank: number;
  artemisVolleyRank: number;
  chronosEchoRank: number;
  medusaGazeRank: number;
  nemesisMarkRank: number;
  irisDashRank: number;
  cerberusBiteRank: number;
  nikeTriumphRank: number;
  prometheusFireRank: number;
  boreasGaleRank: number;
  damageReductionMult: number;
  holyShieldCooldown: number;
  spartanRoarRank: number;
  aegisPhalanxRank: number;
  starfallRank: number;
  extraProjectiles: number;
  maxAmmoBonus: number;
  reloadSpeedMult: number;
  lightningOnReloadRank: number;
  visionRadiusMult: number;
  magnetRadiusMult: number;
  achillesLungeRank: number;
  bladeTempestRank: number;
  parryOverdriveRank: number;
  achillesBladestormRank: number;
  achillesPyreLeapRank: number;
  achillesTitanCleaveRank: number;
  twinCrescentRank: number;
  razorOrbitRank: number;
  huntressCatchRank: number;
  hydraSlingRank: number;
  ricochetPebblesRank: number;
  thunderPelletRank: number;
  twinReapersRank: number;
  deathVortexRank: number;
  soulHarvestRank: number;
  shieldBounceRank: number;
  shieldShockwaveRank: number;
  shieldBastionRank: number;
  spartanPhalanxRank: number;
  spartanVolleyRank: number;
  spartanLaconiaRank: number;
  circeMenagerieRank: number;
  circeHexRank: number;
  circeSoulBondRank: number;
  circeCreatures: Record<GreekCreatureKind, number>;
  zeusThunderboltRank: number;
  poseidonRiptideRank: number;
  poseidonTridentRank: number;
  aresCarnageRank: number;
  aphroditeCharmRank: number;
  demeterHarvestRank: number;
  heraSovereigntyRank: number;
  hestiaHearthRank: number;
  nyxShroudRank: number;
  seerPantheonRank: number;
  seerZeusPoseidonRank: number;
  seerAresAthenaRank: number;
  seerHadesApolloRank: number;
  seerProphecyRank: number;
  seerAscensionRank: number;
  whipTipCrackRank: number;
  whipSerpentCoilRank: number;
  whipTwinLashRank: number;
  whipChainLightningRank: number;
  whipChimeraFuryRank: number;
  shifterApexRoarRank: number;
  shifterSkyGaleRank: number;
  shifterMorphBurstRank: number;
  shifterChimeraEchoRank: number;
  shifterBeastHeartRank: number;
  heraclesMightRank: number;
  heraclesEarthshakerRank: number;
  heraclesLaborsRank: number;
  lyreCrescendoRank: number;
  lyreHarmonicChordRank: number;
  lyreTempoRank: number;
  xpGainMult: number;
  finisherKnockbackMult: number;
  vsAxeRank: number;
  vsHolyWaterRank: number;
  vsRunetracerRank: number;
  vsGarlicRank: number;
  vsCrossRank: number;
  vsPentagramRank: number;
  vsMagicWandRank: number;
  vsFireWandRank: number;
  vsClockLancetRank: number;
  vsBoneRank: number;
  vsTornadoRank: number;
  vsBloodWhipRank: number;
  vsLightningRingRank: number;
  vsBirdsDuoRank: number;
  vsCatSwarmRank: number;
  vsVictorySwordRank: number;
  vsSpinachRank: number;
  vsAreaMult: number;
  vsAttractorRank: number;
  vsCloverRank: number;
  vsShadowPinionRank: number;
  olympianBlackholeRank: number;
  bounceSawbladesRank: number;
  meteorRainRank: number;
  chainFrostOrbRank: number;
  berserkShockwaveRank: number;
  echoMirageRank: number;
  solarLaserRank: number;
  venomNovaRingRank: number;
  goldenMidasTouchRank: number;
  thunderDashClonesRank: number;
  spiritValkyrieRank: number;
  gravitySlamPullRank: number;
  bloodMoonFrenzyRank: number;
  arcaneMinefieldRank: number;
  frostfireTempestRank: number;
  ricochetGlaivesRank: number;
  soulSiphonBeamRank: number;
  tempestCycloneRingRank: number;
  stardustBarrageRank: number;
  titanColossusSurgeRank: number;
  abyssalKeteaRank: number;
}

export interface PetLizardEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  attackTimer: number;
  lungeTimer: number;
  wagPhase: number;
}

export interface BabyDragonEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  attackTimer: number;
  wingPhase: number;
  hoverPhase: number;
}

export interface PetCyclopsEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  attackTimer: number;
  stridePhase: number;
}

export interface PetZeusEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  attackTimer: number;
  throwAnimTimer: number;
  hoverPhase: number;
}

export type GreekCreatureKind =
  | 'CERBERUS'
  | 'HYDRA'
  | 'GORGON'
  | 'MINOTAUR'
  | 'CYCLOPS'
  | 'HARPY'
  | 'SIREN'
  | 'CENTAUR'
  | 'SATYR'
  | 'ARACHNE'
  | 'PEGASUS'
  | 'PHOENIX'
  | 'CHIMERA'
  | 'GRIFFIN'
  | 'SPHINX'
  | 'MANTICORE'
  | 'SCYLLA'
  | 'NEMEAN_LION'
  | 'COLCHIAN_DRAGON'
  | 'TALOS';

export type GodSpiritKind =
  | 'SPIRIT_ZEUS'
  | 'SPIRIT_POSEIDON'
  | 'SPIRIT_ARES'
  | 'SPIRIT_ATHENA'
  | 'SPIRIT_APOLLO'
  | 'SPIRIT_HADES';

export type SummonedFamiliarKind = 'GUARDIAN' | 'HOUND' | GreekCreatureKind | GodSpiritKind;

export interface SummonedFamiliarEntity {
  id: number;
  kind: SummonedFamiliarKind;
  isPermanent: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  attackTimer: number;
  lungeTimer: number;
  parryCooldown: number;
  life: number;
  maxLife: number;
  phase: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface PlayerEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  aimAngle: number;
  hp: number;
  maxHp: number;
  soulHearts: number;
  holyShieldReady: boolean;
  holyShieldTimer: number;
  ammo: number;
  maxAmmo: number;
  isReloading: boolean;
  reloadTimer: number;
  reloadDuration: number;
  dashCharges: number;
  dashRechargeTimer: number;
  dashRechargeDuration: number;
  isDashing: boolean;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  invulnTimer: number;
  hitFlashTimer: number;
  attackCooldown: number;
  attackTimer: number;
  attackDuration: number;
  comboStep: number; // 0, 1, 2
  comboResetTimer: number;
  attackAngle: number;
  slamCooldown: number;
  slamMaxCooldown: number;
  slamWindupTimer: number;
  squashX: number;
  squashY: number;
}

export type EnemyActionState = 'CHASE' | 'WINDUP' | 'ATTACK' | 'RECOVER' | 'STAGGERED';

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  isBoss: boolean;
  name: string;
  title: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  facing: number;
  speed: number;
  state: EnemyActionState;
  stateTimer: number;
  stateDuration: number;
  attackPattern: number;
  phase: 1 | 2;
  hitFlashTimer: number;
  shieldArc: number; // radians covered in front, 0 if none
  telegraphAngle: number;
  telegraphTargetX: number;
  telegraphTargetY: number;
  telegraphLength: number;
  telegraphWidth: number;
  telegraphRadius: number;
  telegraphKind: 'NONE' | 'LINE' | 'CONE' | 'RING' | 'RADIAL' | 'CROSS';
  burnTimer: number;
  burnTickTimer: number;
  chillTimer: number;
  poisonTimer: number;
  poisonTickTimer: number;
  soakTimer: number;
  charmTimer: number;
  hexTimer: number;
  orbitAngle: number;
  squashX: number;
  squashY: number;
  spawnAlpha: number;
  isElite?: boolean;
  gildedTimer?: number;
}

export interface ProjectileEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  fromPlayer: boolean;
  deflected: boolean;
  life: number;
  maxLife: number;
  color: string;
  trail: Vec2[];
  shape?: 'ORB' | 'SWORD' | 'WEB' | 'AXE' | 'BOOMERANG' | 'STONE' | 'SNAKE' | 'CRESCENT' | 'THUNDERBOLT' | 'ARROW' | 'SCYTHE' | 'SHIELD' | 'TRIDENT' | 'JAVELIN' | 'ARCANE_ORB' | 'GOD_SPIRIT' | 'SOUNDWAVE' | 'SAWBLADE' | 'FROST_ORB' | 'CHAKRAM' | 'COMET';
  spinAngle?: number;
  snakeBaseAngle?: number;
  snakeSpeed?: number;
  ricochetsLeft?: number;
  pierceLeft?: number;
  lastHitEnemyId?: number;
  ricochetPair?: [number, number] | null;
  targetEnemyId?: number | null;
  boomerangReturning?: boolean;
  boomerangOutTime?: number;
  boomerangCurveDir?: number;
  scytheHoverTimer?: number;
  scytheVortex?: boolean;
  scytheVortexTickTimer?: number;
  homingTurnRate?: number;
  curveDir?: number;
  hitEnemyIds?: number[];
  totalHits?: number;
  splashRadius?: number;
  element?: WeaponElement;
  is3dFx?: boolean;
  ricochetWalls?: boolean;
  vsGravity?: number;
  isBoneSpin?: boolean;
  isCatPounce?: boolean;
  isSunCross?: boolean;
  isHarmonicFinisher?: boolean;
  frostOrbTickTimer?: number;
}

export interface HazardZone {
  id: number;
  kind: 'METEOR' | 'ALLIED_METEOR' | 'EMBER_POOL' | 'SPIDER_WEB' | 'STARFALL' | 'STYX_POOL' | 'VORTEX_GALE' | 'OWL_BLAST' | 'BLACK_HOLE' | 'ECHO_MIRAGE' | 'ARCANE_RUNE';
  x: number;
  y: number;
  radius: number;
  timer: number;
  duration: number;
  damage: number;
  tickTimer: number;
  triggered: boolean;
}

export type WeaponCleaveStyle =
  | 'SWORD'
  | 'SCYTHE'
  | 'SHIELD'
  | 'SPEAR'
  | 'PHALANX_SHIELD'
  | 'BOOMERANG'
  | 'SLINGSHOT'
  | 'STAFF'
  | 'SEER'
  | 'WHIP'
  | 'GAUNTLETS'
  | 'LYRE'
  | 'SHIFTER_LION'
  | 'SHIFTER_BOAR'
  | 'SHIFTER_EAGLE'
  | 'SHIFTER_WOLF';

export interface SlashArcEffect {
  x: number;
  y: number;
  angle: number;
  arc: number;
  radius: number;
  life: number;
  maxLife: number;
  flip: boolean;
  color: string;
  isHeavy: boolean;
  isThrust?: boolean;
  thrustWidth?: number;
  isWhip?: boolean;
  whipWidth?: number;
  weaponStyle?: WeaponCleaveStyle;
  isParry?: boolean;
  element?: WeaponElement;
  is3dFx?: boolean;
}

export interface ShockwaveEffect {
  x: number;
  y: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

export type ParticleShape =
  | 'CIRCLE'
  | 'FLAME'
  | 'DROP'
  | 'SHARD'
  | 'BUBBLE'
  | 'SPARK'
  | 'HEART'
  | 'STAR'
  | 'RING'
  | 'ROCK'
  | 'GUST';

export type ElementalFxKind =
  | 'TIDAL_WAVE'
  | 'GEYSER_SPOUT'
  | 'EARTH_CRACK'
  | 'WIND_SWIRL'
  | 'PHOENIX_WINGS'
  | 'LIGHTNING_CLOUD'
  | 'FIRE_RING';

export interface ElementalFx {
  kind: ElementalFxKind;
  x: number;
  y: number;
  angle: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
}

export type Elemental3dKind =
  | WeaponElement
  | 'WIND'
  | 'EARTH'
  | 'SOULFIRE'
  | 'STARFALL';

export interface Elemental3dBurst {
  element: Elemental3dKind;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  seed: number;
}

export interface KeteaEruption {
  id: number;
  x: number;
  y: number;
  yaw: number;
  radius: number;
  elapsed: number;
  duration: number;
  chompTime: number;
  chomped: boolean;
  damage: number;
  rank: number;
  swallowedCount: number;
}

export interface GiantSwordChop {
  id: number;
  x: number;
  y: number;
  hiltX: number;
  hiltY: number;
  angle: number;
  reach: number;
  width: number;
  elapsed: number;
  duration: number;
  chopTime: number;
  chopped: boolean;
  damage: number;
  rank: number;
}

export interface PoseidonTentacleStrike {
  id: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  targetEnemyId: number | null;
  bendSign: number;
  elapsed: number;
  duration: number;
  hitTime: number;
  hitApplied: boolean;
  damage: number;
  radius: number;
  rank: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  z?: number;
  vz?: number;
  rot?: number;
  vrot?: number;
  is3D?: boolean;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  drag: number;
  glow: boolean;
  shape?: ParticleShape;
}

export interface GhostTrail {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
  radius: number;
  color: string;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  shadowColor?: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface ComicCallout {
  x: number;
  y: number;
  vy: number;
  text: string;
  fillColor: string;
  burstColor: string;
  rotation: number;
  life: number;
  maxLife: number;
  scale: number;
  spikes: number;
}

export interface ArenaPillar {
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  destroyed: boolean;
  hitFlash: number;
}

export interface RunStats {
  wave: number;
  level: number;
  xp: number;
  nextLevelXp: number;
  timeRemaining: number;
  nightDuration: number;
  score: number;
  enemiesSlain: number;
  bossesDefeated: number;
  bestCombo: number;
  deflects: number;
  elapsedSeconds: number;
}

export interface HudSnapshot {
  hero: HeroId;
  beastForm?: BeastFormId;
  nightMode: NightMode;
  arenaId: ArenaId;
  arenaName: string;
  equippedElement: WeaponElement | null;
  hp: number;
  maxHp: number;
  soulHearts: number;
  holyShieldReady: boolean;
  holyShieldProgress: number;
  hasHolyShield: boolean;
  ammo: number;
  maxAmmo: number;
  isReloading: boolean;
  reloadProgress: number;
  dashCharges: number;
  maxDashCharges: number;
  dashRechargeProgress: number;
  slamCooldown: number;
  slamMaxCooldown: number;
  wave: number;
  level: number;
  xp: number;
  nextLevelXp: number;
  timeRemaining: number;
  nightDuration: number;
  endlessMode: boolean;
  isBossWave: boolean;
  enemiesRemaining: number;
  threatLevel: number;
  threatMult: number;
  score: number;
  combo: number;
  comboTimerProgress: number;
  boss: {
    name: string;
    title: string;
    hp: number;
    maxHp: number;
    phase: 1 | 2;
  } | null;
  relics: Record<UpgradeId, number>;
  waveBanner: string | null;
  storedPowerUp: PowerUpKind | null;
  activePowerUp: {
    kind: PowerUpKind;
    remaining: number;
    duration: number;
  } | null;
  stats: RunStats;
}
