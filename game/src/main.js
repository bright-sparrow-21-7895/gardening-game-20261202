/**
 * main.js — Sunpatch Garden's front door.
 *
 * It wires the canvas to the state: a fresh garden and a requestAnimationFrame
 * loop for play, or one fixed staged frame when the page is opened with
 * ?shot=1..4 (the screenshot scenes in shots.js, rendered at a frozen clock
 * so the same scene always paints the same pixels). Mouse and keyboard go
 * through input.js; drawing goes through render.js; neither lives here.
 */

import { VIEW } from './config.js';
import { createState } from './state.js';
import { drawGame } from './render.js';
import { handleClick, handleKey, plotAt, toLogical } from './input.js';
import { SHOT_NOW_MS, stageShot, shotSummary } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

/** The mouse, in logical canvas coordinates; the watering can follows it. */
const mouse = { x: VIEW.width / 2, y: VIEW.height / 2, inside: false };

/** Keep the screen-reader status line in step with the game's message. */
function announce(message) {
  if (status && status.textContent !== message) status.textContent = message;
}

/** Read the ?shot= query parameter, if the page was opened for a screenshot. */
function shotParam() {
  const value = new URLSearchParams(window.location.search).get('shot');
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= 4 ? number : null;
}

/**
 * Screenshot mode: stage the scene, paint exactly one frame at the frozen
 * clock, and stop. No loop, no input, nothing that could move a pixel
 * between runs — the frame is the scene, byte for byte, every time.
 */
function runShot(number) {
  const { state, mouse: shotMouse } = stageShot(number);
  mouse.x = shotMouse.x;
  mouse.y = shotMouse.y;
  mouse.inside = true;
  state.hoverPlot = -1;
  drawGame(ctx, state, mouse, SHOT_NOW_MS);
  announce(state.message);
  document.title = `Sunpatch Garden — shot ${number}`;
  console.log(`[sunpatch] shot ${number}: ${shotSummary(state)}`);
  window.__garden = state;
}

/** Play mode: a fresh garden, a frame loop, and the gardener's hands. */
function runGame() {
  const state = createState();
  window.__garden = state;

  canvas.addEventListener('pointermove', (event) => {
    const at = toLogical(canvas, event.clientX, event.clientY);
    mouse.x = at.x;
    mouse.y = at.y;
    mouse.inside = true;
    // Hover follows the pointer so the bed under it lights up.
    state.hoverPlot = plotAt(at.x, at.y);
  });
  canvas.addEventListener('pointerleave', () => {
    mouse.inside = false;
    state.hoverPlot = -1;
  });
  canvas.addEventListener('click', (event) => {
    const at = toLogical(canvas, event.clientX, event.clientY);
    handleClick(state, at.x, at.y);
  });
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (handleKey(state, event.key.toLowerCase())) event.preventDefault();
  });

  let lastMessage = '';
  const frame = (now) => {
    drawGame(ctx, state, mouse, now);
    if (state.message !== lastMessage) {
      lastMessage = state.message;
      announce(state.message);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

const shot = shotParam();
if (shot !== null) runShot(shot);
else runGame();
