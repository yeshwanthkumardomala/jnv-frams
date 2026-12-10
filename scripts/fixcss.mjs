// With a relative asset prefix, CSS url() must point one folder up to reach the media folder.
import { readdirSync, readFileSync, writeFileSync } from 'fs';
const dir = 'out/_next/static/css';
for (const f of readdirSync(dir)) if (f.endsWith('.css')) {
  const p = `${dir}/${f}`; const s = readFileSync(p, 'utf8');
  writeFileSync(p, s.replace(/url\(_next\/static\/media\//g, 'url(../media/'));
}
