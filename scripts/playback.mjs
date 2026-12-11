import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
const results=[];
try {
  for(const [width,index] of [[390,1],[390,2],[390,0],[1440,0]]){
    const page=await browser.newPage({viewport:{width,height:width===390?844:900}});
    await page.goto(process.env.PREVIEW_URL||'http://localhost:4321',{waitUntil:'domcontentloaded'});
    const card=page.locator('#film article').nth(index);
    await card.locator('.facade').press('Enter');
    const iframe=card.locator('iframe');
    const id=['RPVhdQdtr04','rcKLuWCB5bg','ky1AOuuzQ_c'][index];
    assert.equal(new URL(await iframe.getAttribute('src')).pathname,'/embed/'+id);
    assert.equal(new URL(await iframe.getAttribute('src')).hostname,'www.youtube-nocookie.com');
    await iframe.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    const box=await iframe.boundingBox();
    assert.ok(Math.abs(box.width/box.height-16/9)<.01);
    const player=iframe.contentFrame();
    const video=player.locator('video').first();
    let seconds=0;
    try {
      await video.waitFor({state:'attached',timeout:20000});
      await video.evaluate(v=>{v.play().catch(()=>{});});
      for(let i=0;i<45;i++){
        seconds=await video.evaluate(v=>v.currentTime);
        if(seconds>=1)break;
        await page.waitForTimeout(1000);
      }
    } catch(error){console.warn(id,error.name)}
    if(seconds>=1)await page.screenshot({path:`proof/r2/${width}-playing-${index+1}.png`});
    results.push({id,width,seconds});console.log(results.at(-1));
    await page.close();
  }
} finally{
  await writeFile('proof/r2/media-verification.json',JSON.stringify(results,null,2)+'\n');
  await browser.close();
}
assert.ok(results.every(row=>row.seconds>=1),'Playback must advance for each film');
