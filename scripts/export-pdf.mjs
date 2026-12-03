// PDF of the deck for reading on GitHub: one page per slide in its final state, plus an extra page before
// every step that hides something (data-until), so no scene is lost. Pages are 1920×1080 screenshots from Chrome.
// Usage: node scripts/export-pdf.mjs [output.pdf]   (playwright-core from devDependencies)
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const output=path.resolve(process.argv[2]||path.join(root,'mockowanie-api-w-erze-agentow-ai.pdf'));
const W=1920,H=1080,QUALITY=Number(process.env.QUALITY||66);
const work=await mkdtemp(path.join(tmpdir(),'deck-pdf-'));
const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage({viewport:{width:W,height:H}});
  const problems=[];
  page.on('pageerror',e=>problems.push(e.message));
  await page.goto(pathToFileURL(path.join(root,'index.html')).href+'?motion=off');
  await page.evaluate(()=>window.DECK_READY);
  await page.evaluate(()=>document.fonts.ready);
  await page.addStyleTag({content:'.deck-hud{display:none!important}'});
  const title=await page.title();
  const slides=await page.evaluate(()=>window.MOCK_DECK.slides.map(s=>({id:s.id,reveals:s.reveals||0})));

  const shots=[];
  for(const [index,slide] of slides.entries()){
    await page.evaluate(([i,s])=>window.DECK_NAV.show(i,s,'hash'),[index,slide.reveals]);
    const hides=await page.evaluate(()=>[...document.querySelectorAll('.slide [data-until]')].map(el=>Number(el.dataset.until)));
    const states=[...new Set([...hides.map(u=>u-1),slide.reveals])].filter(s=>s>=0&&s<=slide.reveals).sort((a,b)=>a-b);
    for(const step of states){
      await page.evaluate(([i,s])=>window.DECK_NAV.show(i,s,'hash'),[index,step]);
      await page.waitForTimeout(500);
      const file=path.join(work,String(shots.length).padStart(3,'0')+'.jpg');
      await page.screenshot({path:file,type:'jpeg',quality:QUALITY});
      shots.push(file);
    }
  }
  if(problems.length)throw new Error('page errors: '+problems.join('; '));

  // One image per page; Chrome embeds the JPEGs as they are.
  const html='<!doctype html><title>'+title+'</title><style>@page{size:'+W+'px '+H+'px;margin:0}html,body{margin:0}img{display:block;width:'+W+'px;height:'+H+'px;break-after:page}</style>'+
    (await Promise.all(shots.map(async f=>'<img src="data:image/jpeg;base64,'+(await readFile(f)).toString('base64')+'">'))).join('');
  const printer=await browser.newPage();
  await printer.setContent(html,{waitUntil:'load'});
  await writeFile(output,await printer.pdf({width:W+'px',height:H+'px',printBackground:true,margin:{top:0,right:0,bottom:0,left:0}}));
  console.log('PDF: '+path.relative(process.cwd(),output)+' · '+slides.length+' slides, '+shots.length+' pages');
}finally{
  await browser.close();
  await rm(work,{recursive:true,force:true});
}
