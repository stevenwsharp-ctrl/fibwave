const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const code=html.slice(html.indexOf('/* Independent live guitar fretboard window.'),html.lastIndexOf('</script>'));
class Element {
 constructor(){this.children=[];this.style={setProperty(){}};this.className='';this.textContent='';this.classList={toggle(){},contains:k=>this.className.split(' ').includes(k)}}
 append(...kids){this.children.push(...kids)}
 replaceChildren(){this.children=[]}
 setAttribute(){}
}
function doc(){const all={};return {getElementById:id=>all[id]??=(new Element()),createElement:()=>new Element(),addEventListener(){},open(){},write(){},close(){}}}
let popup={closed:false,document:doc(),events:{},addEventListener(type,fn){this.events[type]=fn},setInterval(fn){this.tick=fn;return 1},clearInterval(){this.tick=null},close(){this.closed=true},focus(){}};
let visual={closed:false},ctx={document:doc(),window:{open:()=>popup,addEventListener(){}},screen:{availWidth:1400,availHeight:800},Date,setInterval(){},toast(){},POP:{w:visual},live:false,srcLabel:'NO SOURCE',A:{vol:0,tonal:0,chroma:Array(12).fill(0)},GU:{keyLock:null,chord:-1,mic:{on:false}},TUNE:[64,59,55,50,45,40],STR:['e','B','G','D','A','E'],NOTE:['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],SCALES:{major:{name:'Major',iv:[0,2,4,5,7,9,11]},minor:{name:'Minor',iv:[0,2,3,5,7,8,10]},majp:{name:'Major pentatonic',iv:[0,2,4,7,9]}},QUAL:{'':[0,4,7],m:[0,3,7]},DEG_NAME:['1','b2','2','b3','3','4','b5','5','b6','6','b7','7'],pcOf:m=>m%12,keyRef:k=>k.root,keyLabel:k=>'C major',idName:id=>'C',nName:pc=>['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][pc]};
let clock=1000,analysisCalls=0,chordCalls=0,micCalls=0;
ctx.performance={now:()=>clock};ctx.lastCoachUpdate=0;
ctx.analyze=()=>{analysisCalls++;ctx.A.chroma.fill(0);ctx.A.chroma[7]=1};
ctx.chordStep=()=>{chordCalls++};ctx.micStep=()=>{micCalls++};
ctx.gKey=()=>({root:0,minor:false,auto:!ctx.GU.keyLock,sure:!!ctx.GU.keyLock});
vm.createContext(ctx);vm.runInContext(code,ctx);
const run=s=>vm.runInContext(s,ctx);
run('fretPopOpen()');assert.equal(run('fretPitchColor(45).color'),'hsl(214 78% 58%)');assert.equal(run('fretPitchColor(57).color'),'hsl(214 78% 64%)');assert.notEqual(run('fretPitchColor(45).color'),run('fretPitchColor(46).color'));assert.equal(run('FRET_HUES.length'),12);assert.equal(run('new Set(FRET_HUES).size'),12);assert.equal(run('FRETPOP.cells.length'),150);assert.equal(run('FRETPOP.cells[0].midi'),64);assert.equal(run('FRETPOP.cells[149].midi'),64);assert.equal(run('FRETPOP.cells[12].pc'),4);
assert.equal(run('FRETPOP.cells.some(o=>o.dot.classList.contains("show"))'),false);
ctx.GU.keyLock={root:0,minor:false};run('fretPopFrame(true)');assert.equal(run('FRETPOP.cells.some(o=>o.dot.classList.contains("show"))'),false);run('FRETPOP.view="guide";fretPopFrame(true)');assert.equal(run('FRETPOP.cells[0].dot.textContent'),'E');assert.equal(run('FRETPOP.cells[1].dot.textContent'),'F');assert.equal(run('FRETPOP.cells[1].dot.classList.contains("scale")'),true);
run('FRETPOP.scale="majp";fretPopFrame(true)');assert.equal(run('FRETPOP.cells[1].dot.classList.contains("scale")'),false);
run('FRETPOP.view="live"');ctx.live=true;ctx.A.vol=.6;ctx.A.tonal=.8;ctx.A.chroma[0]=1;ctx.A.chroma[4]=.8;ctx.GU.chord=0;run('fretPopFrame(true)');assert.equal(run('FRETPOP.cells[0].dot.classList.contains("chord")'),true);assert.equal(run('FRETPOP.cells[0].dot.classList.contains("heard")'),true);
assert.equal(run('FRETPOP.cells.every(o=>o.dot.classList.contains("show")===([0,4].includes(o.pc)))'),true);
assert.equal(run('FRETPOP.legend.filter(o=>!o.hidden).length'),2);
run('FRETPOP.view="chord";fretPopFrame(true)');assert.equal(run('FRETPOP.cells.every(o=>o.dot.classList.contains("show")===([0,4,7].includes(o.pc)))'),true);
run('FRETPOP.view="all";fretPopFrame(true)');assert.equal(run('FRETPOP.cells.every(o=>o.dot.classList.contains("show"))'),true);
run('FRETPOP.view="live";fretPopFrame(true)');
ctx.GU.mic={on:true,stab:2,rms:.05,midi:64};run('fretPopFrame(true)');assert.equal(run('FRETPOP.cells[0].dot.classList.contains("guitar")'),true);assert.equal(run('FRETPOP.cells[12].dot.classList.contains("guitar")'),false);
for(const frets of [1,3,5,7,12,18,22,24]){run('FRETPOP.frets='+frets+';fretPopBuild()');assert.equal(run('FRETPOP.cells.length'),6*(frets+1));assert.equal(run('FRETPOP.cells[0].f'),0);assert.equal(run('FRETPOP.cells[FRETPOP.cells.length-1].f'),frets);assert.equal(run('FRETPOP.cells[FRETPOP.cells.length-1].midi'),40+frets)}
// Resize and timer continue updating the note analysis if the visual frame stalls.
assert.equal(typeof popup.tick,'function');
popup.events.resize();assert.equal(analysisCalls,1);assert.equal(chordCalls,1);assert.equal(micCalls,1);
clock+=50;popup.tick();assert.equal(analysisCalls,2);
ctx.lastCoachUpdate=clock;clock+=50;popup.tick();assert.equal(analysisCalls,2);
clock+=200;popup.events.focus();assert.equal(analysisCalls,3);
assert.equal(run('FRETPOP.cells.find(o=>o.pc===7).dot.classList.contains("heard")'),true);assert.equal(run('FRETPOP.cells.find(o=>o.pc===0).dot.classList.contains("show")'),false);ctx.live=false;ctx.GU.mic.on=false;run('fretPopFrame(true)');assert.equal(run('FRETPOP.cells.some(o=>o.dot.classList.contains("show"))'),false);
run('fretPopClose()');assert.equal(popup.tick,null);assert.equal(visual.closed,false);assert.equal(run('FRETPOP.w'),null);
console.log('PASS: six strings, 1–24 fret ranges, pitch mapping, octave colors, live-only note filtering, key and scale, chord/played/mic highlights, resize fallback and separate window lifecycle');
