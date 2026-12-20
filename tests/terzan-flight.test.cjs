// Space flight regression tests. Run: node tests/terzan-flight.test.cjs
const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
assert.equal(html,fs.readFileSync(path.join(__dirname,'../fibwave.html'),'utf8'));
const code=html.slice(html.indexOf('/* ===== Terzan 5:'),html.indexOf('const SCENES=['));
const ctx={Math,Float32Array,Set,SCENES:[{terzan:true},{},{terzan:true,flight:'cat'},{terzan:true,flight:'lion'},{terzan:true,flight:'solar'}],S:{scene:0,names:true},addEventListener(){},document:{addEventListener(){},getElementById:()=>({open:false})},W:1440,H:900,DPR:1,live:false,A:{energy:0},GLOK:false,display2D(){},label(){}};
vm.createContext(ctx);vm.runInContext(code,ctx);const run=s=>vm.runInContext(s,ctx);
assert.equal(run('tzBuild().length'),107000*12);assert.equal(run('TZ.count'),107000);assert(run('TZ.data.every(Number.isFinite)'));
assert.deepEqual(Array.from(run('Array.from(new Set(Array.from({length:TZ.count},(_,i)=>TZ.data[i*TZ_STRIDE+8]))).sort()')),[-1,0,1,2,3]);
assert.deepEqual(Array.from(run('tzProject(0,0,0,tzBasis(0,0),1440,900)')),[720,450,14]);
assert.equal(run('tzProject(0,0,-20,tzBasis(0,0),1440,900)'),null);
for(const [key,axis,dir] of [['KeyW',2,1],['ArrowUp',2,1],['ArrowDown',2,-1],['KeyS',2,-1],['KeyD',0,1],['KeyE',1,1]]){
 run('tzReset();TZ.keys.add("'+key+'");for(let i=0;i<60;i++)tzStep(1/60)');
 assert((run('TZ.pos['+axis+']')-([0,0,-14][axis]))*dir>1,key);
}
run('tzReset();TZ.keys.add("KeyW");TZ.keys.add("ShiftLeft");for(let i=0;i<60;i++)tzStep(1/60)');assert(run('TZ.pos[2]')>-9);
run('TZ.keys.clear();TZ.pos=[60,0,0];TZ.keys.add("KeyD");for(let i=0;i<200;i++)tzStep(1/60)');assert(run('Math.hypot(...TZ.pos)')<=60.00001);
const event={code:'Space',key:' ',target:{tagName:'CANVAS'},preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true}};
ctx.event=event;run('tzReset();tzHandleKey(event,true)');assert(run('TZ.cruise'));assert(event.prevented&&event.stopped);
ctx.S.scene=1;ctx.event={...event,code:'KeyW',key:'w'};run('tzReset();tzHandleKey(event,true)');assert(!run('TZ.keys.has("KeyW")'));
let pixels=0;const noop=()=>{};ctx.c=new Proxy({fillRect(){pixels++},fill(){pixels++},createRadialGradient(){return {addColorStop(){}}}}, {get(o,k){return k in o?o[k]:noop}});ctx.wctx=ctx.c;ctx.octx=ctx.c;
ctx.S.scene=0;run('tzReset();tzCPU(c,tzBasis(0,0))');assert(pixels>5000);
for(const scene of [0,2,3,4]){
 ctx.S.scene=scene;run('tzReset();tzInspect(0)');assert(run('!!TZ.inspect'));
 const before=run('TZ.inspect.r');run('TZ.keys.add("KeyW");for(let i=0;i<60;i++)tzStep(1/60);TZ.keys.clear()');assert(run('TZ.inspect.r')<before);
 const a=run('TZ.yaw');run('TZ.keys.add("KeyD");for(let i=0;i<60;i++)tzStep(1/60);TZ.keys.clear()');assert(run('TZ.yaw')>a+1);
 const center=Array.from(run('tzProject(...tzTargets()[TZ.selected].pos,tzBasis(TZ.yaw,TZ.pitch),W,H)'));assert(Math.abs(center[0]-720)<.0001&&Math.abs(center[1]-450)<.0001);
 run('tzFeatureLabels()');assert(run('TZ.pickLabels.length')>0);
}
for(const [scene,kind] of [[2,'cat'],[3,'lion']]){ctx.S.scene=scene;run('tzReset()');pixels=0;run('nzCPU(c,tzBasis(0,0),"'+kind+'")');assert(pixels>1000)}
ctx.S.scene=4;run('TZ.solarScale=0;tzReset()');assert.equal(run('tzTargets().length'),12);
const au=run('Math.hypot(...SOL_PLANETS[3].pos)');assert(au>.982&&au<1.018,'Earth 1 AU');
// Earth after half a year is on the other side of the Sun; one sidereal year brings it back.
run('TZ.t=0;solUpdatePlanets(0)');const e0=Array.from(run('SOL_PLANETS[3].pos'));
run('solUpdatePlanets(182.6)');assert(run('tzDot(SOL_PLANETS[3].pos,'+JSON.stringify(e0)+')')<-.9);
run('solUpdatePlanets(365.256)');assert(Math.hypot(...Array.from(run('SOL_PLANETS[3].pos')).map((x,i)=>x-e0[i]))<.01);
// J2000: Earth at ecliptic longitude ~100°, i.e. Sun seen from Earth near 280°.
assert(Math.abs(Math.atan2(e0[2],e0[0])*180/Math.PI-100.4)<1.5);
// Jupiter Trojans stay about 60° from Jupiter; Kirkwood gaps stay empty.
run('solUpdatePlanets(5000)');const tro=run('(()=>{const J=SOL_PLANETS[5].pos,aJ=Math.atan2(J[2],J[0]);return SOL_BELT.filter(p=>p.g===1).map(p=>{let d=(Math.atan2(p.pos[2],p.pos[0])-aJ)*180/Math.PI;d=((d+540)%360)-180;return Math.abs(d)})})()');
assert(tro.filter(d=>d>25&&d<100).length/tro.length>.85,'Trojans');assert(run('SOL_BELT.filter(p=>p.g===0&&Math.abs(p.a-2.502)<.03).length')===0);
// Halley at perihelion in 1986 is inside Venus's orbit.
run('solUpdatePlanets(SOL_HALLEY.dPeri)');const q=run('Math.hypot(...SOL_COMET.pos)');assert(q>.55&&q<.62,'Halley perihelion '+q);
run('TZ.t=TZ_T0;solUpdatePlanets(TZ.t)');
pixels=0;run('solRender(tzBasis(TZ.yaw,TZ.pitch))');assert(pixels>30);
run('TZ.solarScale=1;tzReset();solUpdateStars(TZ.t)');assert.equal(run('tzTargets().length'),15);assert(Math.abs(run('Math.hypot(...SOL_STARS[0].pos)')-4.246)<.01);
// Known approaches: Barnard's Star ~3.8 ly in ~10,000 years; Gliese 710 deep in the Oort cloud in ~1.3 million years.
run('solUpdateStars(TZ_T0+9800*365.25)');const bar=run('SOL_STARS[2].ly');assert(bar>3.5&&bar<4.1,'Barnard '+bar);
run('solUpdateStars(TZ_T0+1.29e6*365.25)');assert(run('SOL_STARS[13].ly')<.6,'Gliese 710');run('solUpdateStars(TZ.t)');
// Galactic frame: the galactic center is along +x, about 26,670 ly.
const gc=Array.from(run('tzEqToGal(TZ_PLACES.gc.eq)'));assert(gc[0]>26600&&Math.abs(gc[1])<60&&Math.abs(gc[2])<60);
pixels=0;run('solRender(tzBasis(TZ.yaw,TZ.pitch))');assert(pixels>30);run('tzInspect(1)');assert.equal(run('tzTargets()[TZ.selected].name'),'Proxima Centauri');
// Galaxy scale: the Sun completes an orbit in ~220 million years, clockwise seen from the north galactic pole.
run('TZ.solarScale=2;tzReset();TZ.t=TZ_T0;solUpdateGalaxy()');assert.equal(run('tzTargets().length'),5);
const s0=Array.from(run('SOL_GAL[1].pos'));run('TZ.t=TZ_T0+10e6*365.25;solUpdateGalaxy()');const s1=Array.from(run('SOL_GAL[1].pos'));
assert(s1[2]>s0[2]+5,'Sun moves toward galactic longitude 90°');run('TZ.t=TZ_T0+218e6*365.25;solUpdateGalaxy()');assert(Math.hypot(...Array.from(run('SOL_GAL[1].pos')).map((x,i)=>i===1?0:x-s0[i]))<2);
pixels=0;run('TZ.t=TZ_T0;solRender(tzBasis(TZ.yaw,TZ.pitch))');assert(pixels>5000);
// Deep-sky frames: Earth is straight behind the start view; scene links and the model clock.
ctx.S.scene=0;run('tzReset()');const sun=run('tzBeacons().find(b=>b.key==="sun")');assert(sun.dir[2]<-.999&&Math.abs(sun.dist-22000)<1);
ctx.S.scene=2;const eta=run('tzBeacons().find(b=>b.key==="eta")');assert(eta.dir[1]>.9,'Eta Carinae lies north of the pillar');
ctx.S.scene=3;run('TZ.t=TZ_T0+5000*365.25;tzUpdateWorld()');assert(Math.abs(run('TZ_FEATURES.lion[2].pos[0]')-3.4*1.5)<1e-6);run('TZ.t=TZ_T0');
ctx.S.scene=0;run('tzBuild();const p=tzStarPos(5,0),q=tzStarPos(5,50000);globalThis.dr=[Math.hypot(...p),Math.hypot(...q),Math.hypot(...p.map((x,i)=>x-q[i]))]');const dr=run('dr');assert(Math.abs(dr[0]-dr[1])<1e-3&&dr[2]>.01,'cluster stars orbit at fixed radius');
assert.equal(run('TZ.pulsars.length'),49);
run('TZ.rate={};tzShiftRate(1);tzShiftRate(1)');assert(run('tzRate()')>0);run('tzPause()');assert.equal(run('tzRate()'),0);run('tzPause()');assert(run('tzRate()')>0);
console.log('PASS: flight, 107k stars, CPU nebulae, target lock/orbit/zoom, real orbits and resonances, star motions, galaxy rotation, beacons, shared clock, scene-specific keys.');
