/* The two layers of the "Przechwycone" theme.
 * Dust: the AI_Testers particle swirl. Calm decoration; it never stands for network traffic.
 * Packets: a few distinct dots, each one a concrete request travelling between DOM anchors of the slide.
 * Both canvases work in slide pixels (1920 × 1080); the backing store follows the stage scale and DPR.
 */
(function(global){
  const W=1920,H=1080;
  const COLORS={request:'#ffffff',mock:'#34d399',error:'#ff5c7c',guard:'#fbbf24',real:'#ff5c7c',fail:'#8a8a8a',blue:'#8fafff'};
  function rng(seed){
    return ()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
  }
  function gauss(random){let u=0,v=0;while(!u)u=random();while(!v)v=random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
  const hex=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];

  // The swirl: a band rising from the bottom-left corner, then an arc around a centre right of the middle,
  // like the dust on the course slides. Sampled once into a lookup table of points and unit normals.
  const CENTER={x:1080,y:470},RADIUS=300;
  function swirlPoint(t){
    t=Math.min(1,Math.max(0,t));
    if(t<.38){
      const u=t/.38,P=[[-150,1180],[200,1010],[640,800],[1028,765]],m=1-u;
      return [m*m*m*P[0][0]+3*m*m*u*P[1][0]+3*m*u*u*P[2][0]+u*u*u*P[3][0],m*m*m*P[0][1]+3*m*m*u*P[1][1]+3*m*u*u*P[2][1]+u*u*u*P[3][1]];
    }
    const u=(t-.38)/.62,a=(100-270*u)*Math.PI/180,r=RADIUS+46*u;
    return [CENTER.x+r*Math.cos(a),CENTER.y+r*Math.sin(a)];
  }
  const LUT_SIZE=720;
  const lut=Array.from({length:LUT_SIZE},(_,i)=>{
    const t=i/(LUT_SIZE-1),[x,y]=swirlPoint(t),[x2,y2]=swirlPoint(Math.min(1,t+.002)),[x1,y1]=swirlPoint(Math.max(0,t-.002));
    const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1;
    return {x,y,nx:-dy/len,ny:dx/len};
  });
  // Halve the dust while frames stay slow; never below a floor that still reads as the brand background.
  function nextCount(count,averageMs,{limit=20,floor=700}={}){
    return averageMs>limit?Math.max(floor,Math.floor(count/2)):count;
  }

  function makeDust(n,seed=11){
    const random=rng(seed),dust=[];
    for(let i=0;i<n;i++){
      // Most dust sits in the band: a tight core plus a diffuse halo; the rest are stray specks.
      const kind=random(),stray=kind<.16,halo=kind>.62;
      dust.push(stray
        ?{stray:true,x:random()*W,y:random()*H,vx:(random()-.5)*4,vy:(random()-.5)*3,size:.7+random()*1.2,bucket:Math.floor(random()*3)}
        :{stray:false,t:Math.pow(random(),.8),off:gauss(random)*(halo?2.1:.8),speed:.004+random()*.008,size:.7+random()*(halo?1.1:1.6),bucket:halo?Math.floor(random()*3):1+Math.floor(random()*5),wob:random()*Math.PI*2});
    }
    return dust;
  }
  const BUCKET_ALPHA=[.18,.28,.4,.55,.72,.9];

  let dustCanvas=null,packetCanvas=null,dctx=null,pctx=null,scale=1,dpr=1;
  let dust=[],count=3400,frozen=false,hidden=false,running=false,last=0,frameTimes=[];
  const state={density:1,calm:1,tint:[255,255,255]},target={density:1,calm:1,tint:[255,255,255]};
  let packets=[],effects=[],packetLoop=false,ids=0;

  function init(dc,pc,{low=false}={}){
    if(!dc||!pc)return;
    dustCanvas=dc;packetCanvas=pc;dctx=dc.getContext('2d');pctx=pc.getContext('2d');
    count=low?1100:3400;dust=makeDust(count);
    resize(1);
  }
  function resize(s){
    if(!dctx)return;
    scale=s||scale;dpr=Math.min(2,global.devicePixelRatio||1);
    for(const [canvas,ctx] of [[dustCanvas,dctx],[packetCanvas,pctx]]){
      const k=scale*dpr;
      canvas.width=Math.max(1,Math.round(W*k));canvas.height=Math.max(1,Math.round(H*k));
      ctx.setTransform(k,0,0,k,0,0);
    }
    drawDust(0);
    if(!running)start();
  }
  // Slide settings: density 'dense' | 'sparse', calm 0..1 (speed of the drift), tint for the incident.
  function scene(spec={},{instant=false,frozen:freezeNow=false}={}){
    target.density=spec.density==='dense'?1:spec.density==='off'?0:.55;
    target.calm=spec.calm??(spec.density==='dense'?1:.6);
    target.tint=hex(spec.tint||'#ffffff');
    if(instant){state.density=target.density;state.calm=target.calm;state.tint=[...target.tint];}
    clearPackets();
    freeze(freezeNow);
  }
  function tint(color){target.tint=hex(color||'#ffffff');}
  function freeze(on){frozen=Boolean(on);if(frozen){drawDust(0);}else if(!running)start();}
  function setHidden(on){hidden=Boolean(on);if(!hidden&&!running)start();if(!hidden&&(packets.length||effects.length))startPackets();}
  function start(){
    if(!dctx||running||frozen||hidden)return;
    running=true;last=performance.now();
    requestAnimationFrame(loop);
  }
  function loop(now){
    if(frozen||hidden){running=false;return;}
    const dt=Math.min(.05,(now-last)/1000);last=now;
    frameTimes.push(dt*1000);
    if(frameTimes.length>=60){
      const average=frameTimes.reduce((a,b)=>a+b,0)/frameTimes.length,nextN=nextCount(count,average);
      frameTimes=[];
      if(nextN<count){count=nextN;dust=dust.slice(0,count);}
    }
    const k=1-Math.pow(.02,dt);
    state.density+=(target.density-state.density)*k;state.calm+=(target.calm-state.calm)*k;
    state.tint=state.tint.map((v,i)=>v+(target.tint[i]-v)*k);
    drawDust(dt);
    requestAnimationFrame(loop);
  }
  function drawDust(dt){
    if(!dctx)return;
    dctx.clearRect(0,0,W,H);
    if(state.density<.01)return;
    const speed=state.calm,[r,g,b]=state.tint.map(Math.round),buckets=BUCKET_ALPHA.map(()=>[]);
    for(const p of dust){
      if(p.stray){
        p.x=(p.x+p.vx*dt*speed+W)%W;p.y=(p.y+p.vy*dt*speed+H)%H;
        buckets[p.bucket].push(p.x,p.y,p.size);continue;
      }
      p.t+=p.speed*dt*speed;if(p.t>1)p.t-=1;
      p.wob+=dt*speed*.6;
      const i=Math.min(LUT_SIZE-1,Math.floor(p.t*(LUT_SIZE-1))),q=lut[i],spread=18+64*p.t,off=p.off*spread+Math.sin(p.wob)*4;
      buckets[p.bucket].push(q.x+q.nx*off,q.y+q.ny*off,p.size);
    }
    buckets.forEach((list,i)=>{
      if(!list.length)return;
      dctx.fillStyle='rgba('+r+','+g+','+b+','+(BUCKET_ALPHA[i]*state.density).toFixed(3)+')';
      for(let j=0;j<list.length;j+=3)dctx.fillRect(list[j],list[j+1],list[j+2],list[j+2]);
    });
  }

  // Anchors: [x, y] in slide pixels, a node name, or {node, side, dx, dy}.
  function anchor(a){
    if(Array.isArray(a))return a;
    const spec=typeof a==='string'?{node:a}:a,host=global.document?.querySelector('#slideHost .slide');
    const el=host?.querySelector('[data-node="'+spec.node+'"]');
    if(!el||!packetCanvas)return [W/2,H/2];
    const s=packetCanvas.getBoundingClientRect(),r=el.getBoundingClientRect(),k=s.width/W||1;
    let x=(r.left-s.left+r.width/2)/k,y=(r.top-s.top+r.height/2)/k;
    if(spec.side==='left')x=(r.left-s.left)/k;
    if(spec.side==='right')x=(r.right-s.left)/k;
    if(spec.side==='top')y=(r.top-s.top)/k;
    if(spec.side==='bottom')y=(r.bottom-s.top)/k;
    return [x+(spec.dx||0),y+(spec.dy||0)];
  }
  function reducedMotion(){return global.document?.documentElement.dataset.motion==='reduce';}
  // A request: legs between waypoints, a colour per leg, an ending. Returns an id for release().
  function packet({path,colors=[],color=COLORS.request,speed=1000,delay=0,end='fade',hold=false,bend=0,size=1,onLeg}={}){
    if(!pctx||reducedMotion()||frozen||!path||path.length<2)return null;
    const id=++ids,points=path.map(anchor);
    packets.push({id,points,colors:path.slice(1).map((_,i)=>colors[i]||color),leg:0,u:0,speed,wait:delay/1000,end,hold,bend,size,onLeg,trail:[],state:'move',fade:1});
    startPackets();
    return id;
  }
  function release(id,then){
    const p=packets.find(item=>item.id===id);
    if(!p)return;
    if(then){p.points=[p.points.at(-1),...then.path.map(anchor)];p.colors=then.path.map((_,i)=>then.colors?.[i]||then.color||p.colors.at(-1));p.leg=0;p.u=0;p.end=then.end||'fade';p.onLeg=then.onLeg;}
    p.state='move';p.hold=false;
  }
  function ring(a,color=COLORS.blue,{radius=70,duration=.7,width=4,delay=0}={}){
    if(!pctx||reducedMotion()||frozen)return;
    const [x,y]=anchor(a);effects.push({type:'ring',x,y,color,radius,duration,width,t:-delay});startPackets();
  }
  function burst(a,color=COLORS.error,{n=16,reach=110,seed=7}={}){
    if(!pctx||reducedMotion()||frozen)return;
    const [x,y]=anchor(a),random=rng(seed+Math.round(x+y));
    for(let i=0;i<n;i++){const ang=random()*Math.PI*2,v=reach*(.5+random()*.8);effects.push({type:'spark',x,y,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v,color,t:0,duration:.6+random()*.4,size:2+random()*3});}
    startPackets();
  }
  function clearPackets(){packets=[];effects=[];pctx?.clearRect(0,0,W,H);}
  function startPackets(){
    if(packetLoop||hidden)return;
    packetLoop=true;let prev=performance.now();
    const step=now=>{
      const dt=Math.min(.05,(now-prev)/1000);prev=now;
      drawPackets(dt);
      if((packets.length||effects.length)&&!hidden)requestAnimationFrame(step);
      else{packetLoop=false;pctx.clearRect(0,0,W,H);}
    };
    requestAnimationFrame(step);
  }
  function legPoint(p,leg,u){
    const [x0,y0]=p.points[leg],[x1,y1]=p.points[leg+1];
    if(!p.bend)return [x0+(x1-x0)*u,y0+(y1-y0)*u];
    const mx=(x0+x1)/2-(y1-y0)*p.bend,my=(y0+y1)/2+(x1-x0)*p.bend,m=1-u;
    return [m*m*x0+2*m*u*mx+u*u*x1,m*m*y0+2*m*u*my+u*u*y1];
  }
  function drawPackets(dt){
    pctx.clearRect(0,0,W,H);
    for(const p of packets){
      if(p.wait>0){p.wait-=dt;continue;}
      if(p.state==='move'){
        const [x0,y0]=p.points[p.leg],[x1,y1]=p.points[p.leg+1],len=Math.hypot(x1-x0,y1-y0)||1;
        p.u+=p.speed*dt/len;
        if(p.u>=1){
          p.u=1;p.onLeg?.(p.leg);
          if(p.leg<p.points.length-2){p.leg++;p.u=0;}
          else p.state=p.hold?'held':p.end==='stay'?'held':'ending';
        }
      }else if(p.state==='ending'){p.fade-=dt*(p.end==='die'?2.6:3.2);}
      const [x,y]=legPoint(p,p.leg,p.u),color=p.colors[Math.min(p.leg,p.colors.length-1)];
      p.trail.push(x,y);if(p.trail.length>28)p.trail.splice(0,2);
      const alpha=Math.max(0,p.fade);
      for(let i=0;i<p.trail.length;i+=2){
        const k=i/p.trail.length;
        pctx.globalAlpha=alpha*k*.5;pctx.fillStyle=color;
        pctx.beginPath();pctx.arc(p.trail[i],p.trail[i+1],(3+5*k)*p.size,0,Math.PI*2);pctx.fill();
      }
      const pulse=p.state==='held'?1+.25*Math.sin(performance.now()/160):1;
      pctx.globalAlpha=alpha*.28;pctx.beginPath();pctx.arc(x,y,20*pulse*p.size,0,Math.PI*2);pctx.fill();
      pctx.globalAlpha=alpha;pctx.beginPath();pctx.arc(x,y,9*p.size,0,Math.PI*2);pctx.fill();
      pctx.globalAlpha=1;
    }
    packets=packets.filter(p=>p.fade>0);
    for(const e of effects){
      e.t+=dt;if(e.t<0)continue;
      const k=Math.min(1,e.t/e.duration);
      if(e.type==='ring'){
        pctx.globalAlpha=1-k;pctx.strokeStyle=e.color;pctx.lineWidth=e.width;
        pctx.beginPath();pctx.arc(e.x,e.y,8+e.radius*(1-Math.pow(1-k,3)),0,Math.PI*2);pctx.stroke();
      }else{
        pctx.globalAlpha=1-k;pctx.fillStyle=e.color;
        pctx.fillRect(e.x+e.vx*e.t,e.y+e.vy*e.t+60*e.t*e.t,e.size,e.size);
      }
    }
    pctx.globalAlpha=1;
    effects=effects.filter(e=>e.t<e.duration);
  }
  global.DECK_FIELD={init,resize,scene,tint,freeze,setHidden,packet,release,ring,burst,clearPackets,colors:COLORS,
    stats:()=>({count,packets:packets.length,effects:effects.length,density:state.density,calm:state.calm}),
    geometry:{rng,swirlPoint,lut,nextCount,makeDust,W,H}};
})(typeof window==='undefined'?globalThis:window);
