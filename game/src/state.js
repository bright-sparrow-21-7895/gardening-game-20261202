/**
 * state.js — the rules of Sunpatch Garden.
 *
 * The state is plain data: the day, the coins, the seed and harvest stores,
 * and one record per plot (what grows there, how far along it is, how wet
 * its soil is). Every rule is a small exported function that takes the state
 * and returns what happened, so the renderer, the input handler and the
 * screenshot stager all play by the same rules and none of them keeps its
 * own copy of the truth.
 */

import {
  BED_COUNT, BEST_SEASON_BONUS, CROPS, CROP_ORDER, DRY_PER_DAY, GROWTH_DRY,
  GROWTH_WATERED, PLOTS_PER_BED, PLOT_COUNT, RAIN_ADD, RAIN_CHANCE,
  SEASON_LENGTH_DAYS, SEASONS, STARTING_COINS, WATER_FULL, WATER_NEEDED,
} from './config.js';
import { chance, makeRng } from './rng.js';

/** The three tools the gardener can hold. */
export const TOOL_SEED = 'seed';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';

/** Growth stages a crop shows: seed, sprout, growing, ripe. */
export const STAGE_SEED = 0;
export const STAGE_SPROUT = 1;
export const STAGE_GROWING = 2;
export const STAGE_RIPE = 3;

/**
 * A fresh garden on day one: some starter seeds, forty coins, empty beds,
 * spring sunshine, and the watering can already in hand.
 */
/** Seeds in the gardener's pocket on day one. */
const STARTER_SEEDS = { radish: 6, lettuce: 4, sunflower: 4, tomato: 3, pumpkin: 2 };

export function createState() {
  const seeds = {};
  const harvest = {};
  for (const id of CROP_ORDER) {
    seeds[id] = STARTER_SEEDS[id];
    harvest[id] = 0;
  }
  return {
    day: 1,
    coins: STARTING_COINS,
    earned: 0,
    harvested: 0,
    seeds,
    harvest,
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    tool: TOOL_WATER,
    selectedSeed: 'radish',
    weather: 'sunny',
    message: 'Welcome to Sunpatch Garden! Pick a seed, plant it, and keep it watered.',
    log: [],
    hoverPlot: -1,
    flash: null,
  };
}

/** One empty plot: nothing planted, dry soil. */
export function emptyPlot() {
  return { crop: null, growth: 0, water: 0, ready: false, plantedDay: 0 };
}

/** Which season a day number falls in. */
export function seasonForDay(day) {
  const index = Math.floor((day - 1) / SEASON_LENGTH_DAYS) % SEASONS.length;
  return SEASONS[index];
}

/** Which day of its season a day number is (1-based). */
export function dayOfSeason(day) {
  return ((day - 1) % SEASON_LENGTH_DAYS) + 1;
}

/**
 * How fast `crop` grows in `seasonId`: 1.3 in the season it loves, 0.6 in
 * the one it hates, 1.0 anywhere else. The choice between planting now and
 * waiting for the right season is the game's central trade-off.
 */
export function growthMultiplier(crop, seasonId) {
  if (crop.best === seasonId) return 1.3;
  if (crop.worst === seasonId) return 0.6;
  return 1.0;
}

/** The visible stage of a plot: seed, sprout, growing, or ripe. */
export function stageOf(plot) {
  if (!plot.crop) return STAGE_SEED;
  if (plot.ready) return STAGE_RIPE;
  if (plot.growth < 0.25) return STAGE_SEED;
  if (plot.growth < 0.55) return STAGE_SPROUT;
  return STAGE_GROWING;
}

/** True when a plot holds a crop that is ripe and waiting to be picked. */
export function isRipe(plot) {
  return plot.crop !== null && plot.ready;
}

/**
 * Plant the selected seed in `plotIndex`. Returns a message for the player,
 * or null when nothing could be planted (and why, in the message).
 */
export function plant(state, plotIndex) {
  const plot = state.plots[plotIndex];
  const crop = CROPS[state.selectedSeed];
  if (!plot || plot.crop) return 'That bed is already planted.';
  if (state.seeds[crop.id] <= 0) return `No ${crop.name} seeds left — buy more from the shelf.`;
  state.seeds[crop.id] -= 1;
  state.plots[plotIndex] = { crop: crop.id, growth: 0, water: 0, ready: false, plantedDay: state.day };
  state.message = `${crop.name} seeds tucked into bed ${bedOf(plotIndex) + 1}. Water them!`;
  state.flash = { plot: plotIndex, kind: 'plant' };
  return null;
}

/**
 * Water `plotIndex`: soak its soil to full. Watering an empty bed still
 * counts — damp soil is ready for the next seed.
 */
export function water(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return 'No bed there.';
  plot.water = WATER_FULL;
  state.message = plot.crop
    ? `Splashed the ${CROPS[plot.crop].name}. Its soil is dark and damp.`
    : 'Watered an empty bed — good soil is ready soil.';
  state.flash = { plot: plotIndex, kind: 'water' };
  return null;
}

/**
 * Harvest a ripe crop from `plotIndex`, selling it at once. A harvest in the
 * crop's best season earns a small bonus for perfect timing.
 */
export function harvest(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.crop) return 'Nothing grows there yet.';
  if (!plot.ready) return `The ${CROPS[plot.crop].name} is not ripe yet — give it time.`;
  const crop = CROPS[plot.crop];
  const season = seasonForDay(state.day);
  const bonus = crop.best === season.id ? BEST_SEASON_BONUS : 0;
  const value = crop.price + bonus;
  state.coins += value;
  state.earned += value;
  state.harvested += 1;
  state.harvest[crop.id] += 1;
  state.plots[plotIndex] = emptyPlot();
  state.message = bonus > 0
    ? `Picked a ${crop.name} in its best season! Sold for ${value} coins.`
    : `Picked a ${crop.name}! Sold for ${value} coins.`;
  state.flash = { plot: plotIndex, kind: 'harvest' };
  return null;
}

/**
 * Buy one seed of `cropId` with coins. Returns an error message, or null.
 */
export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return 'No such seed.';
  if (state.coins < crop.seedPrice) return `A ${crop.name} seed costs ${crop.seedPrice} coins — not enough yet.`;
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  state.message = `Bought a ${crop.name} seed for ${crop.seedPrice} coins.`;
  return null;
}

/** Which bed (0-based) a plot index belongs to. */
export function bedOf(plotIndex) {
  return Math.floor(plotIndex / PLOTS_PER_BED);
}

/**
 * End the day: roll tomorrow's weather, dry or soak the soil, grow every
 * watered crop, and ripen whatever finishes. Rain waters every plot for
 * free; a dry plot barely grows. Returns the morning report lines.
 */
export function endDay(state) {
  const rng = makeRng(state.day * 7919 + 13);
  const rainy = chance(rng, RAIN_CHANCE);
  state.day += 1;
  state.weather = rainy ? 'rainy' : 'sunny';
  const season = seasonForDay(state.day);
  const report = [];
  let ripened = 0;
  for (const plot of state.plots) {
    if (rainy) plot.water = Math.min(WATER_FULL, plot.water + RAIN_ADD);
    else plot.water = Math.max(0, plot.water - DRY_PER_DAY);
    if (!plot.crop || plot.ready) continue;
    const crop = CROPS[plot.crop];
    const wet = plot.water >= WATER_NEEDED;
    const rate = (wet ? GROWTH_WATERED : GROWTH_DRY) * growthMultiplier(crop, season.id);
    plot.growth = Math.min(1, plot.growth + rate / crop.days);
    if (plot.growth >= 1) {
      plot.ready = true;
      ripened += 1;
    }
  }
  if (rainy) report.push('Rain overnight — every bed is soaked.');
  if (ripened === 1) report.push('One crop ripened overnight!');
  if (ripened > 1) report.push(`${ripened} crops ripened overnight!`);
  if (dayOfSeason(state.day) === 1) report.push(`A new season begins: ${season.id}.`);
  const dryCount = state.plots.filter((p) => p.crop && !p.ready && p.water < WATER_NEEDED).length;
  if (dryCount > 0) report.push(`${dryCount} bed${dryCount > 1 ? 's' : ''} thirsty — water them today.`);
  state.message = report.length > 0 ? report.join(' ') : `Day ${state.day} — a quiet morning in the garden.`;
  state.log.push(`Day ${state.day}: ${state.message}`);
  state.flash = null;
  return report;
}

/** Total coins earned from harvests so far, for the score line. */
export function totalEarned(state) {
  return state.earned;
}

/** How many crops have been harvested in all. */
export function totalHarvested(state) {
  return state.harvested;
}
