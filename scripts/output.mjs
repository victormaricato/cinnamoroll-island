import fs from 'node:fs';
import path from 'node:path';

export function writeJsonOutput(filename, data) {
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  fs.writeFileSync(filename, JSON.stringify(data, null, 2));
}
