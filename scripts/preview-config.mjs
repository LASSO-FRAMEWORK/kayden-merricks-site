import { readFile, writeFile } from 'node:fs/promises';

const { preview } = JSON.parse(await readFile('src/content/site.json', 'utf8'));
if (typeof preview !== 'boolean') throw new Error('site.json preview must be a boolean');

const config = {
  framework: 'astro',
  outputDirectory: 'dist',
  crons: [{ path: '/api/maxpreps', schedule: '0 10 * * *' }],
};
if (preview) {
  config.headers = [{
    source: '/(.*)',
    headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
  }];
}
await Promise.all([
  writeFile('public/robots.txt', `User-agent: *\nDisallow: ${preview ? '/' : ''}\n`),
  writeFile('vercel.json', JSON.stringify(config, null, 2) + '\n'),
]);
