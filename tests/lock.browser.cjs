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
  // the view inside each scene is held too: 10 minutes of beats, drops and big hits change nothing; unlocked, the views do change
  const run=held=>p.evaluate(held=>{
    // Cymatics d,e follow the note that plays, and Mandelbrot e is an iteration count: these are not view changes
    const V=()=>{const s=SCENES[S.scene],i=x=>Number.isInteger(x)?x:null;return JSON.stringify({scene:s.name,modes:[HX,DN,CK,PV,PW,EQ,TS,PG,AH,HB].map(o=>o.mode),hyp:hyp.idx,knot:knot.j,hopf:hopfS.mode,fol:FOL.phase,att:att.k,orb:qo.pair,gw:GW.ch,hg:hg.k,dna:[DN.f,DN.sm],mob:MOB.k,maze:MZ.gen,sym:[st.sym,st.sarms,st.arms],lab:[LAB.mol,LAB.view,LAB.style],body:[BODY.s,BODY.l,BODY.allView],own:[...(['Cymatics','Mandelbrot Zoom'].includes(s.name)?[]:[i(s.d),i(s.e)]),s.gi,s.mi,s.k]})};
    const raf=requestAnimationFrame;window.requestAnimationFrame=()=>0;const c=document.createElement('canvas').getContext('2d');c.canvas.width=W;c.canvas.height=H;for(const k of ['fill','stroke','fillRect','drawImage','fillText','clip'])c[k]=()=>{};   // no painting: only the logic runs
    const bad=[],moved=[],err=[],slow=[];S.auto=8;
    SCENES.forEach((s,i)=>{if(s.terzan||s.em||s.kind==='md'||s.kind==='hy'||s.kind==='photo'||s.broken)return;setLock('');setScene(i);if(held)setLock('scene');
      let now=performance.now();const frame=()=>{st.dtReal=st.dt=0.1;st.t+=0.1;if(!viewHeld())VB.t+=0.1;try{if(s.draw&&s.kind!=='gl')s.draw(c,A);else if(s.step)s.step(A)}catch(e){err.push(s.name+': '+e.message)}};
      const T0=performance.now();frame();frame();const v0=V();let ch=false;
      for(let b=0;b<200&&!ch;b++){now+=500;st.t+=3;onBeat(now);if(held&&b%40===39){onDrop(now);jolt(1);advance('time')}frame();if(V()!==v0)ch=true}
      (ch?moved:bad).push(s.name);if(performance.now()-T0>4000)slow.push(s.name+' '+Math.round(performance.now()-T0));if(held&&ch){const a=JSON.parse(v0),z=JSON.parse(V());err.push(s.name+' changed '+Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(z[k])))}});
    setLock('');S.auto=0;window.requestAnimationFrame=raf;return {n:bad.length+moved.length,still:bad.length,moved,slow,err:[...new Set(err)]}},held);
  const held=await run(true);if(held.slow.length)console.log('slow:',held.slow.join(', '));assert.deepEqual(held.err,[]);assert.deepEqual(held.moved,[]);assert(held.n>85,'scenes '+held.n);
  // Next view works while the lock stays on
  for(const [n,o] of [['Tesseract','TS'],['Higgs Boson','HB'],['Amplituhedron','AH'],['Positive Grassmannian','PG']]){
    const r=await p.evaluate(([n,o])=>{const q={TS,HB,AH,PG}[o],s=SCENES.find(x=>x.name===n),c=document.createElement('canvas').getContext('2d');c.canvas.width=W;c.canvas.height=H;setScene(SCENES.indexOf(s));setLock('scene');s.draw(c,A);const a=q.mode;viewStep();s.draw(c,A);const b=q.mode;for(let i=0;i<600;i++){st.dtReal=0.1;s.draw(c,A)}const e=q.mode;setLock('');return [a,b,e,document.getElementById('lockView').hidden]},[n,o]);
    assert.notEqual(r[0],r[1],n);assert.equal(r[1],r[2],n);assert.equal(r[3],true)}
  // your own selection moves the lock; the lock is still there after a reload
  await ev(()=>setLock('scene'));await go('Julia Set');assert.equal(await ev(()=>LOCK.v+document.getElementById('lockSel').selectedOptions[0].text),'sceneOnly Julia Set');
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
