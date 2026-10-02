// Run: PLAYWRIGHT_MODULE=/path/to/playwright node smoke-test.cjs
// The website must be served at http://127.0.0.1:4173.
const assert = require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:1000}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:4173');
    await page.getByRole('button',{name:'Porsche 911',exact:true}).click();
    await page.locator('.model-card').first().waitFor({timeout:25000});
    assert.equal(await page.locator('.model-card').count(),8);
    await page.locator('.model-card').first().click();
    await page.waitForFunction(()=>document.getElementById('viewer-wrap').classList.contains('ready'),{timeout:55000});
    await page.evaluate(()=>{const s=document.getElementById('experience');scrollTo({top:scrollY+s.getBoundingClientRect().top+(s.offsetHeight-innerHeight)*.85,behavior:'instant'});});
    await page.waitForTimeout(1500);
    assert.match(await page.locator('#viewer-wrap').getAttribute('style'),/inset\(0(?:px)? 0(?:px|%)? 0(?:px)? 0(?:px)?\)/);
    await page.getByRole('button',{name:'Take control',exact:true}).click();
    assert.equal(await page.locator('#interact').getAttribute('aria-pressed'),'true');
    await page.getByRole('button',{name:'Reset view',exact:true}).click();
    await page.screenshot({path:'/tmp/motorform-full-model.png'});
    await page.route('**/v3/search?**',route=>route.fulfill({status:200,contentType:'application/json',body:'{"results":[]}'}));
    await page.locator('#vehicle').fill('no such vehicle');await page.locator('#search-button').click();
    await page.waitForFunction(()=>document.getElementById('search-status').textContent.includes('No models found'));
    await page.route('**/v3/search?**',route=>route.fulfill({status:429,body:''}));
    await page.locator('#search-button').click();await page.waitForFunction(()=>document.getElementById('search-status').textContent.includes('busy'));
    await page.setViewportSize({width:390,height:844});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await page.emulateMedia({reducedMotion:'reduce'});await page.reload();
    assert.equal(await page.locator('.studio').evaluate(el=>getComputedStyle(el).position),'relative');
    assert.deepEqual(errors,[]);
    console.log('PASS: live search, real viewer loading, scroll reveal, manual controls, empty results, rate limits, mobile overflow, reduced motion, no uncaught errors.');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
