// Gobble Getaway — keyboard and mouse input.
// One clear job: turn keys, clicks and pointer holds into one small input
// snapshot per frame, with edge-triggered jump and dash presses.
export class InputTracker {
  constructor(canvas) {
    this.keys = new Set();
    this.jumpQueued = false;
    this.dashQueued = false;
    this.startQueued = false;
    this.pauseQueued = false;
    this.muteQueued = false;
    this.mouse = { x: 0, y: 0, down: false, clicked: false, clickX: 0, clickY: 0 };
    this.canvas = canvas;
    this.onKeyDown = (event) => {
      const key = event.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
      if (event.repeat) return;
      this.keys.add(key);
      if (key === ' ' || key === 'arrowup' || key === 'w') this.jumpQueued = true;
      if (key === 'shift' || key === 'x') this.dashQueued = true;
      if (key === 'enter') this.startQueued = true;
      if (key === 'p' || key === 'escape') this.pauseQueued = true;
      if (key === 'm') this.muteQueued = true;
    };
    this.onKeyUp = (event) => this.keys.delete(event.key.toLowerCase());
    this.onMouseMove = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * this.canvas.width;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * this.canvas.height;
    };
    this.onMouseDown = (event) => {
      this.onMouseMove(event);
      this.mouse.down = true;
      this.mouse.clicked = true;
      this.mouse.clickX = this.mouse.x;
      this.mouse.clickY = this.mouse.y;
      if (event.button === 0) this.jumpQueued = true;
      if (event.button === 2) this.dashQueued = true;
    };
    this.onMouseUp = () => { this.mouse.down = false; };
    this.onContextMenu = (event) => event.preventDefault();
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  // Read the frame's input, then clear the one-shot presses.
  read() {
    const held = (key) => this.keys.has(key);
    const snapshot = {
      jumpPressed: this.jumpQueued,
      dashPressed: this.dashQueued,
      startPressed: this.startQueued,
      hideHeld: held('arrowdown') || held('s'),
      brakeHeld: held('arrowleft') || held('a'),
      sprintHeld: held('arrowright') || held('d') || this.mouse.down,
      pausePressed: this.pauseQueued,
      mutePressed: this.muteQueued,
      mouse: { ...this.mouse },
    };
    this.jumpQueued = false;
    this.dashQueued = false;
    this.startQueued = false;
    this.pauseQueued = false;
    this.muteQueued = false;
    this.mouse.clicked = false;
    return snapshot;
  }
}
