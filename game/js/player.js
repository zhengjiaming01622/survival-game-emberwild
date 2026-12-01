// Player movement, animation and gathering.
import { collideWorld, nearestResource, resourceName, resourceYield } from './world.js';
import { addFloater, toast } from './hud.js';

export function createPlayer(x, y) {
  return { x, y, r: 16, faceX: 0, faceY: 1, moving: false, walk: 0, gathering: false, gatherTarget: null, gatherProgress: 0, speed: 195 };
}

export function updatePlayer(g, dt) {
  const p = g.player, k = g.keys;
  let dx = 0, dy = 0;
  if (k['KeyA'] || k['ArrowLeft']) dx -= 1;
  if (k['KeyD'] || k['ArrowRight']) dx += 1;
  if (k['KeyW'] || k['ArrowUp']) dy -= 1;
  if (k['KeyS'] || k['ArrowDown']) dy += 1;
  p.moving = dx !== 0 || dy !== 0;
  if (p.moving) {
    const len = Math.hypot(dx, dy);
    dx /= len; dy /= len;
    p.faceX = dx; p.faceY = dy;
    p.walk += dt * 11;
    p.x += dx * p.speed * dt;
    p.y += dy * p.speed * dt;
    collideWorld(g.world, p, p.r, g.buildings);
  }
}

export function updateGather(g, dt) {
  const p = g.player;
  const near = nearestResource(g.world, p.x, p.y, 90);
  g.nearResource = near;
  const want = g.keys['KeyE'] && near && !g.nearFire;
  if (want) {
    if (p.gatherTarget !== near) { p.gatherTarget = near; p.gatherProgress = 0; }
    p.gathering = true;
    p.gatherProgress += dt / 0.7;
    if (p.gatherProgress >= 1) {
      const y = resourceYield(near), name = resourceName(near);
      near.amount -= 1;
      if (near.amount <= 0) near.regrow = near.kind === 'tree' ? 45 : near.kind === 'rock' ? 60 : 30;
      if (near.kind === 'tree') g.inv.wood += y;
      else if (near.kind === 'rock') g.inv.stone += y;
      else g.inv.berry += y;
      g.stats.gathered += y;
      g.audio.play('gather');
      addFloater(g, near.x, near.y - 34, `+${y} ${name}`, '#ffffff');
      p.gatherProgress = 0; p.gatherTarget = null; p.gathering = false;
      if (near.amount <= 0) toast(g, `${name}采完了，过一会儿会重新长出来`);
    }
  } else {
    p.gathering = false; p.gatherProgress = 0; p.gatherTarget = null;
  }
}

function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

export function drawPlayer(ctx, p, time) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 14, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
  const bob = p.moving ? Math.sin(p.walk) * 2 : 0;
  const step = p.moving ? Math.sin(p.walk) * 4 : 0;
  // feet
  ctx.fillStyle = '#3a2e22';
  circle(ctx, p.x - 6 + step * 0.4, p.y + 12, 4);
  circle(ctx, p.x + 6 - step * 0.4, p.y + 12, 4);
  // body (teal coat)
  ctx.fillStyle = '#2e7f8f';
  ctx.beginPath(); ctx.arc(p.x, p.y + bob * 0.4, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#256b7a';
  ctx.fillRect(p.x - 14, p.y - 2 + bob * 0.4, 28, 7);
  // head
  const hx = p.x + p.faceX * 4, hy = p.y - 16 + p.faceY * 2 + bob * 0.4;
  ctx.fillStyle = '#f2c79b'; circle(ctx, hx, hy, 9.5);
  ctx.fillStyle = '#5a3a22';
  ctx.beginPath(); ctx.arc(hx, hy - 2, 9.5, Math.PI, Math.PI * 2); ctx.fill();
  // eyes
  ctx.fillStyle = '#222';
  circle(ctx, hx + p.faceX * 3 - 3, hy + p.faceY * 2, 1.4);
  circle(ctx, hx + p.faceX * 3 + 3, hy + p.faceY * 2, 1.4);
  // gathering swing (small axe)
  if (p.gathering && p.gatherTarget) {
    const a = Math.sin(p.gatherProgress * Math.PI) * 0.9 - 0.4;
    const sx = p.x + p.faceX * 10, sy = p.y + bob * 0.4;
    const ex = sx + Math.cos(a + Math.atan2(p.faceY, p.faceX)) * 26;
    const ey = sy + Math.sin(a + Math.atan2(p.faceY, p.faceX)) * 26;
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = '#9aa0a6';
    ctx.beginPath(); ctx.arc(ex, ey, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  // gather progress ring
  if (p.gathering && p.gatherTarget) {
    const t = p.gatherTarget;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(t.x, t.y - 40, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffd27a';
    ctx.beginPath(); ctx.arc(t.x, t.y - 40, 14, -Math.PI / 2, -Math.PI / 2 + p.gatherProgress * Math.PI * 2); ctx.stroke();
  }
}
