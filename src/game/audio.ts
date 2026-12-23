export type MusicMode = 'TITLE' | 'COMBAT' | 'BOSS' | 'INTERMISSION' | 'OFF';

const BPM_BY_MODE: Record<Exclude<MusicMode, 'OFF'>, number> = {
  TITLE: 126,
  COMBAT: 144,
  BOSS: 158,
  INTERMISSION: 116,
};

// D-Phrygian / Phrygian-Dominant / Harmonic Minor Gladiator frequencies (Hz)
const NOTE = {
  G1: 49.0,
  A1: 55.0,
  Bb1: 58.27,
  C2: 65.41,
  Cs2: 69.3,
  D2: 73.42,
  Eb2: 77.78,
  E2: 82.41,
  F2: 87.31,
  Fs2: 92.5,
  G2: 98.0,
  Ab2: 103.83,
  A2: 110.0,
  Bb2: 116.54,
  C3: 130.81,
  Cs3: 138.59,
  D3: 146.83,
  Eb3: 155.56,
  E3: 164.81,
  F3: 174.61,
  Fs3: 185.0,
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
  C4: 261.63,
  Cs4: 277.18,
  D4: 293.66,
  Eb4: 311.13,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  Ab4: 415.3,
  A4: 440.0,
  Bb4: 466.16,
  C5: 523.25,
  Cs5: 554.37,
  D5: 587.33,
  Eb5: 622.25,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
  Bb5: 932.33,
} as const;

type ChordSpec = {
  root: number;
  arp: readonly number[];
};

const COMBAT_CHORDS: readonly ChordSpec[] = [
  // Section A (Bars 0-3): Dm -> F -> Bb -> A7
  { root: NOTE.D2, arp: [NOTE.D4, NOTE.A4, NOTE.F4, NOTE.D5] },
  { root: NOTE.F2, arp: [NOTE.F4, NOTE.C5, NOTE.A4, NOTE.F5] },
  { root: NOTE.Bb1, arp: [NOTE.Bb3, NOTE.F4, NOTE.D4, NOTE.Bb4] },
  { root: NOTE.A1, arp: [NOTE.A3, NOTE.E4, NOTE.Cs4, NOTE.A4] },
  // Section A' (Bars 4-7): Dm -> C -> Bb -> A7
  { root: NOTE.D2, arp: [NOTE.D4, NOTE.F4, NOTE.A4, NOTE.D5] },
  { root: NOTE.C2, arp: [NOTE.C4, NOTE.G4, NOTE.E4, NOTE.C5] },
  { root: NOTE.Bb1, arp: [NOTE.Bb3, NOTE.D4, NOTE.F4, NOTE.Bb4] },
  { root: NOTE.A1, arp: [NOTE.A3, NOTE.Cs4, NOTE.E4, NOTE.G4] },
  // Section B (Bars 8-11): Epic Half-Time Surge (F -> Gm -> Bb -> C/A7)
  { root: NOTE.F2, arp: [NOTE.F4, NOTE.A4, NOTE.C5, NOTE.F5] },
  { root: NOTE.G2, arp: [NOTE.G4, NOTE.Bb4, NOTE.D5, NOTE.G5] },
  { root: NOTE.Bb1, arp: [NOTE.Bb3, NOTE.F4, NOTE.Bb4, NOTE.D5] },
  { root: NOTE.A1, arp: [NOTE.A3, NOTE.Cs4, NOTE.E4, NOTE.A4] },
  // Section C (Bars 12-15): Shred Climax (Dm -> Bb -> Gm -> A7)
  { root: NOTE.D2, arp: [NOTE.D4, NOTE.A4, NOTE.D5, NOTE.F5] },
  { root: NOTE.Bb1, arp: [NOTE.Bb3, NOTE.F4, NOTE.Bb4, NOTE.D5] },
  { root: NOTE.G1, arp: [NOTE.G3, NOTE.D4, NOTE.Bb4, NOTE.D5] },
  { root: NOTE.A1, arp: [NOTE.A3, NOTE.E4, NOTE.A4, NOTE.Cs5] },
];

const BOSS_CHORDS: readonly ChordSpec[] = [
  // Bars 0-3: D Phrygian Dominant -> Eb -> Cm -> A7
  { root: NOTE.D2, arp: [NOTE.D4, NOTE.Fs4, NOTE.A4, NOTE.D5] },
  { root: NOTE.Eb2, arp: [NOTE.Eb4, NOTE.G4, NOTE.Bb4, NOTE.Eb5] },
  { root: NOTE.C2, arp: [NOTE.C4, NOTE.Eb4, NOTE.G4, NOTE.C5] },
  { root: NOTE.A1, arp: [NOTE.A3, NOTE.Cs4, NOTE.E4, NOTE.Bb4] },
  // Bars 4-7
  { root: NOTE.D2, arp: [NOTE.D4, NOTE.A4, NOTE.Fs4, NOTE.D5] },
  { root: NOTE.Bb1, arp: [NOTE.Bb3, NOTE.D4, NOTE.F4, NOTE.Bb4] },
  { root: NOTE.G1, arp: [NOTE.G3, NOTE.Bb3, NOTE.D4, NOTE.G4] },
  { root: NOTE.Eb2, arp: [NOTE.Eb4, NOTE.G4, NOTE.Bb4, NOTE.D5] },
  // Bars 8-11
  { root: NOTE.D2, arp: [NOTE.D4, NOTE.Fs4, NOTE.A4, NOTE.Eb5] },
  { root: NOTE.F2, arp: [NOTE.F4, NOTE.A4, NOTE.C5, NOTE.F5] },
  { root: NOTE.G2, arp: [NOTE.G4, NOTE.Bb4, NOTE.D5, NOTE.G5] },
  { root: NOTE.A1, arp: [NOTE.A3, NOTE.Cs4, NOTE.G4, NOTE.A4] },
  // Bars 12-15
  { root: NOTE.D2, arp: [NOTE.D4, NOTE.Fs4, NOTE.A4, NOTE.D5] },
  { root: NOTE.Eb2, arp: [NOTE.Eb4, NOTE.Bb4, NOTE.G4, NOTE.Eb5] },
  { root: NOTE.Bb1, arp: [NOTE.Bb3, NOTE.F4, NOTE.D5, NOTE.F5] },
  { root: NOTE.A1, arp: [NOTE.A3, NOTE.Cs4, NOTE.E4, NOTE.Cs5] },
];

const TITLE_CHORDS: readonly ChordSpec[] = [
  { root: NOTE.D2, arp: [NOTE.D4, NOTE.A4, NOTE.F4, NOTE.D5] },
  { root: NOTE.Bb1, arp: [NOTE.Bb3, NOTE.F4, NOTE.D4, NOTE.Bb4] },
  { root: NOTE.C2, arp: [NOTE.C4, NOTE.G4, NOTE.E4, NOTE.C5] },
  { root: NOTE.A1, arp: [NOTE.A3, NOTE.E4, NOTE.Cs4, NOTE.A4] },
  { root: NOTE.D2, arp: [NOTE.D4, NOTE.F4, NOTE.A4, NOTE.D5] },
  { root: NOTE.G2, arp: [NOTE.G4, NOTE.Bb4, NOTE.D5, NOTE.G5] },
  { root: NOTE.Bb1, arp: [NOTE.Bb3, NOTE.F4, NOTE.D4, NOTE.C5] },
  { root: NOTE.A1, arp: [NOTE.A3, NOTE.E4, NOTE.A4, NOTE.Cs5] },
];

type LeadHit = { f: number; len: number; accent?: boolean; shred?: boolean };

const COMBAT_LEAD: Record<number, LeadHit> = {
  // Section A (Bars 0-3): Syncopated Gladiator Hook + Fast Turnaround
  0: { f: NOTE.D4, len: 3, accent: true },
  3: { f: NOTE.F4, len: 3 },
  6: { f: NOTE.A4, len: 4, accent: true },
  10: { f: NOTE.Bb4, len: 2, shred: true },
  12: { f: NOTE.A4, len: 2, shred: true },
  14: { f: NOTE.G4, len: 2, shred: true },

  16: { f: NOTE.C5, len: 4, accent: true },
  20: { f: NOTE.A4, len: 2 },
  22: { f: NOTE.F4, len: 4 },
  26: { f: NOTE.G4, len: 2, shred: true },
  28: { f: NOTE.A4, len: 2, shred: true },
  30: { f: NOTE.C5, len: 2, shred: true },

  32: { f: NOTE.Bb4, len: 4, accent: true },
  36: { f: NOTE.D5, len: 2 },
  38: { f: NOTE.C5, len: 3 },
  41: { f: NOTE.Bb4, len: 3 },
  44: { f: NOTE.A4, len: 2, shred: true },
  46: { f: NOTE.G4, len: 2, shred: true },

  48: { f: NOTE.A4, len: 4, accent: true },
  52: { f: NOTE.E4, len: 2 },
  54: { f: NOTE.A4, len: 2, shred: true },
  56: { f: NOTE.Cs5, len: 2, shred: true },
  58: { f: NOTE.E5, len: 3, accent: true },
  61: { f: NOTE.Cs5, len: 3, shred: true },

  // Section A' (Bars 4-7): High Soaring Riff
  64: { f: NOTE.D5, len: 3, accent: true },
  67: { f: NOTE.F5, len: 3 },
  70: { f: NOTE.E5, len: 2, shred: true },
  72: { f: NOTE.D5, len: 2, shred: true },
  74: { f: NOTE.C5, len: 3 },
  77: { f: NOTE.A4, len: 3 },

  80: { f: NOTE.C5, len: 4, accent: true },
  84: { f: NOTE.G4, len: 2 },
  86: { f: NOTE.C5, len: 2, shred: true },
  88: { f: NOTE.D5, len: 2, shred: true },
  90: { f: NOTE.E5, len: 3, accent: true },
  93: { f: NOTE.C5, len: 3 },

  96: { f: NOTE.D5, len: 3, accent: true },
  99: { f: NOTE.F5, len: 3 },
  102: { f: NOTE.D5, len: 2, shred: true },
  104: { f: NOTE.Bb4, len: 2, shred: true },
  106: { f: NOTE.A4, len: 3 },
  109: { f: NOTE.G4, len: 3 },

  112: { f: NOTE.A4, len: 6, accent: true },
  118: { f: NOTE.E4, len: 2, shred: true },
  120: { f: NOTE.A4, len: 2, shred: true },
  122: { f: NOTE.Cs5, len: 2, shred: true },
  124: { f: NOTE.E5, len: 2, shred: true },
  126: { f: NOTE.G5, len: 2, shred: true },

  // Section B (Bars 8-11): Anthemic Power Surge (Half-Time Brass -> Riser)
  128: { f: NOTE.F5, len: 6, accent: true },
  134: { f: NOTE.E5, len: 4 },
  138: { f: NOTE.C5, len: 6 },
  144: { f: NOTE.D5, len: 6, accent: true },
  150: { f: NOTE.Bb4, len: 4 },
  154: { f: NOTE.G4, len: 6 },
  160: { f: NOTE.Bb4, len: 4, accent: true },
  164: { f: NOTE.C5, len: 4 },
  168: { f: NOTE.D5, len: 4, accent: true },
  172: { f: NOTE.F5, len: 4 },
  176: { f: NOTE.E5, len: 4, accent: true },
  180: { f: NOTE.Cs5, len: 2, shred: true },
  182: { f: NOTE.E5, len: 2, shred: true },
  184: { f: NOTE.A5, len: 4, accent: true },
  188: { f: NOTE.E5, len: 2, shred: true },
  190: { f: NOTE.Cs5, len: 2, shred: true },

  // Section C (Bars 12-15): Blistering Shred Climax!
  192: { f: NOTE.D5, len: 2, accent: true, shred: true },
  194: { f: NOTE.F5, len: 2, shred: true },
  196: { f: NOTE.E5, len: 2, shred: true },
  198: { f: NOTE.D5, len: 2, shred: true },
  200: { f: NOTE.C5, len: 2, shred: true },
  202: { f: NOTE.A4, len: 2, shred: true },
  204: { f: NOTE.D5, len: 4, accent: true },

  208: { f: NOTE.Bb4, len: 2, accent: true, shred: true },
  210: { f: NOTE.D5, len: 2, shred: true },
  212: { f: NOTE.F5, len: 2, shred: true },
  214: { f: NOTE.D5, len: 2, shred: true },
  216: { f: NOTE.C5, len: 3 },
  219: { f: NOTE.Bb4, len: 3 },
  222: { f: NOTE.A4, len: 2, shred: true },

  224: { f: NOTE.G4, len: 2, accent: true, shred: true },
  226: { f: NOTE.Bb4, len: 2, shred: true },
  228: { f: NOTE.D5, len: 2, shred: true },
  230: { f: NOTE.G5, len: 2, shred: true },
  232: { f: NOTE.F5, len: 3 },
  235: { f: NOTE.D5, len: 3 },
  238: { f: NOTE.Bb4, len: 2, shred: true },

  240: { f: NOTE.A4, len: 4, accent: true },
  244: { f: NOTE.Cs5, len: 2, shred: true },
  246: { f: NOTE.E5, len: 2, shred: true },
  248: { f: NOTE.G5, len: 2, shred: true },
  250: { f: NOTE.E5, len: 2, shred: true },
  252: { f: NOTE.Cs5, len: 2, shred: true },
  254: { f: NOTE.A4, len: 2, shred: true },
};

const BOSS_LEAD: Record<number, LeadHit> = {
  // Bars 0-3: Neoclassical Phrygian-Dominant Boss Riff
  0: { f: NOTE.D4, len: 2, accent: true, shred: true },
  2: { f: NOTE.Eb4, len: 2, shred: true },
  4: { f: NOTE.Fs4, len: 2, shred: true },
  6: { f: NOTE.A4, len: 4, accent: true },
  10: { f: NOTE.Bb4, len: 2, shred: true },
  12: { f: NOTE.A4, len: 2, shred: true },
  14: { f: NOTE.Fs4, len: 2, shred: true },

  16: { f: NOTE.G4, len: 3, accent: true },
  19: { f: NOTE.Eb4, len: 3 },
  22: { f: NOTE.Bb4, len: 4, accent: true },
  26: { f: NOTE.A4, len: 2, shred: true },
  28: { f: NOTE.G4, len: 2, shred: true },
  30: { f: NOTE.Eb4, len: 2, shred: true },

  32: { f: NOTE.C5, len: 3, accent: true },
  35: { f: NOTE.Bb4, len: 3 },
  38: { f: NOTE.G4, len: 2, shred: true },
  40: { f: NOTE.Eb4, len: 2, shred: true },
  42: { f: NOTE.G4, len: 3 },
  45: { f: NOTE.C5, len: 3 },

  48: { f: NOTE.A4, len: 4, accent: true },
  52: { f: NOTE.Cs5, len: 2, shred: true },
  54: { f: NOTE.E5, len: 2, shred: true },
  56: { f: NOTE.G5, len: 2, shred: true },
  58: { f: NOTE.E5, len: 2, shred: true },
  60: { f: NOTE.Cs5, len: 2, shred: true },
  62: { f: NOTE.Bb4, len: 2, shred: true },

  // Bars 4-7: Relentless Boss Fury
  64: { f: NOTE.D5, len: 3, accent: true },
  67: { f: NOTE.Eb5, len: 3 },
  70: { f: NOTE.Fs5, len: 4, accent: true },
  74: { f: NOTE.D5, len: 2, shred: true },
  76: { f: NOTE.A4, len: 2, shred: true },
  78: { f: NOTE.Fs4, len: 2, shred: true },

  80: { f: NOTE.Bb4, len: 3, accent: true },
  83: { f: NOTE.D5, len: 3 },
  86: { f: NOTE.F5, len: 4, accent: true },
  90: { f: NOTE.D5, len: 2, shred: true },
  92: { f: NOTE.Bb4, len: 2, shred: true },
  94: { f: NOTE.A4, len: 2, shred: true },

  96: { f: NOTE.G4, len: 2, accent: true, shred: true },
  98: { f: NOTE.Bb4, len: 2, shred: true },
  100: { f: NOTE.D5, len: 2, shred: true },
  102: { f: NOTE.G5, len: 4, accent: true },
  106: { f: NOTE.F5, len: 2, shred: true },
  108: { f: NOTE.D5, len: 2, shred: true },
  110: { f: NOTE.Bb4, len: 2, shred: true },

  112: { f: NOTE.Eb5, len: 4, accent: true },
  116: { f: NOTE.D5, len: 2, shred: true },
  118: { f: NOTE.Bb4, len: 2, shred: true },
  120: { f: NOTE.G4, len: 2, shred: true },
  122: { f: NOTE.A4, len: 2, shred: true },
  124: { f: NOTE.Bb4, len: 2, shred: true },
  126: { f: NOTE.Cs5, len: 2, shred: true },

  // Bars 8-11: Colossal Half-Time Crush -> Double-Time Shred
  128: { f: NOTE.D5, len: 6, accent: true },
  134: { f: NOTE.Eb5, len: 4 },
  138: { f: NOTE.Fs5, len: 6, accent: true },
  144: { f: NOTE.F5, len: 6, accent: true },
  150: { f: NOTE.E5, len: 4 },
  154: { f: NOTE.C5, len: 6 },
  160: { f: NOTE.G5, len: 4, accent: true },
  164: { f: NOTE.F5, len: 2, shred: true },
  166: { f: NOTE.Eb5, len: 2, shred: true },
  168: { f: NOTE.D5, len: 4, accent: true },
  172: { f: NOTE.Bb4, len: 4 },
  176: { f: NOTE.A4, len: 4, accent: true },
  180: { f: NOTE.Cs5, len: 2, shred: true },
  182: { f: NOTE.E5, len: 2, shred: true },
  184: { f: NOTE.A5, len: 4, accent: true },
  188: { f: NOTE.G5, len: 2, shred: true },
  190: { f: NOTE.E5, len: 2, shred: true },

  // Bars 12-15: Final Reckoning
  192: { f: NOTE.D5, len: 2, accent: true, shred: true },
  194: { f: NOTE.Fs5, len: 2, shred: true },
  196: { f: NOTE.A5, len: 2, shred: true },
  198: { f: NOTE.Fs5, len: 2, shred: true },
  200: { f: NOTE.D5, len: 2, shred: true },
  202: { f: NOTE.A4, len: 2, shred: true },
  204: { f: NOTE.D5, len: 4, accent: true },

  208: { f: NOTE.Eb5, len: 2, accent: true, shred: true },
  210: { f: NOTE.G5, len: 2, shred: true },
  212: { f: NOTE.Bb5, len: 2, shred: true },
  214: { f: NOTE.G5, len: 2, shred: true },
  216: { f: NOTE.Eb5, len: 4 },
  220: { f: NOTE.Bb4, len: 4 },

  224: { f: NOTE.F5, len: 2, accent: true, shred: true },
  226: { f: NOTE.D5, len: 2, shred: true },
  228: { f: NOTE.Bb4, len: 2, shred: true },
  230: { f: NOTE.D5, len: 2, shred: true },
  232: { f: NOTE.F5, len: 4, accent: true },
  236: { f: NOTE.D5, len: 4 },

  240: { f: NOTE.E5, len: 4, accent: true },
  244: { f: NOTE.Cs5, len: 2, shred: true },
  246: { f: NOTE.A4, len: 2, shred: true },
  248: { f: NOTE.Cs5, len: 2, shred: true },
  250: { f: NOTE.E5, len: 2, shred: true },
  252: { f: NOTE.G5, len: 2, shred: true },
  254: { f: NOTE.A5, len: 2, shred: true },
};

const TITLE_LEAD: Record<number, LeadHit> = {
  0: { f: NOTE.D4, len: 4, accent: true },
  4: { f: NOTE.F4, len: 2, shred: true },
  6: { f: NOTE.A4, len: 4, accent: true },
  10: { f: NOTE.D5, len: 3, shred: true },
  13: { f: NOTE.A4, len: 3 },

  16: { f: NOTE.Bb4, len: 4, accent: true },
  20: { f: NOTE.A4, len: 2, shred: true },
  22: { f: NOTE.G4, len: 4 },
  26: { f: NOTE.F4, len: 3 },
  29: { f: NOTE.D4, len: 3 },

  32: { f: NOTE.G4, len: 4, accent: true },
  36: { f: NOTE.E4, len: 2 },
  38: { f: NOTE.C4, len: 4 },
  42: { f: NOTE.E4, len: 3, shred: true },
  45: { f: NOTE.G4, len: 3, shred: true },

  48: { f: NOTE.A4, len: 6, accent: true },
  54: { f: NOTE.E4, len: 2, shred: true },
  56: { f: NOTE.A4, len: 2, shred: true },
  58: { f: NOTE.Cs5, len: 3, accent: true },
  61: { f: NOTE.E5, len: 3, shred: true },

  64: { f: NOTE.D5, len: 4, accent: true },
  68: { f: NOTE.F5, len: 2, shred: true },
  70: { f: NOTE.E5, len: 4 },
  74: { f: NOTE.D5, len: 3 },
  77: { f: NOTE.A4, len: 3 },

  80: { f: NOTE.Bb4, len: 4, accent: true },
  84: { f: NOTE.D5, len: 2, shred: true },
  86: { f: NOTE.G5, len: 4, accent: true },
  90: { f: NOTE.F5, len: 3 },
  93: { f: NOTE.D5, len: 3 },

  96: { f: NOTE.F5, len: 4, accent: true },
  100: { f: NOTE.D5, len: 2, shred: true },
  102: { f: NOTE.Bb4, len: 4 },
  106: { f: NOTE.C5, len: 3 },
  109: { f: NOTE.D5, len: 3 },

  112: { f: NOTE.E5, len: 6, accent: true },
  118: { f: NOTE.Cs5, len: 3, shred: true },
  121: { f: NOTE.A4, len: 3, shred: true },
  124: { f: NOTE.Cs5, len: 2, shred: true },
  126: { f: NOTE.E5, len: 2, shred: true },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private dcBlocker: BiquadFilterNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private driveBus: BiquadFilterNode | null = null;
  private echoInput: GainNode | null = null;
  private muted: boolean = false;
  private musicEnabled: boolean = true;
  private masterVolume: number = 0.75;
  private musicVolume: number = 0.8;
  private sfxVolume: number = 0.85;
  private musicMode: MusicMode = 'OFF';
  private combatIntensity: number = 0; // 0..1 driven by combo / boss rage
  private noiseBuffer: AudioBuffer | null = null;

  private schedulerId: number | null = null;
  private nextNoteTime: number = 0;
  private stepIndex: number = 0;
  private lastSfxTime: Record<string, number> = {};
  private activeSfxVoices: number = 0;
  private activeMusicVoices: number = 0;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          this.stopScheduler();
          if (this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => {});
          }
        } else if (!this.muted) {
          this.ctx
            .resume()
            .then(() => {
              if (this.ctx) {
                this.nextNoteTime = this.ctx.currentTime + 0.05;
              }
              if (this.musicEnabled && this.musicMode !== 'OFF') {
                this.startScheduler();
              }
            })
            .catch(() => {});
        }
      });
    }
  }

  private volumeCurve(v: number): number {
    const clamped = Math.max(0, Math.min(1, v));
    return Math.pow(clamped, 1.55);
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    this.updateMasterMix();
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public setMasterVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    this.updateMasterMix();
  }

  public setMusicVolume(volume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    this.updateMusicMix();
  }

  public setSfxVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    this.updateSfxMix();
  }

  private updateMasterMix(): void {
    if (!this.masterGain || !this.ctx) return;
    const target = this.muted ? 0 : 0.65 * this.volumeCurve(this.masterVolume);
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
  }

  private updateSfxMix(): void {
    if (!this.sfxGain || !this.ctx) return;
    const target = 0.78 * this.volumeCurve(this.sfxVolume);
    this.sfxGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    this.updateMusicMix();
    if (enabled && this.musicMode !== 'OFF') {
      this.unlock();
      this.startScheduler();
    } else {
      this.stopScheduler();
    }
  }

  public toggleMusic(): boolean {
    this.setMusicEnabled(!this.musicEnabled);
    return this.musicEnabled;
  }

  public setCombatIntensity(intensity: number): void {
    this.combatIntensity = Math.max(0, Math.min(1, intensity));
  }

  public setMusicState(mode: MusicMode): void {
    if (this.musicMode === mode) return;
    const prevMode = this.musicMode;
    this.musicMode = mode;

    if (prevMode === 'OFF' || mode === 'BOSS' || (prevMode === 'TITLE' && mode === 'COMBAT')) {
      this.stepIndex = 0;
      if (this.ctx) {
        this.nextNoteTime = this.ctx.currentTime + 0.05;
      }
    }

    this.updateMusicMix();

    if (mode === 'OFF') {
      this.stopScheduler();
    } else if (this.musicEnabled && this.ctx && this.ctx.state === 'running') {
      this.startScheduler();
    }
  }

  private updateMusicMix(): void {
    if (!this.musicGain || !this.ctx) return;
    let base = 0;
    if (this.musicEnabled && this.musicMode !== 'OFF') {
      base =
        this.musicMode === 'INTERMISSION'
          ? 0.28
          : this.musicMode === 'TITLE'
          ? 0.44
          : this.musicMode === 'BOSS'
          ? 0.48
          : 0.45;
    }
    const target = base * this.volumeCurve(this.musicVolume);
    this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      // Use 'playback' latencyHint so Android Chrome / WebView allocates a stable audio buffer
      // instead of starving a tiny interactive buffer during heavy Canvas 2D frame rendering.
      try {
        this.ctx = new AudioCtx({ latencyHint: 'playback' });
      } catch {
        this.ctx = new AudioCtx();
      }

      // Strip sub-sonic DC offset before compression
      this.dcBlocker = this.ctx.createBiquadFilter();
      this.dcBlocker.type = 'highpass';
      this.dcBlocker.frequency.value = 35;
      this.dcBlocker.Q.value = 0.707;

      // Single smooth soft-knee glue compressor & peak protector (low DSP overhead on Android)
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(16, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(5.5, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.008, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.16, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.65 * this.volumeCurve(this.masterVolume);

      this.dcBlocker.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.78 * this.volumeCurve(this.sfxVolume);
      this.sfxGain.connect(this.dcBlocker);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0;
      this.musicGain.connect(this.dcBlocker);

      // Warm Tone-Shaped Lead/Chord Bus (avoids WaveShaper aliasing & Android DSP stalls)
      this.driveBus = this.ctx.createBiquadFilter();
      this.driveBus.type = 'lowpass';
      this.driveBus.frequency.value = 2800;
      this.driveBus.Q.value = 0.9;
      const driveGain = this.ctx.createGain();
      driveGain.gain.value = 0.74;
      this.driveBus.connect(driveGain);
      driveGain.connect(this.musicGain);

      // Lightweight Arena Echo Bus (high-passed so low-end mud never accumulates)
      const delay = this.ctx.createDelay(0.4);
      delay.delayTime.value = 0.185;
      const echoHp = this.ctx.createBiquadFilter();
      echoHp.type = 'highpass';
      echoHp.frequency.value = 280;
      const echoFilter = this.ctx.createBiquadFilter();
      echoFilter.type = 'lowpass';
      echoFilter.frequency.value = 2100;
      const echoFeedback = this.ctx.createGain();
      echoFeedback.gain.value = 0.18;
      const echoReturn = this.ctx.createGain();
      echoReturn.gain.value = 0.24;
      this.echoInput = this.ctx.createGain();
      this.echoInput.gain.value = 1.0;

      this.echoInput.connect(delay);
      delay.connect(echoHp);
      echoHp.connect(echoFilter);
      echoFilter.connect(echoFeedback);
      echoFeedback.connect(delay);
      echoFilter.connect(echoReturn);
      echoReturn.connect(this.musicGain);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      this.updateMusicMix();
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          if (this.ctx) {
            this.nextNoteTime = Math.max(this.nextNoteTime, this.ctx.currentTime + 0.045);
          }
          if (this.musicEnabled && this.musicMode !== 'OFF') {
            this.startScheduler();
          }
        })
        .catch(() => {});
    } else if (this.ctx && this.ctx.state === 'running' && this.musicEnabled && this.musicMode !== 'OFF') {
      this.startScheduler();
    }
  }

  private startScheduler(): void {
    if (this.schedulerId !== null || !this.ctx || this.musicMode === 'OFF' || !this.musicEnabled) {
      return;
    }
    this.nextNoteTime = Math.max(this.nextNoteTime, this.ctx.currentTime + 0.045);
    this.schedulerId = window.setInterval(() => this.scheduleAhead(), 36);
  }

  private stopScheduler(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private trackMusicVoice(node: AudioScheduledSourceNode, cleanupGain: GainNode): void {
    this.activeMusicVoices++;
    node.onended = () => {
      this.activeMusicVoices = Math.max(0, this.activeMusicVoices - 1);
      try {
        cleanupGain.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    };
  }

  private trackSfxVoice(node: AudioScheduledSourceNode, cleanupGain: GainNode): void {
    this.activeSfxVoices++;
    node.onended = () => {
      this.activeSfxVoices = Math.max(0, this.activeSfxVoices - 1);
      try {
        cleanupGain.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    };
  }

  private scheduleAhead(): void {
    if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
    if (!this.musicEnabled || this.musicMode === 'OFF' || this.muted || this.masterVolume <= 0.001 || this.musicVolume <= 0.001) {
      return;
    }

    const now = this.ctx.currentTime;
    // Never schedule in the past: past-due notes start mid-envelope and cause audible clicks on Android
    if (this.nextNoteTime < now + 0.012) {
      this.nextNoteTime = now + 0.03;
    }

    const lookahead = 0.22;
    const mode = this.musicMode;
    const bpm = BPM_BY_MODE[mode];
    const sixteenth = 60 / bpm / 4;
    const loopLen = mode === 'COMBAT' || mode === 'BOSS' ? 256 : 128;

    let stepsScheduled = 0;
    while (this.nextNoteTime < now + lookahead && stepsScheduled < 6) {
      this.scheduleGladiatorStep(this.stepIndex % loopLen, this.nextNoteTime, sixteenth, mode);
      this.nextNoteTime += sixteenth;
      this.stepIndex = (this.stepIndex + 1) % loopLen;
      stepsScheduled++;
    }
  }

  private scheduleGladiatorStep(
    step: number,
    rawTime: number,
    sixteenth: number,
    mode: Exclude<MusicMode, 'OFF'>
  ): void {
    if (!this.ctx) return;
    const time = Math.max(rawTime, this.ctx.currentTime + 0.008);
    const bar = Math.floor(step / 16);
    const beatStep = step % 16;
    const intensity = mode === 'BOSS' ? Math.max(0.6, this.combatIntensity) : this.combatIntensity;

    // =========================================================================
    // TITLE (126 BPM) & INTERMISSION (116 BPM) — Electric Colosseum Overture
    // =========================================================================
    if (mode === 'TITLE' || mode === 'INTERMISSION') {
      const chord = TITLE_CHORDS[bar % TITLE_CHORDS.length];
      const isTitle = mode === 'TITLE';
      const isFill = bar % 4 === 3;

      if (bar % 4 === 0 && beatStep === 0 && isTitle) {
        this.triggerCrashCymbal(time, 0.28);
      }
      if (isTitle && isFill && beatStep === 8) {
        this.triggerRiser(time, sixteenth * 8, 0.12);
      }

      const kickPattern = isTitle ? [0, 3, 6, 8, 10, 12, 14] : [0, 6, 8, 14];
      if (kickPattern.includes(beatStep)) {
        this.triggerWarDrum(time, beatStep === 0 ? 0.92 : 0.68, beatStep === 0 ? 86 : 72);
      }

      if (isTitle && isFill && beatStep >= 11) {
        this.triggerSnareClank(time, 0.22 + (beatStep - 11) * 0.08, beatStep % 2 === 0);
        this.triggerWarTom(time, 250 - (beatStep - 11) * 28, 0.34);
      } else if (beatStep === 4 || beatStep === 12) {
        this.triggerSnareClank(time, isTitle ? 0.45 : 0.28, isTitle);
      } else if (isTitle && (beatStep === 7 || beatStep === 15)) {
        this.triggerSnareClank(time, 0.18, false);
      }

      if (beatStep % 2 === 0) {
        this.triggerHiHat(time, beatStep % 4 === 2, isTitle ? 0.14 : 0.09);
      }

      if (beatStep % 2 === 0 || (isTitle && (beatStep === 3 || beatStep === 11))) {
        const bassNote =
          beatStep === 2 || beatStep === 10 || beatStep === 14
            ? chord.root * 2
            : beatStep === 6 || beatStep === 12
            ? chord.root * 1.5
            : chord.root;
        this.triggerBassPulse(time, sixteenth * 1.55, bassNote, isTitle ? 0.3 : 0.24, 920);
      }

      if (isTitle && (beatStep === 0 || beatStep === 6 || beatStep === 10)) {
        this.triggerPowerChord(time, sixteenth * 2.6, chord.root * 2, beatStep === 0 ? 0.12 : 0.09);
      }

      const arpFreq = chord.arp[(beatStep + (bar % 2)) % chord.arp.length];
      if (beatStep % 2 === 0) {
        this.triggerArpPluck(time, sixteenth * 1.5, arpFreq, isTitle ? 0.11 : 0.09, 2500);
      }

      if (beatStep === 0) {
        this.triggerArenaPad(time, sixteenth * 15, chord.root * 2, isTitle ? 0.1 : 0.08);
      }

      if (isTitle) {
        const hit = TITLE_LEAD[step];
        if (hit) {
          this.triggerShredLead(
            time,
            sixteenth * hit.len * 0.92,
            hit.f,
            hit.accent ? 0.2 : 0.15,
            Boolean(hit.shred)
          );
          if (hit.accent) {
            this.triggerBrassHorn(time, sixteenth * hit.len * 0.88, hit.f * 0.5, 0.12, false);
          }
        }
      }
      return;
    }

    // =========================================================================
    // COMBAT (144 BPM) & BOSS (158 BPM) — 16-bar Dynamic Battle Score
    // =========================================================================
    const isBoss = mode === 'BOSS';
    const section = Math.floor(bar / 4); // 0=A, 1=A', 2=B (Half-time surge + riser), 3=C (Shred Climax)
    const isSectionStart = bar % 4 === 0 && beatStep === 0;
    const isFillBar = bar % 4 === 3;
    const isHalfTimeBar = section === 2 && bar % 4 < 2;
    const chord = (isBoss ? BOSS_CHORDS : COMBAT_CHORDS)[bar % 16];

    // 1. Crash Cymbal on section drops
    if (isSectionStart || (section === 3 && bar === 14 && beatStep === 0)) {
      this.triggerCrashCymbal(time, section === 0 || section === 3 ? 0.28 : 0.22);
    }

    // 2. Noise Riser sweep into major section drops
    if (isFillBar && beatStep === 8) {
      this.triggerRiser(time, sixteenth * 8, section === 2 ? 0.16 : 0.12);
    }

    // 3. Kick Drum
    let kickSteps: number[];
    if (isHalfTimeBar) {
      kickSteps = [0, 3, 10, 14];
    } else if (isBoss) {
      kickSteps = section === 3 ? [0, 2, 3, 4, 6, 8, 10, 11, 12, 14, 15] : [0, 2, 3, 6, 8, 10, 12, 14];
    } else if (section === 3 || intensity >= 0.5) {
      kickSteps = [0, 2, 3, 6, 8, 10, 12, 14];
    } else {
      kickSteps = [0, 3, 6, 8, 10, 12, 14];
    }

    if (kickSteps.includes(beatStep)) {
      const accent = beatStep === 0 || beatStep === 8 ? 0.82 : 0.65;
      const pitch = beatStep === 0 ? 94 : 78;
      this.triggerWarDrum(time, accent, pitch);
    }

    // 4. Snare & Fill Rolls
    if (isFillBar && beatStep >= 10) {
      const rollProgress = (beatStep - 10) / 6;
      this.triggerSnareClank(time, 0.22 + rollProgress * 0.32, beatStep >= 14);
      this.triggerWarTom(time, 265 - (beatStep - 10) * 26, 0.34);
    } else if (isHalfTimeBar) {
      if (beatStep === 8) {
        this.triggerSnareClank(time, 0.54, true);
      } else if (beatStep === 14) {
        this.triggerSnareClank(time, 0.22, false);
      }
    } else if (beatStep === 4 || beatStep === 12) {
      this.triggerSnareClank(time, isBoss ? 0.48 : 0.42, true);
    } else if (
      beatStep === 2 ||
      beatStep === 7 ||
      beatStep === 10 ||
      (isBoss && (beatStep === 13 || beatStep === 15))
    ) {
      this.triggerSnareClank(time, 0.18 + intensity * 0.08, false);
    }

    // 5. Crisp 8th-note Hi-Hats (reduces mobile buffer churn while keeping driving pulse)
    if (beatStep % 2 === 0) {
      const isOpen = beatStep === 2 || beatStep === 6 || beatStep === 10 || beatStep === 14;
      const hatLevel = (isOpen ? 0.12 : 0.085) + intensity * 0.03;
      this.triggerHiHat(time, isOpen, hatLevel);
    }

    // 6. Clean Punchy Gallop Bass + Power Chord Stabs
    const bassHit = isBoss || section >= 1 || beatStep % 2 === 0 || beatStep === 3 || beatStep === 11;
    if (bassHit) {
      const octave = chord.root * 2;
      const fifth = chord.root * 1.5;
      let bassFreq = chord.root;
      if (beatStep === 2 || beatStep === 10 || beatStep === 14) {
        bassFreq = octave;
      } else if (beatStep === 6 || beatStep === 12) {
        bassFreq = fifth;
      } else if (beatStep % 2 === 1) {
        bassFreq = beatStep === 3 || beatStep === 11 ? chord.root : octave;
      }

      const bassCutoff = (isBoss ? 1100 : 940) + intensity * 460 + (section >= 2 ? 180 : 0);
      const bassLevel = beatStep === 0 || beatStep === 8 ? 0.36 : beatStep % 2 === 0 ? 0.28 : 0.2;
      this.triggerBassPulse(time, sixteenth * 1.38, bassFreq, bassLevel, bassCutoff);
    }

    const stabSteps = isHalfTimeBar ? [0, 8] : isBoss ? [0, 3, 6, 10, 12] : [0, 6, 10];
    if (stabSteps.includes(beatStep)) {
      const stabDur = isHalfTimeBar ? sixteenth * 5.0 : sixteenth * 2.1;
      this.triggerPowerChord(time, stabDur, chord.root * 2, isBoss ? 0.13 : 0.11);
    }

    // 7. Heroic Arpeggio Ostinato (8th-note pulse to preserve Android audio headroom)
    if (beatStep % 2 === 0 || ((intensity >= 0.45 || section === 3) && (beatStep === 7 || beatStep === 15))) {
      const arpPattern = [0, 1, 2, 3, 2, 1, 3, 2, 0, 2, 3, 1, 3, 2, 1, 3];
      let arpFreq = chord.arp[arpPattern[beatStep] % chord.arp.length];
      if ((intensity >= 0.45 || section === 3) && (beatStep === 6 || beatStep === 14 || beatStep === 15)) {
        arpFreq *= 2;
      }
      const arpCutoff = (isBoss ? 3000 : 2600) + intensity * 1000;
      const arpLevel = (isBoss ? 0.115 : 0.095) + intensity * 0.03;
      this.triggerArpPluck(time, sixteenth * 1.45, arpFreq, arpLevel, arpCutoff);
    }

    // 8. Arena Pad on bar downbeat
    if (beatStep === 0) {
      this.triggerArenaPad(time, sixteenth * 15.0, chord.root * 2, isBoss ? 0.095 : 0.08);
    }

    // 9. Shred Lead + Brass Power Layer
    const hit = (isBoss ? BOSS_LEAD : COMBAT_LEAD)[step];
    if (hit) {
      const leadLevel = (isBoss ? 0.21 : 0.19) + intensity * 0.03;
      this.triggerShredLead(
        time,
        sixteenth * hit.len * 0.92,
        hit.f,
        leadLevel,
        Boolean(hit.shred)
      );

      if (hit.accent || (hit.len >= 3 && (section >= 2 || isBoss))) {
        this.triggerBrassHorn(time, sixteenth * hit.len * 0.88, hit.f * 0.5, leadLevel * 0.5, false);
      }
      if ((section >= 2 || intensity >= 0.5 || isBoss) && hit.accent && hit.len >= 3 && this.activeMusicVoices < 18) {
        this.triggerShredLead(
          time,
          sixteenth * hit.len * 0.86,
          hit.f * 1.498,
          leadLevel * 0.34,
          true
        );
      }
    }
  }

  private triggerWarDrum(time: number, intensity: number, startHz: number): void {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz * 1.95, time);
    osc.frequency.exponentialRampToValueAtTime(36, time + 0.13);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(startHz * 2.4, time);
    body.frequency.exponentialRampToValueAtTime(52, time + 0.075);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.56 * intensity, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + 0.21);
    gain.gain.linearRampToValueAtTime(0, time + 0.22);

    osc.connect(gain);
    body.connect(gain);
    gain.connect(this.musicGain);

    this.trackMusicVoice(osc, gain);
    osc.start(time);
    body.start(time);
    osc.stop(time + 0.23);
    body.stop(time + 0.23);
  }

  private triggerWarTom(time: number, startHz: number, intensity: number): void {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startHz, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, startHz * 0.48), time + 0.15);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.38 * intensity, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + 0.165);
    gain.gain.linearRampToValueAtTime(0, time + 0.175);

    osc.connect(gain);
    gain.connect(this.musicGain);
    this.trackMusicVoice(osc, gain);
    osc.start(time);
    osc.stop(time + 0.185);
  }

  private triggerSnareClank(time: number, intensity: number, withAnvil: boolean): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const ctx = this.ctx;

    const dur = withAnvil ? 0.14 : 0.065;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(withAnvil ? 2350 : 3200, time);
    filter.Q.value = withAnvil ? 1.0 : 1.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.36 * intensity, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + dur);
    gain.gain.linearRampToValueAtTime(0, time + dur + 0.008);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    this.trackMusicVoice(src, gain);
    const offset = Math.random() * 1.4;
    src.start(time, offset, dur + 0.015);

    if (withAnvil) {
      const body = ctx.createOscillator();
      body.type = 'triangle';
      body.frequency.setValueAtTime(220, time);
      body.frequency.exponentialRampToValueAtTime(102, time + 0.08);
      const bodyGain = ctx.createGain();
      bodyGain.gain.setValueAtTime(0.0001, time);
      bodyGain.gain.linearRampToValueAtTime(0.24 * intensity, time + 0.005);
      bodyGain.gain.exponentialRampToValueAtTime(0.0005, time + 0.085);
      bodyGain.gain.linearRampToValueAtTime(0, time + 0.095);
      body.connect(bodyGain);
      bodyGain.connect(this.musicGain);
      this.trackMusicVoice(body, bodyGain);
      body.start(time);
      body.stop(time + 0.105);
    }
  }

  private triggerHiHat(time: number, isOpen: boolean, level: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const ctx = this.ctx;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(isOpen ? 6200 : 8200, time);

    const dur = isOpen ? 0.095 : 0.034;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + dur);
    gain.gain.linearRampToValueAtTime(0, time + dur + 0.006);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicGain);
    this.trackMusicVoice(src, gain);
    const offset = Math.random() * 1.4;
    src.start(time, offset, dur + 0.012);
  }

  private triggerCrashCymbal(time: number, level: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const ctx = this.ctx;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(3600, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + 0.46);
    gain.gain.linearRampToValueAtTime(0, time + 0.475);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicGain);
    if (this.echoInput && this.activeMusicVoices < 14) gain.connect(this.echoInput);
    this.trackMusicVoice(src, gain);
    const offset = Math.random() * 1.1;
    src.start(time, offset, 0.485);
  }

  private triggerRiser(time: number, dur: number, level: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const ctx = this.ctx;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.2;
    bp.frequency.setValueAtTime(320, time);
    bp.frequency.exponentialRampToValueAtTime(3200, time + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.002, level), time + dur * 0.88);
    gain.gain.linearRampToValueAtTime(0, time + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.musicGain);
    this.trackMusicVoice(src, gain);
    src.start(time, Math.random() * 0.8);
    src.stop(time + dur + 0.015);
  }

  private triggerBassPulse(
    time: number,
    dur: number,
    freq: number,
    level: number,
    cutoffHz = 920
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(260, cutoffHz), time);
    filter.frequency.exponentialRampToValueAtTime(220, time + dur);
    filter.Q.value = 1.9;

    const gain = ctx.createGain();
    const atk = Math.min(0.01, dur * 0.22);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + atk);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + dur);
    gain.gain.linearRampToValueAtTime(0, time + dur + 0.008);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    this.trackMusicVoice(osc, gain);
    osc.start(time);
    osc.stop(time + dur + 0.015);
  }

  private triggerPowerChord(time: number, dur: number, rootFreq: number, level: number): void {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;
    const freqs = [rootFreq, rootFreq * 1.498];

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, time);
    filter.frequency.exponentialRampToValueAtTime(840, time + dur);
    filter.Q.value = 1.1;

    const gain = ctx.createGain();
    const atk = Math.min(0.014, dur * 0.22);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + atk);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + dur);
    gain.gain.linearRampToValueAtTime(0, time + dur + 0.008);

    filter.connect(gain);
    gain.connect(this.driveBus ?? this.musicGain);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, time);
      osc.connect(filter);
      if (idx === 0) {
        this.trackMusicVoice(osc, gain);
      }
      osc.start(time);
      osc.stop(time + dur + 0.015);
    });
  }

  private triggerArpPluck(
    time: number,
    dur: number,
    freq: number,
    level: number,
    cutoffHz = 2600
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(600, cutoffHz), time);
    filter.frequency.exponentialRampToValueAtTime(520, time + dur);
    filter.Q.value = 1.5;

    const gain = ctx.createGain();
    const atk = Math.min(0.008, dur * 0.2);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + atk);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + dur);
    gain.gain.linearRampToValueAtTime(0, time + dur + 0.008);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    if (this.echoInput && this.activeMusicVoices < 14) gain.connect(this.echoInput);

    this.trackMusicVoice(osc, gain);
    osc.start(time);
    osc.stop(time + dur + 0.015);
  }

  private triggerArenaPad(time: number, dur: number, freq: number, level: number): void {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(640, time);
    filter.frequency.linearRampToValueAtTime(1020, time + dur * 0.5);
    filter.frequency.linearRampToValueAtTime(520, time + dur);

    const atkEnd = Math.min(0.12, dur * 0.25);
    const susEnd = Math.max(atkEnd + 0.02, dur - 0.16);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + atkEnd);
    gain.gain.linearRampToValueAtTime(level * 0.85, time + susEnd);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + dur);
    gain.gain.linearRampToValueAtTime(0, time + dur + 0.01);

    osc1.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    this.trackMusicVoice(osc1, gain);
    osc1.start(time);
    osc1.stop(time + dur + 0.02);
  }

  private triggerShredLead(
    time: number,
    dur: number,
    freq: number,
    level: number,
    isFastShred: boolean
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    if (!isFastShred && dur > 0.08) {
      osc1.frequency.setValueAtTime(freq * 0.96, time);
      osc1.frequency.exponentialRampToValueAtTime(freq, time + 0.022);
    } else {
      osc1.frequency.setValueAtTime(freq, time);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const fPeakTime = Math.min(0.025, dur * 0.3);
    filter.frequency.setValueAtTime(1050, time);
    filter.frequency.linearRampToValueAtTime(isFastShred ? 3200 : 2800, time + fPeakTime);
    filter.frequency.exponentialRampToValueAtTime(1250, time + dur);
    filter.Q.value = 1.9;

    const atkEnd = Math.min(0.012, dur * 0.2);
    const susEnd = Math.max(atkEnd + 0.01, dur - Math.min(0.04, dur * 0.3));
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + atkEnd);
    gain.gain.linearRampToValueAtTime(level * 0.85, time + susEnd);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + dur);
    gain.gain.linearRampToValueAtTime(0, time + dur + 0.008);

    osc1.connect(filter);
    filter.connect(gain);
    gain.connect(this.driveBus ?? this.musicGain);
    if (this.echoInput && this.activeMusicVoices < 14) {
      gain.connect(this.echoInput);
    }

    this.trackMusicVoice(osc1, gain);
    osc1.start(time);
    osc1.stop(time + dur + 0.015);
  }

  private triggerBrassHorn(
    time: number,
    dur: number,
    freq: number,
    level: number,
    sendEcho = true
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const fPeakTime = Math.min(0.06, dur * 0.25);
    filter.frequency.setValueAtTime(560, time);
    filter.frequency.linearRampToValueAtTime(2200, time + fPeakTime);
    filter.frequency.exponentialRampToValueAtTime(920, time + dur);
    filter.Q.value = 1.6;

    const atkEnd = Math.min(0.022, dur * 0.22);
    const susEnd = Math.max(atkEnd + 0.01, dur - Math.min(0.05, dur * 0.3));
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + atkEnd);
    gain.gain.linearRampToValueAtTime(level * 0.85, time + susEnd);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + dur);
    gain.gain.linearRampToValueAtTime(0, time + dur + 0.008);

    osc1.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    if (sendEcho && this.echoInput && this.activeMusicVoices < 14) {
      gain.connect(this.echoInput);
    }

    this.trackMusicVoice(osc1, gain);
    osc1.start(time);
    osc1.stop(time + dur + 0.015);
  }

  public playVictoryFanfare(): void {
    const audio = this.ensureReady();
    if (!audio) return;
    const { ctx } = audio;
    const now = ctx.currentTime;
    const calls = [
      { t: 0, f: NOTE.D4, d: 0.16 },
      { t: 0.16, f: NOTE.F4, d: 0.16 },
      { t: 0.32, f: NOTE.A4, d: 0.2 },
      { t: 0.54, f: NOTE.D5, d: 0.78 },
    ];
    for (const c of calls) {
      this.triggerShredLead(now + c.t, c.d, c.f, 0.24, false);
      this.triggerBrassHorn(now + c.t, c.d, c.f * 0.5, 0.2, false);
    }
    this.triggerPowerChord(now + 0.54, 0.8, NOTE.D3, 0.2);
    this.triggerWarDrum(now, 0.75, 76);
    this.triggerWarDrum(now + 0.32, 0.8, 82);
    this.triggerWarDrum(now + 0.54, 0.88, 92);
    this.triggerCrashCymbal(now + 0.54, 0.36);
  }

  public playDefeatToll(): void {
    const audio = this.ensureReady();
    if (!audio) return;
    const { ctx } = audio;
    const now = ctx.currentTime;
    this.triggerWarDrum(now, 0.85, 68);
    this.triggerBrassHorn(now, 0.55, NOTE.F3, 0.24, true);
    this.triggerBrassHorn(now + 0.35, 0.85, NOTE.D3, 0.26, true);
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private canPlaySfx(key: string, minIntervalMs: number): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastSfxTime[key] ?? -Infinity;
    if (now - prev < minIntervalMs) return false;
    this.lastSfxTime[key] = now;
    return true;
  }

  private ensureReady(): { ctx: AudioContext; out: GainNode } | null {
    if (this.muted || this.masterVolume <= 0.001 || this.sfxVolume <= 0.001) return null;
    if (this.activeSfxVoices >= 10) return null;
    if (!this.ctx || !this.sfxGain) {
      this.unlock();
    }
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return null;
    return { ctx: this.ctx, out: this.sfxGain };
  }

  public playSlash(comboStep: number): void {
    if (!this.canPlaySfx('slash', 60)) return;
    const audio = this.ensureReady();
    if (!audio || !this.noiseBuffer) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const baseFreq = comboStep === 2 ? 680 : comboStep === 1 ? 920 : 820;
    filter.frequency.setValueAtTime(baseFreq * 1.4, now);
    filter.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.12);
    filter.Q.value = 2.0;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(comboStep === 2 ? 0.34 : 0.24, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.13);
    gain.gain.linearRampToValueAtTime(0, now + 0.138);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    this.trackSfxVoice(src, gain);
    src.start(now, Math.random() * 1.4, 0.145);
  }

  public playWhipCrack(isFinisher: boolean = false): void {
    if (!this.canPlaySfx('slash', 60)) return;
    const audio = this.ensureReady();
    if (!audio || !this.noiseBuffer) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const whoosh = ctx.createBufferSource();
    whoosh.buffer = this.noiseBuffer;
    const wFilter = ctx.createBiquadFilter();
    wFilter.type = 'bandpass';
    wFilter.frequency.setValueAtTime(520, now);
    wFilter.frequency.exponentialRampToValueAtTime(2200, now + 0.065);
    wFilter.Q.value = 1.8;

    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.0001, now);
    wGain.gain.linearRampToValueAtTime(isFinisher ? 0.26 : 0.2, now + 0.02);
    wGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.085);
    wGain.gain.linearRampToValueAtTime(0, now + 0.092);

    whoosh.connect(wFilter);
    wFilter.connect(wGain);
    wGain.connect(out);
    this.trackSfxVoice(whoosh, wGain);
    whoosh.start(now, Math.random() * 1.4, 0.096);

    const crack = ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const cFilter = ctx.createBiquadFilter();
    cFilter.type = 'highpass';
    cFilter.frequency.setValueAtTime(isFinisher ? 1850 : 2300, now + 0.032);

    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.0001, now + 0.03);
    cGain.gain.linearRampToValueAtTime(isFinisher ? 0.4 : 0.31, now + 0.036);
    cGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.11);
    cGain.gain.linearRampToValueAtTime(0, now + 0.118);

    crack.connect(cFilter);
    cFilter.connect(cGain);
    cGain.connect(out);
    this.trackSfxVoice(crack, cGain);
    crack.start(now + 0.03, Math.random() * 1.4, 0.092);
  }

  public playHit(heavy: boolean = false): void {
    if (!this.canPlaySfx('hit', 55)) return;
    const audio = this.ensureReady();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 180 : 240, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 48 : 65, now + (heavy ? 0.14 : 0.09));

    const dur = heavy ? 0.15 : 0.1;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(heavy ? 0.38 : 0.26, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);
    gain.gain.linearRampToValueAtTime(0, now + dur + 0.008);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + dur + 0.015);
  }

  public playGauntletPunch(isFinisher: boolean = false): void {
    if (!this.canPlaySfx('slash', 55)) return;
    const audio = this.ensureReady();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Deep meaty bronze knuckle thump
    const osc = ctx.createOscillator();
    osc.type = isFinisher ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isFinisher ? 210 : 175, now);
    osc.frequency.exponentialRampToValueAtTime(isFinisher ? 44 : 58, now + (isFinisher ? 0.19 : 0.12));

    const dur = isFinisher ? 0.2 : 0.13;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(isFinisher ? 0.42 : 0.3, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);
    gain.gain.linearRampToValueAtTime(0, now + dur + 0.01);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + dur + 0.015);

    if (this.noiseBuffer) {
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.setValueAtTime(isFinisher ? 780 : 960, now);
      nFilter.Q.value = 1.6;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(isFinisher ? 0.28 : 0.2, now + 0.008);
      nGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.1);
      nGain.gain.linearRampToValueAtTime(0, now + 0.11);
      nSrc.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(out);
      this.trackSfxVoice(nSrc, nGain);
      nSrc.start(now, Math.random() * 1.4, 0.115);
    }
  }

  public playLyreChord(step: number, isFinisher: boolean = false): void {
    if (!this.canPlaySfx('slash', 55)) return;
    const audio = this.ensureReady();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const baseScale = step === 0 ? [440, 554.37, 659.25] : step === 1 ? [493.88, 622.25, 739.99] : [523.25, 659.25, 783.99, 1046.5];
    baseScale.forEach((freq, idx) => {
      const start = now + idx * 0.018;
      const dur = isFinisher ? 0.34 : 0.22;
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(isFinisher ? 0.14 : 0.1, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0005, start + dur);
      gain.gain.linearRampToValueAtTime(0, start + dur + 0.01);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + dur + 0.015);
    });
  }

  public playShieldClang(): void {
    if (!this.canPlaySfx('shieldClang', 55)) return;
    const audio = this.ensureReady();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const freqs = [520, 815, 1240];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.92, now + 0.14);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11 / (idx + 1), now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.15);
      gain.gain.linearRampToValueAtTime(0, now + 0.16);

      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.17);
    });
  }

  public playDeflect(): void {
    if (!this.canPlaySfx('deflect', 45)) return;
    const audio = this.ensureReady();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.09);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(990, now);
    osc2.frequency.exponentialRampToValueAtTime(1980, now + 0.11);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.26, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
    gain.gain.linearRampToValueAtTime(0, now + 0.17);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.18);
    osc2.stop(now + 0.18);
  }

  public playDash(): void {
    const audio = this.ensureReady();
    if (!audio || !this.noiseBuffer) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.15);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
    gain.gain.linearRampToValueAtTime(0, now + 0.17);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now, Math.random() * 1.4, 0.18);
  }

  public playSlam(): void {
    if (!this.canPlaySfx('slam', 75)) return;
    const audio = this.ensureReady();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.34);

    const sub = ctx.createOscillator();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.25);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.48, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.36);
    gain.gain.linearRampToValueAtTime(0, now + 0.37);

    osc.connect(gain);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.38);
    sub.stop(now + 0.38);
  }

  public playPlayerHurt(): void {
    const audio = this.ensureReady();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.2);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.38, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.22);
    gain.gain.linearRampToValueAtTime(0, now + 0.23);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playEnemyDie(isBoss: boolean): void {
    if (!isBoss && !this.canPlaySfx('enemyDie', 50)) return;
    const audio = this.ensureReady();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (isBoss) {
      const notes = [110, 82.4, 55];
      notes.forEach((n, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(n, now + i * 0.08);
        osc.frequency.exponentialRampToValueAtTime(n * 0.5, now + 0.45 + i * 0.1);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 500;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now + i * 0.08);
        gain.gain.linearRampToValueAtTime(0.3, now + i * 0.08 + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.55 + i * 0.1);
        gain.gain.linearRampToValueAtTime(0, now + 0.57 + i * 0.1);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(now + i * 0.08);
        osc.stop(now + 0.65 + i * 0.1);
      });
    } else {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.17);
      gain.gain.linearRampToValueAtTime(0, now + 0.18);

      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.19);
    }
  }

  public playBossPhase(): void {
    const audio = this.ensureReady();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(75, now);
    osc.frequency.linearRampToValueAtTime(165, now + 0.28);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.6);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(640, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.36, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.62);
    gain.gain.linearRampToValueAtTime(0, now + 0.635);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.65);
  }

  public playWaveClear(): void {
    const audio = this.ensureReady();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const chord = [329.63, 440, 554.37, 659.25];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + idx * 0.055);
      gain.gain.linearRampToValueAtTime(0.18, now + idx * 0.055 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + idx * 0.055 + 0.44);
      gain.gain.linearRampToValueAtTime(0, now + idx * 0.055 + 0.455);

      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.465);
    });
  }

  public playProjectileFire(): void {
    if (!this.canPlaySfx('projectileFire', 70)) return;
    const audio = this.ensureReady();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.09);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.1);
    gain.gain.linearRampToValueAtTime(0, now + 0.108);

    osc.connect(gain);
    gain.connect(out);
    this.trackSfxVoice(osc, gain);
    osc.start(now);
    osc.stop(now + 0.115);
  }

  public playPowerUpPickup(): void {
    const audio = this.ensureReady();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const t0 = now + idx * 0.045;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.2, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.16);
      gain.gain.linearRampToValueAtTime(0, t0 + 0.168);

      osc.connect(gain);
      gain.connect(out);
      this.trackSfxVoice(osc, gain);
      osc.start(t0);
      osc.stop(t0 + 0.175);
    });
  }

  public playPowerUpActivate(): void {
    const audio = this.ensureReady();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const notes = [392, 523.25, 659.25, 1046.5];
    notes.forEach((freq, idx) => {
      const t0 = now + idx * 0.04;
      const osc = ctx.createOscillator();
      osc.type = idx === 3 ? 'sine' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, t0);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.22, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.28);
      gain.gain.linearRampToValueAtTime(0, t0 + 0.292);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      this.trackSfxVoice(osc, gain);
      osc.start(t0);
      osc.stop(t0 + 0.305);
    });
  }

  public playLaserBeam(): void {
    if (!this.canPlaySfx('laserBeam', 85)) return;
    const audio = this.ensureReady();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.16);

    const harmonic = ctx.createOscillator();
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(1480, now);
    harmonic.frequency.exponentialRampToValueAtTime(420, now + 0.14);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1250, now);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);
    gain.gain.linearRampToValueAtTime(0, now + 0.19);

    osc.connect(filter);
    harmonic.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    this.trackSfxVoice(osc, gain);
    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 0.2);
    harmonic.stop(now + 0.2);
  }

  public playChainLightning(): void {
    if (!this.canPlaySfx('chainLightning', 85)) return;
    const audio = this.ensureReady();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1620, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.13);

    const crack = ctx.createOscillator();
    crack.type = 'triangle';
    crack.frequency.setValueAtTime(920, now + 0.04);
    crack.frequency.exponentialRampToValueAtTime(210, now + 0.16);

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 340;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.17);
    gain.gain.linearRampToValueAtTime(0, now + 0.18);

    osc.connect(filter);
    crack.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    this.trackSfxVoice(osc, gain);
    osc.start(now);
    crack.start(now + 0.04);
    osc.stop(now + 0.19);
    crack.stop(now + 0.19);
  }
}

export const soundEngine = new SoundEngine();
