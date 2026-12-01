// World generation + ground/resource rendering. All art is drawn procedurally:
// no external images, fonts or assets of any kind.
import { mulberry32, randRange, randInt, dist } from './random.js';

export const WORLD_W = 2400;
export const WORLD_H = 1800;

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const pond = { x: 1750, y: 1250, rx: 280, ry: 180 };
  const world = { seed, pond, trees: [], rocks: [], bushes: [], patches: [], flowers: [], blades: [] };
  const spawn = { x: 600, y: 500 };
  const inPond = (x, y, pad) => {
    const dx = (x - pond.x) / (pond.rx + pad), dy = (y - pond.y) / (pond.ry + pad);
    return dx * dx + dy * dy < 1;
  };
  const farFrom = (x, y, pts, d) => pts.every((p) => dist(p.x, p.y, x, y) > d);

  for (let i = 0; i < 26; i++) {
    world.patches.push({ x: randRange(rng, 80, WORLD_W - 80), y: randRange(rng, 80, WORLD_H - 80), rx: randRange(rng, 40, 120), ry: randRange(rng, 25, 70), c: rng() < 0.5 ? '#7a9a4e' : '#8a7a4a' });
  }
  for (let i = 0; i < 140; i++) {
    world.flowers.push({ x: randRange(rng, 40, WORLD_W - 40), y: randRange(rng, 40, WORLD_H - 40), c: ['#e86a8a', '#f2d16b', '#c9a7e8', '#f5f5f5'][randInt(rng, 0, 3)] });
  }
  for (let i = 0; i < 700; i++) {
    world.blades.push({ x: randRange(rng, 0, WORLD_W), y: randRange(rng, 0, WORLD_H), c: rng() < 0.5 ? '#6fa04b' : '#86b364', l: randRange(rng, 4, 9) });
  }
  let guard = 0;
  while (world.trees.length < 90 && guard++ < 3000) {
    const x = randRange(rng, 60, WORLD_W - 60), y = randRange(rng, 60, WORLD_H - 60);
    if (inPond(x, y, 60) || dist(x, y, spawn.x, spawn.y) < 180 || !farFrom(x, y, world.trees, 70)) continue;
    world.trees.push({ kind: 'tree', x, y, r: 26, amount: 3, max: 3, regrow: 0, s: randRange(rng, 0.85, 1.2) });
  }
  guard = 0;
  while (world.rocks.length < 45 && guard++ < 3000) {
    const x = randRange(rng, 60, WORLD_W - 60), y = randRange(rng, 60, WORLD_H - 60);
    if (inPond(x, y, 50) || dist(x, y, spawn.x, spawn.y) < 150 || !farFrom(x, y, world.rocks, 60)) continue;
    world.rocks.push({ kind: 'rock', x, y, r: 22, amount: 2, max: 2, regrow: 0, s: randRange(rng, 0.8, 1.25) });
  }
  guard = 0;
  while (world.bushes.length < 30 && guard++ < 3000) {
    const x = randRange(rng, 60, WORLD_W - 60), y = randRange(rng, 60, WORLD_H - 60);
    if (inPond(x, y, 50) || dist(x, y, spawn.x, spawn.y) < 150 || !farFrom(x, y, world.bushes, 60)) continue;
    world.bushes.push({ kind: 'bush', x, y, r: 20, amount: 2, max: 2, regrow: 0, s: randRange(rng, 0.85, 1.15) });
  }
  return world;
}

export function inPond(world, x, y, pad = 0) {
  const dx = (x - world.pond.x) / (world.pond.rx + pad), dy = (y - world.pond.y) / (world.pond.ry + pad);
  return dx * dx + dy * dy < 1;
}

export function nearestResource(world, x, y, maxD) {
  let best = null, bd = maxD;
  for (const arr of [world.trees, world.rocks, world.bushes]) {
    for (const r of arr) {
      if (r.amount <= 0) continue;
      const d = dist(r.x, r.y, x, y);
      if (d < bd) { bd = d; best = r; }
    }
  }
  return best;
}

export function resourceName(r) { return r.kind === 'tree' ? '木材' : r.kind === 'rock' ? '石块' : '浆果'; }
export function resourceYield(r) { return r.kind === 'tree' ? 3 : 2; }

export function tickRegrow(world, dt) {
  for (const arr of [world.trees, world.rocks, world.bushes]) {
    for (const r of arr) {
      if (r.amount <= 0) {
        r.regrow -= dt;
        if (r.regrow <= 0) { r.amount = r.max; r.regrow = 0; }
      }
    }
  }
}

// Push a circular entity out of the pond, walls and solid resources, and clamp to the world.
export function collideWorld(world, ent, r, buildings) {
  ent.x = Math.max(30, Math.min(WORLD_W - 30, ent.x));
  ent.y = Math.max(30, Math.min(WORLD_H - 30, ent.y));
  const p = world.pond;
  const nx = (ent.x - p.x) / (p.rx + r), ny = (ent.y - p.y) / (p.ry + r);
  const len = Math.hypot(nx, ny);
  if (len < 1 && len > 0.0001) {
    ent.x = p.x + (nx / len) * (p.rx + r);
    ent.y = p.y + (ny / len) * (p.ry + r);
  }
  if (buildings) {
    for (const b of buildings) {
      if (b.type !== 'wall') continue;
      const cx = Math.max(b.x - b.w / 2, Math.min(ent.x, b.x + b.w / 2));
      const cy = Math.max(b.y - b.h / 2, Math.min(ent.y, b.y + b.h / 2));
      const d = dist(ent.x, ent.y, cx, cy);
      if (d < r && d > 0.0001) { ent.x += (ent.x - cx) / d * (r - d); ent.y += (ent.y - cy) / d * (r - d); }
    }
  }
  for (const arr of [world.trees, world.rocks]) {
    for (const res of arr) {
      if (res.amount <= 0) continue;
      const rr = r + res.r * 0.55;
      const d = dist(ent.x, ent.y, res.x, res.y);
      if (d < rr && d > 0.0001) { ent.x += (ent.x - res.x) / d * (rr - d); ent.y += (ent.y - res.y) / d * (rr - d); }
    }
  }
}

function ellipse(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

export function drawGround(ctx, world, cam, view, time) {
  const x0 = cam.x - view.w / 2 - 60, y0 = cam.y - view.h / 2 - 60, x1 = cam.x + view.w / 2 + 60, y1 = cam.y + view.h / 2 + 60;
  ctx.fillStyle = '#79a854';
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (const p of world.patches) {
    if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) continue;
    ctx.fillStyle = p.c; ellipse(ctx, p.x, p.y, p.rx, p.ry);
  }
  for (const b of world.blades) {
    if (b.x < x0 || b.x > x1 || b.y < y0 || b.y > y1) continue;
    ctx.strokeStyle = b.c; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + 1.5, b.y - b.l); ctx.stroke();
  }
  for (const f of world.flowers) {
    if (f.x < x0 || f.x > x1 || f.y < y0 || f.y > y1) continue;
    ctx.fillStyle = f.c; circle(ctx, f.x, f.y, 2.4);
  }
  const p = world.pond;
  ctx.fillStyle = '#cbb37a'; ellipse(ctx, p.x, p.y, p.rx + 14, p.ry + 12);
  ctx.fillStyle = '#4d8fd1'; ellipse(ctx, p.x, p.y, p.rx, p.ry);
  ctx.fillStyle = '#6fb2e8'; ellipse(ctx, p.x - 30, p.y - 20, p.rx * 0.72, p.ry * 0.62);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const rr = 40 + ((time * 14 + i * 55) % 170);
    ctx.beginPath(); ctx.ellipse(p.x + 40, p.y + 10, rr, rr * 0.6, 0, 0.3, Math.PI - 0.3); ctx.stroke();
  }
}

export function drawResource(ctx, r, time) {
  if (r.kind === 'tree') {
    const s = r.s;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ellipse(ctx, r.x, r.y + 16 * s, 22 * s, 8 * s);
    if (r.amount <= 0) {
      ctx.fillStyle = '#8a6b46'; circle(ctx, r.x, r.y, 10 * s);
      ctx.fillStyle = '#b08d5f'; circle(ctx, r.x, r.y, 6.5 * s);
      return;
    }
    const sway = Math.sin(time * 0.8 + r.x) * 1.6;
    ctx.fillStyle = '#7a5230'; ctx.fillRect(r.x - 4 * s, r.y - 4, 8 * s, 22 * s);
    ctx.fillStyle = '#2f6b2f'; circle(ctx, r.x - 12 * s + sway, r.y - 6 * s, 15 * s);
    ctx.fillStyle = '#2f6b2f'; circle(ctx, r.x + 12 * s + sway, r.y - 6 * s, 15 * s);
    ctx.fillStyle = '#3a7d3a'; circle(ctx, r.x + sway, r.y - 16 * s, 20 * s);
    ctx.fillStyle = '#4a8f4a'; circle(ctx, r.x + sway, r.y - 30 * s, 13 * s);
  } else if (r.kind === 'rock') {
    const s = r.s;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ellipse(ctx, r.x, r.y + 12 * s, 20 * s, 7 * s);
    if (r.amount <= 0) { ctx.fillStyle = '#8b9096'; ellipse(ctx, r.x, r.y, 12 * s, 8 * s); return; }
    ctx.fillStyle = '#9aa0a6'; ellipse(ctx, r.x, r.y, 22 * s, 16 * s);
    ctx.fillStyle = '#c3c8cc'; ellipse(ctx, r.x - 5 * s, r.y - 5 * s, 11 * s, 7 * s);
    ctx.fillStyle = '#7d838a'; circle(ctx, r.x + 8 * s, r.y + 4 * s, 3.5 * s);
  } else {
    const s = r.s;
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ellipse(ctx, r.x, r.y + 12 * s, 18 * s, 7 * s);
    ctx.fillStyle = '#2e6b34'; circle(ctx, r.x - 8 * s, r.y, 12 * s);
    ctx.fillStyle = '#357c3c'; circle(ctx, r.x + 8 * s, r.y, 12 * s);
    ctx.fillStyle = '#2a5e2e'; circle(ctx, r.x, r.y - 8 * s, 13 * s);
    if (r.amount > 0) {
      ctx.fillStyle = '#e5484d';
      const n = r.amount * 3;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r.x;
        circle(ctx, r.x + Math.cos(a) * 11 * s, r.y - 2 + Math.sin(a) * 8 * s, 3 * s);
      }
    }
  }
}
