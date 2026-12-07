// VOID CHART — game loop, state machine and screenshot staging.
// States: briefing -> playing -> paused -> over. The ?shot= query stages
// a scene of this game's own code for screenshots (same pattern as the
// kit starter): ?shot=start|play|scan|end, each with a fixed seed.
import { VIEW_H, VIEW_W } from './config.js';
import { createAudio } from './audio.js';
import { consumeEdges, createInput } from './input.js';
import { render } from './render.js';
import { createWorld, logEntry, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const input = createInput(canvas);
const audio = createAudio();

let world = createWorld();
let state = 'briefing';
let last = performance.now();
let t = 0;
let lastScanTick = 0;
let lastHull = world.hull;
let lastValue = 0;
// While a staged screenshot scene is showing, the frame stays frozen
// (clock, scan and drift held) until the player first interacts —
// then the game plays on normally from that exact state.
let staged = Boolean(shot);

function restart() {
  world = createWorld();
  state = 'briefing';
  lastHull = world.hull;
  lastValue = 0;
  audio.setThrust(false);
}

// ---- Screenshot staging: pre-set world states of the live game ----
function applyShot(name) {
  if (name === 'start') {
    state = 'briefing';
  } else if (name === 'play') {
    state = 'playing';
    world.ship.x = 2380;
    world.ship.y = 1480;
    world.ship.vx = 120;
    world.ship.vy = -40;
    world.ship.angle = -0.6;
    world.ship.thrusting = true;
    world.fuel = 62;
    world.timeLeft = 214;
    world.elapsed = 86;
    completeSite(world, 'emberfall');
    completeSite(world, 'glaciem');
    world.scanTarget = world.sites.find((s) => s.id === 'threnody');
    world.scanTarget.scan = 0.45;
  } else if (name === 'scan') {
    state = 'playing';
    world.ship.x = 760;
    world.ship.y = 1680;
    world.ship.vx = 30;
    world.ship.vy = 12;
    world.ship.angle = -2.2;
    world.ship.thrusting = true;
    world.fuel = 41;
    world.timeLeft = 148;
    world.elapsed = 152;
    completeSite(world, 'emberfall');
    completeSite(world, 'glaciem');
    completeSite(world, 'threnody');
    completeSite(world, 'veyl-prime');
    world.scanTarget = world.sites.find((s) => s.id === 'hollow-ark');
    world.scanTarget.scan = 0.82;
  } else if (name === 'end') {
    state = 'over';
    world.fuel = 18;
    world.timeLeft = 43;
    world.elapsed = 257;
    completeSite(world, 'emberfall');
    completeSite(world, 'glaciem');
    completeSite(world, 'threnody');
    completeSite(world, 'veyl-prime');
    completeSite(world, 'hollow-ark');
    completeSite(world, 'shatter-belt');
    completeSite(world, 'pale-meridian');
    world.won = true;
    world.endReason = 'Survey target reached. The Reach is charted.';
  }
  // The staged frame is the state; freeze the clock so the shot is stable.
  render(ctx, world, state, 12.4);
  window.__shotReady = true;
}

function completeSite(w, id) {
  const site = w.sites.find((s) => s.id === id);
  if (!site || site.discovered) return;
  site.discovered = true;
  site.scan = 1;
  w.value += site.value;
  logEntry(w, `${site.name} — ${site.resource} +${site.value} cr`);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  const edges = consumeEdges(input);

  if (edges.mute) audio.setMuted(!audio.isMuted());
  if (edges.restart) restart();

  // Any real interaction unfreezes a staged scene.
  if (staged && (edges.clicked || edges.restart || input.up || input.down || input.left || input.right)) {
    staged = false;
  }

  if (!staged) t += dt;

  if (state === 'briefing') {
    if (edges.clicked || input.up || input.down || input.left || input.right) {
      audio.unlock();
      state = 'playing';
    }
  } else if (state === 'playing') {
    if (edges.pause) {
      state = 'paused';
      audio.setThrust(false);
    } else if (!staged) {
      audio.unlock();
      if (edges.clicked && input.clickX !== null) {
        // Convert the click from screen pixels to world coordinates.
        const camX = Math.max(0, Math.min(3200 - VIEW_W, world.ship.x - VIEW_W / 2));
        const camY = Math.max(0, Math.min(2400 - VIEW_H, world.ship.y - VIEW_H / 2));
        world.waypoint = { x: input.clickX + camX, y: input.clickY + camY };
      }
      const beforeScan = world.scanTarget ? world.scanTarget.scan : 0;
      updateWorld(world, dt, input);
      audio.setThrust(world.ship.thrusting);
      if (world.scanTarget && world.scanTarget.scan > beforeScan) {
        if (t - lastScanTick > 0.5) { lastScanTick = t; audio.scanTick(); }
      }
      if (world.scanTarget && world.scanTarget.scan < 0.05 && beforeScan >= 0.05) {
        audio.scanPing();
      }
      if (world.value > lastValue) { lastValue = world.value; audio.discovered(); }
      if (world.hull < lastHull) { lastHull = world.hull; audio.strike(); }
      if (world.won) { state = 'over'; audio.setThrust(false); audio.win(); }
      if (world.lost) { state = 'over'; audio.setThrust(false); audio.lose(); }
    }
  } else if (state === 'paused') {
    if (edges.pause) state = 'playing';
  }

  render(ctx, world, state, t);
  requestAnimationFrame(frame);
}

if (shot) {
  applyShot(shot);
} else {
  requestAnimationFrame(frame);
}

// Read-only hook for live play-tests (driving the game from a script).
window.__voidchart = {
  get world() { return world; },
  get state() { return state; },
  restart,
};

// Keep the loop alive for staged shots too, so the game stays playable
// after a screenshot is taken (the staged frame is only the first one).
if (shot) {
  last = performance.now();
  requestAnimationFrame(frame);
}
