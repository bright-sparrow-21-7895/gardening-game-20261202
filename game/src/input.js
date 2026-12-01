/**
 * input.js — how the gardener talks to the garden.
 *
 * Mouse: click a seed row to pick it, the + button to buy one, a tool button
 * to change hands, a plot to use the current tool on it, and the End Day
 * button to sleep. Keyboard: 1-5 pick seeds, W takes the watering can, H
 * takes the basket, N ends the day, and the arrow keys walk the hover from
 * bed to bed. Every action goes through the rules in state.js, so the input
 * layer never mutates the garden itself.
 */

import { BED_COUNT, CROPS, CROP_ORDER, PLOTS_PER_BED, PLOT_COUNT, VIEW } from './config.js';
import {
  buySeed, endDay, harvest, plant, water,
  TOOL_HARVEST, TOOL_SEED, TOOL_WATER,
} from './state.js';
import {
  buyButtonRect, endDayButtonRect, plotRect, seedRowRect, toolButtonRect,
} from './render.js';

/** True when point (x, y) is inside rectangle r. */
function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height;
}

/** Which plot, if any, the logical point (x, y) falls on. */
export function plotAt(x, y) {
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    if (inside(plotRect(i), x, y)) return i;
  }
  return -1;
}

/** Which seed-shelf crop, if any, the point falls on. */
function seedRowAt(x, y) {
  for (const id of CROP_ORDER) {
    if (inside(seedRowRect(id), x, y)) return id;
  }
  return null;
}

/**
 * Use the current tool on a plot: plant the picked seed, water the soil, or
 * pick a ripe crop. Ripe crops are picked whatever the tool is, so a harvest
 * is never one fumble away.
 */
export function useToolOn(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return;
  if (plot.crop && plot.ready) {
    const err = harvest(state, plotIndex);
    if (err) state.message = err;
    return;
  }
  let err = null;
  if (state.tool === TOOL_SEED) err = plant(state, plotIndex);
  else if (state.tool === TOOL_WATER) err = water(state, plotIndex);
  else if (state.tool === TOOL_HARVEST) err = harvest(state, plotIndex);
  if (err) state.message = err;
}

/**
 * Handle a click at logical canvas coordinates (x, y). Returns true when
 * the click landed on something the game owns.
 */
export function handleClick(state, x, y) {
  // The buy button on a seed row.
  for (const id of CROP_ORDER) {
    if (inside(buyButtonRect(id), x, y)) {
      const err = buySeed(state, id);
      if (err) state.message = err;
      return true;
    }
  }
  // A seed row picks that seed (and the seed tool with it).
  const row = seedRowAt(x, y);
  if (row) {
    state.selectedSeed = row;
    state.tool = TOOL_SEED;
    state.message = `${CROPS[row].name} picked — click a bed to sow it. ${CROPS[row].blurb}`;
    return true;
  }
  // Tool buttons.
  for (const tool of [TOOL_SEED, TOOL_WATER, TOOL_HARVEST]) {
    if (inside(toolButtonRect(tool), x, y)) {
      state.tool = tool;
      state.message = tool === TOOL_SEED
        ? 'Seeds in hand — click a bed to sow.'
        : tool === TOOL_WATER
          ? 'Watering can in hand — click a bed to soak it.'
          : 'Basket in hand — click a ripe crop to pick it.';
      return true;
    }
  }
  // The End Day button.
  if (inside(endDayButtonRect(), x, y)) {
    endDay(state);
    return true;
  }
  // A plot.
  const plot = plotAt(x, y);
  if (plot !== -1) {
    useToolOn(state, plot);
    return true;
  }
  return false;
}

/**
 * Handle a key press. `key` is the KeyboardEvent key, already lower-cased
 * by the caller for letters. Returns true when the key did something.
 */
export function handleKey(state, key) {
  if (key >= '1' && key <= '5') {
    const id = CROP_ORDER[Number(key) - 1];
    if (!id) return false;
    state.selectedSeed = id;
    state.tool = TOOL_SEED;
    state.message = `${CROPS[id].name} picked — click a bed to sow it.`;
    return true;
  }
  if (key === 'w') {
    state.tool = TOOL_WATER;
    state.message = 'Watering can in hand — click a bed to soak it.';
    return true;
  }
  if (key === 'h') {
    state.tool = TOOL_HARVEST;
    state.message = 'Basket in hand — click a ripe crop to pick it.';
    return true;
  }
  if (key === 'n') {
    endDay(state);
    return true;
  }
  if (key.startsWith('arrow')) {
    moveHover(state, key);
    return true;
  }
  if (key === 'enter' || key === ' ') {
    if (state.hoverPlot !== -1) useToolOn(state, state.hoverPlot);
    return true;
  }
  return false;
}

/** Walk the hovered plot with the arrow keys, wrapping around the beds. */
function moveHover(state, key) {
  const at = state.hoverPlot === -1 ? 0 : state.hoverPlot;
  const col = at % PLOTS_PER_BED;
  const row = Math.floor(at / PLOTS_PER_BED);
  let next = at;
  if (key === 'arrowleft') next = row * PLOTS_PER_BED + ((col + PLOTS_PER_BED - 1) % PLOTS_PER_BED);
  if (key === 'arrowright') next = row * PLOTS_PER_BED + ((col + 1) % PLOTS_PER_BED);
  if (key === 'arrowup') next = ((row + BED_COUNT - 1) % BED_COUNT) * PLOTS_PER_BED + col;
  if (key === 'arrowdown') next = ((row + 1) % BED_COUNT) * PLOTS_PER_BED + col;
  state.hoverPlot = next;
  const plot = state.plots[next];
  state.message = plot.crop
    ? `Bed ${row + 1}, ${CROPS[plot.crop].name} — ${plot.ready ? 'ripe! Pick it.' : `growing, ${Math.round(plot.growth * 100)}%.`}`
    : `Bed ${row + 1}, empty soil — plant something.`;
}

/** Convert a pointer event's client coordinates to logical canvas ones. */
export function toLogical(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW.width,
    y: ((clientY - rect.top) / rect.height) * VIEW.height,
  };
}
