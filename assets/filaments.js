// Each filament follows the cross-section of the same closed, twisting 3D curve.
// A perspective projection keeps the artwork portable, including on file:// pages.
const { sin, cos, PI } = Math;
const tau = 2 * PI;
const clamp = n => Math.max(0, Math.min(1, n));

export function makeField(count = 228, segments = 240) {
  const stride = segments + 1;
  const values = new Float32Array(count * stride * 3);
  const pulses = [];
  let seed = 407;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const dust = Array.from({ length: 650 }, () => {
    const az = random() * tau;
    const height = random() * 2 - 1;
    const r = 1.08 + random() * .63;
    const lat = Math.sqrt(1 - height * height);
    return [r * cos(az) * lat, r * sin(az) * lat, height * r, .4 + random() * 1.15];
  });
  for (let i = 0; i < count; i++) {
    const v = tau * i / count;
    const fuzz = i % 19 === 0 ? random() * .06 : .002 * random();
    // The cross section spins around the three lobes of a trefoil.
    for (let j = 0; j <= segments; j++) {
      const u = j / segments * tau;
      const twist = 3*u + .28 * sin(3*u + .5);
      const phase = v + .22 * sin(3*v + 3*u);
      const a = (.316 + fuzz + .055*cos(3*u - 1)) * cos(phase);
      const b = (.21 + fuzz) * sin(phase);
      const r = a * cos(twist) - b * sin(twist);
      const dx = cos(u) + 4 * cos(2*u), dy = -sin(u) + 4*sin(2*u);
      const inv = 1/Math.sqrt(dx*dx + dy*dy);
      const index = (i * stride + j) * 3;
      values[index] = .387 * (sin(u) + 2*sin(2*u)) - r * dy * inv;
      values[index + 1] = .387 * (cos(u) - 2*cos(2*u)) + r * dx * inv;
      values[index + 2] = -.52 * sin(3*u) + a * sin(twist) + b * cos(twist);
    }
    if (i % 5 === 0) pulses.push([i, random(), .018 + .04 * random(), .80 + random() * 1.25]);
  }

  const screen = new Float32Array(count * stride * 3);
  const colors = [
    ['#212865', '#192a8c', '#2030b7', '#3121a4', '#471d99', '#351453'],
    ['#142c98', '#0f43ea', '#088bff', '#3446ff', '#6c36d8', '#201cae'],
    ['#465dff', '#057cff', '#20c5ff', '#515dff', '#9960ff', '#5f47cf'],
  ];
  const chunk = Math.max(1, Math.round(segments / 16));
  const layers = Array.from({ length: 64 }, () => []);
  return function draw(ctx, size, { time = 0, scroll = 0, x = 0, y = 0, variant = 0 } = {}) {
    const yaw = -.2 + .19 * sin(time * .24) + scroll * 1.65 + x * .27 + variant * .56;
    const pitch = .20 + .16 * sin(time * .37) + .6 * scroll + y * .22;
    const roll = -.23 + time * .04 - .32 * scroll + variant;
    const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch), cr = cos(roll), sr = sin(roll);
    const zoom = 213 * (1 + .04 * sin(time * .4));
    function project(px, py, pz, offset) {
      const h = px * cy + pz * sy, d = pz * cy - px * sy;
      const k = py * cp + d * sp, z = d * cp - py * sp;
      const scale = zoom / (1 - z * .10);
      screen[offset] = (h * cr - k * sr) * scale;
      screen[offset + 1] = (h * sr + k * cr) * scale;
      screen[offset + 2] = z;
    }
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.scale(size / 760, size / 760);
    ctx.translate(380, 380);
    ctx.fillStyle = '#3854be';
    for (const dot of dust) {
      project(dot[0], dot[1], dot[2], 0);
      const radius = dot[3] * (.8 + screen[2] * .25);
      ctx.globalAlpha = .14 + .24 * clamp(.65 + screen[2]);
      ctx.fillRect(screen[0], screen[1], radius, radius);
    }
    for (let n = 0; n < values.length; n += 3) project(values[n], values[n+1], values[n+2], n);

    const gradients = colors.map(palette => {
      const gradient = ctx.createLinearGradient(-264, 130, 255, -189);
      palette.forEach((c, i) => gradient.addColorStop(i / (palette.length - 1), c));
      return gradient;
    });
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const layer of layers) layer.length = 0;
    for (let i = 0; i < count; i++) {
      const first = i * stride * 3;
      for (let j = 0; j < segments; j += chunk) {
        const begin = first + j * 3, end = first + Math.min(j + chunk, segments) * 3;
        const depth = clamp(.5 + (screen[begin + 2] + screen[end + 2]) * .25);
        layers[Math.round(depth * (layers.length-1))].push(begin, end);
      }
    }
    // Sort small spans into depth slices, batching strokes to keep scrolling smooth.
    for (let l = 0; l < layers.length; l++) {
      const layer = layers[l];
      if (!layer.length) continue;
      const depth = l / (layers.length - 1);
      ctx.globalAlpha = .55 + .40 * depth;
      for (let pass=0; pass<3; pass++) {
        ctx.strokeStyle = pass===2 ? '#d4eeff' : gradients[depth < .38 ? 0 : depth < .72 ? 1 : 2];
        ctx.lineWidth = (pass===1 ? 1.26 : .91) * (228 / count);
        ctx.beginPath();
        for (let p=0; p<layer.length; p+=2) {
          const begin=layer[p], end=layer[p+1];
          const i = Math.floor(begin / (stride * 3));
          if ((i % 12 === 0 ? 2 : i % 9 === 0 ? 1 : 0) !== pass) continue;
          ctx.moveTo(screen[begin], screen[begin+1]);
          for (let n = begin + 3; n <= end; n+=3) ctx.lineTo(screen[n],screen[n+1]);
        }
        ctx.stroke();
      }
    }
    for (const [i, start, speed, radius] of pulses) {
      const t = ((start + time * speed) % 1) * segments;
      const n = (i * stride + Math.floor(t)) * 3;
      const f = t % 1;
      const px = screen[n] + (screen[n+3] - screen[n]) * f;
      const py = screen[n+1] + (screen[n+4] - screen[n+1]) * f;
      ctx.globalAlpha = .5 + .5 * clamp(screen[n+2] + .35);
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(px, py, radius + 1.2, 0, tau); ctx.fill();
      ctx.fillStyle = '#2849ee';
      ctx.beginPath(); ctx.arc(px, py, radius, 0, tau); ctx.fill();
    }
    ctx.restore();
  };
}
