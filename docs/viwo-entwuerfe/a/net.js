/* Netzwerk-Animation für die Hero-Flächen der Unterseiten (Platzhalter für Bewegtbild) */
(function(){
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.hero-media').forEach(function(box){
    var cv=document.createElement('canvas');box.insertBefore(cv,box.firstChild);
    var ctx=cv.getContext('2d'),W=0,H=0,dpr=Math.min(window.devicePixelRatio||1,2),nodes=[],edges=[],packets=[],rings=[],run=false,last=0,seed=+(box.dataset.seed||7);
    function rnd(){seed=(seed*9301+49297)%233280;return seed/233280;}
    function build(){
      W=box.clientWidth;H=box.clientHeight;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
      seed=+(box.dataset.seed||7);nodes=[];edges=[];packets=[];rings=[];
      var cols=Math.max(5,Math.round(W/150)),rows=Math.max(3,Math.round(H/120));
      for(var i=0;i<cols;i++)for(var j=0;j<rows;j++){
        if(rnd()<.28)continue;
        nodes.push({x:(i+.5+(rnd()-.5)*.8)*W/cols,y:(j+.5+(rnd()-.5)*.8)*H/rows,r:1.6+rnd()*1.6,hub:false});
      }
      var hubs=Math.max(2,Math.round(nodes.length/9));
      for(var h=0;h<hubs;h++){var n=nodes[Math.floor(rnd()*nodes.length)];n.hub=true;n.r=3.4;}
      nodes.forEach(function(a,ai){
        var d=nodes.map(function(b,bi){return {bi:bi,d:Math.hypot(a.x-b.x,a.y-b.y)};}).filter(function(o){return o.bi!==ai;}).sort(function(p,q){return p.d-q.d;});
        var k=a.hub?4:2;for(var m=0;m<k&&m<d.length;m++){var bi=d[m].bi,key=Math.min(ai,bi)+'-'+Math.max(ai,bi);if(!edges.some(function(e){return e.key===key;}))edges.push({key:key,a:ai,b:bi,len:d[m].d,bend:(rnd()-.5)*.35});}
      });
    }
    function pt(e,t){var A=nodes[e.a],B=nodes[e.b],mx=(A.x+B.x)/2-(B.y-A.y)*e.bend,my=(A.y+B.y)/2+(B.x-A.x)*e.bend,u=1-t;return [u*u*A.x+2*u*t*mx+t*t*B.x,u*u*A.y+2*u*t*my+t*t*B.y];}
    function draw(now){
      var g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#0B2340');g.addColorStop(1,'#0A3E80');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      ctx.lineWidth=1;ctx.strokeStyle='rgba(160,195,240,.13)';
      edges.forEach(function(e){var A=nodes[e.a],B=nodes[e.b],c=pt(e,.5);ctx.beginPath();ctx.moveTo(A.x,A.y);
        var mx=(A.x+B.x)/2-(B.y-A.y)*e.bend,my=(A.y+B.y)/2+(B.x-A.x)*e.bend;ctx.quadraticCurveTo(mx,my,B.x,B.y);ctx.stroke();});
      packets.forEach(function(p){var e=edges[p.e],t=p.t;for(var s=0;s<7;s++){var tt=t-s*.018;if(tt<0||tt>1)continue;var q=pt(e,p.dir>0?tt:1-tt);ctx.fillStyle='rgba(140,190,255,'+(.9-s*.13)+')';ctx.beginPath();ctx.arc(q[0],q[1],2.1-s*.22,0,7);ctx.fill();}});
      rings.forEach(function(r){var n=nodes[r.n],k=r.t;ctx.strokeStyle='rgba(120,180,255,'+(.5*(1-k))+')';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(n.x,n.y,4+k*26,0,7);ctx.stroke();});
      nodes.forEach(function(n){ctx.fillStyle=n.hub?'#CFE2FF':'rgba(200,222,255,.75)';ctx.beginPath();ctx.arc(n.x,n.y,n.r,0,7);ctx.fill();
        if(n.hub){ctx.strokeStyle='rgba(200,222,255,.25)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(n.x,n.y,7,0,7);ctx.stroke();}});
    }
    function step(now){
      if(!run)return; var dt=Math.min(50,now-(last||now));last=now;
      if(Math.random()<dt/140&&edges.length){var ei=Math.floor(Math.random()*edges.length);packets.push({e:ei,t:0,dir:Math.random()<.5?1:-1,v:.00022+Math.random()*.00025});}
      if(Math.random()<dt/900&&nodes.length){rings.push({n:Math.floor(Math.random()*nodes.length),t:0});}
      packets.forEach(function(p){p.t+=p.v*dt*(260/Math.max(80,edges[p.e].len));});packets=packets.filter(function(p){return p.t<1.12;});
      rings.forEach(function(r){r.t+=dt/1600;});rings=rings.filter(function(r){return r.t<1;});
      draw(now);requestAnimationFrame(step);
    }
    build();draw(0);
    if(reduce)return;
    var io=new IntersectionObserver(function(es){var v=es[0].isIntersecting;if(v&&!run){run=true;last=0;requestAnimationFrame(step);}else if(!v)run=false;});io.observe(box);
    var to;window.addEventListener('resize',function(){clearTimeout(to);to=setTimeout(function(){build();draw(0);},150);});
  });
})();
