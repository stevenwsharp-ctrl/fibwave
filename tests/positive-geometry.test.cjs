// Mathematics tests for the Positive Grassmannian, Amplituhedron and Higgs Boson scenes. Run: node tests/positive-geometry.test.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const g=new Function('st',`const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));${cut('function m4id()','function m4rot(')}${cut('const PG={','const hyp={')}
return {PG,pgSep,pgCluster,pgMoves,pgBuild,pgFlowM,pgSpawn,pgPl,pgOct,pgPolyNew,pgPolyStep,pgPenta,ahZ3,ahZ4,ahFacets,ahCells,ahD,HB,HB_M,hbV,hbRoll,hbEvent,hbMass,hbAt}`);
const st={t:0},m=g(st);
const det=M=>{M=M.map(r=>r.slice());let d=1;for(let i=0;i<M.length;i++){let p=i;for(let r=i;r<M.length;r++)if(Math.abs(M[r][i])>Math.abs(M[p][i]))p=r;if(!M[p][i])return 0;if(p!==i){[M[p],M[i]]=[M[i],M[p]];d=-d}d*=M[i][i];for(let r=i+1;r<M.length;r++){const f=M[r][i]/M[i][i];for(let k=i;k<M.length;k++)M[r][k]-=f*M[i][k]}}return d};
const sub=(n,k)=>{const o=[],f=(s,a)=>{if(a.length===k)return o.push(a);for(let i=s;i<n;i++)f(i+1,[...a,i])};f(0,[]);return o};
// plabic tilings: size, separation, square moves, and strand i → i+k
for(const [k,n] of [[3,7],[4,8],[3,8],[4,9],[5,10],[3,9]]){
  let C=m.pgCluster(k,n);
  for(let s=0;s<25;s++){
    assert.equal(new Set(C).size,k*(n-k)+1);for(const a of C)for(const b of C)assert(m.pgSep(a,b,n));
    const G=m.pgBuild(C,k,n);
    G.paths.forEach((p,i)=>{const iv=j=>{let x=0;for(let q=0;q<k;q++)x|=1<<((j+q+n)%n);return x},key=(a,b)=>Math.min(a,b)+'_'+Math.max(a,b);assert(p.length>1);assert.equal(key(...p[0]),key(iv(i-k),iv(i-k+1)));assert.equal(key(...p.at(-1)),key(iv(i),iv(i+1)))});
    // the tiles fill the outer polygon exactly
    const pos=x=>{let a=0,b=0;for(let i=0;i<n;i++)if(x>>i&1){a+=Math.cos(i*2*Math.PI/n);b+=Math.sin(i*2*Math.PI/n)}return [a,b]},area=v=>v.map(pos).reduce((s,p,i,A)=>{const q=A[(i+1)%A.length];return s+p[0]*q[1]-p[1]*q[0]},0)/2;
    assert(Math.abs(G.T.reduce((s,t)=>s+Math.abs(area(t.v)),0)-Math.abs(area(C.slice().filter(x=>{for(let j=0;j<n;j++){let y=0;for(let q=0;q<k;q++)y|=1<<((j+q)%n);if(y===x)return true}return false}).sort((x,y)=>Math.atan2(...pos(x))-Math.atan2(...pos(y))))))<1e-9);
    const M=m.pgMoves(C,k,n);assert(M.length);const mv=M[s%M.length];C=C.map(x=>x===mv[0]?mv[1]:x);
  }}
// Gr≥0(2,4): the flow keeps all minors ≥ 0, obeys the Plücker relation, and goes to the centre
const E=m.pgFlowM(0.05);
for(let q=0;q<300;q++){let v=m.pgSpawn(new Float64Array(8));for(let s=0;s<200;s++){const p=m.pgPl(v);assert(p.every(x=>x>-1e-9),p.join());assert(Math.abs(p[1]*p[4]-p[0]*p[5]-p[2]*p[3])<1e-9);const r=[];for(let k=0;k<2;k++)for(let j=0;j<4;j++){let t=0;for(let i=0;i<4;i++)t+=v[k*4+i]*E[i*4+j];r.push(t)}const l=Math.hypot(...r);v=r.map(x=>x/l)}assert(Math.hypot(...m.pgOct(m.pgPl(v)))<1e-3)}
// pentagram map: every ordered triangle stays positive for a long run, in all nested polygons
for(let q=0;q<12;q++){m.pgPolyNew();for(let f=0;f<6000;f++){st.t+=1/30;m.pgPolyStep(1/30,0.75);if(f%40===0){let P=m.PG.poly;for(let k=0;k<8;k++){for(const t of sub(P.length,3))assert(det(t.map(i=>[1,...P[i]]))>0);P=m.pgPenta(P)}}}}
// amplituhedron data Z is positive
for(let n=5;n<=11;n++){for(const t of sub(n,4))assert(det(t.map(i=>[1,...m.ahZ3(i,n)]))>0);for(const t of sub(n,5))assert(det(t.map(i=>[1,...m.ahZ4(i,n)]))>0);
  // the listed facets are the facets: all corners are on one side
  assert.equal(m.ahFacets(n).length,2*(n-2));for(const f of m.ahFacets(n)){const s=[...Array(n).keys()].filter(i=>!f.includes(i)).map(i=>Math.sign(det([...f,i].map(j=>[1,...m.ahZ3(j,n)]))));assert.equal(new Set(s).size,1)}}
// BCFW cells: each random point Y = C·Z is in exactly one cell
const n=8,Z=[...Array(n).keys()].map(i=>[1,...m.ahZ4(i,n)]);assert.equal(m.ahCells(n).length,10);
for(let q=0;q<2000;q++){const w=Z.map(()=>-Math.log(Math.random())),Y=[0,1,2,3,4].map(k=>w.reduce((s,x,i)=>s+x*Z[i][k],0));assert.equal(m.ahCells(n).filter(c=>c.every((_,r)=>det(c.map((i,j)=>j===r?Y:Z[i]))>0)).length,1)}
// loop lines: D is in the positive Grassmannian
for(let q=0;q<300;q++){const D=m.ahD({f:.2,p:q,g:1.3},q*.7,6);for(const [i,j] of sub(6,2))assert(D[i][0]*D[j][1]-D[i][1]*D[j][0]>0)}
// Higgs: today the valley is at r = 1 and the field settles there; each decay adds up to the Higgs mass
for(let r=0;r<1.4;r+=0.01)assert(m.hbV(r,0)>=m.hbV(1,0)-1e-12);assert(m.hbV(0,1)<m.hbV(0.3,1));
Object.assign(m.HB,{T:0,x:.02,y:.01,vx:0,vy:0});for(let i=0;i<3000;i++)m.hbRoll(1/60,0,0);assert(Math.abs(Math.hypot(m.HB.x,m.HB.y)-1)<1e-3);
for(let q=0;q<500;q++)for(const ch of [0,1,3]){const e=m.hbEvent(ch);assert(Math.abs(e.m-m.HB_M)<0.01,ch+' '+e.m);assert.equal(e.hard,[2,4,0,4][ch])}
for(let q=0;q<500;q++){const e=m.hbEvent(2);assert(e.m>95&&e.m<160,'jets '+e.m)}
console.log('positive geometry and Higgs: all tests passed');
