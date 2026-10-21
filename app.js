(function(){
  const {slides}=window.MOCK_DECK;
  const {createNavigation,presentationKey}=window.DeckNavigation;
  const nav=createNavigation(slides);
  const stage=document.querySelector('#stage'),host=document.querySelector('#slideHost'),shell=document.querySelector('#stageShell');
  const previous=document.querySelector('#previous'),next=document.querySelector('#next');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const options=new URLSearchParams(location.search);
  let drawFrame=0,hudTimer=0;
  const editing=()=>Boolean(window.DECK_EDITOR?.isEditing());
  const reduced=()=>motion.matches||options.get('motion')==='off';
  const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const article=()=>host.firstElementChild;
  window.DECK_FIELD?.init(document.querySelector('#field'),document.querySelector('#packets'),{low:options.get('particles')==='low'});
  function fitStage(){
    const {width,height}=shell.getBoundingClientRect(),scale=Math.min(width/1920,height/1080);
    stage.style.transform='translate('+((width-1920*scale)/2)+'px,'+((height-1080*scale)/2)+'px) scale('+scale+')';
    window.DECK_FIELD?.resize(scale);
  }
  // A state map {"0":"products","2":"error"} resolves to the entry with the largest step not above the current one.
  function stateAt(map,step){
    let value=null,best=-1;
    for(const [k,v] of Object.entries(map)){const n=Number(k);if(n<=step&&n>best){best=n;value=v;}}
    return value;
  }
  function focusLines(win,spec){
    const lines=win.querySelectorAll('.code-line'),wanted=new Set();
    if(spec&&spec!=='all')for(const part of String(spec).split(',')){
      const [a,b]=part.split('-').map(Number);
      for(let i=a;i<=(b||a);i++)wanted.add(i);
    }
    win.classList.toggle('has-focus',wanted.size>0);
    lines.forEach((line,i)=>line.classList.toggle('is-focus',wanted.has(i+1)));
  }
  function syncReveals(draw=true){
    const {index,step}=nav.state(),slide=slides[index],full=editing(),root=article();
    if(!root)return;
    root.dataset.revealIndex=String(step);
    root.querySelectorAll('[data-reveal]').forEach(el=>{
      const visible=full||Number(el.dataset.reveal)<=step;
      el.classList.toggle('is-visible',visible);el.setAttribute('aria-hidden',String(!visible));el.inert=!visible;
    });
    root.querySelectorAll('[data-until]').forEach(el=>{
      const gone=!full&&Number(el.dataset.until)<=step;
      el.classList.toggle('is-gone',gone);el.setAttribute('aria-hidden',String(gone));
    });
    root.querySelectorAll('[data-steps]').forEach(el=>{
      let map={};try{map=JSON.parse(el.dataset.steps);}catch{}
      const value=stateAt(map,full?Infinity:step);
      if(value!==null)el.dataset.state=value;
      if(el.classList.contains('code-window'))focusLines(el,full?'all':value);
    });
    // The line of a phases strip fills up to the last visible phase.
    root.querySelectorAll('.phases:not(.is-fixed)').forEach(el=>{
      const all=Array.from(el.querySelectorAll('.phase')),shown=all.filter(p=>!p.classList.contains('reveal')||p.classList.contains('is-visible')).length;
      el.style.setProperty('--fill',all.length>1?((shown-1)/(all.length-1)).toFixed(3):'1');
    });
    document.querySelector('#slideCounter').textContent=(index+1)+' / '+slides.length+(slide.reveals?' · '+step+'/'+slide.reveals:'');
    previous.disabled=index===0&&step===0;
    next.disabled=index===slides.length-1&&step===(slide.reveals||0);
    if(draw)window.DECK_MOTION?.settle?.(slide,root,step);
  }
  function render(animate=false,source='jump'){
    // Forward moves and replays are choreographed; going back or jumping shows the final state.
    const play=!reduced()&&!editing()&&(animate?!['back','hash'].includes(source):['initial','restart'].includes(source));
    const shown=article(),before=shown&&slides[Number(shown.dataset.slideIndex)];
    if(play&&window.DECK_MOTION?.useViewTransition(before,slides[nav.state().index],source)){
      const transition=document.startViewTransition(()=>commit(play,source));
      transition.ready.catch(()=>{});
      transition.finished.catch(()=>{}).then(()=>window.DECK_MOTION.endViewTransition());
    }else commit(play,source);
    const hash='#'+slides[nav.state().index].id;
    if(location.hash!==hash){
      try{history.replaceState(null,'',hash);}catch{location.hash=hash;}
    }
  }
  function commit(play,source){
    cancelAnimationFrame(drawFrame);drawFrame=0;
    window.DECK_MOTION?.stop();
    const {index}=nav.state(),slide=slides[index],shown=article();
    document.documentElement.dataset.motion=reduced()?'reduce':'normal';
    const classes=['slide','layout-'+slide.layout,'chapter-'+slide.chapter,slide.net?'with-net':''].filter(Boolean).join(' ');
    host.innerHTML='<article class="'+classes+'" data-slide-id="'+slide.id+'" data-slide-index="'+index+'" data-reveal-index="0">'+
      slide.html+'<footer class="slide-footer"><span class="domain"><i></i>aitesters.pl</span><span class="slide-number">'+String(index+1).padStart(2,'0')+' / '+slides.length+'</span></footer>'+
      '<div class="deck-progress" style="--progress:'+((index+1)/slides.length*100)+'%" aria-hidden="true"></div></article>';
    keepShortWords(article());
    window.DECK_EDITOR.bindSlide(host,slide.id);
    syncReveals(false);fitStage();
    placeCallouts(article());
    window.DECK_FIELD?.scene(slide.field||{},{instant:!play,frozen:editing()||reduced()});
    window.DECK_MOTION?.enter(slide,article(),{play,source,previous:shown,index});
    drawFrame=requestAnimationFrame(()=>{drawFrame=0;window.DECK_MOTION?.settle?.(slide,article(),nav.state().step);});
  }
  // A closing callout or quote sits right under the slide's content instead of at the footer. Layout boxes only,
  // measured before any entrance animation, so hidden steps count as if they were shown.
  function placeCallouts(root){
    const callouts=root.querySelectorAll(':scope > .bottom-callout,:scope > .bottom-quote');
    if(!callouts.length)return;
    const skip='.slide-heading,.slide-footer,.deck-progress,.net-strip,.kicker-s,.poza-top,.bottom-callout,.bottom-quote';
    const top=el=>{let y=0;for(let n=el;n&&n!==root;n=n.offsetParent)y+=n.offsetTop;return y;};
    let bottom=0;
    root.querySelectorAll('*').forEach(el=>{
      if(el.closest(skip)||el.matches('.body,.stats-wrap')||!el.offsetHeight)return;
      bottom=Math.max(bottom,top(el)+el.offsetHeight);
    });
    let y=bottom+48;
    callouts.forEach(c=>{c.style.bottom='auto';c.style.top=Math.min(y,975-c.offsetHeight)+'px';y+=c.offsetHeight+20;});
  }
  // Polish typography: a one-letter word (i, w, z, o, a, u) never ends a line. Code stays untouched.
  function keepShortWords(root){
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('pre,code,.mono,.terminal,.net-strip,.chip-s,.verb')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
    const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
    nodes.forEach(n=>{const t=n.textContent.replace(/(^|[\s(„])([aiouwzAIOUWZ]) /g,'$1$2\u00a0');if(t!==n.textContent)n.textContent=t;});
  }
  function show(index,step=0,source='jump'){
    const before=nav.state();nav.show(index,step);
    render(before.index!==nav.state().index||source==='restart',source);
  }
  function move(direction){
    if(editing()||document.querySelector('dialog[open]'))return;
    const before=nav.state();
    nav[direction]();
    const after=nav.state();
    if(before.index!==after.index)render(true,direction==='previous'?'back':'next');
    else{syncReveals();window.DECK_MOTION?.reveal(slides[after.index],article(),after.step,before.step);}
  }
  window.DECK_NAV={show,next:()=>move('next'),previous:()=>move('previous'),getState:nav.state,syncReveals,
    refresh:()=>{render(false,'refresh');window.DECK_FIELD?.freeze(editing()||reduced());}};
  function showControls(){
    document.body.classList.add('hud-visible');
    clearTimeout(hudTimer);hudTimer=setTimeout(()=>document.body.classList.remove('hud-visible'),2400);
  }
  function openNotes(){
    const {index}=nav.state(),slide=slides[index],elapsed=slides.slice(0,index).reduce((n,s)=>n+s.seconds,0);
    const time=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
    const chapter=window.MOCK_DECK.chapters?.[slide.chapter]||'';
    document.querySelector('#notesMeta').textContent='Slajd '+(index+1)+(chapter?' · '+chapter:'')+' · '+slide.seconds+' s · '+time(elapsed)+'–'+time(elapsed+slide.seconds);
    document.querySelector('#notesTitle').textContent=slide.title;
    document.querySelector('#notesPoint').textContent=slide.point||'';
    document.querySelector('#notesBody').innerHTML=String(slide.notes||'').split('\n').filter(Boolean).map(p=>'<p>'+escape(p)+'</p>').join('');
    document.querySelector('#notesDialog').showModal();
  }
  async function fullscreen(){
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
    catch{showControls();}
  }
  previous.addEventListener('click',()=>{move('previous');showControls();});
  next.addEventListener('click',()=>{move('next');showControls();});
  document.querySelector('#fullscreen').addEventListener('click',fullscreen);
  document.querySelector('#edit').addEventListener('click',()=>window.DECK_EDITOR.toggle());
  document.querySelector('#notes').addEventListener('click',openNotes);
  document.querySelector('#help').addEventListener('click',()=>document.querySelector('#helpDialog').showModal());
  document.querySelectorAll('[data-close-dialog]').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));
  document.addEventListener('pointermove',showControls,{passive:true});
  document.addEventListener('touchstart',showControls,{passive:true});
  document.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.isComposing||event.ctrlKey||event.metaKey||event.altKey)return;
    if(event.target.closest('[contenteditable="true"],input,textarea,select'))return;
    const key=presentationKey(event);
    if(event.target.closest('button,a')&&[' ','Enter'].includes(key))return;
    if(document.querySelector('dialog[open]'))return;
    if(key.toLowerCase()==='e'){event.preventDefault();if(!event.repeat)window.DECK_EDITOR.toggle();return;}
    if(editing())return;
    if(['ArrowRight','ArrowDown','PageDown',' ','Enter','n'].includes(key)){event.preventDefault();if(!event.repeat)move('next');}
    else if(['ArrowLeft','ArrowUp','PageUp','Backspace','p'].includes(key)){event.preventDefault();if(!event.repeat)move('previous');}
    else if(key==='Home'){event.preventDefault();if(!event.repeat)show(0);}
    else if(key==='End'){event.preventDefault();if(!event.repeat)show(slides.length-1,Infinity);}
    else if(key.toLowerCase()==='f'){event.preventDefault();if(!event.repeat)void fullscreen();}
    else if(key.toLowerCase()==='o'){event.preventDefault();if(!event.repeat)openNotes();}
    else if(key.toLowerCase()==='r'){event.preventDefault();if(!event.repeat)show(nav.state().index,0,'restart');}
    showControls();
  });
  stage.addEventListener('click',event=>{
    if(!editing()&&!event.target.closest('button,a,input,textarea,select,[contenteditable="true"]'))move('next');
  });
  function fromHash(){const index=slides.findIndex(s=>s.id===location.hash.slice(1));return index<0?0:index;}
  window.addEventListener('hashchange',()=>{if(nav.state().id!==location.hash.slice(1))show(fromHash(),0,'hash');});
  window.addEventListener('resize',fitStage);
  motion.addEventListener('change',()=>render(false,'refresh'));
  document.addEventListener('visibilitychange',()=>{
    window.DECK_MOTION?.setHidden(document.hidden);
    window.DECK_FIELD?.setHidden(document.hidden);
  });
  show(fromHash(),0,fromHash()===0?'initial':'hash');showControls();
  window.DECK_READY=Promise.all([document.fonts.ready,...Array.from(document.images,im=>im.decode().catch(()=>{}))]);
})();
