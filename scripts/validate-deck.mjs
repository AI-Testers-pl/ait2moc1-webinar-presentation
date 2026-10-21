import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),ctx={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'assets/app/shots.js'),'utf8'),ctx);
vm.runInNewContext(fs.readFileSync(path.join(root,'slides.js'),'utf8'),ctx);
const {slides,chapters,totalDurationSeconds,targetSeconds}=ctx.window.MOCK_DECK;
const problems=[];
const check=(ok,message)=>{if(!ok)problems.push(message);};

check(new Set(slides.map(s=>s.id)).size===slides.length,'slide ids are unique');
let lastChapter=-1;
for(const slide of slides){
  const id=slide.id;
  check(slide.notes&&slide.seconds>0&&slide.point,id+': notes, seconds and point');
  check(Object.hasOwn(chapters,slide.chapter),id+': known chapter');
  check(slide.chapter>=lastChapter,id+': chapters run forward');lastChapter=slide.chapter;
  const steps=Array.from(slide.html.matchAll(/data-reveal="(\d+)"/g),m=>Number(m[1]));
  const untils=Array.from(slide.html.matchAll(/data-until="(\d+)"/g),m=>Number(m[1]));
  check(Math.max(0,...steps)===slide.reveals,id+': reveal count '+slide.reveals+' vs '+Math.max(0,...steps));
  for(let i=1;i<=slide.reveals;i++)check(steps.includes(i),id+': step '+i+' reveals something');
  check(untils.every(n=>n>=1&&n<=slide.reveals),id+': data-until within the steps');
  // Readability: at most 16 code lines per window.
  for(const m of slide.html.matchAll(/<pre class="code-body"><code>([\s\S]*?)<\/code><\/pre>/g))
    check((m[1].match(/class="code-line"/g)||[]).length<=16,id+': code window has more than 16 lines');
}

// Editorial rules of the course texts (opisy_lekcji/README.md), applied to prose only: code, mono and the Network strip are skipped.
function prose(html){
  return html.replace(/<pre[\s\S]*?<\/pre>/g,' ').replace(/<aside class="net-strip"[\s\S]*?<\/aside>/g,' ')
    .replace(/<span class="(?:mono|typed|tool)"[^>]*>[\s\S]*?<\/span>/g,' ').replace(/<div class="term-(?:out|call)[\s\S]*?<\/div>/g,' ')
    .replace(/<[^>]+>/g,' ').replace(/&[a-z]+;/g,' ');
}
for(const slide of slides){
  for(const [where,text] of [['slide',prose(slide.html)],['notes',slide.notes],['point',slide.point],['title',slide.title]]){
    const id=slide.id+' '+where;
    check(!/[—–]/.test(text),id+': long dash');
    check(!/,\s+(i|oraz)\s/.test(text),id+': comma before „i” or „oraz”');
    check(!/"/.test(text),id+': straight double quote, use „…”');
    check((text.match(/„/g)||[]).length===(text.match(/”/g)||[]).length,id+': unbalanced Polish quotes');
    if(where==='slide')check(!/S0\d\s?\/?L0\d|rozdział \d/.test(text),id+': lesson code or chapter chip on the slide');
  }
}

// Offline: every referenced file is local and exists.
const all=[fs.readFileSync(path.join(root,'index.html'),'utf8'),fs.readFileSync(path.join(root,'styles.css'),'utf8'),...slides.map(s=>s.html)].join('\n');
const files=new Set([...Array.from(all.matchAll(/(?:src|href)="([^"#]+)"/g),m=>m[1]),...Array.from(all.matchAll(/url\(["']?([^"')]+)["']?\)/g),m=>m[1])]);
for(const file of files){check(!/^https?:/.test(file),'offline asset: '+file);check(fs.existsSync(path.join(root,file)),'missing: '+file);}

const time=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
const full=slides.length>=40;
if(full)check(Math.abs(totalDurationSeconds-targetSeconds)<=120,'speaking time '+time(totalDurationSeconds)+' should be '+time(targetSeconds)+' ±2:00');
if(problems.length){console.error(problems.map(p=>'✗ '+p).join('\n'));process.exit(1);}
console.log('Validated: '+slides.length+' slides, '+slides.reduce((n,s)=>n+1+s.reveals,0)+' states, '+time(totalDurationSeconds)+' speaking time'+(full?'':' (sample deck, time budget not checked)')+', '+files.size+' local assets.');
