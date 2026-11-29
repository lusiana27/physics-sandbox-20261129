// TUMBLEWORKS physics: a small impulse-based 2D rigid-body engine.
// Circles and oriented boxes, gravity, SAT collision, friction and
// restitution, sequential impulses. No dependencies, no allocations in the
// hot loop beyond a reused contact list.
import { WORLD } from './config.js';
import { materialOf } from './materials.js';

let nextId = 1;

export function createBody(kind, opts) {
  const mat = materialOf(opts.material || 'wood');
  const body = {
    id: nextId++,
    kind, // 'circle' | 'box'
    x: opts.x || 0,
    y: opts.y || 0,
    vx: opts.vx || 0,
    vy: opts.vy || 0,
    angle: opts.angle || 0,
    angVel: opts.angVel || 0,
    radius: opts.radius || 0,
    halfW: opts.halfW || 0,
    halfH: opts.halfH || 0,
    material: opts.material || 'wood',
    restitution: mat.restitution,
    friction: mat.friction,
    density: mat.density,
    fill: mat.fill,
    edge: mat.edge,
    stripe: mat.stripe,
    isStatic: !!opts.isStatic,
    isTarget: !!opts.isTarget,
    isBomb: !!opts.isBomb,
    isBalloon: !!opts.isBalloon,
    fuse: opts.fuse ?? 0,
    pinned: !!opts.pinned,
    label: opts.label || '',
    age: 0,
    impacts: 0,
    mass: 0,
    invMass: 0,
    inertia: 0,
    invInertia: 0,
  };
  computeMass(body);
  return body;
}

export function computeMass(body) {
  if (body.isStatic || body.pinned) {
    body.mass = 0;
    body.invMass = 0;
    body.inertia = 0;
    body.invInertia = 0;
    return;
  }
  let mass;
  let inertia;
  if (body.kind === 'circle') {
    mass = body.density * Math.PI * body.radius * body.radius * 0.001;
    inertia = 0.5 * mass * body.radius * body.radius;
  } else {
    const w = body.halfW * 2;
    const h = body.halfH * 2;
    mass = body.density * w * h * 0.001;
    inertia = (mass * (w * w + h * h)) / 12;
  }
  body.mass = Math.max(mass, 0.05);
  body.invMass = 1 / body.mass;
  body.inertia = inertia;
  body.invInertia = inertia > 0 ? 1 / inertia : 0;
}

export function setPinned(body, pinned) {
  body.pinned = pinned;
  computeMass(body);
}

export function createWorld() {
  return {
    bodies: [],
    gravity: WORLD.gravity,
    gravityScale: 1,
    time: 0,
    collisions: 0,
    chaos: 0,
    contacts: [],
  };
}

export function addBody(world, body) {
  if (world.bodies.length >= WORLD.maxBodies) return null;
  world.bodies.push(body);
  return body;
}

export function removeBody(world, body) {
  const i = world.bodies.indexOf(body);
  if (i >= 0) world.bodies.splice(i, 1);
}

// ---- geometry helpers ----
function boxAxes(body) {
  const c = Math.cos(body.angle);
  const s = Math.sin(body.angle);
  return { ax: { x: c, y: s }, ay: { x: -s, y: c } };
}

function boxCorners(body) {
  const { ax, ay } = boxAxes(body);
  const hw = body.halfW;
  const hh = body.halfH;
  return [
    { x: body.x + ax.x * hw + ay.x * hh, y: body.y + ax.y * hw + ay.y * hh },
    { x: body.x - ax.x * hw + ay.x * hh, y: body.y - ax.y * hw + ay.y * hh },
    { x: body.x - ax.x * hw - ay.x * hh, y: body.y - ax.y * hw - ay.y * hh },
    { x: body.x + ax.x * hw - ay.x * hh, y: body.y + ax.y * hw - ay.y * hh },
  ];
}

function projectOnto(points, axis) {
  let min = Infinity;
  let max = -Infinity;
  for (const p of points) {
    const d = p.x * axis.x + p.y * axis.y;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}

function supportPoint(points, dir) {
  let best = points[0];
  let bestD = -Infinity;
  for (const p of points) {
    const d = p.x * dir.x + p.y * dir.y;
    if (d > bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

// ---- collision detection: returns a contact or null ----
function collideCircleCircle(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const rr = a.radius + b.radius;
  const d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr || d2 === 0) return null;
  const d = Math.sqrt(d2);
  const nx = dx / d;
  const ny = dy / d;
  return {
    a,
    b,
    nx,
    ny,
    pen: rr - d,
    px: a.x + nx * a.radius,
    py: a.y + ny * a.radius,
  };
}

function collideCircleBox(circle, box) {
  const { ax, ay } = boxAxes(box);
  const dx = circle.x - box.x;
  const dy = circle.y - box.y;
  const lx = dx * ax.x + dy * ax.y;
  const ly = dx * ay.x + dy * ay.y;
  const cx = Math.max(-box.halfW, Math.min(box.halfW, lx));
  const cy = Math.max(-box.halfH, Math.min(box.halfH, ly));
  const closest = {
    x: box.x + ax.x * cx + ay.x * cy,
    y: box.y + ax.y * cx + ay.y * cy,
  };
  const ddx = circle.x - closest.x;
  const ddy = circle.y - closest.y;
  const d2 = ddx * ddx + ddy * ddy;
  if (d2 >= circle.radius * circle.radius) return null;
  let nx;
  let ny;
  let pen;
  if (d2 > 1e-9) {
    const d = Math.sqrt(d2);
    nx = ddx / d;
    ny = ddy / d;
    pen = circle.radius - d;
  } else {
    // Centre inside the box: push out along the smallest local axis.
    const ox = box.halfW - Math.abs(lx);
    const oy = box.halfH - Math.abs(ly);
    if (ox < oy) {
      nx = ax.x * (lx >= 0 ? 1 : -1);
      ny = ax.y * (lx >= 0 ? 1 : -1);
      pen = ox + circle.radius;
    } else {
      nx = ay.x * (ly >= 0 ? 1 : -1);
      ny = ay.y * (ly >= 0 ? 1 : -1);
      pen = oy + circle.radius;
    }
  }
  return { a: circle, b: box, nx, ny, pen, px: closest.x, py: closest.y };
}

function collideBoxBox(a, b) {
  const ca = boxCorners(a);
  const cb = boxCorners(b);
  const aa = boxAxes(a);
  const ab = boxAxes(b);
  const axes = [aa.ax, aa.ay, ab.ax, ab.ay];
  let minPen = Infinity;
  let bestAxis = null;
  for (const axis of axes) {
    const pa = projectOnto(ca, axis);
    const pb = projectOnto(cb, axis);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return null;
    if (overlap < minPen) {
      minPen = overlap;
      bestAxis = axis;
    }
  }
  // Normal must point from a to b.
  let nx = bestAxis.x;
  let ny = bestAxis.y;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const pa = supportPoint(ca, { x: nx, y: ny });
  const pb = supportPoint(cb, { x: -nx, y: -ny });
  return {
    a,
    b,
    nx,
    ny,
    pen: minPen,
    px: (pa.x + pb.x) / 2,
    py: (pa.y + pb.y) / 2,
  };
}

function collide(a, b) {
  if (a.kind === 'circle' && b.kind === 'circle') return collideCircleCircle(a, b);
  if (a.kind === 'circle' && b.kind === 'box') return collideCircleBox(a, b);
  if (a.kind === 'box' && b.kind === 'circle') {
    const c = collideCircleBox(b, a);
    if (!c) return null;
    return { a, b, nx: -c.nx, ny: -c.ny, pen: c.pen, px: c.px, py: c.py };
  }
  return collideBoxBox(a, b);
}

// ---- impulse solver ----
function applyImpulse(body, ix, iy, px, py) {
  if (body.invMass === 0) return;
  body.vx += ix * body.invMass;
  body.vy += iy * body.invMass;
  const rx = px - body.x;
  const ry = py - body.y;
  body.angVel += body.invInertia * (rx * iy - ry * ix);
}

function resolveContact(c, restitutionScale) {
  const { a, b } = c;
  const rxA = c.px - a.x;
  const ryA = c.py - a.y;
  const rxB = c.px - b.x;
  const ryB = c.py - b.y;
  const vx =
    b.vx + -b.angVel * ryB - (a.vx + -a.angVel * ryA);
  const vy =
    b.vy + b.angVel * rxB - (a.vy + a.angVel * rxA);
  const vn = vx * c.nx + vy * c.ny;
  if (vn > 0) return 0;
  const e = Math.min(a.restitution, b.restitution) * restitutionScale;
  const rnA = rxA * c.ny - ryA * c.nx;
  const rnB = rxB * c.ny - ryB * c.nx;
  const kn =
    a.invMass + b.invMass + a.invInertia * rnA * rnA + b.invInertia * rnB * rnB;
  if (kn === 0) return 0;
  const jn = (-(1 + e) * vn) / kn;
  const ix = jn * c.nx;
  const iy = jn * c.ny;
  applyImpulse(a, -ix, -iy, c.px, c.py);
  applyImpulse(b, ix, iy, c.px, c.py);
  // Friction.
  const tx = -c.ny;
  const ty = c.nx;
  const vt = vx * tx + vy * ty;
  const mu = Math.sqrt(a.friction * b.friction);
  const jt = Math.max(-mu * jn, Math.min(mu * jn, -vt / kn));
  applyImpulse(a, -jt * tx, -jt * ty, c.px, c.py);
  applyImpulse(b, jt * tx, jt * ty, c.px, c.py);
  return Math.abs(jn);
}

function positionalCorrection(c) {
  const { a, b } = c;
  const totalInv = a.invMass + b.invMass;
  if (totalInv === 0) return;
  const slop = 0.5;
  const percent = 0.6;
  const corr = (Math.max(c.pen - slop, 0) / totalInv) * percent;
  a.x -= c.nx * corr * a.invMass;
  a.y -= c.ny * corr * a.invMass;
  b.x += c.nx * corr * b.invMass;
  b.y += c.ny * corr * b.invMass;
}

function collideWithGround(world, body, groundY, events) {
  // The ground is a flat floor with an optional pit gap [pitX0, pitX1].
  const pit = world.pit;
  const overPit =
    pit && body.x > pit.x0 && body.x < pit.x1;
  if (overPit) return;
  let lowest;
  let px = body.x;
  if (body.kind === 'circle') {
    lowest = body.y + body.radius;
    px = body.x;
  } else {
    const corners = boxCorners(body);
    lowest = -Infinity;
    let lowestCorner = corners[0];
    for (const p of corners) {
      if (p.y > lowest) {
        lowest = p.y;
        lowestCorner = p;
      }
    }
    px = lowestCorner.x;
  }
  const pen = lowest - groundY;
  if (pen <= 0) return;
  const impact = Math.abs(body.vy);
  if (body.invMass > 0) {
    body.y -= pen;
    if (impact > 140) {
      body.vy = -body.vy * body.restitution;
      body.vx *= 1 - body.friction * 0.4;
      body.angVel *= 0.94;
      events.push({ type: 'impact', x: px, y: groundY, power: impact, body });
      world.chaos += impact * 0.02;
    } else {
      body.vy = 0;
      body.vx *= 1 - body.friction * 0.25;
      body.angVel *= 0.9;
    }
  }
}

function collideWithWalls(world, body) {
  const m = 4;
  if (body.kind === 'circle') {
    if (body.x - body.radius < m) {
      body.x = m + body.radius;
      if (body.vx < 0) body.vx = -body.vx * body.restitution;
    }
    if (body.x + body.radius > WORLD.width - m) {
      body.x = WORLD.width - m - body.radius;
      if (body.vx > 0) body.vx = -body.vx * body.restitution;
    }
    if (body.y - body.radius < m) {
      body.y = m + body.radius;
      if (body.vy < 0) body.vy = -body.vy * body.restitution;
    }
  } else {
    const corners = boxCorners(body);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    for (const p of corners) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
    }
    if (minX < m) {
      body.x += m - minX;
      if (body.vx < 0) body.vx = -body.vx * body.restitution;
    }
    if (maxX > WORLD.width - m) {
      body.x -= maxX - (WORLD.width - m);
      if (body.vx > 0) body.vx = -body.vx * body.restitution;
    }
    if (minY < m) {
      body.y += m - minY;
      if (body.vy < 0) body.vy = -body.vy * body.restitution;
    }
  }
}

export function stepWorld(world, dt, events) {
  const sub = WORLD.substeps;
  const h = dt / sub;
  for (let s = 0; s < sub; s++) {
    const bodies = world.bodies;
    // Integrate.
    for (const b of bodies) {
      if (b.invMass === 0) continue;
      const g = b.isBalloon ? -world.gravity * 0.45 : world.gravity * world.gravityScale;
      b.vy += g * h;
      b.vx *= WORLD.linearDamping;
      b.vy *= WORLD.linearDamping;
      b.angVel *= WORLD.angularDamping;
      b.x += b.vx * h;
      b.y += b.vy * h;
      b.angle += b.angVel * h;
      b.age += h;
      if (b.isBomb) b.fuse -= h;
    }
    // Broad phase: naive O(n^2), fine for <=160 bodies.
    world.contacts.length = 0;
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        if (a.invMass === 0 && b.invMass === 0) continue;
        const c = collide(a, b);
        if (c) world.contacts.push(c);
      }
    }
    for (let it = 0; it < WORLD.solverIterations; it++) {
      for (const c of world.contacts) {
        const j = resolveContact(c, it === 0 ? 1 : 0.2);
        if (it === 0 && j > 60) {
          world.collisions++;
          const power = j * 0.05;
          if (power > 8) {
            events.push({ type: 'impact', x: c.px, y: c.py, power, body: c.b });
            world.chaos += power * 0.15;
          }
        }
      }
    }
    for (const c of world.contacts) positionalCorrection(c);
    for (const b of bodies) {
      collideWithGround(world, b, WORLD.groundY, events);
      collideWithWalls(world, b);
    }
  }
  world.time += dt;
}

export function explode(world, x, y, radius, power, events) {
  let hit = 0;
  for (const b of world.bodies) {
    if (b.invMass === 0) continue;
    const dx = b.x - x;
    const dy = b.y - y;
    const d = Math.sqrt(dx * dx + dy * dy) || 1;
    if (d > radius + (b.kind === 'circle' ? b.radius : b.halfW)) continue;
    const fall = 1 - d / (radius + 120);
    const f = power * fall;
    b.vx += (dx / d) * f;
    b.vy += (dy / d) * f - f * 0.35;
    b.angVel += (Math.random() - 0.5) * 6 * fall;
    hit++;
  }
  events.push({ type: 'explosion', x, y, radius, power, hit });
  world.chaos += hit * 12;
  return hit;
}

export function bodyAt(world, x, y) {
  for (let i = world.bodies.length - 1; i >= 0; i--) {
    const b = world.bodies[i];
    if (b.isStatic) continue;
    if (b.kind === 'circle') {
      const dx = x - b.x;
      const dy = y - b.y;
      if (dx * dx + dy * dy <= b.radius * b.radius) return b;
    } else {
      const { ax, ay } = boxAxes(b);
      const dx = x - b.x;
      const dy = y - b.y;
      const lx = dx * ax.x + dy * ay.x;
      const ly = dx * ay.x + dy * ay.y;
      if (Math.abs(lx) <= b.halfW && Math.abs(ly) <= b.halfH) return b;
    }
  }
  return null;
}
