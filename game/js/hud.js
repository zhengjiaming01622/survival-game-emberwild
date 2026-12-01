// HUD: DOM readouts, prompts, toasts, banners, floating combat text.
import { phaseAt, phaseLabel, clockAt } from './daynight.js';
import { canCraftKit } from './inventory.js';
import { WALL_COST } from './crafting.js';

function $(id) { return document.getElementById(id); }

export function toast(g, msg) {
  const box = $('toasts');
  if (!box) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  box.appendChild(el);
  while (box.children.length > 3) box.removeChild(box.firstChild);
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 3400);
}

export function addFloater(g, x, y, text, color) {
  g.floaters.push({ x, y, text, life: 1.4, max: 1.4, color });
}

let bannerTimer = null;
export function showBanner(g, text) {
  const el = $('banner');
  if (!el) return;
  el.textContent = text;
  el.classList.add('show');
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.remove('show'), 4200);
}

export function updateHUD(g) {
  const hp = Math.max(0, Math.round(g.health));
  const hu = Math.max(0, Math.round(g.hunger));
  const hpFill = $('hpFill'), huFill = $('huFill');
  if (hpFill) { hpFill.style.width = hp + '%'; hpFill.classList.toggle('low', hp < 30); }
  if (huFill) { huFill.style.width = hu + '%'; huFill.classList.toggle('low', hu < 25); }
  const hpText = $('hpText'); if (hpText) hpText.textContent = String(hp);
  const huText = $('huText'); if (huText) huText.textContent = String(hu);
  const clockText = $('clockText'); if (clockText) clockText.textContent = `第 ${g.day} 天 ${clockAt(g.time)}`;
  const phaseText = $('phaseText'); if (phaseText) phaseText.textContent = phaseLabel(phaseAt(g.time));
  const phase = phaseAt(g.time);
  const obj = $('objText');
  if (obj) {
    obj.textContent =
      phase === 'day' ? '白天：采集木材、石块和浆果' :
      phase === 'dawn' ? '清晨：新的一天，继续收集物资' :
      phase === 'dusk' ? '黄昏：建造篝火和木墙，野狼快来了' :
      '夜晚：待在篝火光圈内，小心野狼';
  }
  const setCount = (id, v) => { const el = $(id); if (el) el.textContent = String(v); };
  setCount('woodCount', g.inv.wood);
  setCount('stoneCount', g.inv.stone);
  setCount('berryCount', g.inv.berry);
  setCount('kitCount', g.inv.kit);
  const craftBtn = $('craftKitBtn'); if (craftBtn) craftBtn.disabled = !canCraftKit(g.inv);
  const fireBtn = $('buildCampfireBtn');
  if (fireBtn) { fireBtn.disabled = g.inv.kit < 1; fireBtn.classList.toggle('active', g.buildMode === 'campfire'); }
  const wallBtn = $('buildWallBtn');
  if (wallBtn) { wallBtn.disabled = g.inv.wood < WALL_COST; wallBtn.classList.toggle('active', g.buildMode === 'wall'); }
  const slotKit = $('slot-kit'); if (slotKit) slotKit.classList.toggle('selected', g.buildMode === 'campfire');

  const prompt = $('prompt');
  if (prompt) {
    let msg = 'WASD 移动 · 按住 E 采集 · F 吃浆果 · B 建造';
    if (g.buildMode === 'campfire') msg = '点击地面放置篝火（光圈内野狼不敢靠近），按 B 取消';
    else if (g.buildMode === 'wall') msg = '点击地面放置木墙（4木），按 B 取消';
    else if (g.nearFire) msg = '按 E 点燃篝火（消耗 1 木材）';
    else if (g.nearResource) {
      const name = g.nearResource.kind === 'tree' ? '树木' : g.nearResource.kind === 'rock' ? '石块' : '浆果丛';
      msg = `按住 E 采集${name}`;
    } else if (phase === 'night' && !g.buildings.some((b) => b.type === 'campfire' && b.lit)) msg = '夜晚来临！尽快建造篝火，否则野狼会扑上来';
    prompt.textContent = msg;
  }
}
