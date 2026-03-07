#!/usr/bin/env node
/**
 * Pixel Art Sprite Generator for Solo Tiger
 * Generates all game sprites as PNG files using node-canvas.
 * Run: node scripts/generate-sprites.js
 */

const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

const SPRITE_DIR = path.join(__dirname, '..', 'public', 'assets', 'sprites');
const TILE_DIR = path.join(__dirname, '..', 'public', 'assets', 'tilesets');

// Ensure directories exist
fs.mkdirSync(SPRITE_DIR, { recursive: true });
fs.mkdirSync(TILE_DIR, { recursive: true });

// ─── Utility ────────────────────────────────────────────

function saveCanvas(canvas, dir, filename) {
  const buf = canvas.toBuffer('image/png');
  fs.writeFileSync(path.join(dir, filename), buf);
  console.log(`  ✓ ${filename}`);
}

/** Draw a single pixel (actually a 1x1 rect at integer coords) */
function px(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 1, 1);
}

/** Fill a rectangle of pixels */
function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** Draw a pixel art outline around a filled shape */
function outlineRect(ctx, x, y, w, h, fillColor, outlineColor) {
  rect(ctx, x, y, w, h, fillColor);
  ctx.fillStyle = outlineColor;
  // top & bottom
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  // left & right
  ctx.fillRect(x, y, 1, h);
  ctx.fillRect(x + w - 1, y, 1, h);
}

/** Create a spritesheet canvas with multiple frames side by side */
function createSheet(frameW, frameH, numFrames) {
  return createCanvas(frameW * numFrames, frameH);
}

// ─── Color Palettes ─────────────────────────────────────

const PAL = {
  // Tiger
  tigerOrange:   '#e87800',
  tigerDark:     '#b85e00',
  tigerStripe:   '#1a1a1a',
  tigerBelly:    '#f0c878',
  tigerNose:     '#ff6080',
  tigerEye:      '#40ff40',
  tigerEyeDark:  '#208020',
  tigerOutline:  '#301800',

  // Zookeeper
  zooGreen:      '#3a8a3a',
  zooGreenDark:  '#286028',
  zooShirt:      '#4aaa4a',
  zooSkin:       '#e8b878',
  zooSkinDark:   '#c89858',
  zooHat:        '#888850',
  zooPants:      '#506050',
  zooOutline:    '#182018',

  // Senior zookeeper
  seniorRed:     '#aa3030',
  seniorRedDark: '#802020',
  seniorVest:    '#cc4040',

  // Tiles
  grass1:        '#4a8c3f',
  grass2:        '#3a7c2f',
  grassLight:    '#5a9c4f',
  dirt1:         '#8b7355',
  dirt2:         '#7b6345',
  dirtLight:     '#9b8365',
  fenceMain:     '#8b6535',
  fenceDark:     '#6b4525',
  fenceNail:     '#c0c0c0',
  rockMain:      '#808080',
  rockLight:     '#a0a0a0',
  rockDark:      '#606060',
  rockShadow:    '#505050',
  treeTrunk:     '#6b4525',
  treeTrunkDark: '#4b2515',
  treeLeaf:      '#2d7a27',
  treeLeafDark:  '#1d5a17',
  treeLeafLight: '#4d9a47',
  bushMain:      '#3a7a32',
  bushLight:     '#5a9a52',
  bushDark:      '#1a5a12',
  waterMain:     '#4169e1',
  waterLight:    '#5189ff',
  waterDark:     '#3159c1',
  waterFoam:     '#a0c0ff',

  // Doors
  doorWood:      '#a07030',
  doorWoodDark:  '#705020',
  doorMetal:     '#808890',
  doorMetalDark: '#606870',
  doorOpen:      '#405030',
  doorGlow:      '#daa520',

  // UI
  white:         '#ffffff',
  black:         '#000000',
  red:           '#ff0000',
  darkRed:       '#cc0000',
  yellow:        '#ffd700',
  blue:          '#4488ff',
};

// ─── Tiger Sprites ──────────────────────────────────────

function drawTigerBase(ctx, ox, oy) {
  // Body (top-down view — oval-ish tiger shape)
  const o = PAL.tigerOutline;
  const m = PAL.tigerOrange;
  const d = PAL.tigerDark;
  const s = PAL.tigerStripe;
  const b = PAL.tigerBelly;
  const n = PAL.tigerNose;
  const e = PAL.tigerEye;

  // 16x16 tiger design centered in 32x32 (offset by 8,8)
  const bx = ox + 8;
  const by = oy + 6;

  // Ears (top)
  px(ctx, bx + 3, by, o);
  px(ctx, bx + 4, by, m);
  px(ctx, bx + 5, by, o);
  px(ctx, bx + 10, by, o);
  px(ctx, bx + 11, by, m);
  px(ctx, bx + 12, by, o);

  // Head row 1
  px(ctx, bx + 2, by + 1, o);
  px(ctx, bx + 3, by + 1, m);
  px(ctx, bx + 4, by + 1, b);
  px(ctx, bx + 5, by + 1, m);
  px(ctx, bx + 6, by + 1, o);
  px(ctx, bx + 9, by + 1, o);
  px(ctx, bx + 10, by + 1, m);
  px(ctx, bx + 11, by + 1, b);
  px(ctx, bx + 12, by + 1, m);
  px(ctx, bx + 13, by + 1, o);

  // Head row 2 (eyes)
  px(ctx, bx + 1, by + 2, o);
  rect(ctx, bx + 2, by + 2, 3, 1, m);
  px(ctx, bx + 5, by + 2, e);
  px(ctx, bx + 6, by + 2, m);
  px(ctx, bx + 7, by + 2, s);
  px(ctx, bx + 8, by + 2, s);
  px(ctx, bx + 9, by + 2, m);
  px(ctx, bx + 10, by + 2, e);
  rect(ctx, bx + 11, by + 2, 3, 1, m);
  px(ctx, bx + 14, by + 2, o);

  // Head row 3 (nose/mouth)
  px(ctx, bx + 1, by + 3, o);
  rect(ctx, bx + 2, by + 3, 2, 1, m);
  px(ctx, bx + 4, by + 3, s);
  px(ctx, bx + 5, by + 3, m);
  px(ctx, bx + 6, by + 3, b);
  px(ctx, bx + 7, by + 3, n);
  px(ctx, bx + 8, by + 3, n);
  px(ctx, bx + 9, by + 3, b);
  px(ctx, bx + 10, by + 3, m);
  px(ctx, bx + 11, by + 3, s);
  rect(ctx, bx + 12, by + 3, 2, 1, m);
  px(ctx, bx + 14, by + 3, o);

  // Neck row
  px(ctx, bx + 2, by + 4, o);
  px(ctx, bx + 3, by + 4, m);
  px(ctx, bx + 4, by + 4, s);
  rect(ctx, bx + 5, by + 4, 2, 1, m);
  rect(ctx, bx + 7, by + 4, 2, 1, b);
  rect(ctx, bx + 9, by + 4, 2, 1, m);
  px(ctx, bx + 11, by + 4, s);
  px(ctx, bx + 12, by + 4, m);
  px(ctx, bx + 13, by + 4, o);

  // Body rows (wider)
  for (let r = 5; r <= 13; r++) {
    const bodyW = r <= 6 ? 14 : r <= 11 ? 16 : 14;
    const startX = bx + (16 - bodyW) / 2;

    px(ctx, startX, by + r, o);
    px(ctx, startX + bodyW - 1, by + r, o);

    // Fill body
    for (let c = 1; c < bodyW - 1; c++) {
      const absC = c + startX;
      // Belly stripe down the middle
      if (c >= bodyW / 2 - 2 && c <= bodyW / 2 + 1) {
        px(ctx, absC, by + r, b);
      }
      // Tiger stripes
      else if ((r + c) % 4 === 0 || (r === 7 && (c === 2 || c === bodyW - 3)) ||
               (r === 9 && (c === 3 || c === bodyW - 4)) ||
               (r === 11 && (c === 2 || c === bodyW - 3))) {
        px(ctx, absC, by + r, s);
      } else {
        px(ctx, absC, by + r, (r + c) % 3 === 0 ? d : m);
      }
    }
  }

  // Legs (4 short stumps at bottom for top-down)
  // Front left
  rect(ctx, bx + 3, by + 14, 2, 3, m);
  px(ctx, bx + 2, by + 14, o); px(ctx, bx + 5, by + 14, o);
  px(ctx, bx + 2, by + 15, o); px(ctx, bx + 5, by + 15, o);
  px(ctx, bx + 3, by + 16, o); px(ctx, bx + 4, by + 16, o);

  // Front right
  rect(ctx, bx + 10, by + 14, 2, 3, m);
  px(ctx, bx + 9, by + 14, o); px(ctx, bx + 12, by + 14, o);
  px(ctx, bx + 9, by + 15, o); px(ctx, bx + 12, by + 15, o);
  px(ctx, bx + 10, by + 16, o); px(ctx, bx + 11, by + 16, o);

  // Tail (curving right from top of body)
  px(ctx, bx + 14, by + 5, o);
  px(ctx, bx + 15, by + 5, m);
  px(ctx, bx + 15, by + 4, o);
  px(ctx, bx + 16, by + 4, m);
  px(ctx, bx + 16, by + 3, o);
  px(ctx, bx + 17, by + 3, s);
  px(ctx, bx + 17, by + 2, o);
}

function generateTigerSprites() {
  console.log('Tiger sprites:');

  // Single idle frame
  const idle = createCanvas(32, 32);
  const ictx = idle.getContext('2d');
  drawTigerBase(ictx, 0, 0);
  saveCanvas(idle, SPRITE_DIR, 'tiger.png');

  // Walk spritesheet (4 frames)
  const walk = createSheet(32, 32, 4);
  const wctx = walk.getContext('2d');
  for (let f = 0; f < 4; f++) {
    const ox = f * 32;
    // Slight y-offset for bounce
    const bounce = f % 2 === 0 ? 0 : -1;
    drawTigerBase(wctx, ox, bounce);
    // Alternate leg positions for walk cycle
    if (f === 1 || f === 3) {
      // Shift legs slightly
      rect(wctx, ox + 8 + 3, 6 + 14 + bounce, 2, 1, f === 1 ? PAL.tigerDark : PAL.tigerOrange);
      rect(wctx, ox + 8 + 10, 6 + 14 + bounce, 2, 1, f === 3 ? PAL.tigerDark : PAL.tigerOrange);
    }
  }
  saveCanvas(walk, SPRITE_DIR, 'tiger-walk.png');

  // Attack frame (mouth open / lunging forward)
  const atk = createCanvas(32, 32);
  const actx = atk.getContext('2d');
  drawTigerBase(actx, 0, -2); // shifted up for lunge
  // Add open mouth effect
  rect(actx, 8 + 6, 4 + 3, 4, 2, PAL.tigerNose);
  px(actx, 8 + 6, 4 + 5, PAL.white);
  px(actx, 8 + 9, 4 + 5, PAL.white);
  saveCanvas(atk, SPRITE_DIR, 'tiger-attack.png');

  // Pounce frame (stretched body)
  const pounce = createCanvas(32, 32);
  const pctx = pounce.getContext('2d');
  // Elongated body for pounce
  drawTigerBase(pctx, 0, -3);
  // Motion lines
  pctx.fillStyle = '#ffffff40';
  rect(pctx, 2, 18, 8, 1, '#ffffff80');
  rect(pctx, 4, 22, 6, 1, '#ffffff60');
  rect(pctx, 1, 14, 5, 1, '#ffffff40');
  saveCanvas(pounce, SPRITE_DIR, 'tiger-pounce.png');
}

// ─── Enemy Sprites ──────────────────────────────────────

function drawZookeeperBase(ctx, ox, oy, issenior) {
  const o = PAL.zooOutline;
  const shirt = issenior ? PAL.seniorVest : PAL.zooShirt;
  const shirtDk = issenior ? PAL.seniorRedDark : PAL.zooGreenDark;
  const skin = PAL.zooSkin;
  const skinDk = PAL.zooSkinDark;
  const hat = issenior ? PAL.seniorRed : PAL.zooHat;
  const pants = PAL.zooPants;

  const bx = ox + 8;
  const by = oy + 4;

  // Hat
  rect(ctx, bx + 3, by, 8, 2, hat);
  px(ctx, bx + 2, by, o); px(ctx, bx + 11, by, o);
  px(ctx, bx + 2, by + 1, o); px(ctx, bx + 11, by + 1, o);
  // Hat brim
  rect(ctx, bx + 1, by + 2, 12, 1, hat);
  px(ctx, bx, by + 2, o); px(ctx, bx + 13, by + 2, o);

  // Head (face)
  px(ctx, bx + 2, by + 3, o);
  rect(ctx, bx + 3, by + 3, 8, 1, skin);
  px(ctx, bx + 11, by + 3, o);
  // Eyes
  px(ctx, bx + 2, by + 4, o);
  px(ctx, bx + 3, by + 4, skin);
  px(ctx, bx + 4, by + 4, skin);
  px(ctx, bx + 5, by + 4, o); // left eye
  px(ctx, bx + 6, by + 4, skinDk);
  px(ctx, bx + 7, by + 4, skinDk);
  px(ctx, bx + 8, by + 4, o); // right eye
  px(ctx, bx + 9, by + 4, skin);
  px(ctx, bx + 10, by + 4, skin);
  px(ctx, bx + 11, by + 4, o);

  // Chin
  px(ctx, bx + 3, by + 5, o);
  rect(ctx, bx + 4, by + 5, 6, 1, skinDk);
  px(ctx, bx + 10, by + 5, o);

  // Body / shirt
  for (let r = 6; r <= 12; r++) {
    const w = r <= 7 ? 10 : r <= 10 ? 12 : 10;
    const sx = bx + (14 - w) / 2;
    px(ctx, sx, by + r, o);
    px(ctx, sx + w - 1, by + r, o);
    for (let c = 1; c < w - 1; c++) {
      if (r <= 10) {
        // Shirt
        px(ctx, sx + c, by + r, (c === Math.floor(w / 2)) ? shirtDk : shirt);
      } else {
        // Pants
        px(ctx, sx + c, by + r, pants);
      }
    }
    // Button line down center of shirt
    if (r >= 7 && r <= 10) {
      px(ctx, bx + 7, by + r, o);
    }
  }

  // Senior badge
  if (issenior) {
    px(ctx, bx + 4, by + 7, PAL.yellow);
    px(ctx, bx + 5, by + 7, PAL.yellow);
    px(ctx, bx + 4, by + 8, PAL.yellow);
  }

  // Arms
  rect(ctx, bx + 1, by + 7, 2, 4, shirt);
  px(ctx, bx, by + 7, o); px(ctx, bx, by + 10, o);
  px(ctx, bx + 1, by + 11, skinDk);
  rect(ctx, bx + 11, by + 7, 2, 4, shirt);
  px(ctx, bx + 13, by + 7, o); px(ctx, bx + 13, by + 10, o);
  px(ctx, bx + 12, by + 11, skinDk);

  // Legs
  rect(ctx, bx + 4, by + 13, 2, 4, pants);
  px(ctx, bx + 3, by + 13, o); px(ctx, bx + 6, by + 13, o);
  px(ctx, bx + 4, by + 17, o); px(ctx, bx + 5, by + 17, o);
  rect(ctx, bx + 8, by + 13, 2, 4, pants);
  px(ctx, bx + 7, by + 13, o); px(ctx, bx + 10, by + 13, o);
  px(ctx, bx + 8, by + 17, o); px(ctx, bx + 9, by + 17, o);

  // Boots
  rect(ctx, bx + 3, by + 16, 4, 2, '#3a2a1a');
  rect(ctx, bx + 7, by + 16, 4, 2, '#3a2a1a');
}

function generateEnemySprites() {
  console.log('Enemy sprites:');

  // Zookeeper
  const zk = createCanvas(32, 32);
  drawZookeeperBase(zk.getContext('2d'), 0, 0, false);
  saveCanvas(zk, SPRITE_DIR, 'zookeeper.png');

  // Zookeeper walk (4 frames)
  const zkWalk = createSheet(32, 32, 4);
  const zkwCtx = zkWalk.getContext('2d');
  for (let f = 0; f < 4; f++) {
    const bounce = f % 2 === 0 ? 0 : -1;
    drawZookeeperBase(zkwCtx, f * 32, bounce, false);
  }
  saveCanvas(zkWalk, SPRITE_DIR, 'zookeeper-walk.png');

  // Senior zookeeper
  const szk = createCanvas(32, 32);
  drawZookeeperBase(szk.getContext('2d'), 0, 0, true);
  saveCanvas(szk, SPRITE_DIR, 'senior-zookeeper.png');

  // Senior walk (4 frames)
  const szkWalk = createSheet(32, 32, 4);
  const szkwCtx = szkWalk.getContext('2d');
  for (let f = 0; f < 4; f++) {
    const bounce = f % 2 === 0 ? 0 : -1;
    drawZookeeperBase(szkwCtx, f * 32, bounce, true);
  }
  saveCanvas(szkWalk, SPRITE_DIR, 'senior-zookeeper-walk.png');
}

// ─── Tile Sprites ───────────────────────────────────────

function generateTileSprites() {
  console.log('Tile sprites:');

  // Grass floor
  const grass = createCanvas(32, 32);
  const gctx = grass.getContext('2d');
  rect(gctx, 0, 0, 32, 32, PAL.grass1);
  // Add texture variation
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const noise = Math.sin(x * 0.8) * Math.cos(y * 0.6) * 0.5;
      if (noise > 0.3) px(gctx, x, y, PAL.grass2);
      else if (noise < -0.3) px(gctx, x, y, PAL.grassLight);
    }
  }
  // Scattered grass blades
  px(gctx, 5, 8, PAL.grassLight); px(gctx, 6, 7, PAL.grassLight);
  px(gctx, 18, 22, PAL.grassLight); px(gctx, 19, 21, PAL.grassLight);
  px(gctx, 25, 5, PAL.grass2); px(gctx, 12, 28, PAL.grass2);
  saveCanvas(grass, TILE_DIR, 'floor-grass.png');

  // Dirt floor
  const dirt = createCanvas(32, 32);
  const dctx = dirt.getContext('2d');
  rect(dctx, 0, 0, 32, 32, PAL.dirt1);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const noise = Math.sin(x * 1.2 + y * 0.7) * 0.5;
      if (noise > 0.2) px(dctx, x, y, PAL.dirt2);
      else if (noise < -0.2) px(dctx, x, y, PAL.dirtLight);
    }
  }
  // Small pebbles
  px(dctx, 8, 14, PAL.rockMain); px(dctx, 22, 7, PAL.rockMain);
  px(dctx, 15, 26, PAL.rockDark);
  saveCanvas(dirt, TILE_DIR, 'floor-dirt.png');

  // Wall / Fence
  const fence = createCanvas(32, 32);
  const fctx = fence.getContext('2d');
  rect(fctx, 0, 0, 32, 32, PAL.fenceMain);
  // Horizontal planks
  for (let y = 0; y < 32; y += 8) {
    rect(fctx, 0, y, 32, 1, PAL.fenceDark);
    rect(fctx, 0, y + 7, 32, 1, PAL.fenceDark);
  }
  // Vertical posts
  rect(fctx, 0, 0, 3, 32, PAL.fenceDark);
  rect(fctx, 29, 0, 3, 32, PAL.fenceDark);
  rect(fctx, 14, 0, 4, 32, PAL.fenceDark);
  // Nails
  px(fctx, 2, 4, PAL.fenceNail); px(fctx, 16, 4, PAL.fenceNail); px(fctx, 30, 4, PAL.fenceNail);
  px(fctx, 2, 12, PAL.fenceNail); px(fctx, 16, 12, PAL.fenceNail); px(fctx, 30, 12, PAL.fenceNail);
  px(fctx, 2, 20, PAL.fenceNail); px(fctx, 16, 20, PAL.fenceNail); px(fctx, 30, 20, PAL.fenceNail);
  px(fctx, 2, 28, PAL.fenceNail); px(fctx, 16, 28, PAL.fenceNail); px(fctx, 30, 28, PAL.fenceNail);
  saveCanvas(fence, TILE_DIR, 'wall-fence.png');

  // Rock wall
  const rockWall = createCanvas(32, 32);
  const rwctx = rockWall.getContext('2d');
  rect(rwctx, 0, 0, 32, 32, PAL.rockMain);
  // Stone pattern
  rect(rwctx, 0, 0, 15, 10, PAL.rockLight);
  rect(rwctx, 16, 0, 16, 10, PAL.rockDark);
  rect(rwctx, 0, 11, 10, 10, PAL.rockDark);
  rect(rwctx, 11, 11, 10, 10, PAL.rockLight);
  rect(rwctx, 22, 11, 10, 10, PAL.rockMain);
  rect(rwctx, 0, 22, 16, 10, PAL.rockMain);
  rect(rwctx, 17, 22, 15, 10, PAL.rockLight);
  // Mortar lines
  rwctx.fillStyle = PAL.rockShadow;
  rwctx.fillRect(0, 10, 32, 1);
  rwctx.fillRect(0, 21, 32, 1);
  rwctx.fillRect(15, 0, 1, 10);
  rwctx.fillRect(10, 11, 1, 10);
  rwctx.fillRect(21, 11, 1, 10);
  rwctx.fillRect(16, 22, 1, 10);
  saveCanvas(rockWall, TILE_DIR, 'wall-rock.png');

  // Rock obstacle
  const rock = createCanvas(32, 32);
  const rctx = rock.getContext('2d');
  // Draw rock with shading on transparent-ish background
  // Floor underneath
  rect(rctx, 0, 0, 32, 32, PAL.grass1);
  // Shadow
  rctx.fillStyle = '#00000040';
  rctx.fillRect(6, 16, 22, 10);
  // Rock body
  rctx.fillStyle = PAL.rockMain;
  rctx.fillRect(4, 6, 24, 18);
  rctx.fillRect(6, 4, 20, 22);
  rctx.fillRect(8, 3, 16, 24);
  // Highlight
  rctx.fillStyle = PAL.rockLight;
  rctx.fillRect(8, 5, 12, 6);
  rctx.fillRect(6, 7, 8, 4);
  // Dark side
  rctx.fillStyle = PAL.rockDark;
  rctx.fillRect(16, 14, 10, 8);
  rctx.fillRect(12, 18, 14, 6);
  // Outline
  rctx.fillStyle = PAL.rockShadow;
  rctx.fillRect(4, 6, 1, 18); rctx.fillRect(27, 6, 1, 18);
  rctx.fillRect(6, 4, 1, 2); rctx.fillRect(25, 4, 1, 2);
  rctx.fillRect(8, 3, 16, 1);
  rctx.fillRect(8, 26, 16, 1);
  saveCanvas(rock, TILE_DIR, 'obstacle-rock.png');

  // Tree (top-down — canopy with trunk visible)
  const tree = createCanvas(32, 32);
  const tctx = tree.getContext('2d');
  rect(tctx, 0, 0, 32, 32, PAL.grass1);
  // Shadow
  tctx.fillStyle = '#00000030';
  tctx.fillRect(4, 8, 26, 22);
  // Trunk (peek through)
  rect(tctx, 13, 20, 6, 10, PAL.treeTrunk);
  rect(tctx, 14, 22, 4, 8, PAL.treeTrunkDark);
  // Canopy (large circle-ish)
  const leafCx = 16, leafCy = 14;
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const dx = x - leafCx, dy = y - leafCy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 13) {
        if (dist < 6) {
          px(tctx, x, y, PAL.treeLeafLight);
        } else if (dist < 10) {
          px(tctx, x, y, PAL.treeLeaf);
        } else {
          px(tctx, x, y, PAL.treeLeafDark);
        }
      }
    }
  }
  // Leaf detail
  px(tctx, 10, 10, PAL.treeLeafLight); px(tctx, 20, 8, PAL.treeLeafLight);
  px(tctx, 14, 6, PAL.treeLeafLight); px(tctx, 22, 14, PAL.treeLeafDark);
  saveCanvas(tree, TILE_DIR, 'obstacle-tree.png');

  // Bush
  const bush = createCanvas(32, 32);
  const bctx = bush.getContext('2d');
  rect(bctx, 0, 0, 32, 32, PAL.grass1);
  // Shadow
  bctx.fillStyle = '#00000020';
  bctx.fillRect(4, 18, 24, 8);
  // Bush shape (rounded rectangle)
  const bcx = 16, bcy = 16;
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const dx = x - bcx, dy = (y - bcy) * 1.5;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 12) {
        if (dist < 5) {
          px(bctx, x, y, PAL.bushLight);
        } else if (dist < 9) {
          px(bctx, x, y, PAL.bushMain);
        } else {
          px(bctx, x, y, PAL.bushDark);
        }
      }
    }
  }
  // Berry dots
  px(bctx, 10, 14, '#ff4444'); px(bctx, 20, 12, '#ff4444');
  px(bctx, 14, 18, '#ff6666'); px(bctx, 22, 16, '#ff4444');
  saveCanvas(bush, TILE_DIR, 'obstacle-bush.png');

  // Water
  const water = createCanvas(32, 32);
  const wctx = water.getContext('2d');
  rect(wctx, 0, 0, 32, 32, PAL.waterMain);
  // Ripple pattern
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const wave = Math.sin(x * 0.4 + y * 0.2) * 0.5 + Math.sin(x * 0.2 - y * 0.3) * 0.3;
      if (wave > 0.4) px(wctx, x, y, PAL.waterLight);
      else if (wave < -0.3) px(wctx, x, y, PAL.waterDark);
    }
  }
  // Foam highlights
  px(wctx, 8, 6, PAL.waterFoam); px(wctx, 9, 6, PAL.waterFoam);
  px(wctx, 20, 18, PAL.waterFoam); px(wctx, 21, 18, PAL.waterFoam);
  px(wctx, 14, 26, PAL.waterFoam);
  saveCanvas(water, TILE_DIR, 'water.png');
}

// ─── Door Sprites ───────────────────────────────────────

function generateDoorSprites() {
  console.log('Door sprites:');

  // Open door (archway / passage)
  const doorOpen = createCanvas(32, 32);
  const doctx = doorOpen.getContext('2d');
  rect(doctx, 0, 0, 32, 32, PAL.doorOpen);
  // Floor/path through
  rect(doctx, 4, 4, 24, 24, PAL.dirt1);
  // Archway stones
  rect(doctx, 0, 0, 6, 32, PAL.rockMain);
  rect(doctx, 26, 0, 6, 32, PAL.rockMain);
  rect(doctx, 0, 0, 32, 4, PAL.rockMain);
  // Highlight on arch
  rect(doctx, 1, 1, 4, 30, PAL.rockLight);
  rect(doctx, 27, 1, 4, 30, PAL.rockLight);
  // Glow indicator
  rect(doctx, 6, 14, 20, 4, PAL.doorGlow + '40');
  saveCanvas(doorOpen, TILE_DIR, 'door-open.png');

  // Closed door (barred gate)
  const doorClosed = createCanvas(32, 32);
  const dcctx = doorClosed.getContext('2d');
  rect(dcctx, 0, 0, 32, 32, '#2a1a0a');
  // Frame
  rect(dcctx, 0, 0, 6, 32, PAL.rockDark);
  rect(dcctx, 26, 0, 6, 32, PAL.rockDark);
  rect(dcctx, 0, 0, 32, 4, PAL.rockDark);
  rect(dcctx, 0, 28, 32, 4, PAL.rockDark);
  // Bars
  for (let x = 8; x <= 24; x += 4) {
    rect(dcctx, x, 4, 2, 24, PAL.doorMetal);
    px(dcctx, x, 4, PAL.doorMetalDark);
    px(dcctx, x, 27, PAL.doorMetalDark);
  }
  // Horizontal bar
  rect(dcctx, 6, 14, 20, 2, PAL.doorMetal);
  // Lock
  rect(dcctx, 14, 13, 4, 4, PAL.red);
  px(dcctx, 15, 14, PAL.darkRed);
  saveCanvas(doorClosed, TILE_DIR, 'door-closed.png');
}

// ─── Hitbox / Effect Sprites ────────────────────────────

function generateEffectSprites() {
  console.log('Effect sprites:');

  // Bite hitbox — tooth/snap shape
  const bite = createCanvas(24, 16);
  const bitCtx = bite.getContext('2d');
  // Jaw shape
  bitCtx.fillStyle = '#ffffff';
  // Upper jaw
  rect(bitCtx, 2, 0, 20, 4, '#ffffffc0');
  // Teeth (top)
  px(bitCtx, 4, 4, '#ffffff'); px(bitCtx, 8, 5, '#ffffff');
  px(bitCtx, 12, 5, '#ffffff'); px(bitCtx, 16, 4, '#ffffff');
  px(bitCtx, 20, 4, '#ffffff');
  // Lower jaw
  rect(bitCtx, 2, 10, 20, 4, '#ffffffc0');
  // Teeth (bottom)
  px(bitCtx, 6, 9, '#ffffff'); px(bitCtx, 10, 9, '#ffffff');
  px(bitCtx, 14, 9, '#ffffff'); px(bitCtx, 18, 9, '#ffffff');
  // Red flash
  rect(bitCtx, 6, 5, 12, 4, '#ff440060');
  saveCanvas(bite, SPRITE_DIR, 'hitbox-bite.png');

  // Claw hitbox — slash marks
  const claw = createCanvas(32, 24);
  const clCtx = claw.getContext('2d');
  // Three claw slash lines
  for (let i = 0; i < 3; i++) {
    const sx = 4 + i * 8;
    for (let j = 0; j < 20; j++) {
      px(clCtx, sx + Math.floor(j * 0.3), 2 + j, '#ffffffd0');
      px(clCtx, sx + Math.floor(j * 0.3) + 1, 2 + j, '#ffffff80');
    }
  }
  saveCanvas(claw, SPRITE_DIR, 'hitbox-claw.png');

  // Pounce hitbox — impact ring
  const pounce = createCanvas(40, 40);
  const pnCtx = pounce.getContext('2d');
  const pcx = 20, pcy = 20;
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const dist = Math.sqrt((x - pcx) ** 2 + (y - pcy) ** 2);
      if (dist >= 12 && dist <= 18) {
        const alpha = Math.floor(((18 - dist) / 6) * 200);
        pnCtx.fillStyle = `rgba(255, 165, 0, ${alpha / 255})`;
        pnCtx.fillRect(x, y, 1, 1);
      }
      if (dist < 6) {
        pnCtx.fillStyle = 'rgba(255, 200, 50, 0.3)';
        pnCtx.fillRect(x, y, 1, 1);
      }
    }
  }
  saveCanvas(pounce, SPRITE_DIR, 'hitbox-pounce.png');

  // Roar ring (large)
  const roar = createCanvas(200, 200);
  const rrCtx = roar.getContext('2d');
  const rcx = 100, rcy = 100;
  for (let y = 0; y < 200; y++) {
    for (let x = 0; x < 200; x++) {
      const dist = Math.sqrt((x - rcx) ** 2 + (y - rcy) ** 2);
      if (dist >= 80 && dist <= 98) {
        const alpha = Math.floor(((98 - dist) / 18) * 120);
        rrCtx.fillStyle = `rgba(255, 255, 0, ${alpha / 255})`;
        rrCtx.fillRect(x, y, 1, 1);
      }
    }
  }
  saveCanvas(roar, SPRITE_DIR, 'hitbox-roar.png');

  // Projectile net
  const net = createCanvas(16, 16);
  const netCtx = net.getContext('2d');
  rect(netCtx, 2, 2, 12, 12, '#c0c0c040');
  // Grid lines
  for (let i = 2; i <= 14; i += 3) {
    rect(netCtx, i, 2, 1, 12, '#c0c0c0');
    rect(netCtx, 2, i, 12, 1, '#c0c0c0');
  }
  saveCanvas(net, SPRITE_DIR, 'projectile-net.png');
}

// ─── Pickup Sprites ─────────────────────────────────────

function generatePickupSprites() {
  console.log('Pickup sprites:');

  // Meat
  const meat = createCanvas(16, 16);
  const mctx = meat.getContext('2d');
  // Steak shape
  rect(mctx, 3, 4, 10, 8, '#dc143c');
  rect(mctx, 4, 3, 8, 10, '#dc143c');
  // Fat marbling
  px(mctx, 6, 6, '#f0a0a0'); px(mctx, 8, 8, '#f0a0a0');
  px(mctx, 10, 6, '#f0a0a0');
  // Bone
  rect(mctx, 11, 2, 3, 2, '#f0f0e0');
  px(mctx, 12, 1, '#f0f0e0');
  // Outline
  mctx.fillStyle = '#600010';
  mctx.fillRect(3, 4, 1, 8); mctx.fillRect(12, 4, 1, 8);
  mctx.fillRect(4, 3, 8, 1); mctx.fillRect(4, 12, 8, 1);
  saveCanvas(meat, SPRITE_DIR, 'pickup-meat.png');

  // Catnip (green leaf)
  const catnip = createCanvas(16, 16);
  const cctx = catnip.getContext('2d');
  // Leaf shape
  const lcx = 8, lcy = 8;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = x - lcx, dy = (y - lcy) * 1.3;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 6) {
        px(cctx, x, y, dist < 3 ? '#40ff80' : '#00cc44');
      }
    }
  }
  // Stem
  rect(cctx, 7, 12, 2, 4, '#228822');
  // Vein
  px(cctx, 8, 5, '#80ffa0'); px(cctx, 8, 7, '#80ffa0'); px(cctx, 8, 9, '#80ffa0');
  saveCanvas(catnip, SPRITE_DIR, 'pickup-catnip.png');

  // Adrenaline (syringe/lightning)
  const adr = createCanvas(16, 16);
  const actx = adr.getContext('2d');
  // Lightning bolt shape
  px(actx, 9, 1, PAL.yellow); px(actx, 8, 2, PAL.yellow); px(actx, 7, 3, PAL.yellow);
  px(actx, 6, 4, PAL.yellow); px(actx, 5, 5, PAL.yellow);
  rect(actx, 5, 6, 6, 2, PAL.yellow);
  px(actx, 10, 7, PAL.yellow); px(actx, 9, 8, PAL.yellow);
  px(actx, 8, 9, PAL.yellow); px(actx, 7, 10, PAL.yellow);
  px(actx, 6, 11, PAL.yellow); px(actx, 5, 12, PAL.yellow);
  px(actx, 4, 13, PAL.yellow);
  // Glow
  actx.fillStyle = '#ffd70040';
  actx.fillRect(3, 3, 10, 10);
  saveCanvas(adr, SPRITE_DIR, 'pickup-adrenaline.png');
}

// ─── UI Sprites ─────────────────────────────────────────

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
  saveCanvas(hpBg, SPRITE_DIR, 'ui-healthbar-bg.png');

  // Health bar fill
  const hpFill = createCanvas(196, 12);
  const hpFCtx = hpFill.getContext('2d');
  rect(hpFCtx, 0, 0, 196, 12, '#cc0000');
  // Gradient effect
  rect(hpFCtx, 0, 0, 196, 3, '#ff2020');
  rect(hpFCtx, 0, 10, 196, 2, '#880000');
  saveCanvas(hpFill, SPRITE_DIR, 'ui-healthbar-fill.png');

  // Ability frame
  const abFrame = createCanvas(40, 40);
  const abCtx = abFrame.getContext('2d');
  rect(abCtx, 0, 0, 40, 40, '#333333');
  // Inner
  rect(abCtx, 2, 2, 36, 36, '#444455');
  // Border
  abCtx.fillStyle = '#666677';
  abCtx.fillRect(0, 0, 40, 2); abCtx.fillRect(0, 38, 40, 2);
  abCtx.fillRect(0, 0, 2, 40); abCtx.fillRect(38, 0, 2, 40);
  saveCanvas(abFrame, SPRITE_DIR, 'ui-ability-frame.png');

  // Minimap rooms
  const colors = {
    'ui-minimap-room': '#555566',
    'ui-minimap-current': '#ffa500',
    'ui-minimap-boss': '#ff3333',
    'ui-minimap-treasure': '#ffd700',
    'ui-minimap-rest': '#33ff66',
  };
  for (const [name, color] of Object.entries(colors)) {
    const mm = createCanvas(12, 12);
    const mmCtx = mm.getContext('2d');
    rect(mmCtx, 0, 0, 12, 12, color);
    rect(mmCtx, 1, 1, 10, 10, color);
    // Border
    mmCtx.fillStyle = '#000000';
    mmCtx.fillRect(0, 0, 12, 1); mmCtx.fillRect(0, 11, 12, 1);
    mmCtx.fillRect(0, 0, 1, 12); mmCtx.fillRect(11, 0, 1, 12);
    // Highlight
    mmCtx.fillStyle = '#ffffff30';
    mmCtx.fillRect(2, 2, 4, 2);
    saveCanvas(mm, SPRITE_DIR, `${name}.png`);
  }
}

// ─── Main ───────────────────────────────────────────────

console.log('=== Solo Tiger Sprite Generator ===\n');

generateTigerSprites();
generateEnemySprites();
generateTileSprites();
generateDoorSprites();
generateEffectSprites();
generatePickupSprites();
generateUISprites();

console.log('\n✓ All sprites generated!');
