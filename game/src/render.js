/**
 * render.js — everything Sunpatch Garden shows.
 *
 * One canvas, drawn fresh every frame from the state: the sky and grass, the
 * top bar with the season calendar, the seed shelf and harvest basket on the
 * left, the three beds with their crops at every stage of growth, and the
 * watering can that follows the gardener's hand. Geometry helpers are
 * exported so the input handler clicks exactly what the eye sees.
 */

import {
  CROPS, CROP_ORDER, LAYOUT, PLOTS_PER_BED, SEASONS, VIEW, WATER_NEEDED,
} from './config.js';
import { dayOfSeason, seasonForDay, stageOf, STAGE_GROWING, STAGE_RIPE, STAGE_SEED, STAGE_SPROUT, TOOL_HARVEST, TOOL_WATER } from './state.js';

/** Font stack: system fonts only, so the game needs no font files. */
const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

/** Rectangle of the whole canvas, for clearing. */
export function viewRect() {
  return { x: 0, y: 0, width: VIEW.width, height: VIEW.height };
}

/** Rectangle of plot `index` (0-11) on the canvas. */
export function plotRect(index) {
  const g = LAYOUT.garden;
  const bed = Math.floor(index / PLOTS_PER_BED);
  const col = index % PLOTS_PER_BED;
  const bedHeight = (g.height - (3 - 1) * LAYOUT.bedGap) / 3;
  const bedY = g.y + bed * (bedHeight + LAYOUT.bedGap);
  const plotWidth = (g.width - 2 * 16 - (PLOTS_PER_BED - 1) * LAYOUT.plotGap) / PLOTS_PER_BED;
  const plotHeight = bedHeight - 2 * 16;
  return {
    x: g.x + 16 + col * (plotWidth + LAYOUT.plotGap),
    y: bedY + 16,
    width: plotWidth,
    height: plotHeight,
  };
}

/** Rectangle of bed `bed` (0-2), the wooden frame around its plots. */
export function bedRect(bed) {
  const g = LAYOUT.garden;
  const bedHeight = (g.height - (3 - 1) * LAYOUT.bedGap) / 3;
  return { x: g.x, y: g.y + bed * (bedHeight + LAYOUT.bedGap), width: g.width, height: bedHeight };
}

/** Rectangle of the seed-shelf row for `cropId` in the sidebar. */
export function seedRowRect(cropId) {
  const index = CROP_ORDER.indexOf(cropId);
  return { x: 12, y: 150 + index * 56, width: 200, height: 50 };
}

/** Rectangle of the small buy button on a seed-shelf row. */
export function buyButtonRect(cropId) {
  const row = seedRowRect(cropId);
  return { x: row.x + row.width - 46, y: row.y + 11, width: 38, height: 28 };
}

/** Rectangle of a tool button in the sidebar (`seed`, `water` or `harvest`). */
export function toolButtonRect(tool) {
  const order = ['seed', 'water', 'harvest'];
  const index = order.indexOf(tool);
  return { x: 12 + index * 70, y: 470, width: 64, height: 52 };
}

/** Rectangle of the "End Day" button in the bottom bar. */
export function endDayButtonRect() {
  return { x: VIEW.width - 176, y: VIEW.height - 38, width: 160, height: 30 };
}

/** A deterministic speckle for grass: same dots every frame, no RNG needed. */
function speckle(x, y) {
  const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

/** Rounded rectangle path, for panels and buttons. */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Draw the whole game for this frame. `now` is milliseconds, for sway. */
export function drawGame(ctx, state, mouse, now) {
  const season = seasonForDay(state.day);
  drawBackdrop(ctx, season, now);
  drawHud(ctx, state, season);
  drawSidebar(ctx, state);
  drawBeds(ctx, state, now);
  drawBottomBar(ctx, state);
  drawHand(ctx, state, mouse, now);
}

/** Sky, grass, sun and drifting clouds behind everything. */
function drawBackdrop(ctx, season, now) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(0.55, '#cfe8c0');
  sky.addColorStop(1, season.grass);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawSun(ctx, season, now);
  drawCloud(ctx, 300 + ((now / 90000) % 1) * 1400 - 200, 52, 0.9);
  drawCloud(ctx, 900 + ((now / 120000 + 0.4) % 1) * 1200 - 200, 34, 0.65);
  // Grass speckles, deterministic so the frame never shimmers.
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (let x = 240; x < VIEW.width; x += 26) {
    for (let y = 120; y < VIEW.height - 50; y += 30) {
      if (speckle(x, y) > 0.72) ctx.fillRect(x, y, 3, 3);
    }
  }
}

/** The season's sun (or a pale winter one) in the top corner. */
function drawSun(ctx, season, now) {
  const cx = 1180;
  const cy = 46;
  const pulse = 1 + Math.sin(now / 900) * 0.03;
  ctx.save();
  ctx.fillStyle = season.id === 'Winter' ? '#f5f0dc' : '#ffd94d';
  ctx.beginPath();
  ctx.arc(cx, cy, 24 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,77,0.7)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + now / 4000;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32);
    ctx.lineTo(cx + Math.cos(a) * 42, cy + Math.sin(a) * 42);
    ctx.stroke();
  }
  ctx.restore();
}

/** One soft cloud. */
function drawCloud(ctx, x, y, scale) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(x, y, 18 * scale, 0, Math.PI * 2);
  ctx.arc(x + 20 * scale, y - 6 * scale, 22 * scale, 0, Math.PI * 2);
  ctx.arc(x + 44 * scale, y, 18 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Top bar: title, season calendar, day, coins and weather. */
function drawHud(ctx, state, season) {
  ctx.fillStyle = '#5a3d24';
  ctx.fillRect(0, 0, VIEW.width, LAYOUT.hudHeight);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(0, LAYOUT.hudHeight - 6, VIEW.width, 6);

  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 30px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Sunpatch Garden', 18, 34);
  ctx.fillStyle = '#f7d774';
  ctx.font = `15px ${FONT}`;
  ctx.fillText('sow · water · harvest', 20, 66);

  // Season calendar: seven cells for the days of this season-week.
  const calX = 330;
  const calY = 14;
  const cellW = 52;
  const cellH = 56;
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'center';
  ctx.fillText(`${season.id} — week ${Math.floor((state.day - 1) / 7) + 1}`, calX + (cellW * 7) / 2, calY + 6);
  for (let d = 0; d < 7; d += 1) {
    const dayNum = Math.floor((state.day - 1) / 7) * 7 + d + 1;
    const x = calX + d * (cellW + 4);
    const isToday = dayNum === state.day;
    ctx.fillStyle = isToday ? '#ffe9a8' : 'rgba(255,255,255,0.16)';
    roundRect(ctx, x, calY + 16, cellW, cellH - 14, 7);
    ctx.fill();
    ctx.fillStyle = isToday ? '#5a3d24' : '#fff';
    ctx.font = `bold ${isToday ? 19 : 16}px ${FONT}`;
    ctx.fillText(String(dayNum), x + cellW / 2, calY + 36);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = isToday ? '#7a5230' : 'rgba(255,255,255,0.75)';
    ctx.fillText(isToday ? 'today' : season.id.slice(0, 3), x + cellW / 2, calY + 52);
  }

  // Coins, harvest tally and weather on the right.
  const rx = VIEW.width - 300;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(`${state.coins} coins`, rx, 30);
  ctx.fillStyle = '#fff';
  ctx.font = `15px ${FONT}`;
  ctx.fillText(`Day ${state.day} · earned ${state.earned} · picked ${state.harvested}`, rx, 58);
  ctx.fillText(state.weather === 'rainy' ? 'Rain today — beds are soaked' : 'Sunny — keep the soil damp', rx, 80);
}

/** Left sidebar: seed shelf, tools, harvest basket, help. */
function drawSidebar(ctx, state) {
  ctx.fillStyle = 'rgba(90,61,36,0.92)';
  roundRect(ctx, 8, 104, LAYOUT.sidebarWidth - 8, 644, 12);
  ctx.fill();

  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 17px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Seed shelf', 20, 126);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = `12px ${FONT}`;
  ctx.fillText('click a row to pick · + to buy', 20, 144);

  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const row = seedRowRect(id);
    const selected = state.selectedSeed === id;
    ctx.fillStyle = selected ? '#ffe9a8' : 'rgba(255,255,255,0.10)';
    roundRect(ctx, row.x, row.y, row.width, row.height, 8);
    ctx.fill();
    // Seed packet: a coloured dot with the crop's fruit colour.
    ctx.fillStyle = crop.colour;
    ctx.beginPath();
    ctx.arc(row.x + 20, row.y + 25, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(row.x + 20, row.y + 12, 5, 3, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = selected ? '#5a3d24' : '#fff';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(crop.name, row.x + 38, row.y + 18);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = selected ? '#7a5230' : 'rgba(255,255,255,0.8)';
    ctx.fillText(`x${state.seeds[id]} seeds · ${crop.days}d · ${crop.price}c`, row.x + 38, row.y + 36);
    // Buy button.
    const buy = buyButtonRect(id);
    ctx.fillStyle = state.coins >= crop.seedPrice ? '#4c9a52' : '#8a8a8a';
    roundRect(ctx, buy.x, buy.y, buy.width, buy.height, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`+${crop.seedPrice}c`, buy.x + buy.width / 2, buy.y + 15);
    ctx.textAlign = 'left';
  }

  // Tools.
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText('Tools', 20, 452);
  const tools = [
    { id: 'seed', label: 'Seeds', key: '1-5', mark: 'S', colour: '#7dc383' },
    { id: 'water', label: 'Water', key: 'W', mark: 'W', colour: '#4da3ff' },
    { id: 'harvest', label: 'Pick', key: 'H', mark: 'P', colour: '#e8801a' },
  ];
  for (const tool of tools) {
    const r = toolButtonRect(tool.id);
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? '#ffe9a8' : 'rgba(255,255,255,0.10)';
    roundRect(ctx, r.x, r.y, r.width, r.height, 8);
    ctx.fill();
    // A coloured disc with the tool's letter: no emoji font needed.
    ctx.fillStyle = tool.colour;
    ctx.beginPath();
    ctx.arc(r.x + r.width / 2, r.y + 19, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(tool.mark, r.x + r.width / 2, r.y + 20);
    ctx.fillStyle = active ? '#5a3d24' : '#fff';
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillText(tool.label, r.x + r.width / 2, r.y + 41);
    ctx.textAlign = 'left';
  }

  // Harvest basket.
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText('Harvest basket', 20, 552);
  ctx.font = `14px ${FONT}`;
  let y = 576;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    ctx.fillStyle = crop.colour;
    ctx.beginPath();
    ctx.arc(28, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(`${crop.name}: ${state.harvest[id]}`, 42, y);
    y += 22;
  }
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = `12px ${FONT}`;
  ctx.fillText('Keys: 1-5 seeds · W water · H pick', 20, 700);
  ctx.fillText('N end day · click a bed to act', 20, 720);
}

/** The three beds and everything growing in them. */
function drawBeds(ctx, state, now) {
  for (let bed = 0; bed < 3; bed += 1) {
    const r = bedRect(bed);
    ctx.fillStyle = '#6d4c2f';
    roundRect(ctx, r.x, r.y, r.width, r.height, 14);
    ctx.fill();
    ctx.fillStyle = '#8a6238';
    roundRect(ctx, r.x + 5, r.y + 5, r.width - 10, r.height - 10, 10);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `bold 14px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Bed ${bed + 1}`, r.x + 16, r.y + 13);
  }
  for (let i = 0; i < state.plots.length; i += 1) {
    drawPlot(ctx, state, i, now);
  }
}

/** One plot: soil, moisture, and the crop at its stage. */
function drawPlot(ctx, state, index, now) {
  const plot = state.plots[index];
  const r = plotRect(index);
  const wet = plot.water >= WATER_NEEDED;
  ctx.fillStyle = wet ? '#4a2f1d' : '#6b4a2e';
  roundRect(ctx, r.x, r.y, r.width, r.height, 10);
  ctx.fill();
  // Soil rows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let row = 1; row <= 2; row += 1) {
    const y = r.y + (r.height / 3) * row;
    ctx.beginPath();
    ctx.moveTo(r.x + 10, y);
    ctx.lineTo(r.x + r.width - 10, y);
    ctx.stroke();
  }
  // Moisture bar along the bottom of the plot.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(r.x + 10, r.y + r.height - 12, r.width - 20, 5);
  ctx.fillStyle = wet ? '#4da3ff' : '#c98f4e';
  ctx.fillRect(r.x + 10, r.y + r.height - 12, (r.width - 20) * (plot.water / 100), 5);

  if (plot.crop) drawCrop(ctx, plot, r, now);
  if (state.hoverPlot === index) {
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x, r.y, r.width, r.height, 10);
    ctx.stroke();
  }
  if (state.flash && state.flash.plot === index) {
    ctx.strokeStyle = state.flash.kind === 'water' ? '#4da3ff' : '#ffe9a8';
    ctx.lineWidth = 4;
    roundRect(ctx, r.x - 2, r.y - 2, r.width + 4, r.height + 4, 12);
    ctx.stroke();
  }
}

/** A crop at its growth stage, drawn from canvas shapes (original art). */
function drawCrop(ctx, plot, r, now) {
  const crop = CROPS[plot.crop];
  const cx = r.x + r.width / 2;
  const baseY = r.y + r.height - 18;
  const stage = stageOf(plot);
  const sway = Math.sin(now / 700 + r.x) * (stage === STAGE_RIPE ? 2 : 1);

  if (stage === STAGE_SEED) {
    ctx.fillStyle = '#d9c08a';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY - 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // Stem and leaves for sprout and older.
  const height = stage === STAGE_SPROUT ? 26 : stage === STAGE_GROWING ? 52 : 66;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = stage === STAGE_SPROUT ? 3 : 5;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - height / 2, cx + sway * 1.6, baseY - height);
  ctx.stroke();
  ctx.fillStyle = crop.leaf;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * 14 + sway, baseY - height * 0.55, 13, 6, side * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  if (stage === STAGE_SPROUT) return;

  // The fruit itself, shaped per crop.
  ctx.fillStyle = crop.colour;
  if (plot.crop === 'sunflower') {
    const fx = cx + sway * 1.6;
    const fy = baseY - height - 8;
    for (let p = 0; p < 10; p += 1) {
      const a = (p / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(fx + Math.cos(a) * 16, fy + Math.sin(a) * 16, 9, 5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.arc(fx, fy, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (plot.crop === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(cx + sway, baseY - 16, 30, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + sway, baseY - 36);
    ctx.lineTo(cx + sway, baseY + 4);
    ctx.stroke();
  } else if (plot.crop === 'lettuce') {
    for (const [dx, dy, rad] of [[-12, -8, 12], [10, -10, 13], [0, -18, 12]]) {
      ctx.beginPath();
      ctx.arc(cx + dx + sway * 0.5, baseY + dy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (plot.crop === 'radish') {
    ctx.beginPath();
    ctx.arc(cx + sway, baseY - 12, 13, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Tomato: a little cluster on the bush.
    for (const [dx, dy] of [[-12, -14], [10, -20], [0, -8]]) {
      ctx.beginPath();
      ctx.arc(cx + dx + sway * 0.5, baseY + dy, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (stage === STAGE_RIPE) {
    // Ripe glow and sparkles so a ready crop is unmistakable.
    ctx.strokeStyle = 'rgba(255,233,168,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, baseY - height / 2, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff6c9';
    for (const [dx, dy] of [[-34, -52], [30, -58], [36, -20]]) {
      const tw = 0.6 + 0.4 * Math.sin(now / 300 + dx);
      ctx.globalAlpha = tw;
      ctx.fillRect(cx + dx, baseY + dy, 4, 4);
    }
    ctx.globalAlpha = 1;
    // RIPE! in bright yellow with a dark outline, so it reads on dark soil.
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(60,35,10,0.9)';
    ctx.strokeText('RIPE!', cx, r.y + 20);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('RIPE!', cx, r.y + 20);
    ctx.textAlign = 'left';
  }
}

/** Bottom bar: the gardener's message and the End Day button. */
function drawBottomBar(ctx, state) {
  const y = VIEW.height - LAYOUT.bottomBarHeight;
  ctx.fillStyle = '#5a3d24';
  ctx.fillRect(0, y, VIEW.width, LAYOUT.bottomBarHeight);
  ctx.fillStyle = '#fff';
  ctx.font = `15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.message, 20, y + LAYOUT.bottomBarHeight / 2);
  const btn = endDayButtonRect();
  ctx.fillStyle = '#e8801a';
  roundRect(ctx, btn.x, btn.y, btn.width, btn.height, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('End day  (N)', btn.x + btn.width / 2, btn.y + btn.height / 2 + 1);
  ctx.textAlign = 'left';
}

/** The watering can in the gardener's hand, following the mouse. */
function drawHand(ctx, state, mouse, now) {
  if (!mouse.inside) return;
  const x = mouse.x;
  const y = mouse.y;
  ctx.save();
  ctx.translate(x, y);
  if (state.tool === TOOL_WATER) {
    drawWateringCan(ctx, now);
  } else {
    // A small seed packet or basket, depending on the tool.
    ctx.fillStyle = state.tool === TOOL_HARVEST ? '#b07a3a' : '#f2e3b3';
    roundRect(ctx, -12, -10, 24, 20, 4);
    ctx.fill();
    ctx.fillStyle = state.tool === 'harvest' ? '#ffe9a8' : CROPS[state.selectedSeed].colour;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A little watering can, tilted as if mid-pour, with falling drops. */
function drawWateringCan(ctx, now) {
  ctx.save();
  ctx.rotate(-0.25);
  ctx.fillStyle = '#4da3ff';
  roundRect(ctx, -16, -12, 30, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#3a86d8';
  ctx.fillRect(12, -6, 18, 5);
  ctx.beginPath();
  ctx.moveTo(28, -8);
  ctx.lineTo(38, 2);
  ctx.lineTo(30, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3a86d8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-18, -2, 8, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
  // Falling drops under the spout.
  ctx.fillStyle = 'rgba(77,163,255,0.85)';
  for (let i = 0; i < 3; i += 1) {
    const fall = ((now / 240 + i * 0.33) % 1) * 26;
    ctx.beginPath();
    ctx.arc(34, 8 + fall, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
