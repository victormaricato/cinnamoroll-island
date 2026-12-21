import { PNG } from 'pngjs';
import fs from 'node:fs';
fs.mkdirSync('public/icons', { recursive: true });
for (const size of [180, 512, 1024]) {
  const png = new PNG({ width: size, height: size });
  const ell = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  const rell = (x, y, cx, cy, rx, ry, a) => {
    const dx = x - cx,
      dy = y - cy,
      c = Math.cos(a),
      s = Math.sin(a);
    return ((dx * c + dy * s) / rx) ** 2 + ((-dx * s + dy * c) / ry) ** 2 <= 1;
  };
  for (let py = 0; py < size; py++)
    for (let px = 0; px < size; px++) {
      const x = px / size,
        y = py / size;
      let c = [176 + Math.round(y * 72), 224 + Math.round(y * 14), 246 - Math.round(y * 8)];
      // Soft clouds behind the puppy.
      if (
        ell(x, y, 0.2, 0.9, 0.28, 0.12) ||
        ell(x, y, 0.78, 0.9, 0.32, 0.13) ||
        ell(x, y, 0.1, 0.22, 0.2, 0.09) ||
        ell(x, y, 0.9, 0.2, 0.18, 0.08)
      )
        c = [255, 252, 250];
      // Long floppy ears.
      if (rell(x, y, 0.205, 0.56, 0.115, 0.25, 0.22) || rell(x, y, 0.795, 0.56, 0.115, 0.25, -0.22))
        c = [255, 255, 255];
      if (rell(x, y, 0.185, 0.6, 0.03, 0.12, 0.22) || rell(x, y, 0.815, 0.6, 0.03, 0.12, -0.22))
        c = [227, 239, 250];
      // Round head.
      if (ell(x, y, 0.5, 0.475, 0.3, 0.285)) c = [255, 255, 255];
      // Blue eyes.
      if (ell(x, y, 0.39, 0.48, 0.066, 0.08) || ell(x, y, 0.61, 0.48, 0.066, 0.08))
        c = [63, 143, 214];
      if (ell(x, y, 0.39, 0.48, 0.036, 0.048) || ell(x, y, 0.61, 0.48, 0.036, 0.048))
        c = [27, 63, 107];
      if (ell(x, y, 0.375, 0.458, 0.024, 0.027) || ell(x, y, 0.595, 0.458, 0.024, 0.027))
        c = [255, 255, 255];
      if (ell(x, y, 0.405, 0.5, 0.011, 0.012) || ell(x, y, 0.625, 0.5, 0.011, 0.012))
        c = [255, 255, 255];
      // Rosy cheeks.
      if (ell(x, y, 0.305, 0.57, 0.056, 0.032) || ell(x, y, 0.695, 0.57, 0.056, 0.032))
        c = [255, 177, 196];
      // Pink nose and little smile.
      if (ell(x, y, 0.5, 0.545, 0.028, 0.02)) c = [255, 159, 180];
      if (ell(x, y, 0.5, 0.585, 0.05, 0.012)) c = [255, 255, 255];
      if (
        rell(x, y, 0.468, 0.59, 0.032, 0.012, -0.35) ||
        rell(x, y, 0.532, 0.59, 0.032, 0.012, 0.35)
      )
        c = [217, 138, 156];
      const i = (py * size + px) * 4;
      png.data.set([...c, 255], i);
    }
  fs.writeFileSync(`public/icons/icon-${size}.png`, PNG.sync.write(png));
}
