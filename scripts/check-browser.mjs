// Browser checks on file:// in Google Chrome: every state of every slide, fast clicking, back, hash entry, editor.
// Usage: node scripts/check-browser.mjs [screenshotDir]   (playwright-core from devDependencies)
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright-core';

const url=new URL('../index.html',import.meta.url).href;
const shotsDir=process.argv[2];
const problems=[],log=[];
const browser=await chromium.launch({channel:'chrome'});
const page=await browser.newPage({viewport:{width:1920,height:1080}});
page.on('pageerror',e=>problems.push('page error: '+e.message));
page.on('console',m=>{if(m.type()==='error')problems.push('console: '+m.text());});
await page.goto(url);
await page.evaluate(()=>window.DECK_READY);
const deck=await page.evaluate(()=>window.MOCK_DECK.slides.map(s=>({id:s.id,reveals:s.reveals})));
if(shotsDir)await mkdir(shotsDir,{recursive:true});

// Layout of a settled state: blocks inside the slide, no clipped text, no overlapping blocks.
const audit=()=>{
  const slide=document.querySelector('.slide'),S=slide.getBoundingClientRect(),k=S.width/1920,issues=[];
  const visible=el=>{const cs=getComputedStyle(el);if(cs.visibility==='hidden'||cs.display==='none'||Number(cs.opacity)===0)return false;
    for(let p=el.parentElement;p&&p!==slide;p=p.parentElement){const ps=getComputedStyle(p);if(ps.visibility==='hidden'||ps.display==='none'||Number(ps.opacity)===0)return false;}return true;};
  const box=el=>{const r=el.getBoundingClientRect();return {x:(r.left-S.left)/k,y:(r.top-S.top)/k,w:r.width/k,h:r.height/k};};
  const BLOCKS='.slide-heading,.code-window,.app-frame,.terminal,.memory,.net-strip,.node,.stack,.card,.callout,.cover-title,.cover-kicker,.cover-speaker,.cover-wordmark,.bottom-note,.tag';
  const blocks=[...slide.querySelectorAll(BLOCKS)].filter(visible).filter(el=>!el.parentElement.closest(BLOCKS)||el.matches('.tag'));
  for(const el of blocks){
    const b=box(el),name=el.className.split(' ')[0];
    if(b.x<-1||b.y<-1||b.x+b.w>1921||b.y+b.h>983)issues.push('outside the content area: '+name+' '+JSON.stringify(b,(k2,v)=>typeof v==='number'?Math.round(v):v));
  }
  for(let i=0;i<blocks.length;i++)for(let j=i+1;j<blocks.length;j++){
    // Tags are annotations placed on purpose over other blocks.
    if(blocks[i].matches('.tag')||blocks[j].matches('.tag'))continue;
    const a=box(blocks[i]),b=box(blocks[j]);
    const ox=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),oy=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
    if(ox>4&&oy>4)issues.push('overlap: '+blocks[i].className.split(' ')[0]+' × '+blocks[j].className.split(' ')[0]);
    // The Network strip floats in the corner, so it keeps clear air around it.
    else if((blocks[i].matches('.net-strip')||blocks[j].matches('.net-strip'))&&ox>-24&&oy>-24)issues.push('too close to the Network strip: '+blocks[i].className.split(' ')[0]+' × '+blocks[j].className.split(' ')[0]);
  }
  for(const el of slide.querySelectorAll('pre.code-small,pre.code-body'))
    if(visible(el)&&el.scrollWidth>el.clientWidth+2)issues.push('clipped code: '+el.textContent.trim().slice(0,40));
  for(const el of slide.querySelectorAll('h1,h2,p,.net-row .p,.code-line,.term-prompt'))
    if(visible(el)&&(el.scrollWidth>el.clientWidth+2&&getComputedStyle(el).overflowX!=='visible'))issues.push('clipped text: '+el.textContent.trim().slice(0,40));
  return issues;
};

for(const [index,slide] of deck.entries()){
  for(let step=0;step<=slide.reveals;step++){
    await page.evaluate(([i,s])=>window.DECK_NAV.show(i,s,'hash'),[index,step]);
    await page.waitForTimeout(450);
    const issues=await page.evaluate(audit);
    issues.forEach(issue=>problems.push(slide.id+' #'+step+': '+issue));
    if(shotsDir){
      await page.evaluate(()=>document.body.classList.remove('hud-visible'));
      await page.screenshot({path:shotsDir+'/'+String(index+1).padStart(2,'0')+'-'+slide.id+'-'+step+'.png',scale:'css'});
    }
  }
}
log.push('states audited: '+deck.reduce((n,s)=>n+1+s.reveals,0));

// Fast clicking: 10 presses in 200 ms land on the right state and leave no cursor or packets behind.
await page.evaluate(()=>window.DECK_NAV.show(0,0,'hash'));
for(let i=0;i<10;i++){await page.keyboard.press('ArrowRight');await page.waitForTimeout(20);}
const expected=(()=>{let i=0,s=0;for(let n=0;n<10;n++){if(s<deck[i].reveals)s++;else if(i<deck.length-1){i++;s=0;}}return [i,s];})();
const after=await page.evaluate(()=>{const st=window.DECK_NAV.getState();return [st.index,st.step];});
if(after.join()!==expected.join())problems.push('fast clicking: at '+after+' instead of '+expected);
await page.waitForTimeout(4500);
const leftovers=await page.evaluate(()=>({cursors:document.querySelectorAll('.mo-cursor').length,packets:window.DECK_FIELD.stats().packets,typed:document.querySelectorAll('[data-typed]').length}));
if(leftovers.cursors||leftovers.packets||leftovers.typed)problems.push('leftovers after fast clicking: '+JSON.stringify(leftovers));

// Back shows the final state of the previous slide.
await page.evaluate(()=>window.DECK_NAV.show(2,0,'hash'));
await page.keyboard.press('ArrowLeft');
const back=await page.evaluate(()=>{const st=window.DECK_NAV.getState();return [st.index,st.step,document.querySelectorAll('.slide [data-reveal]:not(.is-visible)').length];});
if(back[0]!==1||back[1]!==deck[1].reveals||back[2])problems.push('back: '+back);

// Hash entry in the middle of the deck.
await page.goto(url+'#koszyk-stan');await page.evaluate(()=>window.DECK_READY);await page.waitForTimeout(300);
if(await page.evaluate(()=>document.querySelector('.slide').dataset.slideId)!=='koszyk-stan')problems.push('hash entry failed');

// Editor: E opens it, Esc closes it and the slide is intact; the dust freezes while editing.
await page.keyboard.press('e');
const editing=await page.evaluate(()=>document.body.classList.contains('editing-text'));
await page.keyboard.press('Escape');await page.waitForTimeout(300);
const restored=await page.evaluate(()=>!document.body.classList.contains('editing-text')&&document.querySelector('.slide').dataset.slideId==='koszyk-stan');
if(!editing||!restored)problems.push('editor toggle: '+editing+' '+restored);

// Dust performance on this machine.
const fps=await page.evaluate(()=>new Promise(resolve=>{let n=0;const t0=performance.now();const tick=()=>{n++;if(performance.now()-t0<2000)requestAnimationFrame(tick);else resolve(Math.round(n/((performance.now()-t0)/1000)));};requestAnimationFrame(tick);}));
log.push('frames per second: '+fps+', dust particles: '+(await page.evaluate(()=>window.DECK_FIELD.stats().count)));

await browser.close();
console.log(log.join('\n'));
if(problems.length){console.error(problems.map(p=>'✗ '+p).join('\n'));process.exit(1);}
console.log('Browser checks passed on '+url);
