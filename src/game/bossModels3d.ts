import { EnemyEntity } from './types';
import { MeshBuilder3D, Vec3 } from './summonModels3d';

export interface BossModelRenderOptions {
  enemy: EnemyEntity;
  time: number;
}

function drawBossCyclops3D(
  mb: MeshBuilder3D,
  e: EnemyEntity,
  time: number,
  stride: number,
  moveBlend: number,
  windupBlend: number,
  attackBlend: number,
  flash: boolean,
  isDawnColossus: boolean
): void {
  const enraged = e.phase === 2;
  const c = (hex: string) => (flash ? '#ffffff' : hex);
  const spOpt = (extra?: { hiColor?: string; loColor?: string; outline?: number; specular?: boolean; unlit?: boolean }) =>
    flash ? { ...extra, unlit: true, specular: false } : extra;
  const polyOpt = (extra?: { outline?: number; doubleSided?: boolean; unlit?: boolean; depthBias?: number }) =>
    flash ? { ...extra, unlit: true } : extra;

  // Color palette: Polyphemus (volcanic bronze/umber Cyclops) vs Dawn Colossus (radiant auric Solar Titan)
  const skinBase = isDawnColossus
    ? enraged ? '#ea580c' : '#d97706'
    : enraged ? '#991b1b' : '#78350f';
  const skinHi = isDawnColossus
    ? enraged ? '#fb923c' : '#fbbf24'
    : enraged ? '#dc2626' : '#b45309';
  const skinLo = isDawnColossus ? '#78350f' : '#451a03';
  const armorBase = isDawnColossus
    ? enraged ? '#facc15' : '#eab308'
    : enraged ? '#dc2626' : '#d97706';
  const armorTrim = isDawnColossus ? '#fef08a' : '#f59e0b';
  const coreGlow = isDawnColossus ? '#fef08a' : enraged ? '#ef4444' : '#f97316';

  const stepL = stride * 6.5;
  const stepR = -stride * 6.5;
  const stompZ = Math.abs(stride) * moveBlend * 2.2;

  // 1. Pillar-like armored legs & iron-shod greaves
  mb.limb([0, -10, 6], [2 + stepL, -11, -3 + Math.max(0, stride) * 2.5], 6.4, 5.2, c(skinLo), 2.5);
  mb.limb([0, 10, 6], [2 + stepR, 11, -3 + Math.max(0, -stride) * 2.5], 6.4, 5.2, c(skinLo), 2.5);
  mb.sphere(3.5 + stepL, -11, -3.5, 5.6, c(armorBase), spOpt({ outline: 2.3 }));
  mb.sphere(3.5 + stepR, 11, -3.5, 5.6, c(armorBase), spOpt({ outline: 2.3 }));

  // 2. Studded leather & bronze war kilt plates
  for (let i = -2; i <= 2; i++) {
    mb.poly(
      [
        [6, i * 4.5 - 2.4, 8],
        [12, i * 5.2, 1],
        [6, i * 4.5 + 2.4, 8],
        [3, i * 4.2, 1.5],
      ],
      c(i === 0 ? armorBase : '#451a03'),
      polyOpt({ outline: 2.0, doubleSided: true })
    );
  }

  // 3. Colossal barrel torso & furnace chest core
  mb.sphere(0, 0, 14 + stompZ * 0.4, 17.5, c(skinBase), spOpt({ hiColor: skinHi, loColor: skinLo, outline: 3.0 }));
  // Sculpted bronze/solar breastplate & furnace grate
  mb.poly(
    [
      [13, -10, 21],
      [17, 0, 22],
      [13, 10, 21],
      [11, 7, 8],
      [11, -7, 8],
    ],
    c(armorBase),
    polyOpt({ outline: 2.4, doubleSided: true })
  );
  // Glowing furnace core in chest
  mb.sphere(15.2, 0, 15, 4.6 + Math.sin(time * 8) * 0.4, c(coreGlow), spOpt({ outline: 1.8, unlit: !flash }));

  // Back furnace / forge exhaust chimney vents
  for (const side of [-1, 1]) {
    mb.limb([-11, side * 7, 17], [-16, side * 9, 28], 3.4, 2.4, c('#334155'), 2.1);
    mb.sphere(-16, side * 9, 28.8, 2.6, c(coreGlow), spOpt({ outline: 1.6, unlit: !flash }));
  }

  // 4. Spiked Bronze Pauldrons
  for (const side of [-1, 1]) {
    const py = side * 18.5;
    mb.sphere(-1, py, 21 + stompZ * 0.3, 9.2, c(armorBase), spOpt({ outline: 2.5 }));
    // Three radial armor spikes on each pauldron
    mb.cone(-1, py + side * 6, 22, -2, py + side * 15, 29, 3.0, c('#cbd5e1'), 2.0);
    mb.cone(3, py + side * 5, 24, 6, py + side * 12, 31, 2.6, c(armorTrim), 1.9);
    mb.cone(-5, py + side * 5, 23, -10, py + side * 11, 29, 2.6, c('#94a3b8'), 1.9);
  }

  // 5. Towering Head & Iconic Giant Cyclops Eye (or Solar Visor Crown for Dawn Colossus)
  const headZ = 31 + stompZ * 0.5;
  mb.sphere(3, 0, headZ, 11.2, c(skinBase), spOpt({ hiColor: skinHi, loColor: skinLo, outline: 2.7 }));

  // Heavy bronze brow ridge / horned crown
  mb.poly(
    [
      [11, -9, headZ + 3],
      [14.5, 0, headZ + 5],
      [11, 9, headZ + 3],
      [7, 0, headZ + 8],
    ],
    c(armorBase),
    polyOpt({ outline: 2.2, doubleSided: true })
  );
  // Twin curved Titan horns
  for (const side of [-1, 1]) {
    mb.limb([4, side * 8.5, headZ + 5], [7, side * 14, headZ + 12], 3.1, 1.8, c('#334155'), 2.0);
    mb.cone(7, side * 14, headZ + 12, 12, side * 12, headZ + 18, 1.9, c(isDawnColossus ? '#fef08a' : '#e2e8f0'), 1.9);
  }
  // Dawn Colossus Solar Halo Crest
  if (isDawnColossus) {
    for (let r = -3; r <= 3; r++) {
      const rayAng = r * 0.34;
      mb.cone(
        -2,
        Math.sin(rayAng) * 8,
        headZ + 5 + Math.cos(rayAng) * 5,
        -6,
        Math.sin(rayAng) * 23,
        headZ + 9 + Math.cos(rayAng) * 18,
        2.5,
        c(r % 2 === 0 ? '#fde047' : '#f59e0b'),
        1.8
      );
    }
  }

  // Jutting lower jaw with tusks
  mb.sphere(8.5, 0, headZ - 5.5, 5.4, c(skinLo), spOpt({ outline: 2.1 }));
  for (const side of [-1, 1]) {
    mb.cone(11.5, side * 4.2, headZ - 5, 14.5, side * 4.8, headZ - 0.5, 1.7, c('#faf3e0'), 1.6);
  }

  // Unmistakable Giant Cyclops Eye
  mb.sphere(12.2, 0, headZ + 0.8, 5.8, c('#faf3e0'), spOpt({ outline: 2.4, unlit: true }));
  if (!flash) {
    const eyeCol = isDawnColossus ? '#facc15' : enraged ? '#ef4444' : '#f59e0b';
    mb.sphere(15.6, 0, headZ + 0.8, 3.2, eyeCol, { outline: 1.6, unlit: true });
    mb.poly(
      [
        [17.4, -0.7, headZ + 3.2],
        [17.8, 0.7, headZ + 3.2],
        [17.8, 0.7, headZ - 1.6],
        [17.4, -0.7, headZ - 1.6],
      ],
      '#0a0a0c',
      { outline: 0.8, doubleSided: true, unlit: true }
    );
  }

  // 6. Left Guard Arm (Spiked Cestus Fist)
  const leftReach = windupBlend * 5 - attackBlend * 3;
  mb.limb([3, -18, 19], [14 + leftReach, -17, 13], 5.0, 4.4, c(skinBase), 2.3);
  mb.sphere(16 + leftReach, -17, 12.5, 5.4, c(armorBase), spOpt({ outline: 2.2 }));
  mb.cone(19 + leftReach, -17, 13, 25 + leftReach, -17, 14, 2.2, c('#cbd5e1'), 1.8);

  // 7. Right Arm & Colossal Spiked Forge Maul / Club
  // Animates smoothly: cocks high back during WINDUP, smashes forward & down during ATTACK
  const swingYaw = windupBlend * -1.05 + attackBlend * 1.15 - stride * 0.14;
  const swingLift = windupBlend * 14 - attackBlend * 11;
  const handX = 11 + Math.cos(swingYaw) * 8;
  const handY = 18 + Math.sin(swingYaw) * 7;
  const handZ = 15 + swingLift * 0.6;

  mb.limb([3, 18, 20], [handX, handY, handZ], 5.2, 4.5, c(skinBase), 2.3);
  mb.sphere(handX, handY, handZ, 4.4, c(skinLo), spOpt({ outline: 2.1 }));

  // Club shaft extending forward from hand
  const tipDirX = Math.cos(swingYaw);
  const tipDirY = Math.sin(swingYaw);
  const clubBase: Vec3 = [handX - tipDirX * 7, handY - tipDirY * 7, handZ - 3];
  const clubHead: Vec3 = [handX + tipDirX * 32, handY + tipDirY * 32, handZ + 5 + swingLift * 0.4];
  mb.limb(clubBase, clubHead, 3.0, 4.2, c('#78350f'), 2.3);

  // Massive faceted iron/solar forge maul head
  const maulColor = isDawnColossus ? '#f59e0b' : '#475569';
  mb.sphere(clubHead[0], clubHead[1], clubHead[2], 9.2, c(maulColor), spOpt({
    hiColor: isDawnColossus ? '#fde047' : '#94a3b8',
    loColor: isDawnColossus ? '#92400e' : '#1e293b',
    outline: 2.6,
  }));
  // Glowing forge bands & steel spikes protruding from the maul head
  mb.sphere(clubHead[0] + tipDirX * 2, clubHead[1] + tipDirY * 2, clubHead[2] + 1, 5.2, c(coreGlow), spOpt({ outline: 1.8, unlit: !flash }));
  for (let s = 0; s < 5; s++) {
    const sa = (Math.PI * 2 * s) / 5 + time * 0.4;
    const sx = Math.cos(sa) * 7.5;
    const sy = Math.sin(sa) * 7.5;
    mb.cone(
      clubHead[0] + sx * 0.5,
      clubHead[1] + sy * 0.5,
      clubHead[2] + Math.sin(sa * 2) * 3,
      clubHead[0] + sx * 1.9,
      clubHead[1] + sy * 1.9,
      clubHead[2] + Math.sin(sa * 2) * 6,
      2.4,
      c('#e2e8f0'),
      1.8
    );
  }
}

function drawBossMedusa3D(
  mb: MeshBuilder3D,
  e: EnemyEntity,
  time: number,
  windupBlend: number,
  attackBlend: number,
  flash: boolean
): void {
  const enraged = e.phase === 2;
  const c = (hex: string) => (flash ? '#ffffff' : hex);
  const spOpt = (extra?: { hiColor?: string; loColor?: string; outline?: number; specular?: boolean; unlit?: boolean }) =>
    flash ? { ...extra, unlit: true, specular: false } : extra;
  const polyOpt = (extra?: { outline?: number; doubleSided?: boolean; unlit?: boolean; depthBias?: number }) =>
    flash ? { ...extra, unlit: true } : extra;

  const scaleBase = enraged ? '#15803d' : '#166534';
  const scaleBright = enraged ? '#4ade80' : '#22c55e';
  const bellyGold = '#eab308';
  const goldTrim = '#facc15';
  const eyeGlow = enraged ? '#facc15' : '#bef264';
  const hoverZ = 2.0 + Math.sin(time * 4.5 + e.id) * 1.6;

  // 1. Articulated 3D Coiled Serpent Tail (10 tapering segments undulating behind & curling underneath)
  const tailSegs = 10;
  let prevPt: Vec3 = [3, 0, 5 + hoverZ * 0.5];
  for (let i = 1; i <= tailSegs; i++) {
    const t = i / tailSegs;
    const wave = Math.sin(time * 5.2 - t * 4.6 + e.id) * (8 + t * 14);
    const coilCurl = Math.cos(time * 3.4 - t * 3.2) * (t * 6);
    const lx = 3 - t * 48 + coilCurl;
    const ly = wave;
    const lz = Math.max(0.5, (1 - t) * 5.5 + Math.sin(t * Math.PI) * 3.5);
    const rPrev = 11.0 * (1 - (t - 0.1) * 0.78);
    const rCurr = 11.0 * (1 - t * 0.82);
    mb.limb(prevPt, [lx, ly, lz], Math.max(2.2, rPrev), Math.max(1.4, rCurr), c(i % 2 === 0 ? scaleBase : scaleBright), 2.3);
    // Golden dorsal scale crest along top of tail
    if (i % 2 === 1 && i < tailSegs) {
      mb.cone(lx, ly, lz + rCurr * 0.6, lx - 3, ly, lz + rCurr * 1.6, 2.0, c(goldTrim), 1.6);
    }
    prevPt = [lx, ly, lz];
  }
  // Golden barbed serpent tail blade tip
  mb.cone(prevPt[0], prevPt[1], prevPt[2], prevPt[0] - 9, prevPt[1] * 1.06, prevPt[2] + 3, 2.8, c(goldTrim), 1.9);

  // 2. Royal Gorgon Torso, Emerald Scale Cuirass & Flared Hip Fins
  mb.sphere(1, 0, 12 + hoverZ, 12.2, c(scaleBase), spOpt({ hiColor: scaleBright, loColor: '#052e16', outline: 2.7 }));
  // Golden Gorgon Corset Breastplate
  mb.poly(
    [
      [9.5, -7.5, 17 + hoverZ],
      [13.5, 0, 18.5 + hoverZ],
      [9.5, 7.5, 17 + hoverZ],
      [8.0, 0, 7 + hoverZ],
    ],
    c(bellyGold),
    polyOpt({ outline: 2.2, doubleSided: true })
  );
  mb.sphere(12.2, 0, 14.5 + hoverZ, 3.2, c('#a3e635'), spOpt({ outline: 1.6, unlit: !flash }));

  // Flared Golden Serpent Shoulder Fins & Royal Cape Ribbons
  for (const side of [-1, 1]) {
    mb.poly(
      [
        [1, side * 9, 19 + hoverZ],
        [-7, side * 19, 25 + hoverZ],
        [-11, side * 14, 13 + hoverZ],
        [-2, side * 9, 12 + hoverZ],
      ],
      c(side === -1 ? '#14532d' : '#166534'),
      polyOpt({ outline: 2.2, doubleSided: true })
    );
    mb.sphere(0, side * 12, 20 + hoverZ, 5.2, c(goldTrim), spOpt({ outline: 2.1 }));
  }

  // 3. Sculpted Gorgon Head, Royal Diadem & Petrifying Gaze Eyes
  const headZ = 26 + hoverZ;
  mb.sphere(2.5, 0, headZ, 8.8, c('#4ade80'), spOpt({ hiColor: '#bbf7d0', loColor: '#15803d', outline: 2.5 }));
  // Golden Crescent Gorgon Diadem
  mb.poly(
    [
      [8.5, -6.5, headZ + 4],
      [11.5, 0, headZ + 9],
      [8.5, 6.5, headZ + 4],
      [7.0, 0, headZ + 3],
    ],
    c(goldTrim),
    polyOpt({ outline: 2.0, doubleSided: true })
  );
  // Glowing Petrifying Eyes
  const eyeR = 2.1 + windupBlend * 0.9;
  mb.sphere(9.8, -3.5, headZ + 1.2, eyeR, c(eyeGlow), spOpt({ outline: 1.4, unlit: true }));
  mb.sphere(9.8, 3.5, headZ + 1.2, eyeR, c(eyeGlow), spOpt({ outline: 1.4, unlit: true }));

  // 4. Crown of 7 Articulated 3D Writhing Hair Vipers with Viper Heads & Forked Tongues
  for (let s = 0; s < 7; s++) {
    const spread = (s - 3) * 0.48;
    const wag1 = Math.sin(time * 7.5 + s * 1.25) * 4.5;
    const wag2 = Math.cos(time * 6.5 + s * 1.6) * 5.2;
    const lunge = (windupBlend * 7 + attackBlend * 9) * (1 - Math.abs(s - 3) * 0.14);

    const basePt: Vec3 = [
      1.5 + Math.cos(spread) * 4,
      Math.sin(spread) * 6.2,
      headZ + 6.5,
    ];
    const midPt: Vec3 = [
      basePt[0] - 2 + Math.cos(spread) * 7 + lunge * 0.4,
      basePt[1] + Math.sin(spread) * 9 + wag1,
      headZ + 14 + Math.abs(s - 3) * 0.6,
    ];
    const headPt: Vec3 = [
      midPt[0] + Math.cos(spread) * 6 + lunge,
      midPt[1] + Math.sin(spread) * 6 + wag2 * 0.7,
      headZ + 13 + Math.sin(time * 8 + s) * 2.5 - attackBlend * 3,
    ];

    const viperCol = s % 2 === 0 ? (enraged ? '#a3e635' : '#22c55e') : '#15803d';
    mb.limb(basePt, midPt, 2.4, 1.9, c(viperCol), 1.8);
    mb.limb(midPt, headPt, 1.9, 1.4, c(viperCol), 1.8);

    // 3D Viper Head + Glowing Eye + Crimson Fang/Tongue
    mb.sphere(headPt[0], headPt[1], headPt[2], 2.5, c(enraged ? '#bef264' : '#4ade80'), spOpt({ outline: 1.7 }));
    const fangTip: Vec3 = [
      headPt[0] + Math.cos(spread) * 4.8 + 2.5,
      headPt[1] + Math.sin(spread) * 4.8,
      headPt[2] - 0.5,
    ];
    mb.cone(headPt[0], headPt[1], headPt[2], fangTip[0], fangTip[1], fangTip[2], 1.4, c('#ef4444'), 1.3);
  }

  // 5. Twin Gorgon Arms wielding Serpent-Fang Venom Staves / Daggers
  for (const side of [-1, 1]) {
    const reach = windupBlend * 7 + attackBlend * 10;
    const armY = side * 13;
    const handPt: Vec3 = [12 + reach, armY, 17 + hoverZ + windupBlend * 4];
    mb.limb([2, side * 11, 19 + hoverZ], handPt, 3.0, 2.5, c('#4ade80'), 2.0);
    mb.sphere(handPt[0], handPt[1], handPt[2], 2.8, c(goldTrim), spOpt({ outline: 1.8 }));
    // Curved serpent-fang blade
    mb.limb(handPt, [handPt[0] + 12, handPt[1] - side * 2, handPt[2] + 3], 1.8, 1.0, c('#a3e635'), 1.7);
    mb.cone(
      handPt[0] + 12,
      handPt[1] - side * 2,
      handPt[2] + 3,
      handPt[0] + 19,
      handPt[1] - side * 4,
      handPt[2] + 1,
      1.6,
      c('#bef264'),
      1.6
    );
  }
}

function drawBossCerberus3D(
  mb: MeshBuilder3D,
  e: EnemyEntity,
  time: number,
  stride: number,
  moveBlend: number,
  windupBlend: number,
  attackBlend: number,
  flash: boolean
): void {
  const enraged = e.phase === 2;
  const c = (hex: string) => (flash ? '#ffffff' : hex);
  const spOpt = (extra?: { hiColor?: string; loColor?: string; outline?: number; specular?: boolean; unlit?: boolean }) =>
    flash ? { ...extra, unlit: true, specular: false } : extra;

  const furBase = enraged ? '#27272a' : '#18181b';
  const furHi = enraged ? '#52525b' : '#3f3f46';
  const furLo = '#09090b';
  const fireCol = enraged ? '#ef4444' : '#f97316';
  const fireHot = enraged ? '#fde047' : '#facc15';
  const ironCol = '#64748b';

  const gallopF = stride * 6.5;
  const gallopB = -stride * 6.5;
  const bodyBob = Math.abs(stride) * moveBlend * 2.5 + windupBlend * -2.2 + attackBlend * 3.0;

  // 1. Quadruped Muscled Obsidian Body (Haunches + Massive Chest)
  mb.sphere(-10, 0, 10 + bodyBob, 12.0, c(furBase), spOpt({ hiColor: furHi, loColor: furLo, outline: 2.7 }));
  mb.sphere(7, 0, 13 + bodyBob, 15.2, c(furBase), spOpt({ hiColor: furHi, loColor: furLo, outline: 3.0 }));

  // 2. Four Heavy Clawed Hellhound Legs
  // Front legs
  mb.limb([8, -11, 11 + bodyBob], [13 + gallopF, -13, -2], 4.8, 3.6, c(furBase), 2.3);
  mb.limb([8, 11, 11 + bodyBob], [13 - gallopF, 13, -2], 4.8, 3.6, c(furBase), 2.3);
  mb.sphere(15 + gallopF, -13, -2.5, 4.0, c('#3f3f46'), spOpt({ outline: 2.0 }));
  mb.sphere(15 - gallopF, 13, -2.5, 4.0, c('#3f3f46'), spOpt({ outline: 2.0 }));
  // Hind legs
  mb.limb([-11, -10, 9 + bodyBob], [-14 + gallopB, -12, -2], 5.0, 3.5, c(furLo), 2.3);
  mb.limb([-11, 10, 9 + bodyBob], [-14 - gallopB, 12, -2], 5.0, 3.5, c(furLo), 2.3);
  mb.sphere(-12 + gallopB, -12, -2.5, 3.8, c('#3f3f46'), spOpt({ outline: 2.0 }));
  mb.sphere(-12 - gallopB, 12, -2.5, 3.8, c('#3f3f46'), spOpt({ outline: 2.0 }));

  // Golden-iron claws on paws
  for (const [px, py] of [
    [15 + gallopF, -13],
    [15 - gallopF, 13],
    [-12 + gallopB, -12],
    [-12 - gallopB, 12],
  ]) {
    mb.cone(px + 2, py, -3, px + 7, py, -3.5, 1.4, c(fireCol), 1.4);
  }

  // 3. Whip-Like Barbed Hellfire Tail + Spine Flame Ridge
  let tPrev: Vec3 = [-18, 0, 12 + bodyBob];
  for (let t = 1; t <= 5; t++) {
    const frac = t / 5;
    const wag = Math.sin(time * 9 + t * 0.9 + e.id) * (4 + frac * 10);
    const nx = -18 - t * 6.5;
    const ny = wag;
    const nz = 12 + bodyBob + Math.sin(frac * Math.PI) * 7 + frac * 4;
    mb.limb(tPrev, [nx, ny, nz], 3.2 - frac * 1.4, 2.8 - frac * 1.4, c(furBase), 2.0);
    tPrev = [nx, ny, nz];
  }
  // Flaming arrow-barb tail tip
  mb.cone(tPrev[0], tPrev[1], tPrev[2], tPrev[0] - 8, tPrev[1] * 1.1, tPrev[2] + 5, 3.2, c(fireCol), 1.8);
  mb.sphere(tPrev[0] - 2, tPrev[1], tPrev[2] + 1, 2.4, c(fireHot), spOpt({ outline: 1.4, unlit: !flash }));

  // Roaring Blazing Hellfire Mane along Dorsal Spine
  for (let m = 0; m < 5; m++) {
    const mx = 10 - m * 6.5;
    const mz = 24 + bodyBob - m * 1.6;
    const flicker = Math.sin(time * 14 + m * 1.7) * 2.5;
    mb.cone(mx, 0, mz - 3, mx - 6, flicker * 0.35, mz + 9 + flicker, 4.4, c(m % 2 === 0 ? fireCol : fireHot), 1.9);
  }

  // 4. Spiked Iron Hades Collar + Broken Underworld Chains
  for (let sp = -3; sp <= 3; sp++) {
    const a = sp * 0.42;
    const cx = 13 + Math.cos(a) * 5;
    const cy = Math.sin(a) * 14;
    const cz = 18 + bodyBob + Math.cos(a) * 4;
    mb.sphere(cx, cy, cz, 2.8, c(ironCol), spOpt({ outline: 1.8 }));
    mb.cone(cx, cy, cz, cx + Math.cos(a) * 3, cy + Math.sin(a) * 6, cz + 6, 1.8, c('#cbd5e1'), 1.6);
  }
  // Trailing broken iron chain links on collar sides
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const sway = Math.sin(time * 6 + k + side) * 1.8;
      mb.sphere(6 - k * 5, side * (16 + k * 2) + sway, 13 - k * 3 + bodyBob, 2.2, c('#94a3b8'), spOpt({ outline: 1.6 }));
    }
  }

  // 5. Three Distinct Articulated 3D Hellhound Heads Fanning Forward
  const headConfigs = [
    { yaw: -0.52, sideY: -10.5, zOff: 21, scale: 0.92, bobOffset: 0.8 },
    { yaw: 0, sideY: 0, zOff: 24.5, scale: 1.08, bobOffset: 0 },
    { yaw: 0.52, sideY: 10.5, zOff: 21, scale: 0.92, bobOffset: 1.6 },
  ];

  for (const hc of headConfigs) {
    const cosH = Math.cos(hc.yaw);
    const sinH = Math.sin(hc.yaw);
    const snap = Math.max(0, Math.sin(time * 5 + hc.bobOffset)) * 0.15 + windupBlend * 0.45 + attackBlend * 0.65;
    const neckReach = 14 + windupBlend * 3 + attackBlend * 6;
    const headBob = Math.sin(time * 6 + hc.bobOffset) * 1.4;

    const neckBase: Vec3 = [12, hc.sideY * 0.6, 17 + bodyBob];
    const skullPos: Vec3 = [
      12 + cosH * neckReach,
      hc.sideY + sinH * (neckReach * 0.85),
      hc.zOff + bodyBob + headBob,
    ];

    // Muscular neck + flame ruff around collar
    mb.limb(neckBase, skullPos, 6.2 * hc.scale, 5.2 * hc.scale, c(furBase), 2.3);
    mb.cone(
      skullPos[0] - cosH * 3,
      skullPos[1] - sinH * 3,
      skullPos[2] + 3,
      skullPos[0] - cosH * 9,
      skullPos[1] - sinH * 9,
      skullPos[2] + 10,
      4.5 * hc.scale,
      c(fireCol),
      1.8
    );

    // Cranium sphere
    mb.sphere(skullPos[0], skullPos[1], skullPos[2], 7.0 * hc.scale, c(furBase), spOpt({ hiColor: furHi, loColor: furLo, outline: 2.5 }));

    // Pointed Hound Ears
    for (const earSide of [-1, 1]) {
      const ex = skullPos[0] - cosH * 2 - sinH * earSide * 4.5 * hc.scale;
      const ey = skullPos[1] - sinH * 2 + cosH * earSide * 4.5 * hc.scale;
      mb.cone(
        ex,
        ey,
        skullPos[2] + 4 * hc.scale,
        ex - cosH * 3,
        ey + earSide * 2,
        skullPos[2] + 12 * hc.scale,
        2.1 * hc.scale,
        c(furHi),
        1.8
      );
    }

    // Upper Snarling Snout
    const muzzleTip: Vec3 = [
      skullPos[0] + cosH * 13 * hc.scale,
      skullPos[1] + sinH * 13 * hc.scale,
      skullPos[2] - 0.5 + snap * 2.2,
    ];
    mb.limb(
      [skullPos[0] + cosH * 3, skullPos[1] + sinH * 3, skullPos[2] + 0.5],
      muzzleTip,
      4.6 * hc.scale,
      2.8 * hc.scale,
      c(furHi),
      2.2
    );

    // Hinged Lower Jaw snapping open on windup/attack
    const jawTip: Vec3 = [
      skullPos[0] + cosH * 11.5 * hc.scale,
      skullPos[1] + sinH * 11.5 * hc.scale,
      skullPos[2] - 3.2 - snap * 5.2,
    ];
    mb.limb(
      [skullPos[0] + cosH * 2, skullPos[1] + sinH * 2, skullPos[2] - 2.8],
      jawTip,
      3.5 * hc.scale,
      2.0 * hc.scale,
      c(furLo),
      2.0
    );

    // Glowing Hellfire Maw & Ivory Fangs when jaw opens
    if (!flash) {
      mb.sphere(
        skullPos[0] + cosH * 7.5 * hc.scale,
        skullPos[1] + sinH * 7.5 * hc.scale,
        skullPos[2] - 1.5 - snap * 1.4,
        2.4 * hc.scale,
        fireHot,
        { outline: 1.0, unlit: true }
      );
    }
    for (const fangSide of [-1, 1]) {
      const fx = muzzleTip[0] - cosH * 2 - sinH * fangSide * 1.8 * hc.scale;
      const fy = muzzleTip[1] - sinH * 2 + cosH * fangSide * 1.8 * hc.scale;
      mb.cone(fx, fy, muzzleTip[2] - 0.5, fx, fy, muzzleTip[2] - 4.0 * hc.scale, 1.1 * hc.scale, c('#faf3e0'), 1.3);
    }

    // Glowing Hellfire Eyes
    for (const eyeSide of [-1, 1]) {
      const ex = skullPos[0] + cosH * 5.2 * hc.scale - sinH * eyeSide * 3.1 * hc.scale;
      const ey = skullPos[1] + sinH * 5.2 * hc.scale + cosH * eyeSide * 3.1 * hc.scale;
      mb.sphere(ex, ey, skullPos[2] + 2.4 * hc.scale, 2.0 * hc.scale, c(fireHot), spOpt({ outline: 1.3, unlit: true }));
    }
  }
}

function drawBossKronos3D(
  mb: MeshBuilder3D,
  e: EnemyEntity,
  time: number,
  stride: number,
  moveBlend: number,
  windupBlend: number,
  attackBlend: number,
  flash: boolean
): void {
  const enraged = e.phase === 2;
  const c = (hex: string) => (flash ? '#ffffff' : hex);
  const spOpt = (extra?: { hiColor?: string; loColor?: string; outline?: number; specular?: boolean; unlit?: boolean }) =>
    flash ? { ...extra, unlit: true, specular: false } : extra;
  const polyOpt = (extra?: { outline?: number; doubleSided?: boolean; unlit?: boolean; depthBias?: number }) =>
    flash ? { ...extra, unlit: true } : extra;

  const robeBase = enraged ? '#312e81' : '#1e1b4b';
  const robeHi = enraged ? '#6366f1' : '#4338ca';
  const robeLo = '#0f172a';
  const goldBase = enraged ? '#fde047' : '#eab308';
  const goldTrim = '#fef08a';
  const chronoGlow = enraged ? '#f43f5e' : '#22d3ee';
  const hoverZ = 2.5 + Math.sin(time * 3.8 + e.id) * 1.8;

  // 1. Floating Temporal Robes & Armored Greaves
  const stepL = stride * 5.0;
  const stepR = -stride * 5.0;
  mb.limb([0, -9, 7 + hoverZ * 0.4], [2 + stepL, -10, -2], 5.2, 4.0, c(robeLo), 2.3);
  mb.limb([0, 9, 7 + hoverZ * 0.4], [2 + stepR, 10, -2], 5.2, 4.0, c(robeLo), 2.3);
  for (let i = -2; i <= 2; i++) {
    mb.poly(
      [
        [5, i * 4.8 - 2.4, 9 + hoverZ * 0.4],
        [10, i * 5.4, 0.5],
        [5, i * 4.8 + 2.4, 9 + hoverZ * 0.4],
        [-3, i * 4.8, 1.0],
      ],
      c(i % 2 === 0 ? robeBase : goldBase),
      polyOpt({ outline: 2.0, doubleSided: true })
    );
  }

  // 2. Rotating Golden Clockwork / Zodiac Halo Rings behind shoulders
  const ringSegs = 8;
  for (let i = 0; i < ringSegs; i++) {
    const a1 = time * 1.4 + (Math.PI * 2 * i) / ringSegs;
    const a2 = a1 + (Math.PI * 2) / ringSegs;
    const r = 24;
    mb.limb(
      [-9, Math.cos(a1) * r, 23 + hoverZ + Math.sin(a1) * r * 0.88],
      [-9, Math.cos(a2) * r, 23 + hoverZ + Math.sin(a2) * r * 0.88],
      2.1,
      2.1,
      c(i % 2 === 0 ? goldBase : chronoGlow),
      1.8
    );
    if (i % 2 === 0) {
      mb.cone(
        -9,
        Math.cos(a1) * r,
        23 + hoverZ + Math.sin(a1) * r * 0.88,
        -11,
        Math.cos(a1) * (r + 7.5),
        23 + hoverZ + Math.sin(a1) * (r + 7.5) * 0.88,
        1.9,
        c(goldTrim),
        1.6
      );
    }
  }

  // 3. Titan Torso & Glowing Hourglass Chest Core
  mb.sphere(0, 0, 16 + hoverZ, 15.5, c(robeBase), spOpt({ hiColor: robeHi, loColor: robeLo, outline: 2.9 }));
  mb.poly(
    [
      [11, -9, 23 + hoverZ],
      [15, 0, 24 + hoverZ],
      [11, 9, 23 + hoverZ],
      [9, 6, 9 + hoverZ],
      [9, -6, 9 + hoverZ],
    ],
    c(goldBase),
    polyOpt({ outline: 2.3, doubleSided: true })
  );
  // Hourglass core triangles
  mb.poly(
    [
      [14.8, -4.4, 21 + hoverZ],
      [14.8, 4.4, 21 + hoverZ],
      [15.4, 0, 16 + hoverZ],
    ],
    c(chronoGlow),
    polyOpt({ outline: 1.5, doubleSided: true, unlit: !flash })
  );
  mb.poly(
    [
      [15.4, 0, 16 + hoverZ],
      [14.8, 4.4, 11 + hoverZ],
      [14.8, -4.4, 11 + hoverZ],
    ],
    c(chronoGlow),
    polyOpt({ outline: 1.5, doubleSided: true, unlit: !flash })
  );

  // 4. Crescent Chronos Pauldrons
  for (const side of [-1, 1]) {
    const py = side * 17;
    mb.sphere(0, py, 22 + hoverZ, 7.8, c(goldBase), spOpt({ outline: 2.4 }));
    mb.cone(0, py + side * 4, 24 + hoverZ, -3, py + side * 14, 33 + hoverZ, 2.8, c(chronoGlow), 1.9);
  }

  // 5. Titan Head, Flowing Beard, Horned Crown & Glowing Temporal Eyes
  const headZ = 32 + hoverZ;
  mb.sphere(2.5, 0, headZ, 9.5, c('#334155'), spOpt({ hiColor: '#64748b', loColor: '#0f172a', outline: 2.6 }));
  // Beard plate
  mb.cone(8.5, 0, headZ - 3, 11.5, 0, headZ - 12, 4.2, c('#cbd5e1'), 2.0);
  // Crown & Curved Time Horns
  for (const side of [-1, 1]) {
    mb.limb([3, side * 6.5, headZ + 5], [6, side * 12, headZ + 12], 2.7, 1.6, c(goldBase), 2.0);
    mb.cone(6, side * 12, headZ + 12, 10, side * 10, headZ + 19, 1.8, c(chronoGlow), 1.8);
    mb.sphere(10.5, side * 3.4, headZ + 1.2, 2.1, c(chronoGlow), spOpt({ outline: 1.4, unlit: true }));
  }

  // 6. Left Chrono-Orb Hand
  const leftReach = windupBlend * 5 + attackBlend * 4;
  mb.limb([2, -16, 20 + hoverZ], [13 + leftReach, -15, 16 + hoverZ], 4.2, 3.6, c(robeHi), 2.2);
  mb.sphere(15 + leftReach, -15, 16 + hoverZ, 4.4, c(chronoGlow), spOpt({ outline: 2.0, unlit: !flash }));

  // 7. Right Arm & Colossal Temporal Crescent Scythe
  const swingYaw = windupBlend * -1.1 + attackBlend * 1.25 - moveBlend * stride * 0.1;
  const swingLift = windupBlend * 14 - attackBlend * 11;
  const handX = 11 + Math.cos(swingYaw) * 8;
  const handY = 17 + Math.sin(swingYaw) * 7;
  const handZ = 17 + hoverZ + swingLift * 0.55;

  mb.limb([2, 17, 21 + hoverZ], [handX, handY, handZ], 4.5, 3.8, c(robeHi), 2.2);
  mb.sphere(handX, handY, handZ, 3.8, c(goldBase), spOpt({ outline: 2.0 }));

  const dirX = Math.cos(swingYaw);
  const dirY = Math.sin(swingYaw);
  const shaftTail: Vec3 = [handX - dirX * 14, handY - dirY * 14, handZ - 6];
  const shaftHead: Vec3 = [handX + dirX * 34, handY + dirY * 34, handZ + 6 + swingLift * 0.35];
  mb.limb(shaftTail, shaftHead, 2.4, 2.8, c(goldBase), 2.2);
  mb.sphere(shaftHead[0], shaftHead[1], shaftHead[2], 3.8, c(chronoGlow), spOpt({ outline: 1.8, unlit: !flash }));

  // Curved Scythe Crescent Blade
  const perpX = -dirY;
  const perpY = dirX;
  const bladeMid: Vec3 = [
    shaftHead[0] + dirX * 8 + perpX * 16,
    shaftHead[1] + dirY * 8 + perpY * 16,
    shaftHead[2] + 4,
  ];
  const bladeTip: Vec3 = [
    shaftHead[0] - dirX * 10 + perpX * 26,
    shaftHead[1] - dirY * 10 + perpY * 26,
    shaftHead[2] - 2,
  ];
  mb.poly(
    [shaftHead, bladeMid, bladeTip, [shaftHead[0] + perpX * 9, shaftHead[1] + perpY * 9, shaftHead[2] + 1]],
    c(chronoGlow),
    polyOpt({ outline: 2.3, doubleSided: true, unlit: !flash })
  );
}

function drawBossHydra3D(
  mb: MeshBuilder3D,
  e: EnemyEntity,
  time: number,
  stride: number,
  moveBlend: number,
  windupBlend: number,
  attackBlend: number,
  flash: boolean
): void {
  const enraged = e.phase === 2;
  const c = (hex: string) => (flash ? '#ffffff' : hex);
  const spOpt = (extra?: { hiColor?: string; loColor?: string; outline?: number; specular?: boolean; unlit?: boolean }) =>
    flash ? { ...extra, unlit: true, specular: false } : extra;

  const scaleBase = enraged ? '#0f766e' : '#065f46';
  const scaleHi = enraged ? '#2dd4bf' : '#10b981';
  const scaleLo = '#022c22';
  const venomGlow = enraged ? '#fde047' : '#a3e635';
  const bodyBob = Math.abs(stride) * moveBlend * 1.8 + windupBlend * -1.8;

  // 1. Massive Armored Reptilian Body & Sweeping Serpentine Tail
  mb.sphere(-5, 0, 12 + bodyBob, 16.5, c(scaleBase), spOpt({ hiColor: scaleHi, loColor: scaleLo, outline: 3.0 }));
  mb.sphere(7, 0, 13 + bodyBob, 14.5, c(scaleBase), spOpt({ hiColor: scaleHi, loColor: scaleLo, outline: 2.8 }));

  let tailPrev: Vec3 = [-14, 0, 10 + bodyBob];
  for (let t = 1; t <= 6; t++) {
    const frac = t / 6;
    const wag = Math.sin(time * 5.5 - t * 0.9 + e.id) * (6 + frac * 14);
    const nx = -14 - t * 7.2;
    const nz = Math.max(2, 10 - frac * 7 + Math.sin(frac * Math.PI) * 3);
    mb.limb(tailPrev, [nx, wag, nz], 9.0 * (1 - frac * 0.65), 7.5 * (1 - frac * 0.7), c(t % 2 === 0 ? scaleBase : scaleLo), 2.3);
    if (t % 2 === 1) {
      mb.cone(nx, wag, nz + 3, nx - 3, wag, nz + 10, 2.2, c(venomGlow), 1.7);
    }
    tailPrev = [nx, wag, nz];
  }

  // 2. Four Heavy Clawed Hydra Limbs
  const stepF = stride * 5.5;
  const stepB = -stride * 5.5;
  for (const side of [-1, 1]) {
    const fX = 8 + side * stepF * 0.6;
    const bX = -9 + side * stepB * 0.6;
    mb.limb([7, side * 12, 11 + bodyBob], [fX, side * 17, -2], 4.8, 3.6, c(scaleBase), 2.3);
    mb.limb([-8, side * 12, 10 + bodyBob], [bX, side * 16, -2], 5.0, 3.6, c(scaleLo), 2.3);
    mb.cone(fX + 1, side * 17, -2.5, fX + 6, side * 19, -3, 1.5, c('#faf3e0'), 1.5);
  }

  // 3. Five Articulated Undulating Hydra Necks & Venomous Serpent Heads
  const heads = [
    { yaw: -0.78, yOff: -12, zOff: 27, len: 21, phase: 0.4, scale: 0.85 },
    { yaw: -0.36, yOff: -6, zOff: 33, len: 24, phase: 1.5, scale: 0.95 },
    { yaw: 0.0, yOff: 0, zOff: 37, len: 27, phase: 2.6, scale: 1.12 },
    { yaw: 0.36, yOff: 6, zOff: 33, len: 24, phase: 3.7, scale: 0.95 },
    { yaw: 0.78, yOff: 12, zOff: 27, len: 21, phase: 4.8, scale: 0.85 },
  ];

  for (const h of heads) {
    const swayY = Math.sin(time * 4.5 + h.phase + e.id) * 4.2;
    const swayZ = Math.cos(time * 3.8 + h.phase) * 2.5;
    const lunge = windupBlend * 5 + attackBlend * 11;
    const cosH = Math.cos(h.yaw);
    const sinH = Math.sin(h.yaw);

    const neckBase: Vec3 = [9, h.yOff * 0.5, 16 + bodyBob];
    const neckMid: Vec3 = [
      11 + cosH * (h.len * 0.45),
      h.yOff + sinH * (h.len * 0.42) + swayY * 0.5,
      h.zOff * 0.72 + bodyBob + swayZ * 0.5,
    ];
    const skull: Vec3 = [
      12 + cosH * (h.len + lunge),
      h.yOff + sinH * (h.len * 0.88) + swayY,
      h.zOff + bodyBob + swayZ - attackBlend * 3,
    ];

    mb.limb(neckBase, neckMid, 4.6 * h.scale, 3.8 * h.scale, c(scaleBase), 2.1);
    mb.limb(neckMid, skull, 3.8 * h.scale, 3.1 * h.scale, c(scaleHi), 2.1);

    // Serpent skull + crest horns
    mb.sphere(skull[0], skull[1], skull[2], 5.6 * h.scale, c(scaleBase), spOpt({ hiColor: scaleHi, loColor: scaleLo, outline: 2.3 }));
    mb.cone(skull[0], skull[1], skull[2] + 3 * h.scale, skull[0] - cosH * 6, skull[1] - sinH * 6, skull[2] + 10 * h.scale, 2.0 * h.scale, c(venomGlow), 1.6);

    // Snapping Snout + Lower Jaw
    const snap = Math.max(0, Math.sin(time * 5 + h.phase)) * 0.2 + windupBlend * 0.5 + attackBlend * 0.75;
    const snoutTip: Vec3 = [skull[0] + cosH * 10 * h.scale, skull[1] + sinH * 10 * h.scale, skull[2] + 0.5 + snap * 1.6];
    const jawTip: Vec3 = [skull[0] + cosH * 9 * h.scale, skull[1] + sinH * 9 * h.scale, skull[2] - 2.6 - snap * 3.8];
    mb.limb([skull[0] + cosH * 2, skull[1] + sinH * 2, skull[2]], snoutTip, 3.3 * h.scale, 1.9 * h.scale, c(scaleHi), 1.9);
    mb.limb([skull[0] + cosH * 2, skull[1] + sinH * 2, skull[2] - 2], jawTip, 2.6 * h.scale, 1.5 * h.scale, c(scaleLo), 1.8);

    // Glowing Venom Eyes & Ivory Fangs
    for (const side of [-1, 1]) {
      const ex = skull[0] + cosH * 3.8 * h.scale - sinH * side * 2.5 * h.scale;
      const ey = skull[1] + sinH * 3.8 * h.scale + cosH * side * 2.5 * h.scale;
      mb.sphere(ex, ey, skull[2] + 2.0 * h.scale, 1.7 * h.scale, c(venomGlow), spOpt({ outline: 1.2, unlit: true }));
    }
    mb.cone(snoutTip[0], snoutTip[1], snoutTip[2], snoutTip[0], snoutTip[1], snoutTip[2] - 3.2 * h.scale, 1.0 * h.scale, c('#faf3e0'), 1.2);
  }
}

function drawBossMinotaur3D(
  mb: MeshBuilder3D,
  e: EnemyEntity,
  time: number,
  stride: number,
  moveBlend: number,
  windupBlend: number,
  attackBlend: number,
  flash: boolean
): void {
  const enraged = e.phase === 2;
  const c = (hex: string) => (flash ? '#ffffff' : hex);
  const spOpt = (extra?: { hiColor?: string; loColor?: string; outline?: number; specular?: boolean; unlit?: boolean }) =>
    flash ? { ...extra, unlit: true, specular: false } : extra;
  const polyOpt = (extra?: { outline?: number; doubleSided?: boolean; unlit?: boolean; depthBias?: number }) =>
    flash ? { ...extra, unlit: true } : extra;

  const hideBase = enraged ? '#991b1b' : '#7f1d1d';
  const hideHi = enraged ? '#ef4444' : '#b91c1c';
  const hideLo = '#450a0a';
  const bronzeBase = enraged ? '#f59e0b' : '#d97706';
  const goldTrim = '#fde047';
  const coreGlow = enraged ? '#fef08a' : '#f97316';

  const stepL = stride * 7.0;
  const stepR = -stride * 7.0;
  const stompZ = Math.abs(stride) * moveBlend * 2.4;

  // 1. Massive Hooved Legs & Bronze Greaves
  mb.limb([0, -10, 7], [2 + stepL, -11, -3 + Math.max(0, stride) * 2.5], 6.2, 4.6, c(hideLo), 2.5);
  mb.limb([0, 10, 7], [2 + stepR, 11, -3 + Math.max(0, -stride) * 2.5], 6.2, 4.6, c(hideLo), 2.5);
  mb.sphere(3 + stepL, -11, -3.5, 5.2, c('#1e293b'), spOpt({ outline: 2.3 }));
  mb.sphere(3 + stepR, 11, -3.5, 5.2, c('#1e293b'), spOpt({ outline: 2.3 }));

  // 2. Hulking Bull Torso & Labrys Chestplate
  mb.sphere(0, 0, 15 + stompZ * 0.4, 17.2, c(hideBase), spOpt({ hiColor: hideHi, loColor: hideLo, outline: 3.0 }));
  mb.poly(
    [
      [12, -10, 22],
      [17, 0, 23],
      [12, 10, 22],
      [10, 6, 8],
      [10, -6, 8],
    ],
    c(bronzeBase),
    polyOpt({ outline: 2.4, doubleSided: true })
  );
  mb.sphere(15.5, 0, 16, 4.2 + Math.sin(time * 8) * 0.4, c(coreGlow), spOpt({ outline: 1.7, unlit: !flash }));

  // 3. Spiked Bronze Pauldrons
  for (const side of [-1, 1]) {
    const py = side * 18.5;
    mb.sphere(0, py, 22 + stompZ * 0.3, 8.8, c(bronzeBase), spOpt({ outline: 2.5 }));
    mb.cone(0, py + side * 6, 23, 2, py + side * 15, 31, 2.8, c(goldTrim), 2.0);
  }

  // 4. Snorting Bull Head, Sweeping Horns & Golden Nose Ring
  const headZ = 31 + stompZ * 0.45 + windupBlend * 2 - attackBlend * 3;
  mb.sphere(4, 0, headZ, 10.6, c(hideBase), spOpt({ hiColor: hideHi, loColor: hideLo, outline: 2.7 }));
  // Bull muzzle + glowing nostrils + golden ring
  mb.sphere(11.5, 0, headZ - 3.5, 6.2, c(hideLo), spOpt({ outline: 2.2 }));
  mb.sphere(16.0, 0, headZ - 5.5, 2.8, c(goldTrim), spOpt({ outline: 1.8 }));
  // Twin Giant Sweeping Bull Horns
  for (const side of [-1, 1]) {
    mb.limb([4, side * 8.5, headZ + 4], [8, side * 18, headZ + 10], 3.6, 2.2, c('#334155'), 2.1);
    mb.cone(8, side * 18, headZ + 10, 17, side * 14, headZ + 19, 2.3, c('#faf3e0'), 2.0);
    mb.sphere(11.2, side * 4.0, headZ + 1.8, 2.3, c(coreGlow), spOpt({ outline: 1.4, unlit: true }));
  }

  // 5. Left Cestus Gauntlet Arm
  const leftReach = windupBlend * 5 - attackBlend * 3;
  mb.limb([2, -18, 20], [14 + leftReach, -17, 13], 5.0, 4.4, c(hideBase), 2.3);
  mb.sphere(16 + leftReach, -17, 13, 5.2, c(bronzeBase), spOpt({ outline: 2.2 }));

  // 6. Right Arm & Double-Bladed Golden Labrys Greataxe
  const swingYaw = windupBlend * -1.15 + attackBlend * 1.25 - stride * 0.14;
  const swingLift = windupBlend * 15 - attackBlend * 12;
  const handX = 11 + Math.cos(swingYaw) * 8;
  const handY = 18 + Math.sin(swingYaw) * 7;
  const handZ = 16 + swingLift * 0.6;

  mb.limb([2, 18, 20], [handX, handY, handZ], 5.2, 4.5, c(hideBase), 2.3);
  mb.sphere(handX, handY, handZ, 4.4, c(hideLo), spOpt({ outline: 2.1 }));

  const dirX = Math.cos(swingYaw);
  const dirY = Math.sin(swingYaw);
  const perpX = -dirY;
  const perpY = dirX;
  const shaftTail: Vec3 = [handX - dirX * 10, handY - dirY * 10, handZ - 4];
  const shaftHead: Vec3 = [handX + dirX * 34, handY + dirY * 34, handZ + 6 + swingLift * 0.35];
  mb.limb(shaftTail, shaftHead, 2.9, 3.6, c('#451a03'), 2.3);
  mb.sphere(shaftHead[0], shaftHead[1], shaftHead[2], 4.8, c(bronzeBase), spOpt({ outline: 2.2 }));

  // Double-sided Labrys Axe Wings
  for (const wing of [-1, 1]) {
    const wSign = wing;
    mb.poly(
      [
        [shaftHead[0] - dirX * 4, shaftHead[1] - dirY * 4, shaftHead[2] - 2],
        [shaftHead[0] + dirX * 8 + perpX * wSign * 17, shaftHead[1] + dirY * 8 + perpY * wSign * 17, shaftHead[2] + 9],
        [shaftHead[0] + dirX * 11 + perpX * wSign * 19, shaftHead[1] + dirY * 11 + perpY * wSign * 19, shaftHead[2] - 8],
        [shaftHead[0] - dirX * 2, shaftHead[1] - dirY * 2, shaftHead[2] - 5],
      ],
      c(enraged ? '#ef4444' : goldTrim),
      polyOpt({ outline: 2.4, doubleSided: true })
    );
  }
}

function drawBossTyphon3D(
  mb: MeshBuilder3D,
  e: EnemyEntity,
  time: number,
  windupBlend: number,
  attackBlend: number,
  flash: boolean
): void {
  const enraged = e.phase === 2;
  const c = (hex: string) => (flash ? '#ffffff' : hex);
  const spOpt = (extra?: { hiColor?: string; loColor?: string; outline?: number; specular?: boolean; unlit?: boolean }) =>
    flash ? { ...extra, unlit: true, specular: false } : extra;
  const polyOpt = (extra?: { outline?: number; doubleSided?: boolean; unlit?: boolean; depthBias?: number }) =>
    flash ? { ...extra, unlit: true } : extra;

  const skinBase = enraged ? '#7f1d1d' : '#1f2937';
  const skinHi = enraged ? '#dc2626' : '#4b5563';
  const skinLo = '#09090b';
  const stormGlow = enraged ? '#fef08a' : '#38bdf8';
  const wingBase = enraged ? '#991b1b' : '#312e81';
  const hoverZ = 4.0 + Math.sin(time * 4.2 + e.id) * 2.2;

  // 1. Writhing Storm-Serpent Lower Tendrils (Father of Monsters silhouette)
  for (let t = -2; t <= 2; t++) {
    const baseY = t * 5.2;
    const sway1 = Math.sin(time * 6.5 + t * 1.4 + e.id) * 6;
    const sway2 = Math.cos(time * 5.5 + t * 1.8) * 9;
    const mid: Vec3 = [-8, baseY + sway1 * 0.5, 4 + hoverZ * 0.3];
    const tip: Vec3 = [-22 - Math.abs(t) * 3, baseY * 1.5 + sway2, -1];
    mb.limb([0, baseY * 0.6, 9 + hoverZ], mid, 4.2, 3.0, c(skinLo), 2.1);
    mb.limb(mid, tip, 3.0, 1.5, c(t % 2 === 0 ? skinBase : wingBase), 1.9);
    mb.cone(tip[0], tip[1], tip[2], tip[0] - 5, tip[1] + sway2 * 0.2, tip[2] + 3, 1.7, c(stormGlow), 1.5);
  }

  // 2. Massive Articulated Storm Dragon Wings
  const wingFlap = Math.sin(time * 5.5 + e.id) * 9 + windupBlend * 12 - attackBlend * 10;
  for (const side of [-1, 1]) {
    const sh: Vec3 = [-2, side * 12, 22 + hoverZ];
    const el: Vec3 = [-12, side * 30, 34 + hoverZ + wingFlap];
    const tip1: Vec3 = [-24, side * 44, 40 + hoverZ + wingFlap * 1.25];
    const tip2: Vec3 = [-22, side * 32, 16 + hoverZ + wingFlap * 0.5];
    const root: Vec3 = [-4, side * 8, 12 + hoverZ];

    mb.poly([sh, el, tip1, tip2, root], c(wingBase), polyOpt({ outline: 2.5, doubleSided: true }));
    mb.limb(sh, el, 3.2, 2.4, c(skinLo), 2.2);
    mb.limb(el, tip1, 2.4, 1.4, c(stormGlow), 1.9);
  }

  // 3. Towering Titan Torso & Crackle Lightning Core
  mb.sphere(1, 0, 17 + hoverZ, 16.5, c(skinBase), spOpt({ hiColor: skinHi, loColor: skinLo, outline: 3.0 }));
  mb.sphere(13.5, 0, 18 + hoverZ, 5.2 + Math.sin(time * 10) * 0.5, c(stormGlow), spOpt({ outline: 1.9, unlit: !flash }));

  // Shoulder Storm Spikes
  for (const side of [-1, 1]) {
    mb.sphere(0, side * 17, 23 + hoverZ, 7.6, c(skinHi), spOpt({ outline: 2.4 }));
    mb.cone(0, side * 17, 26 + hoverZ, -3, side * 24, 38 + hoverZ, 2.8, c(stormGlow), 1.9);
  }

  // 4. Horned Storm Titan Head & Crown of Lightning
  const headZ = 34 + hoverZ;
  mb.sphere(3, 0, headZ, 10.2, c(skinBase), spOpt({ hiColor: skinHi, loColor: skinLo, outline: 2.7 }));
  for (const side of [-1, 1]) {
    mb.limb([3, side * 7, headZ + 5], [7, side * 15, headZ + 14], 3.1, 1.8, c('#0f172a'), 2.0);
    mb.cone(7, side * 15, headZ + 14, 13, side * 12, headZ + 22, 2.0, c(stormGlow), 1.9);
    mb.sphere(11.5, side * 3.8, headZ + 1.5, 2.3, c(stormGlow), spOpt({ outline: 1.4, unlit: true }));
  }

  // 5. Twin Storm-Charged Claw Arms
  for (const side of [-1, 1]) {
    const reach = windupBlend * 6 + attackBlend * 12;
    const hand: Vec3 = [15 + reach, side * 17, 17 + hoverZ - attackBlend * 4];
    mb.limb([3, side * 16, 21 + hoverZ], hand, 4.8, 3.9, c(skinBase), 2.3);
    mb.sphere(hand[0], hand[1], hand[2], 4.6, c(stormGlow), spOpt({ outline: 2.0, unlit: !flash }));
    mb.cone(hand[0], hand[1], hand[2], hand[0] + 10, hand[1] + side * 2, hand[2] - 2, 2.0, c('#faf3e0'), 1.6);
  }
}

export function drawBoss3DModel(
  ctx: CanvasRenderingContext2D,
  opts: BossModelRenderOptions
): void {
  const { enemy: e, time } = opts;
  const flash = e.hitFlashTimer > 0;
  const spd = Math.hypot(e.vx, e.vy);
  const moveBlend = spd > 15 ? Math.min(1, spd / Math.max(80, e.speed)) : 0;
  const stride = Math.sin(time * 9.5 + e.id) * moveBlend;

  const windupBlend =
    e.state === 'WINDUP' && e.stateDuration > 0
      ? Math.min(1, 1 - e.stateTimer / e.stateDuration)
      : 0;
  const attackBlend =
    e.state === 'ATTACK'
      ? Math.max(0, Math.min(1, e.stateTimer / 0.24))
      : 0;

  // Normalize mesh scale cleanly against boss radius (Polyphemus ~38, Medusa/Cerberus ~34)
  const scale = (e.radius / 25) * (e.name === 'Dawn Colossus' ? 1.08 : 1.0);
  const mb = new MeshBuilder3D(e.facing, scale, 0);

  if (e.kind === 'BOSS_JUGGERNAUT') {
    const isDawnColossus = e.name === 'Dawn Colossus';
    drawBossCyclops3D(mb, e, time, stride, moveBlend, windupBlend, attackBlend, flash, isDawnColossus);
  } else if (e.kind === 'BOSS_SOVEREIGN') {
    drawBossMedusa3D(mb, e, time, windupBlend, attackBlend, flash);
  } else if (e.kind === 'BOSS_WARDEN') {
    drawBossCerberus3D(mb, e, time, stride, moveBlend, windupBlend, attackBlend, flash);
  } else if (e.kind === 'BOSS_KRONOS') {
    drawBossKronos3D(mb, e, time, stride, moveBlend, windupBlend, attackBlend, flash);
  } else if (e.kind === 'BOSS_HYDRA') {
    drawBossHydra3D(mb, e, time, stride, moveBlend, windupBlend, attackBlend, flash);
  } else if (e.kind === 'BOSS_MINOTAUR') {
    drawBossMinotaur3D(mb, e, time, stride, moveBlend, windupBlend, attackBlend, flash);
  } else if (e.kind === 'BOSS_TYPHON') {
    drawBossTyphon3D(mb, e, time, windupBlend, attackBlend, flash);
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
