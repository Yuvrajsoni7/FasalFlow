import { mkdirSync, writeFileSync } from "node:fs";

mkdirSync("public/pixel", { recursive: true });
let seed=21;
const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const shapes=[];
const rect=(x,y,w,h,c)=>shapes.push(`<path fill="${c}" d="M${Math.round(x)} ${Math.round(y)}h${Math.round(w)}v${Math.round(h)}h-${Math.round(w)}z"/>`);
rect(0,0,320,160,"#10251e");
for(let y=0;y<100;y+=4)rect(0,y,320,4,["#10251e","#132b20","#193421","#203b22","#294325"][Math.min(4,Math.floor(y/20))]);
for(let i=0;i<170;i++){const x=Math.floor(random()*320),y=Math.floor(random()*69);rect(x,y,random()>.9?2:1,1,random()>.55?"#658044":"#3d6036");}
// Stepped sun and its surrounding light.
for(let y=-27;y<=27;y+=2)for(let x=-27;x<=27;x+=2){
  const d=x*x+y*y;
  if(d<27*27&&d>24*24)rect(251+x,42+y,2,2,"#52682d");
  if(d<21*21)rect(251+x,42+y,2,2,y>9?"#c7a943":y>0?"#e5c450":"#f7dc69");
}
for(const [x,y] of [[22,26],[103,39],[180,17],[287,54]]){
  rect(x,y,22,2,"#48643a");rect(x+4,y-2,12,2,"#526e40");rect(x+9,y-4,5,2,"#526e40");
}
const hills=[
  [73,9,0.035,"#314f30","#3d6035"],
  [88,11,0.027,"#3c6437","#50763d"],
  [104,10,0.035,"#507a39","#719744"],
  [126,9,0.025,"#67913b","#8ba744"],
  [146,6,0.04,"#456b30","#638937"]
];
for(let n=0;n<hills.length;n++){
  const [base,amp,f,c,light]=hills[n];
  for(let x=0;x<320;x+=2){
    const y=Math.round((base+amp*Math.sin(x*f+n*2)+amp*.35*Math.sin(x*.065+n))/2)*2;
    rect(x,y,2,160-y,c);
    rect(x,y,2,2,light);
    for(let k=1;k<5;k++){
      const yy=y+k*(n>2?7:5);
      if(yy<160&&((x+Math.floor(yy/3)*2)%17)<(n>1?7:3))rect(x,yy,2,1,light);
    }
  }
  if(n===1||n===2)for(let x=0;x<320;x+=7+Math.floor(random()*6)){
    const y=Math.round((base+amp*Math.sin(x*f+n*2)+amp*.35*Math.sin(x*.065+n))/2)*2;
    const h=3+Math.floor(random()*5);
    rect(x,y-h,2,h,"#24452b");rect(x-2,y-h+2,6,3,"#24452b");rect(x-1,y-h,4,2,"#365d31");
  }
}
// A winding stepped field path.
for(let y=103;y<160;y++){
  const x=165+Math.round(22*Math.sin((y-100)*.052));
  const w=2+Math.floor((y-100)/7);
  rect(x,y,w,1,y%4===0?"#a28a38":"#b19a44");
}
// Farm building, roof, windows and wheat.
rect(193,91,17,9,"#a4a14a");rect(195,92,13,8,"#c6aa49");
for(let k=0;k<5;k++)rect(191+k*2,91-k,21-k*4,2,"#34462a");
rect(200,95,4,5,"#384829");rect(195,94,3,3,"#52642a");rect(206,94,2,3,"#52642a");
for(let i=0;i<110;i++){
  const x=Math.floor(random()*320),y=143+Math.floor(random()*17);
  rect(x,y,1,3,"#8ca346");if(i%3===0)rect(x-1,y,2,1,"#c7ad46");
}
writeFileSync("public/pixel/field.svg",`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160" shape-rendering="crispEdges">${shapes.join("")}</svg>`);

// A compact, original 5x7 bitmap typeface. Lowercase uses the capital glyphs.
const glyphs={
 A:"01110 10001 10001 11111 10001 10001 10001",B:"11110 10001 10001 11110 10001 10001 11110",
 C:"01111 10000 10000 10000 10000 10000 01111",D:"11110 10001 10001 10001 10001 10001 11110",
 E:"11111 10000 10000 11110 10000 10000 11111",F:"11111 10000 10000 11110 10000 10000 10000",
 G:"01111 10000 10000 10111 10001 10001 01111",H:"10001 10001 10001 11111 10001 10001 10001",
 I:"11111 00100 00100 00100 00100 00100 11111",J:"00111 00010 00010 00010 10010 10010 01100",
 K:"10001 10010 10100 11000 10100 10010 10001",L:"10000 10000 10000 10000 10000 10000 11111",
 M:"10001 11011 10101 10101 10001 10001 10001",N:"10001 11001 10101 10011 10001 10001 10001",
 O:"01110 10001 10001 10001 10001 10001 01110",P:"11110 10001 10001 11110 10000 10000 10000",
 Q:"01110 10001 10001 10001 10101 10010 01101",R:"11110 10001 10001 11110 10100 10010 10001",
 S:"01111 10000 10000 01110 00001 00001 11110",T:"11111 00100 00100 00100 00100 00100 00100",
 U:"10001 10001 10001 10001 10001 10001 01110",V:"10001 10001 10001 10001 10001 01010 00100",
 W:"10001 10001 10001 10101 10101 11011 10001",X:"10001 10001 01010 00100 01010 10001 10001",
 Y:"10001 10001 01010 00100 00100 00100 00100",Z:"11111 00001 00010 00100 01000 10000 11111",
 0:"01110 10001 10011 10101 11001 10001 01110",1:"00100 01100 00100 00100 00100 00100 01110",
 2:"01110 10001 00001 00010 00100 01000 11111",3:"11110 00001 00001 01110 00001 00001 11110",
 4:"00010 00110 01010 10010 11111 00010 00010",5:"11111 10000 10000 11110 00001 00001 11110",
 6:"01110 10000 10000 11110 10001 10001 01110",7:"11111 00001 00010 00100 01000 01000 01000",
 8:"01110 10001 10001 01110 10001 10001 01110",9:"01110 10001 10001 01111 00001 00001 01110",
 ".":"00000 00000 00000 00000 00000 00110 00110",":":"00000 00110 00110 00000 00110 00110 00000",
 "-":"00000 00000 00000 11111 00000 00000 00000","/":"00001 00001 00010 00100 01000 10000 10000",
 "!":"00100 00100 00100 00100 00100 00000 00100","?":"01110 10001 00001 00010 00100 00000 00100"
};
const u16=n=>{const b=Buffer.alloc(2);b.writeUInt16BE(n&65535);return b;};
const i16=n=>u16(n);
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b;};
const pad=b=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4)]);
const glyph=pattern=>{
  if(!pattern)return Buffer.alloc(0);
  const points=[];
  pattern.split(" ").forEach((row,y)=>[...row].forEach((v,x)=>{
    if(v!=="1")return;
    const l=30+x*96,b=60+(6-y)*96,r=l+88,t=b+88;
    points.push([l,b],[l,t],[r,t],[r,b]);
  }));
  const count=points.length/4;
  let px=0,py=0;const xs=[],ys=[];
  for(const [x,y] of points){xs.push(i16(x-px));ys.push(i16(y-py));px=x;py=y;}
  return pad(Buffer.concat([i16(count),i16(0),i16(0),i16(510),i16(750),
    ...Array.from({length:count},(_,i)=>u16(i*4+3)),u16(0),Buffer.alloc(points.length,1),...xs,...ys]));
};
const chars=Array.from({length:95},(_,i)=>String.fromCharCode(i+32));
const gs=[glyph(glyphs["?"]),...chars.map(c=>glyph(glyphs[c.toUpperCase()]))];
let offset=0;const loc=[];for(const g of gs){loc.push(u32(offset));offset+=g.length;}loc.push(u32(offset));
const head=Buffer.alloc(54);head.writeUInt32BE(0x10000,0);head.writeUInt32BE(0x10000,4);head.writeUInt32BE(0x5f0f3cf5,12);head.writeUInt16BE(1000,18);head.writeInt16BE(800,40);head.writeInt16BE(800,42);head.writeUInt16BE(8,46);head.writeInt16BE(2,48);head.writeInt16BE(1,50);
const hhea=Buffer.alloc(36);hhea.writeUInt32BE(0x10000);hhea.writeInt16BE(850,4);hhea.writeInt16BE(-150,6);hhea.writeUInt16BE(600,10);hhea.writeInt16BE(1,18);hhea.writeUInt16BE(gs.length,34);
const maxp=Buffer.alloc(32);maxp.writeUInt32BE(0x10000);maxp.writeUInt16BE(gs.length,4);maxp.writeUInt16BE(200,6);maxp.writeUInt16BE(50,8);maxp.writeUInt16BE(2,14);
const cmap=Buffer.concat([u16(0),u16(1),u16(3),u16(1),u32(12),u16(4),u16(32),u16(0),u16(4),u16(4),u16(1),u16(0),u16(126),u16(65535),u16(0),u16(32),u16(65535),i16(1-32),i16(1),u16(0),u16(0)]);
const names=[[1,"Fasal Pixel"],[2,"Regular"],[4,"Fasal Pixel Regular"],[6,"FasalPixel-Regular"]];
let no=0;const records=[],strings=[];
for(const [id,s] of names){const b=Buffer.from(s,"utf16le");b.swap16();records.push(Buffer.concat([u16(3),u16(1),u16(0x409),u16(id),u16(b.length),u16(no)]));strings.push(b);no+=b.length;}
const name=Buffer.concat([u16(0),u16(names.length),u16(6+12*names.length),...records,...strings]);
const os=Buffer.alloc(78);os.writeInt16BE(600,2);os.writeUInt16BE(400,4);os.writeUInt16BE(5,6);os.writeInt16BE(850,68);os.writeInt16BE(-150,70);os.writeUInt16BE(850,74);os.writeUInt16BE(150,76);os.writeUInt16BE(0x40,62);os.writeUInt16BE(32,64);os.writeUInt16BE(126,66);
const post=Buffer.alloc(32);post.writeUInt32BE(0x30000);
const tables={"OS/2":os,cmap,glyf:Buffer.concat(gs),head,hhea,hmtx:Buffer.concat(gs.map(()=>Buffer.concat([u16(600),i16(0)]))),loca:Buffer.concat(loc),maxp,name,post};
const tags=Object.keys(tables).sort();
const checksum=b=>{const p=pad(b);let s=0;for(let i=0;i<p.length;i+=4)s=(s+p.readUInt32BE(i))>>>0;return s;};
let pos=12+16*tags.length,headOffset=0;const dir=[],data=[];
for(const tag of tags){const b=tables[tag];if(tag==="head")headOffset=pos;dir.push(Buffer.concat([Buffer.from(tag),u32(checksum(b)),u32(pos),u32(b.length)]));data.push(pad(b));pos+=pad(b).length;}
const power=2**Math.floor(Math.log2(tags.length));
const font=Buffer.concat([u32(0x10000),u16(tags.length),u16(power*16),u16(Math.log2(power)),u16(tags.length*16-power*16),...dir,...data]);
font.writeUInt32BE((0xb1b0afba-checksum(font))>>>0,headOffset+8);
writeFileSync("public/pixel/fasal-pixel.ttf",font);

