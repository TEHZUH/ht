import { EnemyEntity } from './types';
import { MeshBuilder3D, Vec3 } from './summonModels3d';

export interface MinionModelRenderOptions {
  enemy: EnemyEntity;
  time: number;
}

function drawStygianReaper3D(
  mb: MeshBuilder3D,
  e: EnemyEntity,
  time: number,
  windupBlend: number,
  attackBlend: number,
  flash: boolean
): void {
  const c = (hex: string) => (flash ? '#ffffff' : hex);
  const spOpt = (extra?: { hiColor?: string; loColor?: string; outline?: number; specular?: boolean; unlit?: boolean }) =>
    flash ? { ...extra, unlit: true, specular: false } : extra;
  const polyOpt = (extra?: { outline?: number; doubleSided?: boolean; unlit?: boolean; depthBias?: number }) =>
    flash ? { ...extra, unlit: true } : extra;

  const robeDark = '#2e1065';
  const robeMid = '#4c1d95';
  const robeTrim = '#7c3aed';
  const boneCol = '#e2e8f0';
  const glowCol = e.state === 'WINDUP' ? '#f43f5e' : '#c084fc';
  const eyeCol = e.state === 'WINDUP' ? '#fef08a' : '#38bdf8';

  const hoverZ = Math.sin(time * 6.2 + e.id) * 2.2 + 2.5;
  const cloakWave = Math.sin(time * 8 + e.id) * 2.0;

  // 1. Swirling underworld soul wisps beneath hovering cloak
  for (let i = 0; i < 4; i++) {
    const ang = time * 3.4 + i * (Math.PI / 2) + e.id;
    const rx = Math.cos(ang) * 9.5;
    const ry = Math.sin(ang) * 9.5;
    mb.sphere(rx - 2, ry, 1.5 + Math.sin(time * 7 + i) * 1.4, 2.3, c(glowCol), spOpt({ outline: 1.3, unlit: true }));
  }

  // 2. Tattered floating spectral cloak skirt
  for (let i = 0; i < 6; i++) {
    const a1 = (Math.PI * 2 * i) / 6;
    const a2 = (Math.PI * 2 * (i + 1)) / 6;
    const rTop = 8.2;
    const rBot = 13.5 + (i % 2 === 0 ? 1.8 : -1.0);
    const wave = Math.sin(time * 7.5 + i * 1.1) * 1.8;
    mb.poly(
      [
        [Math.cos(a1) * rTop, Math.sin(a1) * rTop, 11 + hoverZ],
        [Math.cos(a2) * rTop, Math.sin(a2) * rTop, 11 + hoverZ],
        [Math.cos(a2) * rBot - 2.2, Math.sin(a2) * rBot + wave * 0.4, 0.8 + hoverZ * 0.4],
        [Math.cos(a1) * rBot - 2.2, Math.sin(a1) * rBot + wave * 0.4, 0.8 + hoverZ * 0.4],
      ],
      c(i % 2 === 0 ? robeDark : robeMid),
      polyOpt({ outline: 2.0, doubleSided: true })
    );
  }

  // Trailing back cloak tatters
  mb.poly(
    [
      [-5, -5, 16 + hoverZ],
      [-5, 5, 16 + hoverZ],
      [-18, cloakWave + 3, 4 + hoverZ * 0.5],
      [-18, cloakWave - 3, 4 + hoverZ * 0.5],
    ],
    c(robeMid),
    polyOpt({ outline: 1.9, doubleSided: true })
  );

  // 3. Spectral Ribcage Torso & Mantle
  mb.sphere(0, 0, 14 + hoverZ, 9.6, c(robeDark), spOpt({ hiColor: robeMid, loColor: '#1e1b4b', outline: 2.4 }));
  for (let r = 0; r < 3; r++) {
    const rz = 11.5 + r * 3.1 + hoverZ;
    mb.limb([4.2, -5.2 + r * 0.4, rz], [7.8, 0, rz - 0.6], 1.35, 1.5, c(boneCol), 1.4);
    mb.limb([4.2, 5.2 - r * 0.4, rz], [7.8, 0, rz - 0.6], 1.35, 1.5, c(boneCol), 1.4);
  }
  // Glowing sternum soul-gem
  mb.sphere(7.6, 0, 15.2 + hoverZ, 2.5, c(glowCol), spOpt({ outline: 1.4, unlit: !flash }));

  // 4. Horned Obsidian Pauldrons with silver tips
  for (const side of [-1, 1]) {
    mb.sphere(0, side * 10.2, 18.8 + hoverZ, 4.9, c(robeTrim), spOpt({ outline: 2.1 }));
    mb.cone(0, side * 11.5, 20 + hoverZ, -3.5, side * 17.5, 26.5 + hoverZ, 1.9, c(boneCol), 1.7);
  }

  // 5. Hooded Skull Head & Twin Glowing Eyes
  const headZ = 25.5 + hoverZ;
  mb.sphere(2.2, 0, headZ, 6.9, c(boneCol), spOpt({ hiColor: '#ffffff', loColor: '#94a3b8', outline: 2.3 }));
  // Pointed dark wraith hood arching over the skull
  mb.poly(
    [
      [-7, -7, headZ - 3],
      [6, -7.5, headZ + 2],
      [9.5, 0, headZ + 5.5],
      [6, 7.5, headZ + 2],
      [-7, 7, headZ - 3],
      [-11, 0, headZ + 6.5],
    ],
    c(robeDark),
    polyOpt({ outline: 2.2, doubleSided: true })
  );
  mb.cone(-4, 0, headZ + 4, -14, 0, headZ + 8.5, 4.2, c(robeMid), 2.0);
  if (!flash) {
    mb.sphere(7.4, -2.7, headZ + 0.6, 1.85, eyeCol, { outline: 1.2, unlit: true });
    mb.sphere(7.4, 2.7, headZ + 0.6, 1.85, eyeCol, { outline: 1.2, unlit: true });
  }

  // 6. Articulated Arms & Sweeping Spectral Scythe
  // Windup draws scythe back to right flank; attack sweeps wide across front-left
  const swingYaw = -0.95 - windupBlend * 1.15 + attackBlend * 2.95;
  const cosS = Math.cos(swingYaw);
  const sinS = Math.sin(swingYaw);

  const gripMid: Vec3 = [
    7.5 + cosS * 6.5,
    sinS * 8.5 + 3.0,
    15.5 + hoverZ + windupBlend * 4.5 - attackBlend * 3.0,
  ];
  const gripButt: Vec3 = [
    gripMid[0] - cosS * 12,
    gripMid[1] - sinS * 12,
    gripMid[2] - 4.5,
  ];
  const staffTip: Vec3 = [
    gripMid[0] + cosS * 16.5,
    gripMid[1] + sinS * 16.5,
    gripMid[2] + 8.5 - attackBlend * 6.0,
  ];

  // Right arm holding shaft, left claw reaching forward
  mb.limb([1, 9.8, 17.5 + hoverZ], gripMid, 2.8, 2.2, c(boneCol), 1.8);
  mb.sphere(gripMid[0], gripMid[1], gripMid[2], 2.7, c(robeTrim), spOpt({ outline: 1.7 }));

  const leftClaw: Vec3 = [10.5 + attackBlend * 5.5, -10.5 + attackBlend * 4.5, 14.5 + hoverZ];
  mb.limb([1, -9.8, 17.5 + hoverZ], leftClaw, 2.7, 2.1, c(boneCol), 1.8);
  mb.cone(leftClaw[0], leftClaw[1], leftClaw[2], leftClaw[0] + 5.5, leftClaw[1] + 1, leftClaw[2] - 1.5, 1.5, c(glowCol), 1.5);

  // Scythe haft
  mb.limb(gripButt, staffTip, 1.65, 1.85, c('#334155'), 1.9);
  mb.sphere(staffTip[0], staffTip[1], staffTip[2], 2.6, c(robeTrim), spOpt({ outline: 1.6 }));

  // Curved 3D Spectral Crescent Scythe Blade protruding perpendicularly from staffTip
  const perpX = -sinS;
  const perpY = cosS;
  const bladeMid: Vec3 = [
    staffTip[0] + perpX * 11.5 + cosS * 3.5,
    staffTip[1] + perpY * 11.5 + sinS * 3.5,
    staffTip[2] + 2.5,
  ];
  const bladeTip: Vec3 = [
    staffTip[0] + perpX * 19.5 - cosS * 5.0,
    staffTip[1] + perpY * 19.5 - sinS * 5.0,
    staffTip[2] - 3.5,
  ];
  const bladeInner: Vec3 = [
    staffTip[0] + perpX * 9.0 - cosS * 2.5,
    staffTip[1] + perpY * 9.0 - sinS * 2.5,
    staffTip[2] - 1.0,
  ];

  mb.poly(
    [staffTip, bladeMid, bladeTip, bladeInner],
    c(glowCol),
    polyOpt({ outline: 2.1, doubleSided: true, unlit: !flash })
  );
  // Bright razor edge accent
  mb.limb(bladeMid, bladeTip, 1.3, 0.6, c('#f5d0fe'), 1.3);
}

function drawForgeCrusher3D(
  mb: MeshBuilder3D,
  e: EnemyEntity,
  time: number,
  stride: number,
  moveBlend: number,
  windupBlend: number,
  attackBlend: number,
  flash: boolean
): void {
  const c = (hex: string) => (flash ? '#ffffff' : hex);
  const spOpt = (extra?: { hiColor?: string; loColor?: string; outline?: number; specular?: boolean; unlit?: boolean }) =>
    flash ? { ...extra, unlit: true, specular: false } : extra;
  const polyOpt = (extra?: { outline?: number; doubleSided?: boolean; unlit?: boolean; depthBias?: number }) =>
    flash ? { ...extra, unlit: true } : extra;

  const stoneBase = '#292524';
  const stoneHi = '#57534e';
  const stoneLo = '#1c1917';
  const bronzeCol = '#b45309';
  const magmaCol = e.state === 'WINDUP' ? '#facc15' : '#f97316';

  const stepL = stride * 4.5;
  const stepR = -stride * 4.5;
  const stompZ = Math.abs(stride) * moveBlend * 1.8;

  // 1. Heavy basalt legs & iron-plated boots
  mb.limb([0, -7, 4], [1.5 + stepL, -7.8, -2 + Math.max(0, stride) * 2], 4.6, 3.8, c(stoneLo), 2.2);
  mb.limb([0, 7, 4], [1.5 + stepR, 7.8, -2 + Math.max(0, -stride) * 2], 4.6, 3.8, c(stoneLo), 2.2);
  mb.sphere(2.8 + stepL, -7.8, -2.5, 4.1, c(bronzeCol), spOpt({ outline: 2.0 }));
  mb.sphere(2.8 + stepR, 7.8, -2.5, 4.1, c(bronzeCol), spOpt({ outline: 2.0 }));

  // 2. Massive obsidian torso with glowing magma core
  mb.sphere(0, 0, 12 + stompZ * 0.4, 12.2, c(stoneBase), spOpt({ hiColor: stoneHi, loColor: stoneLo, outline: 2.6 }));
  // Bronze furnace chest belt & glowing molten core
  mb.poly(
    [
      [9, -7.5, 17 + stompZ * 0.3],
      [12.5, 0, 18 + stompZ * 0.3],
      [9, 7.5, 17 + stompZ * 0.3],
      [8, 5, 7 + stompZ * 0.3],
      [8, -5, 7 + stompZ * 0.3],
    ],
    c(bronzeCol),
    polyOpt({ outline: 2.1, doubleSided: true })
  );
  mb.sphere(11.4, 0, 12.6 + stompZ * 0.3, 3.4 + Math.sin(time * 9 + e.id) * 0.3, c(magmaCol), spOpt({ outline: 1.6, unlit: !flash }));

  // Back volcanic vent stacks
  for (const side of [-1, 1]) {
    mb.limb([-7, side * 5.2, 14 + stompZ * 0.3], [-11.5, side * 6.8, 22.5 + stompZ * 0.3], 2.7, 1.9, c(stoneLo), 1.9);
    mb.sphere(-11.5, side * 6.8, 23 + stompZ * 0.3, 2.0, c(magmaCol), spOpt({ outline: 1.4, unlit: !flash }));
  }

  // 3. Asymmetric spiked basalt/bronze pauldrons
  for (const side of [-1, 1]) {
    const py = side * 13.2;
    mb.sphere(0, py, 17.5 + stompZ * 0.3, 6.4, c(side < 0 ? bronzeCol : stoneHi), spOpt({ outline: 2.3 }));
    mb.cone(0, py + side * 4.5, 19 + stompZ * 0.3, -2, py + side * 11, 25 + stompZ * 0.3, 2.2, c(magmaCol), 1.8);
  }

  // 4. Anvil-browed basalt golem head & glowing furnace visor
  const headZ = 24.5 + stompZ * 0.4;
  mb.sphere(2.5, 0, headZ, 7.2, c(stoneBase), spOpt({ hiColor: stoneHi, loColor: stoneLo, outline: 2.4 }));
  for (const side of [-1, 1]) {
    mb.cone(3.5, side * 5.5, headZ + 3.5, 7.5, side * 8.5, headZ + 9.5, 2.0, c(bronzeCol), 1.8);
  }
  if (!flash) {
    mb.poly(
      [
        [9.0, -4.4, headZ + 1.6],
        [9.8, 0, headZ + 2.0],
        [9.0, 4.4, headZ + 1.6],
        [8.8, 3.6, headZ - 0.6],
        [8.8, -3.6, headZ - 0.6],
      ],
      magmaCol,
      { outline: 1.4, doubleSided: true, unlit: true }
    );
  }

  // 5. Two Armored Arms Gripping Oversized Molten War-Hammer
  // Raised overhead on windupBlend, slammed straight down in front on attackBlend
  const hammerFwd = 13.5 - windupBlend * 7.5 + attackBlend * 11.5;
  const hammerZ = 14.5 + windupBlend * 16.5 - attackBlend * 12.5;
  const hammerGrip: Vec3 = [hammerFwd, 0, hammerZ];
  const handleButt: Vec3 = [hammerFwd - 8.5 + windupBlend * 4, 0, hammerZ - 8.0 - windupBlend * 4];
  const headCenter: Vec3 = [hammerFwd + 5.5 - windupBlend * 2.5, 0, hammerZ + 8.5 - attackBlend * 8.0];

  for (const side of [-1, 1]) {
    const handPos: Vec3 = [hammerGrip[0] - side * 1.2, side * 4.2, hammerGrip[2]];
    mb.limb([2, side * 12.5, 16.5 + stompZ * 0.3], handPos, 3.8, 3.1, c(stoneBase), 2.1);
    mb.sphere(handPos[0], handPos[1], handPos[2], 3.4, c(bronzeCol), spOpt({ outline: 1.9 }));
  }

  // War-hammer iron shaft
  mb.limb(handleButt, headCenter, 2.0, 2.3, c('#475569'), 2.0);

  // Heavy cylindrical/faceted War-Hammer head (wide across Y axis)
  const hLeft: Vec3 = [headCenter[0], -10.5, headCenter[2]];
  const hRight: Vec3 = [headCenter[0], 10.5, headCenter[2]];
  mb.limb(hLeft, hRight, 6.2, 6.2, c(stoneLo), 2.6);
  // Glowing molten striking caps on both ends of the hammer head
  mb.sphere(hLeft[0], hLeft[1], hLeft[2], 5.8, c(bronzeCol), spOpt({ outline: 2.2 }));
  mb.sphere(hRight[0], hRight[1], hRight[2], 5.8, c(bronzeCol), spOpt({ outline: 2.2 }));
  mb.sphere(headCenter[0] + 3.8, 0, headCenter[2], 3.5, c(magmaCol), spOpt({ outline: 1.6, unlit: !flash }));
}

export function drawMinion3DModel(
  ctx: CanvasRenderingContext2D,
  opts: MinionModelRenderOptions
): void {
  const { enemy: e, time } = opts;
  const flash = e.hitFlashTimer > 0;
  const spd = Math.hypot(e.vx, e.vy);
  const moveBlend = spd > 12 ? Math.min(1, spd / Math.max(70, e.speed)) : 0;
  const stride = Math.sin(time * 10.5 + e.id) * moveBlend;

  const windupBlend =
    e.state === 'WINDUP' && e.stateDuration > 0
      ? Math.min(1, 1 - e.stateTimer / e.stateDuration)
      : 0;
  const attackBlend =
    e.state === 'ATTACK'
      ? Math.max(0, Math.min(1, e.stateTimer / 0.22))
      : 0;

  const scale = e.radius / 18;
  const mb = new MeshBuilder3D(e.facing, scale, 0);

  if (e.kind === 'STYGIAN_REAPER') {
    drawStygianReaper3D(mb, e, time, windupBlend, attackBlend, flash);
  } else if (e.kind === 'FORGE_CRUSHER') {
    drawForgeCrusher3D(mb, e, time, stride, moveBlend, windupBlend, attackBlend, flash);
  }

  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.squashX !== 1 || e.squashY !== 1) {
    ctx.rotate(e.facing);
    ctx.scale(e.squashX, e.squashY);
    ctx.rotate(-e.facing);
  }
  mb.render(ctx);
  ctx.restore();
}
