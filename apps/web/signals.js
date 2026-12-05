// These are illustrative states, not sensor readings or an operational feed.
const examples=[
  {label:'Motion',title:'Motion sensor',message:'Movement near this node.',status:'Example signal',channel:0,progress:.24},
  {label:'Location',title:'Location context',message:'An observation, placed on the map.',status:'Planned capability',root:4,progress:.47},
  {label:'Field note',title:'Field observation',message:'Obstruction reported. Needs checking.',status:'Example report',channel:0,progress:.74},
  {label:'Landing',title:'Landing point',message:'A local access point, noted.',status:'Example observation',root:1,progress:.68},
  {label:'Route',title:'Route context',message:'Local knowledge connects the route.',status:'Planned capability',root:2,progress:.68},
  {label:'Conditions',title:'Creek conditions',message:'Changing conditions, recorded here.',status:'Example observation',root:3,progress:.7},
  {label:'Record',title:'Incident record',message:'A report linked to this waterway.',status:'Planned capability',root:5,progress:.65},
  {label:'Review',title:'Field review',message:'An observation awaiting verification.',status:'Example report',root:6,progress:.72},
];

export function createSignalLayer(stage,onChange,motion){
  const layer=stage.querySelector('.signal-layer');
  const card=layer.querySelector('.signal-card');
  const buttons=[...layer.querySelectorAll('.signal-node')];
  const title=card.querySelector('.signal-title');
  const message=card.querySelector('.signal-message');
  const status=card.querySelector('.signal-status');
  let active=-1,pinned=false,geometry=[],fieldWidth=0,fieldHeight=0,hideTimer;
  function positionCard(){
    if(active<0)return;
    const area=stage.getBoundingClientRect(),button=buttons[active].getBoundingClientRect();
    fieldWidth=area.width;fieldHeight=area.height;
    const p=geometry[active]??{x:button.left-area.left+button.width/2,y:button.top-area.top+button.height/2};
    const w=Math.min(208,fieldWidth-32);
    const left=Math.max(16,Math.min(fieldWidth-w-16,p.x-w/2));
    card.style.width=`${w}px`;
    const cardHeight=card.getBoundingClientRect().height||100;
    const top=p.y>cardHeight+24?p.y-cardHeight-24:p.y+35;
    const maximumTop=Math.max(8,Math.min(fieldHeight-cardHeight-46,innerHeight-area.top-cardHeight-12));
    card.style.width=`${w}px`;card.style.left=`${left}px`;
    card.style.top=`${Math.max(8,Math.min(maximumTop,top))}px`;
  }
  function show(index,lock=false){
    clearTimeout(hideTimer);
    const changed=active!==index||card.hidden;
    active=index;pinned=lock;
    const data=examples[index];
    title.textContent=data.title;message.textContent=data.message;status.textContent=data.status;
    card.hidden=false;
    buttons.forEach((button,i)=>{button.setAttribute('aria-expanded',String(i===index));button.classList.toggle('is-active',i===index)});
    positionCard();motion.select(index);onChange();
    if(changed)motion.showCard(card);
  }
  function hide(){
    if(active<0)return;
    active=-1;pinned=false;motion.hideCard(card);card.hidden=true;motion.select(-1);
    buttons.forEach(button=>{button.setAttribute('aria-expanded','false');button.classList.remove('is-active')});
    onChange();
  }
  buttons.forEach((button,index)=>{
    button.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch'&&!pinned)show(index)});
    button.addEventListener('focus',()=>show(index));
    button.addEventListener('click',()=>{if(active===index&&pinned)hide();else show(index,true)});
  });
  layer.addEventListener('pointerleave',()=>{if(!pinned&&!layer.contains(document.activeElement))hideTimer=setTimeout(hide,180)});
  layer.addEventListener('pointerenter',()=>clearTimeout(hideTimer));
  layer.addEventListener('focusout',event=>{if(!layer.contains(event.relatedTarget)&&!pinned)hide()});
  card.querySelector('button').addEventListener('click',()=>{const button=buttons[active];hide();button?.focus();hide()});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&active>=0){event.preventDefault();hide()}});
  document.addEventListener('pointerdown',event=>{if(!layer.contains(event.target))hide()});
  layer.hidden=false;
  return {
    position(creek,width,height){
      fieldWidth=width;fieldHeight=height;
      const roots=creek.channels.filter(channel=>channel.depth===1);
      geometry=examples.map((data,i)=>{
        const channel=data.root===undefined?creek.channels[data.channel]:roots[data.root];
        const point=channel.centers[Math.round(data.progress*(channel.centers.length-1))];
        buttons[i].style.left=`${point.x}px`;buttons[i].style.top=`${point.y}px`;
        return {...point,channelIndex:creek.channels.indexOf(channel),progress:data.progress};
      });
      positionCard();
    },
    get selection(){return active>=0?geometry[active]:null},
  };
}
