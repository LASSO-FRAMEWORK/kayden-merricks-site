import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import axe from 'axe-core';

const base = process.env.PREVIEW_URL ?? 'http://localhost:4321';
const browser = await chromium.launch({ channel: 'chromium' });
const evidence = {};
const filmIds = ['RPVhdQdtr04', 'rcKLuWCB5bg', 'ky1AOuuzQ_c'];

async function observe(page) {
  await page.addInitScript(() => {
    window.layoutShift = 0;
    window.motionTimings = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const group = this.matches('.hero h1 span') ? 'name' : this.matches('#film .film-card') ? 'film' : this.matches('.game-line') ? 'stats' : '';
      if (group) window.motionTimings.push({ group, duration: options.duration, delay: options.delay ?? 0 });
      return animate.call(this, frames, options);
    };
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.layoutShift += entry.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
}

async function ready(page) {
  await page.goto(base, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
}

async function play(page, card, id, keyboard = false) {
  const facade = card.locator('.facade');
  const before = await card.locator('.film-screen').boundingBox();
  if (keyboard) {
    await facade.focus();
    await facade.press('Enter');
  } else {
    await facade.tap();
  }
  const iframe = card.locator('iframe');
  await iframe.waitFor();
  const url = new URL(await iframe.getAttribute('src'));
  assert.equal(url.hostname, 'www.youtube-nocookie.com');
  assert.equal(url.pathname, `/embed/${id}`);
  assert.equal(url.searchParams.get('autoplay'), '1');
  assert.equal(await page.locator('iframe').count(), 1);
  const box = await iframe.boundingBox();
  assert.ok(box.width >= 200 && box.height >= 200);
  assert.equal(box.height, before.height);
  await card.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const player = iframe.contentFrame();
  await player.locator('#movie_player').waitFor({ timeout: 25000 });
  const playedSeconds = await player.locator('video').evaluate(async video => {
    const deadline = performance.now() + 55000;
    while (video.currentTime < .4 && performance.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    return video.currentTime;
  }, null, { timeout: 6000 }).catch(() => 0);
  return { id, loaded: true, playedSeconds, playbackAdvanced: playedSeconds >= .4 };
}

try {
  for (const [width, height] of [[320, 844], [390, 844], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 800 });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await observe(page);
    await ready(page);
    assert.equal(await page.locator('iframe').count(), 0);
    assert.equal(await page.title(), 'Kayden Merricks | 5\'11" PG, Class of 2027 | PKY Basketball');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    const headerContact = await page.locator('.nav-contact').boundingBox();
    assert.ok(headerContact.height >= 44 && headerContact.width >= 44);
    const heroActions = await page.locator('.hero-actions').boundingBox();
    assert.ok(heroActions.y + heroActions.height <= height);
    if (width === 390) {
      const playButton = await page.locator('.featured .play-button').boundingBox();
      assert.ok(playButton.y + playButton.height <= height, 'Featured play button should fit in the mobile opening view');
    }
    const layout = { width, height, horizontalOverflow: 0, layoutShift: null };
    if (width !== 320) {
      await page.addScriptTag({ content: axe.source });
      const violations = await page.evaluate(async () => (await window.axe.run()).violations.map(({ id, nodes }) => ({ id, selectors: nodes.map(node => node.target) })));
      layout.axeViolations = violations;
      assert.deepEqual(violations, []);
      await page.screenshot({ path: `proof/local-${width}-top.png` });
      await page.evaluate(async () => {
        // Bring lazy images into range before capturing the complete document.
        for (const item of document.querySelectorAll('main section')) {
          item.scrollIntoView({ behavior: 'instant' });
          await new Promise(resolve => setTimeout(resolve, 150));
        }
        await Promise.all([...document.images].map(image => image.decode()));
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
      await page.waitForTimeout(600);
      await page.screenshot({ path: `proof/local-${width}-full.png`, fullPage: true });
      const posters = await page.locator('.film-screen img').evaluateAll(images => images.map(img => ({
        aspectRatio: Number(img.getAttribute('width')) / Number(img.getAttribute('height')),
        webp: new URL(img.currentSrc).pathname.endsWith('.webp'),
      })));
      assert.equal(posters.length, 4);
      assert.ok(posters.every(poster => poster.webp && poster.aspectRatio === 16 / 9));
      layout.responsiveWebpPosters = posters.length;
      const academicHeight = (await page.locator('#academics').boundingBox()).height;
      assert.ok(academicHeight < 240, 'Academics should stay a compact section at launch');
      layout.academicHeight = academicHeight;
      if (width === 1440) {
        const featuredWidth = (await page.locator('.featured').boundingBox()).width;
        const copyWidth = (await page.locator('.hero-copy').boundingBox()).width;
        const share = featuredWidth / (featuredWidth + copyWidth);
        assert.ok(share > .56 && share < .6);
        layout.featuredColumnShare = share;
      }
      const motionTimings = await page.evaluate(() => window.motionTimings);
      const timings = group => motionTimings.filter(timing => timing.group === group).sort((a, b) => a.delay - b.delay);
      const name = timings('name');
      assert.equal(name.length, 2);
      assert.ok(name.every(timing => timing.duration + timing.delay < 500));
      for (const group of ['film', 'stats']) {
        const stagger = [...new Set(timings(group).map(timing => Math.round(timing.delay)))];
        assert.deepEqual(stagger, [0, 70, 140]);
      }
      layout.motionTimings = motionTimings;
      for (const id of ['film', 'stats']) {
        await page.locator(`#${id}`).evaluate(section => section.scrollIntoView({ block: 'start', behavior: 'instant' }));
        await page.locator(`.nav a[href="#${id}"][aria-current="location"]`).waitFor();
      }
      if (width === 1440) {
        await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
        await page.locator('.nav-contact[aria-current="location"]').waitFor();
      }
      await page.locator('.nav a[href="#academics"]').click();
      await page.locator('.nav a[href="#academics"][aria-current="location"]').waitFor();
      if (width === 1440) {
        await page.goBack();
        await page.locator('.nav-contact[aria-current="location"]').waitFor();
      }
      layout.scrollNavigation = true;
      const email = page.locator('.email-button');
      const buttonSize = await email.boundingBox();
      assert.ok(buttonSize.height >= 56);
      if (width === 390) assert.equal(buttonSize.width, (await page.locator('.contact-cta').boundingBox()).width);
      assert.equal(await page.locator('.contact-socials a[href^="mailto:"]').count(), 1);
      layout.emailButton = { height: buttonSize.height, width: buttonSize.width };
      assert.deepEqual(await page.locator('#film .facade').evaluateAll(links => links.map(link => new URL(link.href).pathname.slice(1))), filmIds);
      const featuredFacade = page.locator('.featured .facade');
      const playBackground = facade => facade.locator('.play-button').evaluate(button => getComputedStyle(button).backgroundColor);
      const defaultPlayFill = await playBackground(featuredFacade);
      await page.keyboard.press('Tab');
      await featuredFacade.focus();
      assert.notEqual(await playBackground(featuredFacade), defaultPlayFill);
      await featuredFacade.evaluate(link => link.blur());
      if (width === 1440) {
        await featuredFacade.hover();
        await page.waitForFunction(() => {
          const card = document.querySelector('.featured');
          const image = card.querySelector('.facade img');
          return getComputedStyle(image).transform.startsWith('matrix(1.03') && getComputedStyle(card).translate.endsWith('-4px');
        });
        assert.notEqual(await playBackground(featuredFacade), defaultPlayFill);
        layout.hoverScale = 1.03;
        await page.mouse.move(0, 0);
      }
      layout.focusFill = true;
      if (width === 390) {
        await page.mouse.move(0, 0);
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await page.locator('.nav a[href="#top"][aria-current="location"]').waitFor();
        layout.player = await play(page, page.locator('.featured'), filmIds[0], true);
        await page.screenshot({ path: 'proof/local-390-film-open.png' });

        await page.locator('.nav-contact').click();
        await page.waitForFunction(() => location.hash === '#contact');
        await page.locator('.nav-contact[aria-current="location"]').waitFor();
        await page.locator('.email-button').waitFor({ state: 'visible' });
        assert.equal(await page.locator('.email-button').getAttribute('href'), 'mailto:Kayden03lee@icloud.com');
        assert.equal(await page.locator('.nav-contact').isVisible(), true);
      }
    }
    layout.layoutShift = await page.evaluate(() => window.layoutShift);
    assert.equal(layout.layoutShift, 0);
    assert.deepEqual(errors, []);
    evidence[width] = layout;
    await page.close();
  }

  const reduced = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await ready(reduced);
  await reduced.locator('#stats').scrollIntoViewIfNeeded();
  const motion = await reduced.evaluate(() => ({
    animationCount: document.getAnimations().length,
    scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
    allContentVisible: [...document.querySelectorAll('[data-enter], [data-stagger] > *')].every(element => getComputedStyle(element).opacity === '1'),
  }));
  assert.deepEqual(motion, { animationCount: 0, scrollBehavior: 'auto', allContentVisible: true });
  evidence.reducedMotion = motion;

  const noJs = await browser.newPage({ javaScriptEnabled: false });
  await ready(noJs);
  assert.equal(await noJs.getByRole('heading', { level: 1 }).isVisible(), true);
  assert.equal(new URL(await noJs.locator('.featured .facade').getAttribute('href')).pathname, `/${filmIds[0]}`);
  evidence.withoutJavaScript = { contentVisible: true, originalVideoLink: true };

  evidence.gameFilm = [];
  for (const [index, id] of filmIds.entries()) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    try {
      await ready(page);
      const result = await play(page, page.locator('#film .film-card').nth(index), id);
      evidence.gameFilm.push(result);
      console.log(`Film ${index + 1}: player loaded, ${result.playedSeconds.toFixed(2)}s played`);
    } finally {
      await page.close();
    }
  }

  await writeFile('proof/browser-results.json', JSON.stringify(evidence, null, 2) + '\n');
  console.log(JSON.stringify(evidence, null, 2));
  for (const result of [evidence[390].player, ...evidence.gameFilm]) {
    assert.ok(result.playbackAdvanced, `YouTube player loaded but playback did not advance: ${result.id}`);
  }
} finally {
  await browser.close();
}
