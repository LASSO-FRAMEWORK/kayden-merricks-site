// Layout-shift receipts: several fresh loads per width, plus a stress pass with late web fonts.
// Usage: node scripts/cls.mjs [url] [runs] [output.json]
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const url = process.argv[2] || process.env.PREVIEW_URL || 'http://localhost:4321';
const runs = Number(process.argv[3] || 5);
const output = process.argv[4] || '';
const sizes = [[320, 568], [390, 844], [768, 1024], [1440, 900]];
const passes = [
  { name: 'normal', fontDelay: 0, scroll: false },
  { name: 'scrolled', fontDelay: 0, scroll: true },
  { name: 'fonts 900ms late', fontDelay: 900, scroll: false },
];

const browser = await chromium.launch({ channel: 'chrome' });
const results = [];
try {
  for (const pass of passes) {
    for (const [width, height] of sizes) {
      const samples = [];
      const sources = [];
      for (let run = 0; run < runs; run++) {
        const context = await browser.newContext({ viewport: { width, height } });
        const page = await context.newPage();
        if (pass.fontDelay) {
          await page.route('**/*.woff2', async route => {
            await new Promise(resolve => setTimeout(resolve, pass.fontDelay));
            await route.continue();
          });
        }
        await page.addInitScript(() => {
          window.__shifts = [];
          new PerformanceObserver(list => {
            for (const entry of list.getEntries()) {
              if (entry.hadRecentInput) continue;
              window.__shifts.push({
                value: entry.value,
                at: Math.round(entry.startTime),
                nodes: (entry.sources || []).map(source => {
                  const node = source.node;
                  const label = !node ? 'unknown' : node.nodeType === 1
                    ? `${node.nodeName.toLowerCase()}.${node.className}` : `text:${(node.textContent || '').trim().slice(0, 28)}`;
                  const from = source.previousRect, to = source.currentRect;
                  return `${label} [${Math.round(from.x)},${Math.round(from.y)},${Math.round(from.width)}x${Math.round(from.height)}]→[${Math.round(to.x)},${Math.round(to.y)},${Math.round(to.width)}x${Math.round(to.height)}]`;
                }),
              });
            }
          }).observe({ type: 'layout-shift', buffered: true });
        });
        await page.goto(url, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(1300 + pass.fontDelay);
        if (pass.scroll) {
          // Wheel input does not set hadRecentInput, so scroll-linked shifts would be counted.
          const total = await page.evaluate(() => document.documentElement.scrollHeight);
          for (let y = 0; y < total; y += Math.round(height * .6)) {
            await page.mouse.wheel(0, Math.round(height * .6));
            await page.waitForTimeout(140);
          }
          await page.waitForTimeout(500);
        }
        const shifts = await page.evaluate(() => window.__shifts);
        samples.push(Number(shifts.reduce((sum, shift) => sum + shift.value, 0).toFixed(5)));
        for (const shift of shifts) sources.push(shift);
        await context.close();
      }
      const row = { pass: pass.name, width, height, runs, samples, max: Math.max(...samples), sources };
      results.push(row);
      console.log(`${pass.name.padEnd(16)} ${String(width).padStart(4)}  max ${row.max}  samples ${samples.join(' ')}`);
      for (const shift of sources) console.log('   shift', shift.value.toFixed(5), '@', shift.at, 'ms', shift.nodes.join(' | '));
    }
  }
} finally {
  if (output) await writeFile(output, JSON.stringify({ url, measured: new Date().toISOString(), results }, null, 2) + '\n');
  await browser.close();
}
assert.ok(results.every(row => row.max === 0), 'CLS must be 0 at every width in every pass');
