// TUMBLEWORKS — main: wires the engine, tools, challenges, HUD and loop.
// The game is a 2D physics sandbox: spawn parts, build structures, break
// them, and beat three challenges. Runs offline from static files only.
import { WORLD } from './config.js';
import { createWorld, createBody, addBody, removeBody, stepWorld, explode, bodyAt, setPinned } from './physics.js';
import { createParticles, spawnImpact, spawnExplosion, spawnPoof, stepParticles } from './particles.js';
import { createAudio, unlockAudio, playThud, playPop, playClick, playExplosion, playFanfare, playZap } from './audio.js';
import { TOOLS, toolById, toolByKey } from './tools.js';
import { CHALLENGES, challengeById, createChallengeState, updateChallenge } from './challenges.js';
import { buildFreeScene, buildToppleScene, buildBridgeScene, buildStarScene, buildShotScene } from './scenes.js';
import { createInput, dragAngle, dragLength } from './input.js';
import { renderWorld } from './render.js';
import { mulberry32 } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = WORLD.width;
canvas.height = WORLD.height;

const $ = (id) => document.getElementById(id);

const game = {
  world: createWorld(),
  particles: createParticles(),
  audio: createAudio(),
  input: createInput(canvas),
  tool: TOOLS[0],
  material: 'wood',
  score: 0,
  paused: false,
  soundOn: true,
  gravityScale: 1,
  grabbed: null,
  grabOffsetX: 0,
  grabOffsetY: 0,
  plankStart: null,
  challenge: createChallengeState('topple'),
  challengeDoneAt: 0,
  spawnCount: 0,
  fps: 60,
  lastFrame: performance.now(),
  frames: 0,
  fpsTimer: 0,
  shot: null,
};

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);

// ---- scene setup ----
function loadChallenge(id) {
  game.world = createWorld();
  game.particles = createParticles();
  game.challenge = createChallengeState(id);
  game.challengeDoneAt = 0;
  game.grabbed = null;
  const random = mulberry32((seed * 31 + id.length * 7) >>> 0);
  if (id === 'topple') buildToppleScene(game.world, random);
  else if (id === 'bridge') buildBridgeScene(game.world, random);
  else if (id === 'star') buildStarScene(game.world, random);
  else buildFreeScene(game.world, random);
  document.querySelectorAll('.challenge-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.challenge === id);
  });
  updateChallengeCard();
}

function loadShotScene() {
  const built = buildShotScene(game.world, shotName, seed);
  game.challenge = createChallengeState(built.challenge);
  // Fast-forward the physics so the screenshot shows parts in motion,
  // mid-collapse, instead of a freshly stacked tower.
  const events = [];
  for (let i = 0; i < built.warmup; i++) stepWorld(game.world, 1 / 60, events);
  for (const e of events) {
    if (e.type === 'impact') spawnImpact(game.particles, e.x, e.y, e.power, '#ffd166');
  }
  document.querySelectorAll('.challenge-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.challenge === built.challenge);
  });
  updateChallengeCard();
}

// ---- HUD ----
function buildToolbar() {
  const bar = $('toolbar');
  bar.innerHTML = '';
  for (const t of TOOLS) {
    const btn = document.createElement('button');
    btn.className = 'tool-btn';
    btn.dataset.tool = t.id;
    btn.title = `${t.label} [${t.key}] — ${t.hint}`;
    btn.innerHTML = `<span class="tool-icon">${t.icon}</span><span class="tool-label">${t.label}</span><span class="tool-key">${t.key}</span>`;
    btn.addEventListener('click', () => selectTool(t.id));
    bar.appendChild(btn);
  }
  const mat = document.createElement('div');
  mat.className = 'material-row';
  mat.innerHTML = '<span class="material-title">MATERIAL</span>';
  for (const m of ['wood', 'steel', 'rubber', 'ice', 'stone']) {
    const b = document.createElement('button');
    b.className = 'mat-btn';
    b.dataset.material = m;
    b.textContent = m[0].toUpperCase() + m.slice(1);
    b.addEventListener('click', () => selectMaterial(m));
    mat.appendChild(b);
  }
  bar.appendChild(mat);
  const hint = document.createElement('div');
  hint.className = 'tool-hint';
  hint.id = 'toolHint';
  bar.appendChild(hint);
}

function buildChallengeButtons() {
  const wrap = $('challengeList');
  wrap.innerHTML = '';
  for (const c of CHALLENGES) {
    const b = document.createElement('button');
    b.className = 'challenge-btn';
    b.dataset.challenge = c.id;
    b.innerHTML = `<span class="ch-name">${c.name}</span><span class="ch-blurb">${c.blurb}</span>`;
    b.addEventListener('click', () => {
      playClick(game.audio);
      loadChallenge(c.id);
    });
    wrap.appendChild(b);
  }
  const free = document.createElement('button');
  free.className = 'challenge-btn';
  free.dataset.challenge = 'free';
  free.innerHTML = '<span class="ch-name">FREE PLAY</span><span class="ch-blurb">No goal — just build, break and experiment.</span>';
  free.addEventListener('click', () => {
    playClick(game.audio);
    loadChallenge('free');
  });
  wrap.appendChild(free);
}

function selectTool(id) {
  game.tool = toolById(id);
  document.querySelectorAll('.tool-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === id);
  });
  $('toolHint').textContent = game.tool.hint;
  playClick(game.audio);
}

function selectMaterial(m) {
  game.material = m;
  document.querySelectorAll('.mat-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.material === m);
  });
  playClick(game.audio);
}

function updateChallengeCard() {
  const c = challengeById(game.challenge.id);
  $('chTitle').textContent = game.challenge.id === 'free' ? 'FREE PLAY' : c.name;
  $('chBlurb').textContent = game.challenge.id === 'free'
    ? 'No goal — just build, break and experiment.'
    : c.blurb;
  $('chDetail').textContent = game.challenge.detail || '—';
  $('chBar').style.width = `${Math.round(game.challenge.progress * 100)}%`;
  $('chPct').textContent = `${Math.round(game.challenge.progress * 100)}%`;
}

function updateStats() {
  $('statScore').textContent = game.score.toLocaleString('en-US');
  $('statParts').textContent = String(game.world.bodies.length);
  $('statFps').textContent = String(Math.round(game.fps));
  $('statChaos').textContent = Math.round(game.world.chaos).toLocaleString('en-US');
  $('statGravity').textContent = game.world.gravityScale < 0 ? 'REVERSED ↑' : game.world.gravityScale === 0 ? 'ZERO-G' : 'NORMAL ↓';
  $('statTool').textContent = game.tool.label;
  $('statMat').textContent = game.material[0].toUpperCase() + game.material.slice(1);
}

// ---- spawning ----
function spawnAt(toolId, x, y, angle, length) {
  const s = game.input.wheelSize;
  const mat = game.material;
  let body = null;
  if (toolId === 'ball') {
    body = createBody('circle', { x, y, radius: 26 * s, material: 'steel' });
  } else if (toolId === 'crate') {
    const half = 21 * s;
    body = createBody('box', { x, y, halfW: half, halfH: half, material: mat });
  } else if (toolId === 'plank') {
    const len = Math.max(60, Math.min(280, length || 150));
    body = createBody('box', {
      x, y, halfW: len / 2, halfH: 8, material: mat, angle: angle || 0,
    });
  } else if (toolId === 'wheel') {
    body = createBody('circle', { x, y, radius: 42 * s, material: 'rubber' });
  } else if (toolId === 'balloon') {
    body = createBody('circle', { x, y, radius: 24 * s, material: 'rubber', isBalloon: true });
  } else if (toolId === 'bomb') {
    body = createBody('circle', { x, y, radius: 20, material: 'stone', isBomb: true, fuse: 0.8 });
  }
  if (body && addBody(game.world, body)) {
    game.spawnCount++;
    spawnPoof(game.particles, x, y, '#cfe8ff');
    playPop(game.audio);
    return body;
  }
  return null;
}

function handlePointerDown() {
  const { input } = game;
  const x = input.mouseX;
  const y = input.mouseY;
  const tool = game.tool.id;
  if (tool === 'grab') {
    const b = bodyAt(game.world, x, y);
    if (b) {
      game.grabbed = b;
      game.grabOffsetX = b.x - x;
      game.grabOffsetY = b.y - y;
    }
    return;
  }
  if (tool === 'erase') {
    const b = bodyAt(game.world, x, y);
    if (b) {
      removeBody(game.world, b);
      spawnPoof(game.particles, x, y, '#ff8a80');
      playZap(game.audio);
    }
    return;
  }
  if (tool === 'pin') {
    const b = bodyAt(game.world, x, y);
    if (b) {
      setPinned(b, !b.pinned);
      spawnPoof(game.particles, x, y, '#ffd166');
      playClick(game.audio);
    }
    return;
  }
  if (tool === 'plank') {
    game.plankStart = { x, y };
    return;
  }
  spawnAt(tool, x, y, 0, 0);
}

function handlePointerUp() {
  const { input } = game;
  if (game.tool.id === 'plank' && game.plankStart) {
    const len = dragLength(input);
    if (len > 24) {
      const mx = (game.plankStart.x + input.mouseX) / 2;
      const my = (game.plankStart.y + input.mouseY) / 2;
      spawnAt('plank', mx, my, dragAngle(input), len);
    }
    game.plankStart = null;
  }
  game.grabbed = null;
}

function handleGrab(dt) {
  const g = game.grabbed;
  if (!g || g.invMass === 0) return;
  const { input } = game;
  const tx = input.mouseX + game.grabOffsetX;
  const ty = input.mouseY + game.grabOffsetY;
  const k = 22;
  g.vx += (tx - g.x) * k * dt;
  g.vy += (ty - g.y) * k * dt;
  g.vx *= 0.92;
  g.vy *= 0.92;
}

// ---- events from the physics step ----
function handleEvents(events) {
  for (const e of events) {
    if (e.type === 'impact') {
      spawnImpact(game.particles, e.x, e.y, e.power, '#ffd166');
      playThud(game.audio, e.power);
      if (e.power > 200) game.score += Math.floor(e.power * 0.05);
    } else if (e.type === 'explosion') {
      spawnExplosion(game.particles, e.x, e.y, e.radius);
      playExplosion(game.audio);
    }
  }
}

// ---- buttons ----
function wireButtons() {
  $('btnPause').addEventListener('click', () => {
    game.paused = !game.paused;
    $('btnPause').textContent = game.paused ? '▶ Resume' : '⏸ Pause';
    playClick(game.audio);
  });
  $('btnGravity').addEventListener('click', () => {
    game.world.gravityScale = game.world.gravityScale === 1 ? -1 : game.world.gravityScale === -1 ? 0 : 1;
    playZap(game.audio);
  });
  $('btnClear').addEventListener('click', () => {
    game.world.bodies.length = 0;
    game.world.pit = undefined;
    game.world.flagZone = undefined;
    game.world.starZone = undefined;
    playZap(game.audio);
  });
  $('btnSound').addEventListener('click', () => {
    game.soundOn = !game.soundOn;
    game.audio.enabled = game.soundOn;
    $('btnSound').textContent = game.soundOn ? '🔊 Sound on' : '🔇 Muted';
  });
  $('btnReset').addEventListener('click', () => {
    playClick(game.audio);
    loadChallenge(game.challenge.id);
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const t = toolByKey(key);
    if (t) selectTool(t.id);
    if (key === ' ') {
      event.preventDefault();
      game.paused = !game.paused;
      $('btnPause').textContent = game.paused ? '▶ Resume' : '⏸ Pause';
    }
    if (key === 'g') {
      game.world.gravityScale = game.world.gravityScale === 1 ? -1 : 1;
    }
    if (key === 'c') {
      game.world.bodies.length = 0;
    }
  });
  canvas.addEventListener('pointerdown', () => {
    unlockAudio(game.audio);
    handlePointerDown();
  });
  canvas.addEventListener('pointerup', handlePointerUp);
}

// ---- main loop ----
function frame(now) {
  // Clamp dt at zero: a clock jump backwards makes a negative dt, and a
  // negative dt drives the explosion-ring radius below zero, which throws
  // inside drawParticles and kills the loop. Never let dt go negative.
  const rawDt = (now - game.lastFrame) / 1000 || 1 / 60;
  const dt = Math.max(0, Math.min(1 / 30, rawDt));
  game.lastFrame = now;
  game.frames++;
  game.fpsTimer += dt;
  if (game.fpsTimer >= 0.5) {
    game.fps = game.frames / game.fpsTimer;
    game.frames = 0;
    game.fpsTimer = 0;
  }
  // Pointer down/up are handled by the canvas listeners in wireButtons();
  // the loop only sustains the grab spring while the button is held.
  if (game.input.mouseDown && game.tool.id === 'grab') handleGrab(dt);

  if (!game.paused) {
    const events = [];
    stepWorld(game.world, dt, events);
    handleEvents(events);
    // Bombs that finished their fuse.
    for (const b of [...game.world.bodies]) {
      if (b.isBomb && b.fuse <= 0) {
        removeBody(game.world, b);
        explode(game.world, b.x, b.y, 260, 900, events);
      }
    }
    handleEvents(events);
    stepParticles(game.particles, dt);
    const before = game.challenge.done;
    updateChallenge(game.world, game.challenge);
    if (game.challenge.done && !before) {
      const reward = challengeById(game.challenge.id)?.reward || 500;
      game.score += reward;
      game.challengeDoneAt = now;
      playFanfare(game.audio);
      $('chDetail').textContent = `★ COMPLETE! +${reward} points ★`;
    }
    updateChallengeCard();
  }
  renderWorld(ctx, game);
  updateStats();
  requestAnimationFrame(frame);
}

// ---- boot ----
buildToolbar();
buildChallengeButtons();
wireButtons();
selectTool('ball');
selectMaterial('wood');
if (shotName) {
  loadShotScene();
} else {
  loadChallenge('topple');
}
document.title = 'TUMBLEWORKS — Physics Sandbox';
requestAnimationFrame(frame);
