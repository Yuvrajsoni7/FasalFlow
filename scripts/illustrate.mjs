import { mkdirSync, writeFileSync } from "node:fs";

mkdirSync("public/illustrations", { recursive: true });
const save = (name, svg) => writeFileSync("public/illustrations/" + name + ".svg", svg);
const wrap = (body, box = "0 0 240 170") => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + box + '">' + body + '</svg>';
const path = (d, fill, extra = "") => '<path d="' + d + '" fill="' + fill + '" ' + extra + '/>';
const ellipse = (x,y,rx,ry,fill,extra="") => '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" '+extra+'/>';
const stroke = (d, color, width=1, opacity=1) => path(d,"none",'stroke="'+color+'" stroke-width="'+width+'" opacity="'+opacity+'" stroke-linecap="round"');
let seed = 71;
function rand(){ seed = (seed * 16807) % 2147483647; return (seed-1)/2147483646; }

// A layered, engraved landscape with contour lines and cultivated field rows.
let land = '<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#173d32"/><stop offset="1" stop-color="#547453"/></linearGradient><linearGradient id="field" x2="1" y2="1"><stop stop-color="#a5aa57"/><stop offset="1" stop-color="#4c713d"/></linearGradient><pattern id="grain" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".55" fill="#efe2a1" opacity=".3"/></pattern></defs>';
land += '<path fill="url(#sky)" d="M0 0h800v460H0z"/>';
land += ellipse(581,115,68,68,"#e5c76d") + ellipse(581,115,77,77,"none",'stroke="#e5c76d" opacity=".4"');
for(let i=0;i<14;i++) land += stroke('M'+(20+i*8)+' '+(54+i*4)+' Q 220 '+(30+i*5)+' '+(410+i*4)+' '+(63+i*4),"#b2c28a",.8,.28);
land += path("M0 236 Q95 137 197 170 Q260 184 335 145 Q421 103 504 175 Q569 202 640 155 Q718 111 800 163 V460 H0Z","#668264");
land += path("M0 250 Q90 187 180 208 Q274 218 370 164 Q437 135 520 199 Q609 224 700 177 Q755 155 800 174 V460 H0Z","#4f7154");
for(let i=0;i<17;i++) land += stroke("M"+(i*9)+" "+(242+i*3)+" Q 170 "+(185+i*4)+" 360 "+(181+i*4)+" T 800 "+(196+i*3),"#a2ad76",.8,.38);
land += path("M0 255 Q145 207 292 249 Q446 283 572 219 Q687 167 800 211 V460 H0Z","#81964f");
for(let i=0;i<19;i++) land += stroke("M0 "+(260+i*5)+" Q 145 "+(209+i*5)+" 292 "+(250+i*4)+" Q 446 "+(287+i*4)+" 572 "+(220+i*4)+" Q 687 "+(170+i*4)+" 800 "+(212+i*4),"#c1b96b",1,.56);
land += path("M0 325 Q130 243 281 283 Q406 318 523 273 Q685 222 800 272 V460 H0Z","url(#field)");
for(let i=0;i<30;i++) land += stroke("M0 "+(326+i*6)+" Q 130 "+(245+i*6)+" 281 "+(284+i*5)+" Q 406 "+(319+i*5)+" 523 "+(275+i*5)+" Q 685 "+(223+i*5)+" 800 "+(273+i*5),"#d0bf6b",1.3,.58);
land += path("M0 389 Q160 323 300 354 Q454 390 604 307 Q706 256 800 286 V460 H0Z","#486b3c");
for(let i=0;i<26;i++) land += stroke("M0 "+(390+i*5)+" Q 160 "+(324+i*5)+" 300 "+(355+i*4)+" Q 454 "+(391+i*4)+" 604 "+(309+i*4)+" Q 706 "+(259+i*4)+" 800 "+(287+i*4),"#a4a95d",1.3,.7);
land += path("M316 460 Q370 403 440 374 Q516 342 556 308 Q585 281 620 263 Q595 287 569 316 Q529 358 453 392 Q398 418 375 460Z","#c0a66b");
land += stroke("M341 460 Q389 409 448 383 Q531 349 563 313 Q593 282 620 264","#ead196",1.4,.7);
function tree(x,y,s){
  let t=stroke("M0 0 V-27 M0 -10 l-9 -10 M0 -15 l8 -10","#34472c",3);
  t+=path("M-15 -20 Q-22 -29 -13 -34 Q-17 -42 -8 -45 Q-6 -53 1 -52 Q10 -50 10 -43 Q20 -39 15 -32 Q24 -24 13 -19 Q0 -12 -15 -20Z","#385a35");
  t+=stroke("M-12 -29 Q-5 -36 4 -39 M-6 -22 Q1 -27 11 -31 M-6 -39 l7 -5","#829252",1,.75);
  return '<g transform="translate('+x+' '+y+') scale('+s+')">'+t+'</g>';
}
[[42,260,.75],[66,250,.55],[92,246,.65],[116,241,.5],[678,235,.65],[702,229,.8],[727,230,.56],[752,231,.72],[775,233,.55],[624,269,.68],[650,265,.52]].forEach(a=>land+=tree(...a));
// A small collection shed beside the farm track.
land += '<g transform="translate(594 261)">';
land += path("M-13 0 l19 3 v-16 l-19 -4Z","#d5b879");
land += path("M6 3 l14 -7 v-15 l-14 6Z","#9b8153");
land += path("M-17 -17 l20 -9 19 6 -17 8Z","#6b4d35");
land += stroke("M-15 -17 l20 5 16 -8 M-9 -14 v9 M-3 -13 v9 M11 -10 v8","#735534",1.2);
land += '</g>';
// Fine foreground stems bring a botanical edge to the landscape.
for(let i=0;i<12;i++){
  const x=715+rand()*92, y=462+rand()*12, h=25+rand()*54, lean=-12+rand()*18;
  let stem=stroke("M0 0 Q"+(lean/2)+" "+(-h*.55)+" "+lean+" "+(-h),"#bdba71",1.25,.85);
  for(let j=0;j<4;j++){
    const yy=-h+j*3.8,xx=lean-j*.45;
    stem+=stroke("M"+xx+" "+yy+" l-3 -3 M"+xx+" "+yy+" l3 -4","#ded096",1.5,.8);
  }
  land+='<g transform="translate('+x+' '+y+')">'+stem+'</g>';
}
land += '<path fill="url(#grain)" d="M0 0h800v460H0z"/>';
save("landscape",wrap(land,"0 0 800 460"));

function leaf(x,y,angle,scale=1,color="#5c853d"){
  return '<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+scale+')">'+path("M0 0 Q-30 -11 -24 -36 Q-4 -33 0 -7 Q6 -38 24 -45 Q31 -18 0 0Z",color)+stroke("M0 0 Q-5 -19 -18 -30 M0 0 Q7 -24 19 -38","#d0ce81",1,.8)+'</g>';
}
const palettes = {
  tomato:["#f27448","#b93425"], potato:["#d2a467","#9b693b"], onion:["#c96e86","#813951"],
  carrot:["#f79b3e","#c95522"], banana:["#f5ce55","#c68b25"], apple:["#e75e42","#a8332c"],
  orange:["#f8ab37","#d96b20"], brinjal:["#805490","#42285c"], beetroot:["#a94566","#62253e"],
  cucumber:["#87a850","#426b34"], cabbage:["#a3b86e","#5a813f"], cauliflower:["#f2e3b7","#b7a67b"],
  beans:["#8eab52","#467638"], chilli:["#81a345","#3c713a"], spinach:["#6b9a49","#285a34"],
  coriander:["#85a951","#427439"], papaya:["#f6a044","#d2692c"], watermelon:["#72a452","#315e37"]
};
function produce(name) {
  const [light,dark]=palettes[name];
  let b='<defs><radialGradient id="skin" cx=".3" cy=".25" r=".85"><stop stop-color="'+light+'"/><stop offset="1" stop-color="'+dark+'"/></radialGradient></defs>';
  b+=ellipse(122,143,82,11,"#40341e",'opacity=".12"');
  const skin="url(#skin)";
  if(["tomato","apple","orange","onion","potato","beetroot"].includes(name)){
    const positions=name==="potato"?[[81,100,34,25,-18],[150,98,38,26,20],[113,117,37,23,-8]]:[[80,99,33,32,-12],[153,99,34,33,14],[118,117,35,29,0]];
    for(const [x,y,rx,ry,a] of positions){
      b+='<g transform="rotate('+a+' '+x+' '+y+')">'+ellipse(x,y,rx,ry,skin);
      if(name==="tomato"||name==="apple") b+=path("M"+x+" "+(y-ry+5)+" l-13 -5 10 -1 4 -9 4 9 13 -1 -10 7 -8 4Z","#477139");
      if(name==="onion") b+=path("M"+(x-7)+" "+(y-ry+3)+" q8 -5 9 -16 q8 12 3 19Z","#a67752");
      for(let j=0;j<14;j++){let a=rand()*6.28,r=rand()*.78;b+=ellipse(x+Math.cos(a)*rx*r,y+Math.sin(a)*ry*r,name==="potato"?1.4:.65,.8,dark,'opacity=".45"');}
      b+=stroke("M"+(x-rx*.65)+" "+(y-ry*.25)+" q5 -9 15 -12","#f6dd9b",1.7,.46)+'</g>';
    }
  } else if(name==="carrot"){
    for(let i=0;i<3;i++){b+='<g transform="translate('+(69+i*32)+' '+(56+i*5)+') rotate('+(24-i*13)+')">'+path("M-15 0 Q0 -13 16 0 Q13 30 0 79 Q-13 45 -15 0Z",skin); for(let j=0;j<5;j++) b+=stroke("M"+(-10+j)+" "+(10+j*10)+" l"+(10-j)+" 2",dark,1,.7); b+=leaf(0,0,0,.7)+'</g>';}
  } else if(["spinach","coriander"].includes(name)){
    for(let i=0;i<18;i++){let x=77+rand()*84,y=80+rand()*46;b+=leaf(x,y,rand()*90-45,.65+rand()*.55,i%2?light:dark);}
  } else if(["cabbage","cauliflower"].includes(name)){
    b+=leaf(112,139,-60,1.6)+leaf(135,140,65,1.6);
    if(name==="cabbage"){b+=ellipse(119,92,48,43,skin); for(let i=0;i<8;i++) b+=stroke("M"+(82+i*5)+" 119 Q"+(73+i*8)+" 70 123 52 Q"+(148+i*3)+" 83 121 130","#d0d58c",1.2,.65);}
    else for(let i=0;i<32;i++){let a=rand()*6.28,r=Math.sqrt(rand());b+=ellipse(120+Math.cos(a)*39*r,89+Math.sin(a)*33*r,8+rand()*4,7+rand()*4,skin);}
  } else if(name==="banana"){
    for(let i=0;i<3;i++) b+='<g transform="translate('+(i*14)+' '+(-i*7)+') rotate('+(i*8-8)+' 110 95)">'+path("M59 70 Q78 108 134 103 Q157 101 172 68 Q170 123 131 135 Q84 145 59 70Z",skin)+stroke("M68 82 Q101 126 145 115","#f9df83",2,.8)+'</g>';
  } else if(name==="watermelon"){
    b+=ellipse(114,96,51,43,skin); for(let i=0;i<7;i++) b+=stroke("M"+(83+i*10)+" 60 Q"+(60+i*13)+" 93 "+(85+i*9)+" 133",dark,3,.7);
    b+=path("M119 105 L193 101 Q183 143 144 143Z","#4f783e")+path("M125 106 L186 104 Q176 133 145 136Z","#e96151");
    for(let i=0;i<8;i++) b+=ellipse(140+rand()*33,109+rand()*13,1,1.8,"#593c2d");
  } else if(["beans","chilli"].includes(name)){
    for(let i=0;i<6;i++) b+='<g transform="translate('+(i*13-30)+' '+(i%2*10)+') rotate('+(i*9-22)+' 120 95)">'+path("M83 55 Q111 69 130 97 Q148 124 174 131 Q139 137 119 112 Q97 83 83 55Z",skin)+stroke("M91 65 Q124 116 159 127","#bdc96d",1,.8)+'</g>';
  } else {
    for(let i=0;i<2;i++) b+='<g transform="translate('+(i*47-25)+' '+(i*5)+') rotate('+(i?18:-16)+' 100 100)">'+ellipse(104,101,name==="papaya"?27:23,42,skin)+stroke("M104 61 q-4 -10 3 -15", "#527238",4)+stroke("M94 76 q-10 16 -7 30","#f3d897",1.8,.5)+'</g>';
  }
  return wrap(b);
}
Object.keys(palettes).forEach(name=>save(name,produce(name)));
