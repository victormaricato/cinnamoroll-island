import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { writeJsonOutput } from '../scripts/output.mjs';

test('capture and benchmark JSON creates absent parents and accepts a file-only path', () => {
  const root = path.resolve('tmp-llm/cinn10');
  fs.mkdirSync(root, { recursive: true });
  const scratch = fs.mkdtempSync(path.join(root, 'output-test-'));
  const data = { report: [{ name: 'meadow', calls: 42 }], errors: [] };
  try {
    const nested = path.join(scratch, 'clean', 'capture', 'report.json');
    writeJsonOutput(nested, data);
    assert.deepEqual(JSON.parse(fs.readFileSync(nested, 'utf8')), data);
    execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `import { writeJsonOutput } from ${JSON.stringify(new URL('../scripts/output.mjs', import.meta.url).href)}; writeJsonOutput('benchmark.json', {frames: 12});`,
      ],
      { cwd: scratch },
    );
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(scratch, 'benchmark.json'), 'utf8')), {
      frames: 12,
    });
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
});
