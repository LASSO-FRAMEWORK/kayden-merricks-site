import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import axe from 'axe-core';

const url = process.env.PREVIEW_URL || 'http://localhost:4321';
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
const results = {};
const shot = (page,name,fullPage=false) => page.screenshot({path:'proof/r2/'+name+'.png',fullPage});
try {
  for (const width of [320,375,390,430,768,800,1440]) {
    const height = width === 320 ? 568 : width === 375 ? 667 : width === 430 ? 932 : width === 1440 ? 900 : 844;
    const page = await browser.newPage({viewport:{width,height},permissions:['clipboard-read','clipboard-write']});
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>{
      window.cls=0;
      new PerformanceObserver(list=>{for(const e of list.getEntries()) if(!e.hadRecentInput) window.cls+=e.value}).observe({type:'layout-shift',buffered:true});
    });
    await page.goto(url);
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(850);
    const evidence = results[width] = await page.evaluate(()=>({
      viewportHeight:innerHeight,
      firstPlayerBottom:document.querySelector("#film .film-screen").getBoundingClientRect().bottom,
      firstLineBottom:document.querySelector("#film .film-line").getBoundingClientRect().bottom,
      cls:window.cls,overflow:document.documentElement.scrollWidth-innerWidth,
      watchBottom:document.querySelector('.hero-actions a').getBoundingClientRect().bottom,
      headerHeight:document.querySelector('header').offsetHeight,
      vitalRows:new Set([...document.querySelectorAll('.vitals > div')].map(el=>el.offsetTop)).size,
      firstFilmTop:document.querySelector('#film article').getBoundingClientRect().top
    }));
    assert.equal(evidence.overflow,0);assert.equal(evidence.cls,0);assert.ok(evidence.watchBottom<=height);
    assert.equal(evidence.vitalRows,1);
    assert.equal(await page.locator('.hero-actions').getByRole('link',{name:'Email Kayden'}).getAttribute('href'),'mailto:Kayden03lee@icloud.com');
    assert.equal(await page.locator('.nav-contact').getAttribute('href'),'#contact');
    assert.equal(await page.locator('iframe').count(),0);
    if (width === 390) assert.ok(evidence.firstLineBottom <= height && evidence.firstPlayerBottom <= height);
    const phone = width < 800;
    const filmLinks = page.locator('#film a:visible');
    assert.equal(await filmLinks.first().getAttribute('class'), phone ? 'facade' : 'text-link');
    const heading = page.getByRole('heading', {name:'Full Game Film',level:2});
    assert.equal(await heading.count(),1);
    assert.equal(await page.locator('#film article h3').count(),3);
    assert.equal(await page.locator('#film .text-link:visible').count(),1);
    if (![320,390,768,1440].includes(width)) { await page.close(); continue; }
    await shot(page,width+'-top');
    for(const section of await page.locator('main section').all()){
      await section.evaluate(el=>el.scrollIntoView({behavior:'instant'}));
      await page.waitForTimeout(700);
    }
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    await page.waitForTimeout(500);
    await shot(page,width+'-full',true);
    if([390,1440].includes(width)){
      await page.addScriptTag({content:axe.source});
      evidence.axe=await page.evaluate(async()=>(await axe.run()).violations.map(v=>({id:v.id,target:v.nodes.map(n=>n.target)})));
      console.log(width,evidence);
      assert.deepEqual(evidence.axe,[]);
      await page.locator('.copy-email').click();
      await page.getByRole('status').getByText('Email copied').waitFor();
      assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'Kayden03lee@icloud.com');
      await shot(page,width+'-copy');
      await page.locator('.nav a[href="#film"]').click();
      await page.waitForTimeout(850);
      await shot(page,width+'-nav');
      const card=page.locator('#film article').first();
      if(width===1440){await card.hover();await page.waitForTimeout(300);await shot(page,'1440-hover')}
      await card.locator('.facade').press('Enter');
      await card.locator('iframe').waitFor();
      await card.locator('iframe').scrollIntoViewIfNeeded();
      const player=card.locator('iframe').contentFrame();
      evidence.playedSeconds=await player.locator('video').evaluate(async v=>{
        const until=performance.now()+30000;
        while(v.currentTime<1 && performance.now()<until) await new Promise(resolve=>setTimeout(resolve,250));
        return v.currentTime;
      },null,{timeout:12000}).catch(()=>null);
      await shot(page,width+'-player');
    }
    assert.deepEqual(errors,[]);await page.close();
  }
  const reduced=await browser.newPage({reducedMotion:'reduce'});
  await reduced.goto(url);await reduced.locator('#stats').scrollIntoViewIfNeeded();
  results.reducedAnimations=await reduced.evaluate(()=>document.getAnimations().length);
  assert.equal(results.reducedAnimations,0);
  const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(url);
  assert.equal(await plain.locator('h1').isVisible(),true);
  results.noJsLinks=await plain.locator('#film .source-link').evaluateAll(links=>links.map(a=>a.href));
  assert.equal(results.noJsLinks.length,3);
} finally {
  await writeFile('proof/r2/browser.json',JSON.stringify(results,null,2)+'\n');
  await browser.close();
}
