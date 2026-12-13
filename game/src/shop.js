// shop.js — the Dock Shack: it buys the day's catch and sells the rod, reel, line and bait that change
// the cast and the fight. It shows what the day was worth and what each upgrade would do, and returns
// its buttons with their rectangles so the game can run the buying; the drawing and the hit-testing
// share one layout, so a button is where it is drawn. It reads the session; it changes nothing itself.

import { BAITS, FIELD, LINES, PALETTE, REELS, RODS } from './config.js';
import { panel, text, fitText } from './render.js';
import { canAfford, dayWorth, gear, unsold } from './state.js';

/** The four gear columns and their tables, with the one-line effect each item changes. */
const COLUMNS = [
  { kind: 'rod', title: 'Rods', list: RODS, effect: (item) => `reach ${Math.round(item.reach * 100)}%` },
  { kind: 'reel', title: 'Reels', list: REELS, effect: (item) => `retrieve ${Math.round(item.reelMul * 100)}%` },
  { kind: 'line', title: 'Lines', list: LINES, effect: (item) => `strength ${Math.round(item.strength * 100)}%` },
  { kind: 'bait', title: 'Baits', list: BAITS, effect: (item) => item.targets.join(' / ') },
];

const CARD_H = 104;
const CARD_GAP = 8;
const GRID_Y = 224;

/** The Shack's layout: the sell and back buttons, and one buy button per gear item. */
export function shopLayout(session) {
  const g = gear(session);
  const colW = (FIELD.width - 120) / 4;
  const buys = [];
  for (let c = 0; c < COLUMNS.length; c += 1) {
    const col = COLUMNS[c];
    const cx = 60 + c * colW;
    for (let i = 0; i < col.list.length; i += 1) {
      const item = col.list[i];
      const y = GRID_Y + i * (CARD_H + CARD_GAP);
      buys.push({
        id: `buy:${col.kind}:${item.id}`,
        kind: col.kind,
        item,
        owned: g[col.kind].id === item.id,
        affordable: canAfford(session, item.price),
        card: { x: cx + 12, y, w: colW - 40, h: CARD_H },
        rect: { x: cx + 20, y: y + 72, w: colW - 56, h: 26 },
      });
    }
  }
  return {
    sell: { x: FIELD.width / 2 - 150, y: 116, w: 300, h: 44 },
    back: { x: FIELD.width / 2 - 120, y: FIELD.height - 54, w: 240, h: 42 },
    buys,
  };
}

/** Draws the Dock Shack over the dimmed water. */
export function drawShop(ctx, session, hover = null) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,12,16,0.74)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.restore();

  panel(ctx, 40, 28, FIELD.width - 80, FIELD.height - 92, { r: 16, fill: 'rgba(9,24,30,0.97)', edge: PALETTE.gold });

  text(ctx, 'The Dock Shack', 68, 72, { size: 28, weight: 'bold', family: "'Palatino Linotype', Georgia, serif", color: PALETTE.text });
  text(ctx, `Purse $${session.money} · day worth $${dayWorth(session)} · ${unsold(session).length} fish in the creel`, 68, 98, { size: 15, color: PALETTE.dim });

  const layout = shopLayout(session);
  const toSell = unsold(session);
  const sellValue = toSell.reduce((sum, e) => sum + e.value, 0);
  const sellEnabled = toSell.length > 0;
  const sellHover = hover === 'sell';
  panel(ctx, layout.sell.x, layout.sell.y, layout.sell.w, layout.sell.h, {
    r: 10,
    fill: sellHover && sellEnabled ? 'rgba(37,86,98,0.96)' : 'rgba(14,36,42,0.95)',
    edge: sellEnabled ? PALETTE.green : PALETTE.panelEdge,
  });
  text(
    ctx,
    sellEnabled ? `Sell today's catch  +$${sellValue}` : 'Nothing left to sell',
    layout.sell.x + layout.sell.w / 2,
    layout.sell.y + layout.sell.h / 2 + 6,
    { size: 16, weight: 'bold', align: 'center', color: sellEnabled ? PALETTE.green : PALETTE.dim },
  );

  const colW = (FIELD.width - 120) / 4;
  const g = gear(session);
  for (let c = 0; c < COLUMNS.length; c += 1) {
    const col = COLUMNS[c];
    const cx = 60 + c * colW;
    text(ctx, col.title, cx + 16, 206, { size: 17, weight: 'bold', color: PALETTE.gold });

    for (let i = 0; i < col.list.length; i += 1) {
      const item = col.list[i];
      const buy = layout.buys.find((b) => b.kind === col.kind && b.item.id === item.id);
      const card = buy.card;
      const owned = buy.owned;
      const buyHover = hover === buy.id;

      panel(ctx, card.x, card.y, card.w, card.h, {
        r: 12,
        fill: owned ? 'rgba(30,60,52,0.8)' : 'rgba(12,32,38,0.85)',
        edge: owned ? PALETTE.green : PALETTE.panelEdge,
      });
      text(ctx, item.name, card.x + 14, card.y + 26, { size: 15, weight: 'bold', color: PALETTE.text });
      text(ctx, col.effect(item), card.x + 14, card.y + 46, { size: 12, color: PALETTE.blue });
      text(ctx, fitText(item.blurb, card.w - 28, 10), card.x + 14, card.y + 64, { size: 10, color: PALETTE.dim });

      const rect = buy.rect;
      if (!owned) {
        panel(ctx, rect.x, rect.y, rect.w, rect.h, {
          r: 8,
          fill: buy.affordable ? (buyHover ? 'rgba(37,86,98,0.96)' : 'rgba(20,48,56,0.95)') : 'rgba(18,32,36,0.6)',
          edge: buy.affordable ? PALETTE.gold : 'rgba(60,90,98,0.5)',
        });
        text(ctx, `Buy  $${item.price}`, rect.x + rect.w / 2, rect.y + 18, {
          size: 13, weight: 'bold', align: 'center',
          color: buy.affordable ? PALETTE.gold : PALETTE.dim,
        });
      } else {
        text(ctx, 'Equipped', rect.x + rect.w / 2, rect.y + 18, { size: 13, weight: 'bold', align: 'center', color: PALETTE.green });
      }
    }
  }

  // A hint line: where the new gear changes the water.
  const g2 = gear(session);
  text(ctx, `On the rod: ${g2.rod.name} · ${g2.reel.name} · ${g2.line.name} · ${g2.bait.name}`, 68, FIELD.height - 74, { size: 13, color: PALETTE.dim });

  const backHover = hover === 'back';
  panel(ctx, layout.back.x, layout.back.y, layout.back.w, layout.back.h, {
    r: 10,
    fill: backHover ? 'rgba(37,86,98,0.96)' : 'rgba(14,36,42,0.95)',
    edge: PALETTE.panelEdge,
  });
  text(ctx, 'Back to the water', layout.back.x + layout.back.w / 2, layout.back.y + layout.back.h / 2 + 6, { size: 16, weight: 'bold', align: 'center', color: PALETTE.text });
}
