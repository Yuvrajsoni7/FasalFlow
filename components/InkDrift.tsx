"use client";

import { useEffect, useRef } from "react";

// A quiet, depth-layered field of ink flecks for the welcome surface.
export function InkDrift({playing}:{playing:boolean}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const enabled=useRef(playing);
  useEffect(()=>{enabled.current=playing;},[playing]);
  useEffect(()=>{
    const el=canvas.current,ctx=el?.getContext("2d");
    if(!el||!ctx)return;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    let width=0,height=0,frame=0,last=0,elapsed=0;
    const flecks=Array.from({length:125},(_,i)=>({
      x:((i*73.31)%997)/997,y:((i*137.57+41)%991)/991,
      depth:.3+((i*43.17)%101)/101*.7,phase:i*2.39996
    }));
    const resize=()=>{
      width=window.innerWidth;height=window.innerHeight;
      const dpr=Math.min(window.devicePixelRatio||1,1.5);
      el.width=Math.round(width*dpr);el.height=Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
    };
    const draw=(now:number)=>{
      const dt=last?Math.min((now-last)/1000,.05):0;last=now;
      if(enabled.current&&!reduced.matches&&!document.hidden){
        elapsed+=dt;
        flecks.forEach(p=>{
          p.y+=dt*(.018+p.depth*.048);
          p.x+=dt*(Math.sin(elapsed*.75+p.phase)*.006+.002);
          if(p.y>1.04){p.y=-.04;p.x=(p.x+.381)%1;}
          if(p.x>1.04)p.x=-.04;
          if(p.x<-.04)p.x=1.04;
        });
      }
      ctx.clearRect(0,0,width,height);
      flecks.forEach((p,i)=>{
        const x=p.x*width,y=p.y*height;
        ctx.fillStyle=`rgba(24,43,33,${.10+p.depth*.19})`;
        ctx.beginPath();
        ctx.ellipse(x,y,.55+p.depth*1.1,.75+p.depth*1.8,-.4,0,Math.PI*2);
        ctx.fill();
        if(i%12===0){
          ctx.strokeStyle=`rgba(37,64,43,${.08+p.depth*.1})`;
          ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(x-1,y-4);ctx.lineTo(x+1,y+3);ctx.stroke();
        }
      });
      frame=requestAnimationFrame(draw);
    };
    resize();window.addEventListener("resize",resize);frame=requestAnimationFrame(draw);
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener("resize",resize);};
  },[]);
  return <canvas ref={canvas} className="welcome-ink" aria-hidden="true"/>;
}
