// Wolves: stalk at dusk, hunt at night, flee at dawn. Lit campfires repel them.
import { collideWorld } from './world.js';
import { phaseAt } from './daynight.js';
import { addFloater } from './hud.js';

export function spawnWolves(g, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = 550 + Math.random() * 150;
    const w = {
      x: g.player.x + Math.cos(a) * d,
      y: g.player.y + Math.sin(a) * d,
      angle: 0, biteCd: 0, retreat: 0, fade: 0,
      orbitDir: Math.random() < 0.5 ? 1 : -1, orbitA: Math.random() * Math.PI * 2,
      seed: Math.random() * 10,
    };
    w.x = Math.max(40, Math.min(2360, w.x));
    w.y = Math.max(40, Math.min(1760, w.y));
    g.wolves.push(w);
  }
}

function nearestLitFire(g, x, y) {
  for (const b of g.buildings) {
    if (b.type === 'campfire' && b.lit && Math.hypot(b.x - x, b.y - y) < 260) return b;
  }
  return null;
}

export function updateWolves(g, dt) {
  const phase = phaseAt(g.time);
  const p = g.player;
  for (let i = g.wolves.length - 1; i >= 0; i--) {
    const w = g.wolves[i];
    w.biteCd -= dt;
    const dx = p.x - w.x, dy = p.y - w.y;
    const d = Math.hypot(dx, dy) || 0.001;
    if (phase === 'dawn' || phase === 'day') {
      w.fade += dt;
      w.x += (-dx / d) * 150 * dt;
      w.y += (-dy / d) * 150 * dt;
      if (w.fade > 2.5) g.wolves.splice(i, 1);
      continue;
    }
    if (w.retreat > 0) {
      w.retreat -= dt;
      w.x += (-dx / d) * 130 * dt;
      w.y += (-dy / d) * 130 * dt;
    } else if (phase === 'dusk') {
      if (d > 420) { w.x += (dx / d) * 48 * dt; w.y += (dy / d) * 48 * dt; }
      else if (d < 340) { w.x += (-dx / d) * 30 * dt; w.y += (-dy / d) * 30 * dt; }
      else {
        w.orbitA += dt * 0.25 * w.orbitDir;
        const tx = p.x + Math.cos(w.orbitA) * 380, ty = p.y + Math.sin(w.orbitA) * 380;
        w.x += (tx - w.x) * Math.min(1, dt * 1.2);
        w.y += (ty - w.y) * Math.min(1, dt * 1.2);
      }
    } else {
      const fire = nearestLitFire(g, w.x, w.y);
      if (fire) {
        w.orbitA += dt * 0.3 * w.orbitDir;
        const tx = fire.x + Math.cos(w.orbitA) * 255, ty = fire.y + Math.sin(w.orbitA) * 255;
        w.x += (tx - w.x) * Math.min(1, dt * 1.5);
        w.y += (ty - w.y) * Math.min(1, dt * 1.5);
      } else if (d > 38) {
        w.x += (dx / d) * 102 * dt;
        w.y += (dy / d) * 102 * dt;
      } else if (w.biteCd <= 0) {
        g.health -= 12;
        g.flash = 0.4;
        g.audio.play('hurt');
        addFloater(g, p.x, p.y - 32, '-12 生命', '#ff6b6b');
        p.x += (dx / d) * 26;
        p.y += (dy / d) * 26;
        w.biteCd = 1.4;
        w.retreat = 0.5;
      }
    }
    w.angle = Math.atan2(p.y - w.y, p.x - w.x);
    collideWorld(g.world, w, 14, g.buildings);
  }
}

export function drawWolves(ctx, g, time) {
  const night = phaseAt(g.time) === 'night' || phaseAt(g.time) === 'dusk';
  for (const w of g.wolves) {
    ctx.save();
    if (w.fade > 0) ctx.globalAlpha = Math.max(0, 1 - w.fade / 2.5);
    ctx.translate(w.x, w.y);
    ctx.rotate(w.angle);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 10, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
    const legSwing = Math.sin(time * 10 + w.seed) * 4;
    ctx.strokeStyle = '#565d66'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-10, 4); ctx.lineTo(-12 + legSwing, 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(12 - legSwing, 12); ctx.stroke();
    // tail
    ctx.strokeStyle = '#6f7680'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(-32, -6 + Math.sin(time * 6 + w.seed) * 4); ctx.stroke();
    // body
    ctx.fillStyle = '#6f7680';
    ctx.beginPath(); ctx.ellipse(0, 0, 24, 11, 0, 0, Math.PI * 2); ctx.fill();
    // head
    ctx.fillStyle = '#7d838d';
    ctx.beginPath(); ctx.arc(20, 0, 9.5, 0, Math.PI * 2); ctx.fill();
    // ears
    ctx.fillStyle = '#565d66';
    ctx.beginPath(); ctx.moveTo(15, -8); ctx.lineTo(18, -15); ctx.lineTo(21, -8); ctx.fill();
    ctx.beginPath(); ctx.moveTo(22, -8); ctx.lineTo(25, -15); ctx.lineTo(27, -7); ctx.fill();
    // snout
    ctx.fillStyle = '#5a6068';
    ctx.beginPath(); ctx.ellipse(28, 1, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    // glowing eyes at night
    if (night) {
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(22, -4, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(22, 3, 1.8, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#222';
      ctx.beginPath(); ctx.arc(22, -3.5, 1.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}
