// Offline DOM-model and asset-path regression check.
// Run after cloning: node tests/smoke.cjs
const vm=require('node:vm'); const assert=require('node:assert/strict'); const fs=require('node:fs'); const path=require('node:path'); const dir=path.resolve(__dirname,'..'); const rows=[{repo:path.basename(dir),html:fs.readFileSync(path.join(dir,'index.html'),'utf8'),js:fs.readFileSync(path.join(dir,'main.js'),'utf8'),files:fs.readdirSync(path.join(dir,'video'))}];
function model(html,js,support) {
 const ids=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],{}])); const events={},windows={}; const cards=[];
 const listeners=x=>{x.event={};x.style={};x.addEventListener=(name,fn)=>{(x.event[name]??=[]).push(fn)};return x}; 
 const media=()=>({src:'',readyState:4,paused:true,style:{},play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}});
 for (const [k,v] of ids) listeners(v);
 const canvas=ids.get('bg');canvas.getContext=()=>Object.fromEntries(['clearRect','fillRect','beginPath','moveTo','lineTo','stroke'].map(k=>[k,()=>{}]));
 const fs=ids.get('fs'),fsVideo=media();ids.set('fsVideo',fsVideo);
 ids.get('track').appendChild=x=>cards.push(x);
 const intro=html.includes('class="intro"')?listeners({}):null;
 const obs=[];class IO{constructor(fn){this.fn=fn;obs.push(this)}observe(t){this.target=t}unobserve(t){this.unobserved=t}}
 const document={getElementById:k=>ids.get(k)||null,addEventListener:(k,fn)=>(events[k]??=[]).push(fn),querySelectorAll:s=>s==='.video'?cards:[],querySelector:s=>s==='.intro'?intro:null,createElement:()=>{const el=listeners({});let video=media();Object.defineProperty(el,'innerHTML',{set(s){video.src=/<video src="([^"]+)"/.exec(s)[1]}});el.querySelector=()=>video;el.getBoundingClientRect=()=>({left:0,top:0,width:100,height:100});return el}};
 const window={innerWidth:390,innerHeight:800,addEventListener:(k,fn)=>(windows[k]??=[]).push(fn)};if(support)window.IntersectionObserver=IO;
 vm.runInNewContext(js,{document,window,innerWidth:390,innerHeight:800,requestAnimationFrame:()=>{},IntersectionObserver:IO},{timeout:2000});
 return {cards,ids,events,windows,intro,obs,fs,fsVideo}
}
for(const r of rows){
 const prefix=r.repo;
 const ids=[...r.html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]); assert.equal(new Set(ids).size,ids.length);
 const hero=[...r.html.matchAll(/<source src="([^"]+)"/g)].map(m=>m[1]); const clips=[...r.js.matchAll(/src: '([^']+\.mp4)'/g)].map(m=>m[1]); 
 for(const path of [...hero,...clips]){assert.match(path,/^\.\/video\//);assert(r.files.includes(path.slice(8)),path+' missing')}
 assert.equal(new Set(clips).size,clips.length); 
 for(const support of [true,false]){
 const m=model(r.html,r.js,support);assert.equal(m.cards.length,clips.length);
 for(const fn of m.events.mousemove??[])fn({clientX:12,clientY:34});
 if(m.ids.has('cursor')) assert.equal(m.ids.get('cursor').style.left,'12px');else assert.equal(m.events.mousemove,undefined);
 const card=m.cards[0],media=card.querySelector('video');card.event.mouseenter[0]();assert.equal(media.paused,false);
 card.event.mousemove[0]({clientX:70,clientY:30}); assert.match(card.style.transform,/rotateX/);
 card.event.mouseleave[0]();assert.equal(media.paused,true);assert.equal(card.style.transform,'scale(1)');
 card.event.click[0]();assert.equal(m.fs.style.display,'flex');assert.equal(m.fsVideo.src,media.src);assert.equal(m.fsVideo.paused,false);
 m.events.keydown[0]({key:' ',preventDefault(){}});assert.equal(m.fsVideo.paused,true);
 m.events.keydown[0]({key:' ',preventDefault(){}});assert.equal(m.fsVideo.paused,false);
 for(const f of m.windows.resize??[])f();m.events.keydown[0]({key:'Escape',preventDefault(){}});assert.equal(m.fs.style.display,'none');assert.equal(m.fsVideo.paused,true);
 m.cards[1].event.click[0]();m.ids.get('close').onclick();assert.equal(m.fs.style.display,'none');
 if(m.intro&&support){assert.equal(m.intro.style.opacity,0);m.obs[0].fn([{isIntersecting:true,target:m.intro}]);assert.equal(m.intro.style.opacity,1);assert.equal(m.obs[0].unobserved,m.intro)}else if(m.intro){assert.equal(m.intro.style.opacity,undefined)}
 }
 console.log(prefix+': unique IDs, all MP4 paths match tree, 2 unique cards; 2 simulated browser configurations passed hover/tilt/click/fullscreen/play/pause/close/resize/keyboard/intro');
}
