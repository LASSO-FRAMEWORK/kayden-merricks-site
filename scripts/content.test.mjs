import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';
import { recruitingMailto } from '../src/content/recruiting-mailto.mjs';

const root = process.cwd();
const siteFile = 'src/content/site.json';
const productionContent = await readFile(siteFile, 'utf8');
const site = JSON.parse(productionContent);
const snapshotFile = 'src/content/maxpreps.json';
const snapshot = JSON.parse(await readFile(snapshotFile, 'utf8'));

function build(cwd) {
  execFileSync('npm', ['run', 'build'], { cwd, stdio: 'pipe', env: { ...process.env, MAXPREPS_SKIP_REFRESH: '1' } });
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
    'Kayden Merricks | 5\'10" PG/SG, Class of 2027 | PKY Basketball, Gainesville FL');
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  assert.equal(description?.replaceAll('&quot;', '"').replaceAll('&#39;', "'"),
    'Kayden Merricks, 5\'10" PG/SG, Class of 2027, P.K. Yonge, Gainesville, FL. 2026 SIAA Sunshine Division Tournament MVP. 4.2 GPA.');
  assert.match(html, /name="robots" content="noindex, nofollow"/);
  const { previewUrl } = site;
  assert.ok(html.includes(`property="og:image" content="${previewUrl}/share.png"`));
  assert.ok(html.includes(`name="twitter:image" content="${previewUrl}/share.png"`));
  assert.match(html, /href="mailto:Kayden03lee@icloud.com"/);
  for (const id of ['highlights', 'film', 'stats', 'schedule', 'about', 'academics', 'photos', 'contact']) {
    assert.equal([...html.matchAll(new RegExp(`<section id="${id}"`, 'g'))].length, 1, id);
    assert.equal(html.split(` id="${id}"`).length - 1, 1, id);
  }
  const highlights = html.match(/<section id="highlights"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(highlights);
  for (const copy of [
    'data-embed="https://www.youtube-nocookie.com/embed/216YJzzQnjE?autoplay=1&amp;playsinline=1&amp;rel=0"',
    'Kayden Merricks Highlight Reel', '2:45', 'Cut by LeeVisuals',
    'alt="Kayden Merricks holding a basketball, highlight reel cover"',
  ]) assert.ok(highlights.includes(copy), copy);
  assert.doesNotMatch(html, /<video\b|i\.ytimg\.com|class="[^"]*\bfeatured\b/);
  assert.doesNotMatch(html, /<dt>(?:Weight|Wingspan|Vertical|Parent|AAU or Travel Coach)<\/dt>|<iframe\b|googletagmanager\.com|Sherman Merricks|Eugene Hall|Levi Hyatt|Measurables|McCumber|RPVhdQdtr04|24719925|5(?:&#39;|')11|\b980\b|Averaging 14\.0 PPG|last season|—/i);
  assert.deepEqual([...html.matchAll(/href="(tel:[^"]+)"/g)].map(match => match[1]), ['tel:+13523399442', 'tel:+13522147822', 'tel:+13525148544']);
  for (const copy of [
    '<dt>Position</dt><dd>PG/SG (point guard / shooting guard)</dd>', '<dt>Jersey #</dt><dd>3</dd>',
    '2026 SIAA Sunshine Division State Champ &amp; Tournament MVP • 4.2 GPA',
    'TRS vs Williston', 'Kayden scored 31 points.', 'Tournament Championship',
    'Kayden scored 22 points with 5 assists.',
    'SIAA State Championship Semifinal (junior year, The Rock School)', 'Kayden scored 31 points with 4 assists.',
    'vs Columbia, Sat Nov 28, 2026 (Mighty Ike Shootout, Williston HS)', 'PKY won 62-52.',
    'Kayden had 14 points, 5 assists and 3 steals.', 'at Buchholz, Sat Dec 5, 2026',
    'PKY won 62-42.', 'Kayden had 18 points and 3 steals.', 'What to watch',
    'Current season · P.K. Yonge <span>(2026-27)</span>', 'Junior year · The Rock School <span>(2025-26)</span>',
    '18.5</td>', '5.2</td>', '4.1</td>', '42%</td>',
    'SAT 1030 (540 Reading &amp; Writing, 490 Math, March 2026), retaking to improve.',
    'Homeschool-educated; dual enrolled for senior year to prepare for college', 'Plans to major in business',
    'Volunteers monthly in his church', 'Brian Findley', '2026 SIAA Sunshine Division Coach of the Year',
    '>Academics and Character</h2>', 'Coaches, reach Kayden directly by email.', 'Email Kayden', 'Hudl profile',
    'https://www.hudl.com/profile/24342959/Kayden-Merricks', 'Instagram @kaydendasniper', 'X @kaydendasniper',
    'Willie Powers III', 'mailto:williep2250@gmail.com', '© 2026 Kayden Merricks',
    'Opens your email app',
  ]) assert.ok(html.includes(copy), copy);
  const recruitingForm = html.match(/<form class="recruiting-form"[^>]*>[\s\S]*?<\/form>/)?.[0];
  assert.ok(recruitingForm);
  assert.doesNotMatch(recruitingForm.split('>')[0], /\s(?:action|method|enctype)=/);
  for (const name of ['name', 'school', 'email', 'message']) {
    assert.match(recruitingForm, new RegExp(`<(?:input|textarea)\\b[^>]*name="${name}"[^>]*required`));
  }
  assert.match(html, /<noscript>\s*<p>Opens your email app<\/p>\s*<a\b[^>]*href="mailto:Kayden03lee@icloud.com"[^>]*>Email Kayden<\/a>\s*<\/noscript>/);
  assert.equal((html.match(/>What to watch:<\/strong>/g) ?? []).length, 5);
  assert.match(html, /<p class="hero-intro">Kayden Merricks plays varsity basketball at P\.K\. Yonge Developmental Research School\.<\/p>/);
  const embeds = [...html.matchAll(/data-embed="https:\/\/www\.youtube-nocookie\.com\/embed\/([\w-]+)/g)];
  assert.deepEqual(embeds.map(match => match[1]), ['216YJzzQnjE', 's3Nn4_1BDZ0', '5MpxpRbfCyg', '4cC_-BUEBFI', 'rcKLuWCB5bg', 'ky1AOuuzQ_c']);
  for (const key of ['ppg', 'apg', 'rpg', 'spg', 'bpg', 'pointsPer32']) {
    assert.ok(html.includes(`data-current-stat="${key}">${snapshot.stats[key]}</td>`));
  }
  assert.equal((html.match(/data-maxpreps-as-of datetime=/g) ?? []).length, 2);
  assert.equal((html.match(/data-maxpreps-date=/g) ?? []).length, snapshot.schedule.played.length + snapshot.schedule.upcoming.length);
  for (const phrase of ['vs Mainland per MaxPreps', 'vs Lakeland per MaxPreps', 'Jersey Night', 'Senior Night',
    'Districts Feb 5, 9 &amp; 11', 'Regionals Feb 17, 23 &amp; 26', 'CSI Companies Court at UNF Arena']) assert.ok(html.includes(phrase));
  const awards = html.match(/<div class="award dark"[^>]*>[\s\S]*?<\/div>/)?.[0];
  assert.ok(awards?.includes('2026 SIAA Sunshine Division State Champion &amp; Tournament MVP (The Rock School)'));
  assert.ok(awards?.includes('https://siaa1.com/all-siaa-selections/2026#division-4'));
  assert.ok(awards?.includes('Scored 31 points in the SIAA state semifinal'));
  assert.doesNotMatch(awards, /Full Game Film|vs Columbia|at Buchholz/);
  const gallery = html.match(/<section id="photos"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(gallery);
  const images = [...gallery.matchAll(/<img\b[^>]+>/g)].map(match => match[0]);
  assert.equal(images.length, 12);
  for (const image of images) {
    for (const pattern of [/alt="[^"]+"/, /srcset="[^"]+\.webp/, /width="\d+"/, /height="\d+"/, /loading="lazy"/]) assert.match(image, pattern);
  }
  assertAnchors(html);
  assert.match(html, /class="button primary" href="#highlights"/);
  assert.ok(html.includes('href="#film"'));
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)/)[1]);
  assert.equal(schema['@type'], 'Person');
  assert.equal(schema.height, `5'10"`);
  assert.equal(schema.jobTitle, 'PG/SG (point guard / shooting guard)');
  assert.equal(schema.affiliation.name, site.labels.school);
  assert.equal(schema.memberOf.name, 'P.K. Yonge (PKY) Varsity Basketball');
  assert.equal(schema.sameAs.length, 3);
  assert.deepEqual(schema.award, site.stats.honors.map(honor => honor.text));
  assert.equal(await readFile('dist/robots.txt', 'utf8'), 'User-agent: *\nDisallow: /\n');
  const config = JSON.parse(await readFile('vercel.json', 'utf8'));
  assert.deepEqual(config.headers[0].headers, [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]);
  assert.deepEqual(config.crons, [{ path: '/api/maxpreps', schedule: '0 10 * * *' }]);
  const image = await readFile('dist/share.png');
  assert.equal(image.readUInt32BE(16), 1200);
  assert.equal(image.readUInt32BE(20), 630);
});

test('filled fixture enables optional rows and sections in an isolated build', async () => {
  const cwd = await mkdtemp(resolve(root, 'node_modules/kayden-content-fixture-'));
  try {
    for (const path of ['src', 'public', 'astro.config.mjs', 'package.json', 'scripts/preview-config.mjs', 'scripts/maxpreps-refresh.mjs']) {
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
    await writeFile(resolve(cwd, snapshotFile), JSON.stringify({ ...snapshot, stats: { ...snapshot.stats, ppg: 0 } }));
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
      'Season Averages', '<td data-current-stat="ppg">0</td>', 'Fixture measure', 'Fixture opponent', 'Featured game',
      'Academics and Character', 'Fixture ACT', 'Fixture volunteering', 'Fixture quote', 'Fixture about text.',
      'alt="Fixture image alt"', 'Fixture photo caption', 'srcset=', 'tel:+12025550100',
      'Phone and email', 'Fixture school coach', 'Fixture team', 'https://example.invalid/fixture.png',
      'googletagmanager.com/gtag/js?id=G-FIXTURE123',
    ]) assert.ok(html.includes(copy), copy);
    assert.doesNotMatch(html, /Fixture clip 3|name="robots"|<dt>SAT<\/dt>/);
    assert.equal(await readFile(resolve(cwd, 'dist/robots.txt'), 'utf8'), 'User-agent: *\nDisallow: \n');
    const config = JSON.parse(await readFile(resolve(cwd, 'vercel.json'), 'utf8'));
    assert.ok(!config.headers);
    assert.deepEqual(config.crons, [{ path: '/api/maxpreps', schedule: '0 10 * * *' }]);
    assert.equal(await readFile(siteFile, 'utf8'), productionContent);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});

test('recruiting draft encodes contact fields into a mailto without adding recipients', () => {
  const draft = new URL(recruitingMailto('mailto:Kayden03lee@icloud.com', {
    name: 'A & B', school: 'School? North', email: 'coach+recruiting@example.test', message: 'First line\nSecond line',
  }));
  assert.equal(draft.pathname, 'Kayden03lee@icloud.com');
  assert.deepEqual([...draft.searchParams.keys()], ['subject', 'body']);
  assert.equal(draft.searchParams.get('subject'), 'Recruiting inquiry from A & B, School? North');
  assert.equal(draft.searchParams.get('body'), 'First line\nSecond line\r\n\r\nReply email: coach+recruiting@example.test');
});
