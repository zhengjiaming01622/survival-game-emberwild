// Building: campfires (from a crafted kit) and wooden walls.
import { inPond } from './world.js';
import { toast, addFloater } from './hud.js';

export const WALL_COST = 4;

export function canPlace(g, type, x, y) {
  const p = g.player;
  if (Math.hypot(x - p.x, y - p.y) > 320) return { ok: false, reason: '离你太远了，走近一点再建' };
  if (inPond(g.world, x, y, 20)) return { ok: false, reason: '不能建在水里' };
  for (const b of g.buildings) {
    if (Math.hypot(b.x - x, b.y - y) < 70) return { ok: false, reason: '这里太挤了' };
  }
  for (const arr of [g.world.trees, g.world.rocks, g.world.bushes]) {
    for (const r of arr) {
      if (Math.hypot(r.x - x, r.y - y) < r.r + 30) return { ok: false, reason: '被树木挡住了' };
    }
  }
  if (type === 'campfire' && g.inv.kit < 1) return { ok: false, reason: '需要先制作篝火套件（5木+3石）' };
  if (type === 'wall' && g.inv.wood < WALL_COST) return { ok: false, reason: '木墙需要 4 木材' };
  return { ok: true };
}

export function placeBuilding(g, type, x, y) {
  const chk = canPlace(g, type, x, y);
  if (!chk.ok) { toast(g, chk.reason); g.audio.play('deny'); return false; }
  if (type === 'campfire') {
    g.inv.kit -= 1;
    g.buildings.push({ type: 'campfire', x, y, fuel: 150, lit: true });
    addFloater(g, x, y - 32, '篝火点燃了', '#ffd27a');
  } else {
    g.inv.wood -= WALL_COST;
    g.buildings.push({ type: 'wall', x, y, w: 48, h: 48 });
    addFloater(g, x, y - 32, '木墙立起来了', '#ffd27a');
  }
  g.stats.built += 1;
  g.audio.play('build');
  return true;
}

export function updateCampfires(g, dt) {
  for (const b of g.buildings) {
    if (b.type !== 'campfire' || !b.lit) continue;
    b.fuel -= dt;
    if (b.fuel <= 0) {
      if (g.inv.wood > 0) { g.inv.wood -= 1; b.fuel = 150; }
      else { b.lit = false; toast(g, '篝火熄灭了！靠近它按 E 点燃（需要 1 木材）'); }
    }
  }
}

export function nearestUnlitFire(g) {
  const p = g.player;
  for (const b of g.buildings) {
    if (b.type === 'campfire' && !b.lit && Math.hypot(b.x - p.x, b.y - p.y) < 80) return b;
  }
  return null;
}

export function relightFire(g, fire) {
  if (g.inv.wood <= 0) { toast(g, '没有木材，无法点燃篝火'); g.audio.play('deny'); return false; }
  g.inv.wood -= 1;
  fire.lit = true;
  fire.fuel = 150;
  g.audio.play('build');
  addFloater(g, fire.x, fire.y - 32, '篝火重新点燃', '#ffd27a');
  return true;
}

function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

export function drawBuilding(ctx, b, time) {
  if (b.type === 'campfire') {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(b.x, b.y + 14, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8b9096';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      circle(ctx, b.x + Math.cos(a) * 20, b.y + Math.sin(a) * 14, 4.5);
    }
    ctx.strokeStyle = b.lit ? '#6b4423' : '#5d5d5d'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(b.x - 12, b.y + 6); ctx.lineTo(b.x + 12, b.y - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(b.x + 12, b.y + 6); ctx.lineTo(b.x - 12, b.y - 4); ctx.stroke();
    if (b.lit) {
      const f = 1 + Math.sin(time * 9 + b.x) * 0.15 + Math.sin(time * 23 + b.y) * 0.08;
      ctx.fillStyle = '#ff7a2a';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y - 26 * f);
      ctx.quadraticCurveTo(b.x + 11, b.y - 6, b.x, b.y + 4);
      ctx.quadraticCurveTo(b.x - 11, b.y - 6, b.x, b.y - 26 * f);
      ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y - 16 * f);
      ctx.quadraticCurveTo(b.x + 6, b.y - 2, b.x, b.y + 3);
      ctx.quadraticCurveTo(b.x - 6, b.y - 2, b.x, b.y - 16 * f);
      ctx.fill();
      ctx.fillStyle = 'rgba(200,200,200,0.5)';
      const rise = (time * 18 + b.x) % 46;
      circle(ctx, b.x + 4, b.y - 34 - rise, 3.5);
    }
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(b.x - b.w / 2 + 3, b.y - b.h / 2 + 4, b.w, b.h);
    ctx.fillStyle = '#8a6b46';
    ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
    ctx.fillStyle = '#a8845a';
    ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, 7);
    ctx.strokeStyle = '#6b4e2e'; ctx.lineWidth = 2;
    for (const yy of [-8, 8]) {
      ctx.beginPath(); ctx.moveTo(b.x - b.w / 2, b.y + yy); ctx.lineTo(b.x + b.w / 2, b.y + yy); ctx.stroke();
    }
    ctx.fillStyle = '#6b4e2e';
    ctx.fillRect(b.x - b.w / 2 - 2, b.y - b.h / 2 - 2, 6, b.h + 4);
    ctx.fillRect(b.x + b.w / 2 - 4, b.y - b.h / 2 - 2, 6, b.h + 4);
  }
}

export function drawBuildings(ctx, g, time) {
  for (const b of g.buildings) drawBuilding(ctx, b, time);
}
