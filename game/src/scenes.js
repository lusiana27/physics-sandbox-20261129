// Scenes: preset worlds the game builds for each challenge and for the
// screenshot demo (`?shot=…`). Every scene is plain data + body spawns, so
// the same builders serve play and the cover image.
import { WORLD } from './config.js';
import { createBody, addBody } from './physics.js';
import { mulberry32, range } from './random.js';

function spawn(world, kind, opts) {
  return addBody(world, createBody(kind, opts));
}

function platform(world, x, y, w, h) {
  return spawn(world, 'box', {
    x, y, halfW: w / 2, halfH: h / 2, isStatic: true, material: 'stone', label: 'platform',
  });
}

function stackCrates(world, x, baseY, cols, rows, material) {
  const size = 34;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      spawn(world, 'box', {
        x: x + (c - (cols - 1) / 2) * (size + 2),
        y: baseY - size / 2 - r * (size + 2),
        halfW: size / 2,
        halfH: size / 2,
        material: material || 'wood',
        angle: (Math.random() - 0.5) * 0.02,
      });
    }
  }
}

export function buildFreeScene(world, random) {
  // A lively yard to play in at once: a small tower, a seesaw plank and
  // a few loose balls, so the first screen is never empty.
  platform(world, 300, WORLD.groundY - 14, 260, 28);
  stackCrates(world, 300, WORLD.groundY - 28, 3, 3, 'wood');
  spawn(world, 'box', {
    x: 640, y: WORLD.groundY - 40, halfW: 130, halfH: 10, material: 'wood', angle: -0.12,
  });
  spawn(world, 'box', {
    x: 640, y: WORLD.groundY - 12, halfW: 16, halfH: 12, material: 'stone',
  });
  for (let i = 0; i < 5; i++) {
    spawn(world, 'circle', {
      x: 880 + i * 52, y: WORLD.groundY - 30 - (i % 2) * 46,
      radius: 20 + random() * 10, material: ['rubber', 'steel', 'ice'][i % 3],
    });
  }
  spawn(world, 'circle', {
    x: 1120, y: 200, radius: 26, material: 'rubber', vx: -60,
  });
}

export function buildToppleScene(world, random) {
  // A tall tower of wood crates with red targets on top, on a platform.
  platform(world, 900, WORLD.groundY - 14, 340, 28);
  const baseY = WORLD.groundY - 28;
  stackCrates(world, 900, baseY, 4, 4, 'wood');
  stackCrates(world, 900, baseY - 4 * 36, 3, 2, 'wood');
  for (let i = 0; i < 4; i++) {
    spawn(world, 'box', {
      x: 830 + i * 48, y: baseY - 6 * 36 - 17, halfW: 17, halfH: 17,
      material: 'target', isTarget: true,
    });
  }
  // Ammo: heavy balls waiting on the left.
  for (let i = 0; i < 3; i++) {
    spawn(world, 'circle', {
      x: 150 + i * 70, y: WORLD.groundY - 30, radius: 26, material: 'steel',
    });
  }
  spawn(world, 'circle', {
    x: 480, y: WORLD.groundY - 30, radius: 30, material: 'rubber', vx: 40,
  });
  void random;
}

export function buildBridgeScene(world, random) {
  // A pit in the ground; the flag waits on the far side.
  world.pit = { x0: 560, x1: 760 };
  platform(world, 400, WORLD.groundY - 14, 320, 28);
  platform(world, 920, WORLD.groundY - 14, 320, 28);
  spawn(world, 'circle', {
    x: 380, y: WORLD.groundY - 60, radius: 26, material: 'steel', label: 'bridge-ball',
  });
  world.flagZone = { x: 950, y: WORLD.groundY - 140 };
  // A starter plank pile so the player can build at once.
  for (let i = 0; i < 4; i++) {
    spawn(world, 'box', {
      x: 300 + i * 44, y: WORLD.groundY - 60 - (i % 2) * 30,
      halfW: 70, halfH: 8, material: 'wood', angle: range(random, -0.2, 0.2),
    });
  }
  spawn(world, 'box', {
    x: 1020, y: WORLD.groundY - 60, halfW: 22, halfH: 22, material: 'stone',
  });
}

export function buildStarScene(world, random) {
  // Open ground and a golden star high up; the player builds the tower.
  world.starZone = { x: 640, y: 120 };
  for (let i = 0; i < 6; i++) {
    spawn(world, 'box', {
      x: 420 + i * 90, y: WORLD.groundY - 20, halfW: 40, halfH: 10,
      material: 'wood', angle: range(random, -0.15, 0.15),
    });
  }
  spawn(world, 'circle', {
    x: 200, y: WORLD.groundY - 28, radius: 24, material: 'rubber',
  });
  spawn(world, 'circle', {
    x: 1080, y: WORLD.groundY - 28, radius: 24, material: 'steel',
  });
}

// Demo scenes for screenshots: build a challenge scene, then let the
// physics run so the shot shows parts in motion, mid-collapse.
export function buildShotScene(world, shot, seed) {
  const random = mulberry32(seed || 7);
  if (shot === 'bridge') {
    buildBridgeScene(world, random);
    // A pinned plank bridge already spanning the pit, steel ball rolling
    // across it: the shot shows construction with a visible result.
    spawn(world, 'box', { x: 610, y: WORLD.groundY - 52, halfW: 90, halfH: 8, material: 'wood', angle: 0.02, pinned: true });
    spawn(world, 'box', { x: 700, y: WORLD.groundY - 56, halfW: 90, halfH: 8, material: 'wood', angle: -0.03, pinned: true });
    spawn(world, 'circle', { x: 600, y: WORLD.groundY - 92, radius: 24, material: 'steel', vx: 150 });
    spawn(world, 'circle', { x: 480, y: WORLD.groundY - 120, radius: 20, material: 'rubber', vx: 90, vy: -30 });
    return { challenge: 'bridge', warmup: 70 };
  }
  if (shot === 'star') {
    buildStarScene(world, random);
    // A Jenga-style tower, alternating layers, every other layer pinned so
    // the scaffold stands tall toward the star; one plank tumbles off to
    // the side, clear of the tower.
    let y = WORLD.groundY - 20;
    for (let i = 0; i < 8; i++) {
      spawn(world, 'box', { x: 640 + (i % 2 ? 6 : -6), y, halfW: 58, halfH: 9, material: 'wood', angle: (i % 2 ? -0.02 : 0.02), pinned: i % 2 === 0 });
      y -= 21;
    }
    spawn(world, 'box', { x: 640, y: y + 8, halfW: 20, halfH: 20, material: 'wood' });
    spawn(world, 'box', { x: 830, y: y + 110, halfW: 55, halfH: 9, material: 'wood', angle: 0.5, vx: 70, vy: -40, angVel: 1.2 });
    spawn(world, 'circle', { x: 560, y: 300, radius: 22, material: 'rubber', vy: 30 });
    return { challenge: 'star', warmup: 60 };
  }
  if (shot === 'free') {
    // Free play at its messiest: a bomb about to blow, balloons rising,
    // a wheel rolling through crates.
    buildFreeScene(world, random);
    spawn(world, 'circle', { x: 640, y: 420, radius: 20, material: 'stone', isBomb: true, fuse: 0.7 });
    spawn(world, 'circle', { x: 500, y: 500, radius: 24, material: 'rubber', isBalloon: true, vy: -40 });
    spawn(world, 'circle', { x: 780, y: 540, radius: 24, material: 'rubber', isBalloon: true, vy: -50 });
    spawn(world, 'circle', { x: 300, y: WORLD.groundY - 60, radius: 42, material: 'rubber', vx: 220 });
    return { challenge: 'free', warmup: 45 };
  }
  // Cover: the topple tower mid-collapse, balls flying.
  buildToppleScene(world, random);
  spawn(world, 'circle', { x: 560, y: 300, radius: 30, material: 'steel', vx: 320, vy: 60 });
  spawn(world, 'circle', { x: 520, y: 220, radius: 24, material: 'rubber', vx: 260, vy: 20 });
  spawn(world, 'box', { x: 900, y: 260, halfW: 60, halfH: 8, material: 'wood', angle: 0.7, vx: -80, vy: -30, angVel: 2.4 });
  return { challenge: 'topple', warmup: 70 };
}
