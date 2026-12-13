(() => {
  if (customElements.get('tide-mark')) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const labels = { off: 'Radio off', seeking: 'Seeking a station', locked: 'Station locked' };
  const off = { x: 16, y: 15, r: 0, arcs: 0, rays: 0, water: 16, span: 10, middle: 0, last: 0, swell: 0, phase: 0 };
  const dip = { ...off, y: 18.5, r: 3, water: 18, span: 12, middle: 6 };
  const locked = { ...off, y: 16.5, r: 7.7, rays: 1, water: 19.4, span: 13.5, middle: 8.5, last: 3.5 };
  const rise = { ...locked, y: 15, r: 8.15, water: 20, middle: 10, last: 2, rays: 1.32 };

  function wave(x, phase) {
    return Math.cos((x - 16) * .4 - phase);
  }

  function seeking(phase) {
    const x = 16 - 7 * Math.cos(phase / 2);
    return {
      x, y: 12.7 + 1.9 * wave(x, phase), r: 2.65, arcs: 1, rays: 0,
      water: 19.7, span: 13.5, middle: 10, last: 0, swell: 1.9, phase
    };
  }

  function mix(a, b, t) {
    if (t >= 1) return b;
    const p = {};
    for (const key in a) p[key] = a[key] + (b[key] - a[key]) * t;
    p.phase = b.swell ? b.phase : a.phase;
    return p;
  }

  function frame(state, start, ms) {
    if (state === 'off') return mix(start, off, 1 - (1 - Math.min(ms / 220, 1)) ** 3);
    if (state === 'seeking') {
      const target = seeking(start.phase + ms * Math.PI / 680);
      if (ms >= 240) return target;
      const t = 1 - (1 - ms / 240) ** 3;
      const pose = mix(start, target, t);
      if (start.rays) {
        pose.rays = start.rays * Math.max(0, 1 - 2 * t);
        pose.arcs = Math.max(0, 2 * t - 1);
      }
      return pose;
    }

    // Pull the buoy below the horizon, then release it with a small rebound.
    if (ms < 105) return mix(start, dip, (ms / 105) ** 2);
    if (ms < 320) {
      const t = (ms - 105) / 215;
      const pose = mix(dip, rise, 1 - (1 - t) ** 3);
      pose.rays = rise.rays * t ** 1.5;
      pose.last = rise.last * t;
      return pose;
    }
    if (ms >= 600) return locked;
    const t = (ms - 320) / 280;
    return mix(locked, rise, (1 - t) ** 2 * Math.cos(t * Math.PI * 1.6));
  }

  const template = document.createElement('template');
  template.innerHTML = `
    <style>
      :host { display:inline-block; width:32px; aspect-ratio:1; vertical-align:middle }
      svg { display:block; width:100%; height:100%; overflow:hidden }
    </style>
    <svg viewBox="0 0 32 32" role="img" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <defs><clipPath id="sky"><rect width="32"/></clipPath></defs>
      <circle fill="#ff6c2e" clip-path="url(#sky)"/>
      <path stroke="#ff6c2e" stroke-width="2.1"/>
      <path stroke="#fff1d8" stroke-width="2.5"/>
    </svg>`;

  class TideMark extends HTMLElement {
    static observedAttributes = ['state'];

    constructor() {
      super();
      this.attachShadow({ mode: 'open' }).append(template.content.cloneNode(true));
      this.svg = this.shadowRoot.querySelector('svg');
      this.sky = this.svg.querySelector('rect');
      this.sun = this.svg.querySelector('circle');
      [this.signal, this.sea] = this.svg.querySelectorAll('path');
    }

    get state() {
      const value = this.getAttribute('state');
      return value === 'seeking' || value === 'locked' ? value : 'off';
    }

    set state(value) {
      this.setAttribute('state', value);
    }

    connectedCallback() {
      motion.addEventListener('change', this.reset);
      this.reset();
    }

    disconnectedCallback() {
      motion.removeEventListener('change', this.reset);
      cancelAnimationFrame(this.request);
    }

    attributeChangedCallback(name, before, after) {
      if (this.isConnected && before !== after) this.play(this.pose);
    }

    reset = () => this.play(null);

    play(start) {
      cancelAnimationFrame(this.request);
      const state = this.state;
      this.svg.setAttribute('aria-label', labels[state]);
      if (!start || motion.matches) {
        this.pose = state === 'seeking' ? seeking(2.4) : state === 'locked' ? locked : off;
        this.draw(this.pose);
        if (motion.matches || state !== 'seeking') return;
        start = this.pose;
      }

      const time = performance.now();
      const tick = now => {
        this.pose = frame(state, start, Math.max(0, now - time));
        this.draw(this.pose);
        if (this.pose !== locked && this.pose !== off) this.request = requestAnimationFrame(tick);
      };
      this.request = requestAnimationFrame(tick);
    }

    draw({ x, y, r, arcs, rays, water, span, middle, last, swell, phase }) {
      this.sky.setAttribute('height', water - 3.15 + swell);
      this.sun.setAttribute('cx', x);
      this.sun.setAttribute('cy', y);
      this.sun.setAttribute('r', r);

      let signal = '';
      if (arcs > .01) {
        for (const radius of [5.9, 9.2]) {
          const dx = radius * Math.sin(.76 * arcs);
          const top = y - radius * Math.cos(.76 * arcs);
          signal += `M${x - dx} ${top}a${radius} ${radius} 0 0 1 ${2 * dx} 0`;
        }
      }
      if (rays > .01) {
        for (let i = -2; i <= 2; i++) {
          const angle = i * Math.PI / 6;
          const dx = Math.sin(angle), dy = -Math.cos(angle);
          const inner = 11.8;
          signal += `M${16 + inner * dx} ${16.5 + inner * dy}l${2.35 * rays * dx} ${2.35 * rays * dy}`;
        }
      }
      this.signal.setAttribute('opacity', Math.min(1, 2 * (arcs + rays)));
      this.signal.setAttribute('d', signal);

      let sea = '';
      for (const [width, height] of [[span, water], [middle, water + 4.8], [last, water + 9.6]]) {
        if (width < .1) continue;
        if (swell < .01 || width === last) {
          sea += `M${16 - width} ${height}h${2 * width}`;
          continue;
        }
        for (let i = 0; i <= 32; i++) {
          const u = 16 + width * (i / 16 - 1);
          sea += `${i ? 'L' : 'M'}${u} ${height + swell * wave(u, phase)}`;
        }
      }
      this.sea.setAttribute('d', sea);
    }
  }

  customElements.define('tide-mark', TideMark);
})();
