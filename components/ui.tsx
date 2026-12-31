"use client";
import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { X, Leaf } from "lucide-react";
import type { Product } from "../lib/domain";
import photoCredits from "../public/produce/credits.json";


export function Mark({size=38}:{size?:number}) {
  return <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <rect x="1" y="1" width="46" height="46" rx="15" fill="#205b3c"/>
    <path d="M11 34c3-10 11-17 24-22M10 27c5-9 12-15 24-18" stroke="#d9ebaa" strokeWidth="3.2" strokeLinecap="round"/>
    <path d="M17 38c3-8 10-14 20-18M25 38c3-5 7-9 13-12" stroke="#9ec575" strokeWidth="3.2" strokeLinecap="round"/>
    <circle cx="36" cy="12" r="3" fill="#f0c66e"/>
  </svg>;
}
export function Brand({light=false}:{light?:boolean}) {
  return <Link href="/" className={"brand "+(light?"brand-light":"")} aria-label="FasalFlow home"><Mark/><span>Fasal<span className="brand-flow">Flow</span><small>PROCUREMENT</small></span></Link>;
}
export function Art({image, name, className=""}:{image:string;name:string;className?:string}) {
  const src=image.startsWith("data:")?image:photoCredit(image)?"/produce/"+image.replace(/\.svg$/,".jpg"):"/illustrations/"+image;
  return <img className={"produce-art "+className} src={src} alt={name} loading="lazy"/>;
}
export function photoCredit(image:string) {
  const key=image.replace(/\.svg$/,"");
  return (photoCredits as Record<string,{source:string;license:string;licenseUrl:string;title:string}>)[key];
}
export function ProductArt({product}:{product:Product}) {
  const key=product.image.replace(/\.svg$/,"");
  if(photoCredit(product.image))return <img className="produce-art produce-photo" src={"/produce/"+key+".jpg"} alt={product.name+" reference photograph"} loading="lazy"/>;
  return <Art image={product.image} name={product.name+" illustration"}/>;
}
export function Dialog({children,onClose,full=false,label}:{children:ReactNode;onClose:()=>void;full?:boolean;label:string}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=ref.current; if(!el)return;
    el.showModal(); const previous=document.body.style.overflow; document.body.style.overflow="hidden";
    return ()=>{el.close();document.body.style.overflow=previous;};
  },[]);
  return <dialog ref={ref} className={full?"intro-dialog":"modal"} aria-label={label}
    onCancel={e=>{e.preventDefault();onClose();}}
    onClick={e=>{if(!full&&e.target===e.currentTarget)onClose();}}>
    {children}
  </dialog>;
}
export function PageTitle({kicker,title,description,children}:{kicker:string;title:string;description?:string;children?:ReactNode}) {
  return <div className="page-title"><div><div className="eyebrow"><span className="eyebrow-line"/>{kicker}</div><h1>{title}</h1>{description&&<p>{description}</p>}</div>{children}</div>;
}
export function Empty({title,children}:{title:string;children?:ReactNode}) {
  return <div className="empty"><span className="empty-icon"><Leaf size={24}/></span><h3>{title}</h3>{children}</div>;
}
export function CloseButton({onClick}:{onClick:()=>void}) {return <button className="icon-button" aria-label="Close" onClick={onClick}><X size={20}/></button>;}
export const dateLabel=(date:string)=>new Date(date.length===10?date+"T12:00:00":date).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});


