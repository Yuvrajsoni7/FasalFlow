"use client";

import { useEffect, useRef, useState } from "react";

type Vec = [number, number, number];
type Mesh = { positions: number[]; normals: number[]; colors: number[] };
const subtract=(a:Vec,b:Vec):Vec=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a:Vec,b:Vec):Vec=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=(a:Vec):Vec=>{const n=Math.hypot(...a)||1;return [a[0]/n,a[1]/n,a[2]/n];};
const dot=(a:Vec,b:Vec)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const color=(hex:string):Vec=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255) as Vec;
const mesh=():Mesh=>({positions:[],normals:[],colors:[]});
function triangle(m:Mesh,a:Vec,b:Vec,c:Vec,hex:string, normals?:[Vec,Vec,Vec]) {
  const n=unit(cross(subtract(b,a),subtract(c,a))), col=color(hex);
  [a,b,c].forEach((p,i)=>{m.positions.push(...p);m.normals.push(...(normals?.[i]??n));m.colors.push(...col);});
}
function quad(m:Mesh,a:Vec,b:Vec,c:Vec,d:Vec,hex:string) {
  triangle(m,a,b,c,hex);triangle(m,a,c,d,hex);
}
function box(m:Mesh,x:number,y:number,z:number,w:number,h:number,d:number,col:string) {
  const X=x-w/2,Y=y-h/2,Z=z-d/2, r=X+w,t=Y+h,f=Z+d;
  quad(m,[X,Y,f],[r,Y,f],[r,t,f],[X,t,f],col);
  quad(m,[r,Y,Z],[X,Y,Z],[X,t,Z],[r,t,Z],col);
  quad(m,[r,Y,f],[r,Y,Z],[r,t,Z],[r,t,f],col);
  quad(m,[X,Y,Z],[X,Y,f],[X,t,f],[X,t,Z],col);
  quad(m,[X,t,f],[r,t,f],[r,t,Z],[X,t,Z],col);
  quad(m,[X,Y,Z],[r,Y,Z],[r,Y,f],[X,Y,f],col);
}
function sphere(m:Mesh,c:Vec,r:Vec,col:string,segments=9,rings=5) {
  const point=(i:number,j:number):[Vec,Vec]=>{
    const v=Math.PI*i/rings,u=2*Math.PI*j/segments;
    const n:Vec=[Math.sin(v)*Math.cos(u),Math.cos(v),Math.sin(v)*Math.sin(u)];
    return [[c[0]+n[0]*r[0],c[1]+n[1]*r[1],c[2]+n[2]*r[2]],unit([n[0]/r[0],n[1]/r[1],n[2]/r[2]])];
  };
  for(let i=0;i<rings;i++)for(let j=0;j<segments;j++){
    const [a,na]=point(i,j),[b,nb]=point(i+1,j),[c,nc]=point(i+1,j+1),[d,nd]=point(i,j+1);
    triangle(m,a,c,b,col,[na,nc,nb]);triangle(m,a,d,c,col,[na,nd,nc]);
  }
}
function tapered(m:Mesh,x:number,y:number,z:number,bottom:number,top:number,h:number,col:string,n=8) {
  for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n,b=(j+1)*2*Math.PI/n;
    const p:Vec=[x+bottom*Math.cos(a),y,z+bottom*Math.sin(a)];
    const q:Vec=[x+bottom*Math.cos(b),y,z+bottom*Math.sin(b)];
    const r:Vec=[x+top*Math.cos(b),y+h,z+top*Math.sin(b)];
    const s:Vec=[x+top*Math.cos(a),y+h,z+top*Math.sin(a)];
    quad(m,q,p,s,r,col);
    triangle(m,s,r,[x,y+h,z],col);
  }
}
const roadZ=(x:number)=>.65*Math.sin(x*1.1)+.1;
function ribbon(m:Mesh,points:Vec[],width:number,col:string) {
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1],n=unit([b[2]-a[2],0,a[0]-b[0]]);
    const side=(p:Vec,s:number):Vec=>[p[0]+n[0]*width*s/2,p[1],p[2]+n[2]*width*s/2];
    quad(m,side(a,-1),side(b,-1),side(b,1),side(a,1),col);
  }
}
function makeFarm() {
  const m=mesh();
  // Layered cutaway base, with a narrow earth edge and a planted top.
  box(m,0,-.43,0,5.7,.27,4.15,"745a3e");
  box(m,0,-.27,0,5.76,.09,4.2,"b49460");
  box(m,0,-.13,0,5.8,.2,4.24,"426e42");
  box(m,0,.005,0,5.72,.09,4.16,"86a85c");
  const fieldColors=["789e4a","a3bb59","d1b25c","63954b"];
  const rowColors=["577d35","789a3d","b28e3d","477c3e"];
  // Crop rows follow the route, leaving a clear road corridor.
  for(let row=0;row<32;row++){
    const z=-1.96+row*.126;
    for(let step=0;step<45;step++){
      const x=-2.72+step*.122;
      if(Math.abs(z-roadZ(x))<.37)continue;
      if((x<-.95&&x>-2.5&&z<-.72&&z>-1.85)||
        (x>1.35&&x<2.12&&z<-1.05&&z>-1.85))continue;
      const field=(x>0?1:0)+(z>0?2:0);
      box(m,x,.065,z,.126,.055,.086,rowColors[field]);
      if((row+step)%2===0){
        tapered(m,x,.085,z,.046,.012,.075,fieldColors[field],5);
      }
    }
  }
  const route:Vec[]=Array.from({length:101},(_,i)=>{
    const x=-2.8+i*5.6/100;return [x,.132,roadZ(x)];
  });
  ribbon(m,route,.48,"ae935e");
  ribbon(m,route.map(p=>[p[0],p[1]+.006,p[2]]),.36,"e2cc91");
  for(let i=4;i<96;i+=7)ribbon(m,route.slice(i,i+3).map(p=>[p[0],p[1]+.012,p[2]]),.018,"f9e8b7");
  // Farmhouse and pitched terracotta roof.
  const x=-1.78,z=-1.32;
  box(m,x,.16,z,1.13,.13,.79,"aa946b");
  box(m,x,.42,z,.94,.45,.64,"eee0b8");
  const l=x-.55,r=x+.55,b=z-.41,f=z+.41,top=.96,eave=.65;
  quad(m,[l,eave,f],[r,eave,f],[r,top,z],[l,top,z],"b45c39");
  quad(m,[r,eave,b],[l,eave,b],[l,top,z],[r,top,z],"c96d43");
  triangle(m,[r,eave,f],[r,eave,b],[r,top,z],"e8c995");
  triangle(m,[l,eave,b],[l,eave,f],[l,top,z],"e8c995");
  box(m,x,.36,z+.326,.18,.3,.025,"765437");
  for(const dx of [-.32,.32]){
    box(m,x+dx,.45,z+.33,.18,.17,.026,"526f65");
    box(m,x+dx,.45,z+.35,.018,.17,.018,"e7d6aa");
  }
  // A small field windmill with a separately animated rotor.
  box(m,1.73,.105,-1.46,.58,.14,.58,"a58c61");
  tapered(m,1.73,.17,-1.46,.24,.11,.69,"e0ce9f",8);
  tapered(m,1.73,.86,-1.46,.15,.02,.16,"a95739",8);
  sphere(m,[1.73,.84,-1.31],[.07,.07,.075],"73563b");
  const trees:[number,number][]=[[-2.58,-1.5],[-2.5,-.85],[-.87,-1.7],[-.48,-1.78],[2.48,-1.72],[2.55,-1.22],[2.48,1.65],[-2.5,1.6],[-2.03,1.7]];
  trees.forEach(([tx,tz],i)=>{
    const h=.36+(i%3)*.055;
    sphere(m,[tx,.07,tz],[.18,.024,.15],"56783b",8,3);
    tapered(m,tx,.08,tz,.034,.026,h*.65,"735638");
    sphere(m,[tx,h+.08,tz],[.15,.22,.15],i%2?"548747":"6c9a4e");
    sphere(m,[tx+.09,h+.02,tz+.025],[.09,.13,.1],"65974c",7,4);
  });
  return m;
}
function makeTruck() {
  const m=mesh();
  box(m,0,.23,0,.57,.09,.26,"405549");
  box(m,-.13,.36,0,.32,.23,.27,"d5a45a");
  box(m,-.13,.485,0,.33,.025,.28,"e2bc7b");
  box(m,.17,.34,0,.22,.2,.26,"e8e3bd");
  box(m,.19,.38,0,.16,.1,.266,"52756b");
  for(const x of [-.19,.19])for(const z of [-.14,.14]){
    sphere(m,[x,.18,z],[.075,.075,.035],"303c34",10,5);
    sphere(m,[x,.18,z*1.17],[.033,.033,.013],"aeb4a0",8,4);
  }
  return m;
}
function makeRotor() {
  const m=mesh();
  sphere(m,[0,0,0],[.075,.075,.055],"b18b50");
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2+.24,c=Math.cos(a),s=Math.sin(a);
    const p=(x:number,y:number,z:number):Vec=>[x*c-y*s,x*s+y*c,z];
    quad(m,p(-.025,.04,0),p(.025,.04,0),p(.025,.43,0),p(-.025,.43,0),"94754a");
    quad(m,p(-.025,.16,.012),p(.105,.16,.012),p(.105,.42,.012),p(-.025,.42,.012),"e7d6a5");
  }
  return m;
}
function multiply(a:Float32Array,b:Float32Array) {
  const out=new Float32Array(16);
  for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)out[c*4+r]+=a[k*4+r]*b[c*4+k];
  return out;
}
function view(eye:Vec,target:Vec) {
  const z=unit(subtract(eye,target)),x=unit(cross([0,1,0],z)),y=cross(z,x);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
}
function ortho(w:number,h:number) {
  return new Float32Array([1/w,0,0,0, 0,1/h,0,0, 0,0,-2/80,0, 0,0,-1,1]);
}
function model(x:number,y:number,z:number,angle=0) {
  const c=Math.cos(angle),s=Math.sin(angle);
  return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, x,y,z,1]);
}
function rotorModel(angle:number) {
  const c=Math.cos(angle),s=Math.sin(angle);
  return new Float32Array([c,s,0,0, -s,c,0,0, 0,0,1,0, 1.73,.84,-1.23,1]);
}
const vertex=`
attribute vec3 aPosition; attribute vec3 aNormal; attribute vec3 aColor;
uniform mat4 uView; uniform mat4 uModel;
varying vec3 vNormal; varying vec3 vColor; varying vec3 vPosition;
void main(){
  vec4 p=uModel*vec4(aPosition,1.0);
  vNormal=mat3(uModel)*aNormal; vColor=aColor; vPosition=p.xyz;
  gl_Position=uView*p;
}`;
const fragment=`
precision mediump float;
varying vec3 vNormal; varying vec3 vColor; varying vec3 vPosition;
void main(){
  vec3 n=normalize(vNormal);
  float key=max(dot(n,normalize(vec3(-0.45,0.85,0.55))),0.0);
  float fill=max(dot(n,normalize(vec3(0.5,0.3,-0.8))),0.0);
  float grain=fract(sin(dot(vPosition.xz*97.0,vec2(12.9898,78.233)))*4375.5453);
  vec3 lit=vColor*(0.53+0.48*key+0.12*fill)*(0.98+0.04*grain);
  gl_FragColor=vec4(lit,1.0);
}`;
type GpuMesh={buffer:WebGLBuffer;count:number};
function setup(canvas:HTMLCanvasElement) {
  const gl=canvas.getContext("webgl",{alpha:true,antialias:true,premultipliedAlpha:false});
  if(!gl)return null;
  const shader=(type:number,source:string)=>{
    const s=gl.createShader(type);if(!s)throw new Error("Shader unavailable");
    gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw new Error("Shader compilation failed");}
    return s;
  };
  const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment),program=gl.createProgram();
  if(!program)throw new Error("Program unavailable");
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error("Program linking failed");
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  const upload=(m:Mesh):GpuMesh=>{
    const buffer=gl.createBuffer();if(!buffer)throw new Error("Buffer unavailable");
    const data=new Float32Array(m.positions.length*3);
    for(let i=0;i<m.positions.length;i+=3){
      const j=i*3;data.set(m.positions.slice(i,i+3),j);data.set(m.normals.slice(i,i+3),j+3);data.set(m.colors.slice(i,i+3),j+6);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    return {buffer,count:m.positions.length/3};
  };
  const farm=upload(makeFarm()),truck=upload(makeTruck()),rotor=upload(makeRotor());
  const attributes=["aPosition","aNormal","aColor"].map(n=>gl.getAttribLocation(program,n));
  const uView=gl.getUniformLocation(program,"uView"),uModel=gl.getUniformLocation(program,"uModel");
  function draw(m:GpuMesh,transform:Float32Array) {
    if(!gl)return;
    gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);
    attributes.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12);});
    gl.uniformMatrix4fv(uModel,false,transform);gl.drawArrays(gl.TRIANGLES,0,m.count);
  }
  return {gl,program,farm,truck,rotor,uView,draw};
}

export function FarmDiorama({stage,playing}:{stage:number;playing:boolean}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const state=useRef({stage,playing,pointerX:0,pointerY:0});
  const [failed,setFailed]=useState(false);
  useEffect(()=>{state.current.stage=stage;state.current.playing=playing;},[stage,playing]);
  useEffect(()=>{
    const el=canvas.current;if(!el)return;
    let gpu:ReturnType<typeof setup>=null;
    try{gpu=setup(el);}catch{ /* Static artwork remains available below. */ }
    if(!gpu){const id=requestAnimationFrame(()=>setFailed(true));return ()=>cancelAnimationFrame(id);}
    const {gl,program,farm,truck,rotor,uView,draw}=gpu;
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame=0,last=0,time=0,yaw=.68,pitch=.62,zoom=1,visible=true;
    let focus:Vec=[0,.03,0];
    const observer=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;});
    observer.observe(el);
    const resize=()=>{
      const r=el.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,1.75);
      el.width=Math.max(1,Math.round(r.width*dpr));el.height=Math.max(1,Math.round(r.height*dpr));
      gl.viewport(0,0,el.width,el.height);
    };
    const ro=new ResizeObserver(resize);ro.observe(el);resize();
    const render=(now:number)=>{
      if(last&&now-last<32){frame=requestAnimationFrame(render);return;}
      const dt=last?Math.min((now-last)/1000,.05):0;last=now;
      const s=state.current,animate=s.playing&&!motion.matches;
      if(visible){
        if(animate)time+=dt;
        const targetYaw=.68+(animate?Math.sin(time*.32)*.16+s.pointerX*.55:0)+(s.stage===1?-.12:s.stage===2?.1:0);
        const targetPitch=.62+(animate?s.pointerY*.18:0);
        const targetZoom=s.stage===0?1:1.06;
        const blend=motion.matches?1:Math.min(1,dt*5);
        yaw+=(targetYaw-yaw)*blend;pitch+=(targetPitch-pitch)*blend;zoom+=(targetZoom-zoom)*blend;
        const goal:Vec=s.stage===1?[-.55,.03,-.4]:s.stage===2?[.3,.03,.1]:[0,.03,0];
        focus=focus.map((v,i)=>v+(goal[i]-v)*blend) as Vec;
        const eye:Vec=[focus[0]+12*Math.sin(yaw)*Math.cos(pitch),focus[1]+12*Math.sin(pitch),focus[2]+12*Math.cos(yaw)*Math.cos(pitch)];
        const aspect=el.width/el.height,halfH=Math.max(2.75,3.5/aspect)/zoom;
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(uView,false,multiply(ortho(halfH*aspect,halfH),view(eye,focus)));
        draw(farm,model(0,0,0));
        draw(rotor,rotorModel(time*.65));
        const phase=(time*.13)%2,travel=phase<1?phase:2-phase;
        const x=-2.55+travel*5.1,z=roadZ(x),slope=.715*Math.cos(x*1.1);
        const angle=-Math.atan(slope)+(phase>=1?Math.PI:0);
        draw(truck,model(x,.035,z,angle));
      }
      frame=requestAnimationFrame(render);
    };
    frame=requestAnimationFrame(render);
    const move=(e:PointerEvent)=>{
      const r=el.getBoundingClientRect();
      state.current.pointerX=(e.clientX-r.left)/r.width-.5;
      state.current.pointerY=(e.clientY-r.top)/r.height-.5;
    };
    const reset=()=>{state.current.pointerX=0;state.current.pointerY=0;};
    el.addEventListener("pointermove",move);el.addEventListener("pointerleave",reset);
    return ()=>{
      cancelAnimationFrame(frame);ro.disconnect();observer.disconnect();
      el.removeEventListener("pointermove",move);el.removeEventListener("pointerleave",reset);
      gl.deleteBuffer(farm.buffer);gl.deleteBuffer(truck.buffer);gl.deleteBuffer(rotor.buffer);gl.deleteProgram(program);
    };
  },[]);
  return <div className="diorama-canvas-wrap" aria-hidden="true">
    {failed&&<img src="/scenes/harvest-studio.png" alt=""/>}
    <canvas ref={canvas} style={failed?{display:"none"}:undefined}/>
  </div>;
}
