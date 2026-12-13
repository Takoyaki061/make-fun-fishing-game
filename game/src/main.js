// Embermere entry point: canvas setup, fixed-step loop, shot staging.
import { VIEW } from './config.js';
import { makeRng } from './random.js';
import { createWorld, updateWorld } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261213);
const canvas = document.getElementById('game');
canvas.width = VIEW.w; canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');

const world = createWorld(makeRng(seed));
const input = attachInput(canvas, world);
const shot = params.get('shot');
if (shot) stageShot(world, shot);
window.__embermere = world;

let last = performance.now(), acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now; acc += dt;
  const step = 1 / 60;
  while (acc >= step) {
    input.step(step);
    if (!shot) updateWorld(world, step);
    else { world.time += step; } // staged shots: animate water, freeze logic
    acc -= step;
  }
  render(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
canvas.focus();
