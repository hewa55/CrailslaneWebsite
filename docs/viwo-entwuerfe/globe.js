/* Gepunkteter Globus mit Lichtbögen. Eigenbau, angelehnt an Globus-Heroes großer Infrastruktur-Anbieter.
   Attribute am Container: data-arcs="de|dach", data-zoom (Radius in Containerhöhen), data-cx, data-cy (Position des Fokus, 0..1) */
(function(){
  var M=window.GLOBEMASK; if(!M) return;
  function dec(b){var s=atob(b),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a;}
  var LAND=dec(M.land), DACH=dec(M.dach);
  function isLand(lon,lat){var j=Math.floor((90-lat)/0.5),i=Math.floor((lon+180)/0.5);if(j<0||j>=360)return 0;i=(i+720)%720;var k=j*720+i;return (LAND[k>>3]>>(k&7))&1;}
  function dach(lon,lat){if(lon<5||lon>=18||lat>56||lat<=45)return 0;var j=Math.floor((56-lat)/0.1),i=Math.floor((lon-5)/0.1);return DACH[j*130+i]||0;}
  var CITIES={de:[[13.40,52.52],[9.99,53.55],[10.13,54.32],[12.10,54.09],[8.80,53.08],[9.73,52.37],[12.37,51.34],[13.74,51.05],[11.03,50.98],[7.63,51.96],[6.77,51.23],[6.96,50.94],[8.68,50.11],[6.99,49.24],[9.18,48.78],[11.08,49.45],[11.58,48.14],[7.85,48.0],[9.48,51.31],[11.63,52.13],[13.06,52.39],[14.33,51.76]],
    dach:[[11.70,48.05],[13.40,52.52],[9.99,53.55],[6.96,50.94],[8.68,50.11],[9.18,48.78],[11.08,49.45],[11.42,48.76],[16.37,48.21],[14.29,48.31],[15.44,47.07],[11.40,47.27],[8.54,47.37],[7.59,47.56],[7.45,46.95],[6.14,46.20],[13.74,51.05],[9.73,52.37]]};
  var D2R=Math.PI/180, reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function vec(lon,lat){var a=lon*D2R,b=lat*D2R;return [Math.cos(b)*Math.sin(a),Math.sin(b),Math.cos(b)*Math.cos(a)];}
  document.querySelectorAll('[data-globe]').forEach(function(box){
    var cv=document.createElement('canvas');cv.className='globe-cv';box.insertBefore(cv,box.firstChild);
    var ctx=cv.getContext('2d'),arcK=.9,wob=7,dpr=Math.min(window.devicePixelRatio||1,1.75),W,H,R,cx,cy,pts=[],run=false,t0=0,arcs=[],rings=[],lastSpawn=0;
    var set=box.dataset.arcs||'de',cities=CITIES[set].map(function(c){return vec(c[0],c[1]);}),hub=cities[0];
    var focusLon=set==='dach'?10.8:10.4,focusLat=(set==='dach'?49.2:51.2)-(+box.dataset.tilt||0);
    function build(){
      W=box.clientWidth;H=box.clientHeight;cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0);
      R=H*(+box.dataset.zoom||2.4);cx=W*(+box.dataset.cx||.6);cy=H*(+box.dataset.cy||.5);
      var zoomMode=(R/H)>3.2;arcK=zoomMode?.32:.9;wob=zoomMode?1.2:7;
      pts=[];
      if(zoomMode){
        var sp=(W<700?8:9.5)/R/D2R,rows=0;
        for(var la=focusLat-Math.min(14,H/R/D2R*1.4);la<focusLat+Math.min(14,H/R/D2R*1.4);la+=sp*0.866){
          var off=(rows++%2)*sp/2,cl=Math.cos(la*D2R),spl=sp/cl,span=Math.min(24,W/R/D2R/cl*1.2);
          for(var lo=focusLon-span+off;lo<focusLon+span;lo+=spl){
            var d=dach(lo,la);if(!d&&!isLand(lo,la))continue;var v=vec(lo,la);pts.push(v[0],v[1],v[2],d);}
        }
      } else {
      var spacing=W<700?10:11.5,N=Math.min(320000,Math.round(4*Math.PI*Math.pow(R/spacing,2))),ga=Math.PI*(3-Math.sqrt(5));
      var f=vec(focusLon,focusLat),lim=Math.cos(Math.min(1.5,(Math.hypot(W,H)/R)*1.15));
      for(var i=0;i<N;i++){var y=1-2*(i+.5)/N,r=Math.sqrt(1-y*y),th=ga*i,x=Math.sin(th)*r,z=Math.cos(th)*r;
        if(x*f[0]+y*f[1]+z*f[2]<lim)continue;
        var lat=Math.asin(y)/D2R,lon=Math.atan2(x,z)/D2R;if(!isLand(lon,lat))continue;
        pts.push(x,y,z,dach(lon,lat));}
      }
      pts=new Float32Array(pts);
    }
    var rot;
    function rotM(t){var lo=(focusLon+(reduce?0:wob*Math.sin(t/9000)))*D2R,la=(focusLat-(reduce?0:wob*.3*Math.sin(t/13000)))*D2R;
      var cl=Math.cos(lo),sl=Math.sin(lo),ca=Math.cos(la),sa=Math.sin(la);
      // erst um y (lon), dann um x (lat)
      rot=[cl,0,-sl, -sa*sl,ca,-sa*cl, ca*sl,sa,ca*cl];}
    function P(v,s){s=s||1;var x=rot[0]*v[0]+rot[1]*v[1]+rot[2]*v[2],y=rot[3]*v[0]+rot[4]*v[1]+rot[5]*v[2],z=rot[6]*v[0]+rot[7]*v[1]+rot[8]*v[2];return [cx+R*x*s,cy-R*y*s,z];}
    function slerp(a,b,t){var d=Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2]))),s=Math.sin(d);if(s<1e-6)return a;var k1=Math.sin((1-t)*d)/s,k2=Math.sin(t*d)/s;return [a[0]*k1+b[0]*k2,a[1]*k1+b[1]*k2,a[2]*k1+b[2]*k2];}
    function spawn(now){var a=Math.random()<.55?hub:cities[Math.floor(Math.random()*cities.length)],b=cities[Math.floor(Math.random()*cities.length)];if(a===b)return;
      var d=Math.acos(a[0]*b[0]+a[1]*b[1]+a[2]*b[2]);arcs.push({a:a,b:b,d:d,s:now,dur:1300+d*9000});}
    function frame(now){
      if(!t0)t0=now;var t=now-t0;rotM(t);ctx.clearRect(0,0,W,H);
      // Atmosphäre
      var g=ctx.createRadialGradient(cx,cy,R*.96,cx,cy,R*1.06);g.addColorStop(0,'rgba(120,170,255,0)');g.addColorStop(.5,'rgba(120,170,255,.10)');g.addColorStop(1,'rgba(120,170,255,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,R*1.06,0,7);ctx.fill();
      var g2=ctx.createRadialGradient(cx-R*.3,cy-R*.4,R*.1,cx,cy,R);g2.addColorStop(0,'rgba(255,255,255,.07)');g2.addColorStop(1,'rgba(255,255,255,.015)');ctx.fillStyle=g2;ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.fill();
      ctx.strokeStyle='rgba(170,205,255,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.stroke();
      for(var i=0;i<pts.length;i+=4){var v0=pts[i],v1=pts[i+1],v2=pts[i+2];
        var z=rot[6]*v0+rot[7]*v1+rot[8]*v2;if(z<=0.02)continue;
        var x=cx+R*(rot[0]*v0+rot[1]*v1+rot[2]*v2),y=cy-R*(rot[3]*v0+rot[4]*v1+rot[5]*v2);
        if(x<-4||x>W+4||y<-4||y>H+4)continue;
        var tag=pts[i+3],a=Math.min(1,z*1.6);
        if(tag===1||(set==='dach'&&tag>1)){ctx.fillStyle='rgba(255,255,255,'+(.8*a)+')';ctx.fillRect(x-1.3,y-1.3,2.6,2.6);}
        else{ctx.fillStyle='rgba(165,198,245,'+(.55*a)+')';ctx.fillRect(x-1,y-1,2,2);}
      }
      // Städte
      cities.forEach(function(c,ci){var p=P(c);if(p[2]<=0)return;ctx.fillStyle=ci===0?'#FFFFFF':'rgba(200,225,255,.9)';ctx.beginPath();ctx.arc(p[0],p[1],ci===0?3.6:2.2,0,7);ctx.fill();
        if(ci===0){ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(p[0],p[1],8+2*Math.sin(t/500),0,7);ctx.stroke();}});
      // Bögen
      if(!reduce&&now-lastSpawn>260){spawn(now);lastSpawn=now;}
      arcs=arcs.filter(function(A){var k=(now-A.s)/A.dur;if(k>1.35)return false;
        var h=.004+A.d*arcK,head=Math.min(1,k),tail=Math.max(0,k-.38),steps=28,prev=null;
        for(var s=0;s<=steps;s++){var u=tail+(head-tail)*s/steps;if(u<0)continue;var v=slerp(A.a,A.b,u),p=P(v,1+h*Math.sin(Math.PI*u));
          if(prev&&p[2]>0){var al=(s/steps);ctx.strokeStyle='rgba(255,255,255,'+(.85*al*al)+')';ctx.lineWidth=.6+1.6*al;ctx.beginPath();ctx.moveTo(prev[0],prev[1]);ctx.lineTo(p[0],p[1]);ctx.stroke();}prev=p;}
        if(k<=1&&prev){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(prev[0],prev[1],2.2,0,7);ctx.fill();}
        if(k>1&&!A.r){A.r=1;rings.push({v:A.b,s:now});}
        return true;});
      rings=rings.filter(function(r){var k=(now-r.s)/900;if(k>1)return false;var p=P(r.v);if(p[2]>0){ctx.strokeStyle='rgba(200,225,255,'+(.7*(1-k))+')';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(p[0],p[1],3+k*18,0,7);ctx.stroke();}return true;});
      if(run)requestAnimationFrame(frame);
    }
    build();
    if(reduce){rotM(0);frame(performance.now());return;}
    rotM(0);frame(performance.now());
    if('IntersectionObserver' in window){new IntersectionObserver(function(es){var v=es[0].isIntersecting;if(v&&!run){run=true;requestAnimationFrame(frame);}else if(!v)run=false;}).observe(box);}
    var to;window.addEventListener('resize',function(){clearTimeout(to);to=setTimeout(build,200);});
  });
})();
