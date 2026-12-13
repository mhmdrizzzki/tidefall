// journal.js — the angler's journal: the day's ledger of every fish caught, with its species, weight,
// what it is worth, and where and when it was taken, and the totals that say what the day was worth. It
// also draws the landing card a fish pops up with the moment it is landed. It reads the session and
// lays out its own Back and Shack buttons for the game to hit-test.

import { FIELD, PALETTE } from './config.js';
import { panel, text, drawFish, fitText } from './render.js';
import { biggestOfDay, dayWeight, dayWorth, gear, spot, hour } from './state.js';
import { speciesById } from './fish.js';

/** The Journal's clickable rectangles. */
export function journalLayout() {
  return {
    back: { x: FIELD.width / 2 - 300, y: FIELD.height - 62, w: 280, h: 44 },
    shop: { x: FIELD.width / 2 + 20, y: FIELD.height - 62, w: 280, h: 44 },
  };
}

/** Draws the journal over the dimmed water. */
export function drawJournal(ctx, session, hover = null) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,12,16,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.restore();

  const x = 120;
  const y = 60;
  const w = FIELD.width - 240;
  const h = FIELD.height - 150;
  panel(ctx, x, y, w, h, { r: 16, fill: 'rgba(9,24,30,0.97)', edge: PALETTE.gold });

  text(ctx, "Angler's Journal", x + 28, y + 44, { size: 26, weight: 'bold', family: "'Palatino Linotype', Georgia, serif", color: PALETTE.text });
  text(ctx, `${hour(session).name} · ${spot(session).name} · ${gear(session).bait.name}`, x + 28, y + 68, { size: 14, color: PALETTE.dim });

  // The day's totals, four fixed columns so the numbers never collide.
  const totals = [
    ['Fish landed', `${session.caught.length}`],
    ['Total weight', `${dayWeight(session).toFixed(1)} kg`],
    ['Day worth', `$${dayWorth(session)}`],
    ['Biggest', biggestOfDay(session) ? `${biggestOfDay(session).name} ${biggestOfDay(session).weight.toFixed(1)} kg` : '—'],
  ];
  const colW = (w - 56) / 4;
  for (let i = 0; i < totals.length; i += 1) {
    const [label, value] = totals[i];
    const cx = x + 28 + i * colW;
    text(ctx, label, cx, y + 40, { size: 12, color: PALETTE.dim });
    text(ctx, fitText(value, colW - 16, i === 0 ? 20 : 17, 'bold'), cx, y + 66, {
      size: i === 0 ? 20 : 17,
      weight: 'bold',
      color: i === 2 ? PALETTE.green : PALETTE.text,
    });
  }

  // The ledger rows.
  const rowY = y + 96;
  const rowH = 34;
  text(ctx, '#', x + 28, rowY, { size: 12, weight: 'bold', color: PALETTE.dim });
  text(ctx, 'SPECIES', x + 60, rowY, { size: 12, weight: 'bold', color: PALETTE.dim });
  text(ctx, 'WEIGHT', x + w * 0.55, rowY, { size: 12, weight: 'bold', color: PALETTE.dim });
  text(ctx, 'VALUE', x + w * 0.7, rowY, { size: 12, weight: 'bold', color: PALETTE.dim });
  text(ctx, 'WHEN · WHERE', x + w * 0.82, rowY, { size: 12, weight: 'bold', color: PALETTE.dim });

  if (session.caught.length === 0) {
    text(ctx, 'No fish yet today. The water is waiting.', x + 28, rowY + 46, { size: 16, color: PALETTE.dim });
  }
  const maxRows = Math.floor((h - 150) / rowH);
  const rows = session.caught.slice(-maxRows);
  let ry = rowY + 30;
  for (const entry of rows) {
    const species = speciesById(entry.speciesId);
    ctx.save();
    drawFish(ctx, species, x + 262, ry + 4, 44, species.shape === 'eel' ? -1 : 1, { alpha: entry.sold ? 0.5 : 1 });
    ctx.restore();
    text(ctx, `${entry.order}`, x + 28, ry + 10, { size: 15, color: PALETTE.dim });
    text(ctx, entry.name, x + 60, ry + 10, { size: 16, weight: 'bold', color: PALETTE.text });
    text(ctx, `${entry.weight.toFixed(1)} kg`, x + w * 0.55, ry + 10, { size: 16, color: PALETTE.text });
    text(ctx, `$${entry.value}`, x + w * 0.7, ry + 10, { size: 16, weight: 'bold', color: PALETTE.gold });
    text(ctx, `${entry.hourName} · ${entry.spotName}`, x + w * 0.82, ry + 10, { size: 13, color: PALETTE.dim });
    ry += rowH;
  }

  const layout = journalLayout();
  drawFooterButton(ctx, layout.back, 'Back to the water', hover === 'back');
  drawFooterButton(ctx, layout.shop, 'Carry to the Dock Shack', hover === 'shop', true);
}

/** The card a fish pops up on when it is landed: species, weight and value, in the water's light. */
export function drawLandingCard(ctx, session, entry, species) {
  const w = 430;
  const h = 150;
  const x = FIELD.width / 2 - w / 2;
  const y = 150;
  panel(ctx, x, y, w, h, { r: 16, fill: 'rgba(8,24,30,0.95)', edge: PALETTE.gold });
  text(ctx, 'LANDED', x + 24, y + 30, { size: 12, weight: 'bold', color: PALETTE.gold });
  text(ctx, species.name, x + 24, y + 66, { size: 26, weight: 'bold', family: "'Palatino Linotype', Georgia, serif", color: PALETTE.text });
  text(ctx, `${entry.weight.toFixed(1)} kg`, x + 24, y + 104, { size: 34, weight: 'bold', color: PALETTE.text });
  text(ctx, `$${entry.value}`, x + 24 + 190, y + 104, { size: 34, weight: 'bold', color: PALETTE.gold });
  ctx.save();
  drawFish(ctx, species, x + w - 92, y + 78, 128, species.shape === 'eel' ? -1 : 1);
  ctx.restore();
  text(ctx, `${entry.hourName} · ${entry.spotName} · ${entry.baitName}`, x + 24, y + 132, { size: 12, color: PALETTE.dim });
}

/** A footer button matching the Journal's own style. */
function drawFooterButton(ctx, rect, label, hover, accent) {
  panel(ctx, rect.x, rect.y, rect.w, rect.h, {
    r: 10,
    fill: hover ? 'rgba(37,86,98,0.96)' : 'rgba(14,36,42,0.95)',
    edge: accent ? PALETTE.gold : PALETTE.panelEdge,
  });
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 6, { size: 16, weight: 'bold', align: 'center', color: PALETTE.text });
}

/** The day's end screen: the day weighed up, and the angler's one line about it. */
export function drawDayEnd(ctx, session) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,12,16,0.78)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.restore();

  const w = 620;
  const h = 400;
  const x = FIELD.width / 2 - w / 2;
  const y = FIELD.height / 2 - h / 2 - 10;
  panel(ctx, x, y, w, h, { r: 18, fill: 'rgba(9,24,30,0.98)', edge: PALETTE.gold });

  text(ctx, 'Dusk on Tidefall Bay', FIELD.width / 2, y + 52, { size: 30, weight: 'bold', align: 'center', family: "'Palatino Linotype', Georgia, serif", color: PALETTE.gold });
  text(ctx, 'The day is done and the rod is stowed.', FIELD.width / 2, y + 82, { size: 15, align: 'center', color: PALETTE.dim });

  const rows = [
    ['Fish landed', `${session.caught.length}`],
    ['Total weight', `${dayWeight(session).toFixed(1)} kg`],
    ["Day's worth", `$${dayWorth(session)}`],
    ['Sold at the Shack', `$${session.earnedToday}`],
    ['Purse', `$${session.money}`],
    ['Biggest', biggestOfDay(session) ? `${biggestOfDay(session).name} · ${biggestOfDay(session).weight.toFixed(1)} kg` : '—'],
  ];
  let ry = y + 128;
  for (const [label, value] of rows) {
    text(ctx, label, x + 60, ry, { size: 17, color: PALETTE.dim });
    text(ctx, value, x + w - 60, ry, { size: 19, weight: 'bold', align: 'right', color: label === "Day's worth" ? PALETTE.green : PALETTE.text });
    ry += 38;
  }
  text(ctx, 'Press to fish another day.', FIELD.width / 2, y + h - 30, { size: 15, align: 'center', color: PALETTE.dim });
}
