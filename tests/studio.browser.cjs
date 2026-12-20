// Run with Node + Playwright installed: node tests/studio.browser.cjs
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1280,height:820}});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)});page.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log(m.type(),m.text().slice(0,300))});
 await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:8765')?route.continue():route.abort());
 await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
 // CI uses software WebGL; keep the stage small without changing the viewport/layout.
 await page.evaluate(()=>{QUALITY=360000;resize()});
 await page.locator('#srcStudio').click();
 assert(await page.locator('#studio').evaluate(e=>e.open));
 await page.locator('[data-prompt]').first().click();
 assert(await page.locator('#studioRecipe').innerText().then(t=>t.includes('Alpine Lake')||t.includes('Glacier Fjord')));
 await page.screenshot({path:'/tmp/fibwave-studio-desktop.png'});
 await page.locator('#studioApply').click();
 assert.equal(await page.locator('#studio').evaluate(e=>e.open),false);
 assert.equal(await page.locator('#auto').inputValue(),'0');
 assert.equal(await page.locator('#stylechk').isChecked(),false);
 // Open deck, then import a real repository image as a decoding and rendering fixture.
 await page.mouse.move(640,760);await page.locator('#bStudio').click({force:true});
 await page.locator('#studioCapture').click();
 await page.waitForFunction(()=>!document.getElementById('studioPlay').disabled);
 assert.match(await page.locator('#studioImageInfo').innerText(),/capture/);
 await page.locator('#studioFile').setInputFiles(path.join(__dirname,'../shots/n_ski_55.png'));
 await page.waitForFunction(()=>document.getElementById('studioImageInfo').textContent.includes('n_ski_55.png'));
 assert.match(await page.locator('#studioImageInfo').innerText(),/n_ski_55.png/);
 await page.locator('#studioPlay').click();
 assert.equal(await page.locator('#scene option:checked').innerText().then(s=>s.trim()),'Cinematic Canvas');
 await page.waitForFunction(()=>!GLOK||!!ART.tex||ART.failed,null,{timeout:60000});
 const result=await page.evaluate(()=>({gl:GLOK,failed:ART.failed,tex:!!ART.tex,dimensions:[ART.image.naturalWidth,ART.image.naturalHeight],frame:!!window.fibwave}));
 console.log('render',result);
 assert.equal(result.failed,false);assert(result.frame);if(result.gl)assert(result.tex);
 await page.mouse.move(640,760);
 await page.locator('#bStudio').click({force:true});
 await page.locator('#studioFit').selectOption('contain');
 await page.locator('#studioMotion').evaluate(e=>{e.value=.8;e.dispatchEvent(new Event('input'))});
 assert.equal(await page.locator('#studioMotionVal').innerText(),'80%');
 await page.screenshot({path:'/tmp/fibwave-studio-loaded.png'});
 await page.locator('#studioClose').click();
 await page.waitForTimeout(1000);
 await page.screenshot({path:'/tmp/fibwave-canvas.png'});
 // Responsive checks.
 await page.setViewportSize({width:390,height:844});
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#srcStudio').click();
 assert(await page.locator('#studio').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
 await page.screenshot({path:'/tmp/fibwave-studio-mobile.png'});
 assert.deepEqual(errors,[]);
 await browser.close();console.log('Studio browser checks passed.');
})().catch(e=>{console.error(e);process.exit(1)});
