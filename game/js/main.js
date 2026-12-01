// Emberwild — main loop, input, camera, scene presets for screenshots.
import { createWorld, drawGround, drawResource, tickRegrow } from './world.js';
import { createPlayer, updatePlayer, updateGather, drawPlayer } from './player.js';
import { DAY_LEN, phaseAt, clockAt, drawLighting } from './daynight.js';
import { createInventory, craftKit, eatBerry } from './inventory.js';
import { placeBuilding, canPlace, drawBuilding, updateCampfires, nearestUnlitFire, relightFire } from './crafting.js';
import { spawnWolves, updateWolves, drawWolves } from './enemies.js';
import { toast, addFloater, updateHUD, showBanner } from './hud.js';
import { createAudio } from './audio.js';

const SEED = 20261201;
let g = null;

function $(id) { return document.getElementById(id); }

function newGame(scene) {
  const canvas = $('game');
  const world = createWorld(SEED);
  g = {
    canvas, ctx: canvas.getContext('2d'), world,
    view: { w: 0, h: 0 },
    player: createPlayer(600, 500),
    cam: { x: 600, y: 500 },
    time: 20, day: 1,
    health: 100, hunger: 100,
    inv: createInventory(),
    buildings: [], wolves: [],
    keys: {}, mouse: { x: 0, y: 0, wx: 0, wy: 0 },
    buildMode: null, started: false, over: false,
    floaters: [], flash: 0,
    stats: { gathered: 0, built: 0, eaten: 0 },
    audio: createAudio(),
    nearResource: null, nearFire: null,
    duskHowled: false, nightWarned: false, lastPhase: 'day',
    lightCanvas: null,
    scene: scene || null,
  };
  resize();
  if (scene) applyScene(g, scene);
  return g;
}

// Free placement used only by screenshot scene presets (no cost).
function placeFree(type, x, y) {
  if (type === 'campfire') g.buildings.push({ type: 'campfire', x, y, fuel: 150, lit: true });
  else g.buildings.push({ type: 'wall', x, y, w: 48, h: 48 });
}

// ?scene=day|dusk|night|morning sets up a fixed, deterministic state for screenshots.
// These are real renders of the game's own code — only the starting state is preset.
function applyScene(g, name) {
  const p = g.player;
  if (name === 'day') {
    g.time = 40; // 10:00, bright day
    g.inv = { wood: 6, stone: 4, berry: 3, kit: 0 };
    const t = g.world.trees[3];
    p.x = t.x + 95; p.y = t.y + 45;
  } else if (name === 'dusk') {
    g.time = 112; // ~17:30, dusk
    g.inv = { wood: 12, stone: 8, berry: 5, kit: 1 };
    placeFree('campfire', p.x + 110, p.y + 60);
    placeFree('wall', p.x - 70, p.y - 60);
    placeFree('wall', p.x - 130, p.y + 10);
    placeFree('wall', p.x + 10, p.y - 110);
    spawnWolves(g, 1);
    const w = g.wolves[0];
    w.x = p.x + 430; w.y = p.y - 160;
  } else if (name === 'night') {
    g.time = 158; // ~22:00, deep night
    g.health = 78; g.hunger = 55;
    g.inv = { wood: 8, stone: 5, berry: 4, kit: 0 };
    placeFree('campfire', p.x + 40, p.y + 30);
    placeFree('wall', p.x - 90, p.y - 90);
    placeFree('wall', p.x + 150, p.y - 90);
    placeFree('wall', p.x - 90, p.y + 140);
    placeFree('wall', p.x + 150, p.y + 140);
    spawnWolves(g, 3);
    const fire = g.buildings[0];
    g.wolves.forEach((w, i) => {
      const a = [0.4, 2.4, 4.4][i];
      w.x = fire.x + Math.cos(a) * 255;
      w.y = fire.y + Math.sin(a) * 255;
      w.orbitA = a;
    });
  } else if (name === 'morning') {
    g.day = 2; g.time = 2; // 06:10, second morning
    g.health = 92; g.hunger = 70;
    g.inv = { wood: 10, stone: 6, berry: 6, kit: 1 };
    placeFree('campfire', p.x + 90, p.y + 50);
    placeFree('wall', p.x - 80, p.y - 70);
    placeFree('wall', p.x + 170, p.y - 60);
    placeFree('wall', p.x - 60, p.y + 130);
    spawnWolves(g, 2);
    g.wolves.forEach((w, i) => { w.x = p.x + (i === 0 ? 320 : -300); w.y = p.y - 180; w.fade = 0.4; });
  }
  g.cam.x = p.x; g.cam.y = p.y;
}

function resize() {
  if (!g) return;
  const wrap = $('wrap');
  const w = wrap.clientWidth, h = wrap.clientHeight;
  if (g.canvas.width !== w || g.canvas.height !== h) {
    g.canvas.width = w; g.canvas.height = h;
  }
  g.view.w = w; g.view.h = h;
}

function onDawn() {
  g.day += 1;
  g.health = Math.min(100, g.health + 5);
  g.audio.play('dawn');
  showBanner(g, `你活过了第 ${g.day - 1} 夜！`);
  toast(g, `第 ${g.day} 天开始了，狼群会变得更多`);
}

function gameOver() {
  g.over = true;
  g.health = 0;
  const s = g.stats;
  $('overStats').textContent = `活到了第 ${g.day} 天 · 采集 ${s.gathered} 份物资 · 建造 ${s.built} 次 · 吃掉 ${s.eaten} 颗浆果`;
  $('overOverlay').classList.remove('hidden');
}

function update(dt) {
  g.time += dt;
  if (g.time >= DAY_LEN) { g.time -= DAY_LEN; onDawn(); }
  const phase = phaseAt(g.time);
  if (phase !== g.lastPhase) {
    if (phase === 'dusk' && !g.duskHowled) {
      g.duskHowled = true;
      g.audio.play('howl');
      spawnWolves(g, Math.min(1 + g.day, 5));
      toast(g, '黄昏了，野狼出没……尽快回到篝火边');
    }
    if (phase === 'night' && !g.nightWarned) {
      g.nightWarned = true;
      toast(g, '夜晚降临，野狼正在逼近！');
    }
    if (phase === 'dawn') { g.duskHowled = false; g.nightWarned = false; }
    g.lastPhase = phase;
  }
  g.hunger -= dt * (100 / 240);
  if (g.hunger <= 0) {
    g.hunger = 0;
    g.health -= dt * 2;
  }
  if (g.health <= 0) { gameOver(); return; }
  updatePlayer(g, dt);
  g.nearFire = nearestUnlitFire(g);
  updateGather(g, dt);
  updateCampfires(g, dt);
  updateWolves(g, dt);
  tickRegrow(g.world, dt);
  const p = g.player;
  g.cam.x += (p.x - g.cam.x) * Math.min(1, dt * 5);
  g.cam.y += (p.y - g.cam.y) * Math.min(1, dt * 5);
  for (let i = g.floaters.length - 1; i >= 0; i--) {
    const f = g.floaters[i];
    f.life -= dt; f.y -= dt * 26;
    if (f.life <= 0) g.floaters.splice(i, 1);
  }
  if (g.flash > 0) g.flash = Math.max(0, g.flash - dt);
  updateHUD(g);
}

function render() {
  resize();
  const ctx = g.ctx, { w, h } = g.view;
  ctx.clearRect(0, 0, w, h);
  const now = performance.now() / 1000;
  ctx.save();
  ctx.translate(w / 2 - g.cam.x, h / 2 - g.cam.y);
  drawGround(ctx, g.world, g.cam, g.view, now);
  const drawables = [];
  for (const arr of [g.world.trees, g.world.rocks, g.world.bushes]) {
    for (const r of arr) drawables.push({ y: r.y, fn: () => drawResource(ctx, r, now) });
  }
  for (const b of g.buildings) drawables.push({ y: b.y, fn: () => drawBuilding(ctx, b, now) });
  drawables.push({ y: g.player.y, fn: () => drawPlayer(ctx, g.player, now) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();
  drawWolves(ctx, g, now);
  for (const f of g.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.max);
    ctx.font = 'bold 15px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  }
  // build ghost preview
  if (g.buildMode) {
    const mx = Math.round(g.mouse.wx / 10) * 10, my = Math.round(g.mouse.wy / 10) * 10;
    const chk = canPlace(g, g.buildMode, mx, my);
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = chk.ok ? '#7ddc7d' : '#e5484d';
    if (g.buildMode === 'campfire') {
      ctx.beginPath(); ctx.arc(mx, my, 22, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.25;
      ctx.beginPath(); ctx.arc(mx, my, 250, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.fillRect(mx - 24, my - 24, 48, 48);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  drawLighting(ctx, g);
  if (g.flash > 0) {
    ctx.fillStyle = `rgba(229,72,77,${g.flash * 0.45})`;
    ctx.fillRect(0, 0, w, h);
  }
}

let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!g) return;
  if (g.started && !g.over) update(dt);
  render();
}

function cycleBuildMode() {
  g.buildMode = g.buildMode === null ? 'campfire' : g.buildMode === 'campfire' ? 'wall' : null;
  if (g.buildMode) toast(g, g.buildMode === 'campfire' ? '放置篝火：点击地面（需要 1 个篝火套件）' : '放置木墙：点击地面（需要 4 木材）');
}

function bindInput() {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) { g.keys[e.code] = true; return; }
    g.keys[e.code] = true;
    g.audio.ensure();
    if (!g.started || g.over) {
      if (e.code === 'KeyR' && g.over) restart();
      return;
    }
    if (e.code === 'KeyF') eatBerry(g);
    else if (e.code === 'KeyB') cycleBuildMode();
    else if (e.code === 'Digit1') { g.buildMode = 'campfire'; }
    else if (e.code === 'Digit2') { g.buildMode = 'wall'; }
    else if (e.code === 'Digit3') eatBerry(g);
    else if (e.code === 'KeyM') toggleMute();
    else if (e.code === 'KeyE' && g.nearFire) relightFire(g, g.nearFire);
    else if (e.code === 'Escape') g.buildMode = null;
  });
  window.addEventListener('keyup', (e) => { g.keys[e.code] = false; });
  const canvas = $('game');
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    g.mouse.x = e.clientX - rect.left;
    g.mouse.y = e.clientY - rect.top;
    g.mouse.wx = g.mouse.x + g.cam.x - g.view.w / 2;
    g.mouse.wy = g.mouse.y + g.cam.y - g.view.h / 2;
  });
  canvas.addEventListener('mousedown', (e) => {
    g.audio.ensure();
    if (!g.started || g.over) return;
    const rect = canvas.getBoundingClientRect();
    const wx = e.clientX - rect.left + g.cam.x - g.view.w / 2;
    const wy = e.clientY - rect.top + g.cam.y - g.view.h / 2;
    if (g.buildMode) {
      if (placeBuilding(g, g.buildMode, wx, wy)) g.buildMode = null;
    }
  });
  $('startBtn').addEventListener('click', () => {
    g.audio.ensure();
    g.audio.play('click');
    g.started = true;
    $('startOverlay').classList.add('hidden');
    if (g.scene === 'morning') showBanner(g, '你活过了第 1 夜！');
    toast(g, '白天采集物资，黄昏前建好篝火');
  });
  $('restartBtn').addEventListener('click', () => restart());
  $('muteBtn').addEventListener('click', () => toggleMute());
  $('craftKitBtn').addEventListener('click', () => {
    if (craftKit(g.inv)) { g.audio.play('build'); toast(g, '制作了 1 个篝火套件'); }
    else { g.audio.play('deny'); toast(g, '材料不足：篝火套件需要 5 木材 + 3 石块'); }
    updateHUD(g);
  });
  $('buildCampfireBtn').addEventListener('click', () => { g.buildMode = g.buildMode === 'campfire' ? null : 'campfire'; g.audio.play('click'); });
  $('buildWallBtn').addEventListener('click', () => { g.buildMode = g.buildMode === 'wall' ? null : 'wall'; g.audio.play('click'); });
  $('slot-berry').addEventListener('click', () => { if (g.started) eatBerry(g); });
  $('slot-kit').addEventListener('click', () => { if (g.started) { g.buildMode = g.buildMode === 'campfire' ? null : 'campfire'; g.audio.play('click'); } });
  $('slot-wood').classList.add('clickable');
  $('slot-stone').classList.add('clickable');
  $('slot-berry').classList.add('clickable');
  $('slot-kit').classList.add('clickable');
  window.addEventListener('resize', resize);
}

function toggleMute() {
  g.audio.muted = !g.audio.muted;
  $('muteBtn').textContent = g.audio.muted ? '音效：关' : '音效：开';
}

function restart() {
  const scene = g.scene;
  newGame(scene);
  $('overOverlay').classList.add('hidden');
  if (!scene) $('startOverlay').classList.remove('hidden');
  else { g.started = true; }
}

function init() {
  const params = new URLSearchParams(location.search);
  const scene = params.get('scene');
  newGame(scene);
  bindInput();
  if (scene) {
    g.started = true;
    $('startOverlay').classList.add('hidden');
    if (scene === 'morning') showBanner(g, '你活过了第 1 夜！');
  }
  updateHUD(g);
  requestAnimationFrame(loop);
}

init();
