// Run with Node.js to make the self-contained file for the event computer.
import { readFileSync, writeFileSync } from 'node:fs';

const source = path => new URL('src/' + path, import.meta.url);
const read = path => readFileSync(source(path), 'utf8');
const bundled = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () =>
    '<style>\n/* Party SC uses a subset of Noto Sans SC.\n' + read('assets/OFL.txt') + '\n*/\n' + read('style.css') + '</style>')
  .replace('<script src="game.js"></script>', () => '<script>\n' + read('game.js') + '</script>')
  .replace(/assets\/[\w-]+\.(webp|woff2)/g, (asset, extension) => {
    const mime = extension === 'webp' ? 'image/webp' : 'font/woff2';
    return 'data:' + mime + ';base64,' + readFileSync(source(asset)).toString('base64');
  });

writeFileSync(new URL('index.html', import.meta.url), bundled);
