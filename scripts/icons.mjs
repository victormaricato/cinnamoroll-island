import { PNG } from 'pngjs';
import fs from 'node:fs';
fs.mkdirSync('public/icons', { recursive: true });
for (const size of [180, 512, 1024]) {
  const png = new PNG({ width: size, height: size });
  const ell = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  const triangle = (x, y, ax, ay, bx, by, cx, cy) => {
    const s = (x - ax) * (by - ay) - (y - ay) * (bx - ax),
      t = (x - bx) * (cy - by) - (y - by) * (cx - bx),
      u = (x - cx) * (ay - cy) - (y - cy) * (ax - cx);
    return (s >= 0 && t >= 0 && u >= 0) || (s <= 0 && t <= 0 && u <= 0);
  };
  for (let py = 0; py < size; py++)
    for (let px = 0; px < size; px++) {
      const x = px / size,
        y = py / size;
      let c = [161 + Math.round(y * 45), 214 + Math.round(y * 12), 213 - Math.round(y * 26)];
      if (ell(x, y, 0.5, 0.93, 0.65, 0.23)) c = [107, 174, 137];
      if (ell(x, y, 0.5, 0.8, 0.23, 0.26)) c = [53, 190, 177];
      if (ell(x, y, 0.5, 0.84, 0.14, 0.2)) c = [255, 201, 152];
      if (ell(x, y, 0.5, 0.73, 0.27, 0.055) || triangle(x, y, 0.61, 0.73, 0.91, 0.86, 0.79, 0.66))
        c = [237, 123, 103];
      if (
        triangle(x, y, 0.22, 0.4, 0.23, 0.17, 0.43, 0.36) ||
        triangle(x, y, 0.57, 0.36, 0.77, 0.17, 0.78, 0.4)
      )
        c = [54, 190, 178];
      if (
        triangle(x, y, 0.26, 0.36, 0.26, 0.23, 0.38, 0.36) ||
        triangle(x, y, 0.62, 0.36, 0.74, 0.23, 0.74, 0.36)
      )
        c = [249, 195, 150];
      if (ell(x, y, 0.5, 0.49, 0.3, 0.25)) c = [64, 201, 185];
      if (ell(x, y, 0.39, 0.53, 0.16, 0.16) || ell(x, y, 0.61, 0.53, 0.16, 0.16))
        c = [255, 207, 162];
      if (ell(x, y, 0.39, 0.49, 0.083, 0.101) || ell(x, y, 0.61, 0.49, 0.083, 0.101))
        c = [60, 43, 41];
      if (
        ell(x, y, 0.365, 0.455, 0.028, 0.032) ||
        ell(x, y, 0.585, 0.455, 0.028, 0.032) ||
        ell(x, y, 0.415, 0.525, 0.012, 0.014) ||
        ell(x, y, 0.635, 0.525, 0.012, 0.014)
      )
        c = [255, 251, 232];
      if (ell(x, y, 0.5, 0.585, 0.026, 0.018)) c = [88, 56, 43];
      if (ell(x, y, 0.31, 0.59, 0.035, 0.02) || ell(x, y, 0.69, 0.59, 0.035, 0.02))
        c = [240, 157, 135];
      if (ell(x, y, 0.78, 0.15, 0.11, 0.055)) c = [250, 210, 98];
      const i = (py * size + px) * 4;
      png.data.set([...c, 255], i);
    }
  fs.writeFileSync(`public/icons/icon-${size}.png`, PNG.sync.write(png));
}
