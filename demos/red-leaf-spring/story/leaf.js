// The red leaf: it hovers over a spot on the page, or rides the wind to the next one.
export function createLeaf({ cards, ground }) {
  const card = cards.make('leaf', 0.42, { middle: true, glow: true, edge: 13, spring: 90, damp: 9 });
  const g = card.group; const m = card.mesh;
  const at = { x: 0, z: 0 };
  let t = 0; let hover = 0.34; let waving = 0;
  let fly = null; // { x0, y0, z0, x1, y1, z1, t, dur, arc, done }
  const api = {
    at, card,
    /** "Over here!": it swells and hops until the reader comes. */
    wave: false,
    get flying() { return fly !== null; },
    set glow(v) { m.material.emissiveIntensity = v; },
    set hover(v) { hover = v; },
    place(x, z) { at.x = x; at.z = z; fly = null; g.position.set(x, ground(x, z) + hover, z); return api; },
    /** Ride the wind to (x, z); resolves when it gets there. */
    to(x, z, { dur = 1.7, arc = 0.9, y = null } = {}) {
      at.x = x; at.z = z;
      return new Promise((done) => {
        fly = { x0: g.position.x, y0: g.position.y, z0: g.position.z, x1: x, y1: y ?? ground(x, z) + hover, z1: z, t: 0, dur, arc, done };
      });
    },
    update(dt) {
      t += dt;
      waving += ((api.wave && !fly ? 1 : 0) - waving) * Math.min(1, dt * 4);
      g.scale.setScalar(1 + waving * (0.32 + Math.sin(t * 5) * 0.14));
      if (fly) {
        fly.t = Math.min(1, fly.t + dt / fly.dur);
        const k = fly.t; const e = k * k * (3 - 2 * k); const air = Math.sin(Math.PI * k);
        g.position.set(
          fly.x0 + (fly.x1 - fly.x0) * e + Math.sin(k * 11) * 0.2 * air,
          fly.y0 + (fly.y1 - fly.y0) * e + fly.arc * air + Math.sin(k * 17) * 0.07 * air,
          fly.z0 + (fly.z1 - fly.z0) * e);
        m.rotation.set(Math.sin(t * 6) * 0.7 * air, Math.sin(t * 5) * 1.1 * air, t * 2.6 * air % 6.283);
        if (k >= 1) { const f = fly; fly = null; f.done(); }
        return;
      }
      g.position.y += (ground(at.x, at.z) + hover + Math.sin(t * 2.4) * 0.045 + waving * 0.16 - g.position.y) * Math.min(1, dt * 6);
      m.rotation.set(0, Math.sin(t * 1.3) * 0.5, Math.sin(t * 2.1) * 0.28);
    },
  };
  return api;
}
