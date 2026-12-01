// Day/night cycle: clock, phase, darkness, and the lighting overlay.
export const DAY_LEN = 180; // seconds per full day (06:00 -> 24:00)

export function phaseAt(t) {
  if (t < 20) return 'dawn';
  if (t < 100) return 'day';
  if (t < 130) return 'dusk';
  return 'night';
}
export function phaseLabel(p) {
  return p === 'dawn' ? '清晨' : p === 'day' ? '白天' : p === 'dusk' ? '黄昏' : '夜晚';
}
export function clockAt(t) {
  const mins = 6 * 60 + (t / DAY_LEN) * 18 * 60;
  const h = Math.floor(mins / 60) % 24, m = Math.floor(mins % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
export function darknessAt(t) {
  const lerp = (a, b, x) => a + (b - a) * x;
  if (t < 20) return lerp(0.35, 0.04, t / 20);
  if (t < 100) return 0;
  if (t < 130) return lerp(0, 0.6, (t - 100) / 30);
  if (t < 175) return 0.78;
  return lerp(0.78, 0.35, (t - 175) / 5);
}

// Darkness overlay with light holes punched around the player and lit campfires.
export function drawLighting(ctx, g) {
  const dark = darknessAt(g.time);
  if (dark <= 0.01) return;
  const { w, h } = g.view;
  if (!g.lightCanvas) { g.lightCanvas = document.createElement('canvas'); }
  const lc = g.lightCanvas;
  if (lc.width !== w || lc.height !== h) { lc.width = w; lc.height = h; }
  const lctx = lc.getContext('2d');
  lctx.clearRect(0, 0, w, h);
  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = `rgba(5,9,32,${dark})`;
  lctx.fillRect(0, 0, w, h);
  const px = g.player.x - g.cam.x + w / 2, py = g.player.y - g.cam.y + h / 2;
  lctx.globalCompositeOperation = 'destination-out';
  const holes = [{ x: px, y: py, r: 110, a: 0.85 }];
  for (const b of g.buildings) {
    if (b.type === 'campfire' && b.lit) holes.push({ x: b.x - g.cam.x + w / 2, y: b.y - g.cam.y + h / 2, r: 250, a: 1 });
  }
  for (const hole of holes) {
    const grad = lctx.createRadialGradient(hole.x, hole.y, 10, hole.x, hole.y, hole.r);
    grad.addColorStop(0, `rgba(0,0,0,${hole.a})`);
    grad.addColorStop(0.7, `rgba(0,0,0,${hole.a * 0.7})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = grad;
    lctx.beginPath(); lctx.arc(hole.x, hole.y, hole.r, 0, Math.PI * 2); lctx.fill();
  }
  ctx.drawImage(lc, 0, 0);
  // warm fire glow on top
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const b of g.buildings) {
    if (b.type !== 'campfire' || !b.lit) continue;
    const sx = b.x - g.cam.x + w / 2, sy = b.y - g.cam.y + h / 2;
    const flick = 0.14 + Math.sin(performance.now() / 130 + b.x) * 0.03;
    const grad = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190);
    grad.addColorStop(0, `rgba(255,170,60,${flick})`);
    grad.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(sx, sy, 190, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
