import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const site = JSON.parse(await readFile('src/content/site.json', 'utf8'));
const font = await readFile('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2', 'base64');
const inter = await readFile('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', 'base64');
const portrait = await readFile('src/assets/film/rcKLuWCB5bg.jpg', 'base64');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    @font-face{font-family:Barlow;src:url(data:font/woff2;base64,${font});font-weight:800}
    @font-face{font-family:Inter;src:url(data:font/woff2;base64,${inter});font-weight:400 800}
    *{box-sizing:border-box}body{margin:0;padding:65px 82px;color:#f9fafc;background:radial-gradient(ellipse at 87% 20%,#1b3152,#0a1a33 62%);font:650 27px Inter}
    main{height:500px;border:1px solid #354863;border-top:4px solid var(--accent,#f2ce77);padding:48px 53px}
    h1{margin:0 0 24px;max-width:9ch;font:800 150px/.78 Barlow;text-transform:uppercase;letter-spacing:-.02em}
    p{margin:0}p+p{margin-top:12px;color:var(--accent,#f2ce77);font-size:23px}
    body::after{content:"";position:absolute;right:0;top:0;width:36%;height:100%;background:linear-gradient(90deg,#0a1a33,transparent 15%),url(data:image/jpeg;base64,${portrait}) center top/cover}
    p{max-width:650px}
  </style><main><h1></h1><p></p><p></p></main>`);
  await page.evaluate(({ name, hero, colors }) => {
    const [heading, profile, achievement] = document.querySelector('main').children;
    heading.textContent = name;
    profile.textContent = hero.shareProfile;
    achievement.textContent = hero.achievement;
    if (/^#[\da-f]{6}$/i.test(colors.accent)) document.body.style.setProperty('--accent', colors.accent);
    return document.fonts.ready;
  }, site);
  await page.screenshot({ path: 'public/share.png' });
} finally {
  await browser.close();
}
