// Gobble Getaway — tuning and world constants.
// One clear job: every number that shapes how the escape feels lives here,
// so the world, the farmer and the renderer all agree on the same rules.
export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 452;
export const PX_PER_METRE = 24;
export const ESCAPE_METRES = 900;
export const STEP = 1 / 60;

export const TURKEY = {
  width: 46,
  height: 52,
  runSpeed: 300,
  sprintSpeed: 345,
  brakeSpeed: 170,
  jumpVelocity: -820,
  dashSpeed: 560,
  dashTime: 0.34,
  dashCooldown: 1.6,
  hideTime: 2.5,
};

export const FARMER = {
  width: 52,
  height: 78,
  baseSpeed: 252,
  searchSpeed: 120,
  sprintBonus: 46,
  catchDistance: 30,
  throwCooldown: 2.4,
  throwRange: 430,
  // The lunge: a telegraphed burst when he gets close — 0.4 s crouch and
  // shout, then 0.45 s at 700 px/s. A dash (or a haystack) answers it.
  lungeSpeed: 700,
  lungeTime: 0.45,
  lungeWindupTime: 0.4,
  lungeCooldown: 4.5,
};

export const GRAVITY = 2300;
export const MAX_LIVES = 3;

// The escape runs through three stages that grow harder: the open farmyard,
// the cluttered barn, then the kitchen, where the oven waits. Freedom Woods
// is the finish line, not a stage.
export const ZONES = [
  { name: 'FARMYARD', from: 0, to: 300, knifeEvery: 3.4, oven: false, sky: ['#ffd9a0', '#ff9e57'] },
  { name: 'THE BARN', from: 300, to: 600, knifeEvery: 2.6, oven: false, sky: ['#e8b06a', '#c96f3a'] },
  { name: 'THE KITCHEN', from: 600, to: 900, knifeEvery: 2.0, oven: true, sky: ['#f7c873', '#d97b4f'] },
];

export function zoneForMetres(metres) {
  for (let i = 0; i < ZONES.length; i += 1) {
    if (metres < ZONES[i].to) return { index: i, zone: ZONES[i] };
  }
  return { index: ZONES.length - 1, zone: ZONES[ZONES.length - 1] };
}

export function metresFromPixels(px) {
  return Math.floor(px / PX_PER_METRE);
}
