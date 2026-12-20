// Space flight regression tests. Run: node tests/terzan-flight.test.cjs
const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
assert.equal(html,fs.readFileSync(path.join(__dirname,'../fibwave.html'),'utf8'));
const code=html.slice(html.indexOf('/* ===== Terzan 5:'),html.indexOf('const SCENES=['));
const ctx={Math,Float32Array,Set,SCENES:[{terzan:true},{},{terzan:true,flight:'cat'},{terzan:true,flight:'lion'},{terzan:true,flight:'solar'}],S:{scene:0,names:true},addEventListener(){},document:{addEventListener(){},getElementById:()=>({open:false})},W:1440,H:900,DPR:1,live:false,A:{energy:0},GLOK:false,display2D(){},label(){}};
vm.createContext(ctx);vm.runInContext(code,ctx);const run=s=>vm.runInContext(s,ctx);
assert.equal(run('tzBuild().length'),107000*9);assert.equal(run('TZ.count'),107000);assert(run('TZ.data.every(Number.isFinite)'));
assert.deepEqual(Array.from(run('Array.from(new Set(Array.from({length:TZ.count},(_,i)=>TZ.data[i*9+8]))).sort()')),[-1,0,1,2,3]);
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
ctx.S.scene=4;run('TZ.solarScale=0;tzReset()');assert.equal(run('tzTargets().length'),10);assert(Math.abs(run('Math.hypot(...SOL_PLANETS[3].pos)')-1)<1e-9);
pixels=0;run('solRender(tzBasis(TZ.yaw,TZ.pitch))');assert(pixels>30);
run('TZ.solarScale=1;tzReset()');assert.equal(run('tzTargets().length'),13);assert(Math.abs(run('Math.hypot(...SOL_STARS[0].pos)')-4.2)<1e-9);
pixels=0;run('solRender(tzBasis(TZ.yaw,TZ.pitch))');assert(pixels>30);run('tzInspect(1)');assert.equal(run('tzTargets()[TZ.selected].name'),'Proxima Centauri');
console.log('PASS: flight, 107k stars, CPU nebulae, target lock/orbit/zoom, solar orbits, local star map, scene-specific keys.');
