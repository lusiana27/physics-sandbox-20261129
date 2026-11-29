// Challenges: goals beyond free play. Each one sets up a preset scene and
// watches the world for its win condition, reporting progress 0..1.
// Completing one pays score and a fanfare; the player can retry or move on.
import { WORLD } from './config.js';

export const CHALLENGES = [
  {
    id: 'topple',
    name: 'TOPPLE THE TOWER',
    blurb: 'Knock every red target crate off its platform.',
    reward: 500,
  },
  {
    id: 'bridge',
    name: 'BRIDGE THE GAP',
    blurb: 'Span the pit, then roll the steel ball to the flag.',
    reward: 500,
  },
  {
    id: 'star',
    name: 'REACH THE STAR',
    blurb: 'Build a tower tall enough to touch the golden star.',
    reward: 500,
  },
];

export function challengeById(id) {
  return CHALLENGES.find((c) => c.id === id) || CHALLENGES[0];
}

export function createChallengeState(id) {
  return { id, progress: 0, done: false, detail: '', targetsDown: 0, targetsTotal: 0 };
}

function countTargets(world) {
  const targets = world.bodies.filter((b) => b.isTarget);
  return targets;
}

// A target counts as toppled once it has fallen off the platform.
export function toppleProgress(world, state) {
  const targets = countTargets(world);
  if (targets.length === 0) return state;
  let down = 0;
  for (const t of targets) {
    const fallen = t.y > WORLD.groundY - 60 || t.x < 60 || t.x > WORLD.width - 60;
    const tipped = Math.abs(Math.sin(t.angle)) > 0.45 && t.y > WORLD.groundY - 130;
    if (fallen || tipped) down++;
  }
  state.targetsDown = down;
  state.targetsTotal = targets.length;
  state.progress = down / targets.length;
  state.detail = `${down} / ${targets.length} targets down`;
  if (down === targets.length) state.done = true;
  return state;
}

export function bridgeProgress(world, state) {
  const ball = world.bodies.find((b) => b.label === 'bridge-ball');
  const flag = world.flagZone;
  if (!ball || !flag) return state;
  const dx = ball.x - flag.x;
  const dy = ball.y - flag.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const reached = dist < 70;
  state.progress = reached ? 1 : Math.max(0, 1 - dist / 700);
  state.detail = reached ? 'Ball reached the flag!' : 'Roll the steel ball to the flag →';
  if (reached) state.done = true;
  return state;
}

export function starProgress(world, state) {
  const star = world.starZone;
  if (!star) return state;
  let best = 0;
  let touched = false;
  for (const b of world.bodies) {
    if (b.isStatic || b.isBalloon) continue;
    const top = b.kind === 'circle' ? b.y - b.radius : b.y - Math.max(b.halfW, b.halfH);
    const reach = (star.y + 260 - top) / 260;
    if (reach > best) best = reach;
    const dx = b.x - star.x;
    const dy = b.y - star.y;
    if (Math.sqrt(dx * dx + dy * dy) < 90) touched = true;
  }
  state.progress = Math.max(0, Math.min(1, best));
  state.detail = touched ? 'Tower touched the star!' : 'Build upward — the star is watching';
  if (touched) {
    state.progress = 1;
    state.done = true;
  }
  return state;
}

export function updateChallenge(world, state) {
  if (state.done) return state;
  if (state.id === 'topple') return toppleProgress(world, state);
  if (state.id === 'bridge') return bridgeProgress(world, state);
  return starProgress(world, state);
}
