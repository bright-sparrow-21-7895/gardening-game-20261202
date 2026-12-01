/**
 * config.js — Sunpatch Garden's tuning table.
 *
 * Everything the rules and the renderer agree on lives here: the five crops
 * and how long each takes, what it sells for and which season it loves; the
 * four seasons and their colours; and the fixed 1280x800 playfield layout.
 * Nothing here touches the DOM or the canvas, so the rules can be tested
 * and the screenshots staged from the same numbers.
 */

/** Logical playfield size; the canvas is exactly this big. */
export const VIEW = { width: 1280, height: 800 };

/** A day lasts this long in real time only for ambience; growth happens per day. */
export const DAY_LENGTH_SECONDS = 90;

/** One season lasts this many days; the year cycles Spring, Summer, Autumn, Winter. */
export const SEASON_LENGTH_DAYS = 7;

/** Coins the gardener starts with. */
export const STARTING_COINS = 40;

/** How many plots a bed holds, and how many beds the garden has. */
export const PLOTS_PER_BED = 4;
export const BED_COUNT = 3;

/** Total plots in the garden. */
export const PLOT_COUNT = PLOTS_PER_BED * BED_COUNT;

/**
 * The five crops. `days` is how long a well-watered crop takes in its best
 * season; `price` is what one harvested crop sells for; `best` is the season
 * it loves (growth x1.3 there, x0.6 in its worst season, x1.0 otherwise);
 * `seedPrice` is what one more seed costs; `colour` is the fruit's colour.
 */
export const CROPS = {
  radish: {
    id: 'radish', name: 'Radish', days: 2, price: 6, seedPrice: 2,
    best: 'Spring', worst: 'Winter', colour: '#e2496b', leaf: '#3f9e4d',
    blurb: 'Quick and cheerful; ready almost before you blink.',
  },
  lettuce: {
    id: 'lettuce', name: 'Lettuce', days: 3, price: 10, seedPrice: 3,
    best: 'Spring', worst: 'Summer', colour: '#7dc383', leaf: '#4c9a52',
    blurb: 'Crisp leaves that wilt if summer bakes them.',
  },
  sunflower: {
    id: 'sunflower', name: 'Sunflower', days: 3, price: 12, seedPrice: 4,
    best: 'Summer', worst: 'Winter', colour: '#f2b705', leaf: '#3f8f46',
    blurb: 'Turns its face to the sun and pays for the trouble.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', days: 4, price: 18, seedPrice: 5,
    best: 'Summer', worst: 'Winter', colour: '#d9382b', leaf: '#2f7d3a',
    blurb: 'Slow to ripen, generous at the market stall.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', days: 6, price: 35, seedPrice: 8,
    best: 'Autumn', worst: 'Spring', colour: '#e8801a', leaf: '#2e7d32',
    blurb: 'The long game: a whole season for one fat prize.',
  },
};

/** Crop ids in the order the seed shelf shows them (and keys 1-5 pick them). */
export const CROP_ORDER = ['radish', 'lettuce', 'sunflower', 'tomato', 'pumpkin'];

/** The seasons, in year order, with the colour each paints the garden. */
export const SEASONS = [
  { id: 'Spring', sky: '#aee3f5', grass: '#7cc46a', accent: '#f2a7c3', icon: 'bloom' },
  { id: 'Summer', sky: '#8fd0f2', grass: '#69b455', accent: '#f2b705', icon: 'sun' },
  { id: 'Autumn', sky: '#f2cf9a', grass: '#a8a04e', accent: '#e8801a', icon: 'leaf' },
  { id: 'Winter', sky: '#cfdce8', grass: '#8fae8f', accent: '#7fb2d9', icon: 'flake' },
];

/** Chance a new day dawns rainy (rain waters every plot for free). */
export const RAIN_CHANCE = 0.25;

/** Soil moisture: watering fills a plot to this; growth needs at least this much. */
export const WATER_FULL = 100;
export const WATER_NEEDED = 20;

/** How much moisture a sunny day drinks from a plot, and how much rain adds. */
export const DRY_PER_DAY = 35;
export const RAIN_ADD = 60;

/** Growth per day: watered soil grows at full rate, dry soil barely creeps. */
export const GROWTH_WATERED = 1;
export const GROWTH_DRY = 0.15;

/** A harvest sells for its crop price; a perfect-season harvest earns this bonus. */
export const BEST_SEASON_BONUS = 2;

/** Layout of the playfield, in logical pixels. Garden ends at y=748, clear of the bottom bar at y=756. */
export const LAYOUT = {
  hudHeight: 96,
  sidebarWidth: 224,
  garden: { x: 236, y: 108, width: 1020, height: 640 },
  bedGap: 18,
  plotGap: 14,
  bottomBarHeight: 44,
};
