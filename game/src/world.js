// Gobble Getaway — the escape itself: state, physics, the farmer's chase,
// hazards, pickups, hiding and the win/lose rules. One clear job: given a
// frame of input, advance the world one step and report what happened.
import {
  GROUND_Y, PX_PER_METRE, ESCAPE_METRES, TURKEY, FARMER, GRAVITY,
  ZONES, zoneForMetres, metresFromPixels,
} from './config.js';
import { makeRandom, rangeRandom } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_PICKUP = 4;
export const EVENT_CAUGHT = 8;
export const EVENT_ESCAPED = 16;

export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_OVEN = 'oven';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_CORN = 'corn';
export const KIND_FEATHER = 'feather';

function obstacleWidth(kind) {
  if (kind === KIND_OVEN) return 78;
  if (kind === KIND_HAY) return 84;
  if (kind === KIND_PUMPKIN) return 44;
  return 34;
}

function obstacleHeight(kind) {
  if (kind === KIND_OVEN) return 66;
  if (kind === KIND_HAY) return 58;
  if (kind === KIND_PUMPKIN) return 40;
  return 52;
}

export function createWorld(seed) {
  const random = makeRandom(seed || 20261127);
  const world = {
    seed: seed || 20261127,
    random,
    time: 0,
    bonus: 0,
    lives: 3,
    over: false,
    won: false,
    cause: '',
    turkey: {
      x: 120, y: GROUND_Y, vy: 0, onGround: true,
      hidden: false, hideTimer: 0, hideCooldown: 0,
      dashTimer: 0, dashCooldown: 0, stumbleTimer: 0,
      invulnTimer: 0, runPhase: 0, facing: 1,
    },
    farmer: {
      x: -320, y: GROUND_Y, mode: 'chase', searchTimer: 0,
      throwTimer: 2.5, shoutTimer: 2.5, runPhase: 0, found: false,
    },
    obstacles: [],
    knives: [],
    pickups: [],
    particles: [],
    floaters: [],
    nextSpawnX: 620,
    zoneIndex: 0,
    farmerAlarm: false,
    lastShout: '',
  };
  return world;
}

export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  Object.keys(fresh).forEach((key) => { world[key] = fresh[key]; });
}

export function worldScore(world) {
  return metresFromPixels(world.turkey.x) * 2 + world.bonus;
}

export function worldMetres(world) {
  return metresFromPixels(world.turkey.x);
}

export function worldZone(world) {
  return zoneForMetres(worldMetres(world));
}

function spawnPattern(world, x) {
  const metres = worldMetres(world);
  const { index } = zoneForMetres(metres);
  const random = world.random;
  const roll = random();
  const kitchen = index >= 2;
  if (kitchen && roll < 0.24) {
    world.obstacles.push({ kind: KIND_OVEN, x, phase: random() * 2.4, tripped: false });
    return;
  }
  if (roll < 0.2) {
    world.obstacles.push({ kind: KIND_FENCE, x, tripped: false });
  } else if (roll < 0.36) {
    world.obstacles.push({ kind: KIND_HAY, x, tripped: false });
  } else if (roll < 0.52) {
    for (let i = 0; i < 3; i += 1) {
      world.pickups.push({ kind: KIND_CORN, x: x + i * 46, y: GROUND_Y - 64 - (i === 1 ? 26 : 0) });
    }
  } else if (roll < 0.66) {
    world.obstacles.push({ kind: KIND_PUMPKIN, x, vx: -46, tripped: false });
  } else if (roll < 0.74) {
    world.pickups.push({ kind: KIND_FEATHER, x, y: GROUND_Y - 150 });
  } else {
    world.obstacles.push({ kind: KIND_FENCE, x, tripped: false });
    world.pickups.push({ kind: KIND_CORN, x: x + 90, y: GROUND_Y - 64 });
  }
}

function burstFeathers(world, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x, y,
      vx: rangeRandom(world.random, -160, 160),
      vy: rangeRandom(world.random, -260, -40),
      life: rangeRandom(world.random, 0.4, 0.9),
      color: world.random() < 0.5 ? '#8b5a2b' : '#e8c07a',
      size: rangeRandom(world.random, 4, 9),
    });
  }
}

function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color: color || '#fff3d6', life: 1.1 });
}

function loseLife(world, cause, sounds) {
  const turkey = world.turkey;
  if (turkey.invulnTimer > 0 || world.over) return 0;
  world.lives -= 1;
  turkey.invulnTimer = 2.0;
  turkey.stumbleTimer = 0.7;
  burstFeathers(world, turkey.x, turkey.y - 30, 14);
  if (sounds) sounds.thud();
  if (world.lives <= 0) {
    world.over = true;
    world.won = false;
    world.cause = cause;
    if (sounds) sounds.loseJingle();
    return EVENT_HIT | EVENT_OVER | (cause === 'caught' ? EVENT_CAUGHT : 0);
  }
  return EVENT_HIT;
}

function turkeyBox(turkey) {
  return {
    left: turkey.x - TURKEY.width / 2, right: turkey.x + TURKEY.width / 2,
    top: turkey.y - TURKEY.height, bottom: turkey.y,
  };
}

// Advance the world one fixed step. `input` comes from InputTracker.read().
// `sounds` may be null (screenshot staging runs silent).
export function stepWorld(world, dt, input, sounds) {
  if (world.over) return 0;
  let events = 0;
  const turkey = world.turkey;
  const farmer = world.farmer;
  world.time += dt;
  const metres = worldMetres(world);
  const { index, zone } = zoneForMetres(metres);
  world.zoneIndex = index;

  if (turkey.invulnTimer > 0) turkey.invulnTimer -= dt;
  if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;
  if (turkey.hideCooldown > 0) turkey.hideCooldown -= dt;
  if (turkey.stumbleTimer > 0) turkey.stumbleTimer -= dt;
  if (farmer.throwTimer > 0) farmer.throwTimer -= dt;
  if (farmer.shoutTimer > 0) farmer.shoutTimer -= dt;

  // --- Hiding: duck into a haystack and the farmer loses the trail. ---
  const nearHay = world.obstacles.some((o) => o.kind === KIND_HAY
    && Math.abs((o.x + obstacleWidth(KIND_HAY) / 2) - turkey.x) < 70
    && o.x < turkey.x + 60);
  if (input.hideHeld && nearHay && turkey.onGround && !turkey.hidden && turkey.hideCooldown <= 0) {
    turkey.hidden = true;
    turkey.hideTimer = TURKEY.hideTime;
    farmer.mode = 'search';
    farmer.searchTimer = 0;
    addFloater(world, turkey.x, turkey.y - 80, 'SHHH...', '#ffe9a8');
  }
  if (turkey.hidden) {
    turkey.hideTimer -= dt;
    if (turkey.hideTimer <= 0 || input.jumpPressed) {
      turkey.hidden = false;
      turkey.hideCooldown = 2.0;
      if (farmer.mode === 'search') {
        farmer.mode = 'chase';
        farmer.x = turkey.x - 320;
        farmer.shoutTimer = 0;
        if (sounds) sounds.farmerShout();
      }
    }
  }

  // --- Turkey movement: it always runs forward; the player steers the pace. ---
  if (!turkey.hidden) {
    let speed = TURKEY.runSpeed;
    if (input.sprintHeld) speed = TURKEY.sprintSpeed;
    if (input.brakeHeld) speed = TURKEY.brakeSpeed;
    if (turkey.stumbleTimer > 0) speed = 150;
    if (input.dashPressed && turkey.dashCooldown <= 0) {
      turkey.dashTimer = TURKEY.dashTime;
      turkey.dashCooldown = TURKEY.dashCooldown;
      if (sounds) sounds.flap();
    }
    if (turkey.dashTimer > 0) {
      turkey.dashTimer -= dt;
      speed = TURKEY.dashSpeed;
    }
    turkey.x += speed * dt;
    turkey.runPhase += dt * (speed / 28);
    if (input.jumpPressed && turkey.onGround) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.onGround = false;
      if (sounds) sounds.gobble();
    }
  }
  if (!turkey.onGround) {
    turkey.vy += GRAVITY * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= GROUND_Y) {
      turkey.y = GROUND_Y;
      turkey.vy = 0;
      turkey.onGround = true;
    }
  }

  // --- The farmer: chases, throws carving knives, and searches haystacks. ---
  const gap = turkey.x - farmer.x;
  world.farmerAlarm = gap < 340 && !turkey.hidden;
  if (farmer.mode === 'search') {
    farmer.searchTimer += dt;
    const target = turkey.x - 120;
    if (farmer.searchTimer < 1.2) {
      farmer.x += Math.sign(target - farmer.x) * 150 * dt;
    } else if (farmer.searchTimer > 2.6) {
      farmer.mode = 'chase';
      farmer.x = turkey.x - 320;
      farmer.shoutTimer = 0;
      if (sounds) sounds.farmerShout();
    }
  } else {
    // Proportional pursuit: the further behind he falls, the harder he
    // runs, so the chase stays on screen instead of fading away.
    let chaseSpeed = FARMER.baseSpeed + index * 10;
    if (gap > 380) chaseSpeed += FARMER.sprintBonus;
    chaseSpeed += Math.max(0, gap - 300) * 0.55;
    if (chaseSpeed > 560) chaseSpeed = 560;
    if (turkey.stumbleTimer > 0) chaseSpeed += 30;
    farmer.x += chaseSpeed * dt;
    farmer.runPhase += dt * (chaseSpeed / 30);
    if (farmer.shoutTimer <= 0 && gap < 300) {
      farmer.shoutTimer = 3.2;
      world.lastShout = world.random() < 0.5 ? 'HEY! GET BACK HERE!' : 'THAT TURKEY IS MINE!';
      if (sounds) sounds.farmerShout();
    }
    // The farmer only throws into open ground: a blade landing on top of a
    // fence the turkey is already jumping would be an unfair stack.
    const clearAhead = !world.obstacles.some((o) => o.x - turkey.x > 0 && o.x - turkey.x < 300);
    // ...and only where the blade will land clear of any obstacle, so the
    // turkey never has to jump a fence and a stuck blade in one arc.
    const landX = turkey.x + 345 * 0.78 + 150;
    const clearLanding = !world.obstacles.some((o) => Math.abs(o.x + 20 - landX) < 150);
    if (!clearLanding) {
      farmer.throwTimer = 0.4;
    } else if (!turkey.hidden && clearAhead && farmer.throwTimer <= 0 && gap < FARMER.throwRange && gap > 120) {
      farmer.throwTimer = zone.knifeEvery;
      // A fast, high throw that arcs over the turkey's head and sticks in
      // the dirt about 150 px ahead of where the turkey will be when it
      // lands. The flying blade is spectacle; the stuck blade is the hazard
      // the turkey must jump, and it stays put long enough to matter.
      const flightTime = 0.78;
      const startX = farmer.x + 44;
      world.knives.push({
        x: startX, y: farmer.y - 62,
        vx: (gap - 44 + 345 * flightTime + 150) / flightTime, vy: -480,
        spin: 0, stuck: false, stickTimer: 0,
      });
      if (sounds) sounds.knifeWhoosh();
    }
  }

  // --- Caught by the farmer (not while briefly invulnerable). ---
  if (!turkey.hidden && turkey.invulnTimer <= 0 && farmer.x + FARMER.width > turkey.x - FARMER.catchDistance) {
    events |= loseLife(world, 'caught', sounds);
    if (!world.over) {
      farmer.x = turkey.x - 340;
      farmer.throwTimer = 1.4;
      addFloater(world, turkey.x, turkey.y - 90, 'CAUGHT! -1 LIFE', '#ff6b5e');
      events |= EVENT_CAUGHT;
    } else {
      events |= EVENT_CAUGHT;
    }
    if (world.over) return events | EVENT_OVER;
  }

  // --- Spawn the road ahead. Nothing spawns near a stuck blade, so the
  // turkey never has to jump a fence and a knife in one arc. ---
  while (world.nextSpawnX < turkey.x + 1500) {
    const nearBlade = world.knives.some((k) => k.stuck && Math.abs(k.x - world.nextSpawnX) < 170);
    if (nearBlade) {
      world.nextSpawnX += 180;
      continue;
    }
    spawnPattern(world, world.nextSpawnX);
    world.nextSpawnX += (index >= 2 ? 260 : 300) + world.random() * 160;
  }

  // --- Obstacles: fences, hay, pumpkins and the kitchen oven. ---
  const box = turkeyBox(turkey);
  for (const obstacle of world.obstacles) {
    const w = obstacleWidth(obstacle.kind);
    const h = obstacleHeight(obstacle.kind);
    if (obstacle.kind === KIND_PUMPKIN) obstacle.x += obstacle.vx * dt;
    const top = GROUND_Y - h;
    const overlaps = !turkey.hidden && !turkey.invulnTimer
      && box.right > obstacle.x + 4 && box.left < obstacle.x + w - 4
      && box.bottom > top + 6;
    if (obstacle.kind === KIND_OVEN) {
      const flameOn = ((world.time + obstacle.phase) % 2.4) < 1.3;
      // The flame only burns feet below the oven's top edge: a clean jump
      // over the oven always clears the flame as well.
      const inFlame = flameOn && box.right > obstacle.x + 8 && box.left < obstacle.x + w - 8
        && box.bottom > top;
      if (overlaps && box.bottom > top + 10) {
        events |= loseLife(world, 'oven', sounds);
        obstacle.tripped = true;
        addFloater(world, turkey.x, turkey.y - 90, 'HOT! HOT! -1 LIFE', '#ff9a3d');
        if (sounds) sounds.ovenSizzle();
      } else if (inFlame && turkey.invulnTimer <= 0) {
        events |= loseLife(world, 'oven', sounds);
        addFloater(world, turkey.x, turkey.y - 90, 'SINGED! -1 LIFE', '#ff9a3d');
      }
      continue;
    }
    if (overlaps && !obstacle.tripped && turkey.y > top + 12) {
      obstacle.tripped = true;
      turkey.stumbleTimer = 0.7;
      farmer.x += 34;
      burstFeathers(world, turkey.x, turkey.y - 30, 6);
      addFloater(world, turkey.x, turkey.y - 80, obstacle.kind === KIND_HAY ? 'TRIP!' : 'OUCH!', '#ffd166');
      if (sounds) sounds.thud();
    }
  }

  // --- Thrown carving knives. A knife stuck in the dirt is still sharp:
  // the turkey runs onto it just as it would meet one mid-flight. ---
  for (const knife of world.knives) {
    if (knife.stuck) {
      knife.stickTimer -= dt;
    } else {
      knife.vy += 1400 * dt;
      knife.x += knife.vx * dt;
      knife.y += knife.vy * dt;
      knife.spin += dt * 14;
      if (knife.y >= GROUND_Y - 6) {
        knife.y = GROUND_Y - 6;
        knife.stuck = true;
        knife.stickTimer = 2.5;
      }
    }
    // Only a stuck blade hurts: a flying one arcs over the turkey's head.
    if (!knife.stuck) continue;
    if (!turkey.hidden && turkey.invulnTimer <= 0
      && knife.x > box.left - 6 && knife.x < box.right + 6
      && knife.y > box.top - 6 && knife.y < box.bottom + 6) {
      events |= loseLife(world, 'knife', sounds);
      knife.stuck = true;
      knife.stickTimer = 0.1;
      addFloater(world, turkey.x, turkey.y - 90, 'KNIFE! -1 LIFE', '#ff6b5e');
    }
  }

  // --- Pickups: corn for score, a golden feather for a big bonus. ---
  for (const pickup of world.pickups) {
    if (pickup.taken) continue;
    const dx = pickup.x - turkey.x;
    const dy = pickup.y - (turkey.y - 30);
    if (!turkey.hidden && Math.abs(dx) < 34 && Math.abs(dy) < 44) {
      pickup.taken = true;
      if (pickup.kind === KIND_CORN) {
        world.bonus += 50;
        addFloater(world, pickup.x, pickup.y - 20, '+50', '#ffd166');
        if (sounds) sounds.pickup();
      } else {
        world.bonus += 200;
        turkey.dashCooldown = 0;
        addFloater(world, pickup.x, pickup.y - 20, '+200 GOLDEN FEATHER!', '#ffe9a8');
        if (sounds) sounds.feather();
      }
      events |= EVENT_PICKUP;
    }
  }

  // --- Clean up what fell behind, and age particles and floaters. ---
  const behind = turkey.x - 500;
  world.obstacles = world.obstacles.filter((o) => o.x + obstacleWidth(o.kind) > behind);
  world.knives = world.knives.filter((k) => k.x > behind && k.stickTimer > -0.5);
  world.pickups = world.pickups.filter((p) => !p.taken && p.x > behind);
  for (const particle of world.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 900 * dt;
    particle.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const floater of world.floaters) {
    floater.y -= 34 * dt;
    floater.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);

  // --- Escape: reach Freedom Woods and the turkey is free. ---
  if (worldMetres(world) >= ESCAPE_METRES) {
    world.over = true;
    world.won = true;
    world.cause = 'escaped';
    if (sounds) sounds.winJingle();
    return events | EVENT_OVER | EVENT_ESCAPED;
  }
  if (world.over) return events | EVENT_OVER;
  return events;
}

export function obstacleSize(kind) {
  return { w: obstacleWidth(kind), h: obstacleHeight(kind) };
}
