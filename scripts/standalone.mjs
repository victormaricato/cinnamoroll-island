import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mimeTypes = {
  '.txt': 'text/plain',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

export function standaloneHTML(directory, readFile = fs.readFileSync) {
  const read = (relative) => readFile(path.resolve(directory, relative));
  const dataURL = (relative) => {
    const file = relative.replace(/[?#].*$/, '');
    return `data:${mimeTypes[path.extname(file)] || 'application/octet-stream'};base64,${read(file).toString('base64')}`;
  };
  let html = read('index.html').toString('utf8');
  html = html.replace(/<link\b[^>]*rel="(?:manifest|modulepreload|preload)"[^>]*>/g, '');
  html = html.replace(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_, href) => {
    const css = read(href)
      .toString('utf8')
      .replace(/url\(([^)]+)\)/g, (match, url) => {
        const local = url.trim().replace(/^['"]|['"]$/g, '');
        if (/^(?:data:|#)/.test(local)) return match;
        if (/^(?:https?:)?\/\//.test(local))
          throw new Error('A versão avulsa não aceita recursos remotos.');
        return `url("${dataURL(path.join(path.dirname(href), local))}")`;
      });
    return `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`;
  });
  html = html.replace(
    /(<link\b[^>]*href=")([^"]+)("[^>]*>)/g,
    (_, before, href, after) => `${before}${dataURL(href)}${after}`,
  );
  html = html.replace(
    /(<img\b[^>]*src=")([^"]+)("[^>]*>)/g,
    (_, before, src, after) => `${before}${dataURL(src)}${after}`,
  );
  html = html.replace(/<a\b[^>]*href="([^"]+\.txt)"[^>]*>/g, (tag, href) =>
    tag.replace(`href="${href}"`, `href="${dataURL(href)}" download="Licencas-Cloudberry.txt"`),
  );
  html = html.replace(/<script\b([^>]*?)src="([^"]+)"[^>]*><\/script>/g, (_, attributes, src) => {
    const js = read(src).toString('utf8');
    if (/\bimport\s*(?:\(|[^;]*?\bfrom\s*)['"]\./.test(js))
      throw new Error('A versão avulsa exige um único pacote JavaScript.');
    return `<script type="module">${js.replace(/<\/script/gi, '<\\/script')}</script>`;
  });
  // The main entry checks this flag before touching navigator.serviceWorker.
  html = html.replace(
    '<head>',
    '<head>\n<script>globalThis.__CLOUDBERRY_STANDALONE__=true;</script>',
  );
  const licenses = [
    'THREE-LICENSE.txt',
    'licenses/FREDOKA-LICENSE.txt',
    'licenses/NUNITO-LICENSE.txt',
  ]
    .map((file) => `${file}\n${read(file).toString('utf8')}`)
    .join('\n\n');
  return html.replace(
    '</body>',
    `<script type="text/plain" id="open-source-licenses">${licenses.replace(/<\/script/gi, '<\\/script')}</script>\n</body>`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit' });
  const destination = path.join(root, 'Cloudberry-Island.html');
  fs.writeFileSync(destination, standaloneHTML(path.join(root, 'dist')));
  console.log(
    'Cloudberry-Island.html criado: jogo, fontes, ícones e licenças em um único arquivo.',
  );
}
