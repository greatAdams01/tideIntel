import './styles.css';
import {createCreek} from './creek.js';
import {createSignalLayer} from './signals.js';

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
let refreshField=()=>{};
const signalLayer=createSignalLayer(stage,()=>refreshField());
if(context)startField();

function startField(){
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=reducedMotion.matches,visible=true,raf=0,lastTime=0,clock=0,width=0,height=0;
  let points=[],pointer={x:-9999,y:-9999},pointerActive=false;
  const ink=[24,29,34],clay=[189,96,68];
  let seed=48291;
  function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  function smooth(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
  let creek;
  function distanceFromWater(x,y){
    return creek.distanceFromWater(x,y);
  }
  function project(x,z,relief=0){
    const spread=width<650?width*.48:width*.44;
    return {x:width*.5+x*spread*(1+z*.09),y:height*.49+z*height*.45-relief*height*.13};
  }
  function point(x,z,color,alpha,r,phase){
    const hill=Math.sin(x*8+z*3)*.35+Math.cos(z*10-x*2)*.2;
    const p=project(x,z,hill);
    points.push({bx:p.x,by:p.y,x:p.x,y:p.y,phase,color,alpha,r,dx:0,dy:0});
  }
  function build(){
    seed=48291;points=[];creek=createCreek(project,height);
    const total=width<650?10500:26000;
    for(let i=0;i<total;i++){
      const x=(random()*2-1)*1.2,z=(random()*2-1)*.91;
      const ridge=.085*Math.sin(x*8)+.06*Math.cos(x*16);
      const edge=1-(x*x/1.43+z*z/(.58+ridge));
      if(edge<-.18||random()>smooth(-.18,.15,edge))continue;
      const hill=Math.sin(x*8+z*3)*.35+Math.cos(z*10-x*2)*.2;
      const projected=project(x,z,hill);
      const d=distanceFromWater(projected.x,projected.y);
      if(d<2)continue;
      const mottling=Math.sin(x*19+Math.sin(z*8)*2)+Math.cos(z*22+x*7)+Math.sin(x*32-z*11)*.5;
      const bank=d<18;
      const density=bank?.95:.52+smooth(-.3,1.7,mottling)*.45;
      if(random()>density)continue;
      const color=bank?ink:(mottling>.1?clay:ink);
      const opacity=(bank?.66:.32+random()*.49)*smooth(-.18,.1,edge);
      point(x,z,color,opacity,.45+random()*.95,random()*Math.PI*2);
    }
    // Fixed depth order avoids distracting flicker or frame-dependent randomness.
    points.sort((a,b)=>a.by-b.by);
    signalLayer.position(creek,width,height);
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
    // Paint banks first, then connected root-like channels so joins stay open.
    function polygon(shape,fill){
      context.beginPath();shape.forEach((p,i)=>i?context.lineTo(p.x,p.y):context.moveTo(p.x,p.y));
      context.closePath();context.fillStyle=fill;context.fill();
    }
    for(const channel of creek.channels)polygon(channel.banks,'#E5D6B8');
    const water=context.createLinearGradient(0,height*.2,width,height*.8);
    water.addColorStop(0,'#F4BD00');water.addColorStop(.46,'#FFC907');water.addColorStop(1,'#EAB100');
    for(const channel of [...creek.channels].reverse())polygon(channel.water,water);
    context.lineCap='round';
    const selected=signalLayer.selection;
    if(selected){
      const line=creek.channels[selected.channelIndex].centers;
      context.beginPath();
      line.slice(0,Math.round(selected.progress*(line.length-1))+1).forEach((p,i)=>i?context.lineTo(p.x,p.y):context.moveTo(p.x,p.y));
      context.strokeStyle='rgba(24,29,34,.58)';context.lineWidth=1.4;
      context.setLineDash([3,5]);context.lineDashOffset=moving?-clock*12:0;context.stroke();context.setLineDash([]);
    }
    // Current flecks follow every generation of the creek network.
    const flow=moving?clock*.032:0;
    for(const [branch,channel]of creek.channels.entries()){
    const count=channel.depth===0?38:channel.depth===1?8:2;
    for(let k=0;k<count;k++){
      const u=(k/count+flow+branch*.12)%1,step=u*(channel.centers.length-1),i=Math.floor(step),f=step-i;
      const p=channel.centers[i],q=channel.centers[Math.min(i+1,channel.centers.length-1)];
      const across=Math.sin(k*7.3)*.67*p.radius;
      const x=p.x+(q.x-p.x)*f+p.nx*across,y=p.y+(q.y-p.y)*f+p.ny*across;
      const length=2.5+(k%4)*1.4;
      context.strokeStyle=k%5===0?'rgba(255,253,225,.8)':'rgba(255,244,178,.38)';
      context.lineWidth=k%5===0?1.5:.7;
      context.beginPath();context.moveTo(x,y);context.lineTo(x+p.tx*length,y+p.ty*length);context.stroke();
    }
    }
    const settle=paused||reducedMotion.matches?1:smooth(0,2.2,clock);
    for(const p of points){
      const drift=moving?Math.sin(clock*.28+p.phase)*.65:0;
      const driftY=moving?Math.cos(clock*.23+p.phase*1.4)*.5:0;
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
    stage.dataset.motion=paused||reducedMotion.matches?'paused':'running';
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
  refreshField=()=>{draw(canAnimate());requestFrame()};
  updateControl();resize();stage.classList.add('canvas-ready');
}
