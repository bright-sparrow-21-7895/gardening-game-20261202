/**
 * shots.js — the four staged scenes behind ?shot=1..4.
 *
 * A screenshot must be a real render of the game's own code, not a mock-up,
 * so each scene starts a fresh garden and then really plays it forward: it
 * plants, waters and harvests through the rules in state.js, day by day, on
 * a fixed script. The same script always grows the same garden, because
 * endDay's weather rolls from the day number alone. The scenes are:
 *
 *   1 — spring morning: first seeds in the soil, can in hand;
 *   2 — high summer: beds at every stage of growth, mid-watering;
 *   3 — autumn: fat pumpkins ripe for picking, basket filling;
 *   4 — harvest day: a full basket, ripe beds and fresh sowings side by side.
 */

import { CROPS } from './config.js';
import {
  buySeed, createState, endDay, harvest, plant, water,
  TOOL_HARVEST, TOOL_SEED, TOOL_WATER,
} from './state.js';
import { plotRect } from './render.js';

/** One scripted morning action: { day, do, plot, crop? }. */
function act(day, action, plot, crop) {
  return { day, do: action, plot, crop };
}

/**
 * Play the garden from its current day up to (not including) `toDay`,
 * running the scripted actions each morning before the day ends. Every
 * planted bed is watered each morning unless the script says otherwise,
 * because a thirsty screenshot is a sad one.
 */
function playDays(state, toDay, script) {
  while (state.day < toDay) {
    const today = state.day;
    for (const step of script) {
      if (step.day !== today) continue;
      if (step.do === 'plant') {
        // A real gardener buys more seed when the pocket runs dry.
        if (state.seeds[step.crop] <= 0) buySeed(state, step.crop);
        state.selectedSeed = step.crop;
        state.tool = TOOL_SEED;
        plant(state, step.plot);
      } else if (step.do === 'water') {
        water(state, step.plot);
      } else if (step.do === 'harvest') {
        harvest(state, step.plot);
      }
    }
    for (let i = 0; i < state.plots.length; i += 1) {
      if (state.plots[i].crop && !state.plots[i].ready) water(state, i);
    }
    state.tool = TOOL_WATER;
    endDay(state);
  }
}

/** Spring morning: the first sowing, can already in hand. */
function stageSpring(state) {
  const script = [
    act(1, 'plant', 0, 'radish'),
    act(1, 'plant', 1, 'radish'),
    act(1, 'plant', 2, 'lettuce'),
    act(1, 'plant', 4, 'tomato'),
    act(1, 'plant', 5, 'sunflower'),
    act(1, 'plant', 8, 'lettuce'),
  ];
  // Plant without ending the day, so the frame is day one itself.
  for (const step of script) {
    state.selectedSeed = step.crop;
    state.tool = TOOL_SEED;
    plant(state, step.plot);
  }
  water(state, 0);
  water(state, 1);
  state.tool = TOOL_WATER;
  state.message = 'Spring, day 1 — first seeds in the soil. Water them and watch them grow!';
  return { mousePlot: 2 };
}

/** High summer: beds at every stage, mid-watering, basket started. */
function stageSummer(state) {
  const script = [
    act(1, 'plant', 0, 'radish'),
    act(1, 'plant', 1, 'radish'),
    act(1, 'plant', 2, 'lettuce'),
    act(1, 'plant', 4, 'tomato'),
    act(1, 'plant', 5, 'sunflower'),
    act(1, 'plant', 8, 'lettuce'),
    act(3, 'plant', 3, 'sunflower'),
    act(3, 'plant', 6, 'tomato'),
    act(4, 'harvest', 0),
    act(4, 'harvest', 1),
    act(4, 'plant', 9, 'pumpkin'),
    act(5, 'plant', 7, 'lettuce'),
    act(5, 'plant', 10, 'radish'),
    act(6, 'harvest', 2),
    act(7, 'plant', 11, 'sunflower'),
    act(8, 'harvest', 5),
    act(9, 'plant', 0, 'lettuce'),
    act(9, 'plant', 1, 'radish'),
  ];
  playDays(state, 10, script);
  water(state, 6);
  state.tool = TOOL_WATER;
  state.message = 'Summer, day 10 — the beds are humming. Tomatoes love this heat!';
  return { mousePlot: 6 };
}

/** Autumn: pumpkins fat and ripe, basket filling up. */
function stageAutumn(state) {
  const script = [
    act(1, 'plant', 0, 'radish'),
    act(1, 'plant', 1, 'lettuce'),
    act(1, 'plant', 4, 'tomato'),
    act(1, 'plant', 5, 'sunflower'),
    act(3, 'plant', 9, 'pumpkin'),
    act(3, 'plant', 10, 'pumpkin'),
    act(4, 'harvest', 0),
    act(5, 'plant', 2, 'tomato'),
    act(5, 'plant', 3, 'sunflower'),
    act(6, 'harvest', 1),
    act(7, 'plant', 6, 'lettuce'),
    act(8, 'harvest', 4),
    act(9, 'plant', 7, 'radish'),
    act(10, 'plant', 8, 'pumpkin'),
    act(11, 'harvest', 5),
    act(12, 'plant', 11, 'lettuce'),
    act(13, 'harvest', 2),
    act(14, 'harvest', 3),
    act(15, 'plant', 0, 'sunflower'),
    act(16, 'plant', 1, 'lettuce'),
  ];
  playDays(state, 17, script);
  state.tool = TOOL_HARVEST;
  state.message = 'Autumn, day 17 — pumpkins fat in their best season. Pick them!';
  return { mousePlot: 9 };
}

/** Harvest day: a full basket, ripe beds and fresh sowings together. */
function stageHarvest(state) {
  const script = [
    act(1, 'plant', 0, 'radish'),
    act(1, 'plant', 1, 'lettuce'),
    act(1, 'plant', 4, 'tomato'),
    act(1, 'plant', 5, 'sunflower'),
    act(3, 'plant', 9, 'pumpkin'),
    act(3, 'plant', 10, 'pumpkin'),
    act(4, 'harvest', 0),
    act(5, 'plant', 2, 'tomato'),
    act(6, 'harvest', 1),
    act(7, 'plant', 6, 'lettuce'),
    act(8, 'harvest', 4),
    act(9, 'plant', 7, 'radish'),
    act(10, 'plant', 8, 'pumpkin'),
    act(11, 'harvest', 5),
    act(12, 'plant', 11, 'lettuce'),
    act(13, 'harvest', 2),
    act(15, 'harvest', 9),
    act(16, 'plant', 0, 'radish'),
    act(16, 'plant', 1, 'sunflower'),
    act(17, 'harvest', 10),
    act(18, 'plant', 3, 'lettuce'),
    act(19, 'plant', 5, 'tomato'),
    act(20, 'plant', 4, 'lettuce'),
  ];
  playDays(state, 21, script);
  state.tool = TOOL_HARVEST;
  state.message = 'Day 21 — the basket is full and the beds keep giving. A good season!';
  return { mousePlot: 8 };
}

const STAGERS = { 1: stageSpring, 2: stageSummer, 3: stageAutumn, 4: stageHarvest };

/**
 * Stage the named shot (1-4; anything else is shot 1) into a fresh state
 * and return where the mouse should hover for the frame — over the plot
 * the gardener is tending, can in hand.
 */
export function stageShot(name) {
  const number = STAGERS[name] ? name : 1;
  const state = createState();
  const { mousePlot } = STAGERS[number](state);
  state.flash = null;
  const r = plotRect(mousePlot);
  return {
    state,
    mouse: { x: r.x + r.width / 2, y: r.y + r.height / 2, inside: true },
    shot: number,
  };
}

/** The fixed clock a staged scene renders at, so clouds never drift between runs. */
export const SHOT_NOW_MS = 12000;

/** Crop names, for the shot log lines main.js prints while staging. */
export function shotSummary(state) {
  const ripe = state.plots.filter((p) => p.ready).length;
  const growing = state.plots.filter((p) => p.crop && !p.ready).length;
  const planted = state.plots.filter((p) => p.crop).length;
  const crops = Object.keys(CROPS).filter((id) => state.harvest[id] > 0)
    .map((id) => `${state.harvest[id]} ${CROPS[id].name.toLowerCase()}`).join(', ');
  return `day ${state.day}, ${planted} planted (${growing} growing, ${ripe} ripe), ${state.coins} coins, basket: ${crops || 'empty'}`;
}
