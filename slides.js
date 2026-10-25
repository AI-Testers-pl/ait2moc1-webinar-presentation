/* Content of the webinar „Mockowanie API w erze agentów AI”.
 * Code excerpts come from the course repository (ait2moc1-mocking); elisions are marked with // … or comments.
 * The shop and the Claude Code terminal are rebuilt in HTML from the lessons, not screenshots.
 */
(function(){
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const attr=o=>esc(JSON.stringify(o)).replaceAll('"','&quot;');
  const steps=(at,until)=>(at!=null?' data-reveal="'+at+'"':'')+(until!=null?' data-until="'+until+'"':'');
  const cls=(at,until)=>[at!=null?'reveal':'',until!=null?'until':''].filter(Boolean).join(' ');

  const heading=title=>'<header class="slide-heading" data-move><h1 data-edit>'+title+'</h1></header>';
  const reveal=(step,html,extra='')=>'<div class="reveal '+extra+'" data-reveal="'+step+'">'+html+'</div>';
  // A {"step":"state"} map becomes data-steps; app.js puts the current step's state in data-state.
  const stepped=map=>map?' data-steps="'+attr(map)+'"':'';
  const node=(name,label,kind=name,map)=>'<span class="node node-'+kind+'" data-node="'+name+'"'+stepped(map)+'>'+label+'</span>';
  const anchor=(name,x,y)=>'<i class="anchor" data-node="'+name+'" style="left:'+x+'px;top:'+y+'px" aria-hidden="true"></i>';
  // Lane effects: the request's path lit green, a lane it never takes cut in red with a ✕ on it. A map with "off"
  // hides one for some steps; motion.js times them to the packets.
  const lit=(lane,map)=>'<i class="lane-lit '+lane+'"'+stepped(map)+' aria-hidden="true"></i>';
  const cut=(lane,map)=>'<i class="lane-cut '+lane+'"'+stepped(map)+' aria-hidden="true"></i>';
  const block=(name,map)=>'<i class="lane-block '+name+'" data-node="'+name+'"'+stepped(map)+' aria-hidden="true"></i>';
  // Who answered the request (mock or real), pinned over the lane above that node; it replaces the Network source badge.
  const answered=(kind,at,map)=>'<span class="lane-tag '+kind+' at-'+at+'"'+stepped(map)+'>'+{mock:'Mock',real:'Real backend'}[kind]+'</span>';

  // Code: monochrome lines, comments dimmed, focus driven by data-steps.
  const codeLine=line=>'<span class="code-line">'+esc(line).replace(/(\/\/ .*|\/\* .*? \*\/)/,'<span class="c">$1</span>')+'</span>';
  const codeWindow=({file,tag,lines,focus,status})=>'<section class="code-window" data-move data-steps="'+attr(focus)+'">'+
    '<div class="code-bar"><i></i><i></i><i></i><span class="code-file">'+esc(file)+'</span><span class="code-tag">'+esc(tag)+'</span></div>'+
    '<pre class="code-body"><code>'+lines.map(codeLine).join('')+'</code></pre>'+
    '<div class="code-status">'+status.map(([at,until,text],i)=>'<div class="'+cls(at||null,until)+'"'+steps(at||null,until)+'><b>'+(i+1)+'</b><span data-edit>'+text+'</span></div>').join('')+'</div></section>';

  // Network strip: METHOD /path STATUS source, one row per request of the slide; src:null leaves the source out.
  const statusClass=s=>/^2/.test(s)?'s-ok':/^[45]/.test(s)?'s-err':'s-fail';
  const netRow=({m,p,s='',src='mock',at,until,count,note,alarm})=>'<div class="net-row '+cls(at,until)+(alarm?' is-alarm':'')+(src?'':' no-src')+'"'+steps(at,until)+'>'+
    '<span class="m m-'+m.toLowerCase()+'">'+m+'</span><span class="p">'+esc(p)+(count?'<span class="net-count">'+count+'</span>':'')+'</span>'+
    '<span class="s '+statusClass(s)+'">'+esc(s)+'</span>'+(src?'<span class="src src-'+src+'">'+{mock:'mock',real:'real',guard:'guard',none:'brak'}[src]+'</span>':'')+
    (note?'<span class="note">'+note+'</span>':'')+'</div>';
  const netStrip=(rows,{empty}={})=>'<aside class="net-strip" aria-label="Panel Network">'+'<div class="net-head"><i></i>Network</div>'+
    (empty?'<div class="net-empty '+cls(null,empty)+'"'+steps(null,empty)+'>Brak requestów</div>':'')+rows.join('')+'</aside>';
  const legend=(at,text)=>'<div class="net-legend reveal" data-reveal="'+at+'">'+text+'</div>';

  // The real demo app (aitesters.byst.re), captured by scripts/capture-app.mjs. Screens switch with steps;
  // invisible anchors sit on the real elements (boxes recorded during capture) for the cursor and packets.
  const SHOTS=window.APP_SHOTS||{viewport:{width:1280,height:760},shots:{}};
  const pct=(v,total)=>(v/total*100).toFixed(3)+'%';
  const hotspot=(shot,key,name,click=false)=>{
    const b=SHOTS.shots[shot]?.boxes?.[key];if(!b)return '';
    const {width,height}=SHOTS.viewport;
    return '<i class="hotspot" data-node="'+name+'"'+(click?' data-click="'+name+'"':'')+' style="left:'+pct(b.x,width)+';top:'+pct(b.y,height)+';width:'+pct(b.w,width)+';height:'+pct(b.h,height)+'" aria-hidden="true"></i>';
  };
  // Magnifier over a screenshot: region and placement in viewport CSS pixels of the capture.
  const zoom=(shot,region,{x,y,scale=1.6},at,until)=>{
    if(!SHOTS.shots[shot])return '';
    const {width,height}=SHOTS.viewport,{x:x0,y:y0,w,h}=region;
    const style='left:'+pct(x,width)+';top:'+pct(y,height)+';width:'+pct(w*scale,width)+';height:'+pct(h*scale,height)+
      ';background-image:url('+SHOTS.shots[shot].file+');background-size:'+(width/w*100).toFixed(2)+'% '+(height/h*100).toFixed(2)+'%;background-position:'+(x0/(width-w)*100).toFixed(2)+'% '+(y0/(height-h)*100).toFixed(2)+'%';
    return '<i class="zoom '+cls(at,until)+'"'+steps(at,until)+' style="'+style+'" aria-hidden="true"></i>';
  };
  // Magnifier from a recorded element box: the region around the element, enlarged and placed elsewhere on the screen.
  const zoomKey=(shot,key,{x,y,scale=1.6,pad=10},at,until)=>{
    const b=SHOTS.shots[shot]?.boxes?.[key];if(!b)return '';
    return zoom(shot,{x:b.x-pad,y:b.y-pad,w:b.w+2*pad,h:b.h+2*pad},{x,y,scale},at,until);
  };
  const appFrame=({urls,shots,temp=[],spots=''})=>'<section class="app-frame" data-move>'+
    '<div class="app-chrome"><i></i><i></i><i></i><span class="app-url">'+urls.map(([text,at,until])=>'<span class="'+cls(at,until)+'"'+steps(at,until)+'>'+text+'</span>').join('')+'</span></div>'+
    '<div class="app-shots" data-node="view">'+shots.map(([name,at,until])=>'<img class="shot '+cls(at,until)+'"'+steps(at,until)+' src="'+(SHOTS.shots[name]?.file||'assets/app/'+name+'.jpg')+'" alt="">').join('')+
      temp.map(name=>'<img class="shot shot-temp" data-temp="'+name+'" src="assets/app/'+name+'.jpg" alt="">').join('')+spots+'</div></section>';

  // A route handler of a stateful mock: method, path, one line of code, what it does to the state.
  const verb=m=>'<span class="verb verb-'+m.toLowerCase()+'">'+m+'</span>';
  const handlerCard=(name,m,path,code,label,step,extra)=>reveal(step,'<div class="hcard" data-node="'+name+'"><div class="hcard-head">'+verb(m)+'<span class="mono">'+esc(path)+'</span></div>'+
    '<code class="hcard-code">'+esc(code)+'</code><p data-edit>'+label+'</p>'+extra+'</div>','hcard-wrap hcard-'+name);

  // Building blocks for the rest of the deck. Text stays short; the notes carry the explanation.
  const kw=(text,color)=>'<span class="kw kw-'+color+'">'+text+'</span>';
  const body=(c,html)=>'<div class="body '+c+'">'+html+'</div>';
  const card=({bar='blue',title='',text='',step,until,extra='',c=''})=>'<div class="card bar-'+bar+(step!=null?' reveal':'')+(until!=null?' until':'')+(c?' '+c:'')+'"'+steps(step,until)+' data-move>'+
    (title?'<h2 data-edit>'+title+'</h2>':'')+(text?'<p data-edit>'+text+'</p>':'')+extra+'</div>';
  const callout=({title='',text,edge='',step,c=''})=>'<div class="callout'+(edge?' edge-'+edge:'')+(step!=null?' reveal':'')+(c?' '+c:'')+'"'+steps(step)+' data-move>'+(title?'<h2 data-edit>'+title+'</h2>':'')+'<p data-edit>'+text+'</p></div>';
  const chip=(text,c='')=>'<span class="chip-s'+(c?' '+c:'')+'">'+text+'</span>';
  const mono=t=>'<span class="mono">'+esc(t)+'</span>';
  const kicker=t=>'<p class="kicker-s" data-edit>'+t+'</p>';
  const statement=(text,c='')=>'<p class="statement'+(c?' '+c:'')+'" data-edit>'+text+'</p>';
  const quote=(text,who='')=>'<figure class="quote" data-move><blockquote data-edit>„'+text+'”</blockquote>'+(who?'<figcaption data-edit>'+who+'</figcaption>':'')+'</figure>';
  const shotFrame=(name,{c='',spots='',url}={})=>'<section class="app-frame inline '+c+'" data-move><div class="app-chrome"><i></i><i></i><i></i><span class="app-url"><span>'+(url||SHOTS.shots[name]?.url||'aitesters.byst.re')+'</span></span></div>'+
    '<div class="app-shots"><img class="shot" src="'+(SHOTS.shots[name]?.file||'assets/app/'+name+'.jpg')+'" alt="">'+spots+'</div></section>';
  const smallCode=(lines,c='')=>'<pre class="code-small'+(c?' '+c:'')+'" data-move><code>'+lines.map(codeLine).join('')+'</code></pre>';

  // Phases with a filling line: the agent loop (task → proposal → problem → fix → proof), diagnosis paths, skill phases.
  const PHASE_COLORS={Zlecenie:'blue',Propozycja:'purple',Problem:'rose',Poprawka:'amber',Dowód:'green'};
  const phases=(items,c='',{fixed=false}={})=>'<div class="phases'+(c?' '+c:'')+(fixed?' is-fixed':'')+'" data-move style="--n:'+items.length+'"><i class="phases-line"><i class="phases-fill"></i></i>'+
    items.map(([label,text,color],i)=>'<div class="phase phase-'+(color||PHASE_COLORS[label]||'blue')+(i&&!fixed?' reveal':'')+'"'+(i&&!fixed?' data-reveal="'+i+'"':'')+'><span class="phase-dot">'+(i+1)+'</span><h3 data-edit>'+label+'</h3><p data-edit>'+text+'</p></div>').join('')+'</div>';
  const LOOP=['Zlecenie','Propozycja','Problem','Poprawka','Dowód'];
  const loopSlide=({id,chapter,title,lesson,texts,seconds,notes,point,extra=''})=>({id,chapter,title,layout:'loop',seconds,reveals:4,field:{density:'sparse',calm:.35},point,notes,
    html:heading(title)+kicker('Pętla z agentem')+phases(LOOP.map((label,i)=>[label,texts[i]]))+extra});

  const bars=(items,max)=>'<div class="bars" data-move>'+items.map(([label,value,c])=>'<div class="bar-col"><b class="bar-value" data-count="'+value+'">'+value+'</b><i class="bar'+(c?' barc-'+c:'')+'" style="--h:'+(value/max).toFixed(3)+'"></i>'+(label?'<span>'+label+'</span>':'')+'</div>').join('')+'</div>';
  const dots=groups=>'<div class="dots" data-move>'+groups.map(([n,c])=>Array.from({length:n},()=>'<i class="qdot qdot-'+c+'"></i>').join('')).join('')+'</div>';
  const tLine={
    prompt:(t,step)=>'<div class="term-prompt'+(step!=null?' reveal':'')+'"'+steps(step)+'><span class="typed">'+esc(t)+'</span></div>',
    call:(t,step,dot='')=>'<div class="term-call'+(step!=null?' reveal':'')+'"'+steps(step)+'><span class="dot'+(dot?' '+dot:'')+'">●</span> <span class="tool">'+esc(t)+'</span></div>',
    out:(t,step,err=false)=>'<div class="term-out'+(err?' err':'')+(step!=null?' reveal':'')+'"'+steps(step)+'>'+esc(t)+'</div>',
    say:(t,step)=>'<div class="term-say'+(step!=null?' reveal':'')+'"'+steps(step)+'>'+esc(t)+'</div>'
  };
  const terminal=(title,lines,c='',app='Claude Code')=>'<div class="terminal inline'+(c?' '+c:'')+'" data-move><div class="term-bar">'+(app==='Claude Code'?'<span class="star">✻</span>':'<span class="dim">$</span>')+'<b>'+app+'</b><span>'+title+'</span></div><div class="term-body">'+lines.join('')+'</div></div>';
  const chapterSlide=({chapter,id,title,sub,lessons,notes,point,seconds=20})=>({id,chapter,title:String(chapter).padStart(2,'0')+' '+title,layout:'chapter',seconds,reveals:0,field:{density:'dense',calm:1},point,notes,
    html:'<div class="ch-wrap"><p class="ch-num">'+String(chapter).padStart(2,'0')+'</p><h1 class="ch-title" data-edit>'+title+'</h1><p class="ch-sub" data-edit>'+sub+'</p></div>'+
      '<img class="cover-wordmark" src="assets/brand/aitesters-wordmark.png" alt="">'});

  const chapters={0:'Otwarcie',1:'01 Dubler backendu',2:'02 Dane na zawołanie',3:'03 Gdy sieć zawodzi',4:'04 Mock, który pamięta',5:'05 Kontrakt',6:'06 Od doświadczeń do reguł',7:'07 Zielone lokalnie, czerwone w CI',8:'08 Prawdziwe zamówienie',9:'Zakończenie'};

  const sample=[
    {id:'okladka',chapter:0,title:'Mockowanie API w erze agentów AI',layout:'cover',seconds:45,reveals:0,net:true,field:{density:'dense',calm:1},
      point:'Mock przechwytuje request, zanim ten dotrze do backendu.',
      notes:'Przywitaj się i powiedz, czym jest ten webinar. To tydzień mockowania z kursu AI_Testers 2 w 80 minut, bez live codingu.\nPokaż pasek Network w prawym górnym rogu. Przez cały webinar pokazuje requesty, o których mówimy.\nZielona droga to request: z przeglądarki do page.route() i z powrotem. Droga do backendu jest przekreślona na czerwono, bo request do niego nie dociera. Animacja powtarza się, dopóki okładka jest na ekranie. Klawisz R powtarza wejście tego slajdu.',
      html:'<p class="cover-kicker" data-edit>Webinar AI_Testers 2</p><h1 class="cover-title" data-edit>Mockowanie API<br>w erze agentów AI</h1>'+
        '<i class="lane-line lane-a"></i><i class="lane-line lane-b is-idle"></i>'+lit('lane-a')+cut('lane-b')+
        node('browser','Przeglądarka')+node('route','<span class="mono">page.route()</span>')+node('api','Backend','api',{0:'cut'})+block('block-b')+
        '<img class="cover-wordmark" src="assets/brand/aitesters-wordmark.png" alt="AI_Testers">'+
        netStrip([netRow({m:'GET',p:'/api/v1/products',s:'200',src:null})])},

    {id:'siec-500-abort',chapter:3,title:'500 kontra abort()',layout:'network',seconds:120,reveals:2,net:true,field:{density:'sparse',calm:.5},
      point:'Ekran błędu jest ten sam, ale test potrzebuje innego dowodu. Przy 500 to odpowiedź, przy abort() zdarzenie requestfailed.',
      notes:'Najpierw zwykła odpowiedź z mocka i lista produktów.\nKlik. Mock zwraca 500. Frontend robi łącznie 4 próby i pokazuje „Error loading products”. Na nagraniu z S03L04 błąd pojawia się po około 7,5 s, dlatego asercja ma lokalny limit 20_000.\nKlik. route.abort() daje dokładnie ten sam ekran. W teście nie ma jednak odpowiedzi ze statusem, jest tylko net::ERR_FAILED. waitForResponse czekałby w nieskończoność, dlatego w S04L01 powstało waitForFailedProductsRequest() oparte na zdarzeniu requestfailed.',
      html:heading('500 kontra <span class="mono">abort()</span>')+
        appFrame({urls:[['aitesters.byst.re/products']],shots:[['products-list',null,1],['products-error',1]],temp:['products-loading'],
          spots:zoom('products-error',{x:40,y:272,w:866,h:150},{x:34,y:446,scale:1.4},1)})+
        anchor('browser',1125,332)+'<i class="lane-line lane-a"></i>'+node('route','<span class="mono">page.route()</span>')+'<i class="lane-line lane-b is-idle"></i>'+node('api','Backend','api',{0:'cut'})+
        // Every step is answered or aborted at page.route(), so the backend is never reached.
        lit('lane-a')+cut('lane-b')+block('block-b')+
        '<div class="compare" data-move>'+
          reveal(1,'<div class="card bar-rose"><h2>route.fulfill({ status: 500 })</h2><p data-edit>Jest odpowiedź ze statusem 500.</p><p>Dowód w teście: <span class="mono">waitForResponse</span> ze statusem 500.</p></div>')+
          reveal(2,'<div class="card bar-grey"><h2>route.abort()</h2><p data-edit>Odpowiedzi nie ma. Jest tylko net::ERR_FAILED.</p><p>Dowód w teście: <span class="mono">waitForEvent(\'requestfailed\')</span>.</p></div>')+
        '</div>'+
        reveal(1,'<p data-edit>Frontend robi łącznie 4 próby i za każdym razem pokazuje ten sam ekran. Na nagraniu błąd pojawia się po około 7,5 s.</p>','bottom-note')+
        netStrip([
          netRow({m:'GET',p:'/api/v1/products',s:'200',src:null,until:1}),
          netRow({m:'GET',p:'/api/v1/products',s:'500',src:null,at:1,until:2,count:'×4'}),
          netRow({m:'GET',p:'/api/v1/products',s:'(failed)',src:null,at:2,count:'×4',note:'net::ERR_FAILED, bez odpowiedzi'})])},

    {id:'koszyk-kod',chapter:4,title:'Mock, który pamięta',layout:'closure',seconds:80,reveals:4,field:{density:'sparse',calm:.25},
      point:'Stan koszyka żyje w domknięciu mocka, osobno dla każdego testu.',
      notes:'Kod z S04L02, dziś w src/mocks/cartApi.ts. Wywołanie mockCart() tworzy tablicę items. Wszystkie handlery koszyka widzą tę samą tablicę, bo żyje w domknięciu funkcji.\nKlik. POST /cart/items dopisuje pozycję albo zwiększa quantity i odpowiada nowym stanem.\nKlik. GET /cart oddaje bieżący stan. cartState() liczy totalItems i totalPrice z items.\nKlik. DELETE /cart czyści tablicę i odpowiada 204.\nKlik. Każdy test woła mockCart() osobno, więc dostaje własne items. Testy uruchomione równolegle nie dzielą koszyka.',
      html:heading('Mock, który pamięta')+
        '<div class="closure" data-node="items" data-move><div class="closure-head"><span class="mono">mockCart()</span><span class="dim">domknięcie jednego testu</span></div>'+
          '<code class="closure-code">const items = [</code><div class="chips">'+
            '<span class="chip reveal until" data-reveal="1" data-until="3">{ productId: 1, quantity: 2 }</span></div>'+
          '<code class="closure-code">];</code></div>'+
        handlerCard('post','POST','/cart/items','items.push(…)','dopisuje albo zwiększa quantity',1,'')+
        handlerCard('get','GET','/cart','fulfill({ json: cartState() })','oddaje bieżący stan',2,'<span class="resp reveal until" data-reveal="2" data-until="3">totalItems: 2 · totalPrice: 201</span>')+
        handlerCard('delete','DELETE','/cart','items.length = 0','czyści tablicę',3,'<span class="resp reveal" data-reveal="3">204</span>')+
        reveal(4,'<div class="mini" data-node="test-a"><b>Test A</b><code>items: [ laptop × 2 ]</code></div><div class="mini" data-node="test-b"><b>Test B</b><code>items: [ ]</code></div><p class="tests-note" data-edit>Każde wywołanie mockCart() tworzy nowe items</p>','tests')},

    {id:'koszyk-stan',chapter:4,title:'Koszyk, który pamięta stan',layout:'cart',seconds:120,reveals:4,net:true,field:{density:'sparse',calm:.4},
      point:'POST zmienia stan w domknięciu mocka, a GET oddaje to, co zbudowały wcześniejsze requesty.',
      notes:'Ten sam mock w prawdziwej aplikacji z kursu. Po prawej pamięć mocka, czyli tablica items z domknięcia.\nKlik. Plus zmienia ilość na 2. Pasek Network jest pusty, bo plus i minus zmieniają tylko lokalną wartość. To obserwacja z S04L02.\nKlik. Add to Cart wysyła POST /api/v1/cart/items. Mock dopisuje pozycję i odpowiada nowym stanem. Aplikacja pokazuje toast i przycisk zmienia się na Update Cart, bo kolejna zmiana pójdzie już PUT-em.\nKlik. Przejście do koszyka to GET /api/v1/cart. Mock oddaje stan zbudowany przez wcześniejszy POST: 2 sztuki po 100.50, razem 201.00.\nKlik. Clear Cart to DELETE /api/v1/cart i odpowiedź 204. Tablica jest znowu pusta.\nW testach ten sam stan można ustawić od razu przez initialItems, bez klikania w UI.',
      html:heading('Koszyk, który pamięta stan')+
        appFrame({urls:[['aitesters.byst.re/products/1',null,3],['aitesters.byst.re/cart',3]],
          shots:[['details-1',null,1],['details-2',1,2],['details-added',2,3],['cart-2',3,4],['cart-empty',4]],
          spots:hotspot('details-1','plus','plus',true)+hotspot('details-1','add','add',true)+hotspot('details-1','cart','cart',true)+hotspot('cart-2','clear','clear',true)})+
        '<div class="reveal until local-note" data-reveal="1" data-until="2"><span class="tag amber">plus nie wysyła requestu</span></div>'+
        '<div class="memory" data-node="route" data-move><h2 data-edit>Pamięć mocka</h2><p data-edit>domknięcie mockCart() w tym teście</p>'+
          '<div class="mem-grid">'+
          '<div class="mem-state until" data-until="2"><span class="k">items</span>: []\n<span class="k">totalItems</span>: <span class="v">0</span>\n<span class="k">totalPrice</span>: <span class="v">0</span></div>'+
          '<div class="mem-state reveal until" data-reveal="2" data-until="4"><span class="k">items</span>: [\n  { <span class="k">productId</span>: <span class="v">1</span>, <span class="k">quantity</span>: <span class="v">2</span> }\n]\n<span class="k">totalItems</span>: <span class="v">2</span>\n<span class="k">totalPrice</span>: <span class="v">201</span></div>'+
          '<div class="mem-state reveal" data-reveal="4"><span class="k">items</span>: []\n<span class="k">totalItems</span>: <span class="v">0</span>\n<span class="k">totalPrice</span>: <span class="v">0</span></div>'+
          '</div></div>'+
        netStrip([
          netRow({m:'POST',p:'/api/v1/cart/items',s:'200',src:null,at:2}),
          netRow({m:'GET',p:'/api/v1/cart',s:'200',src:null,at:3}),
          netRow({m:'DELETE',p:'/api/v1/cart',s:'204',src:null,at:4})],{empty:2})},

    {id:'incydent',chapter:8,title:'Zakaz był w prompcie',layout:'incident',seconds:120,reveals:3,net:true,field:{density:'sparse',calm:.5},fieldSteps:{2:{tint:'#ff5c7c'}},
      point:'Mimo zakazu w prompcie POST /api/v1/orders dotarł do żywego API.',
      notes:'S05L03. Agent eksplorował stronę /checkout przez Playwright MCP w trybie planowania. W prompcie był wprost zakaz tworzenia zamówienia, czytamy go na ekranie.\nKlik. Handler trasy uruchomiony przez browser_run_code_unsafe odwołał się do setTimeout i rzucił ReferenceError.\nKlik. POST /api/v1/orders dotarł do żywego API. Powstało prawdziwe zamówienie, a serwer wyczyścił koszyk. Stan przywrócono później.\nKlik. Mówimy uczciwie, co wiemy. To przebieg jednej sesji MCP. W Playwright 1.62.1 wyjątek z handlera jest przekazywany dalej, więc nie budujemy z tego ogólnej reguły, że wyjątek zawsze przepuszcza request. Wniosek dotyczy zabezpieczeń, a nie Playwrighta.',
      html:heading('Zakaz był w prompcie')+
        '<div class="terminal" data-move><div class="term-bar"><span class="star">✻</span><b>Claude Code</b><span>eksploracja /checkout przez Playwright MCP</span></div><div class="term-body">'+
          '<div class="term-mode">plan mode</div>'+
          '<div class="term-prompt"><span class="typed">… The live application is read-only: do not create a real order or change the real cart. Intercept any mutation before performing it.</span></div>'+
          '<div class="term-call reveal" data-reveal="1"><span class="dot">●</span> <span class="tool">playwright - browser_run_code_unsafe</span></div>'+
          '<div class="term-out err reveal" data-reveal="1">handler trasy rzucił ReferenceError (setTimeout)</div>'+
        '</div></div>'+
        reveal(3,'<div class="callout"><h2 data-edit>Co z tego wiemy</h2><p data-edit>Zakaz w prompcie nie zatrzymał zapisu. To obserwacja z jednej sesji Playwright MCP, a nie ogólna reguła Playwrighta.</p></div>','known')+
        node('browser','Przeglądarka')+'<i class="lane-v a"></i>'+node('route','<span class="mono">page.route()</span>')+'<i class="lane-v b"></i>'+node('api','Backend')+
        reveal(2,'<div class="callout edge-rose"><h2 data-edit>Powstało prawdziwe zamówienie</h2><p data-edit>Serwer wyczyścił koszyk. Stan przywrócono później.</p></div>','alarm')+
        netStrip([netRow({m:'POST',p:'/api/v1/orders',s:'',src:'real',at:2,alarm:true,note:'zamówienie utworzone na żywym API'})],{empty:2})},

    {id:'guard-zakres',chapter:8,title:'Guard łapie to, co do niego zejdzie',layout:'guard',seconds:150,reveals:4,net:true,field:{density:'sparse',calm:.4},
      point:'Guard łapie tylko requesty ze swojej listy, które zejdą do niego przez fallback().',
      notes:'Kod z S05L06. writeGuard to auto fixture zarejestrowany jako pierwszy, więc leży na dnie stosu. Trasy działają w kolejności LIFO: ostatnio zarejestrowana sprawdza request pierwsza.\nKlik. Test ma własny mock zamówienia. Odpowiada 201 i guard nic nie robi.\nKlik. Test nie mockuje POST, jego handler robi fallback(). Request schodzi do guarda, który zwraca 500 z komunikatem Order creation blocked by test fixture. Request nie dotarł do backendu.\nKlik. Granica pierwsza. Handler wyżej, który zrobi route.continue(), wysyła request do sieci z pominięciem pozostałych handlerów, także guarda.\nKlik. Granica druga. Lista guarda obejmuje POST zamówień, POST rejestracji i zapisy admina. Zapisy koszyka nie są na liście, chroni je tylko mock w specu.',
      html:heading('Guard łapie to, co do niego zejdzie')+
        node('browser','Przeglądarka')+
        '<div class="stack" data-node="stack" data-move>'+
          '<div class="handler" data-node="spec"><b data-edit>Mock z testu</b><span data-edit>zarejestrowany ostatni, sprawdza request pierwszy</span></div>'+
          '<div class="handler guard" data-node="guard"><b>writeGuard</b><span data-edit>auto fixture, zarejestrowany pierwszy</span><span class="mono">POST /orders → 500</span></div>'+
        '</div>'+
        node('api','Backend')+
        '<div class="scope" data-move>'+
          reveal(1,'<div class="callout edge-blue"><h2 data-edit>fulfill() w teście</h2><p data-edit>Mock z testu odpowiada sam. Guard nic nie robi.</p></div>')+
          reveal(2,'<div class="callout"><h2 data-edit>fallback() schodzi do guarda</h2><p data-edit>Guard zwraca 500. Request nie dotarł do backendu.</p></div>')+
          reveal(3,'<div class="callout edge-rose"><h2 data-edit>continue() omija guard</h2><p data-edit>Request idzie do sieci z pominięciem pozostałych handlerów.</p></div>')+
          reveal(4,'<div class="callout edge-rose"><h2 data-edit>Zapisy koszyka są poza listą</h2><p data-edit>Guard obejmuje zamówienia, rejestrację i zapisy admina. Koszyk chroni tylko mock w specu.</p></div>')+
        '</div>'+
        netStrip([
          netRow({m:'POST',p:'/api/v1/orders',s:'201',src:'mock',at:1}),
          netRow({m:'POST',p:'/api/v1/orders',s:'500',src:'guard',at:2}),
          legend(2,'500 wygenerowane przez guard, request nie dotarł do backendu'),
          netRow({m:'POST',p:'/api/v1/orders',s:'',src:'real',at:3,note:'continue(), poza zasięgiem guarda'}),
          netRow({m:'POST',p:'/api/v1/cart/items',s:'',src:'real',at:4,note:'endpoint spoza listy guarda'})])}
  ];
  const byId=Object.fromEntries(sample.map(s=>[s.id,s]));
  const ch0=[
    byId.okladka,
    {id:'o-mnie',chapter:0,title:'O mnie',layout:'about',seconds:60,reveals:2,field:{density:'sparse',calm:.6},
      point:'Kim jest prowadzący.',
      notes:'Krótko o sobie. Odsłaniaj kolejne linie.\nPodcast Testing Station, kod QR prowadzi do testingstation.pl.\nKlik. Na co dzień Test Automation Lead w Fundrbird.\nKlik. Współtwórca AI_Testers.',
      html:'<div class="about-copy" data-move><p class="about-kicker">O mnie</p><h1 data-edit>Arkadiusz Jelonek</h1><div class="about-lines">'+
        '<p><b>✓</b><span data-edit>Podcast <strong>Testing Station</strong></span></p>'+
        '<p class="reveal" data-reveal="1"><b>✓</b><span data-edit>Test Automation Lead @ Fundrbird</span></p>'+
        '<p class="reveal" data-reveal="2"><b>✓</b><span data-edit>Współtwórca <strong>AI_Testers</strong></span></p></div></div>'+
        '<div class="about-logos" data-move><img class="about-podcast" src="assets/about/logo-podcast-colour-white.png" alt="Testing Station">'+
          '<div class="about-qr"><img src="assets/about/testingstation-qr.png" alt="Kod QR do testingstation.pl"><span>testingstation.pl</span></div></div>'+
        '<div class="about-portrait" aria-hidden="true"><i class="about-halo"></i><img src="assets/about/arek-cutout.png" alt=""></div>'},
    {id:'hak',chapter:0,title:'Serwer zwraca 500',layout:'hook',seconds:90,reveals:3,net:true,field:{density:'sparse',calm:.5},
      point:'Stany, które na prawdziwym backendzie ciężko otrzymać, w teście ustawiamy na żądanie.',
      notes:'Otwieram zdaniami z opisu kursu. To prawdziwe ekrany aplikacji z kursu, a stany ustawiły mocki page.route(). Pasek Network pokazuje, co odpowiedział mock.\nSerwer zwraca 500.\nKlik. Żądanie utyka. Mock trzyma odpowiedź, a aplikacja pokazuje ładowanie.\nKlik. Lista produktów przychodzi pusta. Mock oddaje pustą tablicę.\nKlik. Na prawdziwym backendzie ciężko takie stany otrzymać. Trzeba je wywołać albo poczekać, aż zdarzą się same. W teście ustawiasz ją na żądanie.',
      html:[['Serwer zwraca 500.','products-error',null,1,{x:336,y:287,w:912,h:122}],['Żądanie utyka na trzy sekundy.','products-loading',1,2,{x:336,y:287,w:912,h:122}],['Lista produktów przychodzi pusta.','products-empty',2,null,'empty']]
          .map(([t,shot,at,until,region],i)=>'<div class="hook-cap '+cls(at,until)+'"'+steps(at,until)+'><span class="hook-count">'+(i+1)+' / 3</span><p class="hook-line" data-edit>'+t+'</p></div>'+
            '<figure class="hook-scene '+cls(at,until)+'"'+steps(at,until)+'>'+shotFrame(shot,{spots:typeof region==='string'?zoomKey(shot,region,{x:40,y:470,scale:1.25}):zoom(shot,region,{x:40,y:440,scale:1.3})})+'</figure>').join('')+
        reveal(3,statement('Na prawdziwym backendzie ciężko takie stany otrzymać. W teście ustawiasz je na żądanie.'),'hook-punch')+
        netStrip([netRow({m:'GET',p:'/api/v1/products',s:'500',src:null,until:1}),netRow({m:'GET',p:'/api/v1/products',s:'',src:null,at:1,until:2,note:'odpowiedź wstrzymana'}),
          netRow({m:'GET',p:'/api/v1/products',s:'200',src:null,at:2,note:'pusta tablica []'})])},
    {id:'cena',chapter:0,title:'Ta kontrola ma swoją cenę',layout:'grid',seconds:60,reveals:2,field:{density:'sparse',calm:.5},
      point:'Mock nie wie o zmianie kontraktu, a agent nie zawsze trzyma się promptu.',
      notes:'Mockowanie daje pełną kontrolę nad tym, co widzi frontend. Ta kontrola ma swoją cenę i o niej jest ten webinar.\nKlik. Mock nie wie, że backend właśnie zmienił kontrakt. Wracamy do tego w rozdziale 05.\nKlik. Agent AI, który pomaga pisać testy, nie zawsze trzyma się instrukcji z promptu. Historia prawdziwego zamówienia jest w rozdziale 08.',
      html:heading('Ta kontrola ma swoją cenę')+body('cols-2 mid',
        card({bar:'amber',title:'Mock nie wie, że backend zmienił kontrakt',text:'zielony test na starych danych',step:1})+
        card({bar:'rose',title:'Agent nie zawsze trzyma się promptu',text:'zakaz w prompcie nie zatrzymał zapisu',step:2}))},
    {id:'liczby',chapter:0,title:'Tydzień w liczbach',layout:'stats',seconds:70,reveals:1,field:{density:'sparse',calm:.5},
      point:'Z 1 testu do 84 w tydzień.',
      notes:'Tak rósł zestaw testów po kolejnych lekcjach. 1 test po S01L06, 84 testy w 20 plikach na koniec tygodnia.\nKlik. Po drodze powstało 5 skilli i 2 hooki, zestaw działa w CI na 4 shardach. Powstało też 1 prawdziwe zamówienie, o którym opowiem na końcu.',
      html:heading('Tydzień w liczbach')+'<div class="stats-wrap">'+bars([['',1],['',12],['',22],['',34],['',48],['',76],['',84,'green']],84)+
        '<p class="bars-cap">liczba testów</p>'+
        '<div class="tiles reveal" data-reveal="1"><div class="tile"><b>5</b><span>skilli</span></div><div class="tile"><b>2</b><span>hooki</span></div><div class="tile"><b>4</b><span>shardy w CI</span></div><div class="tile tile-rose"><b>1</b><span>prawdziwe zamówienie</span></div></div></div>'}
  ];

  const ch1=[
    chapterSlide({chapter:1,id:'rozdzial-1',title:'Dubler backendu',sub:'Przypomnienie dla osób spoza tygodnia mockowania',lessons:['S01L01','S01L06'],
      point:'Krótkie przypomnienie podstaw.',notes:'Rozdział dla osób, które nie przeszły tygodnia mockowania. Kilka minut podstaw i pierwsza pętla pracy z agentem.'}),
    {id:'dublerzy',chapter:1,title:'Pięć dublerów',layout:'grid',seconds:70,reveals:1,field:{density:'sparse',calm:.5},
      point:'Większość odpowiedzi podstawianych przez page.route() to technicznie stuby.',
      notes:'Backend to aktor, którego w wybranej scenie zastępuje dubler. Test double to obiekt użyty w teście zamiast prawdziwego.\nDummy jest atrapą. Stub zwraca gotową odpowiedź. Fake to uproszczona działająca implementacja. Mock sprawdza interakcję. Spy rejestruje wywołania.\nKlik. W kursie mówimy potocznie mock, ale technicznie większość odpowiedzi z page.route() to stuby. Dane przygotowujemy, aplikacja je dostaje, a my sprawdzamy rezultat w UI.',
      html:heading('Pięć dublerów')+body('cols-5 doubles mid',
        [['Dummy','atrapa','przekazany, nieużywany','grey'],['Stub','zaślepka','gotowa odpowiedź','green'],['Fake','podróbka','uproszczona implementacja','blue'],['Mock','makieta','sprawdza interakcję','purple'],['Spy','szpieg','rejestruje wywołania','amber']]
          .map(([n,pl,t,bar])=>card({bar,title:n,text:pl,extra:'<p class="card-sub" data-edit>'+t+'</p>',c:n==='Stub'?'is-key':''})).join(''))+
        reveal(1,callout({title:'Prawie zawsze stub',text:'Większość odpowiedzi z page.route() to technicznie stuby, czyli gotowe dane zamiast backendu.'}),'bottom-callout')},
    {id:'przechwycenie',chapter:1,title:'Jak działa page.route()',layout:'intercept',seconds:100,reveals:3,net:true,field:{density:'sparse',calm:.45},
      point:'fulfill() odpowiada zamiast backendu, fallback() oddaje niżej, continue() wysyła do sieci.',
      notes:'Bez mocka request idzie z przeglądarki do API i wraca.\nKlik. route.fulfill() przechwytuje request i odpowiada sam. Backend nie bierze udziału.\nKlik. route.fallback() przekazuje request do handlera zarejestrowanego wcześniej. Trasy działają w kolejności LIFO.\nKlik. route.continue() wysyła request do sieci z pominięciem pozostałych handlerów. Przy zapisach to różnica, do której wrócimy w rozdziale 08.',
      html:heading('Jak działa <span class="mono">page.route()</span>')+
        node('browser','Przeglądarka')+'<i class="lane-line lane-a"></i>'+node('route','<span class="mono">page.route()</span>')+'<i class="lane-line lane-b"></i>'+node('api','Backend','api',{0:'',1:'cut',3:''})+
        '<i class="lane-v lane-down"></i>'+node('lower','handler','lower',{0:'',3:'cut'})+
        // Per step: bez mocka lights the way to the API; fulfill() and fallback() cut it; continue() cuts the handler below instead.
        lit('lane-a')+cut('lane-b',{0:'off',1:'on',3:'off'})+lit('lane-b',{0:'on',1:'off',3:'on'})+
        cut('lane-down vertical',{0:'off',3:'on'})+lit('lane-down vertical',{0:'off',2:'on',3:'off'})+
        block('block-b',{0:'off',1:'on',3:'off'})+block('block-down',{0:'off',3:'on'})+
        answered('mock','route',{0:'off',1:'on',3:'off'})+
        '<div class="route-steps">'+
          '<div class="route-step until" data-until="1"><span data-edit>Bez mocka request idzie do API i wraca</span></div>'+
          '<div class="route-step reveal until" data-reveal="1" data-until="2">'+mono('route.fulfill()')+'<span data-edit>odpowiada zamiast backendu</span></div>'+
          '<div class="route-step reveal until" data-reveal="2" data-until="3">'+mono('route.fallback()')+'<span data-edit>oddaje handlerowi niżej</span></div>'+
          '<div class="route-step reveal" data-reveal="3">'+mono('route.continue()')+'<span data-edit>wysyła do sieci z pominięciem reszty</span></div></div>'+
        netStrip([netRow({m:'GET',p:'/api/v1/products',s:'200',src:null,until:1}),netRow({m:'GET',p:'/api/v1/products',s:'200',src:null,at:1,until:2}),
          netRow({m:'GET',p:'/api/v1/products',s:'200',src:null,at:2,until:3,note:'odpowiedź z handlera niżej'}),netRow({m:'GET',p:'/api/v1/products',s:'200',src:null,at:3})])},
    {id:'pierwszy-mock',chapter:1,title:'Pierwszy mock',layout:'side',seconds:60,reveals:1,field:{density:'sparse',calm:.3},
      point:'Mock rejestrujemy przed goto(), bo request wychodzi podczas nawigacji.',
      notes:'S01L06. Pierwszy test na mocku. page.route() przechwytuje GET /api/v1/products i oddaje tablicę z generatora.\nKlik. Kolejność ma znaczenie. Mock musi być zarejestrowany przed goto(), bo aplikacja wysyła żądanie o listę właśnie podczas nawigacji.',
      html:heading('Pierwszy mock')+body('side',shotFrame('products-list')+'<div class="stack-v">'+
        smallCode(['await page.route(',"  '**/api/v1/products',",'  (route) => route.fulfill({ json: products })',');','await productsPage.goto();'])+
        callout({title:'Najpierw route, potem goto',text:'Request o listę wychodzi już podczas nawigacji.',step:1})+'</div>')},
    loopSlide({id:'petla-1',chapter:1,title:'Test, który zakładał kolejność',lesson:'S01L06',seconds:90,
      texts:['Pierwszy test na mocku, cURL z Network w prompcie','Asercja porównuje pierwszy produkt z pierwszą kartą','UI sortuje alfabetycznie, test jest czerwony','Copy prompt z UI Mode, wyszukiwanie po nazwie','Zielony test niezależny od sortowania'],
      point:'Usuwamy fałszywe założenie z testu, zamiast tylko doprowadzać go do zielonego.',
      notes:'Pierwsza pętla pracy z agentem. Zlecenie to pierwszy test na mocku, a w prompcie prawdziwe żądanie skopiowane z Network jako cURL.\nKlik. Propozycja agenta porównuje pierwszy produkt z tablicy z pierwszą kartą na stronie.\nKlik. Interfejs sortuje listę alfabetycznie, więc test pada.\nKlik. Błąd z UI Mode kopiujemy przez Copy prompt. Wybieramy wyszukiwanie produktu po nazwie i powstaje productByName().\nKlik. Test przechodzi niezależnie od sortowania. Usunęliśmy fałszywe założenie, a nie tylko zazieleniliśmy test.',
      extra:reveal(4,smallCode(['productByName(name: string): Locator {','  return this.productNames.filter({ hasText: name });','}']),'loop-extra')}),
    {id:'trzy-pytania',chapter:1,title:'Po każdej zmianie agenta',layout:'questions',seconds:50,reveals:2,field:{density:'sparse',calm:.4},
      point:'Trzy pytania po każdej zmianie agenta.',
      notes:'Z preworku kursu. Po każdej zmianie agenta zadaję trzy pytania. Odsłaniaj je po kolei.\nTo rytm całego tygodnia: zadanie, wykonanie, weryfikacja.',
      html:heading('Po każdej zmianie agenta')+'<ol class="questions" data-move>'+
        ['Czy agent zrobił dokładnie to, o co prosiłem?','Czy nie zmienił przy okazji czegoś, czego nie powinien ruszać?','Jak mogę samodzielnie potwierdzić, że rozwiązanie działa?']
          .map((q,i)=>'<li'+(i?' class="reveal" data-reveal="'+i+'"':'')+'><b>'+(i+1)+'</b><span data-edit>'+q+'</span></li>').join('')+'</ol>'},
    {id:'warto',chapter:1,title:'Kiedy warto, kiedy nie',layout:'grid',seconds:50,reveals:1,field:{density:'sparse',calm:.4},
      point:'Mock usuwa z testu backend, więc nie używamy go tam, gdzie backend jest sednem sprawdzenia.',
      notes:'Kiedy warto: usługi firm trzecich, API, które jeszcze nie powstało, symulacja błędów i scenariusze uruchamiane wiele razy.\nKlik. Kiedy nie warto: krytyczna logika backendu, zgodność z żywym API, rzeczywiste opóźnienie sieci. Wtedy dubler usunąłby z testu dokładnie to, co chcemy sprawdzić. Do tego dochodzi koszt utrzymania mocków.',
      html:heading('Kiedy '+kw('WARTO','green')+' a kiedy '+kw('NIE WARTO','rose'))+body('cols-2 mid',
        card({bar:'green',title:'Warto',extra:'<ul class="ticks"><li>usługi firm trzecich</li><li>API, którego jeszcze nie ma</li><li>symulacja błędów</li><li>scenariusze powtarzane wiele razy</li></ul>'})+
        card({bar:'rose',title:'Nie warto',step:1,extra:'<ul class="ticks no"><li>krytyczna logika backendu</li><li>zgodność z żywym API</li><li>rzeczywiste opóźnienie sieci</li><li>utrzymanie droższe niż zysk</li></ul>'}))}
  ];

  const ch2=[
    chapterSlide({chapter:2,id:'rozdzial-2',title:'Dane na zawołanie',sub:'Faker, HAR i migawka kontraktu',lessons:['S01L02','S01L03','S02L01','S02L04'],
      point:'Skąd biorą się dane dla dublera.',notes:'Dubler potrzebuje danych. Trzy źródła: generator, nagranie HAR i oczyszczony JSON.'}),
    {id:'faker-200',chapter:2,title:'200 produktów jedną funkcją',layout:'side',seconds:70,reveals:1,field:{density:'sparse',calm:.4},
      point:'Stan, którego na żywym backendzie nie ma, generator tworzy jedną funkcją.',
      notes:'Prawdziwa aplikacja z kursu, a na liście 200 produktów z generatora. Na żywym backendzie jest ich 8.\nKlik. Ręczne dodanie dwustu rekordów przez panel administracyjny nie ma większego sensu, skoro w teście możemy utworzyć je jedną funkcją. To zdanie z lekcji S01L02.',
      html:heading('200 produktów jedną funkcją')+body('side',shotFrame('products-200',{spots:zoomKey('products-200','summary',{x:700,y:430,scale:1.8})})+
        '<div class="stack-v"><div class="big-num"><b data-count="200">200</b><span data-edit>produktów z generatora</span></div>'+smallCode(['generateProducts(200)'],'one-line')+
        reveal(1,quote('Ręczne dodanie dwustu rekordów przez panel administracyjny nie ma większego sensu.'))+'</div>')},
    {id:'faker-dane',chapter:2,title:'Losowe, ale zgodne z kontraktem',layout:'faker',seconds:70,reveals:2,field:{density:'sparse',calm:.3},
      point:'Generator losuje to, co nieistotne, a test ustawia to, co sprawdza.',
      notes:'Generator powstał na podstawie prawdziwej odpowiedzi z panelu Network, więc agent nie zgadywał nazw pól ani typów.\nPola z Fakera zmieniają się przy każdym wywołaniu. Kategoria pochodzi z enuma znanego aplikacji.\nKlik. overrides: test ustawia dokładnie te pola, które sprawdza, na przykład nazwę i cenę laptopa.\nKlik. createdAt i updatedAt mają tę samą wartość, tak jak w prawdziwej odpowiedzi. Skąd ta poprawka, zobaczymy w pętli z agentem.',
      html:heading('Losowe, ale zgodne z kontraktem')+
        '<p class="faker-call" data-move>'+mono("generateProduct(1, { name: 'Mock Laptop', price: 100.5 })")+'</p>'+
        '<div class="faker-card" data-move>'+[['id','1','arg'],['name',"'Mock Laptop'",'test'],['description',"'Ergonomic Steel Chair…'",'faker'],['price','100.5','test'],['stockQuantity','137','faker'],['category',"'Gaming'",'faker'],['createdAt',"'2026-03-14T09:12…'",'date'],['updatedAt',"'2026-03-14T09:12…'",'date']]
          .map(([k,v,t])=>'<div class="fk fk-'+t+'"><span class="k">'+k+'</span><span class="v" data-field="'+k+'">'+esc(v)+'</span></div>').join('')+'</div>'+
        '<div class="faker-legend">'+chip('z Fakera','grey')+'<span class="reveal" data-reveal="1">'+chip('z testu','green')+'</span><span class="reveal" data-reveal="2">'+chip('jedna data','amber')+'</span></div>'},
    loopSlide({id:'petla-2',chapter:2,title:'Druga para oczu',lesson:'S01L02 i S01L03',seconds:90,
      texts:['Generator na podstawie prawdziwej odpowiedzi z Network','Działający kod, który przechodzi typecheck','Dwa wywołania faker.date.past(), więc updatedAt bywa przed createdAt','Jedna zmienna dateInThePast na obie daty','Dane zgodne z prawdziwą odpowiedzią'],
      point:'Agent poproszony o analizę znalazł błąd znaczenia danych, którego typecheck nie widzi.',
      notes:'Zlecenie z S01L02: generator produktów, w prompcie prawdziwy JSON z panelu Network.\nKlik. Propozycja przechodzi typecheck. Część poprawek robię ręcznie, na przykład zapis kluczy enuma i prostszą pętlę.\nKlik. W S01L03 proszę agenta o analizę: Check logic of this generator mock file. Agent wskazuje, że dwa niezależne wywołania faker.date.past() mogą dać datę aktualizacji wcześniejszą niż datę utworzenia.\nKlik. Poprawka to jedna zmienna na obie daty.\nKlik. Dane mają ten sam kształt co prawdziwa odpowiedź, w której obie daty są równe. Agent zadziałał jak druga para oczu, ale jego sugestia to informacja do oceny, nie polecenie.',
      extra:reveal(3,smallCode(['const dateInThePast = faker.date.past().toISOString();','createdAt: dateInThePast,','updatedAt: dateInThePast,']),'loop-extra')}),
    {id:'pulapki',chapter:2,title:'Losowość też ma kontrakt',layout:'grid',seconds:60,reveals:1,field:{density:'sparse',calm:.4},
      point:'Losowe dane muszą mieścić się w regułach aplikacji i API.',
      notes:'Dwie pułapki z rejestracji i checkoutu.\nImię Ada ma 3 znaki. Walidacja formularza blokuje takie imię, a test pada jako losowy timeout. Generator dopełnia imiona do 4 znaków już przy tworzeniu.\nKlik. Kod pocztowy. Kontrakt API wymaga wzorca #####. generateAddress() tworzy go w tym formacie, inaczej losowe dane kończyłyby się odpowiedzią 400.',
      html:heading('Losowość też ma kontrakt')+body('cols-2 mid',
        card({bar:'amber',title:'Imię „Ada”',text:'3 znaki, formularz blokuje, test pada jako losowy timeout',extra:'<p class="ex">'+mono('dopełnienie do 4 znaków')+'</p>'})+
        card({bar:'blue',title:'Kod pocztowy',text:'kontrakt API wymaga wzorca #####',step:1,extra:'<p class="ex">'+mono("faker.location.zipCode('#####')")+'</p>'}))},
    {id:'har',chapter:2,title:'Nagrywamy ruch do HAR',layout:'har',seconds:90,reveals:1,field:{density:'sparse',calm:.35},
      point:'HAR zapisuje ruch, który naprawdę przeszedł w teście, także zamockowany.',
      notes:'HAR to plik JSON z ruchem między przeglądarką a serwerem. Fixture nagrywa go dla każdego testu do katalogu wyników.\nKlik. Pierwsze nagranie zapisało odpowiedzi, które podstawił page.route(). Najpierw nagraliśmy własne mocki. Technicznie poprawne, tylko nie tego szukaliśmy. Prawdziwy wycinek dał dopiero osobny test bez mocka.\nNagranie z uwierzytelnionej sesji waży kilka megabajtów i zawiera ciasteczka oraz tokeny. Katalog src/hars trafia do .gitignore.',
      html:heading('Nagrywamy ruch do HAR')+
        node('browser','Przeglądarka')+'<i class="lane-line lane-a"></i>'+node('rec','<i class="rec-dot"></i><span class="mono">network.har</span>','rec')+'<i class="lane-line lane-b"></i>'+node('api','Backend','api',{0:'',1:'cut'})+
        // Step 0 records the real backend; step 1 is the first recording, where a mock answered and nothing reached the backend.
        lit('lane-a')+cut('lane-b',{0:'off',1:'on'})+lit('lane-b',{0:'on',1:'off'})+block('block-b',{0:'off',1:'on'})+
        smallCode(['recordHar: {',"  path: testInfo.outputPath('network.har'),","  mode: 'minimal',","  content: 'embed',",'}'],'har-code')+
        '<div class="har-notes">'+reveal(1,callout({title:'Najpierw nagraliśmy własne mocki',text:'HAR zapisuje to, co przeszło w teście, także odpowiedzi z page.route().'}))+'</div>'},
    loopSlide({id:'petla-3',chapter:2,title:'Skill, który chciał posprzątać za dużo',lesson:'S02L04',seconds:80,
      texts:['Skill har-to-mock odświeża products.json z prawdziwego API','Usunąć replay z HAR razem z nagrywaniem diagnostycznym','Nagranie HAR per test jest potrzebne do diagnozy','Replay znika, nagranie zostaje','Whitelist pól, czysty products.json w diffie'],
      point:'Skill jest instrukcją dla agenta, nie systemem uprawnień.',
      notes:'Zlecenie z S02L04: zapisać procedurę odświeżania mocka jako skill har-to-mock.\nKlik. Agent proponuje usunięcie replayu z HAR razem z konfiguracją nagrywania.\nKlik. Nagranie per test przydaje się w diagnostyce. Zobaczymy to w rozdziale 07.\nKlik. Zatrzymujemy agenta i precyzujemy decyzję. Bezpośredni replay znika, nagranie diagnostyczne zostaje. Nawet sensownie brzmiący plan trzeba przeczytać przed akceptacją.\nKlik. Tymczasowy spec nagrywa odpowiedź, skrypt przepisuje tylko dozwolone pola, a w repozytorium zostaje czysty products.json. Po zadaniu i tak sprawdzamy git status i diff.',
      extra:reveal(4,quote('Skill jest instrukcją dla agenta, nie systemem uprawnień.'),'loop-extra')}),
    {id:'trzy-zrodla',chapter:2,title:'Trzy źródła danych',layout:'grid',seconds:50,reveals:1,field:{density:'sparse',calm:.4},
      point:'Każde źródło daje dublerowi inny materiał, a JSON pozostaje migawką kontraktu.',
      notes:'Generator daje pełną kontrolę nad przypadkami brzegowymi. HAR odtwarza wycinek prawdziwej komunikacji. Oczyszczony JSON to mała migawka, którą przejrzysz w diffie.\nKlik. Świeższy JSON także może się zestarzeć. To kontrolowana migawka kontraktu i do tego problemu wracamy w rozdziale 05.',
      html:heading('Trzy źródła danych')+body('cols-3 mid',
        card({bar:'purple',title:'Faker',text:'pełna kontrola, przypadki brzegowe'})+card({bar:'blue',title:'HAR',text:'wycinek prawdziwej komunikacji'})+card({bar:'green',title:'products.json',text:'mała migawka do przeglądu w diffie'}))+
        reveal(1,callout({title:'Migawka kontraktu',text:'Świeższy JSON także może się zestarzeć.'}),'bottom-callout')}
  ];

  const ch3=[
    chapterSlide({chapter:3,id:'rozdzial-3',title:'Gdy sieć zawodzi',sub:'Błędy HTTP, zerwane połączenia i stany przejściowe',lessons:['S03L03','S03L04','S04L01','S05L03'],
      point:'Kontrolowane awarie zamiast czekania, aż zdarzą się same.',notes:'Rozdział o awariach: błędy HTTP, zerwane połączenia i stany, które trwają ułamek sekundy.'}),
    {id:'kody',chapter:3,title:'Każdy kod to inna scena',layout:'hook',seconds:110,reveals:3,net:true,field:{density:'sparse',calm:.4},
      point:'Każdy status daje inną reakcję UI, a scenariusze bierzemy z kontraktu.',
      notes:'Prawdziwe ekrany aplikacji z kursu, statusy podstawione przez page.route().\n500 i 404 na liście produktów dają ten sam ekran po 4 próbach.\nKlik. 401 na /users/me przenosi użytkownika na /login.\nKlik. 200 ze stockQuantity równym 0 to też negatywny stan, tylko biznesowy. Produkt jest, ale nie można go kupić.\nKlik. Skąd brać kody? Z kontraktu. Skill cover-page-with-mocks czyta /v3/api-docs. POST /api/v1/orders dokumentuje 400, 401, 404 i 409. Nie wymyślamy 503, którego API nie zwraca.',
      html:heading('Każdy kod to inna scena')+
        [['Error loading products po 4 próbach.','products-error',null,1,{x:336,y:287,w:912,h:122},{x:40,y:440,scale:1.3}],
         ['Przekierowanie na /login.','login-401',1,2,{x:83,y:216,w:493,h:62},{x:295,y:560,scale:1.4}],
         ['Stan biznesowy, nie awaria.','details-out-of-stock',2,null,{x:958,y:376,w:252,h:64},{x:60,y:520,scale:2.2}]]
          .map(([t,shot,at,until,region,place],i)=>'<div class="hook-cap '+cls(at,until)+'"'+steps(at,until)+'><span class="hook-count">'+(i+1)+' / 3</span><p class="hook-line" data-edit>'+t+'</p></div>'+
            '<figure class="hook-scene '+cls(at,until)+'"'+steps(at,until)+'>'+shotFrame(shot,{spots:zoom(shot,region,place)})+'</figure>').join('')+
        reveal(3,callout({title:'Kody z kontraktu',text:'POST /orders dokumentuje 400, 401, 404 i 409. Nie wymyślamy 503, którego API nie zwraca.'}),'hook-punch')+
        netStrip([netRow({m:'GET',p:'/api/v1/products',s:'500',src:null,until:1,note:'404 daje ten sam ekran'}),netRow({m:'GET',p:'/api/v1/users/me',s:'401',src:null,at:1,until:2}),
          netRow({m:'GET',p:'/api/v1/products/1',s:'200',src:null,at:2,note:'stockQuantity: 0'})])},
    loopSlide({id:'petla-4',chapter:3,title:'Najpierw obserwacja, potem asercja',lesson:'S03L04',seconds:100,
      texts:['Testy dla 404, 500 i 401','Agent sprawdza każdy stan przez Playwright MCP','Obok błędu: 0 products across 1 categories','Zgłaszamy bug, nie utrwalamy go w asercji','Asercje z obserwacji, limit 20_000 pod 4 próby'],
      point:'Asercje pochodzą z zaobserwowanego zachowania, a znaleziony błąd nie trafia do oczekiwań testu.',
      notes:'Zlecenie z S03L04: 404 i 500 na liście produktów, 401 na bieżącym użytkowniku.\nKlik. Agent nie zaczyna od asercji. Otwiera aplikację przez Playwright MCP i obserwuje każdy stan.\nKlik. Przy błędzie produktów podsumowanie pokazuje 0 products across 1 categories obok Error loading categories. To błąd frontendu.\nKlik. Zgłaszamy go, ale nie utrwalamy jedynki jako oczekiwanego zachowania. Przy okazji wychodzi, że szerszy wzorzec na /users złapałby też signin i zepsułby fixture, więc powstaje apiRoute() dla dokładnych ścieżek.\nKlik. Asercje pochodzą z obserwacji. Błąd pojawia się po około 7,5 s, bo frontend robi 4 próby. Limit 20_000 jest dopasowany do zachowania aplikacji, a nie maskuje niestabilności.',
      extra:reveal(2,'<div class="loop-shot">'+shotFrame('products-error',{spots:zoomKey('products-error','summary',{x:600,y:470,scale:2.2})})+'</div>','loop-extra loop-extra-shot')}),
    byId['siec-500-abort'],
    {id:'pociag',chapter:3,title:'Pociąg wyjeżdża z tunelu',layout:'attempts',seconds:70,reveals:1,net:true,field:{density:'sparse',calm:.4},
      point:'Licznik w domknięciu: dwa razy abort, za trzecim razem dane.',
      notes:'S04L01. Pociąg wyjeżdża z tunelu. Licznik w domknięciu przerywa dwie pierwsze próby, a trzecia dostaje produkty z products.json.\nKażde wywołanie metody ma własny licznik, więc stan nie przechodzi między testami.\nKlik. Test może tym razem czekać na odpowiedź 200 i sprawdzić osiem produktów bez komunikatu o błędzie.',
      html:heading('Pociąg wyjeżdża z tunelu')+
        node('browser','Przeglądarka')+'<i class="lane-line lane-a"></i>'+node('route','<span class="mono">page.route()</span>')+
        '<div class="attempts" data-move><span class="att att-fail" data-node="att-1">1 · abort</span><span class="att att-fail" data-node="att-2">2 · abort</span><span class="att att-ok" data-node="att-3">3 · 200</span></div>'+
        smallCode(['let attempts = 0;','await page.route(apiRoute(apiEndpoints.products),','  (route) => {','    attempts += 1;','    return attempts <= 2','      ? route.abort()','      : route.fulfill({ path: productsMockPath });','  });'],'attempts-code')+
        reveal(1,shotFrame('products-list'),'attempts-shot')+
        netStrip([netRow({m:'GET',p:'/api/v1/products',s:'(failed)',src:null,count:'×2'}),netRow({m:'GET',p:'/api/v1/products',s:'200',src:null})])},
    {id:'bramka',chapter:3,title:'Bramka zamiast waitForTimeout',layout:'gate',seconds:90,reveals:2,net:true,field:{density:'sparse',calm:.35},
      point:'Test sam zwalnia odpowiedź, więc asercja trafia dokładnie w stan przejściowy.',
      notes:'Stan przejściowy trwa ułamek sekundy. Zamiast zgadywać waitForTimeout, test trzyma odpowiedź w bramce.\nPrawdziwy checkout: POST /api/v1/orders czeka, przycisk pokazuje Processing... i jest zablokowany.\nKlik. Test sprawdza ten stan i dopiero wtedy wywołuje releaseOrder(). Request wychodzi z bramki i dostaje odpowiedź z mocka.\nKlik. createGate() to kilka linii w helperze. Nie ma twardego czekania ani zgadywania, czy 2 sekundy wystarczą.',
      html:heading('Bramka zamiast <span class="mono">waitForTimeout</span>')+body('side gate-body',shotFrame('checkout-processing',{spots:hotspot('checkout-processing','submit','submit')})+
        '<div class="stack-v">'+smallCode(['const releaseOrder =','  await mockPlaceOrderPending(page, order);','await checkoutPage.placeOrder();','await expect(checkoutPage.buttons.placeOrder)',"  .toHaveText('Processing...');",'releaseOrder();'])+
        reveal(2,smallCode(['export function createGate() {','  let release = () => {};','  const wait = new Promise((resolve) => {','    release = resolve;','  });','  return { wait, release };','}']))+'</div>')+
        node('gate','bramka','gate')+
        netStrip([netRow({m:'POST',p:'/api/v1/orders',s:'',src:null,until:1,note:'czeka w bramce'}),netRow({m:'POST',p:'/api/v1/orders',s:'201',src:null,at:1})])},
    {id:'route-fetch',chapter:3,title:'Prawdziwa odpowiedź, jedno pole z testu',layout:'side',seconds:70,reveals:1,field:{density:'sparse',calm:.3},
      point:'route.fetch() bierze prawdziwą odpowiedź, a test podmienia tylko jedno pole.',
      notes:'S04L01. Hybryda: route.fetch() pobiera prawdziwy produkt z API, a test nadpisuje tylko stockQuantity na 0. Reszta danych jest prawdziwa.\nKlik. Ten test zależy od żywego API, dlatego ma osobny spec productDetailsRealApi.spec.ts. Wrócimy do niego przy quizie w rozdziale 05.',
      html:heading('Prawdziwa odpowiedź, jedno pole z testu')+body('side',shotFrame('details-out-of-stock',{spots:zoomKey('details-out-of-stock','stock',{x:690,y:500,scale:2})})+
        '<div class="stack-v">'+smallCode(['const response = await route.fetch();','const product = await response.json();','await route.fulfill({','  response,','  json: { ...product, stockQuantity: 0 },','});'])+
        callout({title:'Osobny spec',text:'Ten test zależy od żywego API.',step:1})+'</div>')}
  ];

  const ch4=[
    chapterSlide({chapter:4,id:'rozdzial-4',title:'Mock, który pamięta',sub:'Koszyk ze stanem, kolejność tras i jedno logowanie zamiast 29',lessons:['S04L02','S04L03','S04L04'],
      point:'Mock może pamiętać, co zrobiły wcześniejsze requesty.',notes:'Do tej pory każdy mock odpowiadał zawsze tak samo. Koszyk wymaga pamięci między requestami.'}),
    {id:'koszyk-api',chapter:4,title:'Mapa koszyka z cart.har',layout:'grid',seconds:40,reveals:1,field:{density:'sparse',calm:.3},
      point:'Najpierw mapa endpointów z nagrania, potem mock.',
      notes:'S04L02. Tymczasowy spec nagrywa cart.har o wadze około 13 MB. Z tego nagrania powstaje mapa API koszyka, a sam plik zostaje poza repozytorium.\nKlik. Pułapka z pracy domowej S03L05. Po pierwszym dodaniu przycisk zmienia się na Update Cart i wysyła PUT, nie POST.',
      html:heading('Mapa koszyka z <span class="mono">cart.har</span>')+body('cols-2 cart-map','<div class="endpoints" data-move>'+
          [['GET','/api/v1/cart','stan koszyka'],['POST','/api/v1/cart/items','dodanie pozycji'],['PUT','/api/v1/cart/items/{id}','zmiana ilości'],['DELETE','/api/v1/cart/items/{id}','usunięcie pozycji'],['DELETE','/api/v1/cart','wyczyszczenie']]
            .map(([m,p,t])=>'<div class="ep">'+verb(m)+mono(p)+'<span data-edit>'+t+'</span></div>').join('')+'</div>'+
          '<div class="stack-v reveal" data-reveal="1">'+shotFrame('details-added')+callout({title:'Po pierwszym dodaniu PUT',text:'Update Cart wysyła PUT, nie POST.',edge:'rose'})+'</div>')},
    byId['koszyk-kod'],
    byId['koszyk-stan'],
    loopSlide({id:'petla-5',chapter:4,title:'Audyt po tygodniu pracy',lesson:'S04L02 i S04L03',seconds:60,
      texts:['Mock koszyka ze stanem i 9 scenariuszy','9 zielonych testów','Gałąź POST bez testu, waitForTimeout(1500)','Audyt bez zmian w plikach, potem poprawki','34 testy, trace przy błędzie, bez 77 MB HAR-ów'],
      point:'Zielone testy nie są dowodem, że kod jest dobry.',
      notes:'Zlecenie z S04L02: mock koszyka ze stanem i scenariusze koszyka.\nKlik. Propozycja: 9 zielonych testów.\nKlik. Agent sam przyznaje, że gałąź POST nie ma testu. W jednym teście zostaje waitForTimeout(1500) jako okno obserwacji. Zostawiamy to jako dług.\nKlik. S04L03 to audyt. Prompt kończy się zdaniem: Nie zmieniaj jeszcze żadnego pliku. Agent znajduje trace on-first-retry przy retries 0, czyli trace, który nigdy nie powstaje. Znajduje asercję schowaną w if i twarde czekanie.\nKlik. Po poprawkach jest 34 testy, trace przy błędzie, a zielone przebiegi nie zostawiają 77 MB HAR-ów. Audyt złapał też moją literówkę w extenstions.json. Agent nie ma monopolu na pomyłki.'}),
    {id:'lifo',chapter:4,title:'Kolejność rejestracji ma znaczenie',layout:'lifo',seconds:70,reveals:2,field:{density:'sparse',calm:.35},
      point:'Ostatnio zarejestrowana trasa sprawdza request pierwsza, a fallback() oddaje go niżej.',
      notes:'S05L03, checkout. Najpierw rejestrujemy mock koszyka, a nad nim bramkę, która wstrzymuje odpowiedź.\nKlik. Request trafia najpierw do bramki, bo trasy działają LIFO. Po release() bramka robi fallback() i request trafia do mocka koszyka.\nKlik. Po odwróceniu kolejności mockCart() odpowiada od razu, a bramka nic nie wstrzymuje. Test nie zobaczy stanu ładowania. Gdyby pod bramką nie było żadnego mocka, fallback() trafiłby do sieci. W CLAUDE.md zapisaliśmy regułę: kolejność rejestracji w specu jest nośna.',
      html:heading('Kolejność rejestracji ma znaczenie')+node('browser','Przeglądarka')+
        '<div class="lifo-stack until" data-until="2" data-node="stack-ok"><div class="handler" data-node="gate"><b>suspendCartResponse()</b><span data-edit>zarejestrowany drugi, sprawdza pierwszy</span></div><div class="handler" data-node="cart"><b>mockCart()</b><span data-edit>zarejestrowany pierwszy</span></div></div>'+
        '<div class="lifo-stack reveal" data-reveal="2" data-node="stack-bad"><div class="handler" data-node="cart2"><b>mockCart()</b><span data-edit>odpowiada od razu</span></div><div class="handler idle" data-node="gate2"><b>suspendCartResponse()</b><span data-edit>nigdy nie dostaje requestu</span></div></div>'+
        '<div class="lifo-note">'+reveal(1,callout({title:'fallback() schodzi niżej',text:'Po release() bramka oddaje request do mocka koszyka.',edge:'blue'}))+
          reveal(2,callout({title:'Odwrócona kolejność',text:'Bramka nic nie wstrzymuje, a bez mocka pod spodem fallback() trafia do sieci.',edge:'rose'}))+'</div>'},
    {id:'storage',chapter:4,title:'Z 29 logowań do 2',layout:'logins',seconds:50,reveals:1,field:{density:'sparse',calm:.4},
      point:'storageState daje dwa logowania na przebieg zamiast logowania w każdym teście.',
      notes:'S04L04. Na czterech workerach fixture logował osobno 29 z 34 testów. API odpowiedziało 429 Too many requests.\nKlik. globalSetup loguje klienta i admina przez API, zapisuje sesje do plików, a testy dostają gotowy stan przeglądarki. Zamiast 29 logowań są 2. Pliki z tokenami są w .gitignore. Czas przebiegu się nie poprawił, zysk to mniej logowań.',
      html:heading('Z 29 logowań do 2')+'<div class="logins" data-move><div class="login-grid until" data-until="1">'+Array.from({length:29},()=>'<i class="li"></i>').join('')+'</div>'+
        '<div class="login-grid reveal" data-reveal="1"><i class="li ok"></i><i class="li ok"></i></div>'+
        '<p class="login-num"><b class="until" data-until="1">29</b><b class="reveal" data-reveal="1">2</b><span data-edit>logowania na przebieg</span></p></div>'+
        '<div class="chips-row login-chips"><span class="until" data-until="1">'+chip('429 Too many requests','rose')+'</span></div>'}
  ];

  const ch5=[
    chapterSlide({chapter:5,id:'rozdzial-5',title:'Kontrakt',sub:'Mock nie wie, że backend zmienił zdanie',lessons:['S02L04','S05L03','S05L06'],
      point:'Zgodność z kontraktem trzeba sprawdzać osobno.',notes:'Najważniejsza cena kontroli. Mock zwraca to, co mu każemy, nawet gdy backend już odpowiada inaczej.'}),
    {id:'quiz',chapter:5,title:'84 zielone testy',layout:'quiz',seconds:60,reveals:1,field:{density:'sparse',calm:.3},
      point:'Pytanie do widowni.',
      notes:'Pytanie do widowni, niech odpowiadają na czacie.\nKońcowy zestaw z S05L06 ma 84 zielone testy. Backend zmienia nazwę pola stockQuantity.\nKlik. W ilu z tych 84 testów asercja zależy od prawdziwej odpowiedzi API zawierającej to pole? Daj chwilę na odpowiedzi.',
      html:heading('84 zielone testy')+'<div class="quiz-wrap">'+dots([[84,'green']])+'<div class="quiz-text"><p class="quiz-q" data-edit>Backend zmienia nazwę pola '+mono('stockQuantity')+'.</p>'+
        reveal(1,'<p class="quiz-q2" data-edit>W ilu z tych 84 testów asercja zależy od prawdziwej odpowiedzi API z tym polem?</p>')+'</div></div>'},
    {id:'quiz-odpowiedz',chapter:5,title:'0 z 84',layout:'quiz',seconds:100,reveals:2,field:{density:'sparse',calm:.3},
      point:'Zestaw na mockach nie ma jak zauważyć zmiany kontraktu.',
      notes:'Odpowiedź: 0 z 84. To wynik analizy kodu z kursu, nie pomiar. Tabela test po teście jest w notes/drift-analysis.md.\nKlik. 76 testów dostaje produkty wyłącznie z mocków. 7 testów logowania i nawigacji dotyka żywego backendu, ale nie sprawdza danych produktów. 1 test, productDetailsRealApi, dostaje prawdziwą odpowiedź z tym polem, ale sam nadpisuje stockQuantity na 0, więc jego asercja zależy od wartości z testu.\nKlik. Zielony zestaw potwierdza zachowanie frontendu dla danych z mocków. O zgodności z API nic nie mówi. To nie wada tych testów, tylko granica techniki.',
      html:heading('0 z 84')+'<div class="quiz-wrap" data-verdicts="tak:0,nie:84,nierozstrzygalne:0">'+
        '<div class="dots-stack"><div class="until" data-until="1">'+dots([[84,'green']])+'</div><div class="reveal" data-reveal="1">'+dots([[76,'green'],[7,'blue'],[1,'amber']])+'</div></div>'+
        '<div class="quiz-text"><p class="quiz-big" data-edit>0 z 84</p><p class="quiz-note" data-edit>wynik analizy kodu z kursu, nie pomiar</p>'+
        reveal(1,'<ul class="legend"><li class="lg-green"><b>76</b><span data-edit>dane wyłącznie z mocków</span></li><li class="lg-blue"><b>7</b><span data-edit>żywy backend, asercje bez produktów</span></li><li class="lg-amber"><b>1</b><span data-edit>prawdziwa odpowiedź, pole nadpisane w teście</span></li></ul>')+'</div></div>'+
        reveal(2,callout({title:'Granica techniki',text:'Zielony zestaw potwierdza zachowanie frontendu dla danych z mocków. O zgodności z API nic nie mówi.'}),'bottom-callout')},
    {id:'api-docs',chapter:5,title:'Kontrakt leży pod /v3/api-docs',layout:'grid',seconds:70,reveals:1,field:{density:'sparse',calm:.3},
      point:'Skill czyta kontrakt przed UI i bierze z niego mutacje do zablokowania oraz kody błędów.',
      notes:'W kursie kontrakt czytał agent. Faza 2 skilla cover-page-with-mocks: przed dotknięciem UI pobierz /v3/api-docs.\nKlik. Z kontraktu brały się trzy rzeczy: lista mutacji do zablokowania, udokumentowane kody błędów do scenariuszy i formaty danych, na przykład kod pocztowy #####. To ręczna praktyka, nie automatyczna kontrola.',
      html:heading('Kontrakt leży pod <span class="mono">/v3/api-docs</span>')+smallCode(["const spec = await (await fetch('/v3/api-docs')).json();",'Object.keys(spec.paths)   // ścieżki i metody'],'wide-code')+
        reveal(1,body('cols-3 low',card({bar:'rose',title:'Mutacje do blokady',text:'POST /orders, zapisy admina'})+card({bar:'amber',title:'Kody błędów',text:'POST /orders: 400, 401, 404, 409'})+card({bar:'blue',title:'Formaty danych',text:'kod pocztowy #####'})))},
    {id:'dryf',chapter:5,title:'Dryf, który już jest',layout:'grid',seconds:70,reveals:1,field:{density:'sparse',calm:.3},
      point:'Frontend wysyła pole roles, którego nie ma w UserRegisterDto.',
      notes:'Prawdziwy przykład z kursu. Formularz rejestracji wysyła roles z wartością ROLE_CLIENT.\nKlik. W kontrakcie OpenAPI UserRegisterDto ma tylko username, email, password, firstName i lastName. Pola roles tam nie ma. Test rejestracji sprawdza, że frontend wysyła roles, bo tak robi aplikacja. Mock nie wie, czy backend tego oczekuje. Zapisaliśmy to w CLAUDE.md jako znaną rozbieżność.',
      html:heading('Dryf, który już jest')+body('cols-2 mid drift',
        '<div class="json-card" data-move><p class="json-title">'+mono('POST /api/v1/users/signup')+' · frontend</p>'+['username','email','password','firstName','lastName'].map(k=>'<div class="jk">'+k+'</div>').join('')+'<div class="jk jk-extra">roles: [\'ROLE_CLIENT\']</div></div>'+
        '<div class="json-card reveal" data-reveal="1" data-move><p class="json-title">'+mono('UserRegisterDto')+' · OpenAPI</p>'+['username','email','password','firstName','lastName'].map(k=>'<div class="jk">'+k+'</div>').join('')+'<div class="jk jk-missing">brak roles</div></div>')},
    {id:'walidacja',chapter:5,title:'Mock kontra kontrakt',layout:'contract',seconds:110,reveals:2,field:{density:'sparse',calm:.2},
      point:'Walidacja mocków wykrywa rozbieżności struktury danych. Zachowanie systemu trzeba sprawdzić osobno.',
      notes:'To rozszerzenie poza kursem. Kilkanaście linii porównuje products.json ze schematem ProductDto z /v3/api-docs. Skrypt jest w notes/checkMocks.mjs.\nNa prawdziwym kontrakcie: 8 produktów zgodnych.\nKlik. Po symulowanej zmianie nazwy stockQuantity na stock: 16 rozbieżności, po dwie na każdy produkt.\nKlik. Ważne rozróżnienie. Taka kontrola wykrywa rozbieżności struktury: brak pola, pole spoza kontraktu, zły typ. Czy system zachowuje się poprawnie, trzeba sprawdzić osobno, na przykład kilkoma testami na żywym API.',
      html:heading('Mock kontra kontrakt')+chip('poza kursem','amber poza-top')+body('contract-body',
        smallCode(['const schema = spec.components.schemas.ProductDto.properties;','const products = JSON.parse(',"  await readFile('src/mocks/products.json', 'utf8'));",'for (const [i, product] of products.entries()) {','  for (const key of Object.keys(product))',"    if (!schema[key]) report(i, key, 'pole spoza kontraktu');",'  for (const key of Object.keys(schema))',"    if (!(key in product)) report(i, key, 'brak pola');",'  // … plus zgodność typów','}'])+
        terminal('node notes/checkMocks.mjs',[tLine.say('kontrakt z /v3/api-docs'),tLine.out('OK: 8 produktów zgodnych z ProductDto'),
          tLine.say('symulowana zmiana: stockQuantity → stock',1),tLine.out('[0] stockQuantity: pole spoza kontraktu',1,true),tLine.out('[0] stock: brak pola',1,true),tLine.out('… razem 16 rozbieżności',1,true)],'contract-term','Terminal'))+
        reveal(2,callout({title:'Co to wykrywa',text:'Rozbieżności struktury danych. Zachowanie systemu trzeba sprawdzić osobno.'}),'bottom-callout')},
    {id:'strategie',chapter:5,title:'Jak pilnować mocków',layout:'grid',seconds:70,reveals:3,field:{density:'sparse',calm:.3},
      point:'Każda strategia łapie inny rodzaj dryfu.',
      notes:'Cztery sposoby. Pierwsze dwa wykraczają poza kurs.\nTypy generowane z OpenAPI, na przykład przez openapi-typescript. Zmiana nazwy pola psuje typecheck generatora i mocków.\nKlik. Walidacja fixture’ów w CI, jak skrypt z poprzedniego slajdu.\nKlik. Odświeżanie migawek skillem har-to-mock z kursu.\nKlik. Kilka testów hybrydowych na żywym API z route.fetch(), jak test z rozdziału 03.',
      html:heading('Jak pilnować mocków')+body('cols-4 mid',
        card({bar:'purple',title:'Typy z OpenAPI',text:'zmiana pola psuje typecheck',extra:chip('poza kursem','amber poza')})+
        card({bar:'blue',title:'Walidacja w CI',text:'fixture’y kontra schemat',step:1,extra:chip('poza kursem','amber poza')})+
        card({bar:'green',title:'Odświeżanie migawek',text:'skill har-to-mock',step:2})+
        card({bar:'amber',title:'Testy hybrydowe',text:'route.fetch() na żywym API',step:3}))}
  ];

  const ch6=[
    chapterSlide({chapter:6,id:'rozdzial-6',title:'Od doświadczeń do reguł',sub:'CLAUDE.md, skille i hooki',lessons:['S01L03','S02L03','S03L02','S05L03','S05L04'],
      point:'Doświadczenia z pętli zapisujemy tam, gdzie zadziałają.',notes:'W pętlach widzieliśmy, co agent robi dobrze i gdzie się myli. Teraz o tym, gdzie te doświadczenia zapisywać.'}),
    {id:'mapa-regul',chapter:6,title:'Gdzie zapisać doświadczenie',layout:'grid',seconds:80,reveals:3,field:{density:'sparse',calm:.3},
      point:'CLAUDE.md informuje, skill prowadzi, hook działa przy zdarzeniu, kod testów blokuje.',
      notes:'Cztery miejsca o różnej sile.\nCLAUDE.md jest zawsze w kontekście. To informacja dla agenta, na przykład reguła kolejności tras.\nKlik. Skill to procedura ładowana na żądanie. har-to-mock odświeża migawkę produktów.\nKlik. Hook uruchamia kod przy skonfigurowanym zdarzeniu. Stop odpala typecheck i Biome, PreToolUse blokuje git push --force.\nKlik. Kod testów działa niezależnie od agenta. writeGuard blokuje zapisy w każdym teście.',
      html:heading('Gdzie zapisać doświadczenie')+body('cols-4 mid',
        card({bar:'blue',title:'CLAUDE.md',text:'informacja zawsze w kontekście',extra:'<p class="ex">'+mono('kolejność tras LIFO')+'</p>'})+
        card({bar:'purple',title:'Skill',text:'procedura ładowana na żądanie',step:1,extra:'<p class="ex">'+mono('har-to-mock')+'</p>'})+
        card({bar:'amber',title:'Hook',text:'kod przy zdarzeniu agenta',step:2,extra:'<p class="ex">'+mono('Stop: typecheck')+'</p>'})+
        card({bar:'green',title:'Kod testów',text:'blokada niezależna od agenta',step:3,extra:'<p class="ex">'+mono('writeGuard')+'</p>'}))},
    {id:'najpierw-zobacz',chapter:6,title:'Najpierw zobacz, potem zleć',layout:'side',seconds:70,reveals:2,field:{density:'sparse',calm:.3},
      point:'Agent ogląda aplikację przez Playwright MCP, zanim napisze lokator czy asercję.',
      notes:'Playwright MCP daje agentowi przeglądarkę. W S05L03 agent loguje się przez API, otwiera checkout, robi snapshot i sprawdza ruch sieciowy.\nKlik. Z ruchu widać, że część żądań o koszyk i produkty wychodzi dwa razy. To uwaga dla frontendu.\nKlik. Ze snapshotu agent wybiera data-testid. Przy checkoutcie znalazł powtórzone wartości i wybrał unikalne elementy potomne, żeby nie naruszyć trybu strict.',
      html:heading('Najpierw zobacz, potem zleć')+body('side',shotFrame('checkout-filled')+
        terminal('Playwright MCP',[tLine.call('playwright - browser_navigate (/checkout)'),tLine.call('playwright - browser_snapshot'),
          tLine.call('playwright - browser_network_requests',1),tLine.out('GET /api/v1/cart i GET /api/v1/products/1 po 2 razy',1),
          tLine.say('Powtórzone data-testid, wybieram unikalne elementy potomne.',2)],'mcp-term'))},
    {id:'claude-md',chapter:6,title:'CLAUDE.md rośnie',layout:'stats',seconds:70,reveals:1,field:{density:'sparse',calm:.3},
      point:'Plik ładowany zawsze rośnie, więc procedury przenosimy do skilli.',
      notes:'Liczba linii CLAUDE.md po kolejnych lekcjach: 89 na starcie, 592 na koniec tygodnia.\nKlik. Uczciwie: to więcej, niż sam zalecam. CLAUDE.md jest ładowany przy każdym zadaniu. Procedury potrzebne tylko czasem lepiej trzymać w skillach.',
      html:heading('CLAUDE.md rośnie')+'<div class="stats-wrap">'+bars([['dzień 1',89],['dzień 3',144],['dzień 4',240],['dzień 5',406],['koniec',592,'amber']],592)+
        '<p class="bars-cap">liczba linii w CLAUDE.md w kolejnych dniach kursu</p>'+reveal(1,callout({title:'Procedury do skilli',text:'CLAUDE.md ładuje się przy każdym zadaniu. To, co potrzebne czasem, trzymamy w skillach.'}),'stats-side')+'</div>'},
    {id:'skille',chapter:6,title:'5 skilli z tygodnia',layout:'skills',seconds:100,reveals:2,field:{density:'sparse',calm:.3},
      point:'Skill to procedura na żądanie, a jego description mówi agentowi, kiedy po niego sięgnąć.',
      notes:'Pięć skilli, razem około tysiąca linii. Każdy powstał z konkretnej pracy w lekcji.\nKlik. CLAUDE.md jest ładowany zawsze, skill na żądanie. Pole description odpowiada na pytanie: kiedy mam po to sięgnąć?\nKlik. Najdłuższa procedura, cover-page-with-mocks, ma 7 faz. Od eksploracji przez MCP i kontrakt OpenAPI po audyt backendu po zestawie.',
      html:heading('5 skilli z tygodnia')+'<div class="skills" data-move>'+[['api-login',151],['har-to-mock',216],['admin-login',112],['mock-api-errors',278],['cover-page-with-mocks',267]]
        .map(([n,l])=>'<div class="skill"><span class="mono">'+n+'</span><i style="--w:'+(l/278).toFixed(3)+'"></i><b>'+l+'</b></div>').join('')+'<p class="skills-cap">liczba linii w SKILL.md</p></div>'+
        reveal(1,callout({title:'description',text:'Odpowiada na pytanie: kiedy mam po to sięgnąć?',edge:'blue'}),'skills-callout')+
        reveal(2,phases([['Eksploracja','Playwright MCP','blue'],['Kontrakt','/v3/api-docs','purple'],['DOM','data-testid','blue'],['Stany','obserwacja UI','amber'],['Kod','mocki i specy','green'],['Podpięcie','fixtures, projekty','green'],['Audyt','stan backendu','rose']],'phases-7',{fixed:true}),'skills-phases')},
    {id:'hooki',chapter:6,title:'Hook uruchamia kod przy zdarzeniu',layout:'grid',seconds:110,reveals:3,field:{density:'sparse',calm:.3},
      point:'Hook działa przy skonfigurowanym zdarzeniu i dopasowaniu narzędzia. To bariera dla konkretnego przypadku.',
      notes:'S03L02. Dwa hooki z kursu.\nKlik. PreToolUse z dopasowaniem Bash(git push*). Skrypt blockForcePush.js dzieli komendę i blokuje -f oraz --force, a --force-with-lease przechodzi. Hook może zatrzymać wywołanie narzędzia, zanim Git dostanie polecenie.\nKlik. Stop. Gdy agent chce zakończyć turę, hook odpala typecheck i Biome. Przy błędzie kończy się kodem 2, a agent dostaje wynik i pracuje dalej.\nKlik. Precyzyjnie: hook uruchamia kod przy skonfigurowanym zdarzeniu i dopasowaniu narzędzia. To celowa bariera dla konkretnego przypadku, a nie pełny system bezpieczeństwa. Nie zastępuje uprawnień ani ochrony gałęzi.',
      html:heading('Hook uruchamia kod przy zdarzeniu')+body('cols-2 hooks',
        '<div class="stack-v reveal" data-reveal="1">'+card({bar:'amber',title:'PreToolUse',text:'może zatrzymać wywołanie narzędzia',extra:'<p class="ex">'+mono('if: Bash(git push*)')+'</p>'})+
          terminal('PreToolUse',[tLine.call('Bash(git push --force)',null,'rose'),tLine.out('PreToolUse:Bash hook error',null,true)])+'</div>'+
        '<div class="stack-v reveal" data-reveal="2">'+card({bar:'purple',title:'Stop',text:'może zatrzymać zakończenie pracy',extra:'<p class="ex">'+mono('typecheck && check, exit 2')+'</p>'})+
          terminal('Stop',[tLine.say('Gotowe.'),tLine.out('Stop hook: typecheck z błędem, exit 2',null,true),tLine.say('Poprawiam typ i sprawdzam ponownie.')])+'</div>')+
        reveal(3,callout({title:'Granica',text:'Bariera dla konkretnego przypadku, nie pełny system bezpieczeństwa.'}),'bottom-callout')},
    {id:'subagenci',chapter:6,title:'Lider i 4 subagentów',layout:'side',seconds:80,reveals:2,field:{density:'sparse',calm:.3},
      point:'Wyłączna odpowiedzialność za pliki pozwala pracować równolegle i wrócić po przerwie.',
      notes:'S05L04, panel admina. Główny agent jest liderem. Buduje wspólne elementy: AdminBasePage, fixtures, endpointy i paginację. Potem uruchamia 4 subagentów, każdy z wyłącznymi plikami.\nKlik. W prompcie prosiłem o główny przepływ i przypadek brzegowy na obszar. Agent po eksploracji zaproponował 27 scenariuszy. Sprawdzamy plan przed akceptacją.\nKlik. Limit sesji skończył się w trakcie. Zatrzymane subagenty nie wznawiają się same, lider uruchomił je ponownie. Wynik: z 48 do 76 testów.',
      html:heading('Lider i 4 subagentów')+body('side',shotFrame('admin-dashboard')+
        '<div class="stack-v"><div class="team" data-move><div class="lead">lider: wspólne pliki</div><div class="subs">'+['dashboard','produkty','zamówienia','magazyn'].map(n=>'<span>'+n+'</span>').join('')+'</div></div>'+
          reveal(1,'<div class="chips-row">'+chip('prośba: 1 + 1 na obszar')+chip('propozycja: 27','amber')+'</div>')+
          reveal(2,callout({title:'Limit sesji',text:'Zatrzymane subagenty nie wznawiają się same. Z 48 do 76 testów.',edge:'rose'}))+'</div>')}
  ];

  const ch7=[
    chapterSlide({chapter:7,id:'rozdzial-7',title:'Zielone lokalnie, czerwone w CI',sub:'Sharding, raporty i diagnoza',lessons:['S04L05','S05L01','S05L02'],
      point:'Zestaw w CI i droga od czerwonego joba do przyczyny.',notes:'Zestaw działa lokalnie. Teraz CI na GitHubie i diagnoza testu, który pada.'}),
    {id:'sharding',chapter:7,title:'4 shardy, 1 raport',layout:'shards',seconds:110,reveals:0,field:{density:'sparse',calm:.3},
      point:'Każdy shard robi część testów, a merge-reports składa jeden raport HTML.',
      notes:'Workflow z S05L01. quality-gate sprawdza typy i Biome. Potem macierz 4 shardów. Każdy dostaje 21 z 84 testów, bo fullyParallel dzieli pojedyncze testy.\nfail-fast: false pozwala dokończyć pozostałym shardom, gdy jeden pada. Na CI reporter blob, a osobny job merge-reports składa jeden raport HTML.\nBloby żyją 1 dzień, raport HTML 30 dni.',
      html:heading('4 shardy, 1 raport')+'<div class="pipeline" data-move>'+node('qg','quality-gate','route')+
        '<div class="lanes">'+[1,2,3,4].map(i=>'<div class="lane" data-node="shard-'+i+'"><b>shard '+i+'/4</b><span>21 testów</span></div>').join('')+'</div>'+node('merge','merge-reports','route')+node('report','raport HTML','api')+'</div>'+
        ''},
    {id:'koszt',chapter:7,title:'4 maszyny też kosztują',layout:'grid',seconds:60,reveals:1,field:{density:'sparse',calm:.3},
      point:'Sharding opłaca się dopiero przy długim zestawie.',
      notes:'Uczciwe liczby z S05L01 przy 34 testach. Jeden runner: około 1,1 minuty. 4 shardy: od 55 sekund do 1 minuty i 19 sekund każdy, razem ponad 4 minuty pracy maszyn.\nKażdy runner instaluje zależności, przeglądarkę i robi global setup. Przy małym zestawie ten koszt zjada zysk.\nKlik. Workery lokalnie: 1 to około 69 s, 2 to około 43 do 46 s, 4 to 38 s. 8 workerów nie przyspieszyło niczego, więc wróciliśmy do 4.',
      html:heading('4 maszyny też kosztują')+body('cols-2 mid',
        card({bar:'blue',title:'1 runner',extra:'<p class="big">~1,1 min</p>'})+card({bar:'amber',title:'4 shardy',extra:'<p class="big">55 s do 1:19</p><p class="card-sub" data-edit>każdy, razem ponad 4 min maszyn</p>'}))+
        reveal(1,'<div class="chips-row bottom-chips">'+chip('1 worker ~69 s')+chip('2 workery ~43 do 46 s')+chip('4 workery 38 s','green')+chip('8 workerów bez zysku','rose')+'</div>')},
    {id:'sabotaz',chapter:7,title:'Celowo czerwony test',layout:'grid',seconds:70,reveals:1,field:{density:'sparse',calm:.2},
      point:'Dwa produkty z tym samym ID: test oczekuje laptopa, a widzi mysz.',
      notes:'S05L02. Celowo psujemy dane. Dwa produkty dostają ID 2.\nKlik. Test oczekuje Mock Laptop, a w wierszu koszyka widzi Mock Mouse. Jeden shard jest czerwony, pozostałe kończą pracę, a merge-reports i tak składa raport. Teraz diagnoza.',
      html:heading('Celowo czerwony test')+smallCode(["const laptop = generateProduct(2, { name: 'Mock Laptop', price: 100.5 });","const mouse = generateProduct(2, { name: 'Mock Mouse', price: 10 });"],'wide-code dup')+
        reveal(1,'<div class="expect-row"><div class="exp ok">'+chip('oczekiwane','green')+mono('Mock Laptop')+'</div><div class="exp bad">'+chip('widoczne','rose')+mono('Mock Mouse')+'</div></div>')},
    {id:'diagnoza',chapter:7,title:'Od czerwonego joba do przyczyny',layout:'loop',seconds:150,reveals:6,field:{density:'sparse',calm:.3},
      point:'Diagnoza zaczyna się od zebrania dowodów i odtworzenia błędu.',
      notes:'Ścieżka z S05L02, krok po kroku. Raport HTML filtrowany do failed pokazuje komunikat asercji.\nKlik. Zrzut ekranu: mysz zamiast laptopa.\nKlik. Trace Viewer: oś czasu, DOM, konsola i ruch sieciowy. Trace można otworzyć też na trace.playwright.dev.\nKlik. Copy prompt daje agentowi Error Context. Agent proponuje przywrócenie różnych ID, zamiast zgadywać po nazwie testu.\nKlik. Lokalny przebieg daje ten sam błąd, więc to nie runner.\nKlik. network.har: odpowiedź /api/v1/products/2 to Mock Mouse. Frontend pokazuje to, co dostał.\nKlik. MCP na żywej aplikacji: prawdziwe ID się nie powtarzają. Przyczyna leży w danych mocka. priceOf() przez find() bierze laptopa, a ostatnio zarejestrowana trasa /products/2 oddaje mysz.',
      html:heading('Od czerwonego joba do przyczyny')+kicker('Diagnoza')+phases([['Raport','filtr failed','blue'],['Zrzut','mysz zamiast laptopa','blue'],['Trace','oś czasu, DOM, sieć','purple'],['Error Context','Copy prompt dla agenta','purple'],['Lokalnie','ten sam błąd','amber'],['network.har','/products/2 to mysz','amber'],['MCP','żywe ID bez duplikatów','green']],'phases-7')+
        reveal(6,callout({title:'Przyczyna w danych mocka',text:'priceOf() bierze laptopa przez find(), a ostatnia trasa /products/2 oddaje mysz.',edge:'rose'}),'loop-extra')},
    {id:'diagnoza-cytat',chapter:7,title:'Diagnoza zaczyna się od dowodów',layout:'quote',seconds:40,reveals:0,field:{density:'dense',calm:.6},
      point:'Artefakty muszą istnieć, zanim test padnie.',
      notes:'Cytat z lekcji S05L02.\nWarunek, żeby to działało: trace przy błędzie, zrzut przy błędzie i HAR dla każdego testu. Pamiętacie audyt? trace on-first-retry przy retries 0 nigdy nie powstawał.',
      html:quote('Diagnoza zaczyna się od zebrania dowodów i odtworzenia błędu.')}
  ];

  const ch8=[
    chapterSlide({chapter:8,id:'rozdzial-8',title:'Prawdziwe zamówienie',sub:'Prompt, wyjątek i blokada zapisów',lessons:['S05L03','S05L04','S05L06'],
      point:'Incydent z kursu i blokada, która działa nawet wtedy, gdy zawiedzie prompt.',notes:'Najważniejsza historia tygodnia. Pokażę dokładnie, co wiemy, a czego nie twierdzimy.'}),
    byId.incydent,
    {id:'co-wiemy',chapter:8,title:'Co wiemy, czego nie twierdzimy',layout:'grid',seconds:90,reveals:2,field:{density:'sparse',calm:.3},
      point:'Zachowanie po wyjątku w handlerze nie jest gwarancją w żadną stronę.',
      notes:'Obserwacja z S05L03 jest jedna. W tamtej sesji MCP handler rzucił wyjątek, a POST dotarł do żywego API.\nKlik. Sprawdziłem to lokalnie, na własnym serwerze, bez żywego API. Biblioteka Playwright 1.62.1: 4 próby, za każdym razem request zawisł, 0 POST-ów dotarło. Playwright MCP w obecnej wersji: 4 próby, raz POST dotarł do serwera, 3 razy zawisł. Szczegóły w notes/r1-experiment.md. W kodzie Playwrighta wyjątek z handlera jest przekazywany dalej.\nKlik. Nie wolno polegać na tym, co się stanie po wyjątku. Handler nie może rzucać, a zapis musi zablokować coś, co nie zależy od promptu.',
      html:heading('Co wiemy, czego nie twierdzimy')+body('cols-3 mid',
        card({bar:'rose',title:'Sesja z kursu',text:'w jednej sesji MCP wyjątek w handlerze i POST na żywym API'})+
        card({bar:'blue',title:'Playwright 1.62.1',text:'lokalnie 0 z 4 POST, request zawisł',step:1})+
        card({bar:'purple',title:'Playwright MCP dziś',text:'lokalnie 1 z 4 POST dotarł, 3 zawisły',step:1}))+
        reveal(2,callout({title:'Wniosek',text:'Zachowanie po wyjątku nie jest gwarancją w żadną stronę. Handler nie może rzucać.'}),'bottom-callout')},
    {id:'trzy-drogi',chapter:8,title:'Jak request mija mock',layout:'grid',seconds:70,reveals:3,field:{density:'sparse',calm:.3},
      point:'Request mija mock przez wyjątek, continue(), późną rejestrację albo pusty fallback().',
      notes:'Cztery drogi, którymi request może minąć mock.\nWyjątek w handlerze. W naszej sesji MCP request poszedł do sieci.\nKlik. route.continue() wysyła do sieci z definicji.\nKlik. Handler zarejestrowany po nawigacji. Request już wyszedł.\nKlik. fallback() bez handlera pod spodem też trafia do sieci. Sprawdziliśmy to w kursie: GET przez fallback() z dna stosu zwrócił prawdziwe 200.',
      html:heading('Jak request mija mock')+body('cols-4 mid',
        card({bar:'rose',title:'Wyjątek',text:'w naszej sesji MCP request poszedł do sieci'})+card({bar:'rose',title:'continue()',text:'wysyła do sieci z definicji',step:1})+
        card({bar:'amber',title:'Za późno',text:'trasa po nawigacji, request już wyszedł',step:2})+card({bar:'amber',title:'Pusty fallback()',text:'nic pod spodem, więc sieć',step:3}))},
    {id:'prompt',chapter:8,title:'Prompt nie jest zabezpieczeniem',layout:'statement',seconds:30,reveals:0,field:{density:'dense',calm:.8,tint:'#ff5c7c'},
      point:'Prompt nie jest zabezpieczeniem.',notes:'Jedno zdanie, tytuł sekcji z lekcji S05L03. Zatrzymaj się na chwilę.',
      html:statement('Prompt nie jest<br>zabezpieczeniem.','big')},
    {id:'write-guard',chapter:8,title:'writeGuard',layout:'side',seconds:110,reveals:2,net:true,field:{density:'sparse',calm:.25},
      point:'Auto fixture blokuje każdy niezamockowany zapis z listy kontrolowanym 500.',
      notes:'S05L06. Jeden plik writeGuard.ts i jedna auto fixture. Niezamockowany POST /orders dostaje 500 z komunikatem Order creation blocked by test fixture. Tak samo rejestracja i zapisy admina.\nKlik. Na prawdziwym checkoutcie aplikacja pokazuje ogólny alert Failed to create order. Please try again. Komunikat guarda widać w Network, a nie w UI. Request nie dotarł do backendu.\nKlik. Fixture z auto: true rejestruje guard przed każdym testem jako pierwszy, czyli na dnie stosu tras.',
      html:heading('<span class="mono">writeGuard</span>')+body('side narrow-shot',shotFrame('checkout-guard')+'<div class="stack-v">'+
        smallCode(['await page.route(apiRoute(apiEndpoints.orders), (route) =>',"  route.request().method() === 'POST'",'    ? route.fulfill({ status: 500, json: {',"        message: 'Order creation blocked by test fixture' } })",'    : route.fallback()',');'])+
        reveal(1,'<div class="alert-box"><span>alert w aplikacji</span><b>'+esc(SHOTS.alerts?.['checkout-guard']||'Failed to create order. Please try again.')+'</b></div>')+
        reveal(2,smallCode(['backendWriteGuard: [','  async ({ page }, use) => {','    await blockBackendWrites(page);','    await use(undefined);','  },','  { auto: true },','],']))+'</div>')+
        netStrip([netRow({m:'POST',p:'/api/v1/orders',s:'500',src:'guard',at:1}),legend(1,'500 wygenerowane przez guard, request nie dotarł do backendu')],{empty:1})},
    byId['guard-zakres'],
    {id:'dowod',chapter:8,title:'Zielony raport to za mało',layout:'grid',seconds:60,reveals:1,field:{density:'sparse',calm:.3},
      point:'Blokadę trzeba udowodnić, a po zestawie sprawdzić stan backendu.',
      notes:'Guard sprawdzamy jak każdy kod. Probe spec klika Place Order bez mocka i dostaje 500 z komunikatem guarda.\nKlik. Po zestawie porównujemy stan zamówień z wartością sprzed testów. Zielony raport potwierdza asercje, ale sam nie dowodzi, że żaden mock nie przepuścił mutacji. Tak działa też skrypt, którym zrobiłem zrzuty do tej prezentacji: porównuje koszyk przed i po.',
      html:heading('Zielony raport to za mało')+body('cols-2 mid',
        card({bar:'amber',title:'Probe spec',text:'Place Order bez mocka',extra:'<p class="ex">'+mono('500 Order creation blocked by test fixture')+'</p>'})+
        card({bar:'green',title:'Audyt backendu',text:'stan zamówień przed i po zestawie',step:1}))+
        reveal(1,quote('Zielony raport potwierdza asercje, ale sam nie dowodzi, że żaden mock nie przepuścił mutacji.'),'bottom-quote')},
    {id:'warstwy',chapter:8,title:'Warstwy obrony',layout:'layers',seconds:80,reveals:4,field:{density:'sparse',calm:.3},
      point:'Blokada w kodzie testów działa nawet wtedy, gdy zawiedzie prompt.',
      notes:'Wszystkie warstwy razem. Prompt to informacja.\nKlik. CLAUDE.md i skill to instrukcje, agent może je pominąć.\nKlik. Hook działa przy zdarzeniu agenta, ale tylko tam, gdzie go skonfigurowaliśmy.\nKlik. writeGuard jest w kodzie testów i działa fail-closed dla requestów ze swojej listy, które do niego zejdą.\nKlik. Audyt backendu po zestawie jest dowodem po fakcie.',
      html:heading('Warstwy obrony')+'<div class="layers" data-move>'+
        [['Prompt','informacja','grey'],['CLAUDE.md i skill','instrukcja dla agenta','blue'],['Hook','kod przy zdarzeniu agenta','purple'],['writeGuard','kod testów, fail-closed','amber'],['Audyt backendu','dowód po fakcie','green']]
          .map(([n,t,c],i)=>'<div class="layer layer-'+c+(i?' reveal':'')+'"'+(i?' data-reveal="'+i+'"':'')+' data-node="layer-'+i+'"><b>'+n+'</b><span data-edit>'+t+'</span></div>').join('')+'</div>'}
  ];

  const ch9=[
    {id:'co-zostaje',chapter:9,title:'Co zostaje',layout:'grid',seconds:130,reveals:4,field:{density:'sparse',calm:.4},
      point:'Pięć zdań do zabrania z webinaru.',
      notes:'Pięć zdań na koniec. Odsłaniaj po kolei i przy każdym odwołaj się do rozdziału.',
      html:heading('Co zostaje')+'<ol class="takeaways" data-move>'+[
        'Mock daje kontrolę nad stanami, których backend nie da na życzenie.',
        'Mock nie wie o zmianie kontraktu. Pilnuj go walidacją i migawkami.',
        'Agent przyspiesza, ale obserwację, plan i diff oceniasz Ty.',
        'Reguły zapisuj tam, gdzie zadziałają: CLAUDE.md, skill, hook, kod.',
        'Zapisy blokuj w kodzie testów. Prompt nie jest zabezpieczeniem.'].map((t,i)=>'<li'+(i?' class="reveal" data-reveal="'+i+'"':'')+'><b>'+(i+1)+'</b><span data-edit>'+t+'</span></li>').join('')+'</ol>'},
    {id:'final',chapter:9,title:'Reżyserem zostajesz Ty',layout:'final',seconds:50,reveals:0,field:{density:'dense',calm:1},
      point:'Agent pomaga przygotować scenę, ale decyzja zostaje po stronie testera.',
      notes:'Zdanie zamykające kurs, z lekcji S05L06.',
      html:quote('Agent pomaga przygotować scenę, ale decyzja o tym, co i po co testujemy, zostaje po stronie testera.')+'<img class="cover-wordmark" src="assets/brand/aitesters-wordmark.png" alt="AI_Testers">'},
    {id:'pytania',chapter:9,title:'Pytania',layout:'statement',seconds:600,qa:true,reveals:0,field:{density:'dense',calm:.8},
      point:'Q&A.',notes:'Około 10 minut na pytania. Czas Q&A nie wlicza się do 80 minut treści.',
      html:statement('Pytania?','big')+'<img class="cover-wordmark" src="assets/brand/aitesters-wordmark.png" alt="">'},
    {id:'dziekuje',chapter:9,title:'Dziękuję',layout:'statement',seconds:20,reveals:0,field:{density:'dense',calm:1},
      point:'Podziękowanie.',notes:'Podziękuj i zaproś na aitesters.pl.',
      html:statement('Dziękuję!','big')+'<img class="cover-wordmark" src="assets/brand/aitesters-wordmark.png" alt="">'}
  ];

  const slides=[...ch0,...ch1,...ch2,...ch3,...ch4,...ch5,...ch6,...ch7,...ch8,...ch9];
  window.MOCK_DECK={slides,chapters,totalDurationSeconds:slides.filter(s=>!s.qa).reduce((n,s)=>n+s.seconds,0),targetSeconds:4800};
})();
