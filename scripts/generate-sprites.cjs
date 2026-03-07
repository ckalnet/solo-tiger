#!/usr/bin/env node
/**
 * Pixel Art Sprite Generator v2 for Solo Tiger
 * Characters: 64x64, Tiles: 32x32, Pickups: 24x24, Effects: scaled up
 * Run: node scripts/generate-sprites.cjs
 */

const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

const SPRITE_DIR = path.join(__dirname, '..', 'public', 'assets', 'sprites');
const TILE_DIR = path.join(__dirname, '..', 'public', 'assets', 'tilesets');

fs.mkdirSync(SPRITE_DIR, { recursive: true });
fs.mkdirSync(TILE_DIR, { recursive: true });

// ─── Utility ────────────────────────────────────────────

function saveCanvas(canvas, dir, filename) {
  const buf = canvas.toBuffer('image/png');
  fs.writeFileSync(path.join(dir, filename), buf);
  console.log(`  ✓ ${filename} (${canvas.width}x${canvas.height})`);
}

function px(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 1, 1);
}

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function ellipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  for (let y = cy - ry; y <= cy + ry; y++) {
    for (let x = cx - rx; x <= cx + rx; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) {
        ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
      }
    }
  }
}

function ellipseOutline(ctx, cx, cy, rx, ry, color, thickness) {
  ctx.fillStyle = color;
  for (let y = cy - ry - thickness; y <= cy + ry + thickness; y++) {
    for (let x = cx - rx - thickness; x <= cx + rx + thickness; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const dist = dx * dx + dy * dy;
      const dxIn = (x - cx) / (rx - thickness);
      const dyIn = (y - cy) / (ry - thickness);
      const distIn = dxIn * dxIn + dyIn * dyIn;
      if (dist <= 1 && distIn >= 1) {
        ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
      }
    }
  }
}

function createSheet(frameW, frameH, numFrames) {
  return createCanvas(frameW * numFrames, frameH);
}

// Simple hash-based noise
function noise2d(x, y, seed) {
  let n = Math.sin(x * 12.9898 + y * 78.233 + seed) * 43758.5453;
  return n - Math.floor(n);
}

// ─── Color Palettes ─────────────────────────────────────

const PAL = {
  // Tiger - richer palette
  tigerOrange:    '#e88020',
  tigerLight:     '#f0a040',
  tigerDark:      '#c06010',
  tigerDeep:      '#903800',
  tigerStripe:    '#201008',
  tigerStripeMid: '#402010',
  tigerBelly:     '#f0d090',
  tigerBellyLight:'#f8e0b0',
  tigerNose:      '#ff5070',
  tigerNoseDark:  '#d03050',
  tigerMouth:     '#301010',
  tigerEye:       '#30e830',
  tigerEyePupil:  '#101010',
  tigerEyeShine:  '#ffffff',
  tigerWhisker:   '#d0d0d0',
  tigerOutline:   '#201000',
  tigerPaw:       '#d07818',
  tigerPawPad:    '#804020',

  // Zookeeper
  zooShirt:       '#4aaa4a',
  zooShirtLight:  '#5abb5a',
  zooShirtDark:   '#389038',
  zooShirtDeep:   '#286028',
  zooPocket:      '#389038',
  zooSkin:        '#e8b878',
  zooSkinLight:   '#f0c888',
  zooSkinDark:    '#c89858',
  zooSkinShadow:  '#b08048',
  zooHair:        '#604020',
  zooHat:         '#888850',
  zooHatBand:     '#686830',
  zooHatLight:    '#a0a068',
  zooPants:       '#506050',
  zooPantsDark:   '#405040',
  zooBelt:        '#403020',
  zooBeltBuckle:  '#c0a040',
  zooBoots:       '#3a2a1a',
  zooBootsLight:  '#4a3a2a',
  zooOutline:     '#101810',

  // Senior - red uniform
  seniorShirt:    '#cc4040',
  seniorShirtLight:'#dd5555',
  seniorShirtDark:'#aa2828',
  seniorShirtDeep:'#881818',
  seniorHat:      '#aa3030',
  seniorHatBand:  '#881818',
  seniorBadge:    '#ffd700',
  seniorBadgeDark:'#ccaa00',

  // Tiles
  grass1: '#4a8c3f', grass2: '#3a7c2f', grass3: '#5a9c4f', grass4: '#2d6c22',
  grassBlade: '#60b050', grassDark: '#306020',
  dirt1: '#8b7355', dirt2: '#7b6345', dirt3: '#9b8365', dirt4: '#6b5335',
  dirtPebble: '#a09080',
  fenceMain: '#8b6535', fenceDark: '#5b3515', fenceLight: '#ab8555',
  fenceNail: '#c8c8c8', fenceShadow: '#4b2505',
  rockMain: '#808080', rockLight: '#a0a0a0', rockDark: '#606060',
  rockShadow: '#484848', rockHighlight: '#b8b8b8', rockCrack: '#505050',
  treeTrunk: '#6b4525', treeTrunkDark: '#4b2515', treeTrunkLight: '#8b6545',
  treeLeaf: '#2d7a27', treeLeafDark: '#1d5a17', treeLeafLight: '#4d9a47',
  treeLeafDeep: '#0d4a07', treeLeafBright: '#6dba67',
  bushMain: '#3a7a32', bushLight: '#5a9a52', bushDark: '#1a5a12',
  bushFlower: '#ff6688', bushBerry: '#cc2244',
  waterMain: '#4169e1', waterLight: '#5189ff', waterDark: '#3159c1',
  waterDeep: '#2849a1', waterFoam: '#b0d0ff', waterShine: '#d0e8ff',

  // Doors
  doorWood: '#a07030', doorWoodDark: '#705020', doorWoodLight: '#c09050',
  doorMetal: '#909098', doorMetalDark: '#707078', doorMetalLight: '#b0b0b8',
  doorFrame: '#606060', doorFrameLight: '#808080',
  doorGlow: '#daa520',

  // Security Guard — dark navy blue uniform (Zone 2)
  secShirt:       '#2a3a6a',
  secShirtLight:  '#3a4a7a',
  secShirtDark:   '#1a2a5a',
  secShirtDeep:   '#0a1a4a',
  secHat:         '#1a2a5a',
  secHatBand:     '#0a1a3a',
  secHatLight:    '#3a4a7a',
  secBadge:       '#c0c0c0',
  secBadgeDark:   '#909090',
  secBelt:        '#202020',
  secBeltBuckle:  '#c0c0c0',
  secPants:       '#2a2a3a',
  secPantsDark:   '#1a1a2a',
  secBoots:       '#1a1a1a',
  secBootsLight:  '#2a2a2a',

  // Vet — white coat (Zone 3)
  vetCoat:        '#e8e8f0',
  vetCoatLight:   '#f8f8ff',
  vetCoatDark:    '#c8c8d0',
  vetCoatDeep:    '#a8a8b0',
  vetScrubs:      '#60a0c0',
  vetScrubsDark:  '#4080a0',
  vetCross:       '#ff3030',
  vetGlasses:     '#a0d0ff',
  vetGlassesDark: '#6090c0',

  // Animal Control — khaki/olive (Zone 4)
  acShirt:        '#8a8a50',
  acShirtLight:   '#9a9a60',
  acShirtDark:    '#7a7a40',
  acShirtDeep:    '#6a6a30',
  acVest:         '#555530',
  acVestDark:     '#444420',
  acHat:          '#7a7a40',
  acHatBand:      '#5a5a20',
  acHatLight:     '#9a9a60',
  acPants:        '#606040',
  acPantsDark:    '#505030',

  // SWAT — all black tactical (Zone 5)
  swatMain:       '#1a1a2a',
  swatLight:      '#2a2a3a',
  swatDark:       '#0a0a1a',
  swatDeep:       '#050510',
  swatVest:       '#282838',
  swatVestDark:   '#181828',
  swatHelmet:     '#1a1a2a',
  swatHelmetLight:'#2a2a3a',
  swatVisor:      '#3060a0',
  swatVisorGlow:  '#4080d0',
  swatPatch:      '#ffd700',

  // Zone 2 Tiles — Concrete/Paved paths
  concrete1: '#989898', concrete2: '#888888', concrete3: '#a8a8a8', concrete4: '#787878',
  concreteCrack: '#686868', concreteLine: '#b0b0b0',
  metalWall1: '#707880', metalWall2: '#606870', metalWall3: '#808890',
  metalRivet: '#a0a8b0',

  // Zone 3 Tiles — Indoor tile floor
  tile1: '#d8d0c0', tile2: '#c8c0b0', tile3: '#e8e0d0', tile4: '#b8b0a0',
  tileGrout: '#a09888',
  brickWall1: '#a06040', brickWall2: '#905030', brickWall3: '#b07050',
  brickMortar: '#c8b8a0',

  // Zone 4 Tiles — Loading dock concrete
  asphalt1: '#505050', asphalt2: '#454545', asphalt3: '#5a5a5a', asphalt4: '#404040',
  asphaltLine: '#cccc44',
  chainlink1: '#808888', chainlink2: '#606868', chainlinkPost: '#505858',

  // Zone 5 Tiles — Parking lot / perimeter
  parking1: '#585858', parking2: '#4a4a4a', parking3: '#666666', parking4: '#3e3e3e',
  parkingLine: '#ffffff', parkingOil: '#303030',

  // General
  white: '#ffffff', black: '#000000',
  red: '#ff3030', darkRed: '#cc0000',
  yellow: '#ffd700', blue: '#4488ff',
};

// ─── Tiger (64x64, top-down) ────────────────────────────

function drawTiger64(ctx, ox, oy, variant) {
  // variant: 'idle', 'walk1', 'walk2', 'walk3', 'walk4', 'attack', 'pounce'
  const O = PAL.tigerOutline;
  const M = PAL.tigerOrange;
  const L = PAL.tigerLight;
  const D = PAL.tigerDark;
  const DD = PAL.tigerDeep;
  const S = PAL.tigerStripe;
  const SM = PAL.tigerStripeMid;
  const B = PAL.tigerBelly;
  const BL = PAL.tigerBellyLight;

  const cx = ox + 32; // center x
  const bounce = (variant === 'walk2' || variant === 'walk4') ? -1 : 0;
  const by = oy + bounce;

  // ── Tail (drawn first, behind body) ──
  const tailCurve = variant === 'walk2' ? 2 : variant === 'walk4' ? -2 : 0;
  // Tail base from upper back
  for (let t = 0; t < 14; t++) {
    const tx = ox + 49 + t * 0.8 + Math.sin(t * 0.5) * (2 + tailCurve);
    const ty = by + 12 + t * 0.3;
    const tw = Math.max(1, 4 - t * 0.25);
    // Stripe pattern on tail
    const col = t % 4 < 2 ? M : S;
    ellipse(ctx, tx, ty, tw, tw * 0.7, col);
    if (t === 0 || t === 13) ellipseOutline(ctx, tx, ty, tw, tw * 0.7, O, 1);
  }
  // Tail tip (dark)
  ellipse(ctx, ox + 60 + tailCurve, by + 16, 2, 2, S);

  // ── Back legs (behind body) ──
  const legOffset = variant === 'walk1' ? 2 : variant === 'walk2' ? 0 : variant === 'walk3' ? -2 : 0;
  // Left back leg
  ellipse(ctx, ox + 22, by + 46 + legOffset, 5, 7, D);
  ellipseOutline(ctx, ox + 22, by + 46 + legOffset, 5, 7, O, 1);
  ellipse(ctx, ox + 22, by + 52 + legOffset, 5, 3, PAL.tigerPaw);
  rect(ctx, ox + 19, by + 54 + legOffset, 3, 2, PAL.tigerPawPad);
  // Right back leg
  ellipse(ctx, ox + 42, by + 46 - legOffset, 5, 7, D);
  ellipseOutline(ctx, ox + 42, by + 46 - legOffset, 5, 7, O, 1);
  ellipse(ctx, ox + 42, by + 52 - legOffset, 5, 3, PAL.tigerPaw);
  rect(ctx, ox + 39, by + 54 - legOffset, 3, 2, PAL.tigerPawPad);

  // ── Body (main ellipse) ──
  // Shadow
  ellipse(ctx, cx, by + 34, 17, 22, '#00000020');

  // Main body
  ellipse(ctx, cx, by + 30, 16, 20, M);
  // Body outline
  ellipseOutline(ctx, cx, by + 30, 16, 20, O, 1);

  // Body shading — darker on sides
  ellipse(ctx, cx - 10, by + 28, 5, 16, D);
  ellipse(ctx, cx + 10, by + 28, 5, 16, D);

  // Belly stripe (lighter down the center)
  ellipse(ctx, cx, by + 32, 5, 14, B);
  ellipse(ctx, cx, by + 34, 3, 10, BL);

  // Tiger stripes on body
  const stripes = [
    // [x offset from center, y, width, height]
    [-12, 16, 4, 2], [-11, 22, 5, 2], [-10, 28, 4, 2], [-11, 34, 5, 2],
    [-10, 40, 4, 2], [8, 16, 4, 2], [9, 22, 5, 2], [8, 28, 4, 2],
    [9, 34, 5, 2], [8, 40, 4, 2],
    // Diagonal stripes
    [-8, 19, 3, 2], [7, 19, 3, 2],
    [-9, 25, 3, 2], [8, 25, 3, 2],
    [-8, 31, 3, 2], [7, 31, 3, 2],
    [-9, 37, 3, 2], [8, 37, 3, 2],
  ];
  for (const [sx, sy, sw, sh] of stripes) {
    // Only draw if within body bounds
    const stripX = cx + sx;
    const stripY = by + sy;
    rect(ctx, stripX, stripY, sw, sh, S);
    // Add mid-tone border for depth
    if (sw > 2) {
      px(ctx, stripX, stripY, SM);
      px(ctx, stripX + sw - 1, stripY + sh - 1, SM);
    }
  }

  // ── Front legs ──
  const frontLegOffset = variant === 'walk1' ? -2 : variant === 'walk2' ? 0 : variant === 'walk3' ? 2 : 0;
  // Left front leg
  ellipse(ctx, ox + 22, by + 12 + frontLegOffset, 5, 6, M);
  ellipseOutline(ctx, ox + 22, by + 12 + frontLegOffset, 5, 6, O, 1);
  // Stripe on leg
  rect(ctx, ox + 20, by + 13 + frontLegOffset, 4, 2, S);
  // Paw
  ellipse(ctx, ox + 22, by + 17 + frontLegOffset, 4, 3, PAL.tigerPaw);
  rect(ctx, ox + 19, by + 19 + frontLegOffset, 2, 2, PAL.tigerPawPad);
  px(ctx, ox + 23, by + 19 + frontLegOffset, PAL.tigerPawPad);

  // Right front leg
  ellipse(ctx, ox + 42, by + 12 - frontLegOffset, 5, 6, M);
  ellipseOutline(ctx, ox + 42, by + 12 - frontLegOffset, 5, 6, O, 1);
  rect(ctx, ox + 40, by + 13 - frontLegOffset, 4, 2, S);
  ellipse(ctx, ox + 42, by + 17 - frontLegOffset, 4, 3, PAL.tigerPaw);
  rect(ctx, ox + 39, by + 19 - frontLegOffset, 2, 2, PAL.tigerPawPad);
  px(ctx, ox + 43, by + 19 - frontLegOffset, PAL.tigerPawPad);

  // ── Head ──
  // Head shape (wide, rounded)
  ellipse(ctx, cx, by + 10, 14, 10, M);
  ellipseOutline(ctx, cx, by + 10, 14, 10, O, 1);

  // Head stripes
  rect(ctx, cx - 2, by + 2, 4, 2, S); // forehead center
  rect(ctx, cx - 8, by + 5, 3, 2, S); // left
  rect(ctx, cx + 5, by + 5, 3, 2, S); // right
  rect(ctx, cx - 10, by + 9, 3, 2, S);
  rect(ctx, cx + 7, by + 9, 3, 2, S);
  // Forehead "M" marking
  px(ctx, cx - 4, by + 3, S); px(ctx, cx - 3, by + 2, S);
  px(ctx, cx + 3, by + 3, S); px(ctx, cx + 2, by + 2, S);

  // ── Ears ──
  // Left ear
  ellipse(ctx, ox + 21, by + 3, 4, 4, M);
  ellipseOutline(ctx, ox + 21, by + 3, 4, 4, O, 1);
  ellipse(ctx, ox + 21, by + 3, 2, 2, BL); // inner ear

  // Right ear
  ellipse(ctx, ox + 43, by + 3, 4, 4, M);
  ellipseOutline(ctx, ox + 43, by + 3, 4, 4, O, 1);
  ellipse(ctx, ox + 43, by + 3, 2, 2, BL);

  // ── Face detail ──
  // White cheek patches
  ellipse(ctx, cx - 6, by + 11, 4, 3, B);
  ellipse(ctx, cx + 6, by + 11, 4, 3, B);

  // Eyes
  // Left eye
  ellipse(ctx, cx - 6, by + 8, 3, 2, PAL.tigerEye);
  px(ctx, cx - 6, by + 8, PAL.tigerEyePupil);
  px(ctx, cx - 7, by + 7, PAL.tigerEyeShine);
  ellipseOutline(ctx, cx - 6, by + 8, 3, 2, O, 1);

  // Right eye
  ellipse(ctx, cx + 6, by + 8, 3, 2, PAL.tigerEye);
  px(ctx, cx + 6, by + 8, PAL.tigerEyePupil);
  px(ctx, cx + 5, by + 7, PAL.tigerEyeShine);
  ellipseOutline(ctx, cx + 6, by + 8, 3, 2, O, 1);

  // Nose
  ellipse(ctx, cx, by + 12, 3, 2, PAL.tigerNose);
  px(ctx, cx, by + 11, PAL.tigerNoseDark);
  ellipseOutline(ctx, cx, by + 12, 3, 2, O, 1);

  // Mouth line
  px(ctx, cx, by + 14, PAL.tigerMouth);
  px(ctx, cx - 1, by + 15, PAL.tigerMouth);
  px(ctx, cx + 1, by + 15, PAL.tigerMouth);

  // Whiskers
  const W = PAL.tigerWhisker;
  // Left whiskers
  rect(ctx, cx - 14, by + 10, 5, 1, W);
  rect(ctx, cx - 13, by + 12, 4, 1, W);
  rect(ctx, cx - 12, by + 14, 3, 1, W);
  // Right whiskers
  rect(ctx, cx + 9, by + 10, 5, 1, W);
  rect(ctx, cx + 9, by + 12, 4, 1, W);
  rect(ctx, cx + 9, by + 14, 3, 1, W);

  // ── Attack variant: open mouth, fangs ──
  if (variant === 'attack') {
    // Open mouth
    ellipse(ctx, cx, by + 14, 4, 3, PAL.tigerMouth);
    // Fangs
    rect(ctx, cx - 3, by + 13, 2, 3, PAL.white);
    rect(ctx, cx + 1, by + 13, 2, 3, PAL.white);
    // Red inside
    ellipse(ctx, cx, by + 14, 2, 2, '#cc2020');
    // Flash effect
    rect(ctx, cx - 1, by + 17, 2, 3, '#ff8800');
  }

  // ── Pounce variant: motion blur, stretched ──
  if (variant === 'pounce') {
    // Motion lines behind
    for (let i = 0; i < 5; i++) {
      const ly = by + 20 + i * 8;
      const lx = ox + 2 + i * 2;
      const len = 10 - i * 2;
      const alpha = 180 - i * 30;
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha / 255})`;
      ctx.fillRect(lx, ly, len, 1);
    }
    // Dust particles
    ellipse(ctx, ox + 8, by + 50, 3, 2, '#c0b09060');
    ellipse(ctx, ox + 14, by + 54, 2, 2, '#c0b09040');
  }
}

function generateTigerSprites() {
  console.log('Tiger sprites:');

  // Idle
  const idle = createCanvas(64, 64);
  drawTiger64(idle.getContext('2d'), 0, 0, 'idle');
  saveCanvas(idle, SPRITE_DIR, 'tiger.png');

  // Walk (4 frames)
  const walk = createSheet(64, 64, 4);
  const wctx = walk.getContext('2d');
  drawTiger64(wctx, 0, 0, 'walk1');
  drawTiger64(wctx, 64, 0, 'walk2');
  drawTiger64(wctx, 128, 0, 'walk3');
  drawTiger64(wctx, 192, 0, 'walk4');
  saveCanvas(walk, SPRITE_DIR, 'tiger-walk.png');

  // Attack
  const atk = createCanvas(64, 64);
  drawTiger64(atk.getContext('2d'), 0, 0, 'attack');
  saveCanvas(atk, SPRITE_DIR, 'tiger-attack.png');

  // Pounce
  const pounce = createCanvas(64, 64);
  drawTiger64(pounce.getContext('2d'), 0, 0, 'pounce');
  saveCanvas(pounce, SPRITE_DIR, 'tiger-pounce.png');
}

// ─── Zookeeper (64x64, front-facing top-down) ───────────

function drawZookeeper64(ctx, ox, oy, isSenior, variant) {
  const O = PAL.zooOutline;
  const shirt = isSenior ? PAL.seniorShirt : PAL.zooShirt;
  const shirtL = isSenior ? PAL.seniorShirtLight : PAL.zooShirtLight;
  const shirtD = isSenior ? PAL.seniorShirtDark : PAL.zooShirtDark;
  const shirtDD = isSenior ? PAL.seniorShirtDeep : PAL.zooShirtDeep;
  const hat = isSenior ? PAL.seniorHat : PAL.zooHat;
  const hatBand = isSenior ? PAL.seniorHatBand : PAL.zooHatBand;
  const hatL = isSenior ? PAL.seniorShirtLight : PAL.zooHatLight;
  const skin = PAL.zooSkin;
  const skinL = PAL.zooSkinLight;
  const skinD = PAL.zooSkinDark;
  const skinS = PAL.zooSkinShadow;
  const pants = PAL.zooPants;
  const pantsD = PAL.zooPantsDark;

  const cx = ox + 32;
  const bounce = (variant === 'walk2' || variant === 'walk4') ? -1 : 0;
  const by = oy + bounce;

  // ── Legs (behind body) ──
  const legOff = variant === 'walk1' ? 2 : variant === 'walk3' ? -2 : 0;
  // Left leg
  rect(ctx, cx - 8, by + 42 + legOff, 6, 14, pants);
  rect(ctx, cx - 9, by + 42 + legOff, 1, 14, pantsD);
  // Boot
  rect(ctx, cx - 9, by + 53 + legOff, 8, 4, PAL.zooBoots);
  rect(ctx, cx - 8, by + 53 + legOff, 6, 2, PAL.zooBootsLight);
  // Right leg
  rect(ctx, cx + 2, by + 42 - legOff, 6, 14, pants);
  rect(ctx, cx + 8, by + 42 - legOff, 1, 14, pantsD);
  // Boot
  rect(ctx, cx + 1, by + 53 - legOff, 8, 4, PAL.zooBoots);
  rect(ctx, cx + 2, by + 53 - legOff, 6, 2, PAL.zooBootsLight);

  // Outline legs
  rect(ctx, cx - 10, by + 42 + legOff, 1, 16, O);
  rect(ctx, cx - 1, by + 42 + legOff, 1, 10, O);
  rect(ctx, cx + 1, by + 42 - legOff, 1, 10, O);
  rect(ctx, cx + 9, by + 42 - legOff, 1, 16, O);

  // ── Body / Shirt ──
  // Torso
  rect(ctx, cx - 12, by + 22, 24, 22, shirt);
  // Shading
  rect(ctx, cx - 12, by + 22, 3, 22, shirtDD);
  rect(ctx, cx + 9, by + 22, 3, 22, shirtDD);
  rect(ctx, cx - 9, by + 22, 3, 22, shirtD);
  rect(ctx, cx + 6, by + 22, 3, 22, shirtD);
  // Highlight center
  rect(ctx, cx - 2, by + 24, 4, 18, shirtL);
  // Body outline
  rect(ctx, cx - 13, by + 22, 1, 22, O);
  rect(ctx, cx + 12, by + 22, 1, 22, O);
  rect(ctx, cx - 12, by + 21, 24, 1, O);

  // Button line
  for (let by2 = by + 24; by2 < by + 42; by2 += 3) {
    px(ctx, cx, by2, O);
  }

  // Belt
  rect(ctx, cx - 12, by + 40, 24, 3, PAL.zooBelt);
  rect(ctx, cx - 1, by + 40, 3, 3, PAL.zooBeltBuckle);

  // Pocket on shirt
  rect(ctx, cx - 10, by + 26, 5, 6, PAL.zooPocket || shirtD);
  rect(ctx, cx - 10, by + 26, 5, 1, shirtDD);

  // Senior badge
  if (isSenior) {
    ellipse(ctx, cx + 8, by + 26, 3, 3, PAL.seniorBadge);
    ellipseOutline(ctx, cx + 8, by + 26, 3, 3, PAL.seniorBadgeDark, 1);
    px(ctx, cx + 8, by + 26, PAL.seniorBadgeDark);
  }

  // ── Arms ──
  const armSwing = variant === 'walk1' ? -2 : variant === 'walk3' ? 2 : 0;
  // Left arm
  rect(ctx, cx - 17, by + 24 + armSwing, 5, 14, shirt);
  rect(ctx, cx - 17, by + 24 + armSwing, 1, 14, shirtDD);
  rect(ctx, cx - 18, by + 24 + armSwing, 1, 14, O);
  rect(ctx, cx - 12, by + 24 + armSwing, 1, 14, O);
  // Hand
  ellipse(ctx, cx - 15, by + 38 + armSwing, 3, 3, skin);
  ellipseOutline(ctx, cx - 15, by + 38 + armSwing, 3, 3, skinD, 1);

  // Right arm
  rect(ctx, cx + 12, by + 24 - armSwing, 5, 14, shirt);
  rect(ctx, cx + 16, by + 24 - armSwing, 1, 14, shirtDD);
  rect(ctx, cx + 17, by + 24 - armSwing, 1, 14, O);
  rect(ctx, cx + 12, by + 24 - armSwing, 1, 14, O);
  // Hand
  ellipse(ctx, cx + 15, by + 38 - armSwing, 3, 3, skin);
  ellipseOutline(ctx, cx + 15, by + 38 - armSwing, 3, 3, skinD, 1);

  // Senior: holding a walkie-talkie in right hand
  if (isSenior) {
    rect(ctx, cx + 14, by + 34 - armSwing, 3, 7, '#222222');
    rect(ctx, cx + 14, by + 33 - armSwing, 1, 3, '#444444'); // antenna
  }

  // ── Head ──
  // Neck
  rect(ctx, cx - 4, by + 16, 8, 6, skin);
  rect(ctx, cx - 4, by + 16, 8, 2, skinD);

  // Head shape
  ellipse(ctx, cx, by + 12, 10, 10, skin);
  ellipseOutline(ctx, cx, by + 12, 10, 10, O, 1);

  // Shading on face
  ellipse(ctx, cx - 6, by + 14, 3, 5, skinD);
  ellipse(ctx, cx + 6, by + 14, 3, 5, skinD);

  // ── Hat ──
  // Brim
  ellipse(ctx, cx, by + 6, 14, 4, hat);
  ellipseOutline(ctx, cx, by + 6, 14, 4, O, 1);
  // Crown
  ellipse(ctx, cx, by + 3, 10, 5, hat);
  ellipseOutline(ctx, cx, by + 3, 10, 5, O, 1);
  // Highlight
  ellipse(ctx, cx - 2, by + 2, 4, 2, hatL);
  // Hat band
  rect(ctx, cx - 9, by + 5, 18, 2, hatBand);

  // ── Face details ──
  // Eyes
  ellipse(ctx, cx - 4, by + 11, 2, 2, PAL.white);
  px(ctx, cx - 4, by + 11, '#333333');
  px(ctx, cx - 3, by + 10, PAL.white);

  ellipse(ctx, cx + 4, by + 11, 2, 2, PAL.white);
  px(ctx, cx + 4, by + 11, '#333333');
  px(ctx, cx + 3, by + 10, PAL.white);

  // Eyebrows
  rect(ctx, cx - 6, by + 8, 4, 1, isSenior ? '#442222' : PAL.zooHair);
  rect(ctx, cx + 2, by + 8, 4, 1, isSenior ? '#442222' : PAL.zooHair);

  // Nose
  px(ctx, cx, by + 13, skinD);
  px(ctx, cx - 1, by + 14, skinS);
  px(ctx, cx + 1, by + 14, skinS);

  // Mouth
  rect(ctx, cx - 2, by + 16, 4, 1, skinS);

  // Senior: stern expression (furrowed brows)
  if (isSenior) {
    px(ctx, cx - 5, by + 8, O);
    px(ctx, cx + 5, by + 8, O);
  }
}

function generateEnemySprites() {
  console.log('Enemy sprites:');

  // Zookeeper idle
  const zk = createCanvas(64, 64);
  drawZookeeper64(zk.getContext('2d'), 0, 0, false, 'idle');
  saveCanvas(zk, SPRITE_DIR, 'zookeeper.png');

  // Zookeeper walk (4 frames)
  const zkW = createSheet(64, 64, 4);
  const zkwCtx = zkW.getContext('2d');
  drawZookeeper64(zkwCtx, 0, 0, false, 'walk1');
  drawZookeeper64(zkwCtx, 64, 0, false, 'walk2');
  drawZookeeper64(zkwCtx, 128, 0, false, 'walk3');
  drawZookeeper64(zkwCtx, 192, 0, false, 'walk4');
  saveCanvas(zkW, SPRITE_DIR, 'zookeeper-walk.png');

  // Senior idle
  const szk = createCanvas(64, 64);
  drawZookeeper64(szk.getContext('2d'), 0, 0, true, 'idle');
  saveCanvas(szk, SPRITE_DIR, 'senior-zookeeper.png');

  // Senior walk
  const szkW = createSheet(64, 64, 4);
  const szkwCtx = szkW.getContext('2d');
  drawZookeeper64(szkwCtx, 0, 0, true, 'walk1');
  drawZookeeper64(szkwCtx, 64, 0, true, 'walk2');
  drawZookeeper64(szkwCtx, 128, 0, true, 'walk3');
  drawZookeeper64(szkwCtx, 192, 0, true, 'walk4');
  saveCanvas(szkW, SPRITE_DIR, 'senior-zookeeper-walk.png');
}

// ─── Security Guard (64x64, dark blue uniform) ─────────

function drawSecurityGuard64(ctx, ox, oy, isCaptain, variant) {
  const O = PAL.zooOutline;
  const shirt = isCaptain ? '#1a2a5a' : PAL.secShirt;
  const shirtL = isCaptain ? '#2a3a6a' : PAL.secShirtLight;
  const shirtD = isCaptain ? '#0a1a4a' : PAL.secShirtDark;
  const shirtDD = isCaptain ? '#050f3a' : PAL.secShirtDeep;
  const hat = isCaptain ? '#0a1a3a' : PAL.secHat;
  const hatBand = isCaptain ? '#050f2a' : PAL.secHatBand;
  const hatL = isCaptain ? '#2a3a6a' : PAL.secHatLight;
  const skin = PAL.zooSkin;
  const skinD = PAL.zooSkinDark;
  const skinS = PAL.zooSkinShadow;
  const pants = PAL.secPants;
  const pantsD = PAL.secPantsDark;

  const cx = ox + 32;
  const bounce = (variant === 'walk2' || variant === 'walk4') ? -1 : 0;
  const by = oy + bounce;

  // Legs
  const legOff = variant === 'walk1' ? 2 : variant === 'walk3' ? -2 : 0;
  rect(ctx, cx - 8, by + 42 + legOff, 6, 14, pants);
  rect(ctx, cx - 9, by + 42 + legOff, 1, 14, pantsD);
  rect(ctx, cx - 9, by + 53 + legOff, 8, 4, PAL.secBoots);
  rect(ctx, cx - 8, by + 53 + legOff, 6, 2, PAL.secBootsLight);
  rect(ctx, cx + 2, by + 42 - legOff, 6, 14, pants);
  rect(ctx, cx + 8, by + 42 - legOff, 1, 14, pantsD);
  rect(ctx, cx + 1, by + 53 - legOff, 8, 4, PAL.secBoots);
  rect(ctx, cx + 2, by + 53 - legOff, 6, 2, PAL.secBootsLight);

  // Leg outlines
  rect(ctx, cx - 10, by + 42 + legOff, 1, 16, O);
  rect(ctx, cx + 9, by + 42 - legOff, 1, 16, O);

  // Torso
  rect(ctx, cx - 12, by + 22, 24, 22, shirt);
  rect(ctx, cx - 12, by + 22, 3, 22, shirtDD);
  rect(ctx, cx + 9, by + 22, 3, 22, shirtDD);
  rect(ctx, cx - 9, by + 22, 3, 22, shirtD);
  rect(ctx, cx + 6, by + 22, 3, 22, shirtD);
  rect(ctx, cx - 2, by + 24, 4, 18, shirtL);
  rect(ctx, cx - 13, by + 22, 1, 22, O);
  rect(ctx, cx + 12, by + 22, 1, 22, O);
  rect(ctx, cx - 12, by + 21, 24, 1, O);

  // Belt
  rect(ctx, cx - 12, by + 40, 24, 3, PAL.secBelt);
  rect(ctx, cx - 1, by + 40, 3, 3, PAL.secBeltBuckle);

  // Radio on belt
  rect(ctx, cx + 9, by + 40, 3, 4, '#333333');
  px(ctx, cx + 10, by + 39, '#555555'); // antenna

  // Shoulder patches
  rect(ctx, cx - 12, by + 22, 3, 4, '#3355aa');
  rect(ctx, cx + 9, by + 22, 3, 4, '#3355aa');

  // Badge
  if (isCaptain) {
    // Captain star badge
    ellipse(ctx, cx + 7, by + 28, 3, 3, PAL.yellow);
    ellipseOutline(ctx, cx + 7, by + 28, 3, 3, '#ccaa00', 1);
    px(ctx, cx + 7, by + 28, '#ccaa00');
    // Epaulettes
    rect(ctx, cx - 13, by + 22, 3, 2, PAL.yellow);
    rect(ctx, cx + 10, by + 22, 3, 2, PAL.yellow);
  } else {
    ellipse(ctx, cx + 7, by + 28, 2, 2, PAL.secBadge);
    ellipseOutline(ctx, cx + 7, by + 28, 2, 2, PAL.secBadgeDark, 1);
  }

  // Arms
  const armSwing = variant === 'walk1' ? -2 : variant === 'walk3' ? 2 : 0;
  rect(ctx, cx - 17, by + 24 + armSwing, 5, 14, shirt);
  rect(ctx, cx - 17, by + 24 + armSwing, 1, 14, shirtDD);
  rect(ctx, cx - 18, by + 24 + armSwing, 1, 14, O);
  ellipse(ctx, cx - 15, by + 38 + armSwing, 3, 3, skin);
  ellipseOutline(ctx, cx - 15, by + 38 + armSwing, 3, 3, skinD, 1);

  rect(ctx, cx + 12, by + 24 - armSwing, 5, 14, shirt);
  rect(ctx, cx + 16, by + 24 - armSwing, 1, 14, shirtDD);
  rect(ctx, cx + 17, by + 24 - armSwing, 1, 14, O);
  ellipse(ctx, cx + 15, by + 38 - armSwing, 3, 3, skin);
  ellipseOutline(ctx, cx + 15, by + 38 - armSwing, 3, 3, skinD, 1);

  // Captain holds a baton
  if (isCaptain) {
    rect(ctx, cx + 14, by + 34 - armSwing, 2, 10, '#333333');
    rect(ctx, cx + 14, by + 33 - armSwing, 2, 2, '#555555');
  }

  // Head
  rect(ctx, cx - 4, by + 16, 8, 6, skin);
  ellipse(ctx, cx, by + 12, 10, 10, skin);
  ellipseOutline(ctx, cx, by + 12, 10, 10, O, 1);
  ellipse(ctx, cx - 6, by + 14, 3, 5, skinD);
  ellipse(ctx, cx + 6, by + 14, 3, 5, skinD);

  // Hat (peaked cap)
  ellipse(ctx, cx, by + 6, 13, 4, hat);
  ellipseOutline(ctx, cx, by + 6, 13, 4, O, 1);
  ellipse(ctx, cx, by + 3, 10, 5, hat);
  ellipseOutline(ctx, cx, by + 3, 10, 5, O, 1);
  ellipse(ctx, cx - 2, by + 2, 4, 2, hatL);
  rect(ctx, cx - 9, by + 5, 18, 2, hatBand);
  // Visor (brim extends forward)
  rect(ctx, cx - 8, by + 7, 16, 2, '#111122');

  // Face
  ellipse(ctx, cx - 4, by + 11, 2, 2, PAL.white);
  px(ctx, cx - 4, by + 11, '#333333');
  px(ctx, cx - 3, by + 10, PAL.white);
  ellipse(ctx, cx + 4, by + 11, 2, 2, PAL.white);
  px(ctx, cx + 4, by + 11, '#333333');
  px(ctx, cx + 3, by + 10, PAL.white);
  rect(ctx, cx - 6, by + 8, 4, 1, '#222222');
  rect(ctx, cx + 2, by + 8, 4, 1, '#222222');
  px(ctx, cx, by + 13, skinD);
  rect(ctx, cx - 2, by + 16, 4, 1, skinS);

  if (isCaptain) {
    // Stern look (thicker brows)
    rect(ctx, cx - 7, by + 8, 5, 1, '#111111');
    rect(ctx, cx + 2, by + 8, 5, 1, '#111111');
    // Mustache
    rect(ctx, cx - 3, by + 15, 6, 1, '#333333');
  }
}

function generateSecurityGuardSprites() {
  console.log('Security Guard sprites:');

  const sg = createCanvas(64, 64);
  drawSecurityGuard64(sg.getContext('2d'), 0, 0, false, 'idle');
  saveCanvas(sg, SPRITE_DIR, 'security-guard.png');

  const sgW = createSheet(64, 64, 4);
  const sgwCtx = sgW.getContext('2d');
  drawSecurityGuard64(sgwCtx, 0, 0, false, 'walk1');
  drawSecurityGuard64(sgwCtx, 64, 0, false, 'walk2');
  drawSecurityGuard64(sgwCtx, 128, 0, false, 'walk3');
  drawSecurityGuard64(sgwCtx, 192, 0, false, 'walk4');
  saveCanvas(sgW, SPRITE_DIR, 'security-guard-walk.png');

  const sc = createCanvas(64, 64);
  drawSecurityGuard64(sc.getContext('2d'), 0, 0, true, 'idle');
  saveCanvas(sc, SPRITE_DIR, 'security-captain.png');

  const scW = createSheet(64, 64, 4);
  const scwCtx = scW.getContext('2d');
  drawSecurityGuard64(scwCtx, 0, 0, true, 'walk1');
  drawSecurityGuard64(scwCtx, 64, 0, true, 'walk2');
  drawSecurityGuard64(scwCtx, 128, 0, true, 'walk3');
  drawSecurityGuard64(scwCtx, 192, 0, true, 'walk4');
  saveCanvas(scW, SPRITE_DIR, 'security-captain-walk.png');
}

// ─── Vet (64x64, white coat) ───────────────────────────

function drawVet64(ctx, ox, oy, isSenior, variant) {
  const O = PAL.zooOutline;
  const coat = isSenior ? '#d8d8e0' : PAL.vetCoat;
  const coatL = isSenior ? '#e8e8f0' : PAL.vetCoatLight;
  const coatD = isSenior ? '#b8b8c0' : PAL.vetCoatDark;
  const coatDD = isSenior ? '#9898a0' : PAL.vetCoatDeep;
  const skin = PAL.zooSkin;
  const skinD = PAL.zooSkinDark;
  const skinS = PAL.zooSkinShadow;
  const scrubs = PAL.vetScrubs;
  const scrubsD = PAL.vetScrubsDark;

  const cx = ox + 32;
  const bounce = (variant === 'walk2' || variant === 'walk4') ? -1 : 0;
  const by = oy + bounce;

  // Legs (scrub pants)
  const legOff = variant === 'walk1' ? 2 : variant === 'walk3' ? -2 : 0;
  rect(ctx, cx - 8, by + 42 + legOff, 6, 14, scrubs);
  rect(ctx, cx - 9, by + 42 + legOff, 1, 14, scrubsD);
  rect(ctx, cx - 9, by + 53 + legOff, 8, 4, '#e0e0e0');
  rect(ctx, cx + 2, by + 42 - legOff, 6, 14, scrubs);
  rect(ctx, cx + 8, by + 42 - legOff, 1, 14, scrubsD);
  rect(ctx, cx + 1, by + 53 - legOff, 8, 4, '#e0e0e0');

  // Leg outlines
  rect(ctx, cx - 10, by + 42 + legOff, 1, 16, O);
  rect(ctx, cx + 9, by + 42 - legOff, 1, 16, O);

  // Body — white lab coat (longer, extends below waist)
  rect(ctx, cx - 12, by + 20, 24, 26, coat);
  rect(ctx, cx - 12, by + 20, 3, 26, coatDD);
  rect(ctx, cx + 9, by + 20, 3, 26, coatDD);
  rect(ctx, cx - 9, by + 20, 3, 26, coatD);
  rect(ctx, cx + 6, by + 20, 3, 26, coatD);
  rect(ctx, cx - 2, by + 22, 4, 22, coatL);
  rect(ctx, cx - 13, by + 20, 1, 26, O);
  rect(ctx, cx + 12, by + 20, 1, 26, O);
  rect(ctx, cx - 12, by + 19, 24, 1, O);

  // Button line
  for (let by2 = by + 22; by2 < by + 44; by2 += 3) {
    px(ctx, cx, by2, coatDD);
  }

  // Coat pockets
  rect(ctx, cx - 10, by + 34, 5, 6, coatD);
  rect(ctx, cx + 5, by + 34, 5, 6, coatD);
  // Pen in pocket
  rect(ctx, cx - 9, by + 32, 1, 4, '#3333cc');
  rect(ctx, cx - 7, by + 33, 1, 3, '#cc3333');

  // Stethoscope around neck
  ellipseOutline(ctx, cx, by + 22, 4, 3, '#555555', 1);
  ellipse(ctx, cx, by + 28, 2, 2, '#888888');
  px(ctx, cx, by + 28, '#aaaaaa');

  // Name tag
  rect(ctx, cx + 6, by + 24, 5, 3, '#f0f0f0');
  rect(ctx, cx + 7, by + 25, 3, 1, '#3333cc');

  // Senior: red cross on coat
  if (isSenior) {
    rect(ctx, cx - 2, by + 26, 4, 1, PAL.vetCross);
    rect(ctx, cx - 1, by + 25, 2, 3, PAL.vetCross);
  }

  // Arms
  const armSwing = variant === 'walk1' ? -2 : variant === 'walk3' ? 2 : 0;
  rect(ctx, cx - 17, by + 22 + armSwing, 5, 16, coat);
  rect(ctx, cx - 17, by + 22 + armSwing, 1, 16, coatDD);
  rect(ctx, cx - 18, by + 22 + armSwing, 1, 16, O);
  ellipse(ctx, cx - 15, by + 38 + armSwing, 3, 3, skin);

  rect(ctx, cx + 12, by + 22 - armSwing, 5, 16, coat);
  rect(ctx, cx + 16, by + 22 - armSwing, 1, 16, coatDD);
  rect(ctx, cx + 17, by + 22 - armSwing, 1, 16, O);
  ellipse(ctx, cx + 15, by + 38 - armSwing, 3, 3, skin);

  // Senior vet holds syringe/dart gun
  if (isSenior) {
    rect(ctx, cx + 14, by + 32 - armSwing, 3, 8, '#808090');
    rect(ctx, cx + 15, by + 30 - armSwing, 1, 4, '#aaaacc');
    // Dart sticking out
    rect(ctx, cx + 15, by + 40 - armSwing, 1, 4, '#cc3333');
  }

  // Head
  rect(ctx, cx - 4, by + 14, 8, 6, skin);
  ellipse(ctx, cx, by + 10, 10, 10, skin);
  ellipseOutline(ctx, cx, by + 10, 10, 10, O, 1);
  ellipse(ctx, cx - 6, by + 12, 3, 5, skinD);
  ellipse(ctx, cx + 6, by + 12, 3, 5, skinD);

  // Hair (short, neat)
  ellipse(ctx, cx, by + 5, 9, 4, isSenior ? '#666666' : '#604020');
  ellipseOutline(ctx, cx, by + 5, 9, 4, O, 1);

  // Glasses (senior has them)
  if (isSenior) {
    rect(ctx, cx - 7, by + 9, 5, 3, PAL.vetGlasses);
    rect(ctx, cx + 2, by + 9, 5, 3, PAL.vetGlasses);
    rect(ctx, cx - 1, by + 10, 2, 1, PAL.vetGlassesDark);
    rect(ctx, cx - 7, by + 9, 5, 1, PAL.vetGlassesDark);
    rect(ctx, cx + 2, by + 9, 5, 1, PAL.vetGlassesDark);
  }

  // Eyes
  ellipse(ctx, cx - 4, by + 9, 2, 2, PAL.white);
  px(ctx, cx - 4, by + 9, '#336633');
  px(ctx, cx - 3, by + 8, PAL.white);
  ellipse(ctx, cx + 4, by + 9, 2, 2, PAL.white);
  px(ctx, cx + 4, by + 9, '#336633');
  px(ctx, cx + 3, by + 8, PAL.white);

  // Eyebrows
  rect(ctx, cx - 6, by + 6, 4, 1, isSenior ? '#555555' : '#604020');
  rect(ctx, cx + 2, by + 6, 4, 1, isSenior ? '#555555' : '#604020');

  // Nose
  px(ctx, cx, by + 11, skinD);
  px(ctx, cx - 1, by + 12, skinS);

  // Mouth
  rect(ctx, cx - 2, by + 14, 4, 1, skinS);

  // Surgical mask (optional, on senior)
  if (isSenior) {
    rect(ctx, cx - 5, by + 12, 10, 4, '#d0e8d0');
    rect(ctx, cx - 5, by + 12, 10, 1, '#a0c8a0');
    // Ear loops
    px(ctx, cx - 6, by + 13, '#a0c8a0');
    px(ctx, cx + 5, by + 13, '#a0c8a0');
  }
}

function generateVetSprites() {
  console.log('Vet sprites:');

  const v = createCanvas(64, 64);
  drawVet64(v.getContext('2d'), 0, 0, false, 'idle');
  saveCanvas(v, SPRITE_DIR, 'vet.png');

  const vW = createSheet(64, 64, 4);
  const vwCtx = vW.getContext('2d');
  drawVet64(vwCtx, 0, 0, false, 'walk1');
  drawVet64(vwCtx, 64, 0, false, 'walk2');
  drawVet64(vwCtx, 128, 0, false, 'walk3');
  drawVet64(vwCtx, 192, 0, false, 'walk4');
  saveCanvas(vW, SPRITE_DIR, 'vet-walk.png');

  const sv = createCanvas(64, 64);
  drawVet64(sv.getContext('2d'), 0, 0, true, 'idle');
  saveCanvas(sv, SPRITE_DIR, 'senior-vet.png');

  const svW = createSheet(64, 64, 4);
  const svwCtx = svW.getContext('2d');
  drawVet64(svwCtx, 0, 0, true, 'walk1');
  drawVet64(svwCtx, 64, 0, true, 'walk2');
  drawVet64(svwCtx, 128, 0, true, 'walk3');
  drawVet64(svwCtx, 192, 0, true, 'walk4');
  saveCanvas(svW, SPRITE_DIR, 'senior-vet-walk.png');
}

// ─── Animal Control (64x64, khaki/olive + vest) ────────

function drawAnimalControl64(ctx, ox, oy, isElite, variant) {
  const O = PAL.zooOutline;
  const shirt = isElite ? '#7a7a30' : PAL.acShirt;
  const shirtL = isElite ? '#8a8a40' : PAL.acShirtLight;
  const shirtD = isElite ? '#6a6a20' : PAL.acShirtDark;
  const shirtDD = isElite ? '#5a5a10' : PAL.acShirtDeep;
  const vest = isElite ? '#444410' : PAL.acVest;
  const vestD = isElite ? '#333305' : PAL.acVestDark;
  const skin = PAL.zooSkin;
  const skinD = PAL.zooSkinDark;
  const skinS = PAL.zooSkinShadow;
  const pants = PAL.acPants;
  const pantsD = PAL.acPantsDark;

  const cx = ox + 32;
  const bounce = (variant === 'walk2' || variant === 'walk4') ? -1 : 0;
  const by = oy + bounce;

  // Legs
  const legOff = variant === 'walk1' ? 2 : variant === 'walk3' ? -2 : 0;
  rect(ctx, cx - 8, by + 42 + legOff, 6, 14, pants);
  rect(ctx, cx - 9, by + 42 + legOff, 1, 14, pantsD);
  rect(ctx, cx - 9, by + 53 + legOff, 8, 4, PAL.zooBoots);
  rect(ctx, cx + 2, by + 42 - legOff, 6, 14, pants);
  rect(ctx, cx + 8, by + 42 - legOff, 1, 14, pantsD);
  rect(ctx, cx + 1, by + 53 - legOff, 8, 4, PAL.zooBoots);
  rect(ctx, cx - 10, by + 42 + legOff, 1, 16, O);
  rect(ctx, cx + 9, by + 42 - legOff, 1, 16, O);

  // Torso
  rect(ctx, cx - 12, by + 22, 24, 22, shirt);
  rect(ctx, cx - 12, by + 22, 3, 22, shirtDD);
  rect(ctx, cx + 9, by + 22, 3, 22, shirtDD);
  rect(ctx, cx - 9, by + 22, 3, 22, shirtD);
  rect(ctx, cx + 6, by + 22, 3, 22, shirtD);
  rect(ctx, cx - 2, by + 24, 4, 18, shirtL);
  rect(ctx, cx - 13, by + 22, 1, 22, O);
  rect(ctx, cx + 12, by + 22, 1, 22, O);
  rect(ctx, cx - 12, by + 21, 24, 1, O);

  // Tactical vest
  rect(ctx, cx - 10, by + 23, 20, 16, vest);
  rect(ctx, cx - 10, by + 23, 20, 1, vestD);
  rect(ctx, cx - 10, by + 23, 1, 16, vestD);
  rect(ctx, cx + 9, by + 23, 1, 16, vestD);
  // Vest pockets
  rect(ctx, cx - 8, by + 28, 4, 4, vestD);
  rect(ctx, cx + 4, by + 28, 4, 4, vestD);
  rect(ctx, cx - 8, by + 33, 4, 4, vestD);
  rect(ctx, cx + 4, by + 33, 4, 4, vestD);

  // "ANIMAL CONTROL" patch (simplified)
  rect(ctx, cx - 4, by + 24, 8, 3, '#cc8800');
  rect(ctx, cx - 3, by + 25, 6, 1, '#ffaa00');

  // Belt with equipment
  rect(ctx, cx - 12, by + 40, 24, 3, PAL.zooBelt);
  rect(ctx, cx - 1, by + 40, 3, 3, PAL.zooBeltBuckle);
  // Net pouch on belt
  rect(ctx, cx - 10, by + 40, 4, 4, '#c0c0c0');
  rect(ctx, cx - 9, by + 41, 2, 2, '#808880');

  // Elite badge
  if (isElite) {
    ellipse(ctx, cx + 8, by + 26, 3, 3, PAL.yellow);
    ellipseOutline(ctx, cx + 8, by + 26, 3, 3, '#ccaa00', 1);
  }

  // Arms
  const armSwing = variant === 'walk1' ? -2 : variant === 'walk3' ? 2 : 0;
  rect(ctx, cx - 17, by + 24 + armSwing, 5, 14, shirt);
  rect(ctx, cx - 17, by + 24 + armSwing, 1, 14, shirtDD);
  rect(ctx, cx - 18, by + 24 + armSwing, 1, 14, O);
  // Gloved hand
  ellipse(ctx, cx - 15, by + 38 + armSwing, 3, 3, '#606060');
  ellipseOutline(ctx, cx - 15, by + 38 + armSwing, 3, 3, '#404040', 1);

  rect(ctx, cx + 12, by + 24 - armSwing, 5, 14, shirt);
  rect(ctx, cx + 16, by + 24 - armSwing, 1, 14, shirtDD);
  rect(ctx, cx + 17, by + 24 - armSwing, 1, 14, O);
  ellipse(ctx, cx + 15, by + 38 - armSwing, 3, 3, '#606060');
  ellipseOutline(ctx, cx + 15, by + 38 - armSwing, 3, 3, '#404040', 1);

  // Holding catch pole (long pole)
  rect(ctx, cx + 14, by + 28 - armSwing, 2, 16, '#888888');
  ellipseOutline(ctx, cx + 15, by + 44 - armSwing, 3, 3, '#aaaaaa', 1);

  // Head
  rect(ctx, cx - 4, by + 16, 8, 6, skin);
  ellipse(ctx, cx, by + 12, 10, 10, skin);
  ellipseOutline(ctx, cx, by + 12, 10, 10, O, 1);
  ellipse(ctx, cx - 6, by + 14, 3, 5, skinD);
  ellipse(ctx, cx + 6, by + 14, 3, 5, skinD);

  // Hat (baseball cap style)
  ellipse(ctx, cx, by + 6, 12, 4, PAL.acHat);
  ellipseOutline(ctx, cx, by + 6, 12, 4, O, 1);
  ellipse(ctx, cx, by + 3, 10, 5, PAL.acHat);
  ellipseOutline(ctx, cx, by + 3, 10, 5, O, 1);
  ellipse(ctx, cx - 2, by + 2, 4, 2, PAL.acHatLight);
  rect(ctx, cx - 9, by + 5, 18, 2, PAL.acHatBand);
  // Brim
  ellipse(ctx, cx, by + 8, 10, 2, PAL.acHat);
  rect(ctx, cx - 8, by + 8, 16, 1, O);

  // Face
  ellipse(ctx, cx - 4, by + 11, 2, 2, PAL.white);
  px(ctx, cx - 4, by + 11, '#554422');
  px(ctx, cx - 3, by + 10, PAL.white);
  ellipse(ctx, cx + 4, by + 11, 2, 2, PAL.white);
  px(ctx, cx + 4, by + 11, '#554422');
  px(ctx, cx + 3, by + 10, PAL.white);
  rect(ctx, cx - 6, by + 8, 4, 1, '#443322');
  rect(ctx, cx + 2, by + 8, 4, 1, '#443322');
  px(ctx, cx, by + 13, skinD);
  rect(ctx, cx - 2, by + 16, 4, 1, skinS);

  if (isElite) {
    // Sunglasses
    rect(ctx, cx - 7, by + 10, 5, 3, '#222222');
    rect(ctx, cx + 2, by + 10, 5, 3, '#222222');
    rect(ctx, cx - 1, by + 11, 2, 1, '#333333');
  }
}

function generateAnimalControlSprites() {
  console.log('Animal Control sprites:');

  const ac = createCanvas(64, 64);
  drawAnimalControl64(ac.getContext('2d'), 0, 0, false, 'idle');
  saveCanvas(ac, SPRITE_DIR, 'animal-control.png');

  const acW = createSheet(64, 64, 4);
  const acwCtx = acW.getContext('2d');
  drawAnimalControl64(acwCtx, 0, 0, false, 'walk1');
  drawAnimalControl64(acwCtx, 64, 0, false, 'walk2');
  drawAnimalControl64(acwCtx, 128, 0, false, 'walk3');
  drawAnimalControl64(acwCtx, 192, 0, false, 'walk4');
  saveCanvas(acW, SPRITE_DIR, 'animal-control-walk.png');

  const ace = createCanvas(64, 64);
  drawAnimalControl64(ace.getContext('2d'), 0, 0, true, 'idle');
  saveCanvas(ace, SPRITE_DIR, 'animal-control-elite.png');

  const aceW = createSheet(64, 64, 4);
  const acewCtx = aceW.getContext('2d');
  drawAnimalControl64(acewCtx, 0, 0, true, 'walk1');
  drawAnimalControl64(acewCtx, 64, 0, true, 'walk2');
  drawAnimalControl64(acewCtx, 128, 0, true, 'walk3');
  drawAnimalControl64(acewCtx, 192, 0, true, 'walk4');
  saveCanvas(aceW, SPRITE_DIR, 'animal-control-elite-walk.png');
}

// ─── SWAT (64x64, all black tactical) ──────────────────

function drawSWAT64(ctx, ox, oy, isCommander, variant) {
  const O = '#050510';
  const main = isCommander ? '#101020' : PAL.swatMain;
  const mainL = isCommander ? '#1a1a30' : PAL.swatLight;
  const mainD = isCommander ? '#050510' : PAL.swatDark;
  const mainDD = isCommander ? '#020208' : PAL.swatDeep;
  const vestC = isCommander ? '#222238' : PAL.swatVest;
  const vestD = isCommander ? '#161628' : PAL.swatVestDark;
  const skin = PAL.zooSkin;
  const skinD = PAL.zooSkinDark;

  const cx = ox + 32;
  const bounce = (variant === 'walk2' || variant === 'walk4') ? -1 : 0;
  const by = oy + bounce;

  // Legs (tactical pants with knee pads)
  const legOff = variant === 'walk1' ? 2 : variant === 'walk3' ? -2 : 0;
  rect(ctx, cx - 8, by + 42 + legOff, 6, 14, main);
  rect(ctx, cx - 9, by + 42 + legOff, 1, 14, mainD);
  // Knee pad
  rect(ctx, cx - 8, by + 46 + legOff, 6, 4, '#333344');
  // Boot (combat)
  rect(ctx, cx - 9, by + 53 + legOff, 8, 5, '#0a0a0a');
  rect(ctx, cx - 8, by + 53 + legOff, 6, 2, '#1a1a1a');

  rect(ctx, cx + 2, by + 42 - legOff, 6, 14, main);
  rect(ctx, cx + 8, by + 42 - legOff, 1, 14, mainD);
  rect(ctx, cx + 2, by + 46 - legOff, 6, 4, '#333344');
  rect(ctx, cx + 1, by + 53 - legOff, 8, 5, '#0a0a0a');
  rect(ctx, cx + 2, by + 53 - legOff, 6, 2, '#1a1a1a');

  rect(ctx, cx - 10, by + 42 + legOff, 1, 16, O);
  rect(ctx, cx + 9, by + 42 - legOff, 1, 16, O);

  // Torso
  rect(ctx, cx - 13, by + 22, 26, 22, main);
  rect(ctx, cx - 13, by + 22, 3, 22, mainDD);
  rect(ctx, cx + 10, by + 22, 3, 22, mainDD);
  rect(ctx, cx - 10, by + 22, 3, 22, mainD);
  rect(ctx, cx + 7, by + 22, 3, 22, mainD);
  rect(ctx, cx - 2, by + 24, 4, 18, mainL);
  rect(ctx, cx - 14, by + 22, 1, 22, O);
  rect(ctx, cx + 13, by + 22, 1, 22, O);
  rect(ctx, cx - 13, by + 21, 26, 1, O);

  // Heavy tactical vest (body armor)
  rect(ctx, cx - 11, by + 23, 22, 18, vestC);
  rect(ctx, cx - 11, by + 23, 1, 18, vestD);
  rect(ctx, cx + 10, by + 23, 1, 18, vestD);
  rect(ctx, cx - 11, by + 23, 22, 1, vestD);
  // MOLLE webbing
  for (let my = by + 26; my < by + 40; my += 3) {
    rect(ctx, cx - 9, my, 18, 1, mainL);
  }
  // Plate carrier front
  rect(ctx, cx - 6, by + 24, 12, 14, '#2a2a40');
  // "SWAT" or "POLICE" text area
  rect(ctx, cx - 5, by + 26, 10, 3, '#333350');
  rect(ctx, cx - 4, by + 27, 8, 1, '#cccccc');

  // Utility belt
  rect(ctx, cx - 13, by + 40, 26, 3, '#111118');
  rect(ctx, cx - 1, by + 40, 3, 3, '#888888');
  // Pouches
  rect(ctx, cx - 11, by + 40, 4, 4, '#222230');
  rect(ctx, cx + 7, by + 40, 4, 4, '#222230');

  // Commander badge/rank
  if (isCommander) {
    rect(ctx, cx - 3, by + 24, 6, 2, PAL.swatPatch);
    // Extra shoulder stripes
    rect(ctx, cx - 13, by + 22, 3, 2, '#ccaa00');
    rect(ctx, cx + 10, by + 22, 3, 2, '#ccaa00');
  }

  // Arms (armored)
  const armSwing = variant === 'walk1' ? -2 : variant === 'walk3' ? 2 : 0;
  rect(ctx, cx - 18, by + 24 + armSwing, 5, 14, main);
  rect(ctx, cx - 18, by + 24 + armSwing, 1, 14, mainDD);
  rect(ctx, cx - 19, by + 24 + armSwing, 1, 14, O);
  // Elbow pad
  rect(ctx, cx - 18, by + 30 + armSwing, 5, 3, '#333344');
  // Gloved hand
  ellipse(ctx, cx - 16, by + 38 + armSwing, 3, 3, '#1a1a1a');

  rect(ctx, cx + 13, by + 24 - armSwing, 5, 14, main);
  rect(ctx, cx + 17, by + 24 - armSwing, 1, 14, mainDD);
  rect(ctx, cx + 18, by + 24 - armSwing, 1, 14, O);
  rect(ctx, cx + 13, by + 30 - armSwing, 5, 3, '#333344');
  ellipse(ctx, cx + 16, by + 38 - armSwing, 3, 3, '#1a1a1a');

  // Holding shield (commander) or weapon
  if (isCommander) {
    // Riot shield
    rect(ctx, cx - 20, by + 26 + armSwing, 6, 16, '#404060');
    rect(ctx, cx - 19, by + 27 + armSwing, 4, 4, '#6080c0');
    rect(ctx, cx - 19, by + 33 + armSwing, 4, 6, '#505070');
  }

  // Head with helmet
  rect(ctx, cx - 4, by + 16, 8, 6, skin);
  ellipse(ctx, cx, by + 12, 10, 10, skin);
  ellipseOutline(ctx, cx, by + 12, 10, 10, O, 1);

  // Helmet
  ellipse(ctx, cx, by + 7, 12, 8, PAL.swatHelmet);
  ellipseOutline(ctx, cx, by + 7, 12, 8, O, 1);
  ellipse(ctx, cx - 2, by + 4, 5, 3, PAL.swatHelmetLight);
  // Helmet brim / NVG mount
  rect(ctx, cx - 8, by + 8, 16, 2, '#0a0a12');
  // Visor (eye protection)
  rect(ctx, cx - 7, by + 10, 14, 3, PAL.swatVisor);
  rect(ctx, cx - 6, by + 11, 12, 1, PAL.swatVisorGlow);
  // Side covers
  rect(ctx, cx - 10, by + 8, 2, 6, PAL.swatHelmet);
  rect(ctx, cx + 8, by + 8, 2, 6, PAL.swatHelmet);

  // Face (visible below visor)
  px(ctx, cx, by + 14, skinD);
  rect(ctx, cx - 2, by + 16, 4, 1, skinD);
  // Balaclava
  rect(ctx, cx - 4, by + 14, 8, 4, '#1a1a22');
  // Eye slits through visor
  px(ctx, cx - 3, by + 11, '#ffffff');
  px(ctx, cx + 3, by + 11, '#ffffff');

  // Commander: NVGs on helmet
  if (isCommander) {
    rect(ctx, cx - 4, by + 4, 3, 4, '#222233');
    rect(ctx, cx + 1, by + 4, 3, 4, '#222233');
    // NVG lenses
    px(ctx, cx - 3, by + 5, '#44ff44');
    px(ctx, cx + 2, by + 5, '#44ff44');
  }
}

function generateSWATSprites() {
  console.log('SWAT sprites:');

  const sw = createCanvas(64, 64);
  drawSWAT64(sw.getContext('2d'), 0, 0, false, 'idle');
  saveCanvas(sw, SPRITE_DIR, 'swat.png');

  const swW = createSheet(64, 64, 4);
  const swwCtx = swW.getContext('2d');
  drawSWAT64(swwCtx, 0, 0, false, 'walk1');
  drawSWAT64(swwCtx, 64, 0, false, 'walk2');
  drawSWAT64(swwCtx, 128, 0, false, 'walk3');
  drawSWAT64(swwCtx, 192, 0, false, 'walk4');
  saveCanvas(swW, SPRITE_DIR, 'swat-walk.png');

  const swc = createCanvas(64, 64);
  drawSWAT64(swc.getContext('2d'), 0, 0, true, 'idle');
  saveCanvas(swc, SPRITE_DIR, 'swat-commander.png');

  const swcW = createSheet(64, 64, 4);
  const swcwCtx = swcW.getContext('2d');
  drawSWAT64(swcwCtx, 0, 0, true, 'walk1');
  drawSWAT64(swcwCtx, 64, 0, true, 'walk2');
  drawSWAT64(swcwCtx, 128, 0, true, 'walk3');
  drawSWAT64(swcwCtx, 192, 0, true, 'walk4');
  saveCanvas(swcW, SPRITE_DIR, 'swat-commander-walk.png');
}

// ─── Zone 2-5 Tile Sprites (32x32) ─────────────────────

function generateZoneTiles() {
  console.log('Zone 2-5 Tile sprites:');

  // ── Zone 2: Concrete Floor ──
  const conc = createCanvas(32, 32);
  const concCtx = conc.getContext('2d');
  rect(concCtx, 0, 0, 32, 32, PAL.concrete1);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const n = noise2d(x, y, 200);
      if (n > 0.7) px(concCtx, x, y, PAL.concrete3);
      else if (n > 0.5) px(concCtx, x, y, PAL.concrete2);
      else if (n < 0.15) px(concCtx, x, y, PAL.concrete4);
    }
  }
  // Expansion joint
  concCtx.fillStyle = PAL.concreteCrack;
  concCtx.fillRect(15, 0, 1, 32);
  concCtx.fillRect(0, 15, 32, 1);
  // Scuff marks
  px(concCtx, 8, 10, PAL.concreteCrack);
  px(concCtx, 22, 20, PAL.concreteCrack);
  saveCanvas(conc, TILE_DIR, 'floor-concrete.png');

  // ── Zone 2: Metal Wall ──
  const mw = createCanvas(32, 32);
  const mwCtx = mw.getContext('2d');
  rect(mwCtx, 0, 0, 32, 32, PAL.metalWall1);
  // Horizontal corrugation
  for (let y = 0; y < 32; y += 4) {
    rect(mwCtx, 0, y, 32, 2, PAL.metalWall2);
    rect(mwCtx, 0, y + 2, 32, 2, PAL.metalWall3);
  }
  // Rivets
  for (let y = 2; y < 32; y += 8) {
    px(mwCtx, 4, y, PAL.metalRivet);
    px(mwCtx, 16, y, PAL.metalRivet);
    px(mwCtx, 28, y, PAL.metalRivet);
  }
  // Rust spot
  px(mwCtx, 10, 15, '#905830');
  px(mwCtx, 11, 16, '#906030');
  saveCanvas(mw, TILE_DIR, 'wall-metal.png');

  // ── Zone 3: Tile Floor ──
  const tf = createCanvas(32, 32);
  const tfCtx = tf.getContext('2d');
  rect(tfCtx, 0, 0, 32, 32, PAL.tile1);
  // Tile grid (16x16 tiles within 32x32)
  for (let y = 0; y < 32; y += 16) {
    for (let x = 0; x < 32; x += 16) {
      const n = noise2d(x / 16, y / 16, 300);
      const col = n > 0.5 ? PAL.tile3 : PAL.tile2;
      rect(tfCtx, x, y, 16, 16, col);
      // Noise within tile
      for (let ty = y; ty < y + 16; ty++) {
        for (let tx = x; tx < x + 16; tx++) {
          if (noise2d(tx, ty, 310) > 0.85) px(tfCtx, tx, ty, PAL.tile4);
        }
      }
    }
  }
  // Grout lines
  tfCtx.fillStyle = PAL.tileGrout;
  tfCtx.fillRect(0, 15, 32, 2);
  tfCtx.fillRect(15, 0, 2, 32);
  saveCanvas(tf, TILE_DIR, 'floor-tile.png');

  // ── Zone 3: Brick Wall ──
  const bw = createCanvas(32, 32);
  const bwCtx = bw.getContext('2d');
  rect(bwCtx, 0, 0, 32, 32, PAL.brickWall1);
  // Brick rows
  const brickH = 5;
  for (let row = 0; row * brickH < 32; row++) {
    const offsetX = (row % 2) * 8;
    for (let bx = -8 + offsetX; bx < 32; bx += 16) {
      const by = row * brickH;
      const n = noise2d(bx, by, 350);
      const col = n > 0.6 ? PAL.brickWall3 : n < 0.3 ? PAL.brickWall2 : PAL.brickWall1;
      rect(bwCtx, Math.max(0, bx), by, 16, brickH - 1, col);
      // Texture within brick
      for (let ty = by; ty < by + brickH - 1; ty++) {
        for (let tx = Math.max(0, bx); tx < Math.min(32, bx + 16); tx++) {
          if (noise2d(tx, ty, 360) > 0.88) px(bwCtx, tx, ty, '#b87858');
        }
      }
    }
    // Mortar row
    bwCtx.fillStyle = PAL.brickMortar;
    bwCtx.fillRect(0, row * brickH + brickH - 1, 32, 1);
  }
  // Vertical mortar
  for (let row = 0; row * brickH < 32; row++) {
    const offsetX = (row % 2) * 8;
    for (let bx = -8 + offsetX; bx < 32; bx += 16) {
      if (bx >= 0 && bx < 32) {
        bwCtx.fillStyle = PAL.brickMortar;
        bwCtx.fillRect(bx, row * brickH, 1, brickH - 1);
      }
    }
  }
  saveCanvas(bw, TILE_DIR, 'wall-brick.png');

  // ── Zone 4: Asphalt Floor ──
  const asph = createCanvas(32, 32);
  const asphCtx = asph.getContext('2d');
  rect(asphCtx, 0, 0, 32, 32, PAL.asphalt1);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const n = noise2d(x, y, 400);
      if (n > 0.7) px(asphCtx, x, y, PAL.asphalt3);
      else if (n > 0.5) px(asphCtx, x, y, PAL.asphalt2);
      else if (n < 0.15) px(asphCtx, x, y, PAL.asphalt4);
    }
  }
  // Oil stain
  ellipse(asphCtx, 20, 22, 4, 3, PAL.asphalt4);
  saveCanvas(asph, TILE_DIR, 'floor-asphalt.png');

  // ── Zone 4: Chainlink Fence Wall ──
  const cl = createCanvas(32, 32);
  const clCtx = cl.getContext('2d');
  rect(clCtx, 0, 0, 32, 32, '#404848');
  // Diamond pattern
  for (let y = 0; y < 32; y += 4) {
    for (let x = 0; x < 32; x += 4) {
      const offset = (Math.floor(y / 4) % 2) * 2;
      px(clCtx, x + offset, y, PAL.chainlink1);
      px(clCtx, x + offset + 1, y + 1, PAL.chainlink2);
      px(clCtx, x + offset + 2, y + 2, PAL.chainlink1);
      px(clCtx, x + offset + 1, y + 3, PAL.chainlink2);
    }
  }
  // Posts
  rect(clCtx, 0, 0, 3, 32, PAL.chainlinkPost);
  rect(clCtx, 1, 0, 1, 32, PAL.chainlink1);
  rect(clCtx, 29, 0, 3, 32, PAL.chainlinkPost);
  rect(clCtx, 30, 0, 1, 32, PAL.chainlink1);
  // Top rail
  rect(clCtx, 0, 0, 32, 2, PAL.chainlinkPost);
  rect(clCtx, 0, 0, 32, 1, PAL.chainlink1);
  saveCanvas(cl, TILE_DIR, 'wall-chainlink.png');

  // ── Zone 5: Parking Lot Floor ──
  const park = createCanvas(32, 32);
  const parkCtx = park.getContext('2d');
  rect(parkCtx, 0, 0, 32, 32, PAL.parking1);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const n = noise2d(x, y, 500);
      if (n > 0.7) px(parkCtx, x, y, PAL.parking3);
      else if (n > 0.5) px(parkCtx, x, y, PAL.parking2);
      else if (n < 0.15) px(parkCtx, x, y, PAL.parking4);
    }
  }
  // Parking line marking
  rect(parkCtx, 0, 0, 32, 2, PAL.parkingLine);
  rect(parkCtx, 0, 1, 32, 1, '#dddddd');
  saveCanvas(park, TILE_DIR, 'floor-parking.png');

  // ── Obstacle: Desk ──
  const desk = createCanvas(32, 32);
  const dskCtx = desk.getContext('2d');
  rect(dskCtx, 0, 0, 32, 32, PAL.tile1); // floor underneath
  // Shadow
  rect(dskCtx, 5, 22, 24, 4, '#00000030');
  // Desk body
  rect(dskCtx, 2, 6, 28, 18, '#8a7050');
  rect(dskCtx, 3, 7, 26, 16, '#9a8060');
  // Desk top
  rect(dskCtx, 2, 6, 28, 3, '#a08858');
  rect(dskCtx, 3, 6, 26, 1, '#b0986a');
  // Drawers
  rect(dskCtx, 4, 12, 11, 8, '#806840');
  rect(dskCtx, 5, 13, 9, 3, '#907850');
  rect(dskCtx, 5, 17, 9, 2, '#907850');
  px(dskCtx, 9, 14, '#c0a060'); // handle
  px(dskCtx, 9, 18, '#c0a060');
  // Legs
  rect(dskCtx, 3, 22, 2, 4, '#705830');
  rect(dskCtx, 27, 22, 2, 4, '#705830');
  saveCanvas(desk, TILE_DIR, 'obstacle-desk.png');

  // ── Obstacle: Crate ──
  const crate = createCanvas(32, 32);
  const crCtx = crate.getContext('2d');
  rect(crCtx, 0, 0, 32, 32, PAL.asphalt1); // floor
  // Shadow
  rect(crCtx, 6, 24, 22, 4, '#00000030');
  // Crate
  rect(crCtx, 4, 4, 24, 22, '#a08040');
  rect(crCtx, 5, 5, 22, 20, '#b09050');
  // Planks
  rect(crCtx, 4, 4, 24, 2, '#906830');
  rect(crCtx, 4, 12, 24, 2, '#906830');
  rect(crCtx, 4, 22, 24, 2, '#906830');
  // Cross bracing
  for (let i = 0; i < 20; i++) {
    px(crCtx, 5 + i, 5 + Math.floor(i * 0.85), '#907838');
    px(crCtx, 26 - i, 5 + Math.floor(i * 0.85), '#907838');
  }
  // Text "FRAGILE" area
  rect(crCtx, 10, 14, 12, 5, '#c8a060');
  rect(crCtx, 11, 15, 10, 3, '#a08040');
  saveCanvas(crate, TILE_DIR, 'obstacle-crate.png');

  // ── Obstacle: Barrel ──
  const barrel = createCanvas(32, 32);
  const brlCtx = barrel.getContext('2d');
  rect(brlCtx, 0, 0, 32, 32, PAL.asphalt1);
  // Shadow
  ellipse(brlCtx, 18, 24, 10, 5, '#00000030');
  // Barrel body
  ellipse(brlCtx, 16, 16, 10, 12, '#3a6090');
  ellipseOutline(brlCtx, 16, 16, 10, 12, '#1a3050', 1);
  // Bands
  ellipseOutline(brlCtx, 16, 8, 9, 3, '#505868', 1);
  ellipseOutline(brlCtx, 16, 24, 9, 3, '#505868', 1);
  // Highlight
  ellipse(brlCtx, 12, 12, 3, 6, '#4a70a0');
  // Warning symbol
  rect(brlCtx, 13, 14, 6, 6, '#cccc00');
  rect(brlCtx, 14, 15, 4, 4, '#3a6090');
  px(brlCtx, 16, 16, '#cccc00');
  saveCanvas(barrel, TILE_DIR, 'obstacle-barrel.png');

  // ── Obstacle: Dumpster ──
  const dump = createCanvas(32, 32);
  const dmpCtx = dump.getContext('2d');
  rect(dmpCtx, 0, 0, 32, 32, PAL.asphalt1);
  rect(dmpCtx, 5, 24, 24, 4, '#00000030');
  // Body
  rect(dmpCtx, 2, 8, 28, 18, '#2a6030');
  rect(dmpCtx, 3, 9, 26, 16, '#3a7040');
  // Lid
  rect(dmpCtx, 2, 6, 28, 4, '#2a5028');
  rect(dmpCtx, 3, 6, 26, 2, '#3a6838');
  // Handle
  rect(dmpCtx, 14, 5, 4, 2, '#505050');
  // Ridge lines
  rect(dmpCtx, 2, 16, 28, 1, '#1a5020');
  // Wheels
  ellipse(dmpCtx, 6, 26, 2, 2, '#333333');
  ellipse(dmpCtx, 26, 26, 2, 2, '#333333');
  saveCanvas(dump, TILE_DIR, 'obstacle-dumpster.png');

  // ── Obstacle: Car ──
  const car = createCanvas(32, 32);
  const carCtx = car.getContext('2d');
  rect(carCtx, 0, 0, 32, 32, PAL.parking1);
  rect(carCtx, 5, 24, 24, 4, '#00000030');
  // Car body (top-down view)
  rect(carCtx, 4, 4, 24, 24, '#3050aa');
  rect(carCtx, 5, 5, 22, 22, '#4060bb');
  // Windshield
  rect(carCtx, 7, 5, 18, 6, '#88aadd');
  rect(carCtx, 8, 6, 16, 4, '#aaccee');
  // Rear window
  rect(carCtx, 8, 22, 16, 4, '#88aadd');
  rect(carCtx, 9, 23, 14, 2, '#aaccee');
  // Roof
  rect(carCtx, 8, 12, 16, 9, '#3858b8');
  // Headlights
  rect(carCtx, 6, 4, 3, 2, '#ffff88');
  rect(carCtx, 23, 4, 3, 2, '#ffff88');
  // Taillights
  rect(carCtx, 6, 26, 3, 2, '#ff3333');
  rect(carCtx, 23, 26, 3, 2, '#ff3333');
  // Tires
  rect(carCtx, 3, 7, 2, 5, '#222222');
  rect(carCtx, 27, 7, 2, 5, '#222222');
  rect(carCtx, 3, 20, 2, 5, '#222222');
  rect(carCtx, 27, 20, 2, 5, '#222222');
  saveCanvas(car, TILE_DIR, 'obstacle-car.png');

  // ── Obstacle: Traffic Cone ──
  const cone = createCanvas(32, 32);
  const coneCtx = cone.getContext('2d');
  rect(coneCtx, 0, 0, 32, 32, PAL.parking1);
  // Shadow
  ellipse(coneCtx, 18, 24, 7, 3, '#00000030');
  // Base
  rect(coneCtx, 8, 24, 16, 3, '#cc5500');
  // Cone body (triangle from top)
  for (let i = 0; i < 16; i++) {
    const w = Math.floor(2 + i * 0.8);
    const col = (i > 4 && i < 8) || (i > 10 && i < 14) ? '#ffffff' : '#ff6600';
    rect(coneCtx, 16 - w, 8 + i, w * 2, 1, col);
  }
  // Tip
  px(coneCtx, 16, 7, '#ff8800');
  px(coneCtx, 15, 8, '#ff7700');
  px(coneCtx, 16, 8, '#ff8800');
  px(coneCtx, 17, 8, '#ff7700');
  saveCanvas(cone, TILE_DIR, 'obstacle-cone.png');

  // ── Obstacle: Barbed Wire ──
  const bwire = createCanvas(32, 32);
  const bwireCtx = bwire.getContext('2d');
  rect(bwireCtx, 0, 0, 32, 32, PAL.parking1);
  // Wire coils
  for (let x = 2; x < 30; x += 6) {
    ellipseOutline(bwireCtx, x + 3, 16, 5, 8, '#808080', 1);
    // Barbs
    px(bwireCtx, x, 10, '#a0a0a0');
    px(bwireCtx, x + 1, 9, '#a0a0a0');
    px(bwireCtx, x + 4, 22, '#a0a0a0');
    px(bwireCtx, x + 5, 23, '#a0a0a0');
    px(bwireCtx, x + 2, 8, '#c0c0c0');
    px(bwireCtx, x + 3, 24, '#c0c0c0');
  }
  // Horizontal strand
  rect(bwireCtx, 0, 15, 32, 1, '#909090');
  rect(bwireCtx, 0, 17, 32, 1, '#909090');
  saveCanvas(bwire, TILE_DIR, 'obstacle-barbedwire.png');
}

// ─── Tile Sprites (32x32, improved) ─────────────────────

function generateTileSprites() {
  console.log('Tile sprites:');

  // ── Grass ──
  const grass = createCanvas(32, 32);
  const gctx = grass.getContext('2d');
  rect(gctx, 0, 0, 32, 32, PAL.grass1);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const n = noise2d(x, y, 42);
      if (n > 0.7) px(gctx, x, y, PAL.grass3);
      else if (n > 0.55) px(gctx, x, y, PAL.grass2);
      else if (n < 0.15) px(gctx, x, y, PAL.grass4);
    }
  }
  // Grass blades
  const blades = [[5,3],[12,7],[22,4],[8,15],[26,12],[3,22],[17,19],[28,25],[10,28],[20,30]];
  for (const [bx,by] of blades) {
    px(gctx, bx, by, PAL.grassBlade);
    px(gctx, bx, by - 1, PAL.grassBlade);
    if (noise2d(bx, by, 7) > 0.5) px(gctx, bx + 1, by, PAL.grassDark);
  }
  saveCanvas(grass, TILE_DIR, 'floor-grass.png');

  // ── Dirt ──
  const dirt = createCanvas(32, 32);
  const dctx = dirt.getContext('2d');
  rect(dctx, 0, 0, 32, 32, PAL.dirt1);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const n = noise2d(x, y, 99);
      if (n > 0.7) px(dctx, x, y, PAL.dirt3);
      else if (n > 0.5) px(dctx, x, y, PAL.dirt2);
      else if (n < 0.2) px(dctx, x, y, PAL.dirt4);
    }
  }
  // Pebbles
  const pebbles = [[8,5],[22,10],[5,20],[15,26],[27,18],[12,12]];
  for (const [px2,py] of pebbles) {
    px(dctx, px2, py, PAL.dirtPebble);
    if (noise2d(px2, py, 3) > 0.4) px(dctx, px2 + 1, py, PAL.dirtPebble);
  }
  saveCanvas(dirt, TILE_DIR, 'floor-dirt.png');

  // ── Fence Wall ──
  const fence = createCanvas(32, 32);
  const fctx = fence.getContext('2d');
  rect(fctx, 0, 0, 32, 32, PAL.fenceMain);
  // Horizontal planks with grain
  for (let y = 0; y < 32; y += 8) {
    rect(fctx, 0, y, 32, 8, PAL.fenceMain);
    rect(fctx, 0, y, 32, 1, PAL.fenceShadow);
    rect(fctx, 0, y + 1, 32, 1, PAL.fenceDark);
    rect(fctx, 0, y + 7, 32, 1, PAL.fenceDark);
    // Wood grain
    for (let x = 0; x < 32; x++) {
      if (noise2d(x, y + 3, 11) > 0.75) px(fctx, x, y + 3, PAL.fenceLight);
      if (noise2d(x, y + 5, 22) > 0.8) px(fctx, x, y + 5, PAL.fenceLight);
    }
  }
  // Vertical posts
  rect(fctx, 0, 0, 4, 32, PAL.fenceDark);
  rect(fctx, 1, 0, 2, 32, PAL.fenceMain);
  rect(fctx, 28, 0, 4, 32, PAL.fenceDark);
  rect(fctx, 29, 0, 2, 32, PAL.fenceMain);
  rect(fctx, 14, 0, 4, 32, PAL.fenceDark);
  rect(fctx, 15, 0, 2, 32, PAL.fenceMain);
  // Nails
  const nailYs = [4, 12, 20, 28];
  for (const ny of nailYs) {
    px(fctx, 2, ny, PAL.fenceNail);
    px(fctx, 16, ny, PAL.fenceNail);
    px(fctx, 30, ny, PAL.fenceNail);
  }
  saveCanvas(fence, TILE_DIR, 'wall-fence.png');

  // ── Rock Wall ──
  const rw = createCanvas(32, 32);
  const rwctx = rw.getContext('2d');
  rect(rwctx, 0, 0, 32, 32, PAL.rockMain);
  // Stone blocks
  const stones = [
    [0, 0, 14, 10, PAL.rockLight], [15, 0, 17, 10, PAL.rockDark],
    [0, 11, 9, 10, PAL.rockDark], [10, 11, 11, 10, PAL.rockLight],
    [22, 11, 10, 10, PAL.rockMain],
    [0, 22, 16, 10, PAL.rockMain], [17, 22, 15, 10, PAL.rockLight],
  ];
  for (const [sx, sy, sw, sh, col] of stones) {
    rect(rwctx, sx, sy, sw, sh, col);
    // Add noise to each stone
    for (let y = sy; y < sy + sh; y++) {
      for (let x = sx; x < sx + sw; x++) {
        if (noise2d(x, y, 55) > 0.85) px(rwctx, x, y, PAL.rockHighlight);
      }
    }
  }
  // Mortar lines
  rwctx.fillStyle = PAL.rockShadow;
  rwctx.fillRect(0, 10, 32, 1); rwctx.fillRect(0, 21, 32, 1);
  rwctx.fillRect(14, 0, 1, 10); rwctx.fillRect(9, 11, 1, 10);
  rwctx.fillRect(21, 11, 1, 10); rwctx.fillRect(16, 22, 1, 10);
  // Cracks
  px(rwctx, 6, 4, PAL.rockCrack); px(rwctx, 7, 5, PAL.rockCrack);
  px(rwctx, 24, 15, PAL.rockCrack); px(rwctx, 25, 16, PAL.rockCrack);
  saveCanvas(rw, TILE_DIR, 'wall-rock.png');

  // ── Rock Obstacle ──
  const rock = createCanvas(32, 32);
  const rctx = rock.getContext('2d');
  rect(rctx, 0, 0, 32, 32, PAL.grass1);
  // Shadow
  ellipse(rctx, 18, 22, 12, 6, '#00000030');
  // Rock body
  ellipse(rctx, 16, 16, 12, 10, PAL.rockMain);
  ellipseOutline(rctx, 16, 16, 12, 10, PAL.rockShadow, 1);
  // Highlight
  ellipse(rctx, 12, 12, 6, 4, PAL.rockLight);
  ellipse(rctx, 10, 10, 3, 2, PAL.rockHighlight);
  // Dark bottom
  ellipse(rctx, 18, 20, 8, 4, PAL.rockDark);
  // Crack detail
  px(rctx, 15, 14, PAL.rockCrack); px(rctx, 16, 15, PAL.rockCrack);
  px(rctx, 17, 14, PAL.rockCrack);
  saveCanvas(rock, TILE_DIR, 'obstacle-rock.png');

  // ── Tree ──
  const tree = createCanvas(32, 32);
  const tctx = tree.getContext('2d');
  rect(tctx, 0, 0, 32, 32, PAL.grass1);
  // Shadow
  ellipse(tctx, 18, 20, 14, 8, '#00000025');
  // Trunk
  rect(tctx, 13, 18, 6, 12, PAL.treeTrunk);
  rect(tctx, 14, 20, 4, 10, PAL.treeTrunkDark);
  rect(tctx, 14, 19, 2, 8, PAL.treeTrunkLight);
  // Canopy — layered circles for depth
  ellipse(tctx, 16, 12, 14, 12, PAL.treeLeafDark);
  ellipse(tctx, 14, 11, 12, 10, PAL.treeLeaf);
  ellipse(tctx, 12, 9, 8, 7, PAL.treeLeafLight);
  ellipse(tctx, 10, 7, 4, 3, PAL.treeLeafBright);
  // Leaf texture
  for (let y = 0; y < 26; y++) {
    for (let x = 0; x < 32; x++) {
      const dx = x - 16, dy = y - 12;
      if (dx * dx / (14 * 14) + dy * dy / (12 * 12) < 1) {
        if (noise2d(x, y, 33) > 0.8) px(tctx, x, y, PAL.treeLeafBright);
        if (noise2d(x, y, 77) > 0.85) px(tctx, x, y, PAL.treeLeafDeep);
      }
    }
  }
  saveCanvas(tree, TILE_DIR, 'obstacle-tree.png');

  // ── Bush ──
  const bush = createCanvas(32, 32);
  const bctx = bush.getContext('2d');
  rect(bctx, 0, 0, 32, 32, PAL.grass1);
  ellipse(bctx, 18, 20, 10, 5, '#00000018');
  // Bush body (multiple blobs)
  ellipse(bctx, 16, 16, 12, 8, PAL.bushDark);
  ellipse(bctx, 14, 15, 10, 7, PAL.bushMain);
  ellipse(bctx, 12, 14, 7, 5, PAL.bushLight);
  ellipse(bctx, 20, 14, 6, 5, PAL.bushMain);
  // Texture
  for (let y = 8; y < 24; y++) {
    for (let x = 4; x < 28; x++) {
      const dx = x - 16, dy = (y - 16) * 1.5;
      if (dx * dx + dy * dy < 144) {
        if (noise2d(x, y, 44) > 0.82) px(bctx, x, y, PAL.bushLight);
        if (noise2d(x, y, 66) > 0.88) px(bctx, x, y, PAL.bushDark);
      }
    }
  }
  // Berries
  const berries = [[10,13],[20,11],[14,17],[22,15],[8,16]];
  for (const [bx,by2] of berries) {
    px(bctx, bx, by2, PAL.bushBerry);
    px(bctx, bx + 1, by2, PAL.bushFlower);
  }
  saveCanvas(bush, TILE_DIR, 'obstacle-bush.png');

  // ── Water ──
  const water = createCanvas(32, 32);
  const wctx = water.getContext('2d');
  rect(wctx, 0, 0, 32, 32, PAL.waterMain);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const wave = Math.sin(x * 0.3 + y * 0.15) * 0.5 + Math.sin(x * 0.15 - y * 0.25) * 0.4;
      const n = noise2d(x, y, 88);
      if (wave > 0.3 && n > 0.3) px(wctx, x, y, PAL.waterLight);
      else if (wave < -0.2 && n < 0.6) px(wctx, x, y, PAL.waterDark);
      else if (wave < -0.5) px(wctx, x, y, PAL.waterDeep);
    }
  }
  // Foam/ripple highlights
  const foams = [[6,4],[7,4],[18,14],[19,14],[12,24],[13,24],[26,8]];
  for (const [fx, fy] of foams) {
    px(wctx, fx, fy, PAL.waterFoam);
    if (noise2d(fx, fy, 5) > 0.3) px(wctx, fx + 1, fy, PAL.waterShine);
  }
  saveCanvas(water, TILE_DIR, 'water.png');
}

// ─── Door Sprites (32x32, improved) ─────────────────────

function generateDoorSprites() {
  console.log('Door sprites:');

  // Open door
  const dOpen = createCanvas(32, 32);
  const doctx = dOpen.getContext('2d');
  rect(doctx, 0, 0, 32, 32, PAL.dirt1);
  // Path through
  rect(doctx, 4, 2, 24, 28, PAL.dirt3);
  // Stone archway sides
  rect(doctx, 0, 0, 5, 32, PAL.rockMain);
  rect(doctx, 27, 0, 5, 32, PAL.rockMain);
  // Archway highlight
  rect(doctx, 1, 0, 2, 32, PAL.rockLight);
  rect(doctx, 28, 0, 2, 32, PAL.rockLight);
  // Stone detail
  for (let y = 0; y < 32; y += 6) {
    px(doctx, 2, y, PAL.rockShadow);
    px(doctx, 29, y, PAL.rockShadow);
  }
  // Top arch
  rect(doctx, 0, 0, 32, 3, PAL.rockMain);
  rect(doctx, 0, 0, 32, 1, PAL.rockLight);
  // Glow arrows indicating passage
  const glowCol = '#daa52060';
  rect(doctx, 14, 10, 4, 2, glowCol);
  rect(doctx, 13, 14, 6, 2, glowCol);
  rect(doctx, 12, 18, 8, 2, glowCol);
  saveCanvas(dOpen, TILE_DIR, 'door-open.png');

  // Closed door
  const dClosed = createCanvas(32, 32);
  const dcctx = dClosed.getContext('2d');
  rect(dcctx, 0, 0, 32, 32, '#1a1008');
  // Stone frame
  rect(dcctx, 0, 0, 5, 32, PAL.doorFrame);
  rect(dcctx, 27, 0, 5, 32, PAL.doorFrame);
  rect(dcctx, 0, 0, 32, 3, PAL.doorFrame);
  rect(dcctx, 0, 29, 32, 3, PAL.doorFrame);
  // Frame highlight
  rect(dcctx, 1, 0, 2, 32, PAL.doorFrameLight);
  rect(dcctx, 28, 0, 2, 32, PAL.doorFrameLight);
  // Iron bars
  for (let x = 7; x <= 25; x += 3) {
    rect(dcctx, x, 3, 2, 26, PAL.doorMetal);
    rect(dcctx, x, 3, 1, 26, PAL.doorMetalLight);
    px(dcctx, x, 3, PAL.doorMetalDark);
    px(dcctx, x, 28, PAL.doorMetalDark);
  }
  // Horizontal bars
  rect(dcctx, 5, 10, 22, 2, PAL.doorMetal);
  rect(dcctx, 5, 10, 22, 1, PAL.doorMetalLight);
  rect(dcctx, 5, 20, 22, 2, PAL.doorMetal);
  rect(dcctx, 5, 20, 22, 1, PAL.doorMetalLight);
  // Lock
  rect(dcctx, 14, 14, 5, 5, PAL.red);
  rect(dcctx, 15, 15, 3, 3, PAL.darkRed);
  px(dcctx, 16, 16, '#ffcc00'); // keyhole
  saveCanvas(dClosed, TILE_DIR, 'door-closed.png');
}

// ─── Effect Sprites (larger) ────────────────────────────

function generateEffectSprites() {
  console.log('Effect sprites:');

  // Bite — 48x32 jaw snap
  const bite = createCanvas(48, 32);
  const bitCtx = bite.getContext('2d');
  // Upper jaw
  ellipse(bitCtx, 24, 6, 18, 6, '#ffffffb0');
  // Upper teeth
  for (let t = 0; t < 5; t++) {
    const tx = 8 + t * 8;
    rect(bitCtx, tx, 10, 3, 5, '#ffffff');
    px(bitCtx, tx + 1, 14, '#dddddd');
  }
  // Lower jaw
  ellipse(bitCtx, 24, 26, 18, 6, '#ffffffb0');
  // Lower teeth
  for (let t = 0; t < 5; t++) {
    const tx = 8 + t * 8;
    rect(bitCtx, tx, 18, 3, 4, '#ffffff');
    px(bitCtx, tx + 1, 18, '#dddddd');
  }
  // Red flash between jaws
  ellipse(bitCtx, 24, 16, 12, 4, '#ff440050');
  saveCanvas(bite, SPRITE_DIR, 'hitbox-bite.png');

  // Claw — 48x40 triple slash
  const claw = createCanvas(48, 40);
  const clCtx = claw.getContext('2d');
  for (let i = 0; i < 3; i++) {
    const sx = 6 + i * 14;
    for (let j = 0; j < 36; j++) {
      const cx = sx + Math.floor(j * 0.3);
      const alpha = Math.max(0, 220 - j * 4);
      clCtx.fillStyle = `rgba(255, 255, 255, ${alpha / 255})`;
      clCtx.fillRect(cx, 2 + j, 3, 1);
      clCtx.fillStyle = `rgba(255, 200, 100, ${alpha / 500})`;
      clCtx.fillRect(cx + 1, 2 + j, 2, 1);
    }
  }
  saveCanvas(claw, SPRITE_DIR, 'hitbox-claw.png');

  // Pounce — 64x64 impact ring
  const pounce = createCanvas(64, 64);
  const pnCtx = pounce.getContext('2d');
  const pcx = 32, pcy = 32;
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const dist = Math.sqrt((x - pcx) ** 2 + (y - pcy) ** 2);
      if (dist >= 20 && dist <= 30) {
        const alpha = Math.floor(((30 - dist) / 10) * 200);
        pnCtx.fillStyle = `rgba(255, 165, 0, ${alpha / 255})`;
        pnCtx.fillRect(x, y, 1, 1);
      }
      if (dist < 10) {
        const alpha = Math.floor(((10 - dist) / 10) * 100);
        pnCtx.fillStyle = `rgba(255, 200, 50, ${alpha / 255})`;
        pnCtx.fillRect(x, y, 1, 1);
      }
    }
  }
  // Radial lines
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
    for (let r = 24; r < 30; r++) {
      const rx = Math.floor(pcx + Math.cos(a) * r);
      const ry = Math.floor(pcy + Math.sin(a) * r);
      pnCtx.fillStyle = 'rgba(255, 220, 100, 0.3)';
      pnCtx.fillRect(rx, ry, 1, 1);
    }
  }
  saveCanvas(pounce, SPRITE_DIR, 'hitbox-pounce.png');

  // Roar — 200x200 shockwave
  const roar = createCanvas(200, 200);
  const rrCtx = roar.getContext('2d');
  const rcx = 100, rcy = 100;
  for (let y = 0; y < 200; y++) {
    for (let x = 0; x < 200; x++) {
      const dist = Math.sqrt((x - rcx) ** 2 + (y - rcy) ** 2);
      // Outer ring
      if (dist >= 82 && dist <= 98) {
        const alpha = Math.floor(((98 - dist) / 16) * 150);
        rrCtx.fillStyle = `rgba(255, 255, 0, ${alpha / 255})`;
        rrCtx.fillRect(x, y, 1, 1);
      }
      // Inner ring
      if (dist >= 40 && dist <= 50) {
        const alpha = Math.floor(((50 - dist) / 10) * 60);
        rrCtx.fillStyle = `rgba(255, 200, 0, ${alpha / 255})`;
        rrCtx.fillRect(x, y, 1, 1);
      }
    }
  }
  saveCanvas(roar, SPRITE_DIR, 'hitbox-roar.png');

  // Projectile net — 24x24
  const net = createCanvas(24, 24);
  const netCtx = net.getContext('2d');
  ellipse(netCtx, 12, 12, 10, 10, '#c0c0c020');
  // Net grid
  for (let i = 2; i < 22; i += 3) {
    netCtx.fillStyle = '#c0c0c0c0';
    netCtx.fillRect(i, 2, 1, 20);
    netCtx.fillRect(2, i, 20, 1);
  }
  // Round edge
  ellipseOutline(netCtx, 12, 12, 10, 10, '#808080', 1);
  saveCanvas(net, SPRITE_DIR, 'projectile-net.png');
}

// ─── Pickup Sprites (24x24) ────────────────────────────

function generatePickupSprites() {
  console.log('Pickup sprites:');

  // Meat — 24x24 steak
  const meat = createCanvas(24, 24);
  const mctx = meat.getContext('2d');
  // Steak body
  ellipse(mctx, 12, 13, 9, 7, '#dc143c');
  ellipseOutline(mctx, 12, 13, 9, 7, '#600010', 1);
  // Fat layer on top
  ellipse(mctx, 12, 9, 7, 3, '#f0a0a0');
  ellipse(mctx, 12, 9, 5, 2, '#f8c8c8');
  // Marbling
  px(mctx, 9, 12, '#f0a0a0'); px(mctx, 14, 14, '#f0a0a0');
  px(mctx, 11, 16, '#f0a0a0'); px(mctx, 8, 14, '#e89898');
  // Bone
  rect(mctx, 17, 4, 4, 3, '#f0f0e0');
  rect(mctx, 18, 3, 2, 1, '#f0f0e0');
  ellipse(mctx, 19, 3, 2, 1, '#e8e0d0');
  saveCanvas(meat, SPRITE_DIR, 'pickup-meat.png');

  // Catnip — 24x24 leaf sprig
  const catnip = createCanvas(24, 24);
  const cctx = catnip.getContext('2d');
  // Stem
  rect(cctx, 11, 14, 2, 8, '#228822');
  px(cctx, 11, 22, '#116611');
  // Main leaf
  ellipse(cctx, 12, 10, 7, 6, '#00cc44');
  ellipse(cctx, 11, 8, 5, 4, '#40ff80');
  ellipse(cctx, 10, 7, 3, 2, '#80ffa0');
  // Leaf vein
  for (let v = 5; v <= 15; v++) px(cctx, 12, v, '#228822');
  // Side veins
  px(cctx, 9, 8, '#228822'); px(cctx, 10, 9, '#228822');
  px(cctx, 14, 8, '#228822'); px(cctx, 13, 9, '#228822');
  px(cctx, 8, 11, '#228822'); px(cctx, 15, 11, '#228822');
  // Small leaf
  ellipse(cctx, 8, 13, 3, 2, '#00cc44');
  // Sparkle
  px(cctx, 7, 5, '#ffffff'); px(cctx, 16, 7, '#ffffffa0');
  saveCanvas(catnip, SPRITE_DIR, 'pickup-catnip.png');

  // Adrenaline — 24x24 syringe
  const adr = createCanvas(24, 24);
  const actx = adr.getContext('2d');
  // Syringe body
  rect(actx, 9, 4, 6, 14, '#c0c0d0');
  rect(actx, 10, 4, 4, 14, '#d8d8e8');
  // Plunger top
  rect(actx, 10, 2, 4, 3, '#808090');
  rect(actx, 11, 1, 2, 2, '#606070');
  // Needle
  rect(actx, 11, 18, 2, 5, '#c0c0c0');
  px(actx, 12, 23, '#e0e0e0');
  // Liquid inside (yellow/green adrenaline)
  rect(actx, 10, 8, 4, 8, '#ccff00');
  rect(actx, 11, 8, 2, 8, '#eeff40');
  // Markings
  for (let m = 6; m < 16; m += 2) {
    px(actx, 9, m, '#808080');
    px(actx, 15, m, '#808080');
  }
  // Glow
  ellipse(actx, 12, 12, 8, 10, '#ccff0015');
  saveCanvas(adr, SPRITE_DIR, 'pickup-adrenaline.png');
}

// ─── UI Sprites (same sizes) ────────────────────────────

function generateUISprites() {
  console.log('UI sprites:');

  // Health bar background
  const hpBg = createCanvas(200, 16);
  const hpBgCtx = hpBg.getContext('2d');
  rect(hpBgCtx, 0, 0, 200, 16, '#222222');
  rect(hpBgCtx, 0, 0, 200, 1, '#444444');
  rect(hpBgCtx, 0, 15, 200, 1, '#111111');
  rect(hpBgCtx, 0, 0, 1, 16, '#444444');
  rect(hpBgCtx, 199, 0, 1, 16, '#111111');
  // Inner shadow
  rect(hpBgCtx, 1, 1, 198, 1, '#333333');
  saveCanvas(hpBg, SPRITE_DIR, 'ui-healthbar-bg.png');

  // Health bar fill
  const hpFill = createCanvas(196, 12);
  const hpFCtx = hpFill.getContext('2d');
  rect(hpFCtx, 0, 0, 196, 12, '#cc0000');
  rect(hpFCtx, 0, 0, 196, 3, '#ff2020');
  rect(hpFCtx, 0, 3, 196, 2, '#dd1010');
  rect(hpFCtx, 0, 10, 196, 2, '#880000');
  saveCanvas(hpFill, SPRITE_DIR, 'ui-healthbar-fill.png');

  // Ability frame
  const abFrame = createCanvas(40, 40);
  const abCtx = abFrame.getContext('2d');
  rect(abCtx, 0, 0, 40, 40, '#333344');
  rect(abCtx, 2, 2, 36, 36, '#444466');
  // Beveled border
  abCtx.fillStyle = '#555577';
  abCtx.fillRect(0, 0, 40, 2); abCtx.fillRect(0, 0, 2, 40);
  abCtx.fillStyle = '#222233';
  abCtx.fillRect(0, 38, 40, 2); abCtx.fillRect(38, 0, 2, 40);
  // Corner dots
  px(abCtx, 2, 2, '#666688'); px(abCtx, 37, 2, '#666688');
  px(abCtx, 2, 37, '#666688'); px(abCtx, 37, 37, '#666688');
  saveCanvas(abFrame, SPRITE_DIR, 'ui-ability-frame.png');

  // Minimap rooms
  const mmDefs = {
    'ui-minimap-room': '#555566',
    'ui-minimap-current': '#ffa500',
    'ui-minimap-boss': '#ff3333',
    'ui-minimap-treasure': '#ffd700',
    'ui-minimap-rest': '#33ff66',
  };
  for (const [name, color] of Object.entries(mmDefs)) {
    const mm = createCanvas(12, 12);
    const mmCtx = mm.getContext('2d');
    rect(mmCtx, 0, 0, 12, 12, color);
    // Border
    mmCtx.fillStyle = '#000000';
    mmCtx.fillRect(0, 0, 12, 1); mmCtx.fillRect(0, 11, 12, 1);
    mmCtx.fillRect(0, 0, 1, 12); mmCtx.fillRect(11, 0, 1, 12);
    // Inner highlight
    mmCtx.fillStyle = '#ffffff30';
    mmCtx.fillRect(2, 2, 4, 2);
    saveCanvas(mm, SPRITE_DIR, `${name}.png`);
  }
}

// ─── Main ───────────────────────────────────────────────

console.log('=== Solo Tiger Sprite Generator v2 (64x64 chars) ===\n');

generateTigerSprites();
generateEnemySprites();
generateSecurityGuardSprites();
generateVetSprites();
generateAnimalControlSprites();
generateSWATSprites();
generateTileSprites();
generateZoneTiles();
generateDoorSprites();
generateEffectSprites();
generatePickupSprites();
generateUISprites();

console.log('\n✓ All sprites generated!');
