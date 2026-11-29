// Render: draws the world on the canvas — sky, hills, ground, flag, star,
// every body with its material look, particles, and the drag preview.
// The DOM owns the HUD (toolbar, panels); this file owns the playfield.
import { WORLD, PALETTE } from './config.js';
import { drawParticles } from './particles.js';

function drawSky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  // Sun with a soft halo.
  ctx.fillStyle = 'rgba(255, 236, 160, 0.28)';
  ctx.beginPath();
  ctx.arc(1120, 90, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 236, 160, 0.95)';
  ctx.beginPath();
  ctx.arc(1120, 90, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  for (const [x, y, w] of [[180, 110, 150], [520, 70, 190], [880, 150, 130]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHills(ctx) {
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  ctx.quadraticCurveTo(320, WORLD.groundY - 130, 640, WORLD.groundY - 20);
  ctx.quadraticCurveTo(980, WORLD.groundY - 110, WORLD.width, WORLD.groundY - 30);
  ctx.lineTo(WORLD.width, WORLD.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  ctx.quadraticCurveTo(240, WORLD.groundY - 60, 520, WORLD.groundY - 8);
  ctx.quadraticCurveTo(860, WORLD.groundY - 70, WORLD.width, WORLD.groundY - 6);
  ctx.lineTo(WORLD.width, WORLD.groundY);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx, world) {
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, WORLD.groundY, WORLD.width, WORLD.height - WORLD.groundY);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, WORLD.groundY, WORLD.width, 8);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let x = 24; x < WORLD.width; x += 72) {
    ctx.fillRect(x, WORLD.groundY + 22, 26, 4);
    ctx.fillRect(x + 36, WORLD.groundY + 44, 18, 4);
  }
  if (world.pit) {
    ctx.fillStyle = PALETTE.pit;
    ctx.fillRect(world.pit.x0, WORLD.groundY, world.pit.x1 - world.pit.x0, WORLD.height - WORLD.groundY);
    ctx.fillStyle = 'rgba(255, 90, 78, 0.85)';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▼ THE PIT ▼', (world.pit.x0 + world.pit.x1) / 2, WORLD.groundY + 34);
  }
}

function drawFlag(ctx, world, time) {
  const f = world.flagZone;
  if (!f) return;
  const wave = Math.sin(time * 5) * 4;
  ctx.strokeStyle = '#e8e8e8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(f.x, f.y + 46);
  ctx.lineTo(f.x, f.y - 46);
  ctx.stroke();
  ctx.fillStyle = '#4dd0e1';
  ctx.beginPath();
  ctx.moveTo(f.x, f.y - 46);
  ctx.quadraticCurveTo(f.x + 26, f.y - 40 + wave, f.x + 44, f.y - 30);
  ctx.lineTo(f.x, f.y - 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eef4fb';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FLAG', f.x, f.y + 64);
}

function drawStar(ctx, world, time) {
  const s = world.starZone;
  if (!s) return;
  const pulse = 1 + Math.sin(time * 3) * 0.08;
  const r = 26 * pulse;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(Math.sin(time * 0.8) * 0.1);
  ctx.fillStyle = PALETTE.star;
  ctx.strokeStyle = '#c99700';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.45;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const px = Math.cos(a) * rr;
    const py = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('★ REACH ME ★', s.x, s.y + 48);
}

function drawBody(ctx, b, time) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  // Soft shadow under the body is drawn by the caller in world space; here
  // the body itself, with a material stripe so wood reads as wood.
  ctx.fillStyle = b.fill;
  ctx.strokeStyle = b.edge;
  ctx.lineWidth = 2.5;
  if (b.kind === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = b.stripe;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, b.radius * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(-b.radius * 0.35, -b.radius * 0.4, b.radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
    if (b.isBalloon) {
      ctx.strokeStyle = '#e8e8e8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, b.radius);
      ctx.lineTo(0, b.radius + 34);
      ctx.stroke();
    }
    if (b.isBomb) {
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.arc(0, 0, b.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffb703';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -b.radius * 0.55);
      ctx.quadraticCurveTo(8, -b.radius - 8, 2 + Math.sin(time * 30) * 4, -b.radius - 14);
      ctx.stroke();
      ctx.fillStyle = '#ffe066';
      ctx.font = `bold ${Math.max(12, b.radius * 0.7)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(Math.max(0, b.fuse).toFixed(1), 0, 1);
      ctx.textBaseline = 'alphabetic';
    }
  } else {
    const w = b.halfW * 2;
    const h = b.halfH * 2;
    ctx.beginPath();
    ctx.roundRect(-b.halfW, -b.halfH, w, h, Math.min(6, h / 2));
    ctx.fill();
    ctx.stroke();
    // Grain lines along the long axis.
    ctx.strokeStyle = b.stripe;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-b.halfW + 5, 0);
    ctx.lineTo(b.halfW - 5, 0);
    ctx.stroke();
    if (b.isTarget) {
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${Math.max(14, h * 0.55)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 1);
      ctx.textBaseline = 'alphabetic';
    }
    if (b.label === 'platform') {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(-b.halfW + 4, -b.halfH + 3, w - 8, 4);
    }
  }
  ctx.restore();
  if (b.pinned) {
    ctx.fillStyle = '#2b2b2b';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDragPreview(ctx, game) {
  const { input, tool } = game;
  if (!input.mouseDown || !input.dragging) return;
  if (tool.id === 'plank') {
    const dx = input.mouseX - input.downX;
    const dy = input.mouseY - input.downY;
    const len = Math.max(40, Math.min(260, Math.sqrt(dx * dx + dy * dy)));
    const angle = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(input.downX, input.downY);
    ctx.rotate(angle);
    ctx.globalAlpha = 0.65;
    ctx.fillStyle = '#e0aa68';
    ctx.strokeStyle = '#7d5527';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(0, -8, len, 16, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
  } else if (tool.id === 'grab' && game.grabbed) {
    ctx.strokeStyle = 'rgba(255, 197, 61, 0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(game.grabbed.x, game.grabbed.y);
    ctx.lineTo(input.mouseX, input.mouseY);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function renderWorld(ctx, game) {
  const { world, particles } = game;
  ctx.save();
  ctx.translate(particles.shakeX, particles.shakeY);
  drawSky(ctx);
  drawHills(ctx);
  drawGround(ctx, world);
  drawFlag(ctx, world, world.time);
  drawStar(ctx, world, world.time);
  for (const b of world.bodies) drawBody(ctx, b, world.time);
  drawParticles(ctx, particles);
  drawDragPreview(ctx, game);
  ctx.restore();
}
