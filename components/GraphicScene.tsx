"use client";
import { useRef } from "react";

type Variant="harvest"|"quality"|"delivery"|"growth";
export function GraphicScene({variant}:{variant:Variant}) {
  const ref=useRef<HTMLDivElement>(null);
  function move(e:React.PointerEvent<HTMLDivElement>){
    if(e.pointerType!=="mouse"||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const r=e.currentTarget.getBoundingClientRect();
    ref.current?.style.setProperty("--tilt-x",((e.clientX-r.left)/r.width-.5)*14+"deg");
    ref.current?.style.setProperty("--tilt-y",((e.clientY-r.top)/r.height-.5)*-9+"deg");
  }
  function reset(){ref.current?.style.setProperty("--tilt-x","0deg");ref.current?.style.setProperty("--tilt-y","0deg");}
  return <div className={"graphic-scene scene-"+variant} ref={ref} aria-hidden="true" onPointerMove={move} onPointerLeave={reset}>
    <div className="scene-halo"/><div className="scene-orbit orbit-one"/><div className="scene-orbit orbit-two"/>
    <div className="scene-ground"/>
    <img className="studio-render" src={"/scenes/"+variant+"-studio.png"} alt="" draggable={false} loading={variant==="harvest"?"eager":"lazy"}/>
  </div>;
}
