export class Input {
  constructor(canvas, { interact, jump, pause, orbit, zoom }) {
    this.keys = new Set();
    this.move = { x: 0, z: 0 };
    this.glide = false;
    this.touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;
    document.body.classList.toggle('touch-mode', this.touch);
    this.onJump = jump;
    this.onInteract = interact;
    window.addEventListener('keydown', (e) => {
      if (
        e.code !== 'Escape' &&
        (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName) ||
          (e.target.closest('button') && e.code === 'Space'))
      )
        return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
        e.preventDefault();
      this.keys.add(e.code);
      if (e.repeat) return;
      if (e.code === 'Space') jump();
      if (e.code === 'KeyE') interact();
      if (e.code === 'Escape') pause();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.clear());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.clear();
    });
    let drag = null;
    const pointers = new Map();
    let pinch = 0;
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      drag = [e.clientX, e.clientY];
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) zoom((pinch - d) * 0.035);
        pinch = d;
      } else if (drag) {
        orbit((e.clientX - drag[0]) * 0.006, (e.clientY - drag[1]) * 0.004);
      }
      drag = [e.clientX, e.clientY];
    });
    const up = (e) => {
      pointers.delete(e.pointerId);
      drag = null;
      pinch = 0;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        zoom(e.deltaY * 0.01);
      },
      { passive: false },
    );
    const joy = document.querySelector('#joystick'),
      stick = document.querySelector('#stick');
    let joyId = null;
    const setJoy = (e) => {
      const r = joy.getBoundingClientRect();
      let x = e.clientX - r.left - r.width / 2,
        y = e.clientY - r.top - r.height / 2;
      const n = Math.hypot(x, y);
      if (n > 36) {
        x *= 36 / n;
        y *= 36 / n;
      }
      this.move = { x: x / 36, z: y / 36 };
      stick.style.transform = `translate(${x}px,${y}px)`;
    };
    joy.addEventListener('pointerdown', (e) => {
      joyId = e.pointerId;
      joy.setPointerCapture(e.pointerId);
      setJoy(e);
    });
    joy.addEventListener('pointermove', (e) => {
      if (e.pointerId === joyId) setJoy(e);
    });
    const release = () => {
      joyId = null;
      this.move = { x: 0, z: 0 };
      stick.style.transform = '';
    };
    joy.addEventListener('pointerup', release);
    joy.addEventListener('pointercancel', release);
    document.querySelector('#touch-jump').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      jump();
    });
    document.querySelector('#touch-interact').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      interact();
    });
    const glideBtn = document.querySelector('#touch-glide');
    glideBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      glideBtn.setPointerCapture(e.pointerId);
      this.glide = true;
      glideBtn.classList.add('held');
    });
    const stop = () => {
      this.glide = false;
      glideBtn.classList.remove('held');
    };
    glideBtn.addEventListener('pointerup', stop);
    glideBtn.addEventListener('pointercancel', stop);
  }
  clear() {
    this.keys.clear();
    this.move = { x: 0, z: 0 };
    this.glide = false;
    document.querySelector('#stick').style.transform = '';
    document.querySelector('#touch-glide').classList.remove('held');
  }
  read(yaw) {
    const k = this.keys;
    const x =
      (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) -
      (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) +
      this.move.x;
    const z =
      (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) -
      (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) +
      this.move.z;
    return {
      x: x * Math.cos(yaw) + z * Math.sin(yaw),
      z: z * Math.cos(yaw) - x * Math.sin(yaw),
      glide: k.has('ShiftLeft') || k.has('ShiftRight') || this.glide,
      run: k.has('ControlLeft'),
    };
  }
}
