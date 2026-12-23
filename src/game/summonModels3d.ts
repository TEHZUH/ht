import { GiantSwordChop, KeteaEruption, PoseidonTentacleStrike, SummonedFamiliarKind } from './types';

export type SummonModelKind =
  | SummonedFamiliarKind
  | 'PET_LIZARD'
  | 'BABY_DRAGON'
  | 'PET_CYCLOPS'
  | 'PET_ZEUS';

export interface SummonModelRenderOptions {
  kind: SummonModelKind;
  x: number;
  y: number;
  angle: number;
  radius: number;
  time: number;
  phase: number;
  id: number;
  scale?: number;
  alpha?: number;
  bodyColor?: string;
  glowColor?: string;
  charging?: boolean;
  throwing?: boolean;
  wingPhase?: number;
  hoverPhase?: number;
  stridePhase?: number;
}

export type Vec3 = [number, number, number];

interface ProjectedItem {
  depth: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

// Fixed directional 3D light from upper-left-front
const LIGHT_X = -0.46;
const LIGHT_Y = -0.52;
const LIGHT_Z = 0.72;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

const shadeCache = new Map<string, string>();

export function shadeHex(hex: string, factor: number): string {
  const key = `${hex}|${factor.toFixed(2)}`;
  const cached = shadeCache.get(key);
  if (cached !== undefined) return cached;
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const nr = clamp(Math.round(r * factor + (factor > 1 ? (factor - 1) * 95 : 0)), 0, 255);
  const ng = clamp(Math.round(g * factor + (factor > 1 ? (factor - 1) * 95 : 0)), 0, 255);
  const nb = clamp(Math.round(b * factor + (factor > 1 ? (factor - 1) * 95 : 0)), 0, 255);
  const out = `rgb(${nr},${ng},${nb})`;
  if (shadeCache.size < 1024) shadeCache.set(key, out);
  return out;
}

export interface MeshRenderStyle {
  outlineScale?: number;
  outlineColor?: string;
  minShade?: number;
  loFactor?: number;
}

export class MeshBuilder3D {
  private items: ProjectedItem[] = [];
  private cosY: number;
  private sinY: number;
  private scale: number;
  private zBias: number;
  private outlineScale: number;
  private outlineColor: string;
  private minShade: number;
  private loFactor: number;

  constructor(yaw: number, scale: number, zBias = 0, style?: MeshRenderStyle) {
    this.cosY = Math.cos(yaw);
    this.sinY = Math.sin(yaw);
    this.scale = scale;
    this.zBias = zBias;
    this.outlineScale = style?.outlineScale ?? 1;
    this.outlineColor = style?.outlineColor ?? '#0a0a0c';
    this.minShade = style?.minShade ?? 0;
    this.loFactor = style?.loFactor ?? 0.62;
  }

  private toWorld(p: Vec3): Vec3 {
    const lx = p[0] * this.scale;
    const ly = p[1] * this.scale;
    const lz = (p[2] + this.zBias) * this.scale;
    return [
      lx * this.cosY - ly * this.sinY,
      lx * this.sinY + ly * this.cosY,
      lz,
    ];
  }

  private projectWorld(w: Vec3): { sx: number; sy: number; depth: number; persp: number } {
    const persp = clamp(1 + w[1] * 0.0032 + w[2] * 0.0038, 0.78, 1.32);
    const sx = w[0];
    const sy = w[1] * 0.84 - w[2] * 0.98;
    const depth = w[1] * 0.72 + w[2] * 1.05;
    return { sx, sy, depth, persp };
  }

  public projectLocal(p: Vec3): { sx: number; sy: number; depth: number; persp: number } {
    return this.projectWorld(this.toWorld(p));
  }

  public custom(
    lx: number,
    ly: number,
    lz: number,
    depthBias: number,
    draw: (ctx: CanvasRenderingContext2D, sx: number, sy: number, persp: number) => void
  ): void {
    const pr = this.projectLocal([lx, ly, lz]);
    this.items.push({
      depth: pr.depth + depthBias,
      draw: (ctx) => draw(ctx, pr.sx, pr.sy, pr.persp * this.scale),
    });
  }

  public sphere(
    lx: number,
    ly: number,
    lz: number,
    r: number,
    color: string,
    options?: {
      hiColor?: string;
      loColor?: string;
      outline?: number;
      specular?: boolean;
      unlit?: boolean;
    }
  ): void {
    const w = this.toWorld([lx, ly, lz]);
    const pr = this.projectWorld(w);
    const sr = Math.max(0.8, r * this.scale * pr.persp);
    const hi = options?.hiColor ?? shadeHex(color, 1.3);
    const lo = options?.loColor ?? shadeHex(color, this.loFactor);
    const outline = (options?.outline ?? 2.3) * this.outlineScale;
    const outlineColor = this.outlineColor;
    const spec = options?.specular ?? true;
    const unlit = options?.unlit ?? false;

    this.items.push({
      depth: pr.depth,
      draw: (ctx) => {
        if (unlit) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(pr.sx, pr.sy, sr, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Two-tone cel-3D shaded sphere (zero CanvasGradient allocations)
          ctx.fillStyle = lo;
          ctx.beginPath();
          ctx.arc(pr.sx, pr.sy, sr, 0, Math.PI * 2);
          ctx.fill();

          if (sr >= 2.0) {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(pr.sx - sr * 0.1, pr.sy - sr * 0.12, Math.max(0.6, sr * 0.84), 0, Math.PI * 2);
            ctx.fill();
          }
          if (sr >= 3.0) {
            ctx.fillStyle = hi;
            ctx.beginPath();
            ctx.arc(pr.sx - sr * 0.24, pr.sy - sr * 0.28, Math.max(0.5, sr * 0.52), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (outline > 0) {
          ctx.strokeStyle = outlineColor;
          ctx.lineWidth = outline;
          ctx.beginPath();
          ctx.arc(pr.sx, pr.sy, sr, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (spec && sr >= 3.2 && !unlit) {
          ctx.fillStyle = 'rgba(255,255,255,0.56)';
          ctx.beginPath();
          ctx.ellipse(
            pr.sx - sr * 0.3,
            pr.sy - sr * 0.32,
            Math.max(0.5, sr * 0.23),
            Math.max(0.5, sr * 0.13),
            -0.5,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      },
    });
  }

  public limb(
    p1: Vec3,
    p2: Vec3,
    r1: number,
    r2: number,
    color: string,
    outline = 2.1
  ): void {
    const w1 = this.toWorld(p1);
    const w2 = this.toWorld(p2);
    const pr1 = this.projectWorld(w1);
    const pr2 = this.projectWorld(w2);
    const sr1 = Math.max(0.7, r1 * this.scale * pr1.persp);
    const sr2 = Math.max(0.7, r2 * this.scale * pr2.persp);
    const hi = shadeHex(color, 1.24);
    const scaledOutline = outline * this.outlineScale;
    const outlineColor = this.outlineColor;

    this.items.push({
      depth: (pr1.depth + pr2.depth) * 0.5,
      draw: (ctx) => {
        const dx = pr2.sx - pr1.sx;
        const dy = pr2.sy - pr1.sy;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const ang1 = Math.atan2(ny, nx);
        const ang2 = Math.atan2(-ny, -nx);

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(pr1.sx + nx * sr1, pr1.sy + ny * sr1);
        ctx.lineTo(pr2.sx + nx * sr2, pr2.sy + ny * sr2);
        ctx.arc(pr2.sx, pr2.sy, sr2, ang1, ang2, false);
        ctx.lineTo(pr1.sx - nx * sr1, pr1.sy - ny * sr1);
        ctx.arc(pr1.sx, pr1.sy, sr1, ang2, ang1, false);
        ctx.closePath();
        ctx.fill();

        if (sr1 >= 1.8) {
          ctx.strokeStyle = hi;
          ctx.lineWidth = Math.max(0.8, Math.min(sr1, sr2) * 0.55);
          ctx.beginPath();
          ctx.moveTo(pr1.sx + nx * sr1 * 0.35, pr1.sy + ny * sr1 * 0.35);
          ctx.lineTo(pr2.sx + nx * sr2 * 0.35, pr2.sy + ny * sr2 * 0.35);
          ctx.stroke();
        }

        if (scaledOutline > 0) {
          ctx.strokeStyle = outlineColor;
          ctx.lineWidth = scaledOutline;
          ctx.beginPath();
          ctx.moveTo(pr1.sx + nx * sr1, pr1.sy + ny * sr1);
          ctx.lineTo(pr2.sx + nx * sr2, pr2.sy + ny * sr2);
          ctx.arc(pr2.sx, pr2.sy, sr2, ang1, ang2, false);
          ctx.lineTo(pr1.sx - nx * sr1, pr1.sy - ny * sr1);
          ctx.arc(pr1.sx, pr1.sy, sr1, ang2, ang1, false);
          ctx.closePath();
          ctx.stroke();
        }
      },
    });
  }

  public poly(
    pts: Vec3[],
    color: string,
    options?: { outline?: number; doubleSided?: boolean; unlit?: boolean; depthBias?: number }
  ): void {
    const n = pts.length;
    if (n < 3) return;
    const worldPts: Vec3[] = new Array(n);
    const sx: number[] = new Array(n);
    const sy: number[] = new Array(n);
    let depthSum = 0;

    for (let i = 0; i < n; i++) {
      const w = this.toWorld(pts[i]);
      worldPts[i] = w;
      const pr = this.projectWorld(w);
      sx[i] = pr.sx;
      sy[i] = pr.sy;
      depthSum += pr.depth;
    }

    const ax = worldPts[1][0] - worldPts[0][0];
    const ay = worldPts[1][1] - worldPts[0][1];
    const az = worldPts[1][2] - worldPts[0][2];
    const bx = worldPts[2][0] - worldPts[0][0];
    const by = worldPts[2][1] - worldPts[0][1];
    const bz = worldPts[2][2] - worldPts[0][2];
    let nx = ay * bz - az * by;
    let ny = az * bx - ax * bz;
    let nz = ax * by - ay * bx;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    nx /= nLen;
    ny /= nLen;
    nz /= nLen;

    let dot = nx * LIGHT_X + ny * LIGHT_Y + nz * LIGHT_Z;
    if (options?.doubleSided) dot = Math.abs(dot);
    const rawShade = 0.72 + clamp(dot, -0.45, 0.75) * 0.55;
    const shadeFactor = options?.unlit ? 1 : Math.max(this.minShade, rawShade);
    const fill = options?.unlit ? color : shadeHex(color, shadeFactor);
    const avgDepth = depthSum / n + (options?.depthBias ?? 0);
    const outline = (options?.outline ?? 2) * this.outlineScale;
    const outlineColor = this.outlineColor;

    this.items.push({
      depth: avgDepth,
      draw: (ctx) => {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(sx[0], sy[0]);
        for (let i = 1; i < n; i++) {
          ctx.lineTo(sx[i], sy[i]);
        }
        ctx.closePath();
        ctx.fill();
        if (outline > 0) {
          ctx.strokeStyle = outlineColor;
          ctx.lineWidth = outline;
          ctx.stroke();
        }
      },
    });
  }

  public box(
    cx: number,
    cy: number,
    cz: number,
    hx: number,
    hy: number,
    hz: number,
    color: string,
    outline = 2
  ): void {
    const v: Vec3[] = [
      [cx - hx, cy - hy, cz - hz], // 0
      [cx + hx, cy - hy, cz - hz], // 1
      [cx + hx, cy + hy, cz - hz], // 2
      [cx - hx, cy + hy, cz - hz], // 3
      [cx - hx, cy - hy, cz + hz], // 4
      [cx + hx, cy - hy, cz + hz], // 5
      [cx + hx, cy + hy, cz + hz], // 6
      [cx - hx, cy + hy, cz + hz], // 7
    ];
    // Top (+z), Front (+x), Back (-x), Right (+y), Left (-y)
    const faces: number[][] = [
      [4, 5, 6, 7],
      [1, 2, 6, 5],
      [3, 0, 4, 7],
      [2, 3, 7, 6],
      [0, 1, 5, 4],
    ];
    for (const f of faces) {
      this.poly([v[f[0]], v[f[1]], v[f[2]], v[f[3]]], color, { outline, doubleSided: true });
    }
  }

  public cone(
    bx: number,
    by: number,
    bz: number,
    tx: number,
    ty: number,
    tz: number,
    r: number,
    color: string,
    outline = 2
  ): void {
    const dx = tx - bx;
    const dy = ty - by;
    const dz = tz - bz;
    const len = Math.hypot(dx, dy, dz) || 1;
    const ax = dx / len;
    const ay = dy / len;
    const az = dz / len;
    const up: Vec3 = Math.abs(az) < 0.85 ? [0, 0, 1] : [1, 0, 0];
    let ux = ay * up[2] - az * up[1];
    let uy = az * up[0] - ax * up[2];
    let uz = ax * up[1] - ay * up[0];
    const uLen = Math.hypot(ux, uy, uz) || 1;
    ux /= uLen;
    uy /= uLen;
    uz /= uLen;
    const vx = ay * uz - az * uy;
    const vy = az * ux - ax * uz;
    const vz = ax * uy - ay * ux;

    const segs = 5;
    const ring: Vec3[] = [];
    for (let i = 0; i < segs; i++) {
      const a = (Math.PI * 2 * i) / segs;
      const ca = Math.cos(a) * r;
      const sa = Math.sin(a) * r;
      ring.push([bx + ux * ca + vx * sa, by + uy * ca + vy * sa, bz + uz * ca + vz * sa]);
    }
    const tip: Vec3 = [tx, ty, tz];
    for (let i = 0; i < segs; i++) {
      const n = (i + 1) % segs;
      this.poly([ring[i], ring[n], tip], color, { outline, doubleSided: true });
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    this.items.sort((a, b) => a.depth - b.depth);
    for (let i = 0; i < this.items.length; i++) {
      this.items[i].draw(ctx);
    }
  }
}

function getAuraColor(kind: SummonModelKind, fallback?: string): string {
  switch (kind) {
    case 'PET_LIZARD':
      return '#22c55e';
    case 'BABY_DRAGON':
      return '#38bdf8';
    case 'PET_CYCLOPS':
      return '#ef4444';
    case 'PET_ZEUS':
      return '#facc15';
    case 'CERBERUS':
    case 'PHOENIX':
      return '#f97316';
    case 'HYDRA':
    case 'GORGON':
    case 'COLCHIAN_DRAGON':
      return '#22c55e';
    case 'MINOTAUR':
    case 'HARPY':
    case 'MANTICORE':
      return '#e11d48';
    case 'SIREN':
    case 'SCYLLA':
    case 'PEGASUS':
      return '#22d3ee';
    case 'CYCLOPS':
    case 'CENTAUR':
    case 'SATYR':
    case 'CHIMERA':
    case 'GRIFFIN':
    case 'NEMEAN_LION':
    case 'TALOS':
      return '#f59e0b';
    case 'ARACHNE':
    case 'SPHINX':
      return '#a855f7';
    case 'SPIRIT_ZEUS':
      return '#fde047';
    case 'SPIRIT_POSEIDON':
      return '#22d3ee';
    case 'SPIRIT_ARES':
      return '#ef4444';
    case 'SPIRIT_ATHENA':
      return '#facc15';
    case 'SPIRIT_APOLLO':
      return '#fbbf24';
    case 'SPIRIT_HADES':
      return '#c084fc';
    default:
      return fallback ?? '#2dd4bf';
  }
}

export function drawSummon3DModel(
  ctx: CanvasRenderingContext2D,
  opts: SummonModelRenderOptions
): void {
  const {
    kind,
    x,
    y,
    angle,
    radius,
    time,
    phase,
    id,
    scale = 1,
    alpha = 1,
    bodyColor,
    glowColor,
    charging = false,
    throwing = false,
    wingPhase = phase,
    hoverPhase = phase * 0.45,
    stridePhase = phase,
  } = opts;

  const hoverZ =
    kind === 'BABY_DRAGON' ||
    kind === 'PET_ZEUS' ||
    kind === 'HARPY' ||
    kind === 'PHOENIX' ||
    kind === 'PEGASUS' ||
    kind === 'GRIFFIN' ||
    kind === 'SPHINX' ||
    kind === 'SIREN' ||
    kind === 'SPIRIT_ZEUS' ||
    kind === 'SPIRIT_POSEIDON' ||
    kind === 'SPIRIT_ARES' ||
    kind === 'SPIRIT_ATHENA' ||
    kind === 'SPIRIT_APOLLO' ||
    kind === 'SPIRIT_HADES'
      ? 11 + Math.sin(hoverPhase) * 3.5
      : 3 + Math.abs(Math.sin(stridePhase * 0.5)) * 2;

  const auraCol = getAuraColor(kind, glowColor);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);

  // 3D Floor Shadow & Summon Rune Ring
  ctx.strokeStyle = auraCol;
  ctx.globalAlpha = alpha * 0.38;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 2, Math.max(4, radius + 5), Math.max(3, (radius + 5) * 0.65), 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = alpha * 0.45;
  ctx.fillStyle = '#0a0a0c';
  const shadowShrink = clamp(1 - hoverZ * 0.015, 0.68, 1);
  ctx.beginPath();
  ctx.ellipse(
    2,
    5,
    Math.max(4, radius * 1.05 * shadowShrink),
    Math.max(3, radius * 0.62 * shadowShrink),
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.globalAlpha = alpha;

  const m = new MeshBuilder3D(angle, scale, hoverZ);
  const stride = Math.sin(stridePhase) * 4.5;
  const wag = Math.sin(phase) * 6;
  const flap = Math.sin(wingPhase);

  switch (kind) {
    case 'PET_LIZARD': {
      // 3D Salamander Drake: splayed clawed legs, glowing dorsal crests, forked tongue
      m.limb([-8, 0, 4], [-18, wag * 0.5, 5], 3.8, 2.2, '#16a34a');
      m.limb([-18, wag * 0.5, 5], [-26, -wag * 0.6, 8], 2.2, 1.3, '#f97316');
      m.sphere(-26, -wag * 0.6, 8, 2.8, '#facc15', { unlit: true });
      for (const [lx, ly, off] of [
        [6, -7, stride],
        [6, 7, -stride],
        [-7, -7, -stride],
        [-7, 7, stride],
      ] as [number, number, number][]) {
        m.limb([lx, ly, 4], [lx + off, ly * 1.85, 0], 2.6, 2.0, '#22c55e');
        m.sphere(lx + off, ly * 1.85, 0, 2.2, '#facc15');
      }
      m.sphere(-5, 0, 6, 7.5, '#15803d');
      m.sphere(1, 0, 6.8, 8.2, '#16a34a');
      m.sphere(6, 0, 6.5, 7.0, '#22c55e');
      for (const sx of [-6, 0, 5]) {
        m.cone(sx, 0, 12, sx - 1.5, 0, 17, 2.4, '#facc15');
      }
      // Snout & Jaw
      m.limb([8, 0, 7], [19, 0, 6.5], 5.8, 3.2, '#22c55e');
      const tongue = 4 + Math.max(0, Math.sin(time * 16 + id)) * 5;
      m.limb([19, 0, 6], [19 + tongue, 0, 5.8], 0.9, 0.6, '#ef4444', 1);
      m.sphere(13, -3.5, 9.5, 2.1, '#fef08a', { unlit: true });
      m.sphere(13, 3.5, 9.5, 2.1, '#fef08a', { unlit: true });
      break;
    }

    case 'BABY_DRAGON': {
      // 3D Storm Wyrmling: articulated wings, golden horns, lightning snout spark
      const wz = 14 + flap * 10;
      m.limb([-8, 0, 5], [-20, Math.sin(hoverPhase * 1.6) * 5, 8], 3.8, 1.8, '#0284c7');
      m.cone(-20, Math.sin(hoverPhase * 1.6) * 5, 8, -28, -Math.sin(hoverPhase * 1.6) * 4, 11, 3.6, '#facc15');
      for (const side of [-1, 1]) {
        m.poly(
          [
            [2, side * 4, 9],
            [-3, side * 20, wz],
            [-15, side * 16, wz - 3],
            [-6, side * 4, 7],
          ],
          '#38bdf8',
          { doubleSided: true }
        );
        m.limb([2, side * 4, 9], [-3, side * 20, wz], 1.8, 1.1, '#0284c7');
      }
      m.sphere(-3, 0, 6, 8.2, '#0369a1');
      m.sphere(3, 0, 7, 8.8, '#0284c7');
      m.sphere(11, 0, 9.5, 6.8, '#0ea5e9');
      m.limb([11, 0, 9.2], [19, 0, 8.8], 4.8, 2.8, '#0ea5e9');
      for (const side of [-1, 1]) {
        m.cone(8, side * 4, 14, 2, side * 8, 21, 2.2, '#fef08a');
        m.sphere(13, side * 3.4, 12, 2.1, '#fef08a', { unlit: true });
      }
      if (charging) {
        m.sphere(21, 0, 9.5, 3.8 + Math.sin(time * 40) * 1.1, '#fef08a', { unlit: true });
      }
      break;
    }

    case 'PET_CYCLOPS': {
      // 3D Pocket Cyclops: stocky forge-brawler, shoulder spike pauldron, wild mohawk & laser eye
      for (const side of [-1, 1]) {
        m.limb([-2, side * 6, 6], [stride * side, side * 6.5, 0], 4.0, 3.4, '#78350f');
        m.sphere(stride * side, side * 6.5, 0, 3.6, '#451a03');
        const armFwd = side * stride * 0.9;
        m.limb([0, side * 11, 12], [6 + armFwd, side * 13.5, 7], 3.6, 3.0, '#92400e');
        m.sphere(6 + armFwd, side * 14, 7, 4.4, '#d97706');
      }
      m.box(0, 0, 11, 8.8, 9.2, 7.2, '#92400e', 2.4);
      m.sphere(-3, -10, 16, 6.0, '#d97706'); // Forge Pauldron
      m.cone(-3, -10, 20, -4, -12, 27, 2.2, '#fef3c7');
      m.sphere(1, 0, 21, 9.0, '#92400e');
      m.cone(-3, 0, 27, -10, 0, 32, 3.2, '#451a03'); // Wild Mohawk
      // Giant 3D Single Laser Eye
      m.sphere(8.5, 0, 22, 5.1, '#faf3e0');
      m.sphere(11.8, 0, 22, 3.0, charging ? '#fef08a' : '#ef4444', { unlit: charging });
      m.sphere(13.2, 0, 22, 1.4, '#0a0a0c', { outline: 0, specular: false, unlit: true });
      break;
    }

    case 'CYCLOPS': {
      // 3D Elder Forge Cyclops (Circe): towering bearded titan with horned bronze helm & boulder-maul
      for (const side of [-1, 1]) {
        m.limb([-2, side * 7, 7], [stride * side, side * 7.5, 0], 4.5, 3.8, '#7c2d12');
        m.sphere(stride * side, side * 7.5, 0, 4.0, '#431407');
      }
      // Left shield-fist & Right Elder Anvil Maul
      m.limb([0, -12, 13], [5 - stride * 0.6, -14, 8], 4.0, 3.4, '#b45309');
      m.sphere(5 - stride * 0.6, -14, 8, 4.5, '#f59e0b');
      const swing = charging ? 7 : stride * 0.8;
      m.limb([0, 12, 14], [7 + swing, 14, 18], 4.0, 3.2, '#b45309');
      m.limb([7 + swing, 14, 12], [11 + swing, 14, 29], 1.8, 1.8, '#78350f');
      m.box(11 + swing, 14, 30, 4.6, 5.8, 4.2, '#f59e0b', 2.2);

      m.box(0, 0, 12, 9.6, 10.2, 8.0, '#b45309', 2.4);
      m.sphere(1, 0, 23, 9.4, '#b45309');
      // Bronze Horned Elder Helm & Beard
      m.cone(0, 0, 28, -2, 0, 35, 7.6, '#d97706');
      m.cone(1, -6, 29, -1, -13, 36, 2.2, '#fef3c7');
      m.cone(1, 6, 29, -1, 13, 36, 2.2, '#fef3c7');
      m.cone(4, 0, 18, 10, 0, 12, 4.8, '#451a03');
      // Giant Glowing Amber Cyclops Eye
      m.sphere(8.8, 0, 23, 5.2, '#fef3c7');
      m.sphere(12.2, 0, 23, 3.0, charging ? '#fef08a' : '#f97316', { unlit: charging });
      m.sphere(13.6, 0, 23, 1.4, '#0a0a0c', { outline: 0, specular: false, unlit: true });
      break;
    }

    case 'PET_ZEUS': {
      // 3D Pocket Zeus on Storm Cloud: multi-sphere 3D cloud, gold-trimmed chiton, beard & thunderbolt
      for (const [cx, cy, cr] of [
        [-6, -6, 6.8],
        [0, 0, 8.5],
        [-5, 7, 6.6],
        [6, -4, 6.4],
        [6, 5, 6.5],
      ] as [number, number, number][]) {
        m.sphere(cx, cy, 2, cr, '#f1f5f9', { hiColor: '#ffffff', loColor: '#94a3b8' });
      }
      m.cone(0, 0, 4, 0, 0, 22, 10.5, '#faf3e0');
      m.poly(
        [
          [-4, -8, 10],
          [6, 8, 18],
          [7, 7, 14],
          [-3, -7, 7],
        ],
        '#facc15'
      );
      // Head, Fluffy Hair & Beard
      m.sphere(0, 0, 25, 8.2, '#f8fafc');
      m.cone(4, 0, 22, 14, 0, 17, 5.2, '#f8fafc');
      m.sphere(0, 0, 30, 5.5, '#facc15'); // Golden crown
      m.sphere(6.5, -2.8, 25.5, 1.8, '#38bdf8', { unlit: true });
      m.sphere(6.5, 2.8, 25.5, 1.8, '#38bdf8', { unlit: true });
      // Throwing Arm & 3D Thunderbolt
      const armX = throwing ? 12 : 4;
      m.limb([2, 9, 17], [armX, 11, 22], 2.8, 2.4, '#fde68a');
      m.limb([armX - 4, 11, 21], [armX + 5, 11, 25], 2.0, 2.0, '#facc15');
      m.cone(armX + 5, 11, 25, armX + 15, 11, 22, 2.6, '#fef08a');
      break;
    }

    case 'GUARDIAN': {
      // 3D Arcane Sentinel Familiar (Circe): armored royal beast with rune chest crystal, golden collar & halo crest
      const col = bodyColor ?? '#7c3aed';
      const glow = glowColor ?? '#5eead4';
      const orbit = time * 3 + id;
      m.limb([-9, 0, 8], [-20, wag * 0.5, 16], 3.4, 2.0, '#facc15');
      m.sphere(-20, wag * 0.5, 16, 3.2, glow, { unlit: true });
      for (const [lx, ly, off] of [
        [6, -7, stride * 0.8],
        [6, 7, -stride * 0.8],
        [-7, -7, -stride * 0.8],
        [-7, 7, stride * 0.8],
      ] as [number, number, number][]) {
        m.limb([lx, ly, 7], [lx + off, ly * 1.35, 0], 3.0, 2.3, col);
        m.sphere(lx + off, ly * 1.35, 0, 2.5, '#facc15');
      }
      m.box(-2, 0, 10, 9.5, 7.8, 6.2, col, 2.4);
      m.sphere(6, 0, 12, 8.6, col);
      m.sphere(13, 0, 13, 4.0, glow, { unlit: true }); // Arcane chest crystal
      m.sphere(9, 0, 19, 7.2, col);
      // Golden Crown Horns & Floating Sentinel Halo Orb
      for (const side of [-1, 1]) {
        m.cone(7, side * 4.5, 23, 2, side * 8.5, 31, 2.4, '#facc15');
        m.sphere(14.5, side * 2.6, 20, 1.9, '#fef08a', { unlit: true });
      }
      m.sphere(Math.cos(orbit) * 9, Math.sin(orbit) * 9, 29, 3.2, glow, { unlit: true });
      break;
    }

    case 'HOUND': {
      // 3D Spectral Hunting Hound (Circe): sleek lunging silhouette, dorsal spine fins & razor-tipped tail
      const col = bodyColor ?? '#0d9488';
      const glow = glowColor ?? '#99f6e4';
      m.limb([-10, 0, 6], [-23, wag * 0.85, 11], 2.8, 1.1, glow);
      for (const [lx, ly, off] of [
        [7, -5.5, stride * 1.15],
        [7, 5.5, -stride * 1.15],
        [-7, -5.5, -stride * 1.15],
        [-7, 5.5, stride * 1.15],
      ] as [number, number, number][]) {
        m.limb([lx, ly, 6], [lx + off, ly * 1.35, 0], 2.2, 1.5, col);
      }
      m.sphere(-5, 0, 7.5, 7.6, col);
      m.sphere(3, 0, 8.5, 8.2, col);
      for (const sx of [-5, 0, 4]) {
        m.cone(sx, 0, 13, sx - 3, 0, 19, 1.8, glow);
      }
      m.sphere(10, 0, 11.5, 5.8, col);
      m.limb([10, 0, 11], [18, 0, 10], 4.0, 2.0, col);
      for (const side of [-1, 1]) {
        m.cone(8, side * 3.8, 15, 2, side * 6.5, 22, 2.0, glow);
        m.sphere(13, side * 2.3, 12.8, 1.7, '#fef08a', { unlit: true });
      }
      break;
    }

    case 'CERBERUS': {
      // 3D Three-Headed Hellhound
      m.limb([-10, 0, 8], [-24, wag * 0.7, 13], 3.4, 1.5, '#f97316');
      for (const [lx, ly, off] of [
        [7, -7, stride],
        [7, 7, -stride],
        [-8, -7, -stride],
        [-8, 7, stride],
      ] as [number, number, number][]) {
        m.limb([lx, ly, 6], [lx + off, ly * 1.4, 0], 3.0, 2.2, '#1f2937');
      }
      m.sphere(-5, 0, 9, 9.5, '#1f2937');
      m.sphere(3, 0, 10.5, 10.2, '#374151');
      m.cone(-1, 0, 17, -4, 0, 24, 3.0, '#f97316');
      for (const [hy, hz] of [
        [-8.5, 14],
        [0, 17],
        [8.5, 14],
      ] as [number, number][]) {
        m.limb([6, hy * 0.4, 12], [13, hy, hz], 3.2, 2.8, '#374151');
        m.sphere(14, hy, hz, 5.2, '#374151');
        m.limb([14, hy, hz - 0.5], [20, hy, hz - 1], 3.4, 2.0, '#1f2937');
        m.sphere(16.5, hy - 1.5, hz + 1.8, 1.5, '#f97316', { unlit: true });
        m.sphere(16.5, hy + 1.5, hz + 1.8, 1.5, '#f97316', { unlit: true });
      }
      break;
    }

    case 'HYDRA': {
      // 3D Lernean Hydra with 3 independently swaying serpent necks
      m.limb([-9, 0, 5], [-23, wag * 0.8, 6], 4.2, 1.6, '#15803d');
      for (const [lx, ly, off] of [
        [5, -7, stride],
        [5, 7, -stride],
        [-7, -7, -stride],
        [-7, 7, stride],
      ] as [number, number, number][]) {
        m.limb([lx, ly, 4], [lx + off, ly * 1.5, 0], 2.6, 2.0, '#16a34a');
      }
      m.sphere(-3, 0, 7, 10.2, '#15803d');
      m.sphere(4, 0, 8, 9.5, '#16a34a');
      for (const hy of [-8, 0, 8]) {
        const sway = Math.sin(phase + hy) * 2.5;
        const hz = hy === 0 ? 22 : 17;
        m.limb([6, hy * 0.4, 10], [11, hy * 0.85 + sway, hz - 4], 2.9, 2.4, '#22c55e');
        m.limb([11, hy * 0.85 + sway, hz - 4], [17, hy + sway, hz], 2.4, 2.2, '#4ade80');
        m.sphere(18, hy + sway, hz, 4.8, '#22c55e');
        m.cone(16, hy + sway, hz + 3, 12, hy + sway, hz + 8, 1.6, '#facc15');
        m.sphere(20.5, hy + sway, hz + 1, 1.5, '#fef08a', { unlit: true });
      }
      break;
    }

    case 'GORGON': {
      // 3D Gorgon Sister with coiled serpent lower body & 6 writhing hair-snakes
      m.limb([-14, wag * 0.5, 2], [-5, -wag * 0.3, 4], 3.2, 5.2, '#15803d');
      m.limb([-5, -wag * 0.3, 4], [2, 0, 7], 5.2, 6.5, '#16a34a');
      m.box(0, 0, 14, 5.5, 7, 6.5, '#b45309', 2); // Bronze cuirass
      m.sphere(1, 0, 24, 7.8, '#4ade80');
      m.sphere(7, -2.8, 25, 1.8, '#fef08a', { unlit: true });
      m.sphere(7, 2.8, 25, 1.8, '#fef08a', { unlit: true });
      for (let k = 0; k < 6; k++) {
        const sa = -Math.PI * 0.72 + (k * Math.PI * 1.44) / 5 + Math.sin(phase + k * 1.2) * 0.16;
        const hx = Math.cos(sa) * 14;
        const hy = Math.sin(sa) * 14;
        const hz = 29 + Math.cos(phase + k) * 2.5;
        m.limb([0, 0, 27], [hx * 0.55, hy * 0.55, hz + 2], 1.9, 1.6, '#16a34a');
        m.limb([hx * 0.55, hy * 0.55, hz + 2], [hx, hy, hz], 1.6, 1.4, '#22c55e');
        m.sphere(hx, hy, hz, 2.4, '#a3e635');
      }
      break;
    }

    case 'MINOTAUR': {
      // 3D Labrys Minotaur: heavy bull-warrior torso, curved ivory horns, double-headed bronze axe
      for (const side of [-1, 1]) {
        m.limb([-1, side * 6, 7], [stride * side, side * 6.5, 0], 4.2, 3.2, '#450a0a');
        m.sphere(stride * side, side * 6.5, 0, 3.4, '#0a0a0c');
      }
      m.box(0, 0, 14, 9.5, 10, 7.5, '#7f1d1d', 2.4);
      m.sphere(2, 0, 23, 8.2, '#991b1b'); // Bull head
      m.limb([4, 0, 21.5], [12, 0, 20.5], 5.2, 3.8, '#450a0a'); // Snout
      m.sphere(13, 0, 18.5, 2.2, '#facc15'); // Nose ring
      for (const side of [-1, 1]) {
        m.limb([2, side * 6, 26], [6, side * 12, 29], 2.6, 1.8, '#fef3c7');
        m.cone(6, side * 12, 29, 13, side * 10, 34, 1.8, '#fef3c7');
      }
      // Labrys Double Axe held forward
      m.limb([3, 10, 15], [14, 9, 21], 1.8, 1.8, '#78350f');
      m.poly(
        [
          [11, 9, 16],
          [18, 9, 13],
          [18, 9, 28],
          [11, 9, 24],
        ],
        '#f59e0b',
        { doubleSided: true }
      );
      break;
    }

    case 'HARPY': {
      // 3D Storm Harpy: layered flapping crimson/gold wings, golden talons, hooked beak
      const wz = 8 + flap * 10;
      m.poly(
        [
          [-6, 0, 6],
          [-22, -7, wz * 0.4],
          [-20, 0, wz * 0.5],
          [-22, 7, wz * 0.4],
        ],
        '#881337',
        { doubleSided: true }
      );
      for (const side of [-1, 1]) {
        m.poly(
          [
            [3, side * 4, 8],
            [-6, side * 23, wz],
            [-16, side * 15, wz - 3],
            [-5, side * 4, 6],
          ],
          '#e11d48',
          { doubleSided: true }
        );
        m.poly(
          [
            [2, side * 4, 9],
            [-5, side * 16, wz + 1],
            [-11, side * 9, wz - 1],
          ],
          '#fb7185',
          { doubleSided: true }
        );
        m.limb([4, side * 4, 4], [10, side * 6, 0], 2.0, 1.5, '#facc15');
      }
      m.sphere(0, 0, 7, 8.8, '#e11d48');
      m.sphere(6, 0, 14, 6.2, '#fb7185');
      m.cone(9, 0, 13.5, 18, 0, 12, 3.0, '#facc15');
      m.sphere(9, -2.5, 15.5, 1.7, '#fef08a', { unlit: true });
      m.sphere(9, 2.5, 15.5, 1.7, '#fef08a', { unlit: true });
      break;
    }

    case 'SIREN': {
      // 3D Aegean Siren: shimmering cyan mermaid tail, pearl orb, sea-crest fins
      m.limb([-6, 0, 7], [-16, wag * 0.6, 5], 4.8, 2.8, '#0891b2');
      m.poly(
        [
          [-15, wag * 0.6, 5],
          [-24, wag * 0.8 - 8, 9],
          [-21, wag * 0.7, 5],
          [-24, wag * 0.8 + 8, 2],
        ],
        '#22d3ee',
        { doubleSided: true }
      );
      m.sphere(0, 0, 9, 8.2, '#06b6d4');
      m.sphere(3, 0, 17, 6.8, '#67e8f9');
      for (const side of [-1, 1]) {
        m.poly(
          [
            [1, side * 5, 15],
            [-6, side * 13, 19],
            [-5, side * 6, 10],
          ],
          '#a5f3fc',
          { doubleSided: true }
        );
      }
      m.sphere(13, 0, 12, 3.8, '#e0f2fe'); // Glowing pearl orb
      m.sphere(7, -2.4, 18, 1.6, '#fef08a', { unlit: true });
      m.sphere(7, 2.4, 18, 1.6, '#fef08a', { unlit: true });
      break;
    }

    case 'CENTAUR': {
      // 3D Arcadian Centaur: galloping 4-legged equine body + bronze archer torso & golden bow
      m.limb([-12, 0, 9], [-22, wag * 0.5, 7], 2.6, 1.6, '#451a03');
      for (const [lx, ly, off] of [
        [6, -5.5, stride],
        [6, 5.5, -stride],
        [-9, -5.5, -stride],
        [-9, 5.5, stride],
      ] as [number, number, number][]) {
        m.limb([lx, ly, 7], [lx + off * 1.1, ly * 1.15, 0], 2.5, 1.8, '#92400e');
      }
      m.sphere(-6, 0, 9, 7.8, '#a16207');
      m.sphere(3, 0, 9.5, 7.8, '#b45309');
      m.box(6, 0, 16, 4.8, 5.8, 5.5, '#d97706', 2); // Bronze cuirass
      m.sphere(7, 0, 25, 5.8, '#fde68a');
      m.cone(5, 0, 29, -2, 0, 34, 2.8, '#dc2626'); // Helm crest
      // Golden Bow held ahead
      m.limb([13, -7, 17], [16, 0, 17], 1.6, 1.8, '#facc15');
      m.limb([16, 0, 17], [13, 7, 17], 1.8, 1.6, '#facc15');
      m.limb([9, 0, 17], [21, 0, 17], 1.0, 1.0, '#fef08a', 1);
      break;
    }

    case 'SATYR': {
      // 3D Pan Satyr: furry goat legs, curved ram horns, golden panpipes
      for (const side of [-1, 1]) {
        m.limb([0, side * 4.5, 7], [stride * side, side * 5, 0], 2.8, 1.9, '#7c2d12');
      }
      m.sphere(0, 0, 11, 7.5, '#9a3412');
      m.sphere(1, 0, 19, 6.2, '#fde68a');
      for (const side of [-1, 1]) {
        m.limb([0, side * 4, 23], [-5, side * 9, 27], 2.0, 1.2, '#facc15');
        m.sphere(5, side * 2.3, 20, 1.5, '#0a0a0c', { outline: 0, unlit: true });
      }
      m.box(9, 0, 15, 2.2, 4.5, 2.8, '#fbbf24', 1.6); // Panpipes
      break;
    }

    case 'ARACHNE': {
      // 3D Weaver Arachne: glossy obsidian-violet abdomen + 8 articulated scuttling spider legs
      for (let k = 0; k < 4; k++) {
        const lx = -6 + k * 4.5;
        const wiggle = Math.sin(phase + k * 1.4) * 3;
        for (const side of [-1, 1]) {
          const midY = side * 12;
          const tipY = side * 19;
          const tipX = lx + (k - 1.5) * 2.5 + wiggle * side;
          m.limb([lx, side * 4, 6], [lx, midY, 13], 2.0, 1.6, '#7e22ce');
          m.limb([lx, midY, 13], [tipX, tipY, 0], 1.6, 1.1, '#c084fc');
        }
      }
      m.sphere(-7, 0, 9, 10.2, '#581c87');
      m.sphere(-7, 0, 17, 3.8, '#c084fc', { unlit: true });
      m.sphere(5, 0, 8, 6.8, '#7e22ce');
      for (const [ex, ey] of [
        [9, -2.8],
        [9, 2.8],
        [10.5, -1.2],
        [10.5, 1.2],
      ] as [number, number][]) {
        m.sphere(ex, ey, 10, 1.5, '#f0abfc', { unlit: true });
      }
      break;
    }

    case 'PEGASUS': {
      // 3D Winged Pegasus: pearlescent white stallion + sky-blue feathered wings + golden mane
      const wz = 14 + flap * 10;
      m.limb([-12, 0, 9], [-23, wag * 0.6, 12], 2.8, 1.6, '#38bdf8');
      for (const [lx, ly, off] of [
        [7, -5.5, stride],
        [7, 5.5, -stride],
        [-8, -5.5, -stride],
        [-8, 5.5, stride],
      ] as [number, number, number][]) {
        m.limb([lx, ly, 7], [lx + off, ly * 1.2, 0], 2.5, 1.7, '#e0f2fe');
      }
      for (const side of [-1, 1]) {
        m.poly(
          [
            [3, side * 4, 11],
            [-4, side * 24, wz],
            [-16, side * 18, wz - 3],
            [-6, side * 4, 9],
          ],
          '#bae6fd',
          { doubleSided: true }
        );
      }
      m.sphere(-5, 0, 9, 8.2, '#f8fafc');
      m.sphere(4, 0, 10, 8.4, '#ffffff');
      m.limb([6, 0, 12], [11, 0, 21], 4.5, 3.5, '#f8fafc');
      m.limb([11, 0, 21], [19, 0, 19], 3.8, 2.4, '#ffffff');
      m.cone(7, 0, 22, 1, 0, 27, 2.8, '#38bdf8');
      m.sphere(14, -2.4, 21.5, 1.6, '#38bdf8', { unlit: true });
      m.sphere(14, 2.4, 21.5, 1.6, '#38bdf8', { unlit: true });
      break;
    }

    case 'PHOENIX': {
      // 3D Immortal Phoenix: blazing flame wings, solar crest & 3 long tail plumes
      const wz = 13 + flap * 9;
      for (const ty of [-5, 0, 5]) {
        m.limb([-8, ty * 0.4, 8], [-25, ty + wag * 0.5, 12 + Math.abs(ty) * 0.4], 2.6, 1.0, ty === 0 ? '#facc15' : '#f97316');
      }
      for (const side of [-1, 1]) {
        m.poly(
          [
            [3, side * 4, 9],
            [-4, side * 24, wz],
            [-17, side * 16, wz - 3],
            [-6, side * 4, 7],
          ],
          '#f97316',
          { doubleSided: true }
        );
        m.poly(
          [
            [2, side * 4, 10],
            [-3, side * 16, wz + 1],
            [-10, side * 9, wz - 1],
          ],
          '#facc15',
          { doubleSided: true }
        );
      }
      m.sphere(0, 0, 9, 8.5, '#ef4444');
      m.sphere(9, 0, 15, 5.8, '#f97316');
      m.cone(8, 0, 18, 2, 0, 26, 2.6, '#fef08a');
      m.cone(12, 0, 14.5, 20, 0, 13, 2.6, '#facc15');
      break;
    }

    case 'CHIMERA': {
      // 3D Aeaea Chimera: lion body & head + raised horned goat head + serpent tail
      m.limb([-9, 0, 7], [-19, wag * 0.6, 14], 2.8, 2.0, '#22c55e');
      m.sphere(-20, wag * 0.6, 15, 3.8, '#4ade80'); // Serpent tail head
      for (const [lx, ly, off] of [
        [6, -6, stride],
        [6, 6, -stride],
        [-7, -6, -stride],
        [-7, 6, stride],
      ] as [number, number, number][]) {
        m.limb([lx, ly, 6], [lx + off, ly * 1.35, 0], 2.6, 1.9, '#c2410c');
      }
      m.sphere(-4, 0, 8, 8.8, '#ea580c');
      m.sphere(4, 0, 9, 9.2, '#c2410c');
      // Lion Head
      m.sphere(11, 0, 13, 7.6, '#f97316');
      m.sphere(13, 0, 12.5, 5.6, '#ea580c');
      // Back Goat Head + Horns
      m.limb([-1, -3, 14], [1, -5, 22], 3.0, 2.4, '#e2e8f0');
      m.sphere(2, -5, 23, 4.5, '#f8fafc');
      m.cone(1, -7, 25, -4, -10, 31, 1.6, '#facc15');
      m.cone(1, -3, 25, -4, 0, 31, 1.6, '#facc15');
      m.sphere(15, -2.5, 14.5, 1.6, '#fef08a', { unlit: true });
      m.sphere(15, 2.5, 14.5, 1.6, '#fef08a', { unlit: true });
      break;
    }

    case 'GRIFFIN': {
      // 3D Hyperborean Griffin: lion hindquarters + golden eagle forebody, beak & wings
      const wz = 14 + flap * 9;
      m.limb([-10, 0, 8], [-22, wag * 0.6, 11], 2.6, 1.4, '#b45309');
      for (const [lx, ly, off] of [
        [6, -6, stride],
        [6, 6, -stride],
        [-7, -6, -stride],
        [-7, 6, stride],
      ] as [number, number, number][]) {
        m.limb([lx, ly, 6], [lx + off, ly * 1.35, 0], 2.5, 1.8, '#d97706');
      }
      for (const side of [-1, 1]) {
        m.poly(
          [
            [2, side * 4, 11],
            [-5, side * 23, wz],
            [-16, side * 16, wz - 3],
            [-6, side * 4, 8],
          ],
          '#eab308',
          { doubleSided: true }
        );
      }
      m.sphere(-5, 0, 8, 8.2, '#b45309');
      m.sphere(4, 0, 10, 8.8, '#eab308');
      m.sphere(10, 0, 17, 6.5, '#fef08a');
      m.cone(13, 0, 16.5, 22, 0, 14.5, 3.0, '#f59e0b');
      m.sphere(12.5, -2.6, 18.5, 1.6, '#38bdf8', { unlit: true });
      m.sphere(12.5, 2.6, 18.5, 1.6, '#38bdf8', { unlit: true });
      break;
    }

    case 'SPHINX': {
      // 3D Theban Sphinx: regal purple-gold winged lion with pharaoh headdress & third-eye gem
      const wz = 14 + flap * 8;
      m.limb([-10, 0, 7], [-21, wag * 0.5, 10], 2.6, 1.4, '#facc15');
      for (const side of [-1, 1]) {
        m.poly(
          [
            [2, side * 4, 11],
            [-6, side * 22, wz],
            [-15, side * 15, wz - 3],
            [-6, side * 4, 8],
          ],
          '#e879f9',
          { doubleSided: true }
        );
      }
      m.sphere(-5, 0, 8, 8.5, '#7e22ce');
      m.sphere(4, 0, 10, 9.0, '#9333ea');
      m.box(8, 0, 19, 4.5, 8.5, 6.5, '#facc15', 2); // Nemes headdress
      m.sphere(10, 0, 20, 6.0, '#fde68a');
      m.sphere(13, 0, 24, 2.3, '#38bdf8', { unlit: true }); // Third eye gem
      break;
    }

    case 'MANTICORE': {
      // 3D Crimson Manticore: lion body, bat wings & arching scorpion stinger tail
      const wz = 13 + flap * 8;
      // Arched scorpion stinger tail
      m.limb([-8, 0, 8], [-15, 0, 18], 3.4, 2.8, '#be123c');
      m.limb([-15, 0, 18], [-8, 0, 28], 2.8, 2.0, '#e11d48');
      m.cone(-8, 0, 28, 3, 0, 31, 2.4, '#4ade80'); // Venom stinger
      for (const side of [-1, 1]) {
        m.poly(
          [
            [2, side * 4, 10],
            [-6, side * 21, wz],
            [-14, side * 14, wz - 3],
            [-5, side * 4, 7],
          ],
          '#9f1239',
          { doubleSided: true }
        );
      }
      m.sphere(-4, 0, 8, 8.5, '#be123c');
      m.sphere(5, 0, 9.5, 9.2, '#e11d48');
      m.sphere(11, 0, 14, 7.2, '#fb7185');
      m.sphere(14, -2.6, 15.5, 1.7, '#fef08a', { unlit: true });
      m.sphere(14, 2.6, 15.5, 1.7, '#fef08a', { unlit: true });
      break;
    }

    case 'SCYLLA': {
      // 3D Sea Scylla: central aquatic terror surrounded by 6 undulating sea-eel necks & snapping heads
      m.sphere(0, 0, 9, 10.5, '#0e7490');
      m.sphere(2, 0, 19, 7.2, '#22d3ee');
      m.sphere(6, -2.5, 20.5, 1.8, '#fef08a', { unlit: true });
      m.sphere(6, 2.5, 20.5, 1.8, '#fef08a', { unlit: true });
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI * 2 * k) / 6 + Math.sin(phase * 0.7 + k) * 0.2;
        const r1 = 10;
        const r2 = 18;
        const hz = 10 + Math.sin(phase + k * 1.5) * 4;
        m.limb(
          [Math.cos(a) * r1, Math.sin(a) * r1, 5],
          [Math.cos(a) * r2, Math.sin(a) * r2, hz],
          2.6,
          1.8,
          '#06b6d4'
        );
        m.sphere(Math.cos(a) * r2, Math.sin(a) * r2, hz, 3.6, '#67e8f9');
      }
      break;
    }

    case 'NEMEAN_LION': {
      // 3D Nemean Lion: massive golden lion with radial 3D spiky mane & armored paws
      m.limb([-10, 0, 8], [-22, wag * 0.6, 11], 2.8, 1.6, '#d97706');
      for (const [lx, ly, off] of [
        [7, -7, stride],
        [7, 7, -stride],
        [-7, -7, -stride],
        [-7, 7, stride],
      ] as [number, number, number][]) {
        m.limb([lx, ly, 6], [lx + off, ly * 1.4, 0], 3.2, 2.5, '#f59e0b');
        m.sphere(lx + off, ly * 1.4, 0, 2.8, '#fef08a');
      }
      m.sphere(-4, 0, 9, 9.5, '#d97706');
      m.sphere(4, 0, 10.5, 10.5, '#f59e0b');
      // 3D Spiky Golden Mane Crown
      for (let k = 0; k < 8; k++) {
        const a = (Math.PI * 2 * k) / 8;
        m.cone(7, Math.sin(a) * 6, 14 + Math.cos(a) * 6, 3, Math.sin(a) * 12, 16 + Math.cos(a) * 12, 3.2, '#facc15');
      }
      m.sphere(11, 0, 14, 7.6, '#fbbf24');
      m.sphere(15, -2.8, 15.5, 1.8, '#fef9c3', { unlit: true });
      m.sphere(15, 2.8, 15.5, 1.8, '#fef9c3', { unlit: true });
      break;
    }

    case 'COLCHIAN_DRAGON': {
      // 3D Colchian Dragon: long emerald-gold serpent dragon with dorsal plates & wings
      const wz = 14 + flap * 9;
      m.limb([-10, 0, 7], [-24, wag * 0.8, 10], 4.2, 1.8, '#047857');
      for (const side of [-1, 1]) {
        m.poly(
          [
            [3, side * 5, 11],
            [-5, side * 24, wz],
            [-17, side * 17, wz - 3],
            [-7, side * 4, 8],
          ],
          '#34d399',
          { doubleSided: true }
        );
      }
      m.sphere(-6, 0, 8, 8.8, '#059669');
      m.sphere(3, 0, 9.5, 9.8, '#10b981');
      for (const sx of [-7, -1, 5]) {
        m.cone(sx, 0, 15, sx - 2, 0, 22, 2.5, '#facc15');
      }
      m.limb([8, 0, 13], [19, 0, 12.5], 5.6, 3.4, '#10b981');
      m.cone(8, -4, 17, 1, -8, 25, 2.0, '#facc15');
      m.cone(8, 4, 17, 1, 8, 25, 2.0, '#facc15');
      m.sphere(14, -2.8, 15, 1.8, '#fef08a', { unlit: true });
      m.sphere(14, 2.8, 15, 1.8, '#fef08a', { unlit: true });
      break;
    }

    case 'TALOS': {
      // 3D Bronze Talos: true 3D geometric automaton torso, head, piston arms & glowing furnace core
      for (const side of [-1, 1]) {
        m.box(stride * side, side * 6.5, 4, 3.6, 3.2, 4, '#92400e', 2);
        const armFwd = side * stride * 0.85;
        m.box(2 + armFwd, side * 13.5, 13, 4.2, 3.6, 5.2, '#b45309', 2);
      }
      m.box(0, 0, 13, 9.5, 10, 7.5, '#b45309', 2.4); // 3D Bronze Torso
      m.sphere(9.5, 0, 13, 4.4, '#f97316', { unlit: true }); // Molten furnace core
      m.box(1, 0, 24, 6.2, 6.2, 5.2, '#d97706', 2.2); // 3D Automaton Head
      m.sphere(7.2, -2.5, 24.5, 1.8, '#fef08a', { unlit: true });
      m.sphere(7.2, 2.5, 24.5, 1.8, '#fef08a', { unlit: true });
      break;
    }

    case 'SPIRIT_ZEUS': {
      // 3D Spirit of Zeus: storm-cloud pedestal, royal sky-blue chiton, silver beard, lightning crown & master bolt
      m.sphere(-3, -6, 1.5, 5.5, '#cbd5e1', { outline: 1.8 });
      m.sphere(-3, 6, 1.5, 5.5, '#e2e8f0', { outline: 1.8 });
      m.sphere(3, 0, 1.0, 6.2, '#f8fafc', { outline: 1.8 });
      // Ethereal torso & sky-gold mantle
      m.cone(0, 0, 1, 0, 0, 15, 8.2, '#1d4ed8');
      m.sphere(0, 0, 12.5, 8.8, '#2563eb');
      m.sphere(6.5, 0, 13, 3.0, '#fde047', { unlit: true });
      for (const side of [-1, 1]) {
        m.sphere(0, side * 9.5, 14.5, 4.2, '#facc15');
      }
      // Head, flowing white beard & spiked thunder crown
      m.sphere(1, 0, 22, 6.6, '#fef08a');
      m.cone(4, 0, 20, 6.5, 0, 12.5, 4.8, '#f8fafc');
      for (let k = -2; k <= 2; k++) {
        const ky = k * 2.6;
        m.cone(1, ky, 26.5, 2.5, ky * 1.25, 33 - Math.abs(k) * 1.2, 1.8, '#fde047', 1.6);
      }
      m.sphere(6.8, -2.1, 22.8, 1.5, '#38bdf8', { unlit: true });
      m.sphere(6.8, 2.1, 22.8, 1.5, '#38bdf8', { unlit: true });
      // Raised Master Thunderbolt
      const thrust = charging ? 7 : Math.sin(phase) * 2;
      m.limb([2, 10, 13], [9 + thrust * 0.4, 12, 17], 2.5, 2.0, '#93c5fd');
      m.cone(9 + thrust * 0.4, 12, 17, 17 + thrust, 11, 24, 2.6, '#fde047', 1.6);
      m.cone(17 + thrust, 11, 24, 24 + thrust, 12, 19, 2.2, '#ffffff', 1.6);
      break;
    }

    case 'SPIRIT_POSEIDON': {
      // 3D Spirit of Poseidon: swirling sea-foam vortex, teal sea-king armor, coral crown & golden Trident
      m.sphere(0, 0, 1.5, 8.5, '#0891b2', { outline: 1.8 });
      m.sphere(-4, 5, 2.5, 4.8, '#67e8f9', { outline: 1.6 });
      m.sphere(-4, -5, 2.5, 4.8, '#67e8f9', { outline: 1.6 });
      m.cone(0, 0, 2, 0, 0, 15, 8.0, '#0e7490');
      m.sphere(0, 0, 12.5, 8.6, '#06b6d4');
      for (const side of [-1, 1]) {
        m.poly(
          [[0, side * 7, 15], [-4, side * 14, 19], [-2, side * 9, 10]],
          '#22d3ee',
          { doubleSided: true }
        );
      }
      // Sea-King Head, Aqua Beard & Coral-Gold Crown
      m.sphere(1, 0, 22, 6.5, '#a5f3fc');
      m.cone(4.5, 0, 20, 6.8, 0, 12.8, 4.8, '#164e63');
      for (const side of [-1, 0, 1]) {
        m.cone(1, side * 3.5, 26.5, 1.5, side * 5.2, 32.5, 1.8, '#facc15');
      }
      m.sphere(6.6, -2.0, 22.6, 1.5, '#fef08a', { unlit: true });
      m.sphere(6.6, 2.0, 22.6, 1.5, '#fef08a', { unlit: true });
      // Golden Trident
      const poke = charging ? 6 : Math.sin(phase) * 2;
      m.limb([1, 10, 12], [11 + poke, 10, 15], 2.4, 2.0, '#a5f3fc');
      m.limb([-2 + poke, 10, 5], [20 + poke, 10, 23], 1.8, 1.8, '#facc15');
      m.cone(20 + poke, 10, 23, 28 + poke, 10, 28, 1.9, '#67e8f9', 1.6);
      m.cone(19 + poke, 7, 22, 26 + poke, 6, 26, 1.5, '#facc15');
      m.cone(19 + poke, 13, 22, 26 + poke, 14, 26, 1.5, '#facc15');
      break;
    }

    case 'SPIRIT_ARES': {
      // 3D Spirit of Ares: crimson warfire aura, spiked bronze cuirass, Spartan plumed helm & blazing twin warblade
      m.sphere(0, 0, 1.5, 8.2, '#991b1b', { outline: 1.8 });
      m.cone(0, 0, 2, 0, 0, 15, 8.6, '#b91c1c');
      m.sphere(0, 0, 12.8, 9.2, '#dc2626');
      for (const side of [-1, 1]) {
        m.sphere(0, side * 10, 14.5, 4.8, '#d97706');
        m.cone(0, side * 11, 16, -2, side * 15, 21, 2.0, '#fbbf24');
      }
      // Corinthian War Helm with towering crimson horsehair crest
      m.sphere(1, 0, 22.2, 7.0, '#d97706');
      m.poly(
        [[-8, -1.6, 26], [4, -1.5, 31], [8, 0, 27], [4, 1.5, 31], [-8, 1.6, 26]],
        '#ef4444',
        { doubleSided: true }
      );
      m.sphere(7.2, -2.2, 22.4, 1.6, '#fef08a', { unlit: true });
      m.sphere(7.2, 2.2, 22.4, 1.6, '#fef08a', { unlit: true });
      // Blazing War Greatsword
      const swing = charging ? 7 : Math.sin(phase * 1.2) * 3;
      m.limb([2, 10, 12], [11 + swing * 0.4, 11, 14], 2.6, 2.1, '#f87171');
      m.cone(11 + swing * 0.4, 11, 14, 25 + swing, 10, 22, 3.0, '#fbbf24', 1.8);
      break;
    }

    case 'SPIRIT_ATHENA': {
      // 3D Spirit of Athena: ivory-gold wisdom aura, owl-crested golden helm, spear & radiant Aegis shield
      m.sphere(0, 0, 1.5, 8.0, '#fef08a', { outline: 1.8 });
      m.cone(0, 0, 2, 0, 0, 15, 8.0, '#f8fafc');
      m.sphere(0, 0, 12.5, 8.4, '#e0f2fe');
      m.sphere(6.5, 0, 12.5, 3.0, '#facc15', { unlit: true });
      for (const side of [-1, 1]) {
        m.sphere(0, side * 9.2, 14.2, 4.0, '#facc15');
      }
      // Golden Owl-Winged Helm
      m.sphere(1, 0, 22, 6.5, '#facc15');
      m.sphere(4.5, 0, 21.5, 4.6, '#fef3c7');
      m.poly([[-1, -6, 24], [-7, -11, 29], [2, -5, 27]], '#38bdf8', { doubleSided: true });
      m.poly([[-1, 6, 24], [-7, 11, 29], [2, 5, 27]], '#38bdf8', { doubleSided: true });
      m.sphere(7.2, -2.0, 22.2, 1.5, '#38bdf8', { unlit: true });
      m.sphere(7.2, 2.0, 22.2, 1.5, '#38bdf8', { unlit: true });
      // Left-hand Aegis Shield + Right-hand Golden Spear
      m.sphere(9, -11, 13, 6.2, '#facc15');
      m.sphere(11.5, -11, 13, 3.0, '#38bdf8', { unlit: true });
      const jThrust = charging ? 6 : 0;
      m.limb([-3 + jThrust, 10, 6], [19 + jThrust, 10, 21], 1.8, 1.7, '#f8fafc');
      m.cone(19 + jThrust, 10, 21, 27 + jThrust, 10, 26, 2.6, '#38bdf8', 1.6);
      break;
    }

    case 'SPIRIT_APOLLO': {
      // 3D Spirit of Apollo: blazing sun-halo behind head, golden-ivory radiant robe & solar bow
      m.sphere(0, 0, 1.5, 8.2, '#f59e0b', { outline: 1.8 });
      m.cone(0, 0, 2, 0, 0, 15, 7.8, '#fef08a');
      m.sphere(0, 0, 12.5, 8.5, '#fbbf24');
      // Blazing 8-Ray Sun Halo behind shoulders
      for (let k = 0; k < 8; k++) {
        const ra = time * 1.8 + (Math.PI * 2 * k) / 8;
        m.cone(
          -5,
          Math.cos(ra) * 6,
          20 + Math.sin(ra) * 6,
          -6,
          Math.cos(ra) * 14,
          20 + Math.sin(ra) * 14,
          1.9,
          '#fde047',
          1.5
        );
      }
      // Golden Laurel Head
      m.sphere(1, 0, 22, 6.4, '#fef3c7');
      m.sphere(6.5, -2.0, 22.5, 1.5, '#f59e0b', { unlit: true });
      m.sphere(6.5, 2.0, 22.5, 1.5, '#f59e0b', { unlit: true });
      // Radiant Golden Bow & Drawn Solar Arrow
      m.limb([9, -9, 13], [14, 0, 15], 1.8, 2.0, '#facc15');
      m.limb([14, 0, 15], [9, 9, 13], 2.0, 1.8, '#facc15');
      m.limb([9, 0, 14], [24, 0, 15.5], 1.5, 1.5, '#ffffff', 1.2);
      m.cone(22, 0, 15.5, 28, 0, 16, 2.2, '#fde047', 1.5);
      break;
    }

    case 'SPIRIT_HADES': {
      // 3D Spirit of Hades: spectral soulfire base, obsidian-amethyst cloak, iron spike crown & Bident
      m.sphere(0, 0, 1.5, 8.8, '#6b21a8', { outline: 1.8 });
      m.sphere(-3, 5, 2.5, 4.4, '#c084fc', { outline: 1.5 });
      m.sphere(-3, -5, 2.5, 4.4, '#c084fc', { outline: 1.5 });
      m.cone(0, 0, 2, 0, 0, 15.5, 8.6, '#1e1b4b');
      m.sphere(0, 0, 12.8, 8.8, '#4c1d95');
      m.sphere(6.5, 0, 12.8, 2.8, '#e879f9', { unlit: true });
      for (const side of [-1, 1]) {
        m.poly([[-1, side * 6, 15], [-6, side * 13, 19], [-4, side * 9, 9]], '#7e22ce', { doubleSided: true });
      }
      // Shadow-Skull Visage & Spiked Iron Crown
      m.sphere(1, 0, 22.2, 6.6, '#312e81');
      m.sphere(4.8, 0, 21.8, 4.4, '#e2e8f0');
      for (let k = -2; k <= 2; k++) {
        m.cone(0.5, k * 2.5, 26.5, 0.5, k * 3.1, 32.5 - Math.abs(k), 1.6, '#0f172a');
      }
      m.sphere(7.2, -2.0, 22.5, 1.6, '#f0abfc', { unlit: true });
      m.sphere(7.2, 2.0, 22.5, 1.6, '#f0abfc', { unlit: true });
      // Underworld Twin-Pronged Bident
      const bThrust = charging ? 6 : Math.sin(phase) * 2;
      m.limb([1, 10, 12], [11 + bThrust, 10, 15], 2.4, 2.0, '#7e22ce');
      m.limb([-2 + bThrust, 10, 5], [18 + bThrust, 10, 21], 1.8, 1.8, '#312e81');
      m.cone(18 + bThrust, 8.2, 20, 27 + bThrust, 7.5, 25.5, 2.0, '#c084fc', 1.6);
      m.cone(18 + bThrust, 11.8, 20, 27 + bThrust, 12.5, 25.5, 2.0, '#c084fc', 1.6);
      break;
    }
  }

  m.render(ctx);
  ctx.restore();
}

export function drawKeteaRiftFloor(
  ctx: CanvasRenderingContext2D,
  k: KeteaEruption,
  time: number
): void {
  if (k.elapsed < 0) return;
  const t = clamp(k.elapsed / Math.max(0.001, k.duration), 0, 1);
  const openPhase =
    t < 0.16
      ? 1 - Math.pow(1 - t / 0.16, 2)
      : t > 0.8
        ? Math.max(0, 1 - (t - 0.8) / 0.2)
        : 1;
  if (openPhase <= 0.02) return;

  const rx = k.radius * (0.35 + 0.68 * openPhase);
  const ry = rx * 0.54;

  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.globalAlpha = Math.min(1, openPhase * 1.15);

  // Cracked earth rim shadow + abyssal sea chasm interior
  ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
  ctx.beginPath();
  ctx.ellipse(0, 4, rx * 1.12, ry * 1.12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#041224';
  ctx.strokeStyle = '#0a0a0c';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, 2, rx * 0.94, ry * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Deep teal inner vortex glow
  ctx.fillStyle = 'rgba(14, 116, 144, 0.52)';
  ctx.beginPath();
  ctx.ellipse(0, 2, rx * 0.72, ry * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();

  // Batched radiating ground cracks (2 passes instead of 16 separate stroke calls)
  const crackCount = 6;
  const seedOff = (k.id % 5) * 0.27;
  ctx.beginPath();
  for (let i = 0; i < crackCount; i++) {
    const baseA = (Math.PI * 2 * i) / crackCount + seedOff;
    const midA = baseA + (i % 2 === 0 ? 0.14 : -0.14);
    ctx.moveTo(Math.cos(baseA) * rx * 0.78, Math.sin(baseA) * ry * 0.78);
    ctx.lineTo(Math.cos(midA) * rx * 1.06, Math.sin(midA) * ry * 1.06);
    ctx.lineTo(Math.cos(baseA) * rx * 1.28, Math.sin(baseA) * ry * 1.28);
  }
  ctx.strokeStyle = '#0a0a0c';
  ctx.lineWidth = 4.6;
  ctx.stroke();
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 2.1;
  ctx.stroke();

  // Swirling whirlpool currents inside chasm
  ctx.lineCap = 'round';
  ctx.lineWidth = 2.4;
  const a0 = time * 4.4 + k.id;
  ctx.strokeStyle = '#67e8f9';
  ctx.beginPath();
  ctx.ellipse(0, 2, Math.max(4, rx * 0.74), Math.max(2, ry * 0.72), 0, a0, a0 + Math.PI * 0.85);
  ctx.stroke();

  ctx.strokeStyle = '#a78bfa';
  ctx.beginPath();
  ctx.ellipse(0, 2, Math.max(3, rx * 0.5), Math.max(2, ry * 0.48), 0, a0 + 2.4, a0 + 2.4 + Math.PI * 0.85);
  ctx.stroke();

  ctx.restore();
}

export function drawKeteaEruption3d(
  ctx: CanvasRenderingContext2D,
  k: KeteaEruption,
  time: number
): void {
  if (k.elapsed < 0) return;
  const t = clamp(k.elapsed / Math.max(0.001, k.duration), 0, 1);
  const chompT = clamp(k.chompTime / Math.max(0.001, k.duration), 0.25, 0.65);

  let emerge = 0;
  if (t >= 0.14 && t < 0.31) {
    const p = (t - 0.14) / 0.17;
    emerge = Math.sin(p * Math.PI * 0.5) * (1 + 0.08 * Math.sin(p * Math.PI));
  } else if (t >= 0.31 && t < 0.73) {
    emerge = 1;
  } else if (t >= 0.73) {
    const p = (t - 0.73) / 0.27;
    emerge = Math.max(0, 1 - p * p);
  }

  if (emerge <= 0.02) return;

  let jawOpen = 0;
  if (t >= 0.14 && t < chompT - 0.05) {
    const p = (t - 0.14) / Math.max(0.01, chompT - 0.05 - 0.14);
    jawOpen = 0.25 + 0.75 * Math.sin(clamp(p, 0, 1) * Math.PI * 0.5);
  } else if (t >= chompT - 0.05 && t < chompT) {
    const p = (t - (chompT - 0.05)) / 0.05;
    jawOpen = 1 - clamp(p, 0, 1);
  } else if (t >= chompT && t < 0.65) {
    jawOpen = 0.02 + 0.06 * Math.max(0, Math.sin((t - chompT) * 48));
  }

  const lungeX =
    t >= chompT - 0.06 && t < chompT + 0.16
      ? Math.sin(((t - (chompT - 0.06)) / 0.22) * Math.PI) * 5.2
      : 0;
  const scale = k.radius / 38;
  const riseZ = 22.5 * emerge;
  const finFlutter = Math.sin(time * 16 + k.id) * 2.4;

  ctx.save();
  ctx.translate(k.x, k.y);

  const m = new MeshBuilder3D(k.yaw, scale, 0, {
    outlineScale: 1.05,
    loFactor: 0.55,
  });

  // Armored Sea-Monster Neck Column rising vertically out of the ground pit (2 tapered limbs + crest spines)
  const n0: Vec3 = [-3, 0, 1];
  const n1: Vec3 = [0, 0, riseZ * 0.5];
  const jawPivot: Vec3 = [3.5 + lungeX, 0, riseZ];

  m.limb(n0, n1, 12.2, 10.0, '#0f172a', 2.4);
  m.limb(n1, jawPivot, 10.0, 8.6, '#0e7490', 2.3);

  // Bioluminescent gill orbs along neck flanks
  for (const side of [-1, 1]) {
    m.sphere(0.5, side * 8.4, riseZ * 0.45, 2.2, '#22d3ee', {
      outline: 1.4,
      unlit: true,
    });
  }

  // Sweeping Sea-Dragon Cheek / Pectoral Fins (1 crisp poly per side)
  for (const side of [-1, 1]) {
    const fz = riseZ * 0.6;
    m.poly(
      [
        [1, side * 6.2, fz + 2],
        [-7, side * 19.5, fz + 7 + finFlutter],
        [-13, side * 15.0, fz - 2 + finFlutter * 0.6],
        [-4, side * 5.8, fz - 5],
      ],
      '#0891b2',
      { doubleSided: true, outline: 2.1 }
    );
  }

  // Dorsal Sea-Serpent Crest Spines (single crisp 3D triangles instead of 5-poly cones)
  for (let i = 0; i < 3; i++) {
    const f = 0.26 + i * 0.28;
    const bx = -4.2 + f * (4.8 + lungeX * 0.5);
    const bz = riseZ * f + 1.5;
    m.poly(
      [
        [bx + 2.2, 0, bz - 1.5],
        [bx - 2.2, 0, bz + 2.6],
        [bx - 9.8, 0, bz + 5.6],
      ],
      i % 2 === 0 ? '#22d3ee' : '#818cf8',
      { doubleSided: true, outline: 1.8 }
    );
  }

  const upCos = Math.cos(0.08 + jawOpen * 0.66);
  const upSin = Math.sin(0.08 + jawOpen * 0.66);
  const loCos = Math.cos(-0.05 - jawOpen * 0.74);
  const loSin = Math.sin(-0.05 - jawOpen * 0.74);
  const jpx = jawPivot[0];
  const jpz = jawPivot[2];

  // --- UPPER JAW & SKULL ---
  const uHeadCenter: Vec3 = [jpx + 4.5 * upCos - 3.8 * upSin, 0, jpz + 4.5 * upSin + 3.8 * upCos];
  const uSnoutMid: Vec3 = [jpx + 11.5 * upCos - 2.8 * upSin, 0, jpz + 11.5 * upSin + 2.8 * upCos];
  const uSnoutTip: Vec3 = [jpx + 18.5 * upCos - 1.8 * upSin, 0, jpz + 18.5 * upSin + 1.8 * upCos];

  m.sphere(uHeadCenter[0], 0, uHeadCenter[2], 8.6, '#0e7490', { outline: 2.4 });
  m.limb(uHeadCenter, uSnoutMid, 7.6, 5.6, '#155e75', 2.3);
  m.limb(uSnoutMid, uSnoutTip, 5.6, 3.6, '#0891b2', 2.2);

  // Crown crest & hooked nasal horn (single-poly fins)
  m.poly(
    [
      [jpx + 2 * upCos - 7 * upSin, 0, jpz + 2 * upSin + 7 * upCos],
      [jpx + 6 * upCos - 6 * upSin, 0, jpz + 6 * upSin + 6 * upCos],
      [jpx - 5.5 * upCos - 14.5 * upSin, 0, jpz - 5.5 * upSin + 14.5 * upCos],
    ],
    '#38bdf8',
    { doubleSided: true, outline: 1.9 }
  );
  m.poly(
    [
      [jpx + 15.5 * upCos - 3 * upSin, 0, jpz + 15.5 * upSin + 3 * upCos],
      [jpx + 18.5 * upCos - 2.2 * upSin, 0, jpz + 18.5 * upSin + 2.2 * upCos],
      [jpx + 22.8 * upCos - 7.4 * upSin, 0, jpz + 22.8 * upSin + 7.4 * upCos],
    ],
    '#a5f3fc',
    { doubleSided: true, outline: 1.8 }
  );

  // Heavy dark brow plates & piercing bioluminescent eyes
  for (const side of [-1, 1]) {
    m.sphere(
      jpx + 5.5 * upCos - 6.2 * upSin,
      side * 5.2,
      jpz + 5.5 * upSin + 6.2 * upCos,
      3.3,
      '#0f172a',
      { outline: 1.8 }
    );
    m.sphere(
      jpx + 7.8 * upCos - 4.4 * upSin,
      side * 5.8,
      jpz + 7.8 * upSin + 4.4 * upCos,
      2.3,
      '#22d3ee',
      { outline: 1.4, unlit: true }
    );
    m.sphere(
      jpx + 8.4 * upCos - 4.6 * upSin,
      side * 6.0,
      jpz + 8.4 * upSin + 4.6 * upCos,
      1.2,
      '#fef08a',
      { outline: 0, unlit: true }
    );
  }

  // Glowing Abyssal Gullet when jaws are open
  if (jawOpen > 0.16) {
    const midAngle = (0.08 + jawOpen * 0.66 + (-0.06 - jawOpen * 0.72)) * 0.5;
    const mc = Math.cos(midAngle);
    const ms = Math.sin(midAngle);
    m.sphere(jpx + 3.5 * mc - 0.2 * ms, 0, jpz + 3.5 * ms + 0.2 * mc, 4.6 * jawOpen + 1.8, '#7c3aed', {
      outline: 1.6,
      unlit: true,
    });
  }

  // Upper Ivory Fangs (crisp single-poly triangular teeth)
  const uFangsX = [8.2, 12.6, 16.8];
  const uFangsY = [4.4, 3.6, 2.3];
  const uFangsLen = [4.5, 5.0, 5.7];
  for (let i = 0; i < 3; i++) {
    const fx = uFangsX[i];
    const fy = uFangsY[i];
    const fl = uFangsLen[i];
    for (const side of [-1, 1]) {
      m.poly(
        [
          [jpx + (fx - 1.3) * upCos - 0.5 * upSin, side * fy, jpz + (fx - 1.3) * upSin + 0.5 * upCos],
          [jpx + (fx + 1.3) * upCos - 0.5 * upSin, side * fy, jpz + (fx + 1.3) * upSin + 0.5 * upCos],
          [jpx + (fx + 0.9) * upCos + fl * upSin, side * (fy * 0.94), jpz + (fx + 0.9) * upSin - fl * upCos],
        ],
        '#fef9c3',
        { doubleSided: true, outline: 1.5, unlit: true }
      );
    }
  }

  // --- HINGED LOWER JAW ---
  const lBase: Vec3 = [jpx + 1.5 * loCos + 1.8 * loSin, 0, jpz + 1.5 * loSin - 1.8 * loCos];
  const lMid: Vec3 = [jpx + 10.0 * loCos + 2.2 * loSin, 0, jpz + 10.0 * loSin - 2.2 * loCos];
  const lTip: Vec3 = [jpx + 17.2 * loCos + 1.4 * loSin, 0, jpz + 17.2 * loSin - 1.4 * loCos];

  m.limb(lBase, lMid, 7.2, 5.2, '#0f172a', 2.3);
  m.limb(lMid, lTip, 5.2, 3.2, '#0e7490', 2.2);
  m.poly(
    [
      [jpx + 13.5 * loCos + 2 * loSin, 0, jpz + 13.5 * loSin - 2 * loCos],
      [jpx + 16.5 * loCos + 1.6 * loSin, 0, jpz + 16.5 * loSin - 1.6 * loCos],
      [jpx + 15.5 * loCos + 7.2 * loSin, 0, jpz + 15.5 * loSin - 7.2 * loCos],
    ],
    '#38bdf8',
    { doubleSided: true, outline: 1.7 }
  );

  // Lower Ivory Fangs (crisp single-poly triangular teeth)
  const lFangsX = [6.8, 11.2, 15.6];
  const lFangsY = [3.9, 3.1, 1.9];
  const lFangsLen = [4.2, 4.7, 5.4];
  for (let i = 0; i < 3; i++) {
    const fx = lFangsX[i];
    const fy = lFangsY[i];
    const fl = lFangsLen[i];
    for (const side of [-1, 1]) {
      m.poly(
        [
          [jpx + (fx - 1.2) * loCos + 0.3 * loSin, side * fy, jpz + (fx - 1.2) * loSin - 0.3 * loCos],
          [jpx + (fx + 1.2) * loCos + 0.3 * loSin, side * fy, jpz + (fx + 1.2) * loSin - 0.3 * loCos],
          [jpx + (fx + 0.6) * loCos - fl * loSin, side * (fy * 0.95), jpz + (fx + 0.6) * loSin + fl * loCos],
        ],
        '#ffffff',
        { doubleSided: true, outline: 1.5, unlit: true }
      );
    }
  }

  m.render(ctx);

  // Front-lip foaming water breach collar
  const collarR = k.radius * 0.62 * (0.5 + 0.5 * emerge);
  ctx.globalAlpha = Math.min(0.9, emerge * 1.15);
  ctx.strokeStyle = '#0a0a0c';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 4; i++) {
    const a = 0.25 + (i / 3) * (Math.PI - 0.5);
    const fx = Math.cos(a) * collarR;
    const fy = Math.sin(a) * collarR * 0.52 + 4;
    const fr = (5.5 + (i % 2) * 3.0) * (0.6 + 0.4 * emerge) * (scale * 0.4);
    ctx.fillStyle = i % 2 === 0 ? '#e0f2fe' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(fx, fy - Math.abs(Math.sin(time * 12 + i)) * 2.5, Math.max(2, fr), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Crisp comic bite snap flash when jaws slam shut!
  if (t >= chompT && t < chompT + 0.14) {
    const fAlpha = 1 - (t - chompT) / 0.14;
    const mouthScreen = m.projectLocal([jpx + 11, 0, jpz]);
    ctx.globalAlpha = fAlpha;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.ellipse(mouthScreen.sx, mouthScreen.sy, 25 * fAlpha + 10, 12 * fAlpha + 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawGiantSwordFloor(
  ctx: CanvasRenderingContext2D,
  c: GiantSwordChop
): void {
  const t = clamp(c.elapsed / Math.max(0.001, c.duration), 0, 1);
  const chopT = clamp(c.chopTime / Math.max(0.001, c.duration), 0.12, 0.5);
  const cosA = Math.cos(c.angle);
  const sinA = Math.sin(c.angle);
  const endX = c.hiltX + cosA * c.reach;
  const endY = c.hiltY + sinA * c.reach;

  ctx.save();
  ctx.lineCap = 'round';

  if (t < chopT) {
    // Golden targeting cleave zone telegraph in front of Achilles
    const warn = clamp(t / chopT, 0, 1);
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);
    ctx.globalAlpha = 0.22 + warn * 0.34;
    ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, c.reach * 0.52, c.width * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5 + warn * 2.5;
    ctx.beginPath();
    ctx.moveTo(-c.reach * 0.42, 0);
    ctx.lineTo(c.reach * 0.46, 0);
    ctx.stroke();
  } else {
    // Post-impact glowing golden earth fissure scar along the chop path
    const fade = clamp(1 - (t - chopT) / Math.max(0.05, 1 - chopT), 0, 1);
    ctx.globalAlpha = fade * 0.92;
    ctx.strokeStyle = '#0a0a0c';
    ctx.lineWidth = 14 * (0.55 + 0.45 * fade);
    ctx.beginPath();
    ctx.moveTo(c.hiltX + cosA * 18, c.hiltY + sinA * 18);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    ctx.strokeStyle = c.rank >= 2 ? '#fb923c' : '#facc15';
    ctx.lineWidth = 8 * (0.55 + 0.45 * fade);
    ctx.stroke();

    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 3.2 * (0.55 + 0.45 * fade);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawGiantSwordChop3d(
  ctx: CanvasRenderingContext2D,
  c: GiantSwordChop
): void {
  const t = clamp(c.elapsed / Math.max(0.001, c.duration), 0, 1);
  const chopT = clamp(c.chopTime / Math.max(0.001, c.duration), 0.12, 0.5);

  let alpha = 1;
  if (t < 0.06) alpha = t / 0.06;
  else if (t > 0.72) alpha = Math.max(0, 1 - (t - 0.72) / 0.28);
  if (alpha <= 0.02) return;

  let pitch: number;
  let pivotZ: number;
  if (t < chopT - 0.085) {
    const p = t / Math.max(0.01, chopT - 0.085);
    pitch = 1.52 + Math.sin(p * Math.PI * 0.5) * 0.36;
    pivotZ = 14 - p * 5;
  } else if (t < chopT) {
    const p = (t - (chopT - 0.085)) / 0.085;
    const ease = p * p;
    pitch = 1.88 - ease * 1.78;
    pivotZ = 9 - ease * 3.5;
  } else {
    const shudder = t < chopT + 0.12 ? Math.sin((t - chopT) * 95) * 0.035 * (1 - (t - chopT) / 0.12) : 0;
    pitch = 0.1 + shudder;
    pivotZ = 5.5;
  }

  const scale = c.reach / 46;
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);

  const pt = (s: number, ly: number, th: number): Vec3 => [
    s * cp - th * sp,
    ly,
    pivotZ + s * sp + th * cp,
  ];

  ctx.save();
  ctx.translate(c.hiltX, c.hiltY);
  ctx.globalAlpha = alpha;

  const m = new MeshBuilder3D(c.angle, scale, 0, {
    outlineScale: 1.12,
    loFactor: 0.62,
  });

  // Sweeping golden slash trail arc during the violent chop downswing
  if (t >= chopT - 0.095 && t < chopT + 0.11) {
    const trailFade = t < chopT ? 1 : 1 - (t - chopT) / 0.11;
    const steps = 6;
    const startPitch = 1.86;
    const endPitch = Math.max(0.1, pitch);
    const outerPts: { sx: number; sy: number }[] = [];
    const innerPts: { sx: number; sy: number }[] = [];
    for (let i = 0; i <= steps; i++) {
      const a = startPitch + ((endPitch - startPitch) * i) / steps;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const pz = 5.5 + (a / 1.88) * 3.5;
      outerPts.push(m.projectLocal([44 * ca, 0, pz + 44 * sa]));
      innerPts.push(m.projectLocal([24 * ca, 0, pz + 24 * sa]));
    }
    ctx.save();
    ctx.globalAlpha = alpha * trailFade * 0.78;
    ctx.fillStyle = c.rank >= 2 ? '#fb923c' : '#facc15';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(outerPts[0].sx, outerPts[0].sy);
    for (let i = 1; i <= steps; i++) ctx.lineTo(outerPts[i].sx, outerPts[i].sy);
    for (let i = steps; i >= 0; i--) ctx.lineTo(innerPts[i].sx, innerPts[i].sy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Pommel, Grip & Winged Golden Crossguard
  const pommel = pt(-10.5, 0, 0);
  const gripEnd = pt(-1.8, 0, 0);
  m.sphere(pommel[0], pommel[1], pommel[2], 3.4, '#38bdf8', { outline: 2.0, unlit: true });
  m.limb(pt(-9.0, 0, 0), gripEnd, 1.9, 2.0, '#7c2d12', 2.0);

  // Golden Winged Crossguard
  for (const side of [-1, 1]) {
    m.poly(
      [
        pt(-2.0, 0, 1.4),
        pt(1.6, 0, 1.4),
        pt(3.2, side * 9.5, 0.2),
        pt(-2.8, side * 8.2, -0.4),
      ],
      '#facc15',
      { doubleSided: true, outline: 2.2 }
    );
  }
  m.sphere(gripEnd[0], 0, gripEnd[2], 2.9, '#fef08a', { outline: 1.8 });

  // Colossal 3D Beveled Greatsword Blade (4 crisp facets + glowing golden fuller)
  const wBase = 4.8;
  const wMid = 3.7;
  const thRidge = 1.5;

  // Left & Right Upper Steel Facets
  m.poly(
    [pt(1.2, -wBase, 0), pt(35, -wMid, 0), pt(35, 0, thRidge), pt(1.2, 0, thRidge)],
    '#f8fafc',
    { doubleSided: true, outline: 2.2 }
  );
  m.poly(
    [pt(1.2, 0, thRidge), pt(35, 0, thRidge), pt(35, wMid, 0), pt(1.2, wBase, 0)],
    '#cbd5e1',
    { doubleSided: true, outline: 2.2 }
  );
  // Lower bevel edge facets for rich 3D depth from any camera angle
  m.poly(
    [pt(1.2, -wBase, 0), pt(1.2, 0, -thRidge), pt(35, 0, -thRidge), pt(35, -wMid, 0)],
    '#e2e8f0',
    { doubleSided: true, outline: 2.0 }
  );
  m.poly(
    [pt(1.2, 0, -thRidge), pt(1.2, wBase, 0), pt(35, wMid, 0), pt(35, 0, -thRidge)],
    '#94a3b8',
    { doubleSided: true, outline: 2.0 }
  );

  // Razor Spearpoint Tip Facets
  m.poly(
    [pt(35, -wMid, 0), pt(46.5, 0, 0), pt(35, 0, thRidge)],
    '#ffffff',
    { doubleSided: true, outline: 2.2 }
  );
  m.poly(
    [pt(35, 0, thRidge), pt(46.5, 0, 0), pt(35, wMid, 0)],
    '#cbd5e1',
    { doubleSided: true, outline: 2.2 }
  );

  // Glowing Golden Valkyrie Spine / Fuller
  m.limb(pt(2.4, 0, thRidge * 0.72), pt(33, 0, thRidge * 0.72), 1.35, 0.85, c.rank >= 2 ? '#fb923c' : '#facc15', 1.6);

  m.render(ctx);

  // Crisp Comic Impact Starburst when the blade slams into the earth
  if (t >= chopT && t < chopT + 0.14) {
    const fAlpha = 1 - (t - chopT) / 0.14;
    const tipScreen = m.projectLocal(pt(36, 0, 0));
    ctx.globalAlpha = fAlpha;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(tipScreen.sx, tipScreen.sy, 32 * fAlpha + 12, 14 * fAlpha + 5, c.angle, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawPoseidonTentacle3d(
  ctx: CanvasRenderingContext2D,
  s: PoseidonTentacleStrike,
  time: number
): void {
  if (s.elapsed < 0) return;
  const t = clamp(s.elapsed / Math.max(0.001, s.duration), 0, 1);
  const hitT = clamp(s.hitTime / Math.max(0.001, s.duration), 0.14, 0.55);

  let alpha = 1;
  if (t < 0.08) alpha = t / 0.08;
  else if (t > 0.72) alpha = Math.max(0, 1 - (t - 0.72) / 0.28);
  if (alpha <= 0.02) return;

  // Extension and slam whip curves
  let reach = 1;
  let archZ = 42;
  let tipZ = 0;
  let retractCurl = 0;
  if (t < hitT * 0.55) {
    // Rearing upward out of sea portal & coiling back
    const p = t / Math.max(0.01, hitT * 0.55);
    const ease = Math.sin(p * Math.PI * 0.5);
    reach = 0.22 + 0.42 * ease;
    archZ = 34 + 38 * ease;
    tipZ = 38 * ease;
  } else if (t < hitT) {
    // Violent overhead whip slam onto nearest enemy
    const p = (t - hitT * 0.55) / Math.max(0.01, hitT * 0.45);
    const ease = p * p;
    reach = 0.64 + 0.36 * ease;
    archZ = 72 - 34 * ease;
    tipZ = 38 * (1 - ease);
  } else if (t < 0.62) {
    // Slammed flat with shuddering suction grip
    const after = (t - hitT) / Math.max(0.01, 0.62 - hitT);
    reach = 1;
    archZ = 28 - 10 * after;
    tipZ = 0;
  } else {
    // Pulling arm back down into the foaming abyssal pool
    const p = (t - 0.62) / 0.38;
    const ease = p * p;
    reach = 1 - 0.72 * ease;
    archZ = 18 * (1 - ease);
    tipZ = 14 * Math.sin(p * Math.PI);
    retractCurl = p;
  }

  const dx = s.targetX - s.startX;
  const dy = s.targetY - s.startY;
  const dist = Math.hypot(dx, dy) || 1;
  const px = -dy / dist;
  const py = dx / dist;

  ctx.save();
  ctx.translate(s.startX, s.startY);
  ctx.globalAlpha = alpha;

  // Foaming Poseidon sea portal ring where the octopus arm emerges
  const portalScale = t < 0.14 ? t / 0.14 : t > 0.75 ? (1 - t) / 0.25 : 1;
  if (portalScale > 0.04) {
    const pr = 19 * (0.55 + 0.45 * portalScale);
    ctx.fillStyle = '#082f49';
    ctx.strokeStyle = '#0a0a0c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 3, pr, pr * 0.54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = s.rank >= 2 ? '#38bdf8' : '#22d3ee';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.ellipse(0, 3, pr * 0.78, pr * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const m = new MeshBuilder3D(0, 1, 0, {
    outlineScale: 1.05,
    loFactor: 0.56,
  });

  // 6 spine joints along the octopus arm from sea portal -> nearest enemy
  const segCount = 5;
  const pts: Vec3[] = [];
  const baseWave = 1 - retractCurl * 0.5;
  const whipSnap = t < hitT ? 1.0 : 0.45;
  const wriggle = Math.sin(time * 16 + s.id) * 4.5 * (t < hitT ? 1 : 0.35);

  for (let i = 0; i <= segCount; i++) {
    const u = i / segCount;
    const along = u * reach;
    // S-curve octopus arm bend that returns to 0 at u=0 and u=1 so the tip slams dead-on target
    const wave =
      (Math.sin(u * Math.PI) * s.bendSign * (24 - 10 * u) * whipSnap +
        Math.sin(u * Math.PI * 2) * s.bendSign * 11 * baseWave +
        Math.sin(u * Math.PI) * wriggle) *
      clamp(dist / 140, 0.55, 1.3);
    const wz =
      (1 - u) * 5 +
      Math.sin(u * Math.PI) * archZ +
      u * tipZ;
    const wx = dx * along + px * wave;
    const wy = (dy * along + py * wave) / 0.84;
    pts.push([wx, wy, wz]);
  }

  const radii = s.rank >= 2
    ? [15.5, 13.0, 10.6, 8.2, 6.0, 4.0]
    : [13.5, 11.4, 9.2, 7.2, 5.2, 3.6];
  const segColors = s.rank >= 2
    ? ['#0c4a6e', '#0369a1', '#0284c7', '#0ea5e9', '#38bdf8']
    : ['#164e63', '#0e7490', '#0891b2', '#06b6d4', '#22d3ee'];

  for (let i = 0; i < segCount; i++) {
    m.limb(pts[i], pts[i + 1], radii[i], radii[i + 1], segColors[i], 2.1);
  }

  // Pearl-aqua 3D octopus suction cups along the inner flank of joints 1..4
  for (let i = 1; i <= 4; i++) {
    const cupSide = -s.bendSign;
    const cupOff = radii[i] * 0.72;
    const cx = pts[i][0] + px * cupSide * cupOff;
    const cy = pts[i][1] + (py * cupSide * cupOff) / 0.84;
    const cz = Math.max(2.2, pts[i][2] - radii[i] * 0.34);
    m.sphere(cx, cy, cz, Math.max(2.1, radii[i] * 0.34), '#e0f2fe', {
      hiColor: '#ffffff',
      loColor: '#7dd3fc',
      outline: 1.4,
      specular: false,
    });
  }

  // Rounded curled tentacle tip
  const tipPt = pts[segCount];
  m.sphere(tipPt[0], tipPt[1], tipPt[2], radii[segCount] * 1.18, s.rank >= 2 ? '#7dd3fc' : '#67e8f9', {
    outline: 1.9,
  });

  m.render(ctx);

  // Crisp water-impact ring & splash burst right when the octopus arm slaps the enemy
  if (t >= hitT && t < hitT + 0.16) {
    const f = 1 - (t - hitT) / 0.16;
    const rx = (s.radius * 0.88) * (0.45 + 0.65 * (1 - f));
    ctx.globalAlpha = alpha * f;
    ctx.strokeStyle = '#0a0a0c';
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.ellipse(dx, dy, rx, rx * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }

  ctx.restore();
}

