// Lock tests in a real browser. Run: node tests/lock.browser.cjs  (needs Playwright; set CHROME to the browser path if necessary)
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:1280,height:800}}),errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(/^https?:/,r=>r.abort());
  const open=async()=>{await p.goto('file://'+path.join(__dirname,'../index.html'),{waitUntil:'domcontentloaded'});await p.waitForFunction('typeof LOCK==="object"&&typeof S==="object"');await p.evaluate('start.hidden=true')};
  await open();
  const ev=f=>p.evaluate(f),name=()=>ev(()=>SCENES[S.scene].name),go=n=>p.evaluate(n=>setScene(SCENES.findIndex(s=>s.name===n)),n);
  // every scene has exactly one type, and every name in the table exists
  assert.deepEqual(await ev(()=>SCENES.filter(s=>Object.values(LOCK_TYPES).filter(t=>t[1].includes(s.name)).length!==1).map(s=>s.name)),[]);
  assert.deepEqual(await ev(()=>Object.values(LOCK_TYPES).flatMap(t=>t[1]).filter(n=>!SCENES.some(s=>s.name===n))),[]);
  // no lock: scenes change as before
  await go('Sunflower');await ev(()=>advance('beat'));assert.equal(await name(),'Golden Spiral');
  // one visualization: nothing automatic, no step and no random changes it
  await go('Tesseract');await p.keyboard.press('Shift+L');assert.equal(await ev(()=>LOCK.v),'scene');
  await ev(()=>{for(const r of [false,true]){S.random=r;for(let i=0;i<30;i++)for(const x of ['beat','drop','time'])advance(x)}for(const k in STYLES)applyStyle(k);randomNow();S.random=false});
  for(const k of ['Space','ArrowRight','ArrowLeft','[',']','r'])await p.keyboard.press(k);
  assert.equal(await name(),'Tesseract');
  // the preset is held too
  assert.equal(await ev(()=>{setScene(SCENES.findIndex(s=>s.kind==='md'));const o=presetNext;let n=0;presetNext=()=>n++;advance('beat');transitionHit(1);presetNext=o;return n}),0);
  // your own selection moves the lock; the lock is still there after a reload
  await go('Julia Set');assert.equal(await ev(()=>LOCK.v+document.getElementById('lockSel').selectedOptions[0].text),'sceneOnly Julia Set');
  await open();assert.equal(await name(),'Julia Set');assert.equal(await ev(()=>LOCK.v),'scene');
  await p.keyboard.press('Shift+L');assert.equal(await ev(()=>LOCK.v),'');
  // one type: scenes change, but only inside the type
  for(const t of await ev(()=>Object.keys(LOCK_TYPES))){
    await p.selectOption('#lockSel',t,{force:true});
    const out=await p.evaluate(t=>{const seen=new Set(),bad=[];for(const r of [false,true]){S.random=r;for(let i=0;i<60;i++){r&&i%3===0?randomNow():i%2?advance('beat'):goStep(i%4?1:-1);const s=SCENES[S.scene];seen.add(s.name);if(lockType(s)!==t)bad.push(s.name)}}S.random=false;for(const k in STYLES){applyStyle(k);if(lockType(SCENES[S.scene])!==t)bad.push(k)}return {n:seen.size,bad}},t);
    assert.deepEqual(out.bad,[],t);if(t==='fractal'||t==='nature')assert(out.n>4,t+' '+out.n);
  }
  // automatic changes do not stop on a hands-on scene
  await p.selectOption('#lockSel','space',{force:true});await go('Solar System');
  assert(await ev(()=>{for(let i=0;i<40;i++){advance('beat');if(SCENES[S.scene].noAuto)return false}return true}));
  // a scene from another type moves the lock; a broken scene releases it
  await go('Burning Ship');assert.equal(await ev(()=>LOCK.v),'fractal');
  assert.equal(await ev(()=>{setLock('scene');SCENES[S.scene].broken=true;setScene(nextScene());return LOCK.v+SCENES[S.scene].name}),'Newton Fractal');
  if(process.env.SHOT){await ev(()=>{setLock('fractal');poke()});await p.waitForTimeout(1500);await ev(()=>poke());await p.waitForTimeout(500);await p.screenshot({path:process.env.SHOT})}
  assert.deepEqual(errs,[]);await b.close();console.log('lock: all tests passed');
})().catch(e=>{console.error(e);process.exit(1)});
