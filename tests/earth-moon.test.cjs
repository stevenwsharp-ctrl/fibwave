// Earth, Moon & Constellations tests. Run: node tests/earth-moon.test.cjs
const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
assert.equal(html,fs.readFileSync(path.join(__dirname,'../fibwave.html'),'utf8'));
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>0&&j>i,a);return html.slice(i,j)};
const any=new Proxy(function(){},{get:(o,k)=>k===Symbol.toPrimitive?()=>0:any,set:()=>true,apply:()=>any});
const ctx={Math,Date,console,document:{createElement:()=>any,getElementById:()=>any},fetch:()=>Promise.reject(new Error('offline')),embedded:()=>null,
  TAU:Math.PI*2,DEG:Math.PI/180,clamp:(x,a,b)=>x<a?a:x>b?b:x,W:1440,H:900,DPR:1,S:{scene:0},st:{t:0},live:false};
vm.createContext(ctx);
vm.runInContext(cut('const rnd=(()=>','/* =====================================================================\n   SCENE: SOLAR SYSTEM'),ctx);
vm.runInContext(cut('const EM_STARS=','/* ---------- end of Earth, Moon & Constellations'),ctx);
const run=s=>vm.runInContext(s,ctx),near=(a,b,t,m)=>assert(Math.abs(a-b)<=t,m+': '+a+' vs '+b);
const day=iso=>'jdays('+Date.parse(iso)+')',iso=d=>run('dateOf('+d+').getTime()');

// data: 88 constellations, all indices valid, all numbers finite
assert.equal(run('EMC.length'),88);
assert(run('EMC.every(c=>c.set.every(i=>EMS[i])&&c.med>0&&c.max<60000)'));
assert(run('EMS.every(s=>s.e.every(Number.isFinite)&&s.ly>=0&&Number.isFinite(s.mag))'));
near(run("EMS.find(s=>s.name==='Sirius').ly"),8.6,.1,'Sirius');near(run("EMS.find(s=>s.name==='Vega').ly"),25,.3,'Vega');near(run("EMS.find(s=>s.name==='Aldebaran').ly"),66.6,1.5,'Aldebaran');
// frame: ecliptic round trip, and stars near the Sun's path have a small ecliptic latitude
near(run('emAng(eclToEq(eqToEcl([0,0.6,0.8])),[0,0.6,0.8])'),0,1e-4,'round trip');
near(run("Math.asin(EMS.find(s=>s.name==='Regulus').e[2])/DEG"),.46,.1,'Regulus latitude');near(run("Math.asin(EMS.find(s=>s.name==='Spica').e[2])/DEG"),-2.05,.1,'Spica latitude');
// constellation separations
assert(run("emSep('Ori','Sco')")>140);assert(run("emSep('Ori','Tau')")<35);
// Moon: known phases (UTC) within 1.5 hours, and the lunar distance range
for(const [from,p,at] of [['2026-12-20',.5,'2026-12-24T01:28Z'],['2027-07-25',0,'2027-08-02T10:05Z'],['2026-08-05',0,'2026-08-12T17:37Z']]){
  const t=iso(run('emNextPhase('+day(from+'T00:00Z')+','+p+')'));assert(Math.abs(t-Date.parse(at))<1.5*3600e3,at+' '+new Date(t).toISOString())}
const km=Array.from(run('Array.from({length:4000},(_,i)=>emMoonKm(9000+i/4))'));assert(Math.min(...km)>355000&&Math.max(...km)<407500);
// eclipses of 12 August 2026 and 2 August 2027: the new Moon is near the Sun's path
for(const t of ['2026-08-12T17:47Z','2027-08-02T10:07Z'])assert(Math.abs(run('Math.asin(emMoon('+day(t)+')[2])/DEG'))<1.3,t);
// Sun signs by the real constellation boundaries
assert.equal(run('emSunCon('+day('2026-12-23T12:00Z')+')'),'Sagittarius');assert.equal(run('emMidCon('+day('2026-12-23T12:00Z')+')'),'Gemini');assert.equal(run('emSunCon('+day('2026-12-05T12:00Z')+')'),'Ophiuchus');
// jump: the Moon comes in front of every constellation on the Sun's path in one month
for(const n of run('Array.from(new Set(ZOD_BOUNDS.map(z=>z[1])))')){const t=run('emNextAt('+day('2026-12-23T12:00Z')+','+JSON.stringify(n)+')');assert(t!==null&&run('moonSigns('+t+').con')===n,n)}
// Moon map: distances on the ground, and Earth's height at the center of the near side
near(run("emAng(EM_MOON.find(f=>f.name==='Apollo 11').n,EM_MOON.find(f=>f.name==='Tycho').n)*DEG*1737.4"),1635,15,'Apollo 11 to Tycho');
// "from Earth" the distance scale must not change any direction: the figure stays true
run("EM.sel='Ori';EM.mx=2000");assert(run("emCon('Ori').set.every(i=>{const s=EMS[i],R=EM_R*Math.sqrt((s.ly||600)/EM.mx);return emAng(norm(emMul(s.e,R)),s.e)<1e-4})"));
// the guide text exists for each view
for(const v of ['over','earth','depth','moon']){run("EM.view='"+v+"';EM.cmp='Sco';EM.d="+day('2026-12-23T12:00Z'));const L=run('emLines()');assert(L.length>=3);for(const [a,b] of L)assert(a&&b&&!/NaN|undefined|Infinity/.test(a+b),v+': '+b)}
console.log('Earth, Moon & Constellations: all tests passed');
