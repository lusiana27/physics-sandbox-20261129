// Particles, impact sparks, explosion rings and screen shake: the feedback
// that makes weight and force readable. Pure data + draw calls, no assets.
export function createParticles() {
  return { list: [], rings: [], shake: 0, shakeX: 0, shakeY: 0 };
}

export function spawnImpact(particles, x, y, power, color) {
  const n = Math.min(3 + Math.floor(power / 14), 14);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * Math.min(power * 0.9, 260);
    particles.list.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 40,
      life: 0.35 + Math.random() * 0.3,
      maxLife: 0.65,
      size: 2 + Math.random() * 3.5,
      color: color || '#ffd166',
    });
  }
  if (power > 60) particles.shake = Math.min(10, power * 0.03);
}

export function spawnExplosion(particles, x, y, radius) {
  particles.rings.push({ x, y, r: 8, maxR: radius, life: 0.45, maxLife: 0.45 });
  for (let i = 0; i < 42; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 120 + Math.random() * 420;
    particles.list.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.5 + Math.random() * 0.5,
      maxLife: 1,
      size: 2.5 + Math.random() * 4,
      color: ['#ff9f1c', '#ff5a4e', '#ffd166', '#8a8d93'][i % 4],
    });
  }
  particles.shake = 14;
}

export function spawnPoof(particles, x, y, color) {
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 30 + Math.random() * 90;
    particles.list.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 30,
      life: 0.4 + Math.random() * 0.3,
      maxLife: 0.7,
      size: 3 + Math.random() * 4,
      color: color || '#cfe8ff',
    });
  }
}

export function stepParticles(particles, dt) {
  const list = particles.list;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.life -= dt;
    if (p.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    p.vy += 420 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  for (let i = particles.rings.length - 1; i >= 0; i--) {
    const r = particles.rings[i];
    r.life -= dt;
    r.r += (r.maxR - r.r) * dt * 9;
    if (r.life <= 0) particles.rings.splice(i, 1);
  }
  particles.shake *= Math.pow(0.02, dt);
  if (particles.shake < 0.2) particles.shake = 0;
  particles.shakeX = (Math.random() - 0.5) * particles.shake;
  particles.shakeY = (Math.random() - 0.5) * particles.shake;
}

export function drawParticles(ctx, particles) {
  for (const p of particles.list) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(0.1, p.size), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const r of particles.rings) {
    ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
    ctx.strokeStyle = '#ffb703';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(r.x, r.y, Math.max(0.1, r.r), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
