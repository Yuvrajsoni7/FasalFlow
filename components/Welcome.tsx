"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, ClipboardCheck, Leaf, PackageCheck, Pause, Play } from "lucide-react";
import { Brand, Dialog } from "./ui";
import { FarmDiorama } from "./FarmDiorama";
import { InkDrift } from "./InkDrift";

const benefits = [
  { icon: Leaf, title: "Direct sourcing", text: "Browse seasonal produce and compare available quantities in one marketplace.", stage: "Source" },
  { icon: ClipboardCheck, title: "Quality visibility", text: "Review recorded inspections and keep quality information close to each order.", stage: "Inspect" },
  { icon: PackageCheck, title: "Clear delivery updates", text: "Follow order progress from confirmation to receipt, all in your workspace.", stage: "Receive" }
];

export function Intro({ onClose }: { onClose: () => void }) {
  const [active,setActive]=useState(0);
  const [playing,setPlaying]=useState(true);
  const [section,setSection]=useState<"overview"|"benefits">("overview");
  const [closing,setClosing]=useState(false);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const art=useRef<HTMLElement>(null);
  useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
  useEffect(()=>{
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    const update=()=>{if(motion.matches)setPlaying(false);};
    const frame=requestAnimationFrame(update);
    motion.addEventListener("change",update);
    return ()=>{cancelAnimationFrame(frame);motion.removeEventListener("change",update);};
  },[]);
  function selectStage(i:number){setActive(i);}
  useEffect(()=>{
    const dialog=art.current?.closest("dialog");
    const benefitsSection=document.getElementById("welcome-benefits");
    if(!dialog||!benefitsSection)return;
    const update=()=>{
      const atEnd=dialog.scrollTop+dialog.clientHeight>=dialog.scrollHeight-3;
      setSection(dialog.scrollTop>20&&(atEnd||benefitsSection.getBoundingClientRect().top<120)?"benefits":"overview");
    };
    dialog.addEventListener("scroll",update,{passive:true});
    return ()=>dialog.removeEventListener("scroll",update);
  },[]);
  function enter() {
    if(closing)return;
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){onClose();return;}
    setClosing(true);timer.current=setTimeout(onClose,240);
  }
  function showBenefits() {
    document.getElementById("welcome-benefits")?.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  }
  function showOverview() {
    document.getElementById("welcome-overview")?.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  }
  return <Dialog full onClose={enter} label="Welcome to FasalFlow">
    <div className={`welcome ${closing?"welcome-closing":""}`} data-playing={playing}>
      <InkDrift playing={playing}/>
      <div className="welcome-header">
        <Brand/>
        <nav className="welcome-header-nav" aria-label="Welcome navigation" data-section={section}>
          <button onClick={showOverview} aria-current={section==="overview"?"location":undefined}>Overview</button>
          <button onClick={showBenefits} aria-current={section==="benefits"?"location":undefined}>Why FasalFlow</button>
        </nav>
        <button className="welcome-header-enter" onClick={enter}>Open workspace <span><ArrowUpRight size={17}/></span></button>
      </div>
      <section className="welcome-hero" id="welcome-overview">
        <div className="welcome-copy">
          <div className="welcome-kicker"><span/> FASALFLOW</div>
          <h1>From field<br/>to <em>kitchen.</em></h1>
          <p>Fresh produce procurement, brought into one clear workspace. Source, review quality and follow every order.</p>
          <div className="welcome-actions">
            <button className="welcome-primary" onClick={enter}>Enter FasalFlow <ArrowRight size={20}/></button>
            <button className="welcome-secondary" onClick={showBenefits}>Explore benefits <ArrowDown size={17}/></button>
          </div>
        </div>
        <figure className="welcome-art" ref={art}>
          <div className="welcome-diorama">
            <FarmDiorama stage={active} playing={playing}/>
            <div className="welcome-photo-tag"><span/> Farm diorama</div>
            <div className="welcome-photo-tools">
              <span className="welcome-photo-index">0{active+1} / 03</span>
              <button className="welcome-play" onClick={()=>setPlaying(!playing)} aria-label={playing?"Pause animations":"Play animations"}>
                {playing?<Pause size={13}/>:<Play size={13}/>}
              </button>
            </div>
            <span className="diorama-hint">Move across the scene to explore</span>
          </div>
          <figcaption className="welcome-photo-caption">
            <div><span>FARM TO KITCHEN</span><strong>{["Sourcing","Quality check","Delivery"][active]}</strong></div>
            <div className="welcome-stage-controls" data-stage={active} aria-label="Explore procurement stages">
              {benefits.map(({stage},i)=><button key={stage} onClick={()=>selectStage(i)}
                aria-pressed={active===i}><span>0{i+1}</span> {stage}</button>)}
            </div>
          </figcaption>
        </figure>
      </section>
      <section className="welcome-benefits" id="welcome-benefits" aria-labelledby="welcome-benefits-title">
        <div className="welcome-section-heading"><div><div className="welcome-kicker"><span/> BUILT FOR PROCUREMENT</div><h2 id="welcome-benefits-title">A clearer way to source.</h2></div>
          <p>Select a step to explore the journey.</p></div>
        <div className="welcome-benefit-grid">
          {benefits.map(({icon:Icon,title,text},i)=><button key={title} className={`welcome-benefit ${active===i?"selected":""}`} onClick={()=>selectStage(i)} aria-pressed={active===i}>
            <span className="welcome-benefit-top"><span className="welcome-benefit-icon"><Icon size={24} strokeWidth={1.8}/></span><span className="welcome-number">0{i+1}</span></span>
            <strong>{title}</strong><span className="welcome-benefit-text">{text}</span>
          </button>)}
        </div>
        <div className="welcome-footer"><span>FasalFlow · Procurement workspace</span><button onClick={enter}>Enter workspace <ArrowRight size={17}/></button></div>
      </section>
    </div>
  </Dialog>;
}

