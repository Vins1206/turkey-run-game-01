// Gobble Getaway — the game loop and screen flow.
// One clear job: own the canvas, the frame loop and the title -> play ->
// end state machine, and hand ?shot= scenes to the screenshot stager.
import { VIEW, STEP } from './config.js';
import { createWorld, stepWorld, resetWorld, worldScore, EVENT_OVER } from './world.js';
import { SoundBank } from './audio.js';
import { InputTracker } from './input.js';
import { stageShot } from './shots.js';
import {
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER,
  drawTitleScreen, drawPlayScene, drawEndScreen, drawPausedOverlay,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const world = createWorld(20261127);
const sounds = new SoundBank();
const input = new InputTracker(canvas);

let screen = SCREEN_TITLE;
let best = 0;
let paused = false;
let lastTime = 0;
let accumulator = 0;
let frozenShot = null;

function setStatus(text) {
  if (statusLine) statusLine.textContent = text;
}

function startRun() {
  resetWorld(world);
  screen = SCREEN_PLAY;
  paused = false;
  sounds.ensure();
  setStatus('The escape is on. Jump the fences, dodge the knives, mind the oven.');
}

function endRun() {
  const score = worldScore(world);
  if (score > best) best = score;
  screen = SCREEN_OVER;
  setStatus(world.won
    ? `Escaped! Score ${score}. Press Enter to run again.`
    : `Caught! Score ${score}. Press Enter to run again.`);
}

function inButton(mx, my, cx, cy, w, h) {
  return mx >= cx - w / 2 && mx <= cx + w / 2 && my >= cy - h / 2 && my <= cy + h / 2;
}

function handleClicks(snapshot) {
  if (!snapshot.mouse.clicked) return;
  const { clickX, clickY } = snapshot.mouse;
  if (screen === SCREEN_TITLE && inButton(clickX, clickY, VIEW.width / 2, 332, 260, 48)) {
    startRun();
  } else if (screen === SCREEN_OVER && inButton(clickX, clickY, VIEW.width / 2, 354, 260, 48)) {
    startRun();
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const snapshot = input.read();
  if (snapshot.mutePressed) sounds.toggleMute();
  handleClicks(snapshot);

  if (frozenShot) {
    drawFrozenShot();
    return;
  }

  if (screen === SCREEN_TITLE) {
    if (snapshot.startPressed || snapshot.jumpPressed) startRun();
    // Idle animation only: the real chase starts when the player does.
    world.time += STEP;
    world.turkey.runPhase += 0.25;
    world.farmer.runPhase += 0.25;
    drawTitleScreen(ctx, world, best);
    return;
  }

  if (screen === SCREEN_OVER) {
    if (snapshot.startPressed) startRun();
    drawEndScreen(ctx, world, worldScore(world), best);
    return;
  }

  // Playing.
  if (snapshot.pausePressed && !paused) {
    paused = true;
    setStatus('Paused. Press P to keep running.');
  } else if (snapshot.pausePressed && paused) {
    paused = false;
  }
  if (paused) {
    drawPlayScene(ctx, world, worldScore(world), best);
    drawPausedOverlay(ctx);
    return;
  }

  if (lastTime === 0) lastTime = now;
  let delta = (now - lastTime) / 1000;
  lastTime = now;
  if (delta > 0.1) delta = 0.1;
  accumulator += delta;
  while (accumulator >= STEP) {
    const events = stepWorld(world, STEP, snapshot, sounds);
    accumulator -= STEP;
    if (events & EVENT_OVER) {
      endRun();
      break;
    }
    // One snapshot per rendered frame: later steps in the same frame idle.
    snapshot.jumpPressed = false;
    snapshot.dashPressed = false;
  }
  drawPlayScene(ctx, world, worldScore(world), best);
}

function drawFrozenShot() {
  if (frozenShot.screen === SCREEN_TITLE) drawTitleScreen(ctx, world, 0);
  else if (frozenShot.screen === SCREEN_OVER) drawEndScreen(ctx, world, worldScore(world), 0);
  else drawPlayScene(ctx, world, worldScore(world), 0);
}

// Screenshot mode: stage the named scene once from the real simulation,
// render it, and freeze — a headless browser then captures a true render.
if (shotName) {
  frozenShot = stageShot(shotName, world);
  drawFrozenShot();
  setStatus(`Screenshot scene: ${shotName}.`);
} else {
  setStatus('Gobble Getaway. Press Enter or click Start the Escape.');
  requestAnimationFrame(frame);
}
