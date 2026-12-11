// Round 3 browser receipts. Run with the preview server up: node scripts/browser.mjs
// Uses the installed Chrome (channel 'chrome'); set CHROME_PATH to use another binary.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import axe from 'axe-core';

const url = process.env.PREVIEW_URL || 'http://localhost:4321';
const out = process.env.PROOF_DIR || 'proof/r3-highlight';
// QUIC is off for the test browser only. It shortened some of YouTube's headless stream stalls in testing; it does not remove them.
const launch = { ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--disable-quic'] };
const sizes = [[320, 568], [390, 844], [768, 1024], [1440, 900]];
const ids = ['RPVhdQdtr04', 'rcKLuWCB5bg', 'ky1AOuuzQ_c'];
const reelId = '216YJzzQnjE';
const results = { url, widths: {} };

await mkdir(out, { recursive: true });
const browser = await chromium.launch(launch);
const shot = (page, name, fullPage = false) => page.screenshot({ path: `${out}/${name}.png`, fullPage });

const own = new URL(url).origin;
const foreign = address => /^https?:/.test(address) && new URL(address).origin !== own;

function watch(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
  // Only this page's own console counts: the YouTube frame logs its own network noise (thumbnails, stream
  // retries) against its own hosts, and that is not ours to fix.
  page.on('console', message => {
    if (message.type() === 'error' && !foreign(message.location().url || '')) errors.push(`console: ${message.text()}`);
  });
  // In exchange, the page itself may not ask any other host for anything. Only the player frame, mounted by a tap, may.
  page.on('request', request => {
    try {
      if (request.frame() === page.mainFrame() && foreign(request.url())) errors.push(`third-party request from the page: ${request.url()}`);
    } catch { /* requests with no frame (service workers) are not the page's */ }
  });
  return errors;
}

/** Wheel through the page the way a reader does, so every entrance has played before a full-page capture. */
async function readThrough(page, height) {
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < total; y += Math.round(height * .45)) {
    await page.mouse.wheel(0, Math.round(height * .45));
    await page.waitForTimeout(170);
  }
  await page.waitForTimeout(1700);
}

const top = page => page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })).then(() => page.waitForTimeout(600));

try {
  for (const [width, height] of sizes) {
    const evidence = results.widths[width] = { viewport: `${width}x${height}` };
    const page = await browser.newPage({ viewport: { width, height }, permissions: ['clipboard-read', 'clipboard-write'] });
    const errors = watch(page);
    await page.addInitScript(() => {
      window.cls = 0;
      new PerformanceObserver(list => { for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.cls += entry.value; })
        .observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(url, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1400);

    // Opening view: what a coach sees before touching anything.
    Object.assign(evidence, await page.evaluate(() => {
      const edge = (selector, side) => Math.round(document.querySelector(selector).getBoundingClientRect()[side] * 10) / 10;
      const bottom = selector => edge(selector, 'bottom');
      const gpa = [...document.querySelectorAll('.vitals > div')].find(row => row.querySelector('dt').textContent === 'GPA');
      return {
        headerHeight: document.querySelector('header').offsetHeight,
        nameBottom: bottom('h1'), profileBottom: bottom('.profile'), achievementBottom: bottom('.achievement'),
        gpaBottom: Math.round(gpa.getBoundingClientRect().bottom * 10) / 10, gpaText: gpa.querySelector('dd').textContent,
        watchFilmBottom: bottom('.hero-actions a'),
        reelHeaderBottom: bottom('#highlights .film-header'),
        reelPlayerTop: edge('#highlights .film-screen', 'top'),
        firstFilmTop: edge('#film article', 'top'),
        firstPlayerBottom: bottom('#film .film-screen'), firstLineBottom: bottom('#film .film-line'),
        vitalRows: new Set([...document.querySelectorAll('.vitals > div')].map(row => row.offsetTop)).size,
        overflow: document.documentElement.scrollWidth - innerWidth,
        iframesBeforeTap: document.querySelectorAll('iframe').length,
        videoElements: document.querySelectorAll('video').length,
        heroImage: (({ currentSrc, loading, fetchPriority, naturalWidth, alt }) => ({ file: currentSrc.split('/').pop(), loading, fetchPriority, naturalWidth, alt }))(document.querySelector('.hero-figure img')),
        portraitBox: (({ width, height, top, right }) => ({ width: Math.round(width), height: Math.round(height), top: Math.round(top), right: Math.round(right) }))(document.querySelector('.hero-figure').getBoundingClientRect()),
      };
    }));
    for (const key of ['nameBottom', 'profileBottom', 'achievementBottom', 'gpaBottom', 'watchFilmBottom']) {
      assert.ok(evidence[key] <= height, `${key} must sit on the first screen at ${width}x${height}`);
    }
    assert.equal(evidence.gpaText, '4.2');
    assert.equal(evidence.overflow, 0);
    assert.equal(evidence.vitalRows, 1);
    assert.equal(evidence.iframesBeforeTap, 0);
    assert.equal(evidence.videoElements, 0);
    assert.equal(evidence.heroImage.loading, 'eager');
    assert.equal(evidence.heroImage.fetchPriority, 'high');
    if (width === 390) {
      assert.ok(evidence.reelHeaderBottom <= height && evidence.reelPlayerTop < height, 'reel header and start of player are in the 390 opening view');
      await page.evaluate(() => scrollTo({ top: innerHeight, behavior: 'instant' }));
      const firstGame = page.locator('#film article').first();
      const firstGameBox = await firstGame.boundingBox();
      const firstLine = firstGame.getByText('Kayden scored 31 points.', { exact: true });
      const lineBox = await firstLine.boundingBox();
      evidence.firstGameOneScroll = { cardTop: firstGameBox.y, lineBottom: lineBox.y + lineBox.height };
      assert.ok(firstGameBox.y >= evidence.headerHeight && lineBox.y + lineBox.height <= height,
        'first game card and 31-point line are reachable one viewport below the opening view');
      await top(page);
    }
    assert.equal(await page.locator('.hero-actions').getByRole('link', { name: 'Email Kayden' }).getAttribute('href'), 'mailto:Kayden03lee@icloud.com');
    const watchFilm = page.locator('.hero-actions').getByRole('link', { name: 'Watch Film' });
    assert.equal(await watchFilm.getAttribute('href'), '#highlights');
    assert.equal(await page.locator('.nav-contact').getAttribute('href'), '#contact');
    assert.ok(await page.locator('.nav-contact').isVisible());
    assert.equal(await page.getByRole('heading', { name: 'Full Game Film', level: 2 }).count(), 1);
    assert.equal(await page.locator('#film article h3').count(), 3);
    await shot(page, `${width}-top`);
    await watchFilm.click();
    await page.waitForTimeout(850);
    assert.equal(new URL(page.url()).hash, '#highlights');
    const navFilm = page.getByRole('navigation').getByRole('link', { name: 'Film', exact: true });
    assert.equal(await navFilm.getAttribute('aria-current'), 'location');
    const reel = page.locator('#highlights .film-card--portrait');
    evidence.reelCover = await reel.locator('.facade img').evaluate(image => ({
      origin: new URL(image.currentSrc).origin,
      attributes: [image.getAttribute('width'), image.getAttribute('height')],
      fit: getComputedStyle(image).objectFit,
      ratio: getComputedStyle(image.closest('.film-screen')).aspectRatio,
    }));
    assert.deepEqual(evidence.reelCover, { origin: own, attributes: ['1080', '1350'], fit: 'cover', ratio: '4 / 5' });
    assert.equal(await reel.getByRole('link', { name: 'Email Kayden' }).getAttribute('href'), 'mailto:Kayden03lee@icloud.com');
    assert.equal(await reel.locator('.source-link').getAttribute('href'), `https://youtu.be/${reelId}`);
    await shot(page, `${width}-highlights`);
    await navFilm.click();
    await page.waitForTimeout(850);
    assert.equal(new URL(page.url()).hash, '#film');
    assert.equal(await navFilm.getAttribute('aria-current'), 'location');
    await top(page);

    // Film covers are in full colour and never cropped through the frame.
    evidence.covers = await page.locator('#film .facade img').evaluateAll(images => images.map(image => ({
      file: image.currentSrc.split('/').pop().replace(/\.[^.]+_/, '…_'), filter: getComputedStyle(image).filter, fit: getComputedStyle(image).objectFit,
      ratio: Math.round(image.getBoundingClientRect().width / image.getBoundingClientRect().height * 100) / 100,
    })));
    assert.ok(evidence.covers.every(cover => cover.filter === 'none' && cover.ratio === 1.78));
    evidence.playButtons = await page.locator('#film .play-button').evaluateAll(buttons => buttons.map(button => getComputedStyle(button).backgroundColor));
    assert.ok(evidence.playButtons.every(color => color === 'rgb(242, 206, 119)'));

    // Tap targets.
    evidence.smallTargets = await page.locator('a:visible, button:visible').evaluateAll(targets => targets
      .filter(target => !target.matches('.skip'))
      .map(target => ({ label: (target.getAttribute('aria-label') || target.textContent).trim().slice(0, 40), box: target.getBoundingClientRect() }))
      .filter(({ box }) => box.width < 44 || box.height < 44)
      .map(({ label, box }) => `${label} ${Math.round(box.width)}x${Math.round(box.height)}`));
    assert.deepEqual(evidence.smallTargets, []);

    // Read through, then capture the whole page with every entrance finished.
    await readThrough(page, height);
    evidence.hiddenAfterReading = await page.locator('main *').evaluateAll(nodes => nodes
      .filter(node => node.getClientRects().length && !node.closest('[aria-hidden="true"], .sr-only') && Number(getComputedStyle(node).opacity) < 1)
      .map(node => node.className || node.nodeName));
    assert.deepEqual(evidence.hiddenAfterReading, []);
    evidence.numerals = await page.locator('[data-count] .sr-only').allTextContents();
    assert.deepEqual(evidence.numerals, ['31', '14', '18', '4.2']);
    await top(page);
    await shot(page, `${width}-full`, true);
    evidence.cls = Number((await page.evaluate(() => window.cls)).toFixed(5));
    assert.equal(evidence.cls, 0);

    // Scroll story: crossing half court into Stats, and the court painted in behind Contact.
    await page.evaluate(() => scrollTo({ top: document.querySelector('#stats').getBoundingClientRect().top + scrollY - innerHeight * .5, behavior: 'instant' }));
    await page.waitForTimeout(700);
    await shot(page, `${width}-story-halfcourt`);
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await page.waitForTimeout(700);
    await shot(page, `${width}-story-contact`);

    // Sticky nav, scrolled: Contact stays last and visible, the gold indicator follows the section.
    await page.locator('.nav a[href="#stats"]').click();
    await page.waitForTimeout(1100);
    evidence.navScrolled = await page.evaluate(() => ({
      current: document.querySelector('.nav [aria-current]')?.textContent.trim(),
      headerTop: document.querySelector('header').getBoundingClientRect().top,
      links: [...document.querySelectorAll('.nav a')].map(link => link.textContent.trim().replace(/\s+/g, ' ')),
      contactRight: Math.round(document.querySelector('.nav-contact').getBoundingClientRect().right),
    }));
    assert.equal(evidence.navScrolled.current, 'Stats');
    assert.equal(evidence.navScrolled.headerTop, 0);
    assert.equal(evidence.navScrolled.links.at(-1), 'Contact');
    assert.ok(evidence.navScrolled.contactRight <= width);
    await shot(page, `${width}-nav`);

    // Copy email feedback.
    await page.locator('.copy-email').scrollIntoViewIfNeeded();
    await page.locator('.copy-email').click();
    await page.getByRole('status').getByText('Email copied').waitFor();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'Kayden03lee@icloud.com');

    // Film card hover: tilt, moving light, cover drift. The play button stays put and clickable.
    await page.evaluate(() => scrollTo({ top: document.querySelector('#film .film-grid').getBoundingClientRect().top + scrollY - 90, behavior: 'instant' }));
    await page.waitForTimeout(700);
    const card = page.locator('#film article').nth(width < 560 ? 0 : 1);
    const box = await card.boundingBox();
    await page.mouse.move(box.x + box.width * .3, box.y + box.height * .35, { steps: 10 });
    await page.waitForTimeout(650);
    evidence.hover = await card.evaluate(element => ({
      tilt: element.style.transform, lift: getComputedStyle(element).translate,
      light: Number(element.querySelector('.film-glow span').style.opacity).toFixed(2),
      playButtonHit: document.elementFromPoint(...(({ left, top, width, height }) => [left + width / 2, top + height / 2])(element.querySelector('.play-button').getBoundingClientRect()))?.closest('.facade') === element.querySelector('.facade'),
    }));
    assert.match(evidence.hover.tilt, /rotateX/);
    assert.ok(evidence.hover.playButtonHit, 'nothing may cover the play button');
    await shot(page, `${width}-hover`);
    await page.mouse.move(2, height - 2);

    if ([390, 1440].includes(width)) {
      await page.addScriptTag({ content: axe.source });
      evidence.axe = await page.evaluate(async () => (await axe.run()).violations.map(violation => ({ id: violation.id, target: violation.nodes.map(node => node.target) })));
      assert.deepEqual(evidence.axe, []);
    }
    evidence.consoleErrors = errors;
    assert.deepEqual(errors, []);
    await page.close();

    // Each film opens in place, one fresh page per player. In headless Chrome YouTube's stream can sit on its
    // spinner for 15 to 30 s before the first frame, so the clock is watched for 45 s (the round 2 window), and a
    // clock that never moves gets up to two more fresh attempts. Every attempt and the wait are in the receipt.
    evidence.players = [];
    for (const [index, id] of [reelId, ...ids].entries()) {
      const isReel = id === reelId;
      let row;
      for (let attempt = 1; attempt <= 3 && !(row?.playedSeconds >= 1); attempt++) {
        const player = await browser.newPage({ viewport: { width, height } });
        const playerErrors = watch(player);
        await player.goto(url, { waitUntil: 'load' });
        await player.waitForTimeout(700);
        assert.equal(await player.locator('iframe').count(), 0);
        const article = isReel ? player.locator('#highlights article').first() : player.locator('#film article').nth(index - 1);
        const screen = article.locator('.film-screen');
        const facade = article.locator('.facade');
        await facade.scrollIntoViewIfNeeded();
        await player.waitForTimeout(500);
        const closed = await screen.boundingBox();
        const started = Date.now();
        await (isReel ? facade.locator('.play-button') : facade).click();
        const iframe = article.locator('iframe');
        await iframe.waitFor();
        const mountMs = Date.now() - started;
        // Headless Chrome will not autoplay, so start the video the way a tap would and watch the clock move.
        const video = iframe.contentFrame().locator('video').first();
        let playedSeconds = 0;
        let videoSize;
        let reelVideo;
        const watching = Date.now();
        try {
          await video.waitFor({ state: 'attached', timeout: 25000 });
          await video.evaluate(element => { element.muted = true; element.play().catch(() => {}); });
          for (let tick = 0; tick < 60 && playedSeconds < 1; tick++) {
            await player.waitForTimeout(750);
            ({ playedSeconds, videoSize } = await video.evaluate(element => ({
              playedSeconds: element.currentTime, videoSize: [element.videoWidth, element.videoHeight],
            })));
          }
          if (isReel && playedSeconds >= 1) {
            reelVideo = await video.evaluate(element => {
              const { x, y, width, height } = element.getBoundingClientRect();
              return { x, y, width, height, innerWidth, innerHeight, fit: getComputedStyle(element).objectFit };
            });
          }
        } catch (error) { console.warn(width, id, 'playback check:', error.name); }
        await player.waitForTimeout(900);
        const source = new URL(await iframe.getAttribute('src'));
        const frame = await iframe.boundingBox();
        const cardBox = await article.boundingBox();
        const screenBox = await screen.boundingBox();
        const headerBottom = (await player.locator('.site-header').boundingBox()).height;
        row = {
          id, host: source.hostname, path: source.pathname, mountMs, attempts: attempt,
          playedSeconds, waitedSeconds: Math.round((Date.now() - watching) / 100) / 10,
          ratio: Math.round(frame.width / frame.height * 100) / 100,
          playerSize: `${Math.round(frame.width)}x${Math.round(frame.height)}`,
          videoSize,
          reelVideo,
          playerTop: Math.round(frame.y * 10) / 10,
          playerBottom: Math.round((frame.y + frame.height) * 10) / 10,
          inView: frame.y >= 0 && frame.y + frame.height <= height + 1,
          titleAndLineInView: cardBox.y >= 0 && cardBox.y + cardBox.height <= height + 1,
          iframes: await player.locator('iframe').count(),
          line: isReel ? (await article.locator('.film-meta').textContent()).trim() : (await article.locator('.film-line').textContent()).trim(),
          consoleErrors: playerErrors,
        };
        assert.equal(row.host, 'www.youtube-nocookie.com');
        assert.equal(row.path, `/embed/${id}`);
        assert.equal(row.iframes, 1);
        assert.equal(await player.locator('iframe').count(), 1);
        assert.equal(await facade.count(), 0);
        assert.ok(Math.abs(row.ratio - (isReel ? .8 : 1.78)) < .02);
        assert.ok(row.inView, 'the open player must be fully on screen');
        if (isReel) {
          assert.equal(source.search, '?autoplay=1&playsinline=1&rel=0');
          assert.equal(await screen.evaluate(node => getComputedStyle(node).aspectRatio), '4 / 5');
          assert.deepEqual(frame, screenBox, 'portrait iframe fills the reserved box');
          assert.deepEqual([frame.width, frame.height], [closed.width, closed.height], 'opening preserves the portrait dimensions');
          assert.ok(frame.x >= 0 && frame.x + frame.width <= width && frame.y >= headerBottom, 'the reel is clear of the sticky header and viewport edges');
          assert.equal(await player.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
          if (playedSeconds >= 1) {
            assert.ok(Math.abs(videoSize[0] / videoSize[1] - .8) < .01, 'the decoded reel is portrait');
            assert.ok(reelVideo && Math.abs(reelVideo.x) <= 1 && Math.abs(reelVideo.y) <= 1
              && Math.abs(reelVideo.width - reelVideo.innerWidth) <= 1
              && Math.abs(reelVideo.height - reelVideo.innerHeight) <= 1, 'the YouTube video fills the reel iframe');
          }
        }
        assert.deepEqual(playerErrors, []);
        await shot(player, isReel ? `${width}-highlight-playing` : `${width}-player-${index}`);
        await player.close();
      }
      evidence.players.push(row);
      assert.ok(row.playedSeconds >= 1, `film ${id} must actually play at ${width}`);
    }

    // Reduced motion: nothing animates, nothing waits to appear, numerals show their real values.
    const reduced = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    await reduced.goto(url, { waitUntil: 'load' });
    await reduced.waitForTimeout(500);
    await shot(reduced, `${width}-reduced-top`);
    await readThrough(reduced, height);
    evidence.reducedMotion = await reduced.evaluate(() => ({
      animations: document.getAnimations().length,
      smoothScroll: getComputedStyle(document.documentElement).scrollBehavior,
      hidden: [...document.querySelectorAll('main *')].filter(node => node.getClientRects().length && !node.closest('[aria-hidden="true"]') && Number(getComputedStyle(node).opacity) < 1).length,
      scoreboards: document.querySelectorAll('.odo').length,
      numerals: [...document.querySelectorAll('[data-count]')].map(node => node.textContent),
      inlineStyles: document.querySelectorAll('main [style]').length,
    }));
    assert.deepEqual(evidence.reducedMotion, { animations: 0, smoothScroll: 'auto', hidden: 0, scoreboards: 0, numerals: ['31', '14', '18', '4.2'], inlineStyles: 0 });
    await reduced.evaluate(() => scrollTo(0, 0));
    await shot(reduced, `${width}-reduced-full`, true);
    await reduced.close();

    // No JavaScript: every word and every film link is there.
    const plain = await browser.newPage({ viewport: { width, height }, javaScriptEnabled: false });
    await plain.goto(url, { waitUntil: 'load' });
    await plain.waitForTimeout(1300);
    evidence.noJs = {
      h1: await plain.locator('h1').isVisible(),
      filmLinks: await plain.locator('#film .facade').evaluateAll(links => links.map(link => link.href)),
      youtubeFallbacks: await plain.locator('#film .source-link').count(),
      reelLinks: await plain.locator('#highlights :is(.facade, .source-link)').evaluateAll(links => links.map(link => link.href)),
      numerals: await plain.locator('[data-count]').allTextContents(),
      hidden: await plain.locator('main *').evaluateAll(nodes => nodes.filter(node => node.getClientRects().length && !node.closest('[aria-hidden="true"]') && Number(getComputedStyle(node).opacity) < 1).length),
      iframes: await plain.locator('iframe').count(),
      overflow: await plain.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    };
    assert.ok(evidence.noJs.h1);
    assert.deepEqual(evidence.noJs.filmLinks.map(link => new URL(link).pathname.slice(1)), ids);
    assert.equal(evidence.noJs.youtubeFallbacks, 3);
    assert.deepEqual(evidence.noJs.reelLinks, Array(2).fill(`https://youtu.be/${reelId}`));
    assert.deepEqual(evidence.noJs.numerals, ['31', '14', '18', '4.2']);
    assert.equal(evidence.noJs.hidden, 0);
    assert.equal(evidence.noJs.iframes, 0);
    assert.equal(evidence.noJs.overflow, 0);
    await shot(plain, `${width}-nojs-top`);
    await shot(plain, `${width}-nojs-full`, true);
    await plain.close();
    console.log(width, JSON.stringify(evidence));
  }
} finally {
  await writeFile(`${out}/browser.json`, JSON.stringify(results, null, 2) + '\n');
  await browser.close();
}
