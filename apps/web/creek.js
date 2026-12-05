// An illustrative creek network with irregular, tapering, root-like channels.
function cubic(p,t){
  const s=1-t;
  return [0,1].map(a=>s*s*s*p[0][a]+3*s*s*t*p[1][a]+3*s*t*t*p[2][a]+t*t*t*p[3][a]);
}
function ribbon(centers,radius,depth=0){
  const left=[],right=[],bankLeft=[],bankRight=[];
  centers.forEach((p,i)=>{
    const a=centers[Math.max(0,i-1)],b=centers[Math.min(centers.length-1,i+1)];
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1,u=i/(centers.length-1);
    p.tx=dx/length;p.ty=dy/length;p.nx=-p.ty;p.ny=p.tx;
    p.radius=depth?Math.max(.12,radius*Math.pow(1-u,.85)):radius*(.93+.14*Math.sin(u*8));
    const bank=Math.max(.4,p.radius*.12);
    left.push({x:p.x+p.nx*p.radius,y:p.y+p.ny*p.radius});
    right.push({x:p.x-p.nx*p.radius,y:p.y-p.ny*p.radius});
    bankLeft.push({x:p.x+p.nx*(p.radius+bank),y:p.y+p.ny*(p.radius+bank)});
    bankRight.push({x:p.x-p.nx*(p.radius+bank),y:p.y-p.ny*(p.radius+bank)});
  });
  return {centers,depth,water:[...left,...right.reverse()],banks:[...bankLeft,...bankRight.reverse()]};
}
export function createCreek(project,height){
  let seed=28719;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  const trunk=[];
  const bends=[
    [[-1.4,.43],[-.96,.52],[-.69,-.34],[-.27,-.17]],
    [[-.27,-.17],[.12,-.06],[.32,.48],[.65,.13]],
    [[.65,.13],[.9,-.12],[.98,-.5],[1.4,-.35]],
  ];
  for(const [i,b]of bends.entries())for(let n=i?1:0;n<=65;n++){const [x,z]=cubic(b,n/65);trunk.push(project(x,z))}
  const main=ribbon(trunk,height*.025),channels=[main];
  function grow(start,angle,length,radius,depth){
    const bend=(random()-.5)*.85;
    const end=[start.x+Math.cos(angle+bend*.28)*length,start.y+Math.sin(angle+bend*.28)*length];
    const control=[[start.x,start.y],
      [start.x+Math.cos(angle-bend)*length*.36,start.y+Math.sin(angle-bend)*length*.36],
      [end[0]-Math.cos(angle+bend)*length*.32,end[1]-Math.sin(angle+bend)*length*.32],end];
    const centers=[];
    for(let n=0;n<=25;n++){const [x,y]=cubic(control,n/25);centers.push({x,y})}
    channels.push(ribbon(centers,radius,depth));
    if(depth>=4||length<13)return;
    grow(centers[12],angle+(depth%2?-.7:.7)+(random()-.5)*.28,length*(.53+random()*.13),radius*.48,depth+1);
    grow(centers[19],angle+(depth%2?.58:-.58)+(random()-.5)*.3,length*(.39+random()*.14),radius*.29,depth+1);
  }
  const roots=[
    [.10,-1.03,.33],[.19,1.86,.34],[.30,-2.03,.34],[.40,1.06,.36],
    [.52,-1.08,.38],[.64,1.65,.31],[.76,-2.12,.32],[.86,.98,.29],
  ];
  for(const [u,angle,scale]of roots)grow(trunk[Math.round(u*(trunk.length-1))],angle,height*scale,height*.011,1);
  const buckets=new Map(),cell=32;
  for(const c of channels)for(let i=0;i<c.centers.length;i+=2){
    const p=c.centers[i],key=`${Math.floor(p.x/cell)},${Math.floor(p.y/cell)}`;
    if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(p);
  }
  function distanceFromWater(x,y){
    let best=Infinity;const gx=Math.floor(x/cell),gy=Math.floor(y/cell);
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
      for(const p of buckets.get(`${gx+dx},${gy+dy}`)||[])best=Math.min(best,Math.hypot(x-p.x,y-p.y)-p.radius);
    }
    return best;
  }
  return {channels,centers:trunk,distanceFromWater};
}
