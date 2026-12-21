import { spawn } from 'node:child_process';
import { once } from 'node:events';
const [script, ...args] = process.argv.slice(2);
if (!script) throw Error('Informe o script de verificação.');
const port = 4177;
const server = spawn(
  process.execPath,
  [
    'node_modules/vite/bin/vite.js',
    'preview',
    '--host',
    '127.0.0.1',
    '--port',
    String(port),
    '--strictPort',
  ],
  { stdio: 'ignore' },
);
try {
  let ready = false;
  for (let i = 0; i < 80; i++) {
    if (server.exitCode !== null) throw Error('Não foi possível iniciar a prévia de produção.');
    try {
      if ((await fetch(`http://127.0.0.1:${port}`)).ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  if (!ready) throw Error('A prévia de produção demorou a responder.');
  const child = spawn(process.execPath, [script, ...args], {
    stdio: 'inherit',
    env: { ...process.env, GAME_URL: process.env.GAME_URL || `http://127.0.0.1:${port}/?debug=1` },
  });
  const [code] = await once(child, 'exit');
  process.exitCode = code ?? 1;
} finally {
  server.kill('SIGTERM');
}
