import { BeastFormId, HeroId, WeaponElement } from './types';
import { ElementalWeaponMeta } from './weapons';
import { MeshBuilder3D, Vec3, shadeHex } from './summonModels3d';

export interface HeroModelRenderOptions {
  hero: HeroId;
  beastForm?: BeastFormId;
  x: number;
  y: number;
  angle: number;
  radius: number;
  time: number;
  vx: number;
  vy: number;
  squashX: number;
  squashY: number;
  alpha: number;
  hitFlash: boolean;
  attackTimer: number;
  attackDuration: number;
  comboStep: number;
  element: WeaponElement | null;
  elementMeta: ElementalWeaponMeta | null;
  weaponOut?: boolean;
  bladestormActive?: boolean;
  bladestormAngle?: number;
  airborneZ?: number;
}

type ShieldShape3D = 'ROUND' | 'HEX' | 'CRESCENT' | 'TOWER';

function drawHeld3DShield(
  mb: MeshBuilder3D,
  cx: number,
  cy: number,
  cz: number,
  faceYaw: number,
  tiltBack: number,
  wHalf: number,
  hHalf: number,
  shape: ShieldShape3D,
  faceColor: string,
  rimColor: string,
  bossColor: string,
  hitFlash: boolean,
  opts?: {
    glowColor?: string;
    emblem?: 'LAMBDA';
    gripFrom?: Vec3;
  }
): void {
  const cyw = Math.cos(faceYaw);
  const syw = Math.sin(faceYaw);
  const ct = Math.cos(tiltBack);
  const st = Math.sin(tiltBack);

  // Orthonormal 3D shield frame in hero-local space:
  // n = outward shield face normal, u = shield horizontal right, v = shield vertical up
  const nx = cyw * ct;
  const ny = syw * ct;
  const nz = st;

  const ux = -syw;
  const uy = cyw;
  const uz = 0;

  const vx = -cyw * st;
  const vy = -syw * st;
  const vz = ct;

  const pt = (alongU: number, alongV: number, alongN: number): Vec3 => [
    cx + ux * alongU + vx * alongV + nx * alongN,
    cy + uy * alongU + vy * alongV + ny * alongN,
    cz + uz * alongU + vz * alongV + nz * alongN,
  ];

  // Optional inner grip strap / arm mount bar connecting behind the shield
  if (opts?.gripFrom) {
    const strapTop = pt(0, hHalf * 0.25, -1.6);
    const strapBot = pt(0, -hHalf * 0.25, -1.6);
    mb.limb(strapBot, strapTop, 1.55, 1.55, hitFlash ? '#ffffff' : '#14161d', 1.5);
    mb.limb(opts.gripFrom, pt(0, 0, -1.8), 2.3, 2.0, hitFlash ? '#ffffff' : '#181b22', 1.6);
  }

  let raw2D: [number, number][];
  if (shape === 'ROUND') {
    raw2D = [];
    const segs = 12;
    for (let i = 0; i < segs; i++) {
      const a = (Math.PI * 2 * i) / segs;
      raw2D.push([Math.cos(a), Math.sin(a)]);
    }
  } else if (shape === 'HEX') {
    raw2D = [
      [0, 1.0],
      [0.95, 0.56],
      [0.86, -0.44],
      [0, -1.04],
      [-0.86, -0.44],
      [-0.95, 0.56],
    ];
  } else if (shape === 'CRESCENT') {
    raw2D = [
      [0.35, 1.05],
      [0.92, 0.58],
      [1.04, 0.0],
      [0.92, -0.58],
      [0.35, -1.05],
      [-0.18, -0.62],
      [-0.36, 0.0],
      [-0.18, 0.62],
    ];
  } else {
    // 'TOWER': curved wide bastion shield with crenellated top & wedge base
    raw2D = [
      [-0.92, 0.96],
      [-0.45, 1.06],
      [0.45, 1.06],
      [0.92, 0.96],
      [1.0, 0.2],
      [0.88, -0.65],
      [0.4, -1.02],
      [-0.4, -1.02],
      [-0.88, -0.65],
      [-1.0, 0.2],
    ];
  }

  const curveOffset = (uNorm: number): number =>
    shape === 'TOWER' ? (1 - uNorm * uNorm) * 1.9 : shape === 'ROUND' ? (1 - uNorm * uNorm) * 1.1 : (1 - uNorm * uNorm) * 0.7;

  const backCol = hitFlash ? '#ffffff' : '#14161d';
  const rimCol = hitFlash ? '#ffffff' : rimColor;
  const faceCol = hitFlash ? '#ffffff' : faceColor;
  const bossCol = hitFlash ? '#ffffff' : bossColor;

  if (opts?.glowColor && !hitFlash) {
    const glowPts = raw2D.map(([un, vn]) => pt(un * wHalf * 1.14, vn * hHalf * 1.14, -1.2 + curveOffset(un)));
    mb.poly(glowPts, opts.glowColor, { outline: 0, doubleSided: true, unlit: true, depthBias: -0.6 });
  }

  // Thick 3D backing shell + rim bevel
  const backPts = raw2D.map(([un, vn]) => pt(un * wHalf * 1.03, vn * hHalf * 1.03, -1.35 + curveOffset(un)));
  const rimPts = raw2D.map(([un, vn]) => pt(un * wHalf * 1.04, vn * hHalf * 1.04, -0.15 + curveOffset(un)));
  const facePts = raw2D.map(([un, vn]) => pt(un * wHalf * 0.82, vn * hHalf * 0.82, 0.45 + curveOffset(un)));

  mb.poly(backPts, backCol, { outline: 2.1, doubleSided: true, unlit: hitFlash, depthBias: -0.25 });
  mb.poly(rimPts, rimCol, { outline: 2.0, doubleSided: true, unlit: hitFlash, depthBias: 0.1 });
  mb.poly(facePts, faceCol, { outline: 1.65, doubleSided: true, unlit: hitFlash, depthBias: 0.45 });

  // Raised 3D center boss & emblem attached directly on shield front normal
  const bossDepth = curveOffset(0) + 1.0;
  const bossPos = pt(0, 0, bossDepth);
  mb.sphere(bossPos[0], bossPos[1], bossPos[2], Math.min(wHalf, hHalf) * 0.34, bossCol, {
    outline: 1.5,
    unlit: hitFlash,
    specular: !hitFlash,
  });

  if (opts?.emblem === 'LAMBDA' && !hitFlash) {
    const top = pt(0, hHalf * 0.46, bossDepth + 0.55);
    const botL = pt(-wHalf * 0.38, -hHalf * 0.38, bossDepth + 0.3);
    const botR = pt(wHalf * 0.38, -hHalf * 0.38, bossDepth + 0.3);
    mb.limb(botL, top, 1.05, 1.05, rimColor, 1.2);
    mb.limb(top, botR, 1.05, 1.05, rimColor, 1.2);
  }
}

interface ArmorPrismOpts {
  outline?: number;
  pitch?: number;
  roll?: number;
  yaw?: number;
  unlit?: boolean;
  depthBias?: number;
}

function armorPrism(
  mb: MeshBuilder3D,
  cx: number,
  cy: number,
  cz: number,
  hx: number,
  hy: number,
  hz: number,
  color: string,
  opts?: ArmorPrismOpts
): void {
  const pitch = opts?.pitch ?? 0;
  const roll = opts?.roll ?? 0;
  const yaw = opts?.yaw ?? 0;
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const cyw = Math.cos(yaw);
  const syw = Math.sin(yaw);

  const xf = (lx: number, ly: number, lz: number): Vec3 => {
    const y1 = ly * cr - lz * sr;
    const z1 = ly * sr + lz * cr;
    const x2 = lx * cp + z1 * sp;
    const z2 = -lx * sp + z1 * cp;
    const x3 = x2 * cyw - y1 * syw;
    const y3 = x2 * syw + y1 * cyw;
    return [cx + x3, cy + y3, cz + z2];
  };

  const v: Vec3[] = [
    xf(-hx, -hy, -hz),
    xf(hx, -hy, -hz),
    xf(hx, hy, -hz),
    xf(-hx, hy, -hz),
    xf(-hx, -hy, hz),
    xf(hx, -hy, hz),
    xf(hx, hy, hz),
    xf(-hx, hy, hz),
  ];
  const polyOpt = {
    outline: opts?.outline ?? 1.8,
    doubleSided: true,
    unlit: opts?.unlit ?? false,
    depthBias: opts?.depthBias ?? 0,
  };
  const faces = [
    [4, 5, 6, 7],
    [1, 2, 6, 5],
    [3, 0, 4, 7],
    [2, 3, 7, 6],
    [0, 1, 5, 4],
  ];
  for (let i = 0; i < faces.length; i++) {
    const f = faces[i];
    mb.poly([v[f[0]], v[f[1]], v[f[2]], v[f[3]]], color, polyOpt);
  }
}

function bevelArmorPlate(
  mb: MeshBuilder3D,
  cx: number,
  cy: number,
  cz: number,
  hx: number,
  hy: number,
  hz: number,
  innerCol: string,
  rimCol: string,
  opts?: ArmorPrismOpts
): void {
  armorPrism(mb, cx, cy, cz, hx * 1.12, hy * 1.12, hz * 0.72, rimCol, {
    ...opts,
    outline: (opts?.outline ?? 1.8) + 0.15,
  });
  armorPrism(mb, cx, cy, cz + hz * 0.28, hx * 0.84, hy * 0.84, hz * 0.85, innerCol, {
    ...opts,
    outline: Math.max(1.2, (opts?.outline ?? 1.8) - 0.25),
    depthBias: (opts?.depthBias ?? 0) + 0.15,
  });
}

function addGemStud(
  mb: MeshBuilder3D,
  lx: number,
  ly: number,
  lz: number,
  r: number,
  bezelCol: string,
  gemCol: string,
  hitFlash: boolean
): void {
  mb.sphere(lx, ly, lz, r * 1.35, hitFlash ? '#ffffff' : bezelCol, {
    outline: 1.5,
    unlit: hitFlash,
    specular: !hitFlash,
  });
  mb.sphere(lx + r * 0.35, ly, lz + r * 0.2, r * 0.92, hitFlash ? '#ffffff' : gemCol, {
    outline: 1.0,
    unlit: true,
    specular: false,
  });
  if (!hitFlash && r >= 1.2) {
    mb.sphere(lx + r * 0.65, ly - r * 0.25, lz + r * 0.45, r * 0.32, '#ffffff', {
      outline: 0,
      unlit: true,
      specular: false,
    });
  }
}

type PauldronStyle = 'WINGED' | 'CITADEL' | 'BARBED' | 'SHELL' | 'PISTON' | 'ORB_CRADLE';

function addCustomPauldron(
  mb: MeshBuilder3D,
  side: number,
  cx: number,
  cy: number,
  cz: number,
  mainCol: string,
  trimCol: string,
  gemCol: string,
  hitFlash: boolean,
  style: PauldronStyle
): void {
  const mCol = hitFlash ? '#ffffff' : mainCol;
  const tCol = hitFlash ? '#ffffff' : trimCol;
  const bCol = hitFlash ? '#ffffff' : '#14161d';
  if (style === 'PISTON') {
    // Heavy industrial forge-block pauldron with twin cylinder pistons & black armor base
    bevelArmorPlate(mb, cx, cy, cz, 4.4, 4.0, 2.5, mCol, bCol, {
      roll: side * 0.28,
      outline: 2.0,
      unlit: hitFlash,
    });
    bevelArmorPlate(mb, cx - 0.5, cy + side * 1.2, cz + 2.8, 3.2, 3.0, 1.8, tCol, bCol, {
      roll: side * 0.16,
      outline: 1.8,
      unlit: hitFlash,
    });
    mb.limb([cx - 2.0, cy + side * 0.6, cz + 3.2], [cx - 4.8, cy + side * 1.8, cz + 8.8], 1.6, 1.3, bCol, 1.6);
    mb.sphere(cx - 4.8, cy + side * 1.8, cz + 9.0, 1.5, hitFlash ? '#ffffff' : gemCol, { outline: 1.0, unlit: true, specular: false });
    addGemStud(mb, cx + 2.4, cy + side * 2.2, cz + 1.8, 1.4, tCol, gemCol, hitFlash);
  } else if (style === 'BARBED') {
    // Jagged ribbed shoulder armor with twin sweeping horns & obsidian plates
    for (let i = 0; i < 3; i++) {
      const s = 1 - i * 0.18;
      bevelArmorPlate(mb, cx - i * 0.6, cy + side * i * 1.3, cz + i * 2.1, 3.8 * s, 3.4 * s, 1.4, i === 1 ? bCol : mCol, i === 1 ? tCol : bCol, {
        roll: side * (0.48 - i * 0.1),
        pitch: -0.2,
        outline: 1.85,
        unlit: hitFlash,
      });
    }
    mb.cone(cx, cy + side * 1.8, cz + 3.2, cx - 3.6, cy + side * 6.8, cz + 10.6, 2.2, bCol, 1.7);
    mb.cone(cx + 1.8, cy + side * 2.0, cz + 2.0, cx + 3.2, cy + side * 6.4, cz + 6.4, 1.5, hitFlash ? '#ffffff' : gemCol, 1.4);
    addGemStud(mb, cx + 1.4, cy + side * 2.4, cz + 2.6, 1.45, tCol, gemCol, hitFlash);
  } else if (style === 'SHELL') {
    // Nautilus / Spiral ribbed sea-armor plates with obsidian trim
    for (let i = 0; i < 3; i++) {
      const a = i * 0.35;
      bevelArmorPlate(
        mb,
        cx - i * 0.8,
        cy + side * (1.2 * i),
        cz + i * 1.6,
        3.6 - i * 0.4,
        3.4 - i * 0.3,
        1.5,
        i === 1 ? bCol : i % 2 === 0 ? mCol : tCol,
        bCol,
        { roll: side * (0.35 + a * 0.25), yaw: side * -a * 0.4, outline: 1.8, unlit: hitFlash }
      );
    }
    mb.sphere(cx - 0.6, cy + side * 2.6, cz + 2.2, 2.2, tCol, { outline: 1.5, unlit: hitFlash, specular: !hitFlash });
    addGemStud(mb, cx + 1.4, cy + side * 2.8, cz + 2.4, 1.25, tCol, gemCol, hitFlash);
  } else if (style === 'ORB_CRADLE') {
    // Sleek gilded & obsidian shoulder cradle with floating crystal gem hovering above
    bevelArmorPlate(mb, cx, cy, cz, 3.2, 3.2, 1.5, mCol, bCol, {
      roll: side * 0.4,
      outline: 1.75,
      unlit: hitFlash,
    });
    mb.cone(cx, cy + side * 1.6, cz + 1.2, cx - 2.6, cy + side * 5.2, cz + 5.8, 1.6, bCol, 1.45);
    addGemStud(mb, cx - 0.6, cy + side * 1.8, cz + 6.2, 1.85, tCol, gemCol, hitFlash);
  } else if (style === 'CITADEL') {
    // Towering bastion tower-shield shoulder walls with obsidian plates
    bevelArmorPlate(mb, cx, cy, cz, 4.2, 3.8, 2.2, mCol, bCol, {
      roll: side * 0.32,
      outline: 1.95,
      unlit: hitFlash,
    });
    bevelArmorPlate(mb, cx - 0.4, cy + side * 1.4, cz + 3.0, 3.4, 3.2, 2.0, tCol, bCol, {
      roll: side * 0.2,
      outline: 1.85,
      unlit: hitFlash,
    });
    addGemStud(mb, cx + 1.8, cy + side * 2.2, cz + 3.0, 1.55, tCol, gemCol, hitFlash);
  } else {
    // 'WINGED': Sleek layered wing-plates + swept blade feathers with obsidian trim
    for (let i = 0; i < 3; i++) {
      const sc = 1 - i * 0.22;
      bevelArmorPlate(mb, cx - i * 0.6, cy + side * i * 1.3, cz + i * 2.0, 3.6 * sc, 3.4 * sc, 1.4, i === 1 ? bCol : mCol, bCol, {
        roll: side * (0.42 - i * 0.14),
        pitch: -0.15,
        outline: 1.8,
        unlit: hitFlash,
      });
    }
    for (let w = 0; w < 3; w++) {
      mb.cone(
        cx - 0.8 - w * 1.2,
        cy + side * 1.4,
        cz + 2.2 + w * 0.6,
        cx - 6.8 - w * 2.0,
        cy + side * (6.2 + w * 1.2),
        cz + 9.2 - w * 1.8,
        1.75 - w * 0.2,
        w === 1 ? bCol : w % 2 === 0 ? tCol : mCol,
        1.45
      );
    }
    addGemStud(mb, cx + 1.2, cy + side * 2.2, cz + 2.3, 1.35, tCol, gemCol, hitFlash);
  }
}

function addArmorFrustum(
  mb: MeshBuilder3D,
  cx: number,
  cy: number,
  zBot: number,
  zTop: number,
  rxBot: number,
  ryBot: number,
  rxTop: number,
  ryTop: number,
  segs: number,
  mainCol: string,
  altCol: string | null,
  hitFlash: boolean,
  opts?: { outline?: number; capTop?: boolean; capColor?: string; xOffsetTop?: number }
): void {
  const outline = opts?.outline ?? 1.85;
  const xTop = cx + (opts?.xOffsetTop ?? 0);
  const botRing: Vec3[] = [];
  const topRing: Vec3[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (Math.PI * 2 * i) / segs;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    botRing.push([cx + ca * rxBot, cy + sa * ryBot, zBot]);
    topRing.push([xTop + ca * rxTop, cy + sa * ryTop, zTop]);
  }
  const pOpt = { outline, doubleSided: true, unlit: hitFlash };
  for (let i = 0; i < segs; i++) {
    const n = (i + 1) % segs;
    const col = hitFlash ? '#ffffff' : altCol && i % 2 === 1 ? altCol : mainCol;
    mb.poly([botRing[i], botRing[n], topRing[n], topRing[i]], col, pOpt);
  }
  if (opts?.capTop) {
    mb.poly(topRing, hitFlash ? '#ffffff' : opts.capColor ?? mainCol, pOpt);
  }
}

function addDiamondScale(
  mb: MeshBuilder3D,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  tiltOut: number,
  color: string,
  hitFlash: boolean
): void {
  mb.poly(
    [
      [cx + tiltOut * 0.4, cy, cz + h],
      [cx + tiltOut, cy - w, cz],
      [cx + tiltOut * 1.4, cy, cz - h],
      [cx + tiltOut, cy + w, cz],
    ],
    hitFlash ? '#ffffff' : color,
    { outline: 1.45, doubleSided: true, unlit: hitFlash }
  );
}

export function drawHero3DModel(
  ctx: CanvasRenderingContext2D,
  opts: HeroModelRenderOptions
): void {
  const {
    hero,
    x,
    y,
    angle,
    radius,
    time,
    vx,
    vy,
    squashX,
    squashY,
    alpha,
    hitFlash,
    attackTimer,
    attackDuration,
    comboStep,
    element,
    elementMeta,
    weaponOut = false,
    beastForm = 'LION',
    bladestormActive = false,
    bladestormAngle,
    airborneZ = 0,
  } = opts;

  const moveSpd = Math.hypot(vx, vy);
  const moveBlend = moveSpd > 20 ? Math.min(1, moveSpd / 220) : 0;
  const stridePhase = time * 15;
  const stride = Math.sin(stridePhase) * moveBlend;
  const bob = hero === 'SCYTHE'
    ? 2.2 + Math.sin(time * 4.5) * 1.8
    : hero === 'SHIFTER' && beastForm === 'EAGLE'
      ? 7.5 + Math.sin(time * 7.5) * 2.2
      : hero === 'STAFF' || hero === 'SEER'
        ? 1.4 + Math.sin(time * 4.0) * 1.3
        : Math.abs(Math.sin(stridePhase)) * moveBlend * 1.5;

  const scale =
    (radius / 18) *
    (hero === 'SHIELD' || hero === 'GAUNTLETS'
      ? 1.06
      : hero === 'BOOMERANG' || hero === 'LYRE'
        ? 0.99
        : hero === 'SHIFTER' && beastForm === 'BOAR'
          ? 1.08
          : hero === 'SHIFTER' && beastForm === 'LION'
            ? 1.04
            : 1);
  const mb = new MeshBuilder3D(angle, scale, bob, {
    outlineScale: 0.72,
    outlineColor: '#0a0a0c',
    minShade: 0.65,
    loFactor: 0.58,
  });

  const c = (hex: string): string => (hitFlash ? '#ffffff' : hex);
  const spOpt = (extra?: { hiColor?: string; loColor?: string; outline?: number; specular?: boolean; unlit?: boolean }) =>
    hitFlash ? { ...extra, unlit: true, specular: false } : extra;
  const polyOpt = (extra?: { outline?: number; doubleSided?: boolean; unlit?: boolean; depthBias?: number }) =>
    hitFlash ? { ...extra, unlit: true } : extra;

  const atkProgress =
    attackTimer > 0 && attackDuration > 0 ? 1 - attackTimer / attackDuration : 0;
  const atkPulse = attackTimer > 0 ? Math.sin(atkProgress * Math.PI) : 0;

  if (hero === 'SHIFTER') {
    const elGlow = elementMeta ? elementMeta.glowColor : null;
    const elCol = elementMeta ? elementMeta.color : null;

    if (beastForm === 'LION') {
      // NEMEAN LION: Sun-Gold & Ruby-Scarlet Solar Barding + Turquoise Core
      const swipe = atkPulse * 11;
      const pawSwing = (comboStep % 2 === 0 ? 1 : -1) * atkPulse * 5;
      const furMain = c('#f59e0b');
      const furBelly = c('#fef08a');
      const maneCol = c(elCol ?? '#ea580c');
      const maneBright = c(elGlow ?? '#ef4444');
      const clawCol = c(elGlow ?? '#fef08a');

      mb.sphere(-7, -5.8, 7.2, 4.8, furMain, spOpt({ hiColor: '#fde047', loColor: '#d97706', outline: 2.0 }));
      mb.sphere(-7, 5.8, 7.2, 4.8, furMain, spOpt({ hiColor: '#fde047', loColor: '#d97706', outline: 2.0 }));
      mb.limb([-7, -6.5, 6], [-11.5 - stride * 4.5, -7.5, -1], 4.2, 3.0, furMain, 2.0);
      mb.limb([-7, 6.5, 6], [-11.5 + stride * 4.5, 7.5, -1], 4.2, 3.0, furMain, 2.0);
      mb.sphere(-12 - stride * 4.5, -7.5, -1.2, 3.2, furBelly, spOpt({ outline: 1.7 }));
      mb.sphere(-12 + stride * 4.5, 7.5, -1.2, 3.2, furBelly, spOpt({ outline: 1.7 }));

      const tailWag = Math.sin(time * 7) * 5;
      const tailMid: Vec3 = [-15, tailWag * 0.6, 8 + Math.cos(time * 7) * 1.5];
      const tailTip: Vec3 = [-22.5, tailWag, 12.5];
      mb.limb([-9, 0, 7.5], tailMid, 2.2, 1.7, furMain, 1.7);
      mb.limb(tailMid, tailTip, 1.7, 1.2, furMain, 1.5);
      mb.sphere(tailTip[0], tailTip[1], tailTip[2], 3.4, c('#dc2626'), spOpt({ outline: 1.7 }));
      mb.cone(tailTip[0], tailTip[1], tailTip[2], tailTip[0] - 4, tailTip[1], tailTip[2] + 1.5, 2.1, maneBright, 1.4);

      mb.sphere(-5, 0, 7.5, 8.6, furMain, spOpt({ hiColor: '#fde047', loColor: '#d97706', outline: 2.3 }));
      mb.sphere(4, 0, 9.2, 10.4, furMain, spOpt({ hiColor: '#fef08a', loColor: '#d97706', outline: 2.5 }));
      for (const side of [-1, 1]) {
        bevelArmorPlate(mb, 7.0, side * 3.2, 9.2, 3.2, 3.4, 3.0, c('#facc15'), c('#14161d'), {
          yaw: side * -0.25,
          pitch: 0.2,
          outline: 1.85,
          unlit: hitFlash,
        });
      }
      addGemStud(mb, 11.4, 0, 9.4, 2.2, c('#facc15'), elGlow ?? '#2dd4bf', hitFlash);
      for (let sp = 0; sp < 4; sp++) {
        mb.cone(1.2 - sp * 3.4, 0, 15.8 - sp * 0.5, -1.8 - sp * 3.4, 0, 21.8 - sp * 0.7, 2.1, c(sp % 2 === 0 ? '#facc15' : '#ef4444'), 1.55);
      }

      for (let m = 0; m < 12; m++) {
        const ma = (Math.PI * 2 * m) / 12 + Math.sin(time * 4 + m) * 0.04;
        const rBase = 10.2;
        const rTip = m % 2 === 0 ? 16.4 : 14.5;
        mb.cone(
          6.8 + Math.cos(ma) * 1.6,
          Math.sin(ma) * rBase * 0.85,
          12.5 + Math.cos(ma) * 4.5,
          3.8,
          Math.sin(ma) * rTip,
          13.2 + Math.cos(ma) * 7.5,
          4.2,
          m % 2 === 0 ? maneCol : maneBright,
          1.7
        );
      }

      mb.sphere(9.8, 0, 12.8, 7.4, furMain, spOpt({ hiColor: '#fef08a', loColor: '#d97706', outline: 2.3 }));
      bevelArmorPlate(mb, 11.8, 0, 17.6, 3.8, 4.4, 1.5, c('#14161d'), c('#ef4444'), { pitch: 0.35, outline: 1.65, unlit: hitFlash });
      mb.cone(11.6, 0, 18.6, 13.8, 0, 22.8, 1.6, c('#fef08a'), 1.4);
      mb.sphere(15.4, 0, 11.4, 4.4, furBelly, spOpt({ outline: 1.9 }));
      mb.sphere(18.0, 0, 12.6, 1.9, c('#ef4444'), spOpt({ outline: 0, unlit: true }));
      mb.sphere(6.5, -5.8, 18.0, 2.5, furMain, spOpt({ outline: 1.6 }));
      mb.sphere(6.5, 5.8, 18.0, 2.5, furMain, spOpt({ outline: 1.6 }));
      mb.sphere(14.7, -2.7, 14.2, 1.5, c('#fef08a'), { outline: 1.0, unlit: true, specular: false });
      mb.sphere(14.7, 2.7, 14.2, 1.5, c('#fef08a'), { outline: 1.0, unlit: true, specular: false });
      mb.cone(16.2, -2.0, 9.8, 17.2, -2.2, 6.2, 1.3, c('#ffffff'), 1.2);
      mb.cone(16.2, 2.0, 9.8, 17.2, 2.2, 6.2, 1.3, c('#ffffff'), 1.2);

      const pawLx = 8.5 + stride * 4 + (comboStep % 2 === 0 ? swipe : 0);
      const pawRx = 8.5 - stride * 4 + (comboStep % 2 === 1 ? swipe : 0);
      for (const side of [-1, 1]) {
        addCustomPauldron(mb, side, 4.2, side * 9.8, 11.2, c('#facc15'), c('#ef4444'), elGlow ?? '#2dd4bf', hitFlash, 'WINGED');
      }
      mb.limb([4, -8.5, 8.5], [pawLx, -9.5 + pawSwing * 0.4, 0], 4.2, 3.2, furMain, 2.1);
      mb.limb([4, 8.5, 8.5], [pawRx, 9.5 + pawSwing * 0.4, 0], 4.2, 3.2, furMain, 2.1);
      for (const side of [-1, 1]) {
        const px = side === -1 ? pawLx : pawRx;
        const py = side * 9.5 + pawSwing * 0.4;
        bevelArmorPlate(mb, px - 1.0, py, 2.4, 2.3, 2.6, 1.6, c('#facc15'), c('#14161d'), { outline: 1.6, unlit: hitFlash });
        mb.cone(px - 1.2, py + side * 2.2, 2.4, px - 1.5, py + side * 5.6, 3.4, 1.1, c('#fef08a'), 1.2);
        mb.sphere(px, py, -0.5, 3.6, furBelly, spOpt({ outline: 1.8 }));
        for (let cl = -1; cl <= 1; cl++) {
          mb.cone(px + 2, py + cl * 1.5, -0.5, px + 6.8 + atkPulse * 3, py + cl * 2.0, -1.2, 1.1, clawCol, 1.2);
        }
      }
    } else if (beastForm === 'BOAR') {
      // ERYMANTHIAN BOAR: Electric Cobalt & Fiery Tangerine-Copper Boiler Siege Barding
      const gorePush = atkPulse * 10;
      const hideMain = c('#ea580c');
      const hideDark = c('#c2410c');
      const armorCol = c(elCol ?? '#3b82f6');
      const tuskCol = c(elGlow ?? '#fef08a');

      mb.limb([-6, -7.5, 5], [-9 - stride * 4, -8, -1], 4.0, 2.8, hideMain, 2.0);
      mb.limb([-6, 7.5, 5], [-9 + stride * 4, 8, -1], 4.0, 2.8, hideMain, 2.0);
      mb.limb([5, -8.5, 6], [7 + stride * 4, -8.5, -1], 4.2, 2.8, hideMain, 2.0);
      mb.limb([5, 8.5, 6], [7 - stride * 4, 8.5, -1], 4.2, 2.8, hideMain, 2.0);
      mb.sphere(-9 - stride * 4, -8, -1.4, 2.6, c('#facc15'), spOpt({ outline: 1.6 }));
      mb.sphere(-9 + stride * 4, 8, -1.4, 2.6, c('#facc15'), spOpt({ outline: 1.6 }));
      mb.sphere(7 + stride * 4, -8.5, -1.4, 2.7, c('#facc15'), spOpt({ outline: 1.6 }));
      mb.sphere(7 - stride * 4, 8.5, -1.4, 2.7, c('#facc15'), spOpt({ outline: 1.6 }));

      mb.sphere(-4.5, 0, 8.0, 10.6, hideMain, spOpt({ hiColor: '#fb923c', loColor: '#ea580c', outline: 2.5 }));
      mb.sphere(4.5, 0, 9.2, 11.4, hideMain, spOpt({ hiColor: '#fbbf24', loColor: '#ea580c', outline: 2.6 }));
      bevelArmorPlate(mb, 1.2, 0, 15.6, 6.8, 8.4, 2.2, armorCol, c('#14161d'), { outline: 1.95, unlit: hitFlash });
      addGemStud(mb, 3.6, 0, 17.8, 1.7, c('#facc15'), '#fb923c', hitFlash);
      for (const side of [-1, 1]) {
        addCustomPauldron(mb, side, 3.2, side * 10.0, 11.0, armorCol, c('#facc15'), elGlow ?? '#fb923c', hitFlash, 'PISTON');
        bevelArmorPlate(mb, -5.0, side * 9.4, 9.2, 4.0, 3.0, 2.4, c('#14161d'), c('#f97316'), {
          roll: side * 0.35,
          outline: 1.85,
          unlit: hitFlash,
        });
      }

      for (let b = 0; b < 5; b++) {
        const bx = 6 - b * 4.2;
        mb.cone(bx, 0, 16.8 - b * 0.6, bx - 3.2, 0, 23.6 - b * 1.1, 2.4, c(b % 2 === 0 ? '#f97316' : '#facc15'), 1.6);
      }
      mb.limb([-13, 0, 9], [-18, Math.sin(time * 9) * 3, 12], 1.8, 1.3, hideDark, 1.5);

      const hx = 10.5 + gorePush;
      mb.sphere(hx, 0, 9.8, 7.6, hideMain, spOpt({ hiColor: '#d97706', outline: 2.3 }));
      bevelArmorPlate(mb, hx + 2.2, 0, 14.5, 4.4, 5.6, 2.0, armorCol, c('#facc15'), { pitch: 0.3, outline: 1.85, unlit: hitFlash });
      mb.cone(hx + 2.2, 0, 15.8, hx + 8.4, 0, 22.0, 2.2, c('#fb923c'), 1.6);
      mb.limb([hx + 3, 0, 8.8], [hx + 9.5, 0, 7.8], 4.8, 3.8, c('#d97706'), 2.0);
      mb.sphere(hx + 9.8, 0, 8.0, 3.6, c('#fda4af'), spOpt({ outline: 1.8 }));
      mb.sphere(hx + 3.8, -3.8, 12.6, 1.6, c('#fef08a'), { outline: 1.1, unlit: true, specular: false });
      mb.sphere(hx + 3.8, 3.8, 12.6, 1.6, c('#fef08a'), { outline: 1.1, unlit: true, specular: false });
      mb.sphere(hx - 1.5, -5.2, 15.2, 2.6, hideDark, spOpt({ outline: 1.6 }));
      mb.sphere(hx - 1.5, 5.2, 15.2, 2.6, hideDark, spOpt({ outline: 1.6 }));

      for (const side of [-1, 1]) {
        const tBase: Vec3 = [hx + 4.5, side * 3.8, 7.4];
        const tMid: Vec3 = [hx + 11.5, side * 6.8, 9.8];
        const tTip: Vec3 = [hx + 14.5 + atkPulse * 3, side * 5.2, 16.0];
        mb.limb(tBase, tMid, 2.4, 1.7, tuskCol, 1.7);
        mb.sphere(tMid[0], tMid[1], tMid[2], 2.2, c('#facc15'), spOpt({ outline: 1.4 }));
        mb.cone(tMid[0], tMid[1], tMid[2], tTip[0], tTip[1], tTip[2], 1.7, tuskCol, 1.6);
        mb.cone(hx + 1, side * 6.0, 8.5, hx + 4, side * 9.5, 11.5, 1.4, tuskCol, 1.3);
      }
    } else if (beastForm === 'EAGLE') {
      // OLYMPIAN EAGLE: Pearl-White, Electric Cerulean & Sun-Gold Sky Armor
      const flap = Math.sin(time * 11 + atkPulse * Math.PI) * 7.5;
      const bodyCol = c('#0284c7');
      const chestCol = c('#ffffff');
      const wingMain = c(elCol ?? '#0ea5e9');
      const wingTip = c(elGlow ?? '#38bdf8');

      for (let tf = -2; tf <= 2; tf++) {
        mb.poly(
          [
            [-6, tf * 1.8, 6],
            [-22, tf * 5.0, 5 + Math.abs(tf) * 0.8],
            [-18, tf * 3.0, 4.5],
          ],
          tf % 2 === 0 ? c('#ffffff') : wingMain,
          polyOpt({ outline: 1.6, doubleSided: true })
        );
      }

      mb.sphere(-2, 0, 8.5, 8.2, bodyCol, spOpt({ hiColor: '#38bdf8', loColor: '#0ea5e9', outline: 2.3 }));
      mb.sphere(4.5, 0, 10.2, 7.6, chestCol, spOpt({ hiColor: '#ffffff', outline: 2.2 }));
      bevelArmorPlate(mb, 8.0, 0, 10.4, 3.2, 5.8, 3.2, c('#facc15'), c('#14161d'), { pitch: 0.25, outline: 1.85, unlit: hitFlash });
      addGemStud(mb, 11.4, 0, 10.6, 1.9, c('#facc15'), elGlow ?? '#22d3ee', hitFlash);

      mb.sphere(9.5, 0, 14.8, 6.2, c('#ffffff'), spOpt({ hiColor: '#ffffff', loColor: '#cbd5e1', outline: 2.2 }));
      bevelArmorPlate(mb, 10.5, 0, 18.8, 2.8, 3.4, 1.2, c('#14161d'), c('#facc15'), { pitch: 0.3, outline: 1.6, unlit: hitFlash });
      mb.cone(8.5, -1.6, 19.5, 1.5, -3.5, 24.5, 1.8, wingTip, 1.4);
      mb.cone(8.5, 1.6, 19.5, 1.5, 3.5, 24.5, 1.8, wingTip, 1.4);

      mb.sphere(12.2, -2.5, 16.0, 1.4, c('#22d3ee'), { outline: 1.0, unlit: true, specular: false });
      mb.sphere(12.2, 2.5, 16.0, 1.4, c('#22d3ee'), { outline: 1.0, unlit: true, specular: false });
      mb.cone(13.5, 0, 14.5, 20.5, 0, 12.2, 3.0, c('#facc15'), 1.8);
      mb.cone(19.0, 0, 12.6, 20.2, 0, 9.6, 1.4, c('#f97316'), 1.3);

      for (const side of [-1, 1]) {
        const sh: Vec3 = [3, side * 6.5, 11.5];
        const elbow: Vec3 = [1 - atkPulse * 3, side * 16.8, 14.5 + flap * 0.55];
        const tip: Vec3 = [-7 - atkPulse * 4, side * 27.5, 15.5 + flap];
        addCustomPauldron(mb, side, 3.0, side * 8.4, 12.2, c('#facc15'), c('#0284c7'), elGlow ?? '#22d3ee', hitFlash, 'WINGED');
        mb.limb(sh, elbow, 3.6, 2.8, bodyCol, 1.9);
        mb.limb(elbow, tip, 2.8, 1.6, wingMain, 1.7);
        mb.cone(elbow[0], elbow[1], elbow[2], elbow[0] + 5.2, elbow[1] + side * 4.2, elbow[2] + 3.4, 1.5, c('#facc15'), 1.35);
        mb.poly(
          [sh, elbow, [elbow[0] - 8.5, elbow[1] * 0.88, elbow[2] - 2.5], [sh[0] - 9.5, sh[1] * 0.9, sh[2] - 3]],
          wingMain,
          polyOpt({ outline: 1.7, doubleSided: true })
        );
        mb.poly(
          [elbow, tip, [tip[0] - 6.5, tip[1] * 0.85, tip[2] - 2], [elbow[0] - 9.5, elbow[1] * 0.9, elbow[2] - 2.5]],
          wingTip,
          polyOpt({ outline: 1.7, doubleSided: true })
        );
      }

      for (const side of [-1, 1]) {
        const tx = 7 + atkPulse * 8;
        const ty = side * 4.8;
        mb.limb([3, side * 4, 4.5], [tx, ty, 1.5], 2.2, 1.8, c('#facc15'), 1.6);
        bevelArmorPlate(mb, tx - 0.8, ty, 2.4, 1.9, 2.0, 1.5, c('#ffffff'), c('#0284c7'), { outline: 1.5, unlit: hitFlash });
        mb.cone(tx, ty, 1.5, tx + 4.5, ty + side * 1.2, -0.5, 1.2, c('#fef08a'), 1.3);
      }
    } else {
      // LYCAON WOLF: Luminous Indigo, Lunar-Silver & Vivid Emerald Stalker Barding
      const lunge = atkPulse * 11;
      const furBody = c('#6366f1');
      const furSilver = c('#f8fafc');
      const furAccent = c(elCol ?? '#10b981');
      const eyeGlow = c(elGlow ?? '#34d399');

      mb.limb([-6.5, -6, 6], [-11 - stride * 5.2, -6.5, -1], 3.5, 2.4, furBody, 1.9);
      mb.limb([-6.5, 6, 6], [-11 + stride * 5.2, 6.5, -1], 3.5, 2.4, furBody, 1.9);
      mb.limb([4.5, -7, 7], [7.5 + stride * 5.2 + lunge * 0.4, -7.2, -1], 3.6, 2.5, furBody, 1.9);
      mb.limb([4.5, 7, 7], [7.5 - stride * 5.2 + lunge * 0.4, 7.2, -1], 3.6, 2.5, furBody, 1.9);
      bevelArmorPlate(mb, 6.0 + stride * 2.5, -7.2, 2.2, 2.0, 2.1, 1.6, c('#34d399'), c('#14161d'), { outline: 1.55, unlit: hitFlash });
      bevelArmorPlate(mb, 6.0 - stride * 2.5, 7.2, 2.2, 2.0, 2.1, 1.6, c('#34d399'), c('#14161d'), { outline: 1.55, unlit: hitFlash });
      mb.sphere(7.5 + stride * 5.2 + lunge * 0.4, -7.2, -1.2, 2.6, furSilver, spOpt({ outline: 1.6 }));
      mb.sphere(7.5 - stride * 5.2 + lunge * 0.4, 7.2, -1.2, 2.6, furSilver, spOpt({ outline: 1.6 }));

      const tailSway = Math.sin(time * 9) * 5.5;
      mb.limb([-8, 0, 7.5], [-16, tailSway * 0.6, 9.5], 3.4, 4.0, furBody, 1.9);
      mb.cone(-16, tailSway * 0.6, 9.5, -24.5, tailSway, 11.8, 3.8, furSilver, 1.7);

      mb.sphere(-4, 0, 7.8, 7.6, furBody, spOpt({ hiColor: '#a5b4fc', loColor: '#4f46e5', outline: 2.2 }));
      mb.sphere(4, 0, 9.0, 8.8, furSilver, spOpt({ hiColor: '#ffffff', loColor: '#cbd5e1', outline: 2.3 }));
      bevelArmorPlate(mb, 6.4, 0, 9.0, 3.2, 6.2, 3.4, c('#10b981'), c('#14161d'), { pitch: 0.2, outline: 1.85, unlit: hitFlash });
      addGemStud(mb, 9.8, 0, 9.4, 1.9, c('#facc15'), elGlow ?? '#34d399', hitFlash);
      for (const side of [-1, 1]) {
        addCustomPauldron(mb, side, 4.2, side * 8.4, 10.6, c('#10b981'), c('#facc15'), elGlow ?? '#34d399', hitFlash, 'BARBED');
      }
      for (let h = 0; h < 4; h++) {
        mb.cone(4 - h * 3.4, 0, 14.8 - h * 0.6, -0.5 - h * 3.4, 0, 20.6 - h * 0.8, 2.4, furAccent, 1.5);
      }

      const hx = 9.5 + lunge;
      mb.sphere(hx, 0, 12.2, 6.8, furBody, spOpt({ hiColor: '#a5b4fc', loColor: '#4f46e5', outline: 2.2 }));
      bevelArmorPlate(mb, hx + 1.8, 0, 16.5, 3.4, 3.8, 1.3, c('#14161d'), c('#facc15'), { pitch: 0.25, outline: 1.6, unlit: hitFlash });
      mb.cone(hx - 1, -4.8, 11.2, hx - 5.5, -9.0, 12.8, 2.8, furSilver, 1.6);
      mb.cone(hx - 1, 4.8, 11.2, hx - 5.5, 9.0, 12.8, 2.8, furSilver, 1.6);
      mb.limb([hx + 2, 0, 11.4], [hx + 10.5, 0, 10.2], 4.2, 2.6, furSilver, 1.9);
      mb.sphere(hx + 10.8, 0, 10.4, 1.8, c('#ec4899'), spOpt({ outline: 0, unlit: true }));
      mb.cone(hx - 1.5, -4.4, 16.0, hx - 3.0, -5.8, 25.0, 2.6, furBody, 1.7);
      mb.cone(hx - 1.5, 4.4, 16.0, hx - 3.0, 5.8, 25.0, 2.6, furBody, 1.7);
      mb.sphere(hx + 4.4, -2.5, 14.0, 1.5, eyeGlow, { outline: 1.0, unlit: true, specular: false });
      mb.sphere(hx + 4.4, 2.5, 14.0, 1.5, eyeGlow, { outline: 1.0, unlit: true, specular: false });
      mb.cone(hx + 8.0, -1.5, 9.2, hx + 9.2, -1.6, 5.8, 1.0, c('#ffffff'), 1.1);
      mb.cone(hx + 8.0, 1.5, 9.2, hx + 9.2, 1.6, 5.8, 1.0, c('#ffffff'), 1.1);
    }
  } else {
  // ------------------------------------------------------------
  // 1. HERO-BESPOKE LEGS, GREAVES & LOWER GARMENTS (NO CAPES)
  // ------------------------------------------------------------
  const stepL = stride * 5.2;
  const stepR = -stride * 5.2;

  if (hero === 'SCYTHE') {
    // NECROTIC WRAITH: Royal Amethyst & Scarlet jagged floating hip tassets + Magenta soul wisps
    for (let i = -2; i <= 2; i++) {
      const sway = Math.sin(time * 5.5 + i * 1.3) * 1.8;
      const zBot = -2.2 - Math.abs(i) * 0.7;
      mb.poly(
        [
          [-1, i * 2.7 - 1.5, 5.6],
          [-1, i * 2.7 + 1.5, 5.6],
          [-5.5 - Math.abs(i), i * 4.6 + sway, zBot],
        ],
        c(i % 2 === 0 ? '#14161d' : '#ef4444'),
        polyOpt({ outline: 1.75, doubleSided: true })
      );
      if (Math.abs(i) === 1) {
        mb.cone(0, i * 3.8, 5.2, -3.5, i * 6.8 + sway, 0.2, 1.4, c('#fef3c7'), 1.35);
      }
    }
    if (!hitFlash) {
      for (let w = 0; w < 3; w++) {
        const wa = time * 3.2 + (Math.PI * 2 * w) / 3;
        mb.sphere(Math.cos(wa) * 10.5, Math.sin(wa) * 10.5, 0.8 + Math.sin(time * 6 + w) * 1.2, 2.0, '#ec4899', { outline: 1.0, unlit: true });
      }
    }
  } else if (hero === 'STAFF') {
    // FILIGREE BELL-GOWN: Vibrant Orchid-Violet 8-panel bell-skirt with Rose-Gold & Aqua trim
    addArmorFrustum(mb, 0, 0, -1.6, 7.6, 12.6, 12.2, 6.4, 6.2, 8, c('#7e22ce'), c('#a855f7'), hitFlash, { outline: 2.0 });
    for (let r = -2; r <= 2; r++) {
      const a = r * 0.42;
      mb.limb([Math.cos(a) * 6.5, Math.sin(a) * 6.4, 7.4], [Math.cos(a) * 12.4, Math.sin(a) * 12.0, -1.2], 0.95, 1.2, c('#fb7185'), 1.15);
    }
    if (!hitFlash) {
      for (const side of [-1, 1]) {
        const bobZ = 4.0 + Math.sin(time * 4.5 + side) * 1.1;
        mb.cone(2.5, side * 12.8, bobZ, 2.5, side * 13.4, bobZ + 4.2, 1.6, '#2dd4bf', 1.3);
        mb.cone(2.5, side * 12.8, bobZ, 2.5, side * 12.4, bobZ - 3.6, 1.6, '#fb7185', 1.3);
      }
    }
  } else if (hero === 'SEER') {
    // ASTRAL MONOLITH ROBE: Vibrant Celestial Sapphire & Indigo crystal robe
    if (!hitFlash) {
      mb.custom(0, 0, -1.5, -3, (c2d, sx, sy, s) => {
        c2d.save();
        c2d.translate(sx, sy);
        c2d.rotate(time * 1.5);
        c2d.strokeStyle = elementMeta ? elementMeta.glowColor : '#facc15';
        c2d.lineWidth = 2.0;
        c2d.globalAlpha *= 0.68;
        c2d.setLineDash([5 * s, 4 * s]);
        c2d.beginPath();
        c2d.ellipse(0, 0, 16.0 * s, 11.8 * s, 0, 0, Math.PI * 2);
        c2d.stroke();
        c2d.restore();
      });
    }
    addArmorFrustum(mb, 0, 0, -1.6, 7.2, 4.2, 4.2, 8.6, 8.2, 6, c('#3b82f6'), c('#6366f1'), hitFlash, { outline: 1.95 });
    mb.poly([[6.8, -3.5, 7.2], [7.8, 0, 7.0], [6.8, 3.5, 7.2], [4.2, 0, -1.4]], c('#fef3c7'), polyOpt({ outline: 1.75, doubleSided: true }));
    mb.limb([4.2, 0, -1.4], [7.8, 0, 7.0], 0.9, 0.9, c('#facc15'), 1.2);
  } else if (hero === 'SHIELD') {
    // SIEGE-FORTRESS LOWER BODY: Imperial Crimson & Forge-Copper bunker skirt + gold-trimmed legs
    addArmorFrustum(mb, 0.5, 0, 3.4, 7.0, 11.8, 12.8, 10.6, 11.6, 8, c('#dc2626'), c('#14161d'), hitFlash, { outline: 2.0 });
    mb.poly([[11.8, -5.2, 6.2], [11.8, 5.2, 6.2], [12.4, 4.2, 1.8], [12.4, -4.2, 1.8]], c('#facc15'), polyOpt({ outline: 1.8, doubleSided: true }));
    for (const side of [-1, 1]) {
      const step = side === -1 ? stepL : stepR;
      const hy = side * 8.2;
      mb.limb([0.5, hy, 5.4], [2.4 + step, hy, -0.6], 4.8, 4.5, c('#14161d'), 2.2);
      mb.sphere(3.6 + step * 0.5, hy, 3.2, 3.6, c('#f59e0b'), spOpt({ hiColor: '#fef08a', loColor: '#b45309', outline: 2.0 }));
      mb.sphere(5.8 + step * 0.5, hy, 3.2, 1.4, c('#fb923c'), spOpt({ outline: 1.2 }));
      armorPrism(mb, 5.2 + step, hy, -1.0, 4.0, 3.2, 1.5, c('#14161d'), { outline: 1.9, unlit: hitFlash });
    }
  } else if (hero === 'SPEAR') {
    // SPARTAN PTERUGES WAR-SKIRT: Blazing Scarlet & Mirror-Gold strips + Royal Azure knee clasps
    for (let pt = 0; pt < 8; pt++) {
      const a = -Math.PI * 0.85 + (pt / 7) * Math.PI * 1.7;
      const px = Math.cos(a) * 8.4;
      const py = Math.sin(a) * 9.0;
      mb.poly(
        [
          [px * 0.88, py * 0.88 - 1.2, 6.8],
          [px * 0.88, py * 0.88 + 1.2, 6.8],
          [px * 1.16, py * 1.14 + 1.3, 2.2],
          [px * 1.16, py * 1.14 - 1.3, 2.2],
        ],
        c(pt % 3 === 0 ? '#14161d' : pt % 2 === 0 ? '#ef4444' : '#facc15'),
        polyOpt({ outline: 1.55, doubleSided: true })
      );
    }
    for (const side of [-1, 1]) {
      const step = side === -1 ? stepL : stepR;
      const hy = side * 7.2;
      mb.limb([0.8, hy * 0.9, 5.2], [2.0 + step * 0.5, hy, 2.8], 3.7, 3.2, c('#fed7aa'), 1.9);
      mb.limb([2.0 + step * 0.5, hy, 3.0], [3.0 + step, hy, -0.8], 3.3, 2.5, c('#facc15'), 2.0);
      mb.sphere(2.8 + step * 0.5, hy, 3.4, 2.5, c('#14161d'), spOpt({ outline: 1.5 }));
      mb.limb([3.0 + step, hy, -1.0], [6.8 + step, hy, -1.4], 2.2, 1.9, c('#14161d'), 1.7);
    }
  } else if (hero === 'BOOMERANG') {
    // DRAGON-SCALE RANGER SKIRT: Vivid Emerald & Mint scale hip tassets + Amber-Gold boots
    for (const side of [-1, 1]) {
      addDiamondScale(mb, 3.2, side * 7.8, 4.6, 3.2, 3.2, 2.0, '#14161d', hitFlash);
      addDiamondScale(mb, 6.4, side * 4.5, 4.2, 2.6, 2.8, 2.2, '#34d399', hitFlash);
      const step = (side === -1 ? stepL : stepR) * 1.1;
      const hy = side * 6.8;
      mb.limb([0.6, hy * 0.92, 5.0], [2.4 + step, hy, -0.8], 3.4, 2.4, c('#14161d'), 1.85);
      addArmorFrustum(mb, 2.2 + step * 0.55, hy, -0.4, 4.4, 2.8, 2.7, 3.4, 3.2, 6, c('#14161d'), c('#f59e0b'), hitFlash, { outline: 1.65 });
      mb.sphere(3.6 + step * 0.5, hy, 4.1, 1.6, c('#facc15'), spOpt({ outline: 1.3 }));
      mb.limb([2.4 + step, hy, -1.0], [6.2 + step, hy, -1.4], 2.2, 1.8, c('#14161d'), 1.7);
    }
  } else if (hero === 'LYRE') {
    // PLEATED CHITON TOGA: Bright Pearl-Ivory & Rose-Magenta silk with Sun-Gold & Aqua trim
    addArmorFrustum(mb, 0, 0, -1.2, 7.2, 10.6, 10.2, 7.8, 7.6, 10, c('#fffbeb'), c('#fef3c7'), hitFlash, { outline: 1.9 });
    mb.poly(
      [
        [4.5, -5.5, 6.8],
        [7.5, -1.5, 6.8],
        [9.8, 2.8, -1.0],
        [4.5, -2.5, -1.0],
      ],
      c('#f43f5e'),
      polyOpt({ outline: 1.6, doubleSided: true })
    );
    for (const side of [-1, 1]) {
      const step = side === -1 ? stepL : stepR;
      mb.sphere(4.6 + step * 0.6, side * 5.2, -1.0, 2.0, c('#facc15'), spOpt({ outline: 1.5 }));
    }
  } else if (hero === 'GAUNTLETS') {
    // GLADIATOR WAIST TASSETS: Cobalt-Blue & Sun-Gold manica plates + Scarlet banner
    for (const side of [-1, 1]) {
      const step = side === -1 ? stepL : stepR;
      const hy = side * 7.8;
      mb.limb([0.8, hy * 0.9, 5.0], [2.8 + step, hy, -0.8], 4.4, 3.4, c('#fed7aa'), 2.1);
      mb.limb([2.4 + step * 0.85, hy, 1.0], [2.9 + step, hy, -0.5], 3.9, 3.7, c('#14161d'), 1.9);
      mb.limb([2.8 + step, hy, -1.0], [6.6 + step, hy, -1.4], 2.6, 2.3, c('#d97706'), 1.8);
      mb.poly(
        [
          [3.5, side * 6.8, 6.2],
          [1.5, side * 10.6, 5.6],
          [2.0, side * 11.4, 1.6],
          [5.2, side * 7.8, 1.8],
        ],
        c('#14161d'),
        polyOpt({ outline: 1.7, doubleSided: true })
      );
    }
    mb.poly([[6.5, -4.5, 5.6], [11.2, 0, 5.6], [6.5, 4.5, 5.6], [8.8, 0, 0.2]], c('#ef4444'), polyOpt({ outline: 1.8, doubleSided: true }));
  } else if (hero === 'SWORD') {
    // CYBER-VALKYRIE HIP TASSETS: Electric Cobalt & Cyan tassets + Platinum-Azure greaves
    for (const side of [-1, 1]) {
      mb.poly(
        [
          [5.0, side * 5.6, 6.8],
          [1.5, side * 11.2, 6.4],
          [-2.0, side * 12.6, 2.4],
          [5.2, side * 8.2, 2.2],
        ],
        c('#14161d'),
        polyOpt({ outline: 1.75, doubleSided: true })
      );
      const step = side === -1 ? stepL : stepR;
      const hy = side * 7.2;
      mb.limb([0.8, hy * 0.9, 4.8], [2.8 + step, hy, -1], 3.8, 3.0, c('#0284c7'), 2.0);
      mb.poly(
        [
          [6.8 + step * 0.6, hy, 4.2],
          [3.2 + step * 0.6, hy - 2.6, 3.2],
          [3.6 + step, hy - 2.2, -1.2],
          [7.4 + step, hy, -1.0],
        ],
        c('#f1f5f9'),
        polyOpt({ outline: 1.7, doubleSided: true })
      );
      mb.poly(
        [
          [6.8 + step * 0.6, hy, 4.2],
          [3.2 + step * 0.6, hy + 2.6, 3.2],
          [3.6 + step, hy + 2.2, -1.2],
          [7.4 + step, hy, -1.0],
        ],
        c('#14161d'),
        polyOpt({ outline: 1.7, doubleSided: true })
      );
    }
  } else if (hero === 'SLINGSHOT') {
    // SEA-CAPTAIN COAT TAILS: Bright Aegean Turquoise & Obsidian-trimmed cuffed deck boots
    for (const side of [-1, 1]) {
      const step = side === -1 ? stepL : stepR;
      const hy = side * 7.2;
      mb.poly(
        [
          [-1, side * 4.5, 6.0],
          [-6.5, side * 9.8, 2.0],
          [2.0, side * 9.4, 1.4],
          [5.2, side * 5.2, 5.4],
        ],
        c('#14161d'),
        polyOpt({ outline: 1.8, doubleSided: true })
      );
      mb.limb([0.8, hy * 0.9, 4.8], [2.8 + step, hy, -0.8], 3.6, 2.8, c('#14b8a6'), 1.9);
      addArmorFrustum(mb, 2.6 + step * 0.6, hy, -0.6, 3.6, 3.0, 2.8, 3.7, 3.5, 6, c('#14161d'), c('#f97316'), hitFlash, { outline: 1.7 });
      mb.limb([2.8 + step, hy, -1.0], [6.6 + step, hy, -1.4], 2.4, 2.0, c('#14161d'), 1.75);
    }
  } else {
    // WHIP — SKY-DRAGOON HUSSAR SKIRT FLAPS: Blazing Scarlet & Obsidian-Azure riding boots
    for (const side of [-1, 1]) {
      mb.poly(
        [
          [2.0, side * 5.5, 6.4],
          [-5.5, side * 9.5, 2.4],
          [3.5, side * 9.2, 1.8],
          [6.5, side * 4.8, 6.0],
        ],
        c('#ef4444'),
        polyOpt({ outline: 1.75, doubleSided: true })
      );
      const step = side === -1 ? stepL : stepR;
      const hy = side * 7.2;
      mb.limb([0.8, hy * 0.9, 4.8], [2.8 + step, hy, -0.8], 3.7, 2.7, c('#14161d'), 1.9);
      addArmorFrustum(mb, 2.4 + step * 0.55, hy, -0.6, 4.4, 2.9, 2.8, 3.6, 3.4, 6, c('#14161d'), c('#ef4444'), hitFlash, { outline: 1.7 });
      mb.cone(1.6 + step, hy, 0.4, -2.0 + step, hy, 1.8, 1.1, c('#facc15'), 1.3);
      mb.limb([2.8 + step, hy, -1.0], [6.6 + step, hy, -1.4], 2.4, 2.0, c('#14161d'), 1.75);
    }
  }

  // ------------------------------------------------------------
  // 2. HERO-SPECIFIC TORSO, ARMOR, BACK GEAR, HEAD & ARMS
  // ------------------------------------------------------------
  if (hero === 'SWORD') {
    // ACHILLES: Vibrant Azure, Electric Cyan, Obsidian-Black & Pearl Valkyrie Plate + Left-Arm 3D Hexagonal Buckler
    addArmorFrustum(mb, -0.5, 0, 5.0, 9.2, 6.2, 6.8, 7.6, 8.2, 6, c('#14161d'), c('#3b82f6'), hitFlash, { outline: 1.85 });
    mb.poly([[11.8, 0, 11.2], [4.5, -8.8, 14.2], [2.2, -5.8, 6.0], [8.2, 0, 5.4]], c('#f8fafc'), polyOpt({ outline: 2.1, doubleSided: true }));
    mb.poly([[11.8, 0, 11.2], [4.5, 8.8, 14.2], [2.2, 5.8, 6.0], [8.2, 0, 5.4]], c('#e0f2fe'), polyOpt({ outline: 2.1, doubleSided: true }));
    mb.poly([[11.8, 0, 11.2], [4.5, -8.8, 14.2], [-4.5, -6.8, 14.6], [-3.8, 0, 15.8]], c('#14161d'), polyOpt({ outline: 2.0, doubleSided: true }));
    mb.poly([[11.8, 0, 11.2], [4.5, 8.8, 14.2], [-4.5, 6.8, 14.6], [-3.8, 0, 15.8]], c('#14161d'), polyOpt({ outline: 2.0, doubleSided: true }));
    mb.poly([[-3.8, 0, 15.8], [-4.5, -6.8, 14.6], [-4.8, -5.4, 5.6], [-4.8, 5.4, 5.6], [-4.5, 6.8, 14.6]], c('#0ea5e9'), polyOpt({ outline: 2.0, doubleSided: true }));
    // Crimson, obsidian & gold heroic waist belt sash
    mb.limb([6.5, -7.2, 5.8], [6.5, 7.2, 5.8], 2.1, 2.1, c('#14161d'), 1.6);
    mb.sphere(9.4, 0, 5.8, 2.1, c('#facc15'), spOpt({ outline: 1.4 }));
    for (let lv = 0; lv < 3; lv++) {
      const lz = 6.2 + lv * 2.2;
      mb.poly([[9.6 - lv * 0.3, 0, lz + 0.8], [5.8, -5.8, lz + 1.8], [5.8, -5.8, lz + 0.4], [9.6 - lv * 0.3, 0, lz - 0.5]], c('#22d3ee'), polyOpt({ outline: 1.5, doubleSided: true }));
      mb.poly([[9.6 - lv * 0.3, 0, lz + 0.8], [5.8, 5.8, lz + 1.8], [5.8, 5.8, lz + 0.4], [9.6 - lv * 0.3, 0, lz - 0.5]], c('#facc15'), polyOpt({ outline: 1.5, doubleSided: true }));
    }
    mb.limb([12.0, 0, 11.2], [8.2, 0, 5.2], 1.25, 0.9, c('#22d3ee'), 1.4);

    // Swept-back 3-Blade Valkyrie Wing-Mantles rising off shoulders
    const isPyreLeaping = airborneZ > 2;
    for (const side of [-1, 1]) {
      for (let w = 0; w < 3; w++) {
        mb.poly(
          [
            [2.0 - w * 1.4, side * 8.8, 13.6],
            [-6.5 - w * 2.5, side * (16.8 + w * 1.6), 22.0 - w * 2.5],
            [-8.5 - w * 1.8, side * (11.5 + w), 14.6 - w * 2.2],
          ],
          c(isPyreLeaping ? (w === 0 ? '#fef08a' : w === 1 ? '#f97316' : '#dc2626') : (w === 0 ? '#f8fafc' : w === 1 ? '#14161d' : '#38bdf8')),
          polyOpt({ outline: 1.75, doubleSided: true, unlit: isPyreLeaping || hitFlash })
        );
      }
    }

    // Faceted Angular Corinthian Barbute Knight Helm (Pearl + Gold V-prow + Obsidian Visor & Cheek Plates)
    addArmorFrustum(mb, 1.5, 0, 14.8, 25.0, 7.6, 7.4, 5.6, 5.2, 6, c('#f8fafc'), c('#14161d'), hitFlash, { outline: 2.2, capTop: true, capColor: '#facc15' });
    mb.poly([[6.2, -5.8, 19.2], [10.0, 0, 20.6], [6.2, 5.8, 19.2], [8.8, 0, 23.2]], c('#facc15'), polyOpt({ outline: 1.8, doubleSided: true }));
    mb.poly([[6.2, -5.8, 19], [9.8, -3.2, 14.2], [4.8, -5.4, 14.0]], c('#38bdf8'), polyOpt({ outline: 1.7, doubleSided: true }));
    mb.poly([[6.2, 5.8, 19], [9.8, 3.2, 14.2], [4.8, 5.4, 14.0]], c('#38bdf8'), polyOpt({ outline: 1.7, doubleSided: true }));
    mb.poly(
      [
        [8.2, -4.8, 20.4],
        [10.8, 0, 20.8],
        [8.2, 4.8, 20.4],
        [8.5, 4.0, 15.6],
        [10.2, 0, 16.4],
        [8.5, -4.0, 15.6],
      ],
      c('#0a0a0c'),
      polyOpt({ outline: 1.4, unlit: true, doubleSided: true })
    );
    mb.sphere(10.2, -2.3, 18.6, 1.5, c('#67e8f9'), { outline: 0, unlit: true, specular: false });
    mb.sphere(10.2, 2.3, 18.6, 1.5, c('#67e8f9'), { outline: 0, unlit: true, specular: false });

    armorPrism(mb, 2.0, 0, 26.4, 4.2, 1.3, 1.5, c('#facc15'), { outline: 1.7, unlit: hitFlash });
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      mb.sphere(
        6.8 - t * 16.5,
        0,
        28.2 - t * 6.0,
        3.2 - t * 0.45,
        c(i % 2 === 0 ? '#22d3ee' : '#2563eb'),
        spOpt({ outline: 1.7 })
      );
    }

    // Left Aspis Buckler Arm (-y side) holding upright 3D Hexagonal Kite Shield on forearm
    mb.limb([0, -10.5, 11.2], [6.2, -13.6, 9.8], 3.0, 2.6, c('#2563eb'), 1.9);
    drawHeld3DShield(
      mb,
      8.0,
      -15.2,
      10.4,
      -0.95,
      0.22,
      5.8,
      7.4,
      'HEX',
      '#0284c7',
      '#facc15',
      '#38bdf8',
      hitFlash,
      { gripFrom: [6.2, -13.6, 9.8] }
    );

    // Main-hand swinging 3D Gladius (+y side) with pointed Valkyrie elbow-blade vambrace
    const isBladestorm = bladestormActive && bladestormAngle !== undefined;
    let swordOffset = 0.65;
    if (isBladestorm) {
      swordOffset = bladestormAngle - angle;
    } else if (isPyreLeaping) {
      swordOffset = -0.35 + Math.sin(time * 14) * 0.12;
    } else if (attackTimer > 0) {
      swordOffset = comboStep === 2 ? -1.15 + atkProgress * 2.3 : 1.15 - atkProgress * 2.3;
    }
    const sx0 = isBladestorm ? Math.cos(swordOffset) * 10.5 : isPyreLeaping ? 7 : 4;
    const sy0 = isBladestorm ? Math.sin(swordOffset) * 10.5 : isPyreLeaping ? 9.5 : 11.5;
    const swordZ = isPyreLeaping ? 19.5 : 9.5;
    const swordRot = angle + swordOffset;
    const dx = Math.cos(swordOffset);
    const dy = Math.sin(swordOffset);
    const px = -dy;
    const py = dx;
    const lenScale = isBladestorm ? 1.24 : isPyreLeaping ? 1.15 : 1;
    const pt = (along: number, side: number, z: number): Vec3 => [
      sx0 + dx * along * lenScale + px * side,
      sy0 + dy * along * lenScale + py * side,
      z + (isPyreLeaping ? 10.0 : 0),
    ];

    if (isBladestorm) {
      mb.limb([0, Math.sin(swordOffset) * 6.5, 11.0], [sx0, sy0, 10.0], 3.2, 2.8, c('#f1f5f9'), 2.0);
    } else {
      mb.limb([0, 11.0, 11.0], [sx0, sy0, swordZ], 3.2, 2.8, c('#f1f5f9'), 2.0);
      mb.poly([[1.5, 11.6, 10.6], [-4.5, 15.2, 13.8], [3.5, 12.6, 9.2]], c(isPyreLeaping ? '#f97316' : '#38bdf8'), polyOpt({ outline: 1.5, doubleSided: true }));
    }
    mb.sphere(sx0 - dx * 2, sy0 - dy * 2, swordZ, 3.0, c('#facc15'), spOpt({ outline: 2 }));
    mb.limb(pt(0, 0, 9.5), pt(9, 0, 9.5), 2.2, 2.2, c('#b45309'), 2.0);
    mb.poly([pt(8, -8.5, 10.5), pt(13.5, -6.5, 10.5), pt(13.5, 6.5, 10.5), pt(8, 8.5, 10.5)], c(isPyreLeaping ? '#fb923c' : elementMeta ? elementMeta.color : '#facc15'), polyOpt({ outline: 2.1, doubleSided: true }));
    const bladeCol = c(isPyreLeaping ? '#fef08a' : elementMeta ? elementMeta.glowColor : '#f8fafc');
    const bladeShade = c(isPyreLeaping ? '#ef4444' : elementMeta ? elementMeta.color : '#38bdf8');
    mb.poly([pt(12, 0, 11.2), pt(40, 0, 11.2), pt(48, 0, 9.8), pt(40, 3.6, 9.3), pt(12, 4.4, 9.3)], bladeCol, polyOpt({ outline: 2.0, doubleSided: true }));
    mb.poly([pt(12, 0, 11.2), pt(40, 0, 11.2), pt(48, 0, 9.8), pt(40, -3.6, 9.3), pt(12, -4.4, 9.3)], bladeShade, polyOpt({ outline: 2.0, doubleSided: true }));

    if (isBladestorm && !hitFlash) {
      for (const [lag, trailCol, zOff] of [
        [-0.55, elementMeta ? elementMeta.glowColor : '#38bdf8', 0.4] as const,
        [-1.12, elementMeta ? elementMeta.color : '#facc15', -0.4] as const,
      ]) {
        const ta = swordOffset + lag;
        const tdx = Math.cos(ta);
        const tdy = Math.sin(ta);
        const tpx = -tdy;
        const tpy = tdx;
        const tsx = tdx * 10.5;
        const tsy = tdy * 10.5;
        const tpt = (along: number, side: number, z: number): Vec3 => [
          tsx + tdx * along * 1.18 + tpx * side,
          tsy + tdy * along * 1.18 + tpy * side,
          z + zOff,
        ];
        mb.poly(
          [tpt(14, 0, 10.8), tpt(44, 0, 10.2), tpt(36, 3.8, 9.2), tpt(14, 3.8, 9.2)],
          trailCol,
          polyOpt({ outline: 1.4, doubleSided: true, unlit: true })
        );
      }
    }

    if (element === 'FIRE' && !hitFlash) {
      for (let f = 0; f < 4; f++) {
        const flick = Math.sin(time * 22 + f * 1.8) * 2.5;
        const base = pt(16 + f * 7.5, -2, 11);
        mb.cone(base[0], base[1], base[2], base[0] + px * (5 + Math.abs(flick)), base[1] + py * (5 + Math.abs(flick)), base[2] + 5, 2.6, f % 2 === 0 ? '#f97316' : '#facc15', 1.5);
      }
    } else if (element === 'ICE' && !hitFlash) {
      for (const [ax, ay] of [[19, -4.2], [30, 4.2], [38, -3.5]]) {
        const b = pt(ax, ay, 10.5);
        mb.cone(b[0], b[1], b[2], b[0] + px * (ay < 0 ? -5.5 : 5.5), b[1] + py * (ay < 0 ? -5.5 : 5.5), b[2] + 4, 2.1, '#bae6fd', 1.4);
      }
    } else if (element === 'VENOM' && !hitFlash) {
      for (let v = 0; v < 3; v++) {
        const drip = (Math.sin(time * 10 + v * 2.1) + 1) * 2.1;
        const vp = pt(21 + v * 9, 4.5 + drip, 9.2);
        mb.sphere(vp[0], vp[1], vp[2], 2.2, '#22c55e', { outline: 1.4 });
      }
    } else if ((element === 'LIGHTNING' || element === 'WATER') && !hitFlash) {
      const tip = pt(45, 0, 10.5);
      mb.custom(tip[0], tip[1], tip[2], 3, (c2d, sx, sy, s) => {
        c2d.save();
        c2d.translate(sx, sy);
        c2d.rotate(swordRot);
        c2d.strokeStyle = element === 'LIGHTNING' ? '#fef08a' : '#22d3ee';
        c2d.lineWidth = 2.2;
        c2d.beginPath();
        c2d.moveTo(-26 * s, -2 * s);
        c2d.lineTo(-16 * s, 4.5 * s);
        c2d.lineTo(-8 * s, -4.5 * s);
        c2d.lineTo(2 * s, 1 * s);
        c2d.stroke();
        c2d.restore();
      });
    }
  } else if (hero === 'BOOMERANG') {
    // ATALANTA: Vivid Emerald, Jade, Mint & Warm Amber-Gold Dragon-Scale Mail + Forearm Crescent Buckler
    addArmorFrustum(mb, 0, 0, 5.2, 14.6, 6.2, 6.6, 8.2, 8.6, 8, c('#10b981'), c('#14161d'), hitFlash, { outline: 2.0 });
    for (let row = 0; row < 2; row++) {
      const rz = 9.0 + row * 3.0;
      for (let col = -1; col <= 1; col++) {
        addDiamondScale(mb, 6.4 - Math.abs(col) * 1.4, col * 3.6, rz, 2.2, 2.2, 2.0, (row + col) % 2 === 0 ? '#34d399' : '#facc15', hitFlash);
      }
    }
    mb.limb([5.4, -6.6, 13.6], [7.8, 5.8, 6.0], 1.55, 1.45, c('#14161d'), 1.55);
    mb.limb([5.4, 6.6, 13.6], [7.8, -5.8, 6.0], 1.55, 1.45, c('#14161d'), 1.55);
    mb.sphere(8.4, 0, 9.8, 2.1, c('#facc15'), spOpt({ outline: 1.5 }));
    addDiamondScale(mb, 1.2, -9.0, 14.2, 3.0, 2.8, 1.4, '#14161d', hitFlash);
    addDiamondScale(mb, 1.2, 9.0, 14.2, 3.0, 2.8, 1.4, '#14161d', hitFlash);

    mb.limb([-7, -7.5, 5.5], [-12.5, -3.5, 17.5], 3.8, 4.2, c('#f59e0b'), 2.1);
    mb.cone(-12.5, -4.2, 17.8, -14.5, -5.5, 22.8, 1.5, c('#facc15'), 1.4);
    mb.cone(-12.5, -2.2, 17.8, -14.8, -1.5, 23.2, 1.5, c('#f43f5e'), 1.4);

    // Pointed Vivid Emerald Huntress Hood + Mint Trim + Golden Stag Antlers
    mb.sphere(1.8, 0, 18.4, 7.8, c('#10b981'), spOpt({ hiColor: '#6ee7b7', loColor: '#10b981', outline: 2.3 }));
    mb.cone(0, 0, 22.5, -9.5, 0, 26.8, 4.8, c('#10b981'), 1.9);
    mb.sphere(4.6, 0, 17.8, 5.8, c('#fde68a'), spOpt({ outline: 1.8 }));
    for (const side of [-1, 1]) {
      mb.limb([2, side * 5.2, 22.5], [-2, side * 10.8, 28.5], 1.6, 1.1, c('#facc15'), 1.6);
      mb.cone(-0.5, side * 8.2, 25.8, 3.5, side * 11.2, 30.8, 1.1, c('#fef08a'), 1.3);
    }
    const tailWag = Math.sin(time * 9 + stride) * 2.5;
    mb.limb([-5, 0, 18.5], [-15, tailWag, 14], 3.2, 1.6, c('#ea580c'), 1.9);
    mb.sphere(9.5, -2.2, 18.4, 1.4, c('#6ee7b7'), { outline: 0, unlit: true, specular: false });
    mb.sphere(9.5, 2.2, 18.4, 1.4, c('#6ee7b7'), { outline: 0, unlit: true, specular: false });

    // Bare nimble throwing arms + silver left vambrace gripping 3D Crescent-Moon Arm Buckler
    mb.limb([1, -9.2, 11.2], [8.2, -12.4, 9.6], 2.5, 2.1, c('#fde68a'), 1.8);
    mb.limb([5.0, -10.8, 10.4], [8.2, -12.4, 9.6], 2.8, 2.6, c('#f1f5f9'), 1.7);
    drawHeld3DShield(
      mb,
      9.2,
      -13.8,
      10.2,
      -1.1,
      0.24,
      5.0,
      6.8,
      'CRESCENT',
      '#10b981',
      '#f1f5f9',
      '#facc15',
      hitFlash,
      { gripFrom: [8.2, -12.4, 9.6] }
    );

    mb.limb([1, 9.0, 11.2], [11.5, 11.8, 10.2], 2.7, 2.3, c('#fde68a'), 1.9);
    mb.limb([6.5, 10.6, 10.6], [9.8, 11.4, 10.3], 2.8, 2.6, c('#d97706'), 1.7);
    if (!weaponOut) {
      const boomRot = attackTimer > 0 ? 1.25 : 0.35;
      mb.custom(14.5, 12, 11, 3, (c2d, sx, sy, s) => {
        c2d.save();
        c2d.translate(sx, sy);
        c2d.rotate(angle + boomRot);
        c2d.scale(s, s);
        if (elementMeta && !hitFlash) {
          c2d.strokeStyle = elementMeta.glowColor;
          c2d.lineWidth = 4.8;
          c2d.globalAlpha *= 0.55;
          c2d.beginPath();
          c2d.moveTo(-6, -13);
          c2d.quadraticCurveTo(11, 0, -6, 13);
          c2d.stroke();
          c2d.globalAlpha = 1;
        }
        c2d.fillStyle = hitFlash ? '#ffffff' : elementMeta ? elementMeta.color : '#facc15';
        c2d.strokeStyle = '#15803d';
        c2d.lineWidth = 1.6;
        c2d.beginPath();
        c2d.moveTo(-6, -13);
        c2d.quadraticCurveTo(11.5, 0, -6, 13);
        c2d.quadraticCurveTo(2, 0, -6, -13);
        c2d.closePath();
        c2d.fill();
        c2d.stroke();
        if (!hitFlash) {
          c2d.strokeStyle = '#f43f5e';
          c2d.lineWidth = 2.8;
          c2d.beginPath();
          c2d.moveTo(0, -3);
          c2d.lineTo(1.5, 3);
          c2d.stroke();
        }
        c2d.restore();
      });
    }
  } else if (hero === 'SLINGSHOT') {
    // ODYSSEUS: Aegean Turquoise, Bright Aqua, Coral-Orange & Sun-Gold Naval Admiral Plate
    addArmorFrustum(mb, 0, 0, 5.2, 14.8, 9.6, 10.2, 8.2, 8.6, 8, c('#2dd4bf'), c('#14161d'), hitFlash, { outline: 2.0 });
    mb.poly([[7.8, -5.8, 14.4], [9.6, -1.6, 13.8], [8.8, -2.5, 5.4], [5.8, -7.2, 6.2]], c('#14161d'), polyOpt({ outline: 1.8, doubleSided: true }));
    mb.poly([[7.8, 5.8, 14.4], [9.6, 1.6, 13.8], [8.8, 2.5, 5.4], [5.8, 7.2, 6.2]], c('#5eead4'), polyOpt({ outline: 1.8, doubleSided: true }));
    mb.poly([[4.8, -6.2, 14.8], [0.5, -7.5, 19.2], [-4.5, -4.5, 18.8], [-3.2, -5.8, 14.4]], c('#f97316'), polyOpt({ outline: 1.7, doubleSided: true }));
    mb.poly([[4.8, 6.2, 14.8], [0.5, 7.5, 19.2], [-4.5, 4.5, 18.8], [-3.2, 5.8, 14.4]], c('#f97316'), polyOpt({ outline: 1.7, doubleSided: true }));
    for (let b = 0; b < 3; b++) {
      mb.sphere(9.8 - b * 0.4, -2.2 + b * 0.4, 12.6 - b * 2.4, 1.15, c('#facc15'), spOpt({ outline: 1.1 }));
      mb.sphere(9.8 - b * 0.4, 2.4 - b * 0.4, 12.6 - b * 2.4, 1.15, c('#facc15'), spOpt({ outline: 1.1 }));
    }

    mb.sphere(-3.6, -12.6, 7.6, 3.4, c('#14161d'), spOpt({ outline: 1.8 }));
    mb.sphere(-2.5, -12.6, 10.8, 2.5, c('#facc15'), spOpt({ outline: 1.6 }));

    mb.sphere(-0.5, -11.4, 12.0, 4.4, c('#f97316'), spOpt({ hiColor: '#fed7aa', loColor: '#ea580c', outline: 2.0 }));
    mb.limb([-0.5, -14.2, 12.0], [2.4, -12.8, 14.8], 1.4, 1.0, c('#2dd4bf'), 1.4);
    mb.limb([2.4, -12.8, 14.8], [-2.5, -10.8, 15.2], 1.1, 0.9, c('#5eead4'), 1.3);

    mb.limb([-1.5, 8.6, 13.8], [1.5, 13.2, 12.6], 2.2, 2.6, c('#facc15'), 1.8);
    for (let ts = -1; ts <= 1; ts++) {
      mb.cone(ts * 1.6, 13.2, 12.4, ts * 2.0, 14.2, 7.6, 1.15, c('#facc15'), 1.3);
    }

    addArmorFrustum(mb, 2, 0, 18.8, 28.6, 8.2, 7.8, 2.4, 2.4, 8, c('#14161d'), c('#ea580c'), hitFlash, { outline: 2.0, capTop: true, capColor: '#facc15' });
    mb.sphere(5.5, 0, 17.4, 5.6, c('#fed7aa'), spOpt({ outline: 1.7 }));
    mb.cone(6.5, -1.8, 16.2, 9.6, -2.5, 12.2, 3.0, c('#ea580c'), 1.6);
    mb.cone(6.5, 1.8, 16.2, 9.6, 2.5, 12.2, 3.0, c('#ea580c'), 1.6);
    mb.sphere(9.8, -2.3, 18.4, 1.4, c('#5eead4'), { outline: 0, unlit: true, specular: false });
    mb.sphere(9.8, 2.3, 18.4, 1.4, c('#5eead4'), { outline: 0, unlit: true, specular: false });
    mb.poly([[2.0, 0, 28.6], [-8.5, 0, 26.2], [-4.5, 0, 22.0]], c('#2dd4bf'), polyOpt({ outline: 1.8, doubleSided: true }));

    const drawPull = attackTimer > 0 ? 0 : 6;
    mb.limb([2, 11, 10], [13, 2.5, 10.5], 3.2, 2.7, c('#14b8a6'), 1.9);
    mb.limb([2, -11, 10], [16 - drawPull, -1, 11], 3.0, 2.6, c('#14b8a6'), 1.9);
    addArmorFrustum(mb, 9.5, 5.2, 8.5, 11.8, 2.8, 2.8, 3.3, 3.3, 6, c('#14161d'), c('#facc15'), hitFlash, { outline: 1.5 });
    addArmorFrustum(mb, 9.8 - drawPull * 0.5, -5.0, 8.8, 12.0, 2.7, 2.7, 3.2, 3.2, 6, c('#14161d'), c('#facc15'), hitFlash, { outline: 1.5 });

    const forkCol = c(elementMeta ? elementMeta.color : '#f59e0b');
    mb.limb([11, 0, 9], [18, 0, 10.5], 2.2, 2.0, forkCol, 2.1);
    mb.limb([18, 0, 10.5], [25, -9.5, 13], 1.9, 1.7, forkCol, 2.1);
    mb.limb([18, 0, 10.5], [25, 9.5, 13], 1.9, 1.7, forkCol, 2.1);

    mb.custom(16, 0, 12, 3, (c2d, sx, sy, s) => {
      c2d.save();
      c2d.translate(sx, sy);
      c2d.rotate(angle);
      c2d.scale(s, s);
      c2d.strokeStyle = hitFlash ? '#ffffff' : elementMeta ? elementMeta.glowColor : '#fef08a';
      c2d.lineWidth = 2.4;
      c2d.beginPath();
      c2d.moveTo(9, -9.5);
      c2d.lineTo(-drawPull, 0);
      c2d.lineTo(9, 9.5);
      c2d.stroke();

      if (attackTimer <= 0 && !hitFlash) {
        if (elementMeta) {
          c2d.fillStyle = elementMeta.glowColor;
          c2d.beginPath();
          c2d.arc(-drawPull, 0, 5.0 + Math.sin(time * 18) * 0.7, 0, Math.PI * 2);
          c2d.fill();
        }
        c2d.fillStyle = elementMeta ? elementMeta.color : '#2dd4bf';
        c2d.strokeStyle = '#0f766e';
        c2d.lineWidth = 1.4;
        c2d.beginPath();
        c2d.arc(-drawPull, 0, 3.4, 0, Math.PI * 2);
        c2d.fill();
        c2d.stroke();
      }
      c2d.restore();
    });

    if (elementMeta && !hitFlash) {
      mb.sphere(25, -9.5, 13, 2.5, elementMeta.glowColor, { outline: 1.5, unlit: true });
      mb.sphere(25, 9.5, 13, 2.5, elementMeta.glowColor, { outline: 1.5, unlit: true });
    }
  } else if (hero === 'SCYTHE') {
    // THANATOS: Electric Amethyst-Violet, Blazing Scarlet-Pink & Ivory-Gold Bone-Cage Armor
    const wingFlap = Math.sin(time * 5.2) * 3.5;
    for (const side of [-1, 1]) {
      mb.poly(
        [
          [-3, side * 5, 12],
          [-16, side * 24, 22 + wingFlap],
          [-23, side * 17, 12 + wingFlap * 0.5],
          [-11, side * 9, 7],
        ],
        c('#8b5cf6'),
        polyOpt({ outline: 2.2, doubleSided: true })
      );
      mb.poly(
        [
          [-6, side * 8, 12],
          [-20, side * 25, 17 + wingFlap],
          [-15, side * 15, 9],
        ],
        c('#fb7185'),
        polyOpt({ outline: 1.7, doubleSided: true })
      );
    }

    mb.limb([-4.5, 0, 5.2], [-4.5, 0, 16.5], 2.5, 2.2, c('#14161d'), 2.0);
    for (let sp = 0; sp < 4; sp++) {
      mb.cone(-5.2, 0, 7.0 + sp * 2.8, -10.5, 0, 8.6 + sp * 3.0, 1.5, c(sp % 2 === 0 ? '#14161d' : '#ef4444'), 1.4);
    }
    mb.sphere(2.5, 0, 10.6, 3.8 + Math.sin(time * 8) * 0.35, c('#ec4899'), { outline: 1.6, unlit: true, specular: false });
    for (let rb = 0; rb < 3; rb++) {
      const rz = 13.4 - rb * 2.6;
      const rw = 8.4 - rb * 0.8;
      for (const side of [-1, 1]) {
        mb.limb([-3.8, side * 2.4, rz], [3.5, side * rw, rz - 0.3], 1.45, 1.25, c('#fef3c7'), 1.4);
        mb.limb([3.5, side * rw, rz - 0.3], [7.8, side * 2.6, rz - 0.8], 1.25, 1.0, c('#fde68a'), 1.35);
      }
    }

    const hoverZ = Math.sin(time * 4.5) * 0.9;
    for (const side of [-1, 1]) {
      mb.poly(
        [
          [3.5, side * 10.8, 15.8 + hoverZ],
          [-3.0, side * 16.5, 22.8 + hoverZ],
          [-7.5, side * 12.2, 12.5 + hoverZ],
          [-1.5, side * 12.8, 15.2 + hoverZ],
        ],
        c('#14161d'),
        polyOpt({ outline: 1.85, doubleSided: true })
      );
      mb.poly(
        [
          [-1.5, side * 12.8, 15.2 + hoverZ],
          [-3.0, side * 16.5, 22.8 + hoverZ],
          [-5.5, side * 14.5, 18.0 + hoverZ],
        ],
        c('#ef4444'),
        polyOpt({ outline: 1.5, doubleSided: true })
      );
    }

    const lanternSway = Math.sin(time * 6.5) * 1.5;
    mb.cone(-4.8, -14.5 + lanternSway, 10.8, -4.8, -14.5 + lanternSway, 5.2, 2.6, c('#14161d'), 1.7);
    mb.sphere(-4.8, -14.5 + lanternSway, 7.6, 2.2, c('#f472b6'), { outline: 0, unlit: true, specular: false });

    addArmorFrustum(mb, 0.8, 0, 15.2, 24.8, 8.0, 8.2, 5.2, 5.4, 6, c('#8b5cf6'), c('#14161d'), hitFlash, { outline: 2.1, capTop: true, capColor: '#fb7185' });
    mb.cone(0.5, 0, 23.0, -9.5, 0, 28.5, 5.2, c('#f43f5e'), 2.0);
    mb.poly([[9.8, 0, 19.6], [7.2, -5.0, 20.6], [6.5, -3.5, 14.8], [9.5, 0, 14.4]], c('#fef3c7'), polyOpt({ outline: 1.7, doubleSided: true }));
    mb.poly([[9.8, 0, 19.6], [7.2, 5.0, 20.6], [6.5, 3.5, 14.8], [9.5, 0, 14.4]], c('#fde68a'), polyOpt({ outline: 1.7, doubleSided: true }));
    for (const side of [-1, 1]) {
      const hMid: Vec3 = [1, side * 8.5, 26.2];
      mb.limb([2, side * 5.2, 23.2], hMid, 2.5, 1.9, c('#a855f7'), 1.8);
      mb.cone(hMid[0], hMid[1], hMid[2], -5, side * 13.5, 30.2, 1.9, c('#fb7185'), 1.7);
    }
    mb.sphere(9.8, -2.3, 19.2, 1.5, c('#f472b6'), { outline: 0, unlit: true, specular: false });
    mb.sphere(9.8, 2.3, 19.2, 1.5, c('#f472b6'), { outline: 0, unlit: true, specular: false });

    mb.limb([1, -9.8, 11], [8.5, -11.5, 10], 2.1, 1.8, c('#fef3c7'), 1.8);
    mb.cone(8.5, -11.5, 10, 12.5, -12.4, 9.2, 1.4, c('#fb7185'), 1.4);
    mb.limb([1, 10, 11], [9, 12, 11], 2.2, 1.9, c('#fef3c7'), 1.85);
    if (!weaponOut) {
      const scytheRot = attackTimer > 0 ? 1.15 : 0.25;
      mb.custom(10, 12, 11, 3, (c2d, sx, sy, s) => {
        c2d.save();
        c2d.translate(sx, sy);
        c2d.rotate(angle + scytheRot);
        c2d.scale(s, s);
        c2d.strokeStyle = '#581c87';
        c2d.lineWidth = 4.6;
        c2d.lineCap = 'round';
        c2d.beginPath();
        c2d.moveTo(-18, 0);
        c2d.lineTo(24, 0);
        c2d.stroke();
        c2d.strokeStyle = hitFlash ? '#ffffff' : elementMeta ? elementMeta.accentColor : '#c084fc';
        c2d.lineWidth = 3.2;
        c2d.stroke();

        if (elementMeta && !hitFlash) {
          c2d.strokeStyle = elementMeta.glowColor;
          c2d.lineWidth = 4.5;
          c2d.globalAlpha *= 0.55;
          c2d.beginPath();
          c2d.moveTo(22, -2);
          c2d.quadraticCurveTo(16, -24, -4, -22);
          c2d.stroke();
          c2d.globalAlpha = 1;
        }

        c2d.fillStyle = hitFlash ? '#ffffff' : elementMeta ? elementMeta.glowColor : '#fef3c7';
        c2d.strokeStyle = '#6b21a8';
        c2d.lineWidth = 1.6;
        c2d.beginPath();
        c2d.moveTo(22, -2);
        c2d.quadraticCurveTo(16, -24, -4, -22);
        c2d.quadraticCurveTo(10, -15, 16, 2);
        c2d.closePath();
        c2d.fill();
        c2d.stroke();

        if (!hitFlash) {
          c2d.strokeStyle = elementMeta ? elementMeta.color : '#ec4899';
          c2d.lineWidth = 2.0;
          c2d.beginPath();
          c2d.moveTo(19, -5);
          c2d.quadraticCurveTo(13, -18, 1, -19);
          c2d.stroke();
        }

        c2d.fillStyle = hitFlash ? '#ffffff' : '#facc15';
        c2d.strokeStyle = '#6b21a8';
        c2d.lineWidth = 1.4;
        c2d.beginPath();
        c2d.arc(20, 0, 3.5, 0, Math.PI * 2);
        c2d.fill();
        c2d.stroke();
        c2d.restore();
      });
    }
  } else if (hero === 'SHIELD') {
    // AJAX: Blazing Crimson, Tangerine-Copper, Turquoise & Sun-Gold Siege-Fortress Armor + Held 3D Bastion Tower Shield
    armorPrism(mb, 0, 0, 10.2, 9.6, 12.2, 6.6, c('#14161d'), { outline: 2.5, unlit: hitFlash });
    mb.poly([[11.2, -9.2, 5.2], [11.2, 9.2, 5.2], [9.2, 8.2, 16.6], [9.2, -8.2, 16.6]], c('#f97316'), polyOpt({ outline: 2.1, doubleSided: true }));
    mb.poly([[9.2, -8.2, 16.6], [9.2, 8.2, 16.6], [-5.2, 9.6, 18.8], [-5.2, -9.6, 18.8]], c('#facc15'), polyOpt({ outline: 2.0, doubleSided: true }));
    mb.sphere(10.6, 0, 10.6, 2.8, c('#22d3ee'), { outline: 1.5, unlit: true, specular: false });
    for (const gy of [-1.8, 0, 1.8]) {
      mb.limb([12.4, gy, 7.6], [12.0, gy, 13.6], 0.75, 0.75, c('#facc15'), 1.15);
    }
    for (const ry of [-6.8, 6.8]) {
      mb.sphere(10.8, ry, 14.2, 1.3, c('#facc15'), spOpt({ outline: 1.2 }));
      mb.sphere(11.4, ry, 7.2, 1.3, c('#facc15'), spOpt({ outline: 1.2 }));
    }

    // Twin Towering Crenellated Castle-Battlement Wall Shields rising vertically on shoulders
    for (const side of [-1, 1]) {
      mb.poly(
        [
          [5.5, side * 12.6, 8.5],
          [-6.5, side * 13.8, 8.5],
          [-7.5, side * 14.6, 26.5],
          [5.5, side * 13.2, 26.5],
        ],
        c('#14161d'),
        polyOpt({ outline: 2.2, doubleSided: true })
      );
      for (const mx of [-5.2, -0.5, 4.0]) {
        armorPrism(mb, mx, side * 13.8, 28.0, 1.6, 1.4, 1.8, c('#facc15'), { outline: 1.75, unlit: hitFlash });
      }
    }

    // Flat-Topped Octagonal Siege Greathelm
    addArmorFrustum(mb, 2.4, 0, 15.2, 24.8, 7.4, 7.2, 7.0, 6.8, 8, c('#f97316'), c('#14161d'), hitFlash, { outline: 2.2, capTop: true, capColor: '#22d3ee' });
    mb.poly(
      [
        [8.8, -5.2, 21.2],
        [10.4, 0, 21.6],
        [8.8, 5.2, 21.2],
        [8.8, 4.4, 16.4],
        [10.4, 0, 17.0],
        [8.8, -4.4, 16.4],
      ],
      c('#0a0a0c'),
      polyOpt({ outline: 1.4, unlit: true, doubleSided: true })
    );
    mb.sphere(9.8, -2.5, 19.6, 1.5, c('#fef08a'), { outline: 0, unlit: true, specular: false });
    mb.sphere(9.8, 2.5, 19.6, 1.5, c('#fef08a'), { outline: 0, unlit: true, specular: false });
    armorPrism(mb, 2.2, 0, 26.2, 6.2, 1.5, 1.8, c('#ef4444'), { outline: 1.9, unlit: hitFlash });

    // Heavy Piston Cylinder Arms & Upright Curved 3D Tower Bastion Shield held on forearm handle
    mb.limb([1, -12, 10.5], [8, -12, 9.2], 4.2, 3.8, c('#14161d'), 2.1);
    addArmorFrustum(mb, 5.5, -12.0, 6.5, 12.2, 3.8, 3.8, 4.2, 4.2, 6, c('#ea580c'), c('#14161d'), hitFlash, { outline: 1.6 });
    const shieldX = 14.5 + atkPulse * 7.5;
    const shieldY = 9.0 - atkPulse * 6.5;
    mb.limb([2, 12, 10], [shieldX - 2.6, shieldY + 1.0, 10.2], 4.2, 3.6, c('#14161d'), 2.1);
    drawHeld3DShield(
      mb,
      shieldX,
      shieldY,
      11.4,
      -0.25 + atkPulse * 0.4,
      0.14,
      8.4,
      11.2,
      'TOWER',
      elementMeta ? elementMeta.color : '#f97316',
      elementMeta ? elementMeta.glowColor : '#facc15',
      elementMeta ? elementMeta.accentColor : '#ef4444',
      hitFlash,
      {
        glowColor: elementMeta?.glowColor,
        gripFrom: [shieldX - 2.6, shieldY + 1.0, 10.2],
      }
    );
  } else if (hero === 'SPEAR') {
    // LEONIDAS: Mirror-Gold Muscle Cuirass, Blazing Scarlet Sash & Royal Azure Trim + 3D Round Hoplon Shield
    mb.sphere(0, 0, 9.0, 10.2, c('#facc15'), spOpt({ hiColor: '#fef08a', loColor: '#f59e0b', outline: 2.5 }));
    mb.sphere(6.6, -4.2, 11.4, 4.6, c('#fde047'), spOpt({ hiColor: '#fef08a', loColor: '#f59e0b', outline: 1.9 }));
    mb.sphere(6.6, 4.2, 11.4, 4.6, c('#fde047'), spOpt({ hiColor: '#fef08a', loColor: '#f59e0b', outline: 1.9 }));
    for (const az of [8.2, 5.8]) {
      mb.sphere(8.2, -1.8, az, 2.2, c('#fbbf24'), spOpt({ hiColor: '#fef08a', outline: 1.4 }));
      mb.sphere(8.2, 1.8, az, 2.2, c('#fbbf24'), spOpt({ hiColor: '#fef08a', outline: 1.4 }));
    }
    mb.poly(
      [
        [3.8, -9.8, 14.8],
        [-3.2, -9.5, 15.2],
        [4.2, 7.6, 5.4],
        [9.8, 4.8, 6.2],
      ],
      c('#14161d'),
      polyOpt({ outline: 1.8, doubleSided: true })
    );
    mb.sphere(7.6, -5.8, 13.8, 2.2, c('#3b82f6'), spOpt({ outline: 1.5 }));

    for (const side of [-1, 1]) {
      mb.sphere(-0.4, side * 11.4, 12.4, 4.5, c('#14161d'), spOpt({ hiColor: '#475569', loColor: '#0a0a0c', outline: 2.1 }));
      mb.cone(0.6, side * 11.8, 15.8, -3.6, side * 15.6, 20.4, 1.9, c('#ef4444'), 1.55);
    }

    mb.sphere(1.8, 0, 18.8, 8.6, c('#facc15'), spOpt({ hiColor: '#fef08a', loColor: '#f59e0b', outline: 2.5 }));
    mb.poly([[6.0, -5.4, 19.2], [9.4, -3.0, 14.8], [5.0, -5.0, 14.8]], c('#14161d'), polyOpt({ outline: 1.5, doubleSided: true }));
    mb.poly([[6.0, 5.4, 19.2], [9.4, 3.0, 14.8], [5.0, 5.0, 14.8]], c('#14161d'), polyOpt({ outline: 1.5, doubleSided: true }));
    mb.sphere(6.2, 0, 17.8, 5.2, c('#fed7aa'), spOpt({ outline: 1.6 }));
    mb.cone(6.5, 0, 16.5, 10.2, 0, 12.2, 4.6, c('#ea580c'), 1.8);
    mb.sphere(10.0, -2.2, 18.8, 1.4, c('#38bdf8'), { outline: 0, unlit: true, specular: false });
    mb.sphere(10.0, 2.2, 18.8, 1.4, c('#38bdf8'), { outline: 0, unlit: true, specular: false });

    armorPrism(mb, 1.5, 0, 26.8, 1.8, 5.2, 1.5, c('#14161d'), { outline: 1.65, unlit: hitFlash });
    for (let i = -3; i <= 3; i++) {
      const t = i / 3;
      mb.sphere(
        1.2 - Math.abs(t) * 1.4,
        t * 11.5,
        29.2 - Math.abs(t) * 3.8,
        3.1 - Math.abs(t) * 0.4,
        c(i === 0 ? '#facc15' : '#ef4444'),
        spOpt({ outline: 1.7 })
      );
    }

    // Bare muscular arms with Sculpted Gold Vambraces + Upright 3D Spartan Lambda Hoplon Shield
    mb.limb([1, -11.5, 10.5], [7.2, -13.6, 9.8], 3.0, 2.5, c('#fed7aa'), 1.9);
    mb.limb([3.5, -12.4, 10.2], [6.8, -13.5, 9.9], 3.2, 2.8, c('#facc15'), 1.75);
    drawHeld3DShield(
      mb,
      8.6,
      -15.2,
      10.6,
      -1.05,
      0.2,
      7.4,
      7.4,
      'ROUND',
      '#ef4444',
      '#facc15',
      '#3b82f6',
      hitFlash,
      {
        emblem: 'LAMBDA',
        gripFrom: [6.8, -13.5, 9.9],
      }
    );

    const thrustExtend = atkPulse * 28;
    mb.limb([1, 11.5, 10], [6 + thrustExtend * 0.35, 11, 10], 3.1, 2.6, c('#fed7aa'), 2.0);
    mb.limb([2.5 + thrustExtend * 0.1, 11.3, 10], [5.5 + thrustExtend * 0.32, 11.1, 10], 3.3, 2.9, c('#facc15'), 1.8);
    mb.custom(thrustExtend, 11, 10, 3, (c2d, sx, sy, s) => {
      c2d.save();
      c2d.translate(sx, sy);
      c2d.rotate(angle);
      c2d.scale(s, s);
      c2d.strokeStyle = '#92400e';
      c2d.lineWidth = 4.4;
      c2d.lineCap = 'round';
      c2d.beginPath();
      c2d.moveTo(-26, 0);
      c2d.lineTo(36, 0);
      c2d.stroke();
      c2d.strokeStyle = hitFlash ? '#ffffff' : '#f59e0b';
      c2d.lineWidth = 3.0;
      c2d.stroke();

      c2d.fillStyle = hitFlash ? '#ffffff' : '#ef4444';
      c2d.strokeStyle = '#92400e';
      c2d.lineWidth = 1.4;
      c2d.beginPath();
      c2d.moveTo(31, 1);
      c2d.lineTo(22, 8.5);
      c2d.lineTo(27, 2);
      c2d.closePath();
      c2d.fill();
      c2d.stroke();

      c2d.fillStyle = hitFlash ? '#ffffff' : '#facc15';
      c2d.beginPath();
      c2d.moveTo(-26, -2.5);
      c2d.lineTo(-33, 0);
      c2d.lineTo(-26, 2.5);
      c2d.closePath();
      c2d.fill();
      c2d.stroke();

      c2d.fillStyle = hitFlash ? '#ffffff' : elementMeta ? elementMeta.color : '#facc15';
      c2d.beginPath();
      c2d.arc(34, 0, 3.2, 0, Math.PI * 2);
      c2d.fill();
      c2d.stroke();

      if (elementMeta && !hitFlash) {
        c2d.strokeStyle = elementMeta.glowColor;
        c2d.lineWidth = 4.4;
        c2d.globalAlpha *= 0.6;
        c2d.beginPath();
        c2d.moveTo(35, -4.5);
        c2d.lineTo(54, 0);
        c2d.lineTo(35, 4.5);
        c2d.closePath();
        c2d.stroke();
        c2d.globalAlpha = 1;
      }

      c2d.fillStyle = hitFlash ? '#ffffff' : elementMeta ? elementMeta.glowColor : '#f8fafc';
      c2d.strokeStyle = '#1e3a8a';
      c2d.lineWidth = 1.6;
      c2d.beginPath();
      c2d.moveTo(35, -5.2);
      c2d.lineTo(54, 0);
      c2d.lineTo(35, 5.2);
      c2d.closePath();
      c2d.fill();
      c2d.stroke();

      if (!hitFlash) {
        c2d.strokeStyle = elementMeta ? elementMeta.color : '#38bdf8';
        c2d.lineWidth = 1.8;
        c2d.beginPath();
        c2d.moveTo(36, 0);
        c2d.lineTo(51, 0);
        c2d.stroke();
      }
      c2d.restore();
    });
  } else if (hero === 'STAFF') {
    // STAFF — CIRCE: Radiant Orchid-Violet, Aquamarine & Rose-Gold Celestial Gown-Armor
    if (!hitFlash) {
      const haloAngle = time * 1.4;
      mb.custom(-7, 0, 17, -2, (c2d, sx, sy, s) => {
        c2d.save();
        c2d.translate(sx, sy);
        c2d.rotate(haloAngle);
        c2d.strokeStyle = elementMeta ? elementMeta.glowColor : '#2dd4bf';
        c2d.lineWidth = 2.6;
        c2d.globalAlpha *= 0.76;
        c2d.setLineDash([6 * s, 4 * s]);
        c2d.beginPath();
        c2d.arc(0, 0, 13.5 * s, 0, Math.PI * 2);
        c2d.stroke();
        c2d.restore();
      });
      for (let v = 0; v < 2; v++) {
        const va = time * 3.0 + v * Math.PI;
        mb.sphere(Math.cos(va) * 14, Math.sin(va) * 14, 11 + Math.sin(time * 5 + v) * 1.5, 2.1, '#5eead4', { outline: 1.2, unlit: true });
      }
    }

    addArmorFrustum(mb, 0, 0, 7.2, 15.0, 6.2, 6.2, 8.2, 8.4, 8, c('#a855f7'), c('#14161d'), hitFlash, { outline: 2.0 });
    for (const lz of [8.2, 11.0]) {
      mb.limb([7.2, -3.2, lz], [7.2, 3.2, lz + 2.2], 0.85, 0.85, c('#fda4af'), 1.1);
      mb.limb([7.2, 3.2, lz], [7.2, -3.2, lz + 2.2], 0.85, 0.85, c('#fda4af'), 1.1);
    }
    mb.sphere(8.8, 0, 13.6, 2.1, c('#2dd4bf'), { outline: 1.4, unlit: true, specular: false });

    for (let sp = -2; sp <= 2; sp++) {
      const sy = sp * 4.4;
      const floatBob = Math.sin(time * 4.5 + sp * 1.1) * 0.9;
      mb.poly(
        [
          [-3.2, sy * 0.45, 14.2],
          [-5.0, sy * 0.78, 19.6 + floatBob],
          [-8.2, sy * 1.35, 27.2 - Math.abs(sp) * 1.5 + floatBob],
          [-2.6, sy * 0.95, 17.5],
        ],
        c(sp === 0 ? '#14161d' : sp % 2 === 0 ? '#2dd4bf' : '#fb7185'),
        polyOpt({ outline: 1.6, doubleSided: true })
      );
    }

    const grimZ = 8.5 + Math.sin(time * 5) * 0.9;
    bevelArmorPlate(mb, -5.2, -14.2, grimZ, 3.4, 4.2, 1.6, c('#14161d'), c('#fb7185'), { roll: -0.25, outline: 1.9, unlit: hitFlash });
    addGemStud(mb, -4.6, -14.2, grimZ + 1.8, 1.45, c('#fb7185'), '#2dd4bf', hitFlash);

    for (const side of [-1, 1]) {
      const crystalBob = Math.sin(time * 4.2 + side * 1.4) * 1.2;
      mb.cone(0, side * 12.8, 16.5 + crystalBob, 0, side * 13.6, 22.8 + crystalBob, 2.2, c('#2dd4bf'), 1.5);
      mb.cone(0, side * 12.8, 16.5 + crystalBob, 0, side * 12.2, 12.2 + crystalBob, 2.2, c('#fb7185'), 1.5);
    }

    mb.sphere(1.5, 0, 18.8, 8.0, c('#a855f7'), spOpt({ hiColor: '#e879f9', loColor: '#9333ea', outline: 2.4 }));
    mb.limb([-4, -3.5, 18], [-11, -5, 13], 3.2, 1.8, c('#a855f7'), 1.9);
    mb.limb([-4, 3.5, 18], [-11, 5, 13], 3.2, 1.8, c('#a855f7'), 1.9);
    mb.sphere(5.5, 0, 18.2, 5.6, c('#fde68a'), spOpt({ outline: 1.8 }));
    mb.sphere(9.8, -2.2, 18.6, 1.4, c('#5eead4'), { outline: 0, unlit: true, specular: false });
    mb.sphere(9.8, 2.2, 18.6, 1.4, c('#5eead4'), { outline: 0, unlit: true, specular: false });

    for (const side of [-1, 1]) {
      mb.cone(4.5, side * 4.5, 22.8, 2.0, side * 8.4, 30.6, 2.0, c('#14161d'), 1.6);
    }
    addGemStud(mb, 7.6, 0, 24.4, 1.7, c('#fb7185'), '#2dd4bf', hitFlash);

    mb.limb([1, -9.2, 12.2], [9, -12.5, 12.2], 2.2, 1.9, c('#fde68a'), 1.8);
    addArmorFrustum(mb, 5.2, -10.8, 9.2, 14.0, 3.6, 3.6, 2.2, 2.2, 6, c('#14161d'), c('#fb7185'), hitFlash, { outline: 1.5 });
    const castExtend = atkPulse * 10;
    mb.limb([1, 9.2, 12.2], [8 + castExtend * 0.5, 11, 10.5], 2.4, 2.2, c('#fde68a'), 1.9);
    addArmorFrustum(mb, 5.2 + castExtend * 0.25, 10.2, 8.6, 13.6, 3.6, 3.6, 2.2, 2.2, 6, c('#14161d'), c('#fb7185'), hitFlash, { outline: 1.5 });
    mb.custom(6 + castExtend, 11, 11, 3, (c2d, sx, sy, s) => {
      c2d.save();
      c2d.translate(sx, sy);
      c2d.rotate(angle);
      c2d.scale(s, s);
      c2d.strokeStyle = '#6b21a8';
      c2d.lineWidth = 4.2;
      c2d.lineCap = 'round';
      c2d.beginPath();
      c2d.moveTo(-20, 0);
      c2d.lineTo(24, 0);
      c2d.stroke();
      c2d.strokeStyle = hitFlash ? '#ffffff' : elementMeta ? elementMeta.accentColor : '#c084fc';
      c2d.lineWidth = 2.8;
      c2d.stroke();

      c2d.strokeStyle = '#6b21a8';
      c2d.lineWidth = 3.4;
      c2d.beginPath();
      c2d.arc(27, 0, 7.5, -Math.PI * 0.7, Math.PI * 0.7, true);
      c2d.stroke();
      c2d.strokeStyle = hitFlash ? '#ffffff' : '#fb7185';
      c2d.lineWidth = 2.2;
      c2d.stroke();

      const orbColor = hitFlash ? '#ffffff' : elementMeta ? elementMeta.color : '#2dd4bf';
      const orbGlow = elementMeta ? elementMeta.glowColor : '#99f6e4';
      const pulse = 5 + Math.sin(time * 12) * 0.8 + (attackTimer > 0 ? 1.5 : 0);
      if (!hitFlash) {
        c2d.fillStyle = orbGlow;
        c2d.globalAlpha *= 0.5;
        c2d.beginPath();
        c2d.arc(29, 0, pulse + 3, 0, Math.PI * 2);
        c2d.fill();
        c2d.globalAlpha = 1;
      }

      c2d.fillStyle = orbColor;
      c2d.strokeStyle = '#0f766e';
      c2d.lineWidth = 1.5;
      c2d.beginPath();
      c2d.arc(29, 0, pulse, 0, Math.PI * 2);
      c2d.fill();
      c2d.stroke();

      if (!hitFlash) {
        c2d.fillStyle = '#ffffff';
        c2d.beginPath();
        c2d.arc(27.5, -1.5, 1.7, 0, Math.PI * 2);
        c2d.fill();
      }
      c2d.restore();
    });
  } else if (hero === 'WHIP') {
    // WHIP — BELLEROPHON: Blazing Scarlet Hussar Coat, Sky-Azure Dragon-Jaw & Pure White Pegasus Wing
    addArmorFrustum(mb, 0, 0, 5.4, 15.0, 8.8, 9.2, 8.2, 8.6, 8, c('#ef4444'), c('#14161d'), hitFlash, { outline: 2.0 });
    mb.poly([[7.5, -5.2, 14.6], [9.4, -0.5, 14.0], [8.5, 0, 5.8], [5.8, -6.4, 6.2]], c('#14161d'), polyOpt({ outline: 1.8, doubleSided: true }));
    mb.poly([[7.5, 5.2, 14.6], [9.4, 0.5, 14.0], [8.5, 0, 5.8], [5.8, 6.4, 6.2]], c('#f87171'), polyOpt({ outline: 1.8, doubleSided: true }));
    for (let hr = 0; hr < 4; hr++) {
      const hz = 7.8 + hr * 2.0;
      const hw = 4.6 + hr * 0.65;
      mb.limb([9.0 - hr * 0.2, -hw, hz], [9.6 - hr * 0.2, 0, hz], 0.95, 1.15, c('#facc15'), 1.1);
      mb.limb([9.6 - hr * 0.2, 0, hz], [9.0 - hr * 0.2, hw, hz], 1.15, 0.95, c('#facc15'), 1.1);
    }
    mb.limb([6.5, -8.2, 5.8], [6.5, 8.2, 5.8], 2.0, 2.0, c('#14161d'), 1.8);
    mb.sphere(9.6, 0, 5.8, 1.9, c('#facc15'), spOpt({ outline: 1.5 }));

    const hipLoopSegs = 10;
    for (let i = 0; i < hipLoopSegs; i++) {
      const a0 = (Math.PI * 2 * i) / hipLoopSegs;
      const a1 = (Math.PI * 2 * (i + 1)) / hipLoopSegs;
      const p0: Vec3 = [-3.5 + Math.cos(a0) * 4.8, -12.8 - Math.sin(a0) * 1.4, 7.2 + Math.sin(a0) * 4.8];
      const p1: Vec3 = [-3.5 + Math.cos(a1) * 4.8, -12.8 - Math.sin(a1) * 1.4, 7.2 + Math.sin(a1) * 4.8];
      mb.limb(p0, p1, 1.5, 1.5, c(i % 2 === 0 ? '#f59e0b' : '#facc15'), 1.5);
    }

    for (let pf = 0; pf < 4; pf++) {
      mb.poly(
        [
          [1.5 - pf * 1.2, -9.8, 13.6],
          [-5.5 - pf * 2.4, -18.5 - pf * 1.5, 25.5 - pf * 2.6],
          [-8.0 - pf * 1.8, -14.2 - pf * 0.8, 16.5 - pf * 2.0],
        ],
        c(pf % 2 === 0 ? '#ffffff' : '#bae6fd'),
        polyOpt({ outline: 1.8, doubleSided: true })
      );
    }
    // Right (+1): Obsidian-Azure & Gold Dragon-Jaw Clamping Shoulder Trophy
    mb.poly([[4.0, 9.5, 13.8], [0, 14.8, 17.5], [-4.5, 12.2, 13.0]], c('#14161d'), polyOpt({ outline: 1.9, doubleSided: true }));
    mb.poly([[4.5, 10.5, 10.6], [1.0, 14.6, 10.2], [-3.0, 11.8, 10.0]], c('#38bdf8'), polyOpt({ outline: 1.8, doubleSided: true }));
    for (const tx of [-1.2, 1.8]) {
      mb.cone(tx, 13.8, 15.2, tx + 0.5, 14.5, 11.2, 1.0, c('#ffffff'), 1.15);
    }

    addArmorFrustum(mb, 1.6, 0, 18.8, 25.4, 7.8, 7.6, 5.4, 5.2, 6, c('#0284c7'), c('#14161d'), hitFlash, { outline: 2.0, capTop: true, capColor: '#facc15' });
    mb.sphere(5.8, 0, 18.0, 5.6, c('#fde68a'), spOpt({ outline: 1.7 }));
    mb.sphere(9.8, -2.2, 18.4, 1.4, c('#38bdf8'), { outline: 0, unlit: true, specular: false });
    mb.sphere(9.8, 2.2, 18.4, 1.4, c('#38bdf8'), { outline: 0, unlit: true, specular: false });
    mb.poly(
      [
        [4, -1.8, 25.0],
        [9.5, 0, 27.8],
        [-5, 0, 27.0],
        [-11, -1.5, 21.8],
      ],
      c('#ef4444'),
      polyOpt({ outline: 1.9, doubleSided: true })
    );
    for (const side of [-1, 1]) {
      mb.poly(
        [
          [2, side * 6.5, 21.5],
          [-6.5, side * 15.0, 29.0],
          [-9.5, side * 11.5, 22.2],
          [-2, side * 7.2, 18.8],
        ],
        c('#ffffff'),
        polyOpt({ outline: 1.7, doubleSided: true })
      );
    }

    mb.limb([1, -9.8, 11.2], [8.5, -12.5, 10.5], 2.7, 2.2, c('#fde68a'), 1.85);
    mb.limb([5.2, -11.6, 10.8], [8.5, -12.5, 10.5], 2.5, 2.4, c('#14161d'), 1.7);

    const whipSnap = atkPulse;
    const handX = 11.5 + whipSnap * 7;
    const handY = 11.2 - whipSnap * 2.5;
    mb.limb([1, 9.8, 11.2], [handX, handY, 11.5], 2.9, 2.4, c('#fde68a'), 1.9);
    mb.limb([6.5 + whipSnap * 3.5, 10.8 - whipSnap * 1.2, 11.3], [handX, handY, 11.5], 2.7, 2.6, c('#14161d'), 1.75);

    const hiltBase: Vec3 = [handX - 3.2, handY + 0.8, 8.4];
    const hiltTop: Vec3 = [handX + 5.2, handY - 0.8, 14.2];
    mb.sphere(hiltBase[0], hiltBase[1], hiltBase[2], 2.4, c('#facc15'), spOpt({ outline: 1.6 }));
    mb.limb(hiltBase, hiltTop, 2.1, 2.3, c('#ef4444'), 1.9);
    mb.sphere(hiltTop[0], hiltTop[1], hiltTop[2], 2.7, c('#facc15'), spOpt({ hiColor: '#fef08a', outline: 1.7 }));

    const whipMainColor = hitFlash ? '#ffffff' : elementMeta ? elementMeta.color : '#f59e0b';
    const whipDarkColor = hitFlash ? '#ffffff' : elementMeta ? elementMeta.accentColor : '#ef4444';
    const tipColor = hitFlash ? '#ffffff' : elementMeta ? elementMeta.glowColor : '#fef08a';

    const segCount = 10;
    const swayPhase = time * 6.2 + (comboStep === 1 ? 1.5 : 0);
    const pts: Vec3[] = [];
    for (let i = 0; i <= segCount; i++) {
      const u = i / segCount;
      const restX = hiltTop[0] + Math.sin(u * Math.PI * 1.15) * 10 + u * 13;
      const restY = hiltTop[1] + Math.sin(u * Math.PI * 2.1 + swayPhase) * (3.2 + u * 3.5);
      const restZ = hiltTop[2] - Math.sin(u * Math.PI * 0.85) * 11.5 + u * 2.5;

      const snapArc = Math.sin(u * Math.PI);
      const atkX = hiltTop[0] + u * 44;
      const atkY = hiltTop[1] - 4.5 * snapArc + Math.sin(u * Math.PI * 2.4 + (comboStep === 1 ? Math.PI : 0)) * 6.5 * (1 - u * 0.35);
      const atkZ = hiltTop[2] + snapArc * 9.5 - u * 3.0;

      pts.push([
        restX * (1 - whipSnap) + atkX * whipSnap,
        restY * (1 - whipSnap) + atkY * whipSnap,
        restZ * (1 - whipSnap) + atkZ * whipSnap,
      ]);
    }

    for (let i = 0; i < segCount; i++) {
      const u0 = i / segCount;
      const u1 = (i + 1) / segCount;
      const r0 = 2.45 * (1 - u0 * 0.68);
      const r1 = 2.45 * (1 - u1 * 0.68);
      mb.limb(
        pts[i],
        pts[i + 1],
        r0,
        r1,
        c(i % 2 === 0 ? whipMainColor : whipDarkColor),
        i < 5 ? 1.85 : 1.55
      );
      if (i === 3 || i === 6) {
        mb.sphere(pts[i][0], pts[i][1], pts[i][2], r0 * 1.18, c('#facc15'), spOpt({ outline: 1.4 }));
      }
    }

    const preTip = pts[segCount - 1];
    const tipPt = pts[segCount];
    const tipDirX = tipPt[0] - preTip[0];
    const tipDirY = tipPt[1] - preTip[1];
    const tipDirZ = tipPt[2] - preTip[2];
    const tipLen = Math.hypot(tipDirX, tipDirY, tipDirZ) || 1;
    const barbEnd: Vec3 = [
      tipPt[0] + (tipDirX / tipLen) * 5.2,
      tipPt[1] + (tipDirY / tipLen) * 5.2,
      tipPt[2] + (tipDirZ / tipLen) * 5.2,
    ];
    mb.cone(tipPt[0], tipPt[1], tipPt[2], barbEnd[0], barbEnd[1], barbEnd[2], 1.7, c(tipColor), 1.5);
    mb.sphere(
      barbEnd[0],
      barbEnd[1],
      barbEnd[2],
      whipSnap > 0.25 ? 2.9 : 2.1,
      c(tipColor),
      spOpt({ unlit: whipSnap > 0.25, outline: 1.5 })
    );
  } else if (hero === 'GAUNTLETS') {
    // GAUNTLETS — HERACLES: Sun-Gold Nemean Lion-Pelt + Royal Azure & Cyan Gladiator Harness
    mb.sphere(0, 0, 8.8, 11.4, c('#fed7aa'), spOpt({ hiColor: '#ffedd5', loColor: '#f59e0b', outline: 2.5 }));
    mb.sphere(6.8, -4.6, 11.8, 5.4, c('#fed7aa'), spOpt({ hiColor: '#ffedd5', loColor: '#f59e0b', outline: 2.0 }));
    mb.sphere(6.8, 4.6, 11.8, 5.4, c('#fed7aa'), spOpt({ hiColor: '#ffedd5', loColor: '#f59e0b', outline: 2.0 }));
    for (const az of [8.2, 5.8]) {
      mb.sphere(8.6, -1.8, az, 2.3, c('#fdba74'), spOpt({ outline: 1.4 }));
      mb.sphere(8.6, 1.8, az, 2.3, c('#fdba74'), spOpt({ outline: 1.4 }));
    }
    mb.limb([6.2, -7.8, 14.2], [7.2, 7.6, 5.6], 1.8, 1.8, c('#14161d'), 1.7);
    for (let ch = 0; ch < 5; ch++) {
      const u = ch / 4;
      mb.sphere(8.5 + Math.sin(u * Math.PI) * 2.2, 7.6 - u * 15.2, 6.2 + u * 8.2, 1.75, c(ch % 2 === 0 ? '#3b82f6' : '#facc15'), spOpt({ outline: 1.5 }));
    }
    mb.limb([7.5, -8.8, 4.8], [7.5, 8.8, 4.8], 2.2, 2.2, c('#14161d'), 1.9);
    mb.sphere(10.6, 0, 4.8, 2.4, c('#facc15'), spOpt({ outline: 1.6 }));

    mb.sphere(-0.6, -13.2, 13.8, 5.6, c('#f59e0b'), spOpt({ hiColor: '#fef08a', loColor: '#ea580c', outline: 2.2 }));
    mb.sphere(4.6, -13.4, 13.6, 3.6, c('#fbbf24'), spOpt({ outline: 1.8 }));
    mb.sphere(6.6, -13.4, 14.2, 1.4, c('#ea580c'), spOpt({ outline: 0, unlit: true }));
    mb.sphere(4.2, -14.8, 15.4, 1.2, c('#ef4444'), { outline: 0, unlit: true, specular: false });
    for (let mn = 0; mn < 5; mn++) {
      const a = -0.6 + mn * 0.35;
      mb.cone(-1.5, -13.2, 15.2, -4.5 + Math.cos(a) * 4.5, -16.8 - Math.sin(a) * 3.0, 21.5 - mn * 0.7, 2.1, c(mn % 2 === 0 ? '#ea580c' : '#facc15'), 1.6);
    }
    mb.limb([2.0, -10.0, 14.5], [7.8, -5.2, 14.8], 2.2, 2.0, c('#f59e0b'), 1.7);
    mb.limb([7.8, -5.2, 14.8], [10.4, -2.5, 13.8], 1.8, 1.6, c('#fef08a'), 1.5);

    mb.sphere(0.5, 12.6, 13.2, 4.4, c('#14161d'), spOpt({ hiColor: '#334155', loColor: '#0a0a0c', outline: 2.1 }));
    mb.limb([2.0, 10.2, 14.8], [-1.5, 14.2, 11.4], 1.8, 1.8, c('#3b82f6'), 1.7);
    for (const spk of [-1, 0, 1]) {
      mb.cone(0.5 + spk * 1.6, 13.4, 14.4, 0.5 + spk * 2.8, 18.2, 18.0 - Math.abs(spk) * 1.4, 1.35, c('#facc15'), 1.3);
    }

    mb.sphere(2.2, 0, 19.8, 8.2, c('#fed7aa'), spOpt({ hiColor: '#ffedd5', loColor: '#f59e0b', outline: 2.4 }));
    mb.sphere(-1.0, 0, 21.2, 7.2, c('#ea580c'), spOpt({ outline: 2.1 }));
    mb.cone(6.2, 0, 17.8, 9.8, 0, 13.4, 4.6, c('#ea580c'), 1.9);
    mb.poly(
      [
        [3.5, -6.5, 23.4],
        [9.8, 0, 23.8],
        [3.5, 6.5, 23.4],
        [9.2, 0, 21.4],
      ],
      c('#facc15'),
      polyOpt({ outline: 1.7, doubleSided: true })
    );
    mb.sphere(9.6, -2.4, 19.8, 1.4, c('#fef08a'), { outline: 0, unlit: true, specular: false });
    mb.sphere(9.6, 2.4, 19.8, 1.4, c('#fef08a'), { outline: 0, unlit: true, specular: false });

    const isUppercut = attackTimer > 0 && comboStep === 0;
    const leftPunch =
      attackTimer > 0 && (comboStep === 1 || isUppercut) ? atkPulse * 14 : 0;
    const rightPunch =
      attackTimer > 0 && (comboStep === 2 || isUppercut) ? atkPulse * 14 : 0;
    const upperLift = isUppercut ? atkPulse * 11 : 0;

    const fistMain = elementMeta ? elementMeta.color : '#facc15';
    const fistGlow = elementMeta ? elementMeta.glowColor : '#fef08a';
    for (const side of [-1, 1]) {
      const punch = side === -1 ? leftPunch : rightPunch;
      const fx = 10.8 + punch;
      const fy = side * (12.4 - punch * 0.25);
      const fz = 10.6 + upperLift;
      mb.limb([1, side * 12, 11.8], [fx - 2.5, fy, fz], 4.5, 3.9, c('#fed7aa'), 2.1);
      mb.limb([fx - 4.8, fy, fz], [fx - 3.0, fy, fz], 4.1, 4.1, c('#14161d'), 1.85);
      mb.sphere(fx, fy, fz, 6.6, c(fistMain), spOpt({ hiColor: c(fistGlow), loColor: '#f59e0b', outline: 2.5 }));
      for (const kz of [-2.4, 0, 2.4]) {
        mb.cone(fx + 3.5, fy, fz + kz, fx + 10.4, fy, fz + kz * 1.2, 1.8, c(kz === 0 ? fistGlow : '#ef4444'), 1.55);
      }
    }
  } else if (hero === 'LYRE') {
    // LYRE — ORPHEUS: Vibrant Rose-Magenta, Pearl-Ivory, Sun-Gold & Turquoise Apollo Bard Vestments
    if (!hitFlash) {
      for (let m = 0; m < 3; m++) {
        const ma = time * 2.2 + (Math.PI * 2 * m) / 3;
        const mx = Math.cos(ma) * 14.5;
        const my = Math.sin(ma) * 14.5;
        const mz = 15 + Math.sin(time * 5 + m) * 2.5;
        mb.sphere(mx, my, mz, 2.2, elementMeta ? elementMeta.glowColor : '#fde047', { outline: 1.2, unlit: true });
      }
    }

    addArmorFrustum(mb, 0, 0, 6.6, 15.0, 7.6, 7.6, 8.6, 8.8, 10, c('#fffbeb'), c('#14161d'), hitFlash, { outline: 1.9 });
    mb.poly(
      [
        [3.2, -9.8, 15.2],
        [-3.5, -8.5, 15.6],
        [4.8, 8.2, 5.6],
        [9.6, 5.5, 6.8],
      ],
      c('#f43f5e'),
      polyOpt({ outline: 1.8, doubleSided: true })
    );
    mb.sphere(8.8, 0, 11.4, 2.0, c('#2dd4bf'), spOpt({ outline: 1.4 }));
    for (const sy of [-5.2, 0, 5.2]) {
      mb.limb([8.6, 0, 11.4], [7.2, sy, 14.4], 0.9, 0.9, c('#facc15'), 1.15);
    }
    mb.limb([7.2, -7.8, 6.6], [7.2, 7.8, 6.6], 1.4, 1.4, c('#14161d'), 1.4);

    for (const side of [-1, 1]) {
      const p0: Vec3 = [1.5, side * 9.5, 13.8];
      const p1: Vec3 = [0, side * 14.8, 18.8];
      const p2: Vec3 = [-3.5, side * 16.5, 23.2];
      const p3: Vec3 = [-1.5, side * 12.6, 24.4];
      mb.limb(p0, p1, 1.5, 1.35, c('#facc15'), 1.6);
      mb.limb(p1, p2, 1.35, 1.15, c('#facc15'), 1.5);
      mb.limb(p2, p3, 1.15, 0.95, c('#f43f5e'), 1.4);
      mb.sphere(p3[0], p3[1], p3[2], 1.6, c('#2dd4bf'), spOpt({ outline: 1.2 }));
    }

    mb.sphere(1.5, 0, 18.6, 7.8, c('#f59e0b'), spOpt({ hiColor: '#fde047', loColor: '#d97706', outline: 2.3 }));
    mb.sphere(5.2, 0, 18.0, 5.6, c('#fde68a'), spOpt({ outline: 1.8 }));
    mb.sphere(9.4, -2.2, 18.4, 1.35, c('#fde047'), { outline: 0, unlit: true, specular: false });
    mb.sphere(9.4, 2.2, 18.4, 1.35, c('#fde047'), { outline: 0, unlit: true, specular: false });
    for (const side of [-1, 1]) {
      for (let lf = 0; lf < 3; lf++) {
        const lx = 3.5 - lf * 2.8;
        const lz = 21.8 + lf * 1.4;
        mb.cone(lx, side * 6.0, lz, lx - 3.2, side * (8.5 + lf * 1.1), lz + 3.2, 1.6, c('#facc15'), 1.4);
      }
    }

    const strumReach = atkPulse * 6.5;
    mb.limb([1, -9.5, 11.2], [10.5, -6.5, 11.5], 2.5, 2.0, c('#fde68a'), 1.8);
    mb.limb([1, 9.5, 11.2], [11.5 + strumReach * 0.5, -1.5 + strumReach, 12.0], 2.5, 2.0, c('#fde68a'), 1.8);
    mb.sphere(6.5, -8.0, 11.4, 2.4, c('#facc15'), spOpt({ outline: 1.4 }));
    mb.sphere(7.0 + strumReach * 0.25, 3.8, 11.6, 2.4, c('#facc15'), spOpt({ outline: 1.4 }));

    const lyreCol = c(elementMeta ? elementMeta.color : '#facc15');
    const stringCol = c(elementMeta ? elementMeta.glowColor : '#fef08a');
    mb.sphere(12.5, -4.5, 9.5, 4.6, c('#f43f5e'), spOpt({ hiColor: '#fda4af', loColor: '#e11d48', outline: 2.1 }));
    mb.limb([12.5, -8.5, 11], [14.0, -11.2, 16.5], 1.8, 1.6, lyreCol, 1.7);
    mb.limb([14.0, -11.2, 16.5], [15.5, -9.8, 22.0], 1.6, 1.4, lyreCol, 1.7);
    mb.limb([12.5, -0.5, 11], [14.0, 2.2, 16.5], 1.8, 1.6, lyreCol, 1.7);
    mb.limb([14.0, 2.2, 16.5], [15.5, 0.8, 22.0], 1.6, 1.4, lyreCol, 1.7);
    mb.limb([15.5, -11.2, 21.6], [15.5, 2.2, 21.6], 1.5, 1.5, c('#fffbeb'), 1.8);
    mb.sphere(15.5, -11.5, 21.6, 1.6, c('#2dd4bf'), spOpt({ outline: 1.2 }));
    mb.sphere(15.5, 2.5, 21.6, 1.6, c('#2dd4bf'), spOpt({ outline: 1.2 }));
    for (let sIdx = -2; sIdx <= 2; sIdx++) {
      const sy = -4.5 + sIdx * 1.9;
      mb.limb([13.2, sy, 12.5], [15.5, sy, 21.0], 0.7, 0.7, stringCol, 0.9);
    }
  } else {
    // SEER — PROPHET OF OLYMPUS: Vibrant Celestial Sapphire-Blue, Pearl-Ivory, Solar-Gold & Cyan Robes
    if (!hitFlash) {
      const zodiacSpin = time * 1.9;
      mb.custom(-6, 0, 19, -2, (c2d, sx, sy, s) => {
        c2d.save();
        c2d.translate(sx, sy);
        c2d.rotate(zodiacSpin);
        c2d.strokeStyle = elementMeta ? elementMeta.glowColor : '#facc15';
        c2d.lineWidth = 2.6;
        c2d.globalAlpha *= 0.8;
        c2d.beginPath();
        c2d.arc(0, 0, 16.5 * s, 0, Math.PI * 2);
        c2d.stroke();
        c2d.setLineDash([4 * s, 4 * s]);
        c2d.strokeStyle = '#22d3ee';
        c2d.beginPath();
        c2d.arc(0, 0, 11.6 * s, 0, Math.PI * 2);
        c2d.stroke();
        c2d.setLineDash([]);
        for (let k = 0; k < 8; k++) {
          const sa = (Math.PI * 2 * k) / 8;
          c2d.fillStyle = elementMeta ? elementMeta.color : '#fef08a';
          c2d.beginPath();
          c2d.arc(Math.cos(sa) * 16.5 * s, Math.sin(sa) * 16.5 * s, (k % 2 === 0 ? 2.4 : 1.5) * s, 0, Math.PI * 2);
          c2d.fill();
        }
        c2d.restore();
      });
    }

    for (let r = -5; r <= 5; r++) {
      const ry = r * 3.1;
      const rz = 25.8 - Math.abs(r) * 1.35;
      mb.cone(-2.2, r * 1.4, 19.6, -6.2, ry * 1.95, rz + 8.0, r % 2 === 0 ? 1.65 : 1.2, c(r % 2 === 0 ? '#facc15' : '#22d3ee'), 1.4);
    }

    addArmorFrustum(mb, 0, 0, 6.8, 15.6, 8.6, 8.2, 6.8, 6.6, 6, c('#6366f1'), c('#14161d'), hitFlash, { outline: 2.0 });
    mb.poly([[6.8, -4.6, 15.2], [7.8, 0, 14.8], [6.8, 4.6, 15.2], [4.5, 0, 6.2]], c('#fef3c7'), polyOpt({ outline: 1.85, doubleSided: true }));
    mb.sphere(8.0, 0, 12.2, 2.2, c('#22d3ee'), { outline: 1.3, unlit: true, specular: false });

    const ringSegs = 12;
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const spin = time * (rIdx === 1 ? -1.75 : 1.35 + rIdx * 0.4) + rIdx * 1.1;
      const tilt = rIdx === 0 ? 0.56 : rIdx === 1 ? -0.52 : 0.12;
      const rad = rIdx === 0 ? 15.6 : rIdx === 1 ? 13.8 : 16.8;
      const ct = Math.cos(tilt);
      const st = Math.sin(tilt);
      const ringCol = c(rIdx === 1 ? '#22d3ee' : '#facc15');
      for (let i = 0; i < ringSegs; i++) {
        const a0 = spin + (Math.PI * 2 * i) / ringSegs;
        const a1 = spin + (Math.PI * 2 * (i + 1)) / ringSegs;
        const x0 = Math.cos(a0) * rad;
        const y0 = Math.sin(a0) * rad;
        const x1 = Math.cos(a1) * rad;
        const y1 = Math.sin(a1) * rad;
        const p0: Vec3 = [x0 * ct, y0, 10.6 + x0 * st];
        const p1: Vec3 = [x1 * ct, y1, 10.6 + x1 * st];
        mb.limb(p0, p1, 0.95, 0.95, ringCol, 1.15);
        if (i % 4 === 0) {
          mb.sphere(p0[0], p0[1], p0[2], 1.5, c('#fef08a'), { outline: 0.9, unlit: true, specular: false });
        }
      }
    }

    const scrollBob = Math.sin(time * 5.2) * 1.1;
    mb.limb([-4, -14.5, 6.5 + scrollBob], [-4, -14.5, 13.5 + scrollBob], 2.5, 2.5, c('#fef3c7'), 1.8);
    mb.sphere(-4, -14.5, 14.2 + scrollBob, 1.8, c('#facc15'), spOpt({ outline: 1.2 }));

    for (const side of [-1, 1]) {
      const floatZ = Math.sin(time * 3.8 + side) * 0.9;
      mb.limb([2.5, side * 11.2, 13.5 + floatZ], [-1.5, side * 14.2, 17.5 + floatZ], 1.4, 1.4, c('#facc15'), 1.5);
      mb.limb([-1.5, side * 14.2, 17.5 + floatZ], [-5.2, side * 12.2, 14.2 + floatZ], 1.4, 1.2, c('#38bdf8'), 1.4);
      mb.sphere(-1.5, side * 14.2, 19.6 + floatZ, 1.9, c('#fde047'), { outline: 1.1, unlit: true, specular: false });
    }

    mb.sphere(1.5, 0, 19.2, 8.4, c('#6366f1'), spOpt({ hiColor: '#a5b4fc', loColor: '#4f46e5', outline: 2.4 }));
    addArmorFrustum(mb, 1.5, 0, 21.8, 31.8, 6.2, 6.0, 1.8, 1.8, 6, c('#38bdf8'), c('#818cf8'), hitFlash, { outline: 1.9, capTop: true, capColor: '#facc15' });
    mb.sphere(5.5, 0, 18.2, 5.8, c('#fde68a'), spOpt({ outline: 1.8 }));
    mb.cone(6.5, 0, 17.2, 9.8, 0, 11.6, 4.6, c('#f8fafc'), 1.8);
    mb.poly(
      [
        [4, -5.6, 19.6],
        [9.8, 0, 19.8],
        [4, 5.6, 19.6],
        [9.2, 0, 17.8],
      ],
      c('#facc15'),
      polyOpt({ outline: 1.7, doubleSided: true })
    );
    mb.sphere(10.6, 0, 21.6, 2.5, c('#fef08a'), { outline: 1.4, unlit: true, specular: false });
    mb.sphere(11.4, 0, 21.6, 1.2, c('#ffffff'), { outline: 0, unlit: true, specular: false });

    mb.limb([1, -9.2, 12.2], [8.5, -12.8, 13.0], 2.4, 2.0, c('#fde68a'), 1.8);
    addArmorFrustum(mb, 5.2, -11.2, 9.6, 14.6, 3.8, 3.8, 2.2, 2.2, 6, c('#14161d'), c('#facc15'), hitFlash, { outline: 1.55 });

    const castReach = atkPulse * 11;
    mb.limb([1, 9.2, 12.2], [10 + castReach * 0.5, 11, 12], 2.6, 2.2, c('#fde68a'), 1.9);
    addArmorFrustum(mb, 5.5 + castReach * 0.25, 10.2, 9.4, 14.4, 3.8, 3.8, 2.2, 2.2, 6, c('#14161d'), c('#facc15'), hitFlash, { outline: 1.55 });
    mb.custom(16 + castReach, 11, 13, 3, (c2d, sx, sy, s) => {
      c2d.save();
      c2d.translate(sx, sy);
      c2d.rotate(angle);
      c2d.scale(s, s);
      const relicCol = hitFlash ? '#ffffff' : elementMeta ? elementMeta.color : '#fde047';
      const glowCol = elementMeta ? elementMeta.glowColor : '#22d3ee';
      const pulse = 9.5 + Math.sin(time * 10) * 0.8 + (attackTimer > 0 ? 2.2 : 0);

      if (!hitFlash) {
        c2d.fillStyle = glowCol;
        c2d.globalAlpha *= 0.42;
        c2d.beginPath();
        c2d.arc(6, 0, pulse + 4, 0, Math.PI * 2);
        c2d.fill();
        c2d.globalAlpha = 1;
      }

      c2d.save();
      c2d.translate(6, 0);
      c2d.rotate(time * 3.2);
      c2d.strokeStyle = '#4338ca';
      c2d.lineWidth = 3.2;
      c2d.beginPath();
      c2d.arc(0, 0, pulse, 0, Math.PI * 2);
      c2d.stroke();
      c2d.strokeStyle = relicCol;
      c2d.lineWidth = 2.4;
      c2d.stroke();

      c2d.strokeStyle = glowCol;
      c2d.lineWidth = 1.9;
      c2d.beginPath();
      c2d.ellipse(0, 0, pulse * 0.72, pulse * 0.36, time * 2.5, 0, Math.PI * 2);
      c2d.stroke();

      c2d.strokeStyle = hitFlash ? '#ffffff' : '#6366f1';
      c2d.lineWidth = 1.8;
      c2d.beginPath();
      c2d.moveTo(-pulse, 0);
      c2d.lineTo(pulse, 0);
      c2d.moveTo(0, -pulse);
      c2d.lineTo(0, pulse);
      c2d.stroke();

      c2d.fillStyle = hitFlash ? '#ffffff' : glowCol;
      c2d.strokeStyle = '#4338ca';
      c2d.lineWidth = 1.4;
      c2d.beginPath();
      c2d.arc(0, 0, 3.8, 0, Math.PI * 2);
      c2d.fill();
      c2d.stroke();
      c2d.restore();
      c2d.restore();
    });
  }
  }

  // Render sorted 3D mesh with squash/stretch oriented along the hero's facing axis
  ctx.save();
  ctx.translate(x, y);
  if (alpha < 1) {
    ctx.globalAlpha *= alpha;
  }
  if (squashX !== 1 || squashY !== 1) {
    ctx.rotate(angle);
    ctx.scale(squashX, squashY);
    ctx.rotate(-angle);
  }
  mb.render(ctx);
  ctx.restore();
}
