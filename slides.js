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
  const node=(name,label,kind=name)=>'<span class="node node-'+kind+'" data-node="'+name+'">'+label+'</span>';
  const anchor=(name,x,y)=>'<i class="anchor" data-node="'+name+'" style="left:'+x+'px;top:'+y+'px" aria-hidden="true"></i>';

  // Code: monochrome lines, comments dimmed, focus driven by data-steps.
  const codeLine=line=>'<span class="code-line">'+esc(line).replace(/(\/\/ .*|\/\* .*? \*\/)/,'<span class="c">$1</span>')+'</span>';
  const codeWindow=({file,tag,lines,focus,status})=>'<section class="code-window" data-move data-steps="'+attr(focus)+'">'+
    '<div class="code-bar"><i></i><i></i><i></i><span class="code-file">'+esc(file)+'</span><span class="code-tag">'+esc(tag)+'</span></div>'+
    '<pre class="code-body"><code>'+lines.map(codeLine).join('')+'</code></pre>'+
    '<div class="code-status">'+status.map(([at,until,text],i)=>'<div class="'+cls(at||null,until)+'"'+steps(at||null,until)+'><b>'+(i+1)+'</b><span data-edit>'+text+'</span></div>').join('')+'</div></section>';

  // Network strip: METHOD /path STATUS source, one row per request of the slide.
  const statusClass=s=>/^2/.test(s)?'s-ok':/^[45]/.test(s)?'s-err':'s-fail';
  const netRow=({m,p,s='',src='mock',at,until,count,note,alarm})=>'<div class="net-row '+cls(at,until)+(alarm?' is-alarm':'')+'"'+steps(at,until)+'>'+
    '<span class="m m-'+m.toLowerCase()+'">'+m+'</span><span class="p">'+esc(p)+(count?'<span class="net-count">'+count+'</span>':'')+'</span>'+
    '<span class="s '+statusClass(s)+'">'+esc(s)+'</span><span class="src src-'+src+'">'+{mock:'mock',real:'real',guard:'guard',none:'brak'}[src]+'</span>'+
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
  const appFrame=({urls,shots,temp=[],spots=''})=>'<section class="app-frame" data-move>'+
    '<div class="app-chrome"><i></i><i></i><i></i><span class="app-url">'+urls.map(([text,at,until])=>'<span class="'+cls(at,until)+'"'+steps(at,until)+'>'+text+'</span>').join('')+'</span></div>'+
    '<div class="app-shots" data-node="view">'+shots.map(([name,at,until])=>'<img class="shot '+cls(at,until)+'"'+steps(at,until)+' src="'+(SHOTS.shots[name]?.file||'assets/app/'+name+'.jpg')+'" alt="">').join('')+
      temp.map(name=>'<img class="shot shot-temp" data-temp="'+name+'" src="assets/app/'+name+'.jpg" alt="">').join('')+spots+'</div></section>';

  const chapters={0:'Otwarcie',1:'01 Dubler backendu',2:'02 Dane na zawołanie',3:'03 Gdy sieć zawodzi',4:'04 Mock, który pamięta',5:'05 Kontrakt',6:'06 Od doświadczeń do reguł',7:'07 Zielone lokalnie, czerwone w CI',8:'08 Prawdziwe zamówienie',9:'Zakończenie'};

  const slides=[
    {id:'okladka',chapter:0,title:'Mockowanie API w erze agentów AI',layout:'cover',seconds:45,reveals:0,net:true,field:{density:'dense',calm:1},
      point:'Mock przechwytuje request, zanim ten dotrze do backendu.',
      notes:'Przywitaj się i powiedz, czym jest ten webinar. To tydzień mockowania z kursu AI_Testers 2 w 80 minut, bez live codingu.\nPokaż pasek Network w prawym górnym rogu. Przez cały webinar pokazuje requesty, o których mówimy.\nPierwszy request właśnie wrócił z przeglądarki do przeglądarki. Zatrzymał go page.route() i nie dotarł do API. Klawisz R powtarza wejście tego slajdu.',
      html:'<p class="cover-kicker" data-edit>Webinar AI_Testers 2</p><h1 class="cover-title" data-edit>Mockowanie API<br>w erze agentów AI</h1>'+
        '<i class="lane-line lane-a"></i><i class="lane-line lane-b is-idle"></i>'+node('browser','Przeglądarka')+node('route','<span class="mono">page.route()</span>')+node('api','API')+
        '<div class="cover-speaker" data-move><strong data-edit>Arkadiusz Jelonek</strong></div>'+
        '<img class="cover-wordmark" src="assets/brand/aitesters-wordmark.png" alt="AI_Testers">'+
        netStrip([netRow({m:'GET',p:'/api/v1/products',s:'200',src:'mock'})])},

    {id:'siec-500-abort',chapter:3,title:'500 kontra abort()',layout:'network',seconds:120,reveals:2,net:true,field:{density:'sparse',calm:.5},
      point:'Ekran błędu jest ten sam, ale test potrzebuje innego dowodu. Przy 500 to odpowiedź, przy abort() zdarzenie requestfailed.',
      notes:'Najpierw zwykła odpowiedź z mocka i lista produktów.\nKlik. Mock zwraca 500. Frontend robi łącznie 4 próby i pokazuje „Error loading products”. Na nagraniu z S03L04 błąd pojawia się po około 7,5 s, dlatego asercja ma lokalny limit 20_000.\nKlik. route.abort() daje dokładnie ten sam ekran. W teście nie ma jednak odpowiedzi ze statusem, jest tylko net::ERR_FAILED. waitForResponse czekałby w nieskończoność, dlatego w S04L01 powstało waitForFailedProductsRequest() oparte na zdarzeniu requestfailed.',
      html:heading('500 kontra <span class="mono">abort()</span>')+
        appFrame({urls:[['aitesters.byst.re/products']],shots:[['products-list',null,1],['products-error',1]],temp:['products-loading'],
          spots:zoom('products-error',{x:40,y:272,w:866,h:150},{x:34,y:446,scale:1.4},1)})+
        anchor('browser',1125,332)+'<i class="lane-line lane-a"></i>'+node('route','<span class="mono">page.route()</span>')+'<i class="lane-line lane-b is-idle"></i>'+node('api','API')+
        '<div class="compare" data-move>'+
          reveal(1,'<div class="card bar-rose"><h2>route.fulfill({ status: 500 })</h2><p data-edit>Jest odpowiedź ze statusem 500.</p><p>Dowód w teście: <span class="mono">waitForResponse</span> ze statusem 500.</p></div>')+
          reveal(2,'<div class="card bar-grey"><h2>route.abort()</h2><p data-edit>Odpowiedzi nie ma. Jest tylko net::ERR_FAILED.</p><p>Dowód w teście: <span class="mono">waitForEvent(\'requestfailed\')</span>.</p></div>')+
        '</div>'+
        reveal(1,'<p data-edit>Frontend robi łącznie 4 próby i za każdym razem pokazuje ten sam ekran. Na nagraniu błąd pojawia się po około 7,5 s.</p>','bottom-note')+
        netStrip([
          netRow({m:'GET',p:'/api/v1/products',s:'200',src:'mock',until:1}),
          netRow({m:'GET',p:'/api/v1/products',s:'500',src:'mock',at:1,until:2,count:'×4'}),
          netRow({m:'GET',p:'/api/v1/products',s:'(failed)',src:'none',at:2,count:'×4',note:'net::ERR_FAILED, bez odpowiedzi'})])},

    {id:'koszyk-kod',chapter:4,title:'Mock, który pamięta',layout:'code',seconds:110,reveals:3,field:{density:'sparse',calm:.06},
      point:'Stan koszyka żyje w domknięciu mocka, osobno dla każdego testu.',
      notes:'Kod z S04L02, dziś w src/mocks/cartApi.ts. Sygnatura jest skrócona o typy, a obliczenie sum zastąpione komentarzem.\nNa start fokus na stanie. items to zwykła tablica w domknięciu funkcji mockCart().\nKlik. GET zwraca bieżący stan, DELETE czyści tablicę i odpowiada 204.\nKlik. POST czyta postDataJSON(), scala ilość albo dodaje pozycję i zwraca nowy stan.\nKlik. Każde wywołanie mockCart() tworzy nowe domknięcie, więc testy uruchomione równolegle nie dzielą koszyka.',
      html:heading('Mock, który pamięta')+codeWindow({file:'src/mocks/cartApi.ts',tag:'S04L02',focus:{0:'1-3',1:'4-10',2:'11-15',3:'all'},
        lines:[
          'export async function mockCart(page, products = [], initialItems = []) {',
          '  const items: CartItem[] = initialItems.map((item) => ({ ...item }));',
          '  const cartState = (): Cart => ({ /* items, totalPrice, totalItems */ });',
          '  await page.route(apiRoute(apiEndpoints.cart), (route) => {',
          "    if (route.request().method() === 'DELETE') {",
          '      items.length = 0;',
          "      return route.fulfill({ status: 204, body: '' });",
          '    }',
          '    return route.fulfill({ json: cartState() });',
          '  });',
          '  await page.route(apiRoute(apiEndpoints.cartItems), (route) => {',
          '    const added: CartItem = route.request().postDataJSON();',
          '    // … ta sama pozycja: quantity += added.quantity, nowa: items.push()',
          '    return route.fulfill({ json: cartState() });',
          '  });'],
        status:[
          [0,1,'Stan żyje w domknięciu. Każde wywołanie mockCart() dostaje własne items.'],
          [1,2,'GET zwraca bieżący stan, a DELETE go czyści i odpowiada 204.'],
          [2,3,'POST scala ilość albo dodaje pozycję. Odpowiedź to nowy stan koszyka.'],
          [3,null,'Każdy test ma własny koszyk, więc testy równoległe się nie widzą.']]})},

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
          netRow({m:'POST',p:'/api/v1/cart/items',s:'200',src:'mock',at:2}),
          netRow({m:'GET',p:'/api/v1/cart',s:'200',src:'mock',at:3}),
          netRow({m:'DELETE',p:'/api/v1/cart',s:'204',src:'mock',at:4})],{empty:2})},

    {id:'incydent',chapter:8,title:'Zakaz był w prompcie',layout:'incident',seconds:120,reveals:3,net:true,field:{density:'sparse',calm:.5},fieldSteps:{2:{tint:'#ff5c7c'}},
      point:'Mimo zakazu w prompcie POST /api/v1/orders dotarł do żywego API.',
      notes:'S05L03. Agent eksplorował stronę /checkout przez Playwright MCP w trybie planowania. W prompcie był wprost zakaz tworzenia zamówienia, czytamy go na ekranie.\nKlik. Handler trasy uruchomiony przez browser_run_code_unsafe odwołał się do setTimeout i rzucił ReferenceError.\nKlik. POST /api/v1/orders dotarł do żywego API. Powstało prawdziwe zamówienie, a serwer wyczyścił koszyk. Stan przywrócono później.\nKlik. Mówimy uczciwie, co wiemy. To przebieg jednej sesji MCP. W Playwright 1.62.1 wyjątek z handlera jest przekazywany dalej, więc nie budujemy z tego ogólnej reguły, że wyjątek zawsze przepuszcza request. Wniosek dotyczy zabezpieczeń, a nie Playwrighta.',
      html:heading('Zakaz był w prompcie')+
        '<div class="terminal" data-move><div class="term-bar"><span class="star">✻</span><b>Claude Code</b><span>S05L03 · eksploracja /checkout przez Playwright MCP</span></div><div class="term-body">'+
          '<div class="term-mode">plan mode</div>'+
          '<div class="term-prompt"><span class="typed">… The live application is read-only: do not create a real order or change the real cart. Intercept any mutation before performing it.</span></div>'+
          '<div class="term-call reveal" data-reveal="1"><span class="dot">●</span> <span class="tool">playwright - browser_run_code_unsafe</span></div>'+
          '<div class="term-out err reveal" data-reveal="1">handler trasy rzucił ReferenceError (setTimeout)</div>'+
        '</div></div>'+
        reveal(3,'<div class="callout"><h2 data-edit>Co z tego wiemy</h2><p data-edit>Zakaz w prompcie nie zatrzymał zapisu. To obserwacja z jednej sesji Playwright MCP, a nie ogólna reguła Playwrighta.</p></div>','known')+
        node('browser','Przeglądarka')+'<i class="lane-v a"></i>'+node('route','<span class="mono">page.route()</span>')+'<i class="lane-v b"></i>'+node('api','żywe API')+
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
        node('api','żywe API')+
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
  window.MOCK_DECK={slides,chapters,totalDurationSeconds:slides.reduce((n,s)=>n+s.seconds,0),targetSeconds:4800};
})();
