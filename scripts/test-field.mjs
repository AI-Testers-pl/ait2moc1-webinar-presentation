import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const ctx={};vm.createContext(ctx);vm.runInContext(readFileSync(new URL('../field.js',import.meta.url),'utf8'),ctx);
const {rng,swirlPoint,lut,nextCount,makeDust,W,H}=ctx.DECK_FIELD.geometry;
test('the random source is deterministic, so the dust looks the same on every run',()=>{
  const a=rng(42),b=rng(42);
  for(let i=0;i<100;i++)assert.equal(a(),b());
  assert.deepEqual(makeDust(50,3).map(p=>p.size),makeDust(50,3).map(p=>p.size));
});
test('the swirl band is continuous and its arc stays on the slide',()=>{
  for(let i=1;i<lut.length;i++){
    const d=Math.hypot(lut[i].x-lut[i-1].x,lut[i].y-lut[i-1].y);
    assert.ok(d<20,'gap at '+i+': '+d.toFixed(1));
    assert.ok(Math.abs(Math.hypot(lut[i].nx,lut[i].ny)-1)<1e-6,'unit normal at '+i);
  }
  for(let t=.4;t<=1;t+=.01){const [x,y]=swirlPoint(t);assert.ok(x>0&&x<W&&y>0&&y<H,'arc point '+t.toFixed(2));}
  const [x0,y0]=swirlPoint(0);assert.ok(x0<0&&y0>H,'the band enters from the bottom-left corner');
});
test('slow frames halve the dust, never below the floor; fast frames keep it',()=>{
  assert.equal(nextCount(3400,16.7),3400);
  assert.equal(nextCount(3400,25),1700);
  assert.equal(nextCount(1000,40),700);
  assert.equal(nextCount(700,40),700);
});
test('no reference to the source deck survives the port',()=>{
  for(const file of ['app.js','editor.js','motion.js','field.js','slides.js','index.html'])
    assert.ok(!readFileSync(new URL('../'+file,import.meta.url),'utf8').includes('HOMO_DECK'),file);
});
