/* Choreography. Everything here is decoration: each slide's state for a step is plain DOM set by app.js,
 * so a cancelled animation (fast clicking, back, jumping, editing, reduced motion) still leaves a correct slide.
 * Patterns follow homo-urgens: sessions, line rises, Web Animations, View Transitions inside a chapter.
 */
(function(global){
  const EASE={out:'cubic-bezier(.2,.8,.2,1)',expo:'cubic-bezier(.16,1,.3,1)',inOut:'cubic-bezier(.45,0,.2,1)',accel:'cubic-bezier(.55,0,.85,.35)',back:'cubic-bezier(.34,1.56,.64,1)'};
  const doc=()=>global.document,field=()=>global.DECK_FIELD;
  const C=()=>field()?.colors||{};

  // Sessions: a new slide or a new step starts a new session; timers of older sessions die quietly.
  let session=0,current=null;
  const timers=new Set();
  function later(ms,fn){const id=session;const t=setTimeout(()=>{timers.delete(t);if(id===session)fn();},ms);timers.add(t);return t;}
  const scripted=run=>!(global.CSSAnimation&&run instanceof global.CSSAnimation)&&!(global.CSSTransition&&run instanceof global.CSSTransition);
  function settleRunning(root){
    root?.getAnimations?.({subtree:true}).filter(scripted).forEach(run=>{try{run.finish();}catch{run.cancel();}});
    root?.querySelectorAll('.mo-cursor,.mo-tag').forEach(n=>n.remove());
    root?.querySelectorAll('[data-final]').forEach(n=>{n.textContent=n.dataset.final;});
    restoreTyped(root);
  }
  function stop(){
    session++;
    timers.forEach(clearTimeout);timers.clear();
    field()?.clearPackets();
    if(current)settleRunning(current.article);
    current=null;
  }
  function stopStep(ctx){
    session++;timers.forEach(clearTimeout);timers.clear();
    field()?.clearPackets();settleRunning(ctx.article);
  }

  const $=(root,selector)=>root?.querySelector(selector)||null;
  const $$=(root,selector)=>root?Array.from(root.querySelectorAll(selector)):[];
  function A(el,keyframes,options={}){
    if(!el)return null;
    return el.animate(keyframes,{duration:520,easing:EASE.out,fill:'backwards',...options});
  }
  function fadeUp(el,delay=0,{distance=24,duration=600}={}){
    return A(el,[{opacity:0,transform:'translateY('+distance+'px)'},{opacity:1,transform:'none'}],{duration,delay,easing:EASE.expo});
  }
  function fadeIn(el,delay=0,duration=420){return A(el,[{opacity:0},{opacity:1}],{duration,delay,easing:'linear'});}
  function pop(el,delay=0){return A(el,[{opacity:0,transform:'translate(-50%,-50%) scale(.6)'},{opacity:1,transform:'translate(-50%,-50%) scale(1.06)',offset:.7},{opacity:1,transform:'translate(-50%,-50%)'}],{duration:520,delay,easing:EASE.out});}
  // Keep an element that the step already removed on screen until its animated moment.
  function hold(el,ms){return A(el,[{visibility:'visible',opacity:1,transform:'none'},{visibility:'visible',opacity:1,transform:'none'}],{duration:ms,fill:'none',easing:'linear'});}
  function appear(el,at){return A(el,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:420,delay:at,easing:EASE.expo});}

  function countUp(el,to,{from=0,duration=1100,delay=0}={}){
    if(!el)return;
    el.dataset.final=el.dataset.final||el.textContent;
    el.textContent=String(from);
    const begin=performance.now()+delay,id=session;
    const step=now=>{
      if(id!==session)return;
      const t=Math.min(1,Math.max(0,(now-begin)/duration)),e=1-Math.pow(1-t,3);
      el.textContent=String(Math.round(from+(to-from)*e));
      if(t<1)requestAnimationFrame(step);else el.textContent=el.dataset.final;
    };
    requestAnimationFrame(step);
  }
  function scaleIn(el,delay=0,{origin='center'}={}){
    if(!el)return null;
    el.style.transformOrigin=origin;
    return A(el,[{opacity:0,transform:'scale(.3)'},{opacity:1,transform:'scale(1.08)',offset:.7},{opacity:1,transform:'none'}],{duration:480,delay,easing:EASE.out});
  }

  // Text: lines rise from behind a mask.
  function splitLines(el){
    if(!el)return [];
    if(el.dataset.moLines)return $$(el,':scope > .mo-line > .mo-line-i');
    const groups=[[]];
    for(const node of Array.from(el.childNodes)){
      if(node.nodeName==='BR'){groups.push([]);continue;}
      groups.at(-1).push(node);
    }
    el.textContent='';
    const inners=groups.filter(g=>g.some(n=>n.nodeType!==3||n.textContent.trim())).map(group=>{
      const line=doc().createElement('span'),inner=doc().createElement('span');
      line.className='mo-line';inner.className='mo-line-i';
      inner.append(...group);line.append(inner);el.append(line);
      return inner;
    });
    el.dataset.moLines='1';
    return inners;
  }
  function rise(el,delay=0,{stagger=90,duration=860}={}){
    splitLines(el).forEach((line,i)=>A(line,[{transform:'translateY(112%)'},{transform:'none'}],{duration,delay:delay+i*stagger,easing:EASE.expo}));
  }
  // Typing keeps the full text in data-typed, so a cancelled session can restore it at once.
  function typeText(el,{delay=0,speed=24}={}){
    if(!el)return delay;
    const text=el.textContent,node=doc().createTextNode(''),mark=doc().createElement('span');
    el.dataset.typed=text;el.textContent='';el.append(node);mark.className='mo-caret';el.append(mark);
    let t=delay;
    Array.from(text).forEach((ch,i,all)=>{t+=speed*(ch===' '?1.4:1);later(t,()=>{node.textContent=all.slice(0,i+1).join('');});});
    later(t+900,()=>{mark.remove();delete el.dataset.typed;});
    return t;
  }
  function restoreTyped(root){
    $$(root,'[data-typed]').forEach(el=>{el.textContent=el.dataset.typed;delete el.dataset.typed;});
  }
  function shake(el,{amount=12,duration=300}={}){
    const a=amount;
    return A(el,[{translate:'0 0'},{translate:-a+'px '+a*.45+'px'},{translate:a*.75+'px '+(-a*.6)+'px'},{translate:-a*.45+'px '+a*.3+'px'},{translate:a*.2+'px 0'},{translate:'0 0'}],{duration,easing:'linear',fill:'none'});
  }
  // Slide coordinates (1920 × 1080), whatever the window's scale.
  function box(el,article){
    const a=article.getBoundingClientRect(),r=el.getBoundingClientRect(),k=a.width/1920||1;
    const x=(r.left-a.left)/k,y=(r.top-a.top)/k,w=r.width/k,h=r.height/k;
    return {x,y,w,h,cx:x+w/2,cy:y+h/2};
  }
  const NS='http://www.w3.org/2000/svg';
  function cursorClick(ctx,target,{delay=0,onClick}={}){
    if(!target)return;
    const a=ctx.article,t=box(target,a),pointer=doc().createElementNS(NS,'svg');
    pointer.setAttribute('class','mo-cursor');pointer.setAttribute('viewBox','0 0 30 44');pointer.setAttribute('aria-hidden','true');
    const path=doc().createElementNS(NS,'path');
    path.setAttribute('d','M2 2L2 34L10 27L16 41L22 38L16 25L27 25Z');path.setAttribute('fill','#fff');path.setAttribute('stroke','#111');path.setAttribute('stroke-width','2');path.setAttribute('stroke-linejoin','round');
    pointer.append(path);a.append(pointer);
    const sx=t.cx+260,sy=t.cy+220,ex=t.cx-4,ey=t.cy-4;
    A(pointer,[{transform:'translate('+sx+'px,'+sy+'px)',opacity:0},{opacity:1,offset:.15},{transform:'translate('+ex+'px,'+ey+'px)',opacity:1}],{duration:620,delay,easing:EASE.inOut,fill:'both'});
    A(path,[{transform:'scale(1)'},{transform:'scale(.8)'},{transform:'scale(1)'}],{duration:200,delay:delay+620,fill:'none'});
    later(delay+640,()=>{A(target,[{filter:'brightness(1)'},{filter:'brightness(1.25)'},{filter:'brightness(1)'}],{duration:300,fill:'none'});onClick?.();});
    A(pointer,[{opacity:1},{opacity:0}],{duration:300,delay:delay+1300,fill:'forwards'});
    later(delay+1650,()=>pointer.remove());
    return delay+640;
  }
  // A step already shows its final state. For its animated moment, keep the outgoing elements on screen and the
  // incoming ones hidden until go(); a newer step or slide finishes these holds at once (settleRunning).
  function deferSwap(ctx,step,selector){
    const a=ctx.article,olds=$$(a,'[data-until="'+step+'"]').filter(el=>el.matches(selector)),news=$$(a,'[data-reveal="'+step+'"]').filter(el=>el.matches(selector));
    const shown=el=>({visibility:'visible',opacity:1,transform:'none',...(el.matches('.net-row,.net-empty,.net-legend')?{display:el.matches('.net-row')?'grid':'block'}:{})});
    const runs=[...olds.map(el=>A(el,[shown(el),shown(el)],{duration:60000,fill:'none',easing:'linear'})),
      ...news.map(el=>A(el,[{opacity:0},{opacity:0}],{duration:60000,fill:'none',easing:'linear'}))];
    let done=false;
    return ()=>{
      if(done)return;done=true;
      runs.forEach(run=>run?.cancel());
      news.forEach((el,i)=>el.matches('.net-row,.net-legend')?netRowIn(el,i*120):fadeIn(el,0,280));
    };
  }

  // Shared vocabulary for content slides.
  const CHROME='.slide-heading,.slide-footer,.deck-progress,.mo-cursor,.net-strip';
  // Lane effects are timed to the packets by their scene, never brought in as blocks.
  const FX='.lane-lit,.lane-cut,.lane-block,.lane-tag';
  function headingIn(article,delay=60){
    const h1=$(article,'.slide-heading h1');
    if(h1)rise(h1,delay);
  }
  function footerIn(article){fadeIn($(article,'.slide-footer'),500,600);}
  function blocks(root){
    return Array.from(root.children).filter(el=>!el.matches(CHROME)&&!el.matches(FX)&&!el.matches('[data-reveal]:not(.is-visible)')&&!el.classList.contains('is-gone'));
  }
  function netIn(article,delay=200){
    const strip=$(article,'.net-strip');
    if(!strip)return;
    A(strip,[{opacity:0,transform:'translateY(-14px)'},{opacity:1,transform:'none'}],{duration:620,delay,easing:EASE.expo});
  }
  function netRowIn(row,at){
    if(!row)return;
    A(row,[{opacity:0,transform:'translateX(18px)',backgroundColor:'#8fafff30'},{opacity:1,transform:'none',backgroundColor:'#8fafff30',offset:.4},{opacity:1,transform:'none'}],{duration:1100,delay:at,easing:EASE.out});
  }
  function defaultEnter(ctx){
    const a=ctx.article;
    headingIn(a);
    blocks(a).forEach((el,i)=>{
      if(el.matches('.node'))pop(el,260+i*80);
      else if(el.matches('.lane-line'))A(el,[{transform:'scaleX(0)'},{transform:'none'}],{duration:700,delay:260+i*80,easing:EASE.expo});
      else fadeUp(el,240+i*90);
    });
    netIn(a);
    footerIn(a);
  }
  function defaultReveal(ctx,el,delay=0){
    const targets=getComputedStyle(el).display==='contents'?Array.from(el.children):[el];
    targets.forEach((t,i)=>{
      if(t.matches('.net-row,.net-legend'))netRowIn(t,delay+i*80);
      else fadeUp(t,delay+i*80,{distance:22,duration:600});
    });
  }
  const node=(ctx,name)=>$(ctx.article,'[data-node="'+name+'"]');
  function hit(ctx,name,color){
    const el=node(ctx,name);
    if(el){el.classList.remove('is-hit');void el.offsetWidth;el.classList.add('is-hit');}
    field()?.ring(name,color||C().blue);
  }
  // A request that bounces off a node: out in white, back in the outcome's colour.
  function roundTrip(ctx,{from='browser',to='route',back=C().mock,delay=0,speed=1100,onHit,onBack}={}){
    return field()?.packet({path:[from,to,from],colors:[C().request,back],speed,delay,
      onLeg:leg=>{if(leg===0){hit(ctx,to,back);onHit?.();}else onBack?.();}});
  }
  // A step's own elements come in at once; its Network rows wait until the response reaches the browser at `until`.
  function stepIn(els,until){
    const rows=els.filter(el=>el?.matches('.net-row'));
    els.forEach(el=>rows.includes(el)?A(el,[{opacity:0},{opacity:0}],{duration:until,fill:'backwards'}):fadeUp(el,0,{distance:14}));
    return ()=>rows.forEach(el=>netRowIn(el,0));
  }

  // Lane effects (slides.js lit / cut / block). The step has already set their state; these time it to the packets.
  const vertical=el=>el.classList.contains('vertical');
  function sweep(el,delay,duration,easing=EASE.out){
    return A(el,[{transform:vertical(el)?'scaleY(0)':'scaleX(0)'},{transform:'none'}],{duration,delay,easing});
  }
  // A lit lane fills exactly while a packet that leaves node `from` at `start` ms, at `speed` px/s, crosses it.
  function light(lane,from,start,speed){
    const v=vertical(lane),gap=v?lane.offsetTop-from.offsetTop:lane.offsetLeft-from.offsetLeft;
    return sweep(lane,start+gap/speed*1000,(v?lane.offsetHeight:lane.offsetWidth)/speed*1000,'linear');
  }
  // An effect the step switched off stays on screen until `at`, then goes.
  function leave(el,at,{shrink=false}={}){
    return A(el,[{visibility:'visible',opacity:1,transform:'none'},{visibility:'visible',opacity:0,transform:shrink?'scale(.4)':'none'}],{duration:shrink?260:220,delay:at,easing:'linear'});
  }
  // A node keeps the look of its state `from` until `at`, then fades to the look of its current state.
  function restyle(el,from,at){
    const now=el?.dataset.state;
    if(now==null)return null;
    const look=()=>{const cs=getComputedStyle(el);return {borderColor:cs.borderColor,color:cs.color};};
    const after=look();el.dataset.state=from;const before=look();el.dataset.state=now;
    return A(el,[before,after],{duration:500,delay:at});
  }
  // The request answered at a node: green rings and sparks, and the node lights up for a moment.
  function answer(ctx,name,{strong=true}={}){
    const el=node(ctx,name);
    (strong?[0,.12,.24]:[0,.12]).forEach((d,i)=>field()?.ring(name,C().mock,{radius:80+i*45,width:5-i,delay:d}));
    field()?.burst(name,C().mock,{n:strong?24:12,reach:strong?150:100});
    A(el,[{transform:'translate(-50%,-50%)'},{transform:'translate(-50%,-50%) scale(1.12)',offset:.3},{transform:'translate(-50%,-50%)'}],{duration:560,fill:'none'});
    A(el,[{borderColor:'#34d399',boxShadow:'0 0 0 0 #34d39900'},{borderColor:'#34d399',boxShadow:'0 0 0 16px #34d39944',offset:.3},{boxShadow:'0 0 0 30px #34d39900'}],{duration:800,fill:'none'});
  }
  // The lane cut when the request is answered at `at`: red dashes run off, the ✕ pops, the node behind dims.
  function cutOff(lane,block,target,at){
    sweep(lane,at+40,420);
    scaleIn(block,at+200);
    later(at+200,()=>{field()?.ring(block.dataset.node,C().error,{radius:70,width:4});field()?.burst(block.dataset.node,C().error,{n:14,reach:80});});
    restyle(target,'',at+300);
  }
  // A lane that stays cut: its ✕ pulses red when the next request is answered.
  function pulse(block){
    field()?.ring(block.dataset.node,C().error,{radius:52,width:3});
    A(block,[{transform:'none'},{transform:'scale(1.25)',offset:.3},{transform:'none'}],{duration:560,fill:'none'});
  }
  // A request lane: browser → middle node `mid` (page.route() or the HAR recorder) → backend, plus the handler below on
  // the intercept slide. Nodes, effects and the time (ms) a packet needs for each leg.
  function routeLane(ctx,mid='route'){
    const a=ctx.article,speed=900,ms=px=>px/speed*1000,[nb,nr,na,nl]=['browser',mid,'api','lower'].map(n=>node(ctx,n));
    return {nb,nr,na,nl,speed,ms,leg:ms(nr.offsetLeft-nb.offsetLeft),right:ms(na.offsetLeft-nr.offsetLeft),down:nl?ms(nl.offsetTop-nr.offsetTop):0,
      litA:$(a,'.lane-lit.lane-a'),litB:$(a,'.lane-lit.lane-b'),cutB:$(a,'.lane-cut.lane-b'),litDown:$(a,'.lane-lit.lane-down'),cutDown:$(a,'.lane-cut.lane-down'),
      blockB:$(a,'.block-b'),blockDown:$(a,'.block-down'),mockTag:$(a,'.lane-tag.mock')};
  }
  // The tag of who answered rises from its node at that moment.
  const tagIn=(el,at)=>scaleIn(el,at,{origin:'bottom'});

  // Per-step dust settings (e.g. the incident's tint), applied at once when not animating.
  function fieldAt(slide,step){
    const spec={...(slide.field||{})};
    for(const [k,v] of Object.entries(slide.fieldSteps||{}))if(Number(k)<=step)Object.assign(spec,v);
    return spec;
  }
  function applyField(slide,step){
    const spec=fieldAt(slide,step);
    field()?.tint(spec.tint||'#ffffff');
  }

  // Scenes. Anything not listed uses defaultEnter / defaultReveal.
  const SCENES={
    okladka:{
      enter(ctx){
        const a=ctx.article,kicker=$(a,'.cover-kicker'),title=$(a,'.cover-title');
        fadeUp(kicker,120,{distance:16,duration:700});
        rise(title,260,{stagger:130,duration:1100});
        const [nb,nr,na]=['browser','route','api'].map(n=>node(ctx,n));
        [nb,nr,na].forEach((el,i)=>pop(el,1250+i*140));
        $$(a,'.lane-line').forEach((el,i)=>A(el,[{transform:'scaleX(0)'},{transform:'none'}],{duration:700,delay:1350+i*160,easing:EASE.expo}));
        fadeIn($(a,'.cover-wordmark'),1650,900);
        netIn(a,1900);
        // The request lights its path green on the way to page.route(); once it is answered the lane to the backend is
        // cut in red. Lanes, ✕ and Backend run on the clock, so a dropped packet still ends correct.
        const block=$(a,'.lane-block'),START=2250,SPEED=720,LOOP=4200,leg=(nr.offsetLeft-nb.offsetLeft)/SPEED*1000;
        const rowIn=stepIn([$(a,'.net-row')],START+2*leg);
        light($(a,'.lane-lit'),nb,START,SPEED);
        cutOff($(a,'.lane-cut'),block,na,START+leg);
        const send=first=>field()?.packet({path:['browser','route','browser'],colors:[C().request,C().mock],speed:SPEED,size:1.35,onLeg:l=>{
          if(l===0){answer(ctx,'route',{strong:first});if(!first)later(140,()=>pulse(block));}
          else{field()?.ring('browser',C().mock,{radius:60});if(first)rowIn();}
        }});
        const cycle=n=>{send(n===0);later(LOOP,()=>cycle(n+1));};
        later(START,()=>cycle(0));
        footerIn(a);
      }
    },
    przechwycenie:{
      // One request per step, as on the cover: its path lights green as it travels and, once it is answered, the lanes it
      // never takes are cut in red. A lane that keeps its state from the step before stays as it is.
      enter(ctx){
        defaultEnter(ctx);
        const L=routeLane(ctx),START=1000,rowIn=stepIn([$(ctx.article,'.net-row')],START+2*(L.leg+L.right));
        light(L.litA,L.nb,START,L.speed);
        light(L.litB,L.nr,START+L.leg,L.speed);
        later(START,()=>field()?.packet({path:['browser','route','api','route','browser'],colors:[C().request,C().request,C().blue,C().blue],speed:L.speed,size:1.35,onLeg:leg=>{
          if(leg===1)hit(ctx,'api',C().blue);
          if(leg===3){field()?.ring('browser',C().blue,{radius:60});rowIn();}
        }}));
      },
      reveal:{
        // fulfill(): page.route() answers, the way to the backend is cut.
        1:(ctx,els)=>{
          const L=routeLane(ctx),rowIn=stepIn(els,2*L.leg);
          leave(L.litB,L.leg);
          cutOff(L.cutB,L.blockB,L.na,L.leg);
          tagIn(L.mockTag,L.leg+150);
          field()?.packet({path:['browser','route','browser'],colors:[C().request,C().mock],speed:L.speed,size:1.35,onLeg:leg=>{
            if(leg===0)answer(ctx,'route');
            else{field()?.ring('browser',C().mock,{radius:60});rowIn();}
          }});
        },
        // fallback(): the handler answers; the backend stays cut.
        2:(ctx,els)=>{
          const L=routeLane(ctx),rowIn=stepIn(els,2*(L.leg+L.down));
          light(L.litDown,L.nr,L.leg,L.speed);
          field()?.packet({path:['browser','route','lower','route','browser'],colors:[C().request,'#9ca3af',C().mock,C().mock],speed:L.speed,size:1.35,onLeg:leg=>{
            if(leg===0)hit(ctx,'route','#9ca3af');
            if(leg===1){
              answer(ctx,'lower',{strong:false});later(140,()=>pulse(L.blockB));
              L.mockTag.style.transformOrigin='bottom';
              A(L.mockTag,[{transform:'none'},{transform:'scale(1.12)',offset:.3},{transform:'none'}],{duration:500,fill:'none'});
            }
            if(leg===3){field()?.ring('browser',C().mock,{radius:60});rowIn();}
          }});
        },
        // continue(): the way to the backend opens again as the request passes; the handler is cut instead.
        3:(ctx,els)=>{
          const L=routeLane(ctx),rowIn=stepIn(els,2*(L.leg+L.right)),from=L.nr.offsetLeft;
          light(L.litB,L.nr,L.leg,L.speed);
          leave(L.cutB,L.leg+L.ms(L.litB.offsetLeft+L.litB.offsetWidth-from));
          leave(L.blockB,L.leg+L.ms(L.blockB.offsetLeft+L.blockB.offsetWidth/2-from),{shrink:true});
          restyle(L.na,'cut',L.leg+L.right);
          cutOff(L.cutDown,L.blockDown,L.nl,L.leg);
          leave(L.mockTag,L.leg);
          field()?.packet({path:['browser','route','api','route','browser'],colors:[C().request,C().request,C().blue,C().blue],speed:L.speed,size:1.35,onLeg:leg=>{
            if(leg===0)hit(ctx,'route','#9ca3af');
            if(leg===1){hit(ctx,'api',C().blue);field()?.burst('api',C().blue,{n:12,reach:90});}
            if(leg===3){field()?.ring('browser',C().blue,{radius:60});rowIn();}
          }});
        }
      }
    },
    har:{
      // As on page.route(): the recorded request lights its path green. In the first recording a mock answered, so the
      // lane to the backend is cut.
      enter(ctx){
        defaultEnter(ctx);
        const L=routeLane(ctx,'rec'),START=900;
        light(L.litA,L.nb,START,L.speed);
        light(L.litB,L.nr,START+L.leg,L.speed);
        later(START,()=>field()?.packet({path:['browser','rec','api','rec','browser'],colors:[C().request,C().request,C().blue,C().blue],speed:L.speed,size:1.35,onLeg:leg=>{
          if(leg===0||leg===2)field()?.ring('rec',C().error,{radius:50});
          if(leg===1)hit(ctx,'api',C().blue);
          if(leg===3)field()?.ring('browser',C().blue,{radius:60});
        }}));
      },
      reveal:{1:(ctx,els)=>{
        els.forEach(el=>defaultReveal(ctx,el));
        const L=routeLane(ctx,'rec');
        leave(L.litB,L.leg);
        cutOff(L.cutB,L.blockB,L.na,L.leg);
        field()?.packet({path:['browser','rec','browser'],colors:[C().request,C().mock],speed:L.speed,size:1.35,onLeg:leg=>{
          if(!leg)answer(ctx,'rec',{strong:false});
          else field()?.ring('browser',C().mock,{radius:60});
        }});
      }}
    },
    pociag:{
      enter(ctx){
        defaultEnter(ctx);
        const atts=$$(ctx.article,'.att'),hides=atts.map(el=>A(el,[{opacity:0},{opacity:0}],{duration:60000,fill:'none'}));
        const show=i=>{hides[i]?.cancel();scaleIn(atts[i]);};
        [0,1,2].forEach(i=>later(900+i*800,()=>{
          if(i<2)field()?.packet({path:['browser','route'],colors:[C().request],speed:1300,end:'die',onLeg:()=>{field()?.ring('route',C().fail,{radius:44});show(i);}});
          else field()?.packet({path:['browser','route','browser'],colors:[C().request,C().mock],speed:1300,onLeg:leg=>{if(!leg){hit(ctx,'route',C().mock);show(2);}}});
        }));
      }
    },
    lifo:{
      reveal:{
        1:(ctx,els)=>{
          els.forEach(el=>defaultReveal(ctx,el));
          const id=field()?.packet({path:['browser',{node:'gate',side:'top'}],colors:[C().request],speed:900,hold:true,onLeg:()=>hit(ctx,'gate',C().guard)});
          later(1800,()=>field()?.release(id,{path:[{node:'cart',side:'top'},{node:'cart',side:'top'},'browser'],colors:[C().request,C().mock,C().mock],onLeg:leg=>{if(leg===0)hit(ctx,'cart',C().mock);}}));
        },
        2:(ctx,els)=>{
          els.forEach(el=>defaultReveal(ctx,el));
          later(500,()=>field()?.packet({path:['browser',{node:'cart2',side:'top'},'browser'],colors:[C().request,C().mock],speed:900,onLeg:leg=>{if(!leg)hit(ctx,'cart2',C().mock);}}));
        }
      }
    },
    sharding:{
      // Tests keep flowing through the four shards into one report while the slide is on screen.
      enter(ctx){
        defaultEnter(ctx);
        const run=()=>{
          [1,2,3,4].forEach(i=>field()?.packet({path:['qg',{node:'shard-'+i,side:'left'},{node:'shard-'+i,side:'right'},'merge','report'],colors:[C().request,C().blue,C().mock,C().mock],speed:1100,delay:i*140,
            onLeg:leg=>{if(leg===3&&i===4)field()?.ring('report',C().mock,{radius:60});}}));
          later(4200,run);
        };
        later(900,run);
      }
    },
    warstwy:{
      reveal:{
        4:(ctx,els)=>{
          els.forEach(el=>defaultReveal(ctx,el));
          const layers=[0,1,2,3].map(i=>({node:'layer-'+i,side:'right',dx:40}));
          field()?.packet({path:[{node:'layer-0',side:'right',dx:40,dy:-60},...layers],colors:[C().request,C().request,C().request,C().guard],speed:700,onLeg:leg=>{
            if(leg===3){[0,140].forEach((d,i)=>field()?.ring({node:'layer-3',side:'right',dx:40},C().guard,{radius:70+i*40,delay:d/1000}));field()?.burst({node:'layer-3',side:'right',dx:40},C().guard,{n:16,reach:100});}
          }});
        }
      }
    },
    quiz:{enter(ctx){defaultEnter(ctx);$$(ctx.article,'.qdot').forEach((d,i)=>scaleIn(d,200+i*14));}},
    'faker-dane':{
      enter(ctx){
        defaultEnter(ctx);
        const pools={description:["'Ergonomic Steel Chair…'","'Handcrafted Cotton Ball…'","'Sleek Bronze Lamp…'","'Rustic Granite Mouse…'"],stockQuantity:['137','12','188','0','64'],category:["'Gaming'","'Books'","'Audio'","'Home & Kitchen'","'Wearables'"]};
        let n=0;const tick=()=>{n++;for(const [k,list] of Object.entries(pools)){const v=$(ctx.article,'[data-field="'+k+'"]');if(v){v.textContent=list[n%list.length];A(v,[{opacity:.2},{opacity:1}],{duration:300,fill:'none'});}}later(1100,tick);};
        later(1200,tick);
      }
    },
    'siec-500-abort':{
      // As on page.route(): the mock answers there, the way to it lights green and the lane to the backend is cut.
      enter(ctx){
        defaultEnter(ctx);
        const L=routeLane(ctx),START=900,rowIn=stepIn([$(ctx.article,'.net-row')],START+2*L.leg);
        light(L.litA,L.nb,START,L.speed);
        cutOff(L.cutB,L.blockB,L.na,START+L.leg);
        later(START,()=>field()?.packet({path:['browser','route','browser'],colors:[C().request,C().mock],speed:L.speed,size:1.35,onLeg:leg=>{
          if(leg===0)answer(ctx,'route');
          else rowIn();
        }}));
      },
      reveal:{
        1:(ctx,els)=>attempts(ctx,els,{status:'500',color:C().error,abort:false}),
        2:(ctx,els)=>attempts(ctx,els,{status:'failed',color:C().fail,abort:true})
      }
    },
    'koszyk-kod':{
      reveal:{
        1:(ctx)=>handlerStep(ctx,1,{from:{node:'post',side:'right'},to:{node:'items',side:'left'},arrive:'.chip'}),
        2:(ctx)=>handlerStep(ctx,2,{from:{node:'get',side:'right'},to:{node:'items',side:'left'},back:'.resp'}),
        3:(ctx)=>handlerStep(ctx,3,{from:{node:'delete',side:'left'},to:{node:'items',side:'right'},arrive:'.chip,.hcard-get .resp',back:'.hcard-delete .resp'})
      }
    },
    'koszyk-stan':{
      reveal:{
        1:(ctx,els)=>{
          const screen=deferSwap(ctx,1,'.shot'),note=deferSwap(ctx,1,'.local-note');
          const at=cursorClick(ctx,$(ctx.article,'[data-click="plus"]'),{delay:80});
          later(at,()=>{screen();note();});
        },
        2:(ctx)=>request(ctx,2,{from:'add',to:'add'}),
        3:(ctx)=>request(ctx,3,{from:'cart',to:'view'}),
        4:(ctx)=>request(ctx,4,{from:'clear',to:'view'})
      }
    },
    incydent:{
      enter(ctx){
        defaultEnter(ctx);
        const prompt=$(ctx.article,'.term-prompt .typed');
        typeText(prompt,{delay:700,speed:16});
      },
      reveal:{
        1:(ctx,els)=>{
          const [call,out]=els;
          fadeUp(call,60,{distance:10});
          if(out){A(out,[{opacity:0},{opacity:0}],{duration:900,fill:'backwards'});later(900,()=>{fadeUp(out,0,{distance:6});});}
        },
        2:(ctx,els)=>{
          const a=ctx.article,route=node(ctx,'route');
          els.forEach(el=>A(el,[{opacity:0},{opacity:0}],{duration:1500,fill:'backwards'}));
          field()?.packet({path:['browser','route','api'],colors:[C().request,C().real],speed:820,
            onLeg:leg=>{
              if(leg===0){field()?.ring('route',C().error,{radius:60});A(route,[{transform:'translate(-50%,-50%)'},{transform:'translate(-50%,-50%) translateX(-6px)'},{transform:'translate(-50%,-50%) translateX(6px)'},{transform:'translate(-50%,-50%)'}],{duration:240,fill:'none'});}
              else{
                shake(a,{amount:14,duration:340});
                field()?.burst('api',C().error,{n:22,reach:150});
                field()?.tint('#ff5c7c');
                els.forEach((el,i)=>el.matches('.net-row')?netRowIn(el,i*120):fadeUp(el,150+i*120,{distance:16}));
              }
            }});
        }
      }
    },
    'guard-zakres':{
      reveal:{
        1:(ctx,els)=>{
          els.forEach(el=>A(el,[{opacity:0},{opacity:0}],{duration:1200,fill:'backwards'}));
          roundTrip(ctx,{to:'spec',back:C().mock,onBack:()=>els.forEach((el,i)=>el.matches('.net-row')?netRowIn(el,0):fadeUp(el,i*90))});
        },
        2:(ctx,els)=>{
          els.forEach(el=>A(el,[{opacity:0},{opacity:0}],{duration:2200,fill:'backwards'}));
          field()?.packet({path:['browser','spec','guard','browser'],colors:[C().request,C().request,C().guard],speed:900,
            onLeg:leg=>{
              if(leg===0)hit(ctx,'spec','#9ca3af');
              if(leg===1){
                const g=node(ctx,'guard');
                // The one stop of a write: rings, sparks and the guard lighting up.
                [0,140,280].forEach((d,i)=>field()?.ring('guard',C().guard,{radius:90+i*40,width:5-i,delay:d/1000}));
                field()?.burst('guard',C().guard,{n:20,reach:120});
                A(g,[{boxShadow:'0 0 0 0 #f59e0b00'},{boxShadow:'0 0 0 18px #f59e0b55',offset:.35},{boxShadow:'0 0 0 34px #f59e0b00'}],{duration:900,fill:'none'});
                els.forEach((el,i)=>el.matches('.net-row,.net-legend')?netRowIn(el,i*140):fadeUp(el,200+i*120));
              }
            }});
        },
        3:(ctx,els)=>scoped(ctx,els,{label:'continue()',path:['browser','spec',{node:'stack',side:'right',dx:60,dy:150},'api']}),
        4:(ctx,els)=>scoped(ctx,els,{label:'POST /cart/items',path:['browser',{node:'stack',side:'right',dx:40,dy:-150},{node:'stack',side:'right',dx:90,dy:230},'api'],skipSpec:true})
      }
    }
  };
  // A handler card appears, sends its request into the closure and gets the new state back.
  function handlerStep(ctx,step,{from,to,arrive,back}){
    fadeUp($(ctx.article,'[data-reveal="'+step+'"].hcard-wrap'),0,{distance:20});
    const onArrive=arrive?deferSwap(ctx,step,arrive):null,onBack=back?deferSwap(ctx,step,back):null;
    later(450,()=>field()?.packet({path:[from,to,from],colors:[C().request,C().mock],speed:900,
      onLeg:leg=>{
        if(leg===0){field()?.ring(to,C().mock,{radius:60});onArrive?.();}
        else onBack?.();
      }}));
  }
  // One scene leaves to the left while the next one arrives from the right.
  function sceneSwap(ctx,step,els){
    $$(ctx.article,'[data-until="'+step+'"]').filter(el=>el.matches('.hook-scene,.hook-cap')).forEach(el=>
      A(el,[{visibility:'visible',opacity:1,transform:'none'},{visibility:'visible',opacity:0,transform:'translateX(-120px) scale(.96)'}],{duration:520,easing:EASE.accel,fill:'none'}));
    els.forEach((el,i)=>{
      if(el.matches('.net-row'))netRowIn(el,300);
      else A(el,[{opacity:0,transform:'translateX(140px) scale(.97)'},{opacity:1,transform:'none'}],{duration:760,delay:260+i*60,easing:EASE.expo});
    });
  }
  // A click in the real app sends a request to the stateful mock: the memory changes when the request arrives,
  // the screen and the Network row when the response comes back.
  function request(ctx,step,{from,to}){
    const memory=deferSwap(ctx,step,'.mem-state'),screen=deferSwap(ctx,step,'.shot,.app-url>span'),net=deferSwap(ctx,step,'.net-row,.net-empty');
    const at=cursorClick(ctx,$(ctx.article,'[data-click="'+from+'"]'),{delay:80});
    later(at,()=>field()?.packet({path:[from,{node:'route',side:'left'},to],colors:[C().request,C().mock],speed:1150,
      onLeg:leg=>{
        if(leg===0){field()?.ring({node:'route',side:'left'},C().mock);memory();}
        else{screen();net();field()?.ring(to,C().mock,{radius:46});}
      }}));
  }
  // Four attempts, then the error view: the same screen for 500 and abort, different evidence for the test.
  function attempts(ctx,els,{color,abort}){
    const a=ctx.article,loading=$(a,'.shot-temp'),row=els.find(el=>el.matches('.net-row')),cards=els.filter(el=>!el.matches('.net-row,.shot'));
    // No attempt gets past page.route(): the ✕ on the lane to the backend pulses with each one.
    const block=$(a,'.lane-block'),blocked=()=>block&&pulse(block);
    A(loading,[{opacity:1},{opacity:1,offset:.9},{opacity:0}],{duration:2800,fill:'none',easing:'linear'});
    const counter=row?.querySelector('.net-count');
    if(row)netRowIn(row,560);
    if(counter){counter.dataset.final=counter.dataset.final||counter.textContent;counter.textContent='×1';}
    cards.forEach(el=>A(el,[{opacity:0},{opacity:0}],{duration:2600,fill:'backwards'}));
    for(let i=0;i<4;i++){
      later(i*560,()=>{
        if(counter)counter.textContent='×'+(i+1);
        if(abort)field()?.packet({path:['browser','route'],colors:[C().request],speed:1200,end:'die',onLeg:()=>{field()?.ring('route',C().fail,{radius:40});blocked();}});
        else roundTrip(ctx,{back:color,speed:1300,onHit:blocked});
      });
    }
    later(2600,()=>cards.forEach((el,i)=>fadeUp(el,i*100)));
  }
  // Requests the guard never sees: continue() from a handler above it, or an endpoint outside its list.
  function scoped(ctx,els,{label,path,skipSpec=false}){
    els.forEach(el=>A(el,[{opacity:0},{opacity:0}],{duration:1900,fill:'backwards'}));
    field()?.packet({path,colors:[C().request,C().request,C().real,C().real],speed:900,
      onLeg:leg=>{
        if(leg===0&&!skipSpec)hit(ctx,'spec','#9ca3af');
        if(leg===path.length-2){
          field()?.burst('api',C().real,{n:12,reach:90});
          els.forEach((el,i)=>el.matches('.net-row,.net-legend')?netRowIn(el,i*140):fadeUp(el,120+i*120));
        }
      }});
  }

  // Scenes shared by a layout.
  const LAYOUTS={
    // One screen per step, then the punch line.
    hook:{
      reveal:{
        1:(ctx,els)=>sceneSwap(ctx,1,els),
        2:(ctx,els)=>sceneSwap(ctx,2,els),
        3:(ctx,els)=>els.forEach(el=>fadeUp(el,0,{distance:20,duration:700}))
      }
    },
    chapter:{enter(ctx){
      const a=ctx.article;
      fadeUp($(a,'.ch-num'),100,{distance:20,duration:800});
      rise($(a,'.ch-title'),260,{stagger:120,duration:1000});
      fadeUp($(a,'.ch-sub'),700);
      $$(a,'.ch-lessons .chip-s').forEach((c,i)=>fadeUp(c,900+i*80,{distance:12}));
      fadeIn($(a,'.cover-wordmark'),1100,800);footerIn(a);
    }},
    stats:{enter(ctx){
      defaultEnter(ctx);
      $$(ctx.article,'.bar').forEach((b,i)=>A(b,[{transform:'scaleY(0)'},{transform:'none'}],{duration:900,delay:300+i*110,easing:EASE.expo}));
      $$(ctx.article,'.bar-value').forEach((v,i)=>countUp(v,Number(v.dataset.count),{delay:300+i*110,duration:900}));
    }},
    statement:{enter(ctx){const st=$(ctx.article,'.statement');rise(st,120,{stagger:140,duration:1000});fadeIn($(ctx.article,'.cover-wordmark'),900,800);footerIn(ctx.article);}},
    quote:{enter(ctx){fadeUp($(ctx.article,'.quote'),150,{distance:30,duration:900});footerIn(ctx.article);}},
    final:{enter(ctx){fadeUp($(ctx.article,'.quote'),150,{distance:30,duration:1000});fadeIn($(ctx.article,'.cover-wordmark'),900,900);footerIn(ctx.article);}},
    about:{enter(ctx){
      const a=ctx.article;
      fadeUp($(a,'.about-copy'),120,{distance:20});
      A($(a,'.about-portrait img'),[{opacity:0,transform:'translateX(-50%) translateY(40px)'},{opacity:1,transform:'translateX(-50%)'}],{duration:1000,delay:300,easing:EASE.expo});
      scaleIn($(a,'.about-halo'),400);fadeUp($(a,'.about-logos'),600);footerIn(a);
    }},
    skills:{enter(ctx){defaultEnter(ctx);$$(ctx.article,'.skill i').forEach((b,i)=>A(b,[{transform:'scaleX(0)'},{transform:'none'}],{duration:800,delay:300+i*90,easing:EASE.expo}));}},
    loop:{}
  };
  function transitionFor(prev,next){
    if(!prev||!next||prev.id===next.id)return {type:'none'};
    return {type:prev.chapter===next.chapter?'morph':'cut'};
  }
  function enter(slide,article,{play=false,source='jump',previous=null,index=0}={}){
    stop();
    const ctx={slide,article,index,source,play,step:Number(article.dataset.revealIndex)||0};
    current=ctx;
    applyField(slide,ctx.step);
    const scene=SCENES[slide.id]||LAYOUTS[slide.layout]||{};
    if(!play)return;
    if(transitionFor(previous&&global.MOCK_DECK?.slides[Number(previous.dataset.slideIndex)],slide).type==='cut')fadeIn(article,0,380);
    (scene.enter||defaultEnter)(ctx);
  }
  function reveal(slide,article,step,previousStep){
    const ctx=current;
    if(!ctx||ctx.article!==article||ctx.slide.id!==slide.id||step===previousStep)return;
    stopStep(ctx);
    ctx.step=step;
    const reduce=doc().documentElement.dataset.motion==='reduce'||doc().body.classList.contains('editing-text');
    if(step<previousStep||reduce){applyField(slide,step);return;}
    const scene=SCENES[slide.id]||LAYOUTS[slide.layout]||{};
    for(let s=previousStep+1;s<=step;s++){
      const els=$$(article,'[data-reveal="'+s+'"]');
      if(scene.reveal?.[s])scene.reveal[s](ctx,els);
      else{els.forEach(el=>defaultReveal(ctx,el));applyField(slide,s);}
    }
  }
  function settle(){}
  function useViewTransition(previous,next,source){
    const root=doc().documentElement;
    root.classList.remove('mo-vt');
    if(source!=='next'||!doc().startViewTransition||transitionFor(previous,next).type!=='morph')return false;
    root.classList.add('mo-vt');
    return true;
  }
  function endViewTransition(){doc().documentElement.classList.remove('mo-vt');}
  const pausedWhileHidden=new Set();
  function setHidden(hidden){
    if(hidden)doc().getAnimations().forEach(run=>{if(run.playState==='running'&&scripted(run)){run.pause();pausedWhileHidden.add(run);}});
    else{pausedWhileHidden.forEach(run=>{if(run.playState==='paused')run.play();});pausedWhileHidden.clear();}
  }
  global.DECK_MOTION={enter,reveal,stop,settle,useViewTransition,endViewTransition,setHidden,transitionFor,fieldAt};
})(typeof window==='undefined'?globalThis:window);
