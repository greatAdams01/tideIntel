// Motion Mini controls DOM/compositor animation. Canvas still paints the grains.
import {animate} from 'motion/mini';

export function createPageMotion(stage){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const art=stage.querySelector('.field-art');
  const dots=[...stage.querySelectorAll('.signal-dot')];
  const halos=[...stage.querySelectorAll('.signal-halo')];
  let loops=[],composition=null,cardAnimation=null,dotAnimations=[],copyAnimations=[],running=false,selected=-1;
  function resetLoops(){
    for(const animation of loops)animation.cancel();
    loops=[];composition=null;art.style.transform='none';
    halos.forEach(halo=>{halo.style.opacity='0';halo.style.transform='scale(.5)'});
    if(reduced.matches)return;
    composition=animate(art,{transform:[
      'perspective(1200px) rotateX(2.5deg) rotateY(-1deg) translateY(0px)',
      'perspective(1200px) rotateX(-2deg) rotateY(1deg) translateY(-8px)',
      'perspective(1200px) rotateX(2.5deg) rotateY(-1deg) translateY(0px)',
    ]},{duration:12,repeat:Infinity,ease:'easeInOut'});
    loops.push(composition);
    halos.forEach((halo,index)=>loops.push(animate(halo,{
      opacity:[0,.55,0],transform:['scale(.45)','scale(1.1)','scale(2.3)'],
    },{duration:3.6,repeat:Infinity,delay:index*.45,ease:'easeOut'})));
    updatePlayback();
  }
  function updatePlayback(){
    for(const animation of loops){if(running&&!reduced.matches)animation.play();else animation.pause()}
    if(selected>=0)composition?.pause();
  }
  function clearCard(card){
    cardAnimation?.cancel();cardAnimation=null;
    card.style.opacity='1';card.style.transform='none';
  }
  function enterCopy(){
    if(reduced.matches)return;
    const elements=[...document.querySelectorAll('.hero-copy > *')];
    copyAnimations=elements.map((element,index)=>animate(element,{
      opacity:[0,1],transform:['translateY(20px)','translateY(0px)'],
    },{duration:.65,delay:index*.07,ease:[.16,1,.3,1]}));
  }
  reduced.addEventListener('change',()=>{
    resetLoops();
    if(reduced.matches){
      cardAnimation?.complete();
      dotAnimations.forEach(animation=>animation.complete());
      copyAnimations.forEach(animation=>animation.complete());
    }
  });
  resetLoops();enterCopy();
  return {
    setRunning(next){
      if(running===next)return;running=next;updatePlayback();
      if(!next){cardAnimation?.complete();dotAnimations.forEach(animation=>animation.complete());copyAnimations.forEach(animation=>animation.complete())}
    },
    select(index){
      selected=index;stage.dataset.signalActive=String(index>=0);
      dotAnimations.forEach(animation=>animation.cancel());dotAnimations=[];
      dots.forEach((dot,i)=>{
        const scale=i===index?1.25:1;
        if(reduced.matches||!running)dot.style.transform=`scale(${scale})`;
        else dotAnimations.push(animate(dot,{transform:`scale(${scale})`},{duration:.25,ease:[.16,1,.3,1]}));
      });
      updatePlayback();
    },
    showCard(card){
      clearCard(card);
      if(reduced.matches||!running)return;
      cardAnimation=animate(card,{
        opacity:[0,1],transform:['translateY(10px) scale(.97)','translateY(0px) scale(1)'],
      },{duration:.28,ease:[.16,1,.3,1]});
    },
    hideCard:clearCard,
  };
}
