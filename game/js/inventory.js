// Inventory: wood / stone / berry / campfire kit.
import { toast, addFloater } from './hud.js';

export function createInventory() { return { wood: 0, stone: 0, berry: 0, kit: 0 }; }

export const KIT_COST = { wood: 5, stone: 3 };

export function canCraftKit(inv) { return inv.wood >= KIT_COST.wood && inv.stone >= KIT_COST.stone; }

export function craftKit(inv) {
  if (!canCraftKit(inv)) return false;
  inv.wood -= KIT_COST.wood;
  inv.stone -= KIT_COST.stone;
  inv.kit += 1;
  return true;
}

export function eatBerry(g) {
  const inv = g.inv;
  if (inv.berry <= 0) { toast(g, '没有浆果了，先去灌木丛摘一些'); return false; }
  inv.berry -= 1;
  g.hunger = Math.min(100, g.hunger + 30);
  g.health = Math.min(100, g.health + 4);
  g.stats.eaten += 1;
  g.audio.play('eat');
  addFloater(g, g.player.x, g.player.y - 32, '+30 饥饿', '#ffb347');
  return true;
}
