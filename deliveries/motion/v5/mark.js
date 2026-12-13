(() => {
  if (customElements.get('tide-mark')) return

  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const off = { x: 0, y: 13, r: 0, level: 13, width: 5, a: 0, b: 0, inner: 0, outer: 0 }
  const locked = { x: 0, y: 11.5, r: 5.2, level: 22.7, width: 6, a: -1.7, b: 0, inner: 1, outer: 1 }

  function seeking(ms) {
    const t = ms / 410 + 0.8
    const x = 8 * Math.sin(t)
    const a = -2.15 * Math.cos(2 * t)
    const b = -2.15 * Math.sin(2 * t)
    const y = 9.75 + a * Math.cos(x / 3) + b * Math.sin(x / 3)
    return { x, y, r: 3.6, level: 17.8, width: 9, a, b, inner: 0, outer: 0 }
  }

  // Blend sine and cosine so the wave can change direction without jumping.
  function wave(width, level, a, b) {
    const step = width / 4
    const dx = step / 3
    let path = '', control = ''
    for (let i = -4; i <= 4; i++) {
      const x = 16 + step * i
      const angle = step * i / 3
      const cos = Math.cos(angle), sin = Math.sin(angle)
      const y = level + a * cos + b * sin
      const dy = (b * cos - a * sin) * dx / 3
      path += control ? `C${control} ${x - dx} ${y - dy} ${x} ${y}` : `M${x} ${y}`
      control = `${x + dx} ${y + dy}`
    }
    return path
  }

  function smooth(t) {
    t = Math.max(0, Math.min(1, t))
    return t * t * (3 - 2 * t)
  }

  function pulse(t) {
    t = Math.max(0, Math.min(1, t)) - 1
    return 1 + t * t * (3 * t + 2)
  }

  function transition(from, pose, ms, locking) {
    const progress = smooth((ms - (locking ? 0 : 55 * from.inner)) / 180)
    for (const key in pose) pose[key] = from[key] + (pose[key] - from[key]) * progress
    if (!locking) {
      pose.inner = from.inner * (1 - smooth(ms / 85))
      pose.outer = from.outer * (1 - smooth(ms / 70))
      return
    }

    // Lift the sun, displace the water on impact, then send two ripples out.
    const lift = 4 * progress * (1 - progress)
    const hit = smooth((ms - 100) / 85) - smooth((ms - 185) / 135)
    const rebound = smooth((ms - 210) / 130) - smooth((ms - 340) / 180)
    pose.y += (6.4 - pose.y) * lift + 1.25 * hit - .5 * rebound
    pose.r *= 1 - .22 * lift + .21 * hit - .055 * rebound
    pose.level += .3 * hit - .38 * rebound
    pose.a += 2.15 * hit - .85 * rebound
    pose.inner = from.inner + (1 - from.inner) * pulse((ms - 165) / 305)
    pose.outer = from.outer + (1 - from.outer) * pulse((ms - 235) / 355)
  }

  function broadcast(path, radius, amount) {
    if (amount === 0) return path.removeAttribute('d')
    const r = radius - .6 * (1 - amount)
    const x = r * Math.cos(.56 * amount)
    const y = r * Math.sin(.56 * amount)
    path.setAttribute('stroke-width', 2.35 * Math.min(1, amount * 2))
    path.setAttribute('d', `M${-x} ${-y}A${r} ${r} 0 0 0 ${-x} ${y} M${x} ${-y}A${r} ${r} 0 0 1 ${x} ${y}`)
  }

  class TideMark extends HTMLElement {
    static observedAttributes = ['state']
    #frame
    #pose
    #svg

    constructor() {
      super()
      this.attachShadow({ mode: 'open' }).innerHTML = `
        <style>
          :host { display:inline-block; width:32px; aspect-ratio:1; vertical-align:middle }
          svg { display:block; width:100%; height:100% }
        </style>
        <svg viewBox="0 0 32 32" role="img" fill="none" stroke="#fff4df"
             stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">
          <path/><path/>
          <circle fill="#ff6527" stroke="none"/>
          <g transform="translate(16 11.5)"><path/><path/></g>
        </svg>`
      this.#svg = this.shadowRoot.querySelector('svg')
    }

    connectedCallback() {
      reduce.addEventListener('change', this.#reset)
      this.#reset()
    }

    disconnectedCallback() {
      reduce.removeEventListener('change', this.#reset)
      cancelAnimationFrame(this.#frame)
    }

    #reset = () => this.#run(false)

    attributeChangedCallback(name, before, after) {
      if (before !== after && this.isConnected && this.#pose) this.#run(true)
    }

    #run(animate) {
      cancelAnimationFrame(this.#frame)
      const mode = this.getAttribute('state')
      const state = mode === 'seeking' || mode === 'locked' ? mode : 'off'
      this.#svg.setAttribute('aria-label', 'Radio ' + state)
      const from = this.#pose
      const start = performance.now()
      const locking = state === 'locked'
      const target = locking ? locked : off
      const duration = animate && !reduce.matches ? (locking ? 590 : 245) : 0

      const tick = now => {
        const ms = Math.max(now - start, 0)
        const pose = state === 'seeking' ? seeking(ms) : { ...target }
        if (ms < duration) transition(from, pose, ms, locking)
        this.#pose = pose
        this.#draw(pose)
        if (!reduce.matches && (ms < duration || state === 'seeking')) {
          this.#frame = requestAnimationFrame(tick)
        }
      }
      tick(start)
    }

    #draw({ x, y, r, level, width, a, b, inner, outer }) {
      const [surface, echo, sun, arcs] = this.#svg.children
      surface.setAttribute('d', wave(13, level, a, b))
      echo.setAttribute('d', wave(width, level + 6, a * .78, b * .78))
      sun.setAttribute('cx', 16 + x)
      sun.setAttribute('cy', y)
      sun.setAttribute('r', r)
      broadcast(arcs.children[0], 9.1, inner)
      broadcast(arcs.children[1], 13.5, outer)
    }
  }

  customElements.define('tide-mark', TideMark)
})()
