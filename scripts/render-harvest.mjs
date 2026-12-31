import sharp from "sharp";
import { mkdirSync } from "node:fs";

// Orthographic studio render of the original harvest illustration.
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>mul(a,1/Math.hypot(...a));
const color=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
const objects=[];
const variant=process.argv[2]??"harvest";
if(!["harvest","growth","quality","delivery"].includes(variant))throw new Error("Unknown scene");
function box(c,r,hex,wood=false){objects.push({type:"box",c,r,col:color(hex),wood});}
function egg(c,r,hex,leaf=false,angle=0,tilt=0){objects.push({type:"egg",c,r,col:color(hex),leaf,angle,tilt});}
if(variant==="harvest"){
// A slatted timber produce crate.
box([0,.15,0],[1.35,.09,.82],"a47843",true);
for(const x of [-1.28,1.28])for(const z of [-.75,.75])
  box([x,.53,z],[.085,.49,.085],"9e723d",true);
for(const y of [.34,.61,.88]){
  for(const z of [-.79,.79])box([0,y,z],[1.33,.105,.055],"d4aa70",true);
  for(const x of [-1.32,1.32])box([x,y,0],[.055,.105,.78],"bd945c",true);
}
const fruit=[
  [-.83,.97,-.38,.39,"cf4a28"],[-.12,1.10,-.38,.43,"a7c65a"],
  [.65,1.03,-.37,.42,"e59b36"],[1.02,1.02,.25,.33,"87517d"],
  [-.83,.94,.33,.39,"e35b30"],[-.16,.98,.35,.42,"d4472a"],
  [.55,.99,.32,.40,"a3c450"],[.25,1.45,-.16,.35,"e96332"]
];
for(const [x,y,z,r,h] of fruit){
  egg([x,y,z],[r,r*.88,r],h);
  if(h==="cf4a28"||h==="e35b30"||h==="d4472a"||h==="e96332"){
    for(let k=0;k<5;k++){
      const a=k*Math.PI*2/5;
      egg([x+Math.cos(a)*r*.21,y+r*.81,z-Math.sin(a)*r*.21],[r*.27,.018,r*.085],"527837",true,a);
    }
  }
  egg([x+.015,y+r*.91,z],[.027,.072,.027],"63823a",true);
}
// Loose foliage at the edge of the crate.
for(let i=0;i<5;i++){
  const x=-1.22+i*.13;
  egg([x,1.04+i*.045,-.62],[.14,.10,.28],"638b3d",true);
}
} else if(variant==="growth"){
  egg([0,.16,0],[.43,.08,.43],"9b7952");
  objects.push({type:"pot",c:[0,.43,0],r:[.45,.28,.45],col:color("c4a47b")});
  egg([0,.71,0],[.44,.055,.44],"765439");
  egg([0,1.15,0],[.045,.55,.045],"63853a",true);
  for(let i=0;i<6;i++){
    const a=i*2.2, y=.87+i*.16;
    egg([Math.cos(a)*.26,y,Math.sin(a)*.26],[.34,.065,.14],i%2?"81ad47":"5d963a",true,-a,.42);
  }
} else if(variant==="quality"){
  egg([0,.22,0],[1.05,.17,.83],"91a87c");
  egg([0,.39,0],[.92,.07,.73],"d5dfb9");
  egg([-.22,.83,0],[.47,.44,.47],"d8502d");
  egg([.49,.72,.14],[.35,.32,.35],"9bbf49");
  for(let k=0;k<5;k++){
    const a=k*Math.PI*2/5;
    egg([-.22+Math.cos(a)*.09,1.19,-Math.sin(a)*.09],[.13,.022,.04],"4b7531",true,a);
  }
  egg([-.22,1.22,0],[.03,.08,.03],"547a32",true);
} else {
  for(const [x,y,z,s] of [[-.54,.53,0,.65],[.53,.47,.14,.55],[.08,1.22,-.12,.46]]){
    box([x,y,z],[s,s*.74,s*.86],"c49a60",true);
    box([x,y+s*.74+.009,z],[s*.16,.012,s*.87],"e1bd83");
    box([x,y,z+s*.86+.01],[s*.16,s*.74,.015],"d6b47e");
  }
}
function hit(o,ro,rd){
  const q=sub(ro,o.c);
  if(o.type==="pot"){
    const h=o.r[1],base=.30,slope=(o.r[0]-base)/(2*h),r=base+slope*(q[1]+h);
    const A=rd[0]**2+rd[2]**2-(slope*rd[1])**2;
    const B=q[0]*rd[0]+q[2]*rd[2]-r*slope*rd[1];
    const C=q[0]**2+q[2]**2-r*r,D=B*B-A*C;
    let best=null;
    if(D>=0&&Math.abs(A)>1e-8)for(const t of [(-B-Math.sqrt(D))/A,(-B+Math.sqrt(D))/A]){
      const p=add(q,mul(rd,t));
      if(t>.001&&Math.abs(p[1])<=h&&(!best||t<best.t))best={t,n:norm([p[0],-slope*(base+slope*(p[1]+h)),p[2]])};
    }
    if(Math.abs(rd[1])>1e-8)for(const y of [-h,h]){
      const t=(y-q[1])/rd[1],p=add(q,mul(rd,t)),radius=base+slope*(y+h);
      if(t>.001&&p[0]**2+p[2]**2<=radius**2&&(!best||t<best.t))best={t,n:[0,Math.sign(y),0]};
    }
    return best;
  }
  if(o.type==="egg"){
    const co=Math.cos(o.angle),si=Math.sin(o.angle);
    const ct=Math.cos(o.tilt),st=Math.sin(o.tilt);
    const rotate=v=>{const x=co*v[0]-si*v[2];return [ct*x+st*v[1],-st*x+ct*v[1],si*v[0]+co*v[2]];};
    const local=rotate(q),dir=rotate(rd);
    const a=dir.map((v,i)=>v/o.r[i]),b=local.map((v,i)=>v/o.r[i]);
    const A=dot(a,a),B=dot(a,b),C=dot(b,b)-1,D=B*B-A*C;
    if(D<0)return null;
    let t=(-B-Math.sqrt(D))/A;if(t<.001)t=(-B+Math.sqrt(D))/A;
    if(t<.001)return null;
    const p=add(local,mul(dir,t)),n=norm(p.map((v,i)=>v/(o.r[i]*o.r[i])));
    const nx=ct*n[0]-st*n[1],ny=st*n[0]+ct*n[1];
    return {t,n:[co*nx+si*n[2],ny,-si*nx+co*n[2]]};
  }
  let near=-Infinity,far=Infinity,axis=0,sign=1;
  for(let i=0;i<3;i++){
    if(Math.abs(rd[i])<1e-8){if(Math.abs(q[i])>o.r[i])return null;continue;}
    let t1=(-o.r[i]-q[i])/rd[i],t2=(o.r[i]-q[i])/rd[i],s=-1;
    if(t1>t2){[t1,t2]=[t2,t1];s=1;}
    if(t1>near){near=t1;axis=i;sign=s;}far=Math.min(far,t2);
    if(near>far)return null;
  }
  if(near<.001)return null;
  const p=add(q,mul(rd,near));
  // Round the shading at edges while retaining straight timber faces.
  const bevel=.035;
  const inner=p.map((v,i)=>Math.max(-o.r[i]+bevel,Math.min(o.r[i]-bevel,v)));
  const n=norm(sub(p,inner));
  return {t:near,n:Number.isFinite(n[0])?n:[0,1,2].map(i=>i===axis?sign:0)};
}
function trace(ro,rd,limit=Infinity){
  let best=null;
  for(const o of objects){const h=hit(o,ro,rd);if(h&&h.t<limit){limit=h.t;best={...h,o};}}
  return best;
}
const camera=norm([3.4,2.9,5.2]),right=norm(cross([0,1,0],camera)),up=norm(cross(camera,right));
const light=norm([-3,6,4]),fill=norm([4,3,-3]);
const W=780,H=600,buf=Buffer.alloc(W*H*4);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const u=((x+.5)/W-.5)*4.35,v=(.5-(y+.5)/H)*3.35;
  const ro=add(add(mul(camera,8),mul(right,u)),add(mul(up,v),[0,.72,0]));
  const rd=mul(camera,-1),h=trace(ro,rd);
  const idx=(y*W+x)*4;
  if(!h)continue;
  const pos=add(ro,mul(rd,h.t)),n=h.n;
  const shadow=trace(add(pos,mul(n,.007)),light,30)?0.32:1;
  const diffuse=Math.max(0,dot(n,light))*shadow;
  const rim=Math.max(0,dot(n,fill))*.19;
  const spec=Math.pow(Math.max(0,dot(n,norm(add(light,camera)))),h.o.wood?24:48)*.21*shadow;
  let grain=1;
  if(h.o.wood){
    const a=pos[0]*2+pos[2]*2,b=pos[1];
    grain=.97+.026*Math.sin(b*155+Math.sin(a*7)*2)+.014*Math.sin(b*320+a*5);
  }
  else if(!h.o.leaf){
    const fleck=Math.sin(pos[0]*311+pos[1]*197+pos[2]*271)*Math.sin(pos[2]*517-pos[0]*139);
    grain=1+fleck*.018;
  }
  for(let k=0;k<3;k++){
    const ambient=[.28,.30,.25][k],lit=ambient+diffuse*.74+rim;
    const linear=Math.pow(h.o.col[k],2.2)*lit*grain+spec*.65;
    buf[idx+k]=Math.round(255*Math.min(1,Math.max(0,Math.pow(Math.max(0,linear),1/2.2))));
  }
  buf[idx+3]=255;
}
mkdirSync("public/scenes",{recursive:true});
await sharp(buf,{raw:{width:W,height:H,channels:4}}).png().toFile("public/scenes/"+variant+"-studio.png");
console.log("Rendered "+variant+" studio scene");
