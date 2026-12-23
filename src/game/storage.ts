import { DifficultyId, FpsLimit, GraphicsQuality, HeroId, NightMode, RunStats } from './types';

export interface PlayerProgress {
  bestScore: number;
  bestWave: number;
  bestLevel: number;
  bestTimeSurvived: number;
  bestCombo: number;
  totalSlain: number;
  victories: number;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  hero: HeroId;
  difficulty: DifficultyId;
  nightMode: NightMode;
  score: number;
  level: number;
  wave: number;
  elapsedSeconds: number;
  enemiesSlain: number;
  bossesDefeated: number;
  isVictory: boolean;
  recordedAt: number;
}

export interface RunRecordMeta {
  runId?: string;
  playerName?: string;
  hero?: HeroId;
  difficulty?: DifficultyId;
  nightMode?: NightMode;
}

export interface PlayerPrefs {
  muted: boolean;
  musicEnabled: boolean;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  hapticsEnabled: boolean;
  autoAim: boolean;
  autoPlay: boolean;
  difficulty: DifficultyId;
  nightMode: NightMode;
  graphicsQuality: GraphicsQuality;
  fpsLimit: FpsLimit;
  playerName: string;
}

const PROGRESS_KEY = 'crucible_progress_v1';
const PREFS_KEY = 'crucible_prefs_v1';
const LEADERBOARD_KEY = 'crucible_leaderboard_v1';
const MAX_LEADERBOARD_ENTRIES = 15;

const DEFAULT_PROGRESS: PlayerProgress = {
  bestScore: 0,
  bestWave: 0,
  bestLevel: 1,
  bestTimeSurvived: 0,
  bestCombo: 0,
  totalSlain: 0,
  victories: 0,
};

const DEFAULT_PREFS: PlayerPrefs = {
  muted: false,
  musicEnabled: true,
  masterVolume: 0.75,
  musicVolume: 0.8,
  sfxVolume: 0.85,
  hapticsEnabled: true,
  autoAim: false,
  autoPlay: false,
  difficulty: 'NORMAL',
  nightMode: '20MIN',
  graphicsQuality: 'HIGH',
  fpsLimit: 60,
  playerName: 'Champion',
};

const VALID_HEROES: ReadonlySet<HeroId> = new Set<HeroId>([
  'SWORD',
  'BOOMERANG',
  'SLINGSHOT',
  'SCYTHE',
  'SHIELD',
  'SPEAR',
  'STAFF',
  'SEER',
  'WHIP',
  'SHIFTER',
  'GAUNTLETS',
  'LYRE',
]);

function clampVolume(value: unknown, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(1, num));
}

export function sanitizePlayerName(value: unknown): string {
  if (typeof value !== 'string') return DEFAULT_PREFS.playerName;
  const trimmed = value.replace(/\s+/g, ' ').trim().slice(0, 18);
  return trimmed || DEFAULT_PREFS.playerName;
}

function sortLeaderboard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.wave !== a.wave) return b.wave - a.wave;
      if (b.elapsedSeconds !== a.elapsedSeconds) return b.elapsedSeconds - a.elapsedSeconds;
      return b.recordedAt - a.recordedAt;
    })
    .slice(0, MAX_LEADERBOARD_ENTRIES);
}

export function loadProgress(): PlayerProgress {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      bestScore: Number.isFinite(parsed.bestScore) ? Math.max(0, Number(parsed.bestScore)) : 0,
      bestWave: Number.isFinite(parsed.bestWave) ? Math.max(0, Number(parsed.bestWave)) : 0,
      bestLevel: Number.isFinite(parsed.bestLevel) ? Math.max(1, Number(parsed.bestLevel)) : 1,
      bestTimeSurvived: Number.isFinite(parsed.bestTimeSurvived) ? Math.max(0, Number(parsed.bestTimeSurvived)) : 0,
      bestCombo: Number.isFinite(parsed.bestCombo) ? Math.max(0, Number(parsed.bestCombo)) : 0,
      totalSlain: Number.isFinite(parsed.totalSlain) ? Math.max(0, Number(parsed.totalSlain)) : 0,
      victories: Number.isFinite(parsed.victories) ? Math.max(0, Number(parsed.victories)) : 0,
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = window.localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) {
      const legacy = loadProgress();
      if (legacy.bestScore > 0) {
        const migrated: LeaderboardEntry[] = [
          {
            id: 'legacy-best',
            playerName: loadPrefs().playerName,
            hero: 'SWORD',
            difficulty: 'NORMAL',
            nightMode: '20MIN',
            score: Math.floor(legacy.bestScore),
            level: Math.max(1, Math.floor(legacy.bestLevel)),
            wave: Math.max(1, Math.floor(legacy.bestWave)),
            elapsedSeconds: Math.max(0, Math.floor(legacy.bestTimeSurvived)),
            enemiesSlain: Math.max(0, Math.floor(legacy.totalSlain)),
            bossesDefeated: legacy.victories > 0 ? 1 : 0,
            isVictory: legacy.victories > 0,
            recordedAt: Date.now(),
          },
        ];
        window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(migrated));
        return migrated;
      }
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cleaned: LeaderboardEntry[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Partial<LeaderboardEntry>;
      const score = Number.isFinite(obj.score) ? Math.max(0, Math.floor(Number(obj.score))) : 0;
      if (score <= 0) continue;
      const hero: HeroId = obj.hero && VALID_HEROES.has(obj.hero) ? obj.hero : 'SWORD';
      const difficulty: DifficultyId =
        obj.difficulty === 'EASY' || obj.difficulty === 'NORMAL' || obj.difficulty === 'HARD'
          ? obj.difficulty
          : 'NORMAL';
      const nightMode: NightMode = obj.nightMode === '10MIN' ? '10MIN' : '20MIN';
      cleaned.push({
        id: typeof obj.id === 'string' && obj.id ? obj.id : `run-${cleaned.length}-${score}`,
        playerName: sanitizePlayerName(obj.playerName),
        hero,
        difficulty,
        nightMode,
        score,
        level: Number.isFinite(obj.level) ? Math.max(1, Math.floor(Number(obj.level))) : 1,
        wave: Number.isFinite(obj.wave) ? Math.max(1, Math.floor(Number(obj.wave))) : 1,
        elapsedSeconds: Number.isFinite(obj.elapsedSeconds) ? Math.max(0, Math.floor(Number(obj.elapsedSeconds))) : 0,
        enemiesSlain: Number.isFinite(obj.enemiesSlain) ? Math.max(0, Math.floor(Number(obj.enemiesSlain))) : 0,
        bossesDefeated: Number.isFinite(obj.bossesDefeated) ? Math.max(0, Math.floor(Number(obj.bossesDefeated))) : 0,
        isVictory: Boolean(obj.isVictory),
        recordedAt: Number.isFinite(obj.recordedAt) ? Number(obj.recordedAt) : Date.now(),
      });
    }
    return sortLeaderboard(cleaned);
  } catch {
    return [];
  }
}

export function clearLeaderboard(): LeaderboardEntry[] {
  try {
    window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify([]));
  } catch {
    // Ignore storage quota errors
  }
  return [];
}

export function recordRunResult(
  stats: RunStats,
  isVictory: boolean,
  meta?: RunRecordMeta
): {
  progress: PlayerProgress;
  isNewHighScore: boolean;
  leaderboard: LeaderboardEntry[];
  recordedEntryId: string | null;
} {
  const prev = loadProgress();
  const isNewHighScore = stats.score > prev.bestScore && stats.score > 0;
  const next: PlayerProgress = {
    bestScore: Math.max(prev.bestScore, stats.score),
    bestWave: Math.max(prev.bestWave, stats.wave),
    bestLevel: Math.max(prev.bestLevel, stats.level),
    bestTimeSurvived: Math.max(prev.bestTimeSurvived, Math.floor(stats.elapsedSeconds)),
    bestCombo: Math.max(prev.bestCombo, stats.bestCombo),
    totalSlain: prev.totalSlain + stats.enemiesSlain,
    victories: prev.victories + (isVictory ? 1 : 0),
  };
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }

  let leaderboard = loadLeaderboard();
  let recordedEntryId: string | null = null;
  const roundedScore = Math.max(0, Math.floor(stats.score));
  if (roundedScore > 0) {
    const entryId = meta?.runId || `run-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const existingIdx = leaderboard.findIndex((e) => e.id === entryId);
    const entry: LeaderboardEntry = {
      id: entryId,
      playerName: sanitizePlayerName(meta?.playerName),
      hero: meta?.hero ?? 'SWORD',
      difficulty: meta?.difficulty ?? 'NORMAL',
      nightMode: meta?.nightMode ?? '20MIN',
      score: roundedScore,
      level: Math.max(1, Math.floor(stats.level)),
      wave: Math.max(1, Math.floor(stats.wave)),
      elapsedSeconds: Math.max(0, Math.floor(stats.elapsedSeconds)),
      enemiesSlain: Math.max(0, Math.floor(stats.enemiesSlain)),
      bossesDefeated: Math.max(0, Math.floor(stats.bossesDefeated)),
      isVictory: isVictory || (existingIdx >= 0 ? leaderboard[existingIdx].isVictory : false),
      recordedAt: Date.now(),
    };
    const merged = existingIdx >= 0
      ? leaderboard.map((item, idx) => (idx === existingIdx ? entry : item))
      : [...leaderboard, entry];
    leaderboard = sortLeaderboard(merged);
    if (leaderboard.some((item) => item.id === entryId)) {
      recordedEntryId = entryId;
    }
    try {
      window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(leaderboard));
    } catch {
      // Ignore storage quota errors
    }
  }

  return { progress: next, isNewHighScore, leaderboard, recordedEntryId };
}

export function loadPrefs(): PlayerPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<PlayerPrefs>;
    const diff =
      parsed.difficulty === 'EASY' || parsed.difficulty === 'NORMAL' || parsed.difficulty === 'HARD'
        ? parsed.difficulty
        : 'NORMAL';
    const nightMode: NightMode = parsed.nightMode === '10MIN' ? '10MIN' : '20MIN';
    const graphicsQuality: GraphicsQuality =
      parsed.graphicsQuality === 'LOW' || parsed.graphicsQuality === 'MEDIUM' || parsed.graphicsQuality === 'HIGH'
        ? parsed.graphicsQuality
        : 'HIGH';
    const fpsLimit: FpsLimit =
      parsed.fpsLimit === 0 || parsed.fpsLimit === 30 || parsed.fpsLimit === 60 || parsed.fpsLimit === 120
        ? parsed.fpsLimit
        : 60;
    return {
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : false,
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
      masterVolume: clampVolume(parsed.masterVolume, DEFAULT_PREFS.masterVolume),
      musicVolume: clampVolume(parsed.musicVolume, DEFAULT_PREFS.musicVolume),
      sfxVolume: clampVolume(parsed.sfxVolume, DEFAULT_PREFS.sfxVolume),
      hapticsEnabled: typeof parsed.hapticsEnabled === 'boolean' ? parsed.hapticsEnabled : true,
      autoAim: typeof parsed.autoAim === 'boolean' ? parsed.autoAim : false,
      autoPlay: typeof parsed.autoPlay === 'boolean' ? parsed.autoPlay : false,
      difficulty: diff,
      nightMode,
      graphicsQuality,
      fpsLimit,
      playerName: sanitizePlayerName(parsed.playerName),
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs: PlayerPrefs): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

