import sharp from "sharp";
import { mkdirSync } from "node:fs";
mkdirSync("public/pixel",{recursive:true});
const N=32;
let pixels;
const rgb=c=>[...Buffer.from(c.replace("#",""),"hex"),255];
const put=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&x<N&&y>=0&&y<N)pixels.set(rgb(c),(y*N+x)*4);};
const line=(x,y,X,Y,c,w=1)=>{
  const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);
  for(let i=0;i<=n;i++)for(let a=0;a<w;a++)for(let b=0;b<w;b++)put(x+(X-x)*i/n+a,y+(Y-y)*i/n+b,c);
};
const poly=(pts,c)=>{
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    let inside=false;
    for(let i=0,j=pts.length-1;i<pts.length;j=i++){
      const [a,b]=pts[i],[d,e]=pts[j];
      if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)inside=!inside;
    }
    if(inside)put(x,y,c);
  }
};
function oval(cx,cy,rx,ry,angle,colors,spots=0){
  const t=angle*Math.PI/180,co=Math.cos(t),si=Math.sin(t);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=((x-cx)*co+(y-cy)*si)/rx,v=(-(x-cx)*si+(y-cy)*co)/ry,d=u*u+v*v;
    if(d>1)continue;
    const light=-u*.26-v*.38;
    const c=d>.77?colors[0]:light>.25?colors[3]:light<-.19?colors[1]:colors[2];
    put(x,y,c);
    if(spots&&d<.65&&((x*13+y*7)%23)<spots)put(x,y,colors[1]);
  }
}
const palettes={
  red:["#6b221e","#a73522","#e04a2d","#ff8960"],
  onion:["#54223a","#923c5b","#c65b7b","#f4a1aa"],
  potato:["#684327","#a26c37","#d29850","#f4c575"],
  orange:["#89421e","#c66820","#f49a28","#ffd36a"],
  green:["#25452a","#39723a","#62a94c","#a6d45b"],
  purple:["#382543","#603963","#88508b","#bd82ba"],
  yellow:["#796022","#b5942d","#e3c248","#ffe477"],
  white:["#62704a","#a0a578","#d2d09d","#f3e9b7"]
};
const stem=(x,y)=>{
  poly([[x-1,y+2],[x-6,y],[x-2,y-1],[x,y-3],[x+2,y-1],[x+5,y],[x+2,y+2]],"#25452a");
  line(x-3,y,x+3,y,"#70a947");line(x,y,x+1,y-3,"#9dcc55");
};
function tomato(x,y,r){oval(x,y,r,r*.86,0,palettes.red);stem(x,y-r*.7);}
function onion(x,y,r){
  oval(x,y,r,r*.95,0,palettes.onion);
  poly([[x-3,y-r+2],[x,y-r-5],[x+2,y-r-1],[x+3,y-r+2]],"#bd7185");
  line(x-2,y+r-1,x+2,y+r,"#61334b");
  line(x-r*.55,y-2,x-r*.4,y+2,"#ef96a3");
}
function carrot(x,y,scale=1){
  const p=(a,b)=>[x+a*scale,y+b*scale];
  poly([p(-4,-7),p(3,-8),p(5,-4),p(2,3),p(-4,11),p(-5,4)],"#793b22");
  poly([p(-3,-6),p(2,-6),p(3,-3),p(0,3),p(-3,8),p(-3,2)],"#ed7a27");
  line(...p(-2,-4),...p(0,-4),"#ffd063");
  for(let i=0;i<3;i++)line(...p(-2,-1+i*3),...p(1-i,0+i*3),"#b04a21");
  for(let i=-1;i<=1;i++)line(...p(0,-7),...p(i*3,-12-Math.abs(i)),"#67a847",2);
}
function leaves(x,y){
  for(let i=-2;i<=2;i++){
    oval(x+i*3,y-3-Math.abs(i),3,7,i*18,palettes.green);
    line(x+i*3,y-6,x,y+7,"#85ba50");
  }
}
function cabbage(x,y,r){
  oval(x,y,r,r*.92,0,palettes.green);
  for(let i=-2;i<=2;i++){
    line(x+i*3,y-r+3,x+i*2,y,"#9bc25a");
    line(x+i*2,y,x+i*3,y+r-3,"#39723a");
  }
  line(x-r+3,y+2,x,y+5,"#82b747");line(x,y+5,x+r-3,y,"#82b747");
}
function banana(x,y){
  poly([[x-11,y-7],[x-8,y-8],[x-5,y-2],[x+1,y+1],[x+7,y],[x+11,y-4],[x+11,y+1],[x+7,y+6],[x,y+8],[x-6,y+6],[x-10,y+1]],"#786021");
  poly([[x-9,y-6],[x-6,y-2],[x,y+3],[x+7,y+2],[x+10,y-1],[x+6,y+4],[x,y+6],[x-6,y+4],[x-9,y]],"#e7c84a");
  line(x-6,y,x-2,y+3,"#ffe37b",2);line(x-11,y-8,x-9,y-7,"#614d27");
}
const art={
  tomato:()=>{tomato(10,20,8);tomato(23,19,7);tomato(17,24,6);},
  onion:()=>{onion(10,20,7);onion(23,18,7);onion(18,25,5);},
  potato:()=>{oval(10,20,8,6,-20,palettes.potato,2);oval(22,17,7,6,25,palettes.potato,2);oval(20,25,8,5,-12,palettes.potato,2);},
  carrot:()=>{carrot(10,18,.85);carrot(22,18,.9);},
  spinach:()=>leaves(16,20),
  cabbage:()=>cabbage(16,19,12),
  cauliflower:()=>{leaves(16,23);for(const [x,y] of [[8,16],[15,12],[23,16],[12,20],[20,20]])oval(x,y,5,5,0,palettes.white);},
  brinjal:()=>{oval(11,20,6,10,25,palettes.purple);stem(15,12);oval(22,21,5,8,25,palettes.purple);stem(25,14);},
  cucumber:()=>{oval(12,18,5,11,37,palettes.green,1);oval(22,20,5,10,32,palettes.green,1);},
  beans:()=>{for(let i=0;i<4;i++)oval(8+i*5,19,2.6,11,24,palettes.green);},
  chilli:()=>{for(const [x,y] of [[11,17],[22,19]]){poly([[x-4,y-6],[x+2,y-7],[x+4,y-2],[x+2,y+4],[x-4,y+11],[x-2,y+3]],"#a43124");line(x-1,y-4,x,y+3,"#f35a36",2);stem(x,y-6);}},
  coriander:()=>{for(let i=0;i<6;i++){const x=7+i*4,y=10+(i%3)*3;line(x,y,16,28,"#8eb34c");oval(x,y,4,4,0,palettes.green);}},
  beetroot:()=>{oval(12,21,7,7,0,palettes.onion);oval(23,22,6,6,0,palettes.onion);line(12,15,8,7,"#70a847",2);line(23,17,24,8,"#70a847",2);},
  banana:()=>{banana(15,17);banana(17,23);},
  apple:()=>{oval(10,20,8,8,0,palettes.red);stem(10,13);oval(23,19,7,8,0,palettes.red);stem(23,12);},
  orange:()=>{oval(11,20,8,8,0,palettes.orange,1);oval(23,18,7,7,0,palettes.orange,1);stem(23,12);},
  papaya:()=>{oval(14,19,8,12,30,palettes.orange);oval(24,22,5,8,25,palettes.yellow);},
  watermelon:()=>{oval(15,18,13,10,-15,palettes.green);for(let x=7;x<26;x+=5)line(x,11,x-3,24,"#396b32",2);poly([[13,24],[29,18],[26,28],[17,30]],"#3a773b");poly([[15,24],[28,20],[24,26],[18,28]],"#e65b42");}
};
for(const [name,draw] of Object.entries(art)){
  pixels=Buffer.alloc(N*N*4);draw();
  await sharp(pixels,{raw:{width:N,height:N,channels:4}}).resize(384,384,{kernel:"nearest"}).png({palette:true}).toFile("public/pixel/"+name+".png");
}
