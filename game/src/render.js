// Gobble Getaway — everything the player sees, drawn on one canvas.
// One clear job: paint the world the simulation describes — the turkey, the
// farmer, the farmyard, the barn, the kitchen, the HUD, the title screen
// and the end screens — in one coherent autumn palette.
import { VIEW, GROUND_Y, TURKEY, FARMER, PX_PER_METRE, ESCAPE_METRES, MAX_LIVES, zoneForMetres } from './config.js';
import { KIND_FENCE, KIND_HAY, KIND_OVEN, KIND_PUMPKIN, KIND_CORN, KIND_FEATHER, obstacleSize } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCloud(ctx, x, y, scale, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 18 * scale, 0, Math.PI * 2);
  ctx.arc(x + 20 * scale, y - 8 * scale, 22 * scale, 0, Math.PI * 2);
  ctx.arc(x + 44 * scale, y, 18 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawSun(ctx, x, y) {
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(x, y, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffedb0';
  ctx.beginPath();
  ctx.arc(x, y, 24, 0, Math.PI * 2);
  ctx.fill();
}

function drawPumpkinPatch(ctx, x, y) {
  ctx.fillStyle = '#e07b24';
  ctx.beginPath();
  ctx.ellipse(x, y, 26, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b85c14';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 18);
  ctx.quadraticCurveTo(x - 8, y, x, y + 18);
  ctx.moveTo(x + 8, y - 16);
  ctx.quadraticCurveTo(x + 2, y, x + 8, y + 16);
  ctx.stroke();
  ctx.strokeStyle = '#4d7a2f';
  ctx.beginPath();
  ctx.moveTo(x, y - 20);
  ctx.quadraticCurveTo(x + 6, y - 30, x + 14, y - 28);
  ctx.stroke();
}

function drawFencePost(ctx, x, y) {
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(x, y - 46, 10, 46);
  ctx.fillStyle = '#a06a3d';
  ctx.fillRect(x - 2, y - 50, 14, 8);
}

export function drawTurkey(ctx, x, feetY, phase, opts) {
  const o = opts || {};
  const hidden = !!o.hidden;
  const invuln = !!o.invuln;
  const dashing = !!o.dashing;
  const bob = Math.sin(phase * 2) * 2;
  const legSwing = Math.sin(phase) * 9;
  if (invuln && Math.floor(phase * 6) % 2 === 0) ctx.globalAlpha = 0.45;
  if (hidden) {
    // Only the tail fan and a nervous eye peek out of the hay.
    ctx.fillStyle = '#8b5a2b';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(x + i * 9, feetY - 34);
      ctx.rotate(i * 0.28);
      ctx.beginPath();
      ctx.ellipse(0, -16, 7, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x + 8, feetY - 40, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(x + 9, feetY - 40, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  // Squash and stretch: landing flattens the turkey, jumping stretches it.
  const squash = o.squash || 0;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.scale(1 + squash * 0.18, 1 - squash * 0.22);
  ctx.translate(-x, -feetY);
  // Tail fan.
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(x - 14, feetY - 30 + bob);
    ctx.rotate(i * 0.32);
    ctx.fillStyle = i % 2 === 0 ? '#a06a2c' : '#7a4a1e';
    ctx.beginPath();
    ctx.ellipse(0, -22, 8, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c07a';
    ctx.beginPath();
    ctx.ellipse(0, -38, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Legs, mid-stride.
  ctx.strokeStyle = '#e8963c';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 4, feetY - 18 + bob);
  ctx.lineTo(x - 4 + legSwing, feetY);
  ctx.moveTo(x + 6, feetY - 18 + bob);
  ctx.lineTo(x + 6 - legSwing, feetY);
  ctx.stroke();
  // Body.
  ctx.fillStyle = dashing ? '#9c6a33' : '#8b5a2b';
  ctx.beginPath();
  ctx.ellipse(x, feetY - 30 + bob, 24, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a9743a';
  ctx.beginPath();
  ctx.ellipse(x + 4, feetY - 26 + bob, 16, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#6e4519';
  ctx.beginPath();
  ctx.ellipse(x - 2, feetY - 30 + bob, 13, 9, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Head, beak and wattle.
  ctx.fillStyle = '#7a4a1e';
  ctx.beginPath();
  ctx.arc(x + 18, feetY - 50 + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.moveTo(x + 27, feetY - 52 + bob);
  ctx.lineTo(x + 38, feetY - 48 + bob);
  ctx.lineTo(x + 27, feetY - 45 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d23c2e';
  ctx.beginPath();
  ctx.ellipse(x + 24, feetY - 42 + bob, 3, 6, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + 20, feetY - 53 + bob, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(x + 21, feetY - 53 + bob, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // A little pilgrim hat — Thanksgiving fancy dress, worn at a tilt.
  ctx.fillStyle = '#2b2b30';
  ctx.beginPath();
  ctx.ellipse(x + 19, feetY - 59 + bob, 17, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + 9, feetY - 74 + bob, 20, 15);
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(x + 16, feetY - 66 + bob, 6, 6);
  ctx.fillStyle = '#2b2b30';
  ctx.fillRect(x + 18, feetY - 64 + bob, 2, 2);
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function drawFarmer(ctx, x, feetY, phase, mode, opts) {
  const bob = Math.sin(phase * 2) * 1.5;
  const legSwing = Math.sin(phase) * 11;
  const searching = mode === 'search';
  const lunging = !!(opts && opts.lunging);
  if (lunging) {
    // Speed streaks behind a lunging farmer sell the burst.
    ctx.strokeStyle = 'rgba(255,243,214,0.75)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i += 1) {
      const ly = feetY - 26 - i * 16;
      ctx.beginPath();
      ctx.moveTo(x - 18, ly);
      ctx.lineTo(x - 58 - i * 10, ly);
      ctx.stroke();
    }
  }
  // Legs.
  ctx.strokeStyle = '#3d5a80';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 6, feetY - 34 + bob);
  ctx.lineTo(x - 6 + legSwing, feetY);
  ctx.moveTo(x + 8, feetY - 34 + bob);
  ctx.lineTo(x + 8 - legSwing, feetY);
  ctx.stroke();
  // Overalls and shirt.
  ctx.fillStyle = '#3d5a80';
  ctx.fillRect(x - 14, feetY - 52 + bob, 30, 22);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(x - 14, feetY - 66 + bob, 30, 16);
  ctx.fillStyle = '#3d5a80';
  ctx.fillRect(x - 10, feetY - 66 + bob, 7, 16);
  ctx.fillRect(x + 5, feetY - 66 + bob, 7, 16);
  // Arms, pumping as he runs (or scratching his head while searching).
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  if (searching) {
    ctx.moveTo(x + 12, feetY - 60 + bob);
    ctx.lineTo(x + 22, feetY - 78 + bob);
  } else {
    ctx.moveTo(x + 14, feetY - 60 + bob);
    ctx.lineTo(x + 24, feetY - 48 + bob - legSwing * 0.5);
    ctx.moveTo(x - 12, feetY - 60 + bob);
    ctx.lineTo(x - 22, feetY - 48 + bob + legSwing * 0.5);
  }
  ctx.stroke();
  if (opts && opts.knifeReady) {
    // A raised carving knife telegraphs the throw a beat before it flies.
    drawCarvingKnife(ctx, x + 30, feetY - 56 + bob, 0.6);
  }
  // Head.
  ctx.fillStyle = '#f0c08a';
  ctx.beginPath();
  ctx.arc(x + 2, feetY - 76 + bob, 12, 0, Math.PI * 2);
  ctx.fill();
  // Angry brows and moustache.
  ctx.strokeStyle = '#5a3a1a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - 4, feetY - 82 + bob);
  ctx.lineTo(x + 2, feetY - 79 + bob);
  ctx.moveTo(x + 10, feetY - 82 + bob);
  ctx.lineTo(x + 4, feetY - 79 + bob);
  ctx.stroke();
  ctx.fillStyle = '#5a3a1a';
  ctx.beginPath();
  ctx.ellipse(x + 3, feetY - 69 + bob, 7, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat.
  ctx.fillStyle = '#e8c84a';
  ctx.beginPath();
  ctx.ellipse(x + 2, feetY - 84 + bob, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 2, feetY - 88 + bob, 11, 7, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawOven(ctx, x, top, w, h, flameOn, time) {
  // The kitchen oven: a big steel box with a glowing door and flame jets.
  ctx.fillStyle = '#5b6068';
  roundRect(ctx, x, top, w, h, 6);
  ctx.fill();
  ctx.fillStyle = '#2f333a';
  roundRect(ctx, x + 8, top + 10, w - 16, h - 26, 4);
  ctx.fill();
  ctx.fillStyle = flameOn ? '#ff7a1a' : '#3a2a18';
  roundRect(ctx, x + 14, top + 16, w - 28, h - 38, 3);
  ctx.fill();
  if (flameOn) {
    ctx.fillStyle = '#ffd94d';
    roundRect(ctx, x + 20, top + 22, w - 40, h - 50, 2);
    ctx.fill();
  }
  ctx.fillStyle = '#c8ccd2';
  ctx.fillRect(x + 10, top - 6, w - 20, 6);
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(x + 20 + i * 20, top + h - 8, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (flameOn) {
    for (let i = 0; i < 3; i += 1) {
      const fx = x + 14 + i * 24;
      const flick = Math.sin(time * 14 + i * 2) * 6;
      ctx.fillStyle = i % 2 === 0 ? '#ff7a1a' : '#ffc93d';
      ctx.beginPath();
      ctx.moveTo(fx, top);
      ctx.quadraticCurveTo(fx + 8, top - 34 + flick, fx + 16, top);
      ctx.closePath();
      ctx.fill();
    }
  }
}

export function drawCarvingKnife(ctx, x, y, spin) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  ctx.fillStyle = '#dfe6ee';
  ctx.beginPath();
  ctx.moveTo(-4, -26);
  ctx.lineTo(4, -26);
  ctx.lineTo(0, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a97a8';
  ctx.beginPath();
  ctx.moveTo(-4, -26);
  ctx.lineTo(0, 6);
  ctx.lineTo(4, -26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  roundRect(ctx, -5, 6, 10, 16, 3);
  ctx.fill();
  ctx.restore();
}

function drawCorn(ctx, x, y) {
  ctx.fillStyle = '#7cb342';
  ctx.beginPath();
  ctx.ellipse(x - 8, y - 6, 7, 3, -0.6, 0, Math.PI * 2);
  ctx.ellipse(x + 8, y - 6, 7, 3, 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.ellipse(x, y, 9, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8a91c';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + i * 5, y - 12);
    ctx.lineTo(x + i * 5, y + 12);
    ctx.stroke();
  }
}

function drawGoldenFeather(ctx, x, y, time) {
  const glow = 0.5 + Math.sin(time * 5) * 0.2;
  ctx.globalAlpha = glow;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.ellipse(x, y, 7, 20, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 18);
  ctx.lineTo(x + 4, y + 20);
  ctx.stroke();
}

function drawHaystack(ctx, x, y, w, h) {
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + w / 2, y - h - 14, x + w, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b8862e';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 10 + i * 14, y - 6);
    ctx.quadraticCurveTo(x + 14 + i * 14, y - h * 0.55, x + 8 + i * 14, y - h * 0.8);
    ctx.stroke();
  }
}

function drawBackground(ctx, zoneIndex, camX, time) {
  const zone = zoneForMetres(0).zone;
  void zone;
  const sky = zoneIndex === 2
    ? ['#f7c873', '#d97b4f']
    : zoneIndex === 1 ? ['#e8b06a', '#c96f3a'] : ['#ffd9a0', '#ff9e57'];
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, sky[0]);
  grad.addColorStop(0.62, sky[1]);
  grad.addColorStop(0.62, '#8a5a33');
  grad.addColorStop(1, '#6e4519');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawSun(ctx, 820, 74);
  drawCloud(ctx, 180 - (camX * 0.08) % 1200, 66, 1, 'rgba(255,244,220,0.9)');
  drawCloud(ctx, 560 - (camX * 0.12) % 1200, 110, 0.8, 'rgba(255,244,220,0.75)');
  drawCloud(ctx, 900 - (camX * 0.05) % 1200, 48, 1.1, 'rgba(255,244,220,0.85)');
  // Autumn leaves drifting down — the scene is alive even between jumps.
  const leafColors = ['#e07b24', '#d9a441', '#c0392b', '#b8862e'];
  for (let i = 0; i < 12; i += 1) {
    const lx = (((i * 173 + time * 36 + camX * 0.25) % 1040) + 1040) % 1040 - 40;
    const ly = (((i * 97 + time * 24) % 300) + 300) % 300 + 20;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(Math.sin(time * 2 + i) * 0.9);
    ctx.fillStyle = leafColors[i % 4];
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Two birds crossing the sky.
  ctx.strokeStyle = '#5a3a1a';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i += 1) {
    const bx = (((i * 520 + time * 28 + camX * 0.1) % 1120) + 1120) % 1120 - 80;
    const by = 56 + i * 34 + Math.sin(time * 1.5 + i * 2) * 6;
    const flap = Math.sin(time * 9 + i * 3) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by);
    ctx.quadraticCurveTo(bx - 3, by - 6 - flap, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 6 - flap, bx + 9, by);
    ctx.stroke();
  }
  // Distant hills.
  ctx.fillStyle = zoneIndex === 2 ? '#a85f3c' : '#7a9a4d';
  ctx.beginPath();
  ctx.moveTo(0, 380);
  for (let x = 0; x <= VIEW.width; x += 60) {
    ctx.lineTo(x, 360 + Math.sin((x + camX * 0.3) * 0.012) * 22);
  }
  ctx.lineTo(VIEW.width, 452);
  ctx.lineTo(0, 452);
  ctx.closePath();
  ctx.fill();
  if (zoneIndex === 1) {
    // Inside the barn: red plank walls, beams and swaying lanterns, so
    // the second stage reads as its own place at a glance.
    ctx.fillStyle = '#7e3524';
    ctx.fillRect(0, 250, VIEW.width, GROUND_Y - 250);
    ctx.fillStyle = '#6d2c1e';
    for (let x = -((camX) % 90); x < VIEW.width; x += 90) {
      ctx.fillRect(x, 250, 5, GROUND_Y - 250);
    }
    ctx.fillStyle = '#5d2718';
    ctx.fillRect(0, 250, VIEW.width, 12);
    ctx.fillRect(0, 330, VIEW.width, 10);
    const lStart = Math.floor(camX / 480) * 480;
    for (let wx = lStart; wx < camX + VIEW.width + 480; wx += 480) {
      const sx = wx - camX + 200;
      const sway = Math.sin(time * 1.3 + wx) * 4;
      ctx.strokeStyle = '#3a1c10';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, 250);
      ctx.lineTo(sx + sway, 282);
      ctx.stroke();
      ctx.fillStyle = '#ffca6a';
      ctx.beginPath();
      ctx.arc(sx + sway, 290, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,202,106,0.25)';
      ctx.beginPath();
      ctx.arc(sx + sway, 290, 22, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Ground.
  ctx.fillStyle = zoneIndex === 2 ? '#c9a06a' : '#9c7a3f';
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = zoneIndex === 2 ? '#b78d55' : '#8a6a35';
  for (let x = -((camX) % 80); x < VIEW.width; x += 80) {
    ctx.fillRect(x, GROUND_Y + 14, 46, 4);
  }
  if (zoneIndex === 2) {
    // Kitchen tiles along the back wall.
    ctx.fillStyle = '#f3e2c2';
    ctx.fillRect(0, 300, VIEW.width, 60);
    ctx.strokeStyle = '#d9c49a';
    ctx.lineWidth = 2;
    for (let x = -((camX) % 60); x < VIEW.width; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 300);
      ctx.lineTo(x, 360);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, 330);
    ctx.lineTo(VIEW.width, 330);
    ctx.stroke();
    // A set dinner table with a silver dome cloche — the main course the
    // turkey is running from, made visible in the kitchen.
    const tStart = Math.floor(camX / 900) * 900;
    for (let wx = tStart; wx < camX + VIEW.width + 900; wx += 900) {
      const sx = wx - camX;
      ctx.fillStyle = '#7a4a2a';
      ctx.fillRect(sx, GROUND_Y - 46, 120, 9);
      ctx.fillRect(sx + 8, GROUND_Y - 37, 8, 37);
      ctx.fillRect(sx + 104, GROUND_Y - 37, 8, 37);
      ctx.fillStyle = '#fff8e6';
      ctx.fillRect(sx + 4, GROUND_Y - 55, 112, 10);
      ctx.fillStyle = '#c8ccd2';
      ctx.beginPath();
      ctx.arc(sx + 60, GROUND_Y - 55, 24, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#8a97a8';
      ctx.fillRect(sx + 55, GROUND_Y - 60, 10, 5);
    }
  } else if (zoneIndex === 0) {
    // Fence posts marching past in the farmyard.
    const start = Math.floor(camX / 120) * 120;
    for (let wx = start; wx < camX + VIEW.width + 120; wx += 120) {
      drawFencePost(ctx, wx - camX, GROUND_Y + 2);
    }
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(0, GROUND_Y - 34, VIEW.width, 6);
    ctx.fillRect(0, GROUND_Y - 14, VIEW.width, 6);
  }
  // Pumpkins dotted along the field.
  const pStart = Math.floor(camX / 340) * 340;
  for (let wx = pStart; wx < camX + VIEW.width + 340; wx += 340) {
    drawPumpkinPatch(ctx, wx - camX + 60, GROUND_Y + 2);
  }
}

function drawSpeechBubble(ctx, x, y, text) {
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = '#fff8e6';
  roundRect(ctx, x, y - 26, w, 26, 12);
  ctx.fill();
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#7a3a1a';
  ctx.fillText(text, x + 11, y - 8);
  ctx.beginPath();
  ctx.moveTo(x + 16, y);
  ctx.lineTo(x + 26, y + 10);
  ctx.lineTo(x + 30, y);
  ctx.closePath();
  ctx.fill();
}

export function drawHud(ctx, world, score, best) {
  const metres = Math.floor(world.turkey.x / PX_PER_METRE);
  const { zone } = zoneForMetres(metres);
  ctx.fillStyle = 'rgba(40,20,8,0.72)';
  roundRect(ctx, 12, 10, VIEW.width - 24, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${score}`, 26, 32);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`DISTANCE ${metres} m / ${ESCAPE_METRES} m`, 26, 52);
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(zone.name, VIEW.width / 2, 32);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`BEST ${best}`, VIEW.width / 2, 52);
  // Lives as hearts.
  ctx.textAlign = 'right';
  for (let i = 0; i < MAX_LIVES; i += 1) {
    const hx = VIEW.width - 34 - i * 30;
    const hy = 34;
    ctx.fillStyle = i < world.lives ? '#ff5a4d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(hx - 6, hy - 3, 7, 0, Math.PI * 2);
    ctx.arc(hx + 6, hy - 3, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - 12, hy - 1);
    ctx.lineTo(hx, hy + 11);
    ctx.lineTo(hx + 12, hy - 1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.textAlign = 'left';
  // Combo multiplier, when the turkey is chaining corn.
  if (world.comboMult > 1) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`COMBO x${world.comboMult}`, VIEW.width - 330, 32);
    ctx.textAlign = 'left';
  }
  // Dash meter, left of the hearts so nothing overlaps.
  const dashReady = world.turkey.dashCooldown <= 0;
  const dashX = VIEW.width - 300;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, dashX, 44, 110, 8, 4);
  ctx.fill();
  ctx.fillStyle = dashReady ? '#7dd87d' : '#ffd166';
  const frac = dashReady ? 1 : 1 - world.turkey.dashCooldown / 1.6;
  roundRect(ctx, dashX, 44, 110 * Math.max(0, frac), 8, 4);
  ctx.fill();
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(dashReady ? 'DASH READY  [SHIFT]' : 'DASH...', dashX, 40);
  // Farmer alarm.
  if (world.farmerAlarm) {
    ctx.fillStyle = '#ff3b30';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const blink = Math.floor(world.time * 6) % 2 === 0;
    if (blink) ctx.fillText(world.rush ? 'FREEDOM RUSH — THE FARMER IS SPRINTING!' : '! THE FARMER IS RIGHT BEHIND YOU !', VIEW.width / 2, 92);
    ctx.textAlign = 'left';
  }
  // Controls reminder, small and out of the way.
  ctx.fillStyle = 'rgba(255,243,214,0.85)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('SPACE / CLICK jump  •  SHIFT dash  •  DOWN hide in hay  •  P pause  •  M sound', 26, VIEW.height - 12);
}

function drawWorldObjects(ctx, world, camX) {
  for (const obstacle of world.obstacles) {
    const sx = obstacle.x - camX;
    if (sx < -140 || sx > VIEW.width + 140) continue;
    const { w, h } = obstacleSize(obstacle.kind);
    const top = GROUND_Y - h;
    if (obstacle.kind === KIND_FENCE) {
      ctx.fillStyle = '#8a5a33';
      ctx.fillRect(sx, top, 8, h);
      ctx.fillRect(sx + w - 8, top, 8, h);
      ctx.fillStyle = '#a06a3d';
      ctx.fillRect(sx - 4, top + 8, w + 8, 7);
      ctx.fillRect(sx - 4, top + 28, w + 8, 7);
    } else if (obstacle.kind === KIND_HAY) {
      drawHaystack(ctx, sx, GROUND_Y, w, h);
    } else if (obstacle.kind === KIND_OVEN) {
      const flameOn = ((world.time + obstacle.phase) % 2.4) < 1.3;
      drawOven(ctx, sx, top, w, h, flameOn, world.time);
    } else if (obstacle.kind === KIND_PUMPKIN) {
      drawPumpkinPatch(ctx, sx + w / 2, GROUND_Y + 2);
    }
  }
  for (const pickup of world.pickups) {
    if (pickup.taken) continue;
    const sx = pickup.x - camX;
    if (sx < -40 || sx > VIEW.width + 40) continue;
    if (pickup.kind === KIND_CORN) drawCorn(ctx, sx, pickup.y);
    else drawGoldenFeather(ctx, sx, pickup.y, world.time);
  }
  for (const knife of world.knives) {
    const sx = knife.x - camX;
    if (sx < -40 || sx > VIEW.width + 40) continue;
    drawCarvingKnife(ctx, sx, knife.y, knife.stuck ? 0.6 : knife.spin);
  }
  for (const particle of world.particles) {
    ctx.fillStyle = particle.color;
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.fillRect(particle.x - camX, particle.y, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const floater of world.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, floater.life));
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x - camX, floater.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

export function drawPlayScene(ctx, world, score, best) {
  // The turkey sits right of centre, so the chasing farmer stays visible
  // at the left edge instead of running off screen.
  const camX = Math.max(0, world.turkey.x - 460);
  ctx.save();
  if (world.shake > 0) {
    ctx.translate(Math.sin(world.time * 91) * world.shake * 0.6, Math.cos(world.time * 113) * world.shake * 0.5);
  }
  drawBackground(ctx, world.zoneIndex, camX, world.time);
  drawWorldObjects(ctx, world, camX);
  // The farmer, behind the turkey.
  const farmerSX = world.farmer.x - camX;
  drawFarmer(ctx, farmerSX, GROUND_Y, world.farmer.runPhase, world.farmer.mode, {
    lunging: world.farmer.lungeTimer > 0 || world.farmer.lungeWindup > 0,
    knifeReady: world.farmer.throwTimer < 0.6 && world.farmer.mode === 'chase' && !world.turkey.hidden,
  });
  if (world.lastShout && world.farmer.shoutTimer > 2.2) {
    drawSpeechBubble(ctx, Math.max(8, farmerSX - 30), GROUND_Y - 118, world.lastShout);
  }
  // The turkey.
  const turkeySX = world.turkey.x - camX;
  drawTurkey(ctx, turkeySX, world.turkey.y, world.turkey.runPhase, {
    hidden: world.turkey.hidden,
    invuln: world.turkey.invulnTimer > 0,
    dashing: world.turkey.dashTimer > 0,
    squash: world.turkey.squash,
  });
  // Dash speed lines streaking behind the turkey.
  if (world.turkey.dashTimer > 0) {
    ctx.strokeStyle = 'rgba(255,243,214,0.7)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i += 1) {
      const ly = world.turkey.y - 20 - i * 14;
      ctx.beginPath();
      ctx.moveTo(turkeySX - 30, ly);
      ctx.lineTo(turkeySX - 90 - i * 12, ly);
      ctx.stroke();
    }
    // A dashing turkey gloats — comic timing, straight from the bird.
    if (world.turkey.dashTimer > 0.18) {
      drawSpeechBubble(ctx, Math.min(VIEW.width - 190, turkeySX - 20), world.turkey.y - 104, 'GOBBLE GOBBLE!');
    }
  }
  if (world.turkey.hidden) {
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDING...', turkeySX, world.turkey.y - 96);
    ctx.textAlign = 'left';
  }
  // Escape progress bar along the bottom.
  const progress = Math.min(1, Math.floor(world.turkey.x / PX_PER_METRE) / ESCAPE_METRES);
  ctx.fillStyle = 'rgba(40,20,8,0.55)';
  roundRect(ctx, 200, VIEW.height - 30, VIEW.width - 400, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#7dd87d';
  roundRect(ctx, 200, VIEW.height - 30, (VIEW.width - 400) * progress, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FREEDOM WOODS', VIEW.width / 2, VIEW.height - 34);
  ctx.textAlign = 'left';
  drawHud(ctx, world, score, best);
  // Zone banners: a new stage (or the Freedom Rush) announces itself.
  if (world.banner) {
    const b = world.banner;
    ctx.globalAlpha = Math.min(1, b.timer);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText(b.text, VIEW.width / 2, 170);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(b.sub, VIEW.width / 2, 202);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }
  // A soft vignette pulls the eye to the chase.
  const vg = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.45, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.85);
  vg.addColorStop(0, 'rgba(40,20,8,0)');
  vg.addColorStop(1, 'rgba(40,20,8,0.22)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.restore();
}

export function drawTitleScreen(ctx, world, best) {
  const camX = Math.max(0, world.turkey.x - 240);
  drawBackground(ctx, 0, camX, world.time);
  drawWorldObjects(ctx, world, camX);
  drawTurkey(ctx, 300, GROUND_Y, world.time * 6, {});
  drawFarmer(ctx, 120, GROUND_Y, world.time * 6, 'chase');
  // Warm overlay panel.
  ctx.fillStyle = 'rgba(60,30,8,0.62)';
  roundRect(ctx, 130, 44, VIEW.width - 260, 330, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('GOBBLE GETAWAY', VIEW.width / 2, 118);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText("A Turkey's Great Escape", VIEW.width / 2, 152);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', VIEW.width / 2, 186);
  ctx.fillText('Outrun him from the farmyard, through the barn, past the', VIEW.width / 2, 210);
  ctx.fillText('kitchen oven — and reach Freedom Woods before dinner.', VIEW.width / 2, 232);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText('SPACE / CLICK — jump      SHIFT — dash      DOWN — hide in hay', VIEW.width / 2, 268);
  ctx.fillText('Chain corn for COMBOS  •  near misses +100  •  dodge the knives  •  mind the oven.', VIEW.width / 2, 290);
  // Start button.
  ctx.fillStyle = '#e07b24';
  roundRect(ctx, VIEW.width / 2 - 130, 308, 260, 48, 12);
  ctx.fill();
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('▶  START THE ESCAPE', VIEW.width / 2, 339);
  if (best > 0) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE ${best}`, VIEW.width / 2, 366);
  }
  // The farmer's shout, drawn on top of the panel so it stays readable.
  drawSpeechBubble(ctx, 24, 408, 'THAT TURKEY IS MINE!');
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,243,214,0.8)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Keyboard + mouse  •  M sound  •  P pause', 26, VIEW.height - 12);
}

export function drawEndScreen(ctx, world, score, best) {
  const camX = Math.max(0, world.turkey.x - 240);
  drawBackground(ctx, world.zoneIndex, camX, world.time);
  drawWorldObjects(ctx, world, camX);
  if (world.won) {
    drawTurkey(ctx, Math.max(200, world.turkey.x - camX), GROUND_Y, world.time * 6, {});
  } else {
    drawFarmer(ctx, Math.max(200, world.turkey.x - camX) + 10, GROUND_Y, 0, 'chase');
  }
  ctx.fillStyle = 'rgba(40,16,6,0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  if (world.won) {
    ctx.fillStyle = '#7dd87d';
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText('ESCAPED!', VIEW.width / 2, 140);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('You made it to Freedom Woods. No turkey dinner tonight!', VIEW.width / 2, 180);
  } else {
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText('CAUGHT!', VIEW.width / 2, 140);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 22px system-ui, sans-serif';
    const causeText = world.cause === 'oven'
      ? 'The kitchen oven got you. Dinner is served...'
      : world.cause === 'knife'
        ? 'A carving knife ended the run. So close to freedom...'
        : 'The farmer finally got his hands on you.';
    ctx.fillText(causeText, VIEW.width / 2, 180);
  }
  // The ceremony: escapes earn a medal by lives left; a very early catch
  // earns the wooden spoon. Both are reasons to run again.
  ctx.font = 'bold 19px system-ui, sans-serif';
  if (world.won) {
    const medal = world.lives >= 3
      ? ['#ffd94d', '★ GOLD ESCAPE — untouched, all 3 lives! ★']
      : world.lives === 2
        ? ['#e8e8f0', '★ SILVER ESCAPE — home with 2 lives ★']
        : ['#e8a06a', '★ BRONZE ESCAPE — home by a feather ★'];
    ctx.fillStyle = medal[0];
    ctx.fillText(medal[1], VIEW.width / 2, 210);
  } else if (Math.floor(world.turkey.x / PX_PER_METRE) < 300) {
    ctx.fillStyle = '#c9a06a';
    ctx.fillText('WOODEN SPOON — caught before the barn!', VIEW.width / 2, 210);
  }
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`SCORE ${score}`, VIEW.width / 2, 240);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '18px system-ui, sans-serif';
  const metres = Math.floor(world.turkey.x / PX_PER_METRE);
  ctx.fillText(`Distance ${metres} m of ${ESCAPE_METRES} m  •  Best ${Math.max(best, score)}`, VIEW.width / 2, 274);
  ctx.fillText(`Lives left: ${world.lives}  •  Best combo x${world.bestCombo}  •  Score includes corn + near misses`, VIEW.width / 2, 300);
  // Restart button.
  ctx.fillStyle = '#e07b24';
  roundRect(ctx, VIEW.width / 2 - 130, 330, 260, 48, 12);
  ctx.fill();
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('↻  RUN AGAIN', VIEW.width / 2, 361);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click the button to restart', VIEW.width / 2, 404);
  ctx.textAlign = 'left';
}

export function drawPausedOverlay(ctx) {
  ctx.fillStyle = 'rgba(20,10,4,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press P to keep running', VIEW.width / 2, VIEW.height / 2 + 26);
  ctx.textAlign = 'left';
}
