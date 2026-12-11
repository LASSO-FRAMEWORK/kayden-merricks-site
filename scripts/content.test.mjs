import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';

const root = process.cwd();
const siteFile = 'src/content/site.json';
const productionContent = await readFile(siteFile, 'utf8');

function build(cwd) {
  execFileSync('npm', ['run', 'build'], { cwd, stdio: 'pipe' });
  return readFile(resolve(cwd, 'dist/index.html'), 'utf8');
}

function assertAnchors(html) {
  const nav = html.match(/<nav\b[\s\S]*?<\/nav>/)?.[0];
  assert.ok(nav);
  for (const [, id] of nav.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(html.includes(`id="${id}"`), `Missing nav destination ${id}`);
  }
}

test('preview exposes only confirmed content and keeps all three indexing controls', async () => {
  const html = await build(root);
  assert.doesNotMatch(html, /TO SUPPLY|lorem|placeholder|\bTBD\b|coming soon|\[TO/i);
  assert.doesNotMatch(html, /\(\s*(?:show only\b|builder note\b|TO SUPPLY\b|spec wording\b|jumps to\b|hide (?:each|unless)\b|if applicable\b)/i);
  assert.deepEqual([...html.matchAll(/<h1\b[^>]*>(.*?)<\/h1>/gs)].map(match => match[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()), ['Kayden Merricks']);
  const encodedTitle = html.match(/<title>(.*?)<\/title>/)?.[1];
  assert.equal(encodedTitle?.replaceAll('&#39;', "'").replaceAll('&quot;', '"'),
    'Kayden Merricks | 5\'11" PG, Class of 2027 | PKY Basketball');
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  assert.equal(description?.replaceAll('&quot;', '"'),
    'Kayden Merricks, 5\'11" point guard, Class of 2027, PKY, Gainesville, FL. 2025 SIAA State Champ and Tournament MVP. 4.2 GPA. Full game film and contact.');
  assert.match(html, /name="robots" content="noindex, nofollow"/);
  const previewUrl = JSON.parse(await readFile('src/content/site.json', 'utf8')).previewUrl;
  assert.ok(html.includes(`property="og:image" content="${previewUrl}/share.png"`));
  assert.ok(html.includes(`name="twitter:image" content="${previewUrl}/share.png"`));
  assert.match(html, /href="mailto:Kayden03lee@icloud.com"/);
  for (const id of ['schedule', 'about', 'photos']) assert.ok(!html.includes(`id="${id}"`));
  assert.equal([...html.matchAll(/\bid="highlights"/g)].length, 1);
  const highlights = html.match(/<section id="highlights"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(highlights);
  for (const copy of [
    'data-embed="https://www.youtube-nocookie.com/embed/216YJzzQnjE?autoplay=1&amp;playsinline=1&amp;rel=0"',
    'Kayden Merricks Highlight Reel', '2:45', 'Cut by LeeVisuals',
    'alt="Kayden Merricks holding a basketball, highlight reel cover"',
  ]) assert.ok(highlights.includes(copy), copy);
  assert.doesNotMatch(html, /<video\b|i\.ytimg\.com|class="[^"]*\bfeatured\b|(?<!&)#3\b/);
  assert.doesNotMatch(html, /<dt>(?:Weight|Wingspan|Jersey #|Parent|PKY Head Coach|AAU or Travel Coach)<\/dt>|<iframe\b|googletagmanager\.com|tel:|Sherman Merricks|Eugene Hall|Levi Hyatt|Academics and Character|Season Averages|Measurables|<blockquote/);
  for (const copy of [
    '<dt>Position</dt><dd>PG (Point Guard)</dd>', 'SIAA State Championship Semifinal, last season', 'Kayden scored 31 points.',
    'vs Columbia Tigers, Sat Nov 28, 2026, tournament, neutral site', 'PKY won 62-52 (4-0).',
    'Kayden had 14 points, 5 assists and 3 steals (MaxPreps).', 'at Buchholz Bobcats, Sat Dec 5, 2026, away',
    'PKY won 62-42 (6-1).', 'Kayden had 18 points and 3 steals (MaxPreps).',
    'Averaging 14.0 PPG over his last 4 games, up from 12.7 in his first 3.',
    '>Academics</h2>', 'Coaches, reach Kayden directly by email.', 'Email Kayden', 'Hudl profile',
    'Instagram @kaydendasniper', 'X @kaydendasniper',
  ]) assert.ok(html.includes(copy), copy);
  assert.match(html, /<p class="hero-intro">Kayden Merricks plays varsity basketball at P\.K\. Yonge Developmental Research School\.<\/p>/);
  const embeds = [...html.matchAll(/data-embed="https:\/\/www\.youtube-nocookie\.com\/embed\/([\w-]+)/g)];
  assert.deepEqual(embeds.map(match => match[1]), ['216YJzzQnjE', 'RPVhdQdtr04', 'rcKLuWCB5bg', 'ky1AOuuzQ_c']);
  assert.equal(html.split('Averaging 14.0 PPG').length - 1, 1);
  assert.match(html, /12\.7 in his first 3\. \(Kayden Merricks Website Spec, p\. 3\)/);
  assertAnchors(html);
  assert.match(html, /class="button primary" href="#highlights"/);
  assert.ok(html.includes('href="#film"'));
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)/)[1]);
  assert.equal(schema['@type'], 'Person');
  assert.equal(schema.memberOf.name, 'P.K. Yonge (PKY) Varsity Basketball');
  assert.equal(schema.sameAs.length, 3);
  assert.equal(await readFile('dist/robots.txt', 'utf8'), 'User-agent: *\nDisallow: /\n');
  const config = JSON.parse(await readFile('vercel.json', 'utf8'));
  assert.deepEqual(config.headers[0].headers, [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]);
  const image = await readFile('dist/share.png');
  assert.equal(image.readUInt32BE(16), 1200);
  assert.equal(image.readUInt32BE(20), 630);
});

test('filled fixture enables optional rows and sections in an isolated build', async () => {
  const cwd = await mkdtemp(resolve(root, 'node_modules/kayden-content-fixture-'));
  try {
    for (const path of ['src', 'public', 'astro.config.mjs', 'package.json', 'scripts/preview-config.mjs']) {
      await cp(resolve(root, path), resolve(cwd, path), { recursive: true });
    }
    const fixture = JSON.parse(productionContent);
    fixture.preview = false;
    fixture.siteUrl = 'https://example.invalid';
    fixture.highlights.reel = { ...fixture.film[0], title: 'Fixture reel', url: 'https://vimeo.com/123456789/abc123' };
    fixture.highlights.clips = [0, 1, 2, 3].map(i => ({ ...fixture.film[0], title: `Fixture clip ${i}` }));
    fixture.scoutingSummary = 'Fixture scouting summary.';
    fixture.vitals.weight = '165 lb';
    fixture.vitals.wingspan = 'Fixture wingspan';
    fixture.vitals.jersey = '99';
    fixture.film[1].jersey = 'Fixture jersey';
    fixture.film[3] = { title: 'Fixture result-only game', result: 'Fixture score', url: 'https://vimeo.com/987654321' };
    fixture.stats.current.ppg = 0;
    fixture.stats.prior.ppg = '2.0';
    fixture.stats.sourceUrl = 'https://example.invalid/stats';
    fixture.stats.honors.push('Fixture honor');
    fixture.measurables = [{ name: 'Vertical', value: 'Fixture measure', where: 'Fixture gym', when: 'Fixture date' }];
    fixture.schedule.games = [{ date: 'Fixture date', opponent: 'Fixture opponent', site: 'Away', featured: true }];
    fixture.academics.act = 'Fixture ACT';
    fixture.academics.coursework = ['Fixture coursework'];
    fixture.character.items = [{ activity: 'Fixture volunteering', role: 'Fixture role', commitment: 'Fixture time' }];
    fixture.character.quote = { text: 'Fixture quote', name: 'Fixture coach', title: 'Fixture title' };
    fixture.about.text = 'Fixture about text.';
    fixture.contact.parent = { name: 'Fixture contact', phone: '+1 (202) 555-0100', email: 'family@example.invalid' };
    fixture.contact.hsCoach.name = 'Fixture school coach';
    fixture.contact.aauCoach.team = 'Fixture team';
    fixture.photos = [{ src: 'fixture.png', alt: 'Fixture image alt', caption: 'Fixture photo caption' }];
    fixture.ogImage = '/fixture.png';
    fixture.analytics.gaId = 'G-FIXTURE123';
    await mkdir(resolve(cwd, 'src/assets/photos'), { recursive: true });
    await cp(resolve(root, 'public/share.png'), resolve(cwd, 'src/assets/photos/fixture.png'));
    await writeFile(resolve(cwd, siteFile), JSON.stringify(fixture));
    const html = await build(cwd);
    for (const id of ['highlights', 'schedule', 'about', 'photos']) assert.ok(html.includes(`id="${id}"`));
    assertAnchors(html);
    assert.ok(html.includes('href="#highlights"'));
    assert.ok(html.includes('Fixture result-only game'));
    const stats = html.match(/<section id="stats"[^>]*>[\s\S]*?<\/section>/)?.[0];
    assert.ok(stats && !stats.includes('Fixture result-only game'));
    for (const copy of [
      'Kayden Merricks Highlight Reel', 'Kayden Merricks highlight reel and short clips.', 'https://player.vimeo.com/video/123456789?autoplay=1&amp;h=abc123', 'Fixture clip 2', 'Fixture scouting summary.', 'Fixture jersey', 'Fixture honor',
      'Season Averages', '<td>0</td>', 'Fixture measure', 'Fixture opponent', 'Featured game',
      'Academics and Character', 'Fixture ACT', 'Fixture volunteering', 'Fixture quote', 'Fixture about text.',
      'alt="Fixture image alt"', 'Fixture photo caption', 'srcset=', 'tel:+12025550100',
      'Phone and email', 'Fixture school coach', 'Fixture team', 'https://example.invalid/fixture.png',
      'googletagmanager.com/gtag/js?id=G-FIXTURE123',
    ]) assert.ok(html.includes(copy), copy);
    assert.doesNotMatch(html, /Fixture clip 3|name="robots"|<dt>SAT<\/dt>/);
    assert.equal(await readFile(resolve(cwd, 'dist/robots.txt'), 'utf8'), 'User-agent: *\nDisallow: \n');
    assert.ok(!JSON.parse(await readFile(resolve(cwd, 'vercel.json'), 'utf8')).headers);
    assert.equal(await readFile(siteFile, 'utf8'), productionContent);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});
