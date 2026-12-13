(() => {
  const off = { x: 16, y: 16, radius: 0, lower: 0, rays: 0, water: 20, sine: 0, cosine: 0, middle: .5, last: 0 };
  const locked = { x: 16, y: 17, radius: 8, lower: 0, rays: 1, water: 21, sine: 0, cosine: 0, middle: 1, last: 1 };

  const dip = { ...off, y: 18, radius: 2.25, lower: 2.25, water: 22.5 };
  const crest = { ...locked, y: 14.5, radius: 8.6, rays: 0, water: 20.5, cosine: -1.15, middle: 1.09, last: 0 };
  const catchLight = { ...locked, y: 17.6, radius: 7.8, rays: 1.045, water: 21.35, last: 1.18 };

  function seeking(t) {
    const x = 16 + 10 * Math.sin(t * Math.PI / 1250);
    // Mixing two amplitudes lets an interrupted wave fade from its current phase.
    const phase = 2.7 - t * Math.PI / 950;
    const y = 10.5 + 2.8 * Math.sin((x - 16) / 4 + phase);
    return {
      x, y, radius: 3.6, lower: 3.6, rays: 0, water: 19.5,
      sine: 3.8 * Math.cos(phase), cosine: 3.8 * Math.sin(phase), middle: 0, last: 0
    };
  }

  function blend(a, b, t) {
    const frame = {};
    for (const key in a) frame[key] = a[key] + (b[key] - a[key]) * t;
    // Arc over the swell when crossing it on a turn of the dial.
    frame.y -= Math.abs(b.x - a.x) * .8 * t * (1 - t);
    return frame;
  }

  function lock(from, t) {
    if (t < 140) return blend(from, dip, (t / 140) ** 1.6);
    if (t < 305) return blend(dip, crest, 1 - (1 - (t - 140) / 165) ** 2.5);
    if (t < 450) {
      const u = (t - 305) / 145;
      const frame = blend(crest, catchLight, u * u * (3 - 2 * u));
      frame.rays = catchLight.rays * (1 - (1 - u) ** 3);
      return frame;
    }
    return blend(catchLight, locked, 1 - (1 - (t - 450) / 170) ** 2);
  }

  function wave({ water, sine, cosine }) {
    if (!sine && !cosine) return 'M3 ' + water + 'H29';
    let d = '';
    for (let x = 3; x <= 29; x++) {
      const a = (x - 16) / 4;
      d += (x === 3 ? 'M' : 'L') + x + ' ' + (water + sine * Math.sin(a) + cosine * Math.cos(a));
    }
    return d;
  }

  class TideMark extends HTMLElement {
    static observedAttributes = ['state'];
    motion = matchMedia('(prefers-reduced-motion: reduce)');
    label = this.attachInternals();

    constructor() {
      super();
      this.label.role = 'img';
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `
        <style>
          :host { display: inline-block; width: 32px; aspect-ratio: 1; vertical-align: middle; }
          svg { display: block; width: 100%; height: 100%; }
        </style>
        <svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" aria-hidden="true">
          <clipPath id="horizon"><rect width="32" height="32"/></clipPath>
          <circle fill="#ff6627" clip-path="url(#horizon)"/>
          <path stroke="#ff6627" d="M-13.5 -2l2 .3 M-10 -10l1.7 1.7 M0 -14v2.5 M10 -10l-1.7 1.7 M13.5 -2l-2 .3"/>
          <g stroke="#fff2db">
            <path/>
            <path d="M-8 0H8"/>
            <path d="M-2 0H2"/>
          </g>
        </svg>`;
      this.sun = root.querySelector('circle');
      this.clip = root.querySelector('rect');
      [this.rays, this.sea, this.middle, this.last] = root.querySelectorAll('path');
    }

    connectedCallback() {
      this.motion.addEventListener('change', this.reset);
      this.reset();
    }

    disconnectedCallback() {
      this.motion.removeEventListener('change', this.reset);
      cancelAnimationFrame(this.request);
    }

    reset = () => {
      this.frame = null;
      this.update();
    };

    attributeChangedCallback() {
      this.update();
    }

    update() {
      if (!this.isConnected) return;
      const value = this.getAttribute('state');
      const state = value === 'seeking' || value === 'locked' ? value : 'off';
      if (this.frame && this.current === state) return;
      cancelAnimationFrame(this.request);
      this.current = state;
      this.label.ariaLabel = 'Radio ' + state;
      this.from = this.frame;
      this.start = performance.now();
      this.tick(this.start);
    }

    tick = now => {
      const t = Math.max(0, now - this.start);
      const scan = this.current === 'seeking';
      const reduced = this.motion.matches;
      let frame = scan ? seeking(reduced ? 275 : now) : this.current === 'locked' ? locked : off;
      const arriving = this.current === 'locked';
      const moving = this.from && !reduced && t < (arriving ? 620 : 260);
      if (moving) {
        frame = arriving ? lock(this.from, t) : blend(this.from, frame, 1 - (1 - t / 260) ** 3);
      }
      this.frame = frame;
      this.sun.setAttribute('cx', frame.x);
      this.sun.setAttribute('cy', frame.y);
      this.sun.setAttribute('r', frame.radius);
      this.clip.setAttribute('height', frame.y + frame.lower);
      this.rays.setAttribute('transform', `translate(${frame.x} ${frame.y}) scale(${frame.rays})`);
      this.sea.setAttribute('d', wave(frame));
      this.middle.setAttribute('transform', `translate(16 25) scale(${frame.middle})`);
      this.last.setAttribute('transform', `translate(16 29) scale(${frame.last})`);
      if (moving || (scan && !reduced)) this.request = requestAnimationFrame(this.tick);
    };
  }

  if (!customElements.get('tide-mark')) customElements.define('tide-mark', TideMark);
})();
