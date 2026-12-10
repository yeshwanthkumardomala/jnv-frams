// Writes a build id so an open app can notice that a newer version has been published.
import { writeFileSync } from 'node:fs';
const build = new Date().toISOString();
writeFileSync('public/version.json', JSON.stringify({ build }) + '\n');
writeFileSync('src/lib/build.ts', `export const BUILD = '${build}';\n`);
console.log('build id', build);
