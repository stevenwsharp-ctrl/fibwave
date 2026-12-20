const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
// Parse all inline JavaScript without executing unrelated browser-only startup logic.
for(const [,script] of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)){if(script.trim())new Function(script)}
const chunk=html.slice(html.indexOf('const STUDIO_THEMES='),html.indexOf('function studioRecipe('));
const ctx=vm.createContext({console,ART:{stats:null,depth:.45,motion:.5,atmos:.3,focus:[.5,.5]},live:false,
 A:{},NOTE:[],STY:{cur:null},STYLES:{},STUDIO_SCENE:'Cinematic Canvas',
 SCENES:['Alpine Lake','Glacier Fjord','Golden Spiral','Particle Galaxy','Harmonograph','Spin in Plasma','Kaleido Bloom','Nebula Flow','Cinematic Canvas'].map(name=>({name,noRandom:name==='Cinematic Canvas'})),
 PALS:['Glacier','Gold Leaf','Golden Drift','Synthwave','Nebula','Rose Quartz'].map(name=>({name})),
 clamp:(v,min,max)=>Math.max(min,Math.min(max,v))});
vm.runInContext(chunk,ctx);
const run=s=>vm.runInContext(s,ctx);
const calm=run("studioLocalRecipe('quiet alpine mountains')");
assert.equal(calm.scene,'Alpine Lake');
assert.equal(calm.palette,'Glacier');
assert(calm.motion<.35);
const active=run("studioLocalRecipe('electric plasma intense energetic bass')");
assert(active.motion>calm.motion);
assert.equal(active.palette,'Synthwave');
assert.equal(run("studioValidate(studioLocalRecipe('cosmic')).palette"),'Nebula');
assert.throws(()=>run("studioValidate({...studioLocalRecipe('cosmic'), scene:'unknown'})"));
assert.throws(()=>run("studioValidate({...studioLocalRecipe('cosmic'), glow:NaN})"));
assert.equal(run("studioValidate({...studioLocalRecipe('cosmic'), glow:999}).glow"),1.5);
assert.equal(fs.readFileSync(path.join(__dirname,'../fibwave.html'),'utf8'),html);
console.log('Frontend local director, parameter validation, script syntax, and mirrored HTML passed.');
