// A small landscape printer. All the marks are generated locally from one seed.
(() => {
  const canvas = document.querySelector('#landscape');
  const c = canvas.getContext('2d');
  if (!c) return;
  const W = 820, H = 520;
  const paper = '#faf7ef', ink = '#1a2d32', vermilion = '#dc482b';
  const seed = 53;
  const water = [], reflections = [];
  function line(x,y,u,v,color,opacity=1,width=1) {
    c.strokeStyle = color; c.lineWidth = width; c.globalAlpha = opacity;
    c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.stroke();
  }
  function polygon(points,color,alpha=1) {
    c.globalAlpha = alpha; c.fillStyle = color;
    c.beginPath(); for (const point of points) c.lineTo(...point);
    c.closePath(); c.fill();
  }
  // A shared wave field keeps nearby marks together. Foreshortening packs
  // distant ripples more tightly near the shore.
  function addRipple(x,y,length,tilt,color,alpha,width) {
    const edge = Math.min(1,x/140,(W-x-length)/140);
    if (edge <= 0 || alpha < .012 || length < .4) return;
    const z = Math.sqrt(Math.max(0,y-351)/140);
    water.push({x,y,length,tilt,color,alpha:alpha*edge*edge,width,z,
      swell:42*z + x*.017, wind:88*z - x*.048, gleam:x*.11 + y*.37});
  }

  // Retain the painted ridges as separate strips so that moving fog can pass
  // between them without redrawing thousands of stipples and hatch marks.
  const layers = {};
  const pines = [], birds = [], streaks = [];
  function surface(w,h) {
    const image = document.createElement('canvas');
    image.width = w*2;
    image.height = h*2;
    return image;
  }
  function keepLayer(key, x, y, width, height) {
    const image = surface(width,height);
    image.getContext('2d').drawImage(canvas, -x*2, -y*2);
    layers[key] = {image,x,y,width,height};
    c.clearRect(0,0,W,H);
    c.globalAlpha=1;
  }
  function layer(key) {
    const {image,x,y,width,height}=layers[key];
    c.globalAlpha=1;
    c.drawImage(image,x,y,width,height);
  }

  const tau = 2*Math.PI;
  function smooth(n) {
    const v = Math.max(0, Math.min(1,n));
    return v*v*(3-2*v);
  }
  function breeze(x,t) {
    const pass=t-x*.012;
    return .56*Math.sin(.93*pass)+.30*Math.sin(1.56*pass+.5)+.14*Math.sin(2.16*pass-1);
  }
  function paintPines(t) {
    // Motion increases with height above the root. A gust reaches the
    // branches a little later than the trunk.
    for(const tree of pines){
      const {x,y,h,bend,color,alpha,branches}=tree;
      const lean=bend+h*(.02+.084*breeze(x,t));
      const flutter=.036*h*Math.sin(2.64*t-x*.035);
      c.globalAlpha=alpha;
      c.strokeStyle=color;
      c.lineWidth=Math.min(1.65,h*.055);
      c.beginPath();
      c.moveTo(x,y);
      c.quadraticCurveTo(x+.19*lean,y-.48*h,x+lean,y-h);
      c.stroke();
      for(const b of branches) {
        const u=x+lean*b.flex, v=y-h*b.f;
        c.lineWidth=b.width;
        c.beginPath();
        c.moveTo(u,v);
        c.lineTo(u+b.w+flutter*b.flex*.36,v+b.drop+b.w*flutter*.034);
        c.stroke();
      }
    }
    c.globalAlpha=1;
  }

  // Paint torn, tapering cloud banks once. The fine dry-brush streaks
  // are part of the cloud, so they travel together without flickering.
  function cloudTexture(seed) {
    const image=surface(290,68);
    const g=image.getContext('2d');
    g.scale(2,2);
    const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const center=x=>35+Math.sin(x*.039+seedPhase)*2.6+Math.cos(x*.08)*.9;
    const seedPhase=random()*tau;
    g.fillStyle=paper; g.strokeStyle=paper; g.lineCap='round';
    for(let j=0;j<110;j++){
      const x=40+random()*210;
      const f=Math.sin(Math.PI*(x-40)/210);
      const r=6+random()*32;
      const y=center(x)+(random()-.55)*15*f;
      g.globalAlpha=.055*f;
      g.beginPath();
      g.ellipse(x,y,r,f*(1.5+random()*10),0,0,tau); g.fill();
    }
    for(let j=0;j<1650;j++){
      const x=8+random()*274;
      const f=Math.sin(Math.PI*x/290);
      const y=center(x)+(random()+random()+random()-1.56)*(5+13*f);
      const len=Math.min(x-1,289-x,1+random()**5*44);
      g.lineWidth=.25+random()*.95;
      g.globalAlpha=(.055+random()*.25)*f;
      g.beginPath();
      g.moveTo(x-len,y); g.lineTo(x+len,y+(random()-.5)*1.2); g.stroke();
    }
    return image;
  }
  const clouds=[cloudTexture(83),cloudTexture(121),cloudTexture(207)];
  // Stagger the banks at each depth. Wrap only after the trailing tip
  // has cleared the opposite edge of the print.
  function mist(t, i, x, y, w, h, speed, strength) {
    const span=W+w;
    const cx=(x+w/2+speed*t)%span-w/2;
    const cy=y+2.1*Math.sin(t*.39+x);
    c.globalAlpha=strength*(.85+.15*Math.cos(x+t*.32));
    c.drawImage(clouds[i],cx-w/2,cy-h/2,w,h);
    c.globalAlpha=1;
  }
  function paintSky(t) {
    // Thin slivers of cloud pass across the bottom of the sun.
    c.save();
    c.beginPath();
    c.arc(500,140,103,0,tau);
    c.clip();
    for (const s of streaks) {
      const x=500+((s.x-500+450+t*s.speed)%300)-150;
      const fade=smooth((150-Math.abs(x-500))/38);
      line(x-s.len/2,s.y,x+s.len/2,s.y,paper,s.alpha*fade,s.width);
    }
    c.restore();
    mist(t,0,454,160,213,26,5.1,.43);
    mist(t,2,588,185,257,30,5.8,.51);
  }

  function paintBirds(t) {
    // Two flights enter at different times. The rear birds coast longer
    // and have shorter projected wingspans.
    for(const b of birds) {
      const {phase,size,bank,far}=b;
      const x=((b.x+120+t*19)%1060)-120+4*Math.sin(.81*t+phase);
      if(x<0 || x>W) continue;
      const beat=phase+t*(10.2+phase*.24);
      const burst=smooth((Math.sin(phase*.82+t*1.25)+.04)*1.7);
      const flap=burst*(.53*Math.sin(beat)+.08*Math.sin(2*beat));
      const arc=11*Math.sin(.013*x+.36)+5*Math.cos(.63*t+phase);
      const y=b.y+arc+size*.13*flap;
      const roll=bank*.57+.13*Math.cos(.013*x+.36)+.095*Math.sin(t*.93+phase);
      const span=1-.16*Math.abs(flap);
      const elbow=-.25-.5*flap;
      const tip=-.33-flap-.11*burst*Math.cos(beat);
      c.save();
      c.globalAlpha=(far ? .63 : 1)*smooth(Math.min(x,W-x)/110);
      c.fillStyle=ink;
      c.translate(x,y); c.rotate(roll); c.scale(size*span,size);
      // Both wings bend at the wrist. A small body joins the two strokes.
      c.beginPath();
      c.moveTo(-1,tip);
      c.quadraticCurveTo(-.59,elbow-.18,-.31,elbow*.57);
      c.quadraticCurveTo(-.15,elbow*.34,-.01,-.035);
      c.quadraticCurveTo(.42,elbow*1.95,1,tip-.13);
      c.quadraticCurveTo(.47,elbow*1.26,.10,.13);
      c.quadraticCurveTo(.04,.28,-.075,.16);
      c.quadraticCurveTo(-.42,elbow*1.12,-1,tip);
      c.fill();
      c.restore();
    }
  }

  function paintLandscape() {
    let state = seed;
    const rand = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
    const between = (a, b) => a + (b - a) * rand();
    const bell = () => rand() + rand() + rand() - 1.5;
    const gaussian = (t, w) => Math.exp(-t * t / (2 * w * w));
    c.setTransform(2,0,0,2,0,0);
    c.clearRect(0,0,W,H);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    function dot(x,y,r,color,opacity=1) {
      c.globalAlpha = opacity;
      c.fillStyle = color;
      c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fill();
    }
    const first = seed === 53;
    const sun = first ? 500 : between(326,550);
    const sunY = first ? 140 : between(114,165);
    const radius = first ? 103 : between(65,103);
    dot(sun,sunY,radius,vermilion);
    // Uneven ink and a handful of very fine breaks in the print.
    for(let i=0;i<11500;i++){
      const a = rand()*Math.PI*2, r = Math.sqrt(rand())*radius;
      dot(sun+Math.cos(a)*r,sunY+Math.sin(a)*r,between(.13,.84),i%3 ? paper : '#961f10',rand()**3*.5);
    }
    for(let i=0;i<26;i++) {
      const x = sun + bell()*105, y = sunY + between(-.24, .75)*radius;
      const len=between(6,80);
      streaks.push({x:x+len/2,y,len,alpha:rand()*.68,width:rand()*1.4,speed:4+y*.016});
    }
    keepLayer('sun',390,30,220,222);
    // Nested intervals of noise, with broad shoulders and sharp little crags.
    function noise(n, scale, amount) {
      let result = new Float32Array(n);
      for(let gap=scale; gap>=1; gap=Math.floor(gap/2)) {
        let a = between(-amount,amount);
        for(let j=0;j<n;j+=gap) {
          let b = between(-amount,amount);
          for(let k=0;k<gap && j+k<n;k++) result[j+k] += a+(b-a)*k/gap;
          a=b;
        }
        amount *= .585;
      }
      return result;
    }
    function pine(x,y,h,color,alpha) {
      const bend = h*between(-.09,.09);
      const flexible=h>23 || (h>15 && x<265 && x>55);
      const branches=flexible ? [] : null;
      if(flexible) pines.push({x,y,h,bend,color,alpha,branches});
      else line(x,y,x+bend,y-h,color,alpha,Math.min(1.65,h*.055));
      for(let i=0;i<h*1.22;i++){
        const f=between(.13,.98);
        const w=(i%2?1:-1)*h*(1.09-f)*between(.07,.28);
        const u=x+bend*f, v=y-f*h;
        const drop=between(.1,.55)*Math.abs(w);
        const width=between(.28,.98)*Math.min(2,h*.1);
        if(flexible) branches.push({f,w,drop,width,flex:f*(.38+.62*f)});
        else line(u,v,u+w,v+drop,color,alpha,width);
      }
    }
    function ridge(base, peaks, rough, color, opacity, trees=0) {
      let profile = noise(W,79,rough);
      const shadow = noise(W,68,.54);
      for(let x=0;x<W;x++) {
        let level=0;
        for(const [pos,height,width] of peaks) level+=height*gaussian(x-pos,width);
        profile[x]=level < .7 ? 0 : Math.max(0,level + profile[x]*Math.min(1,level/34));
      }
      c.save();
      c.beginPath(); c.moveTo(0,base);
      for(let x=0;x<W;x++) c.lineTo(x,base-profile[x]);
      c.lineTo(W,base); c.closePath(); c.clip();
      c.globalAlpha=1; c.fillStyle=paper; c.fillRect(0,0,W,base);
      let wash=c.createLinearGradient(0,base-Math.max(...profile),0,base);
      wash.addColorStop(0,color); wash.addColorStop(.48,color);
      wash.addColorStop(1,trees ? color : paper);
      c.fillStyle=wash; c.globalAlpha=opacity; c.fillRect(0,0,W,base);
      for(let x=1;x<W-1;x++) {
        const h=profile[x], y=base-h;
        const slope = (profile[Math.max(x-6,0)]-profile[Math.min(x+6,W-1)])/12;
        const strength = Math.max(.08,(.41 + shadow[x]*.57 + slope*.65)*opacity);
        const off = Math.max(-.92,Math.min(.92,-slope*.8-.26));
        for(let j=0;j<h*.37;j++) {
          const z = rand()**1.65, u=x+off*z*h, v=y+z*h;
          const a=Math.min(.92,strength*rand()*(trees ? 1.65 : 1-z));
          if(j%5===1) line(u,v,u+off*9+bell(),v+between(1,13),ink,a*.8,rand()*1.25);
          else dot(u+bell()*3,v,between(.18,1.10),j%4?ink:paper,j%4?a:a*.62);
        }
      }
      c.restore();
      if(trees) {
        for(let x=6;x<W-5;x++){
          if(profile[x]<3 || rand()>.6) continue;
          let h=trees*(.18+.82*rand()**2)*Math.min(1,profile[x]/45);
          pine(x,base-profile[x]+2,h,color,between(.56,.99));
        }
        for(let k=0;k<950;k++) {
          const x=Math.floor(rand()*W);
          const y=base+rand()**2*Math.min(32,profile[x]*.32);
          const length=rand()*20, alpha=between(.03,.45), width=rand()*1.25;
          if (profile[x]>1 && k%2===0) addRipple(x,y,length,0,color,alpha,width);
          else line(x,y,x+length,y,color,alpha*.65,width);
        }
      }
    }
    const shift = () => first ? 0 : bell()*75;
    const peak = () => first ? 1 : between(.78,1.2);
    ridge(325, [[168+shift(),94*peak(),66],[325+shift(),163*peak(),68],[488,74,66],[655+shift(),160*peak(),87]], 22, '#859092',.45);
    ridge(330, [[174,60,65],[260+shift(),111*peak(),55],[339,42,53],[590+shift(),115*peak(),93],[688+shift(),133*peak(),50]], 20, '#728588',.64);
    keepLayer('distant',0,60,W,280);
    ridge(344, [[166+shift(),120*peak(),75],[302,69,54],[601+shift(),80*peak(),66],[717+shift(),138*peak(),86]], 19, '#465f67',.75);
    ridge(352, [[78,117*peak(),82],[199+shift(),60,76],[271+shift(),30,55],[662+shift(),81*peak(),105],[798,107,75]], 13, '#344d55',.78,12);
    keepLayer('middle',0,110,W,285);
    // Reflected light.
    for(let i=0;i<1240;i++){
      let x=410+bell()*294, y=353+rand()**1.75*134;
      const glint=Math.abs(x-sun)<(y-316)*.38*rand()+26;
      const a=glint ? .7 : .33;
      addRipple(x,y,rand()**2*43+1,bell()*.78,glint?vermilion:'#355461',a*rand()*(1-(y-353)/145),between(.4,1.65));
    }
    ridge(378, [[75,78,90],[201+shift(),34*peak(),59]], 12, '#243b42',.94,23);
    ridge(395, [[650+shift(),48*peak(),51],[767,101*peak(),74]], 11, ink,.95,36);
    for(let i=0;i<29;i++) {
      const x=between(645,797);
      pine(x,359-.36*(x-645),between(19,76)*(1+.003*(x-645)),ink,.96);
    }
    keepLayer('shore',0,145,W,295);
    // Keep the same broken ink marks for each frame of the reflection.
    for(let i=0;i<45;i++){
      const y=3+rand()**2*40, x=bell()*17;
      reflections.push({x,y,alpha:rand()*(1-y/44)*.85,width:rand()+.4});
    }
    // The first six start in the original print's formation.
    for(const [dx,dy,size] of [[-65,24,7],[-29,3,11],[11,-8,14],[52,-39,8],[85,-21,5],[6,26,6]]) {
      birds.push({x:260+dx+bell()*17,y:107+dy+bell()*12,size,
        bank:between(-.45,.32),phase:birds.length*1.63,far:false});
    }
    for(const [x,y,size] of [[752,111,5.8],[790,86,9.5],[824,102,7.8],[856,73,5.2]]) {
      birds.push({x,y,size,bank:-.15,phase:birds.length*1.41,far:true});
    }
    // Let the print dissolve into the paper at the sides.
    c.globalAlpha=1;
    // Only the sides need a dry-brush mask. Cache its inverse for erasing.
    // Feather the last marks irregularly, like a dry brush.
    const fringe = noise(H, 37, 22);
    const edge=c.createLinearGradient(0,0,W,0);
    for(const [p,a] of [[0,0],[.035,.03],[.16,.87],[.22,1],[.8,1],[.9,.83],[.98,.025],[1,0]]) edge.addColorStop(p,'rgba(0,0,0,'+(1-a)+')');
    c.fillStyle=edge; c.fillRect(0,0,W,H);
    for(let y=0;y<H;y++){
      for(let side=0;side<2;side++){
        const x=side ? W : 0;
        const length=40+fringe[side?H-y-1:y]+gaussian(y-282,65)*38;
        for(let j=0;j<7;j++) line(x,y,x+(1-2*side)*length*between(.35,1.6),y+bell()*3,ink,rand()*.58,between(.3,.95));
      }
    }
    // The center of the mask is transparent so it costs nothing to omit it.
    for (const x of [0,W-192]) {
      const image=surface(192,H);
      image.getContext('2d').drawImage(canvas,-x*2,0);
      layers[x]={image,x,y:0,width:192,height:H};
    }
    c.clearRect(0,0,W,H);
  }
  paintLandscape();

  function paintWater(t) {
    // The shores are opaque. Drawing behind them keeps water off the land.
    c.globalCompositeOperation='destination-over';
    for(const r of water) {
      const a=Math.sin(r.swell-t*1.75);
      const b=Math.sin(r.wind-t*2.47);
      const shimmer=Math.sin(r.gleam+t*1.36);
      const x=r.x + (.36+r.z)*(4.2*a+2.0*b);
      const y=r.y + r.z*(1.8*b+.85*a);
      const half=r.length*.5*(1+.28*b+.13*shimmer);
      const light=.95+.5*a+.37*shimmer;
      line(x+r.length*.5-half,y,x+r.length*.5+half,y+r.tilt,r.color,
        Math.min(.92,r.alpha*light),r.width*(1+.23*b));
    }
    c.globalCompositeOperation='source-over';
  }

  function paintBoat(t) {
    // The hull drifts at anchor. Roll follows the slope of the swell,
    // slightly out of phase with the vertical motion.
    const x=392+13*Math.sin(.39*t)+2.4*Math.sin(1.07*t);
    const swell=42*Math.sqrt(59/140)+x*.017-1.75*t;
    const chop=88*Math.sqrt(59/140)-x*.048-2.47*t;
    const y=410+2.85*Math.sin(swell)+.85*Math.sin(chop);
    const roll=.054*Math.cos(swell)-.018*Math.cos(chop);
    c.save();
    c.translate(x,y);

    // Short horizontal strokes break up the mirrored sails as the water passes.
    for(const r of reflections) {
      const wave=Math.sin(r.y*.48-2.47*t+r.x*.043);
      const u=r.x*(1-.012*r.y)+roll*r.y+wave*(1.5+.11*r.y);
      const v=r.y*(1+.07*Math.cos(swell))+.95*wave;
      const w=5.6+2.4*Math.cos(r.y*.32-1.75*t);
      line(u-w,v,u+w,v,r.x>3?vermilion:ink,r.alpha*(.89+.26*wave),r.width);
    }
    // Ripples spread outward from the hull, fading before the next cycle.
    for(let i=0;i<3;i++) {
      const age=(t/5.2+i/3)%1;
      const radius=22+47*age;
      const a=Math.sin(Math.PI*age)*(1-age)*.54;
      for(const side of [-1,1]) {
        c.strokeStyle='#355461'; c.globalAlpha=a; c.lineWidth=1.15-age*.55;
        c.beginPath();
        c.moveTo(side*radius*.64,-1-age*2);
        c.quadraticCurveTo(side*radius*1.48,2+age*4,side*radius*.38,3+age*9);
        c.stroke();
      }
    }

    c.rotate(roll);
    polygon([[-23,-6],[20,-5],[27,-9],[19,0],[-16,0]],ink);
    line(1,-4,1,-62,ink,1,1.34);
    const wind=.9*Math.sin(1.35*t)+.35*Math.sin(2.9*t);
    c.fillStyle=ink;
    c.beginPath(); c.moveTo(-1,-59); c.lineTo(-2,-10); c.lineTo(-19,-10);
    c.quadraticCurveTo(-8+wind,-33,-1,-59); c.fill();
    c.fillStyle=vermilion;
    c.beginPath(); c.moveTo(4,-52); c.lineTo(4,-12); c.lineTo(23,-11);
    c.quadraticCurveTo(16+wind,-33,4,-52); c.fill();
    c.restore();
  }

  function draw(t) {
    c.clearRect(0,0,W,H);
    layer('sun');
    paintSky(t);
    paintBirds(t);
    layer('distant');
    mist(t,1,247,221,238,57,6.5,.48);
    mist(t,0,580,247,309,74,6.5,.53);
    mist(t,2,793,215,215,47,6.5,.38);
    layer('middle');
    mist(t,0,145,292,265,47,9,.47);
    mist(t,2,399,309,315,58,9,.38);
    mist(t,1,700,277,280,64,9,.48);
    layer('shore');
    paintPines(t);
    c.globalCompositeOperation='destination-out';
    layer(0); layer(W-192);
    c.globalCompositeOperation='source-over';
    paintWater(t);
    paintBoat(t);
  }

  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let inView=true, frame=0, last=null, elapsed=0;
  function tick(now) {
    const delta=now-last;
    if(last===null || delta>=1000/30-.5) {
      if(last!==null) elapsed+=Math.min(delta,100)/1000;
      last=now;
      draw(elapsed);
    }
    frame=requestAnimationFrame(tick);
  }
  function update() {
    cancelAnimationFrame(frame);
    last=null;
    if(inView && !document.hidden && !reduced.matches) frame=requestAnimationFrame(tick);
  }

  draw(0);
  document.addEventListener('visibilitychange',update);
  reduced.addEventListener('change',update);
  if('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{
      inView=entry.isIntersecting;
      update();
    }).observe(canvas);
  }
  update();
})();
