// Keyboard and mouse input with latched presses: a short tap of E, M or P
// is never swallowed by the fixed-timestep loop.

export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.pressed = new Set();
    this.click = null;
    this.mouse = { x: 0, y: 0, down: false };

    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(k);
      this.held.add(k);
    });
    window.addEventListener("keyup", (e) => {
      this.held.delete(e.key.toLowerCase());
    });
    window.addEventListener("blur", () => this.held.clear());

    canvas.addEventListener("mousemove", (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener("mousedown", (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.down = true;
      this.click = {
        x: (e.clientX - r.left) * (canvas.width / r.width),
        y: (e.clientY - r.top) * (canvas.height / r.height),
      };
    });
    window.addEventListener("mouseup", () => { this.mouse.down = false; });
  }

  down(...keys) {
    return keys.some((k) => this.held.has(k));
  }

  // True once per physical press.
  tapped(key) {
    if (this.pressed.has(key)) {
      this.pressed.delete(key);
      return true;
    }
    return false;
  }

  takeClick() {
    const c = this.click;
    this.click = null;
    return c;
  }

  // Movement axis from WASD / arrows, normalised.
  axis() {
    let x = 0, y = 0;
    if (this.down("a", "arrowleft")) x -= 1;
    if (this.down("d", "arrowright")) x += 1;
    if (this.down("w", "arrowup")) y -= 1;
    if (this.down("s", "arrowdown")) y += 1;
    const len = Math.hypot(x, y);
    if (len > 0) { x /= len; y /= len; }
    return { x, y };
  }

  endFrame() {
    this.pressed.clear();
  }
}
