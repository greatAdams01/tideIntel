const menuButton=document.querySelector('.menu-toggle');
const menu=document.querySelector('#mobile-menu');
function closeMenu(){menu.hidden=true;menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','Open navigation')}
menuButton.addEventListener('click',()=>{const open=menu.hidden;menu.hidden=!open;menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?'Close navigation':'Open navigation')});
menu.addEventListener('click',event=>{if(event.target.closest('a'))closeMenu()});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!menu.hidden){closeMenu();menuButton.focus()}});
matchMedia('(min-width:651px)').addEventListener('change',event=>{if(event.matches)closeMenu()});

const canvas=document.querySelector('#particle-field');
const stage=document.querySelector('#particle-stage');
const control=document.querySelector('#motion-control');
const context=canvas.getContext('2d',{alpha:true});
if(context)startField();

function startField(){
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=reducedMotion.matches,visible=true,raf=0,lastTime=0,clock=0,width=0,height=0;
  let points=[],pointer={x:-9999,y:-9999},pointerActive=false;
  const ink=[24,29,34],clay=[189,96,68],yellow=[236,177,0];
  let seed=48291;
  function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  function smooth(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
  function mainCreek(x){return .17*Math.sin(x*4.7)+.075*Math.sin(x*9.2)-.045}
  const lines=[];
  // Branches join an abstract creek. These are illustrative curves, never geography.
  for(let branch=0;branch<6;branch++){
    const curve=[];
    for(let i=0;i<=100;i++){
      const t=i/100;
      if(branch===0){const x=-1.2+t*2.4;curve.push([x,mainCreek(x)])}
      else{
        const join=[-.63,-.22,.13,.53,.82][branch-1];
        const dir=branch%2?1:-1;
        const x=join+(t*.34)*Math.sin(branch*2.3)+Math.sin(t*4.4)*.045;
        const z=mainCreek(join)+dir*t*.74;
        curve.push([x,z]);
      }
    }
    lines.push(curve);
  }
  function distance(x,z){let best=9;for(const line of lines){for(let i=0;i<line.length;i+=2){const dx=x-line[i][0],dz=z-line[i][1];const d=dx*dx+dz*dz;if(d<best)best=d}}return Math.sqrt(best)}
  function project(x,z,relief=0){
    const spread=width<650?width*.66:width*.44;
    return {x:width*.5+x*spread*(1+z*.09),y:height*.49+z*height*.45-relief*height*.13};
  }
  function projectedChannel(line){
    return line.map(([x,z])=>project(x,z,Math.sin(x*8+z*3)*.35+Math.cos(z*10-x*2)*.2));
  }
  let channels=[];
  function point(x,z,color,alpha,r,phase){
    const hill=Math.sin(x*8+z*3)*.35+Math.cos(z*10-x*2)*.2;
    const p=project(x,z,hill);
    points.push({bx:p.x,by:p.y,x:p.x,y:p.y,phase,color,alpha,r,dx:0,dy:0});
  }
  function build(){
    seed=48291;points=[];
    const total=width<650?10500:26000;
    for(let i=0;i<total;i++){
      const x=(random()*2-1)*1.2,z=(random()*2-1)*.91;
      const ridge=.085*Math.sin(x*8)+.06*Math.cos(x*16);
      const edge=1-(x*x/1.43+z*z/(.58+ridge));
      if(edge<-.18||random()>smooth(-.18,.15,edge))continue;
      const d=distance(x,z);
      if(d<.038)continue;
      const mottling=Math.sin(x*19+Math.sin(z*8)*2)+Math.cos(z*22+x*7)+Math.sin(x*32-z*11)*.5;
      const bank=d<.06;
      const density=bank?.95:.52+smooth(-.3,1.7,mottling)*.45;
      if(random()>density)continue;
      const color=bank?ink:(mottling>.1?clay:ink);
      const opacity=(bank?.66:.32+random()*.49)*smooth(-.18,.1,edge);
      point(x,z,color,opacity,.45+random()*.95,random()*Math.PI*2);
    }
    // Sand-like yellow grains trace the channels instead of a solid painted line.
    for(const [index,line]of lines.entries()){
      const total=index===0?1350:340;
      for(let j=0;j<total;j++){
        const position=random()*(line.length-1),a=Math.floor(position),t=position-a;
        const x=line[a][0]*(1-t)+line[a+1][0]*t+(random()-.5)*.025;
        const z=line[a][1]*(1-t)+line[a+1][1]*t+(random()-.5)*.017;
        if(x*x/1.6+z*z/.86>1.14)continue;
        point(x,z,yellow,.35+random()*.55,.45+random()*.7,random()*Math.PI*2);
      }
    }
    // Fixed depth order avoids distracting flicker or frame-dependent randomness.
    points.sort((a,b)=>a.by-b.by);
    channels=lines.map(projectedChannel);
  }
  function resize(){
    const bounds=stage.getBoundingClientRect();width=bounds.width;height=bounds.height;
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    context.setTransform(dpr,0,0,dpr,0,0);
    build();draw(false);requestFrame();
  }
  function draw(moving){
    context.clearRect(0,0,width,height);
    // A continuous channel stays legible beneath the sand, including still mode.
    // Outer paper banks separate the waterway from the surrounding particle field.
    context.lineCap='round';context.lineJoin='round';
    for(const [index,line]of channels.entries()){
      const channelWidth=index===0?(width<650?7:11):(width<650?2.8:4.6);
      context.beginPath();
      line.forEach((p,i)=>i?context.lineTo(p.x,p.y):context.moveTo(p.x,p.y));
      context.strokeStyle='rgba(242,235,221,.97)';context.lineWidth=channelWidth+7;context.stroke();
      context.strokeStyle=index===0?'#E8AE00':'#EFC23C';context.lineWidth=channelWidth;context.stroke();
      context.strokeStyle='#FFC907';context.lineWidth=channelWidth*.55;context.stroke();
      // Small light grains travel downstream without moving the channel itself.
      if(moving){
        for(let k=0;k<(index===0?9:3);k++){
          const u=(clock*.055+k/(index===0?9:3)+index*.13)%1;
          const step=u*(line.length-1),a=Math.floor(step),f=step-a;
          const p=line[a],q=line[Math.min(a+1,line.length-1)];
          context.fillStyle='rgba(255,249,216,.95)';context.beginPath();
          context.arc(p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f,index===0?1.6:1,0,Math.PI*2);context.fill();
        }
      }
    }
    const settle=paused||reducedMotion.matches?1:smooth(0,2.2,clock);
    for(const p of points){
      const drift=moving?Math.sin(clock*.36+p.phase)*1.55:0;
      const driftY=moving?Math.cos(clock*.29+p.phase*1.4)*1.15:0;
      let tx=p.bx+drift,ty=p.by+driftY;
      if(settle<1){tx+=Math.cos(p.phase)*27*(1-settle);ty+=Math.sin(p.phase)*20*(1-settle)}
      if(pointerActive&&moving){
        const dx=p.bx-pointer.x,dy=p.by-pointer.y,d=Math.hypot(dx,dy);
        const influence=Math.max(0,1-d/115);
        if(d>1){tx+=(dx/d)*influence*17;ty+=(dy/d)*influence*17}
      }
      // Spring-back continues after pointer leave, settling naturally into place.
      if(moving){p.x+=(tx-p.x)*.075;p.y+=(ty-p.y)*.075}else{p.x=p.bx;p.y=p.by}
      context.fillStyle=`rgba(${p.color[0]},${p.color[1]},${p.color[2]},${p.alpha})`;
      context.beginPath();context.arc(p.x,p.y,p.r,0,Math.PI*2);context.fill();
    }
  }
  function canAnimate(){return !paused&&!reducedMotion.matches&&visible&&!document.hidden}
  function tick(timestamp){
    raf=0;if(!canAnimate()){lastTime=0;return}
    clock+=lastTime?Math.min((timestamp-lastTime)/1000,.05):1/60;lastTime=timestamp;
    draw(true);raf=requestAnimationFrame(tick);
  }
  function requestFrame(){if(canAnimate()&&!raf)raf=requestAnimationFrame(tick)}
  function stopFrame(){if(raf)cancelAnimationFrame(raf);raf=0;lastTime=0}
  function updateControl(){
    control.hidden=false;
    if(reducedMotion.matches){control.disabled=true;control.setAttribute('aria-pressed','true');control.querySelector('.motion-label').textContent='Still view · reduced motion';control.querySelector('.motion-icon').textContent='○'}
    else{control.disabled=false;control.setAttribute('aria-pressed',String(paused));control.querySelector('.motion-label').textContent=paused?'Resume motion':'Pause motion';control.querySelector('.motion-icon').textContent=paused?'▷':'Ⅱ'}
  }
  control.addEventListener('click',()=>{paused=!paused;updateControl();if(paused){stopFrame();draw(false)}else requestFrame()});
  stage.addEventListener('pointermove',event=>{if(event.pointerType==='touch')return;const rect=stage.getBoundingClientRect();pointer={x:event.clientX-rect.left,y:event.clientY-rect.top};pointerActive=true},{passive:true});
  stage.addEventListener('pointerleave',()=>{pointerActive=false});
  reducedMotion.addEventListener('change',()=>{paused=reducedMotion.matches;updateControl();if(paused){stopFrame();draw(false)}else requestFrame()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopFrame();else requestFrame()});
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)requestFrame();else stopFrame()},{threshold:.05}).observe(stage);
  new ResizeObserver(resize).observe(stage);
  updateControl();resize();stage.classList.add('canvas-ready');
}
