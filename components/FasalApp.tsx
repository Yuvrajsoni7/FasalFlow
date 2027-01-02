"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home as HomeIcon, ShoppingBasket, ClipboardList, MapPin, UserRound, ShoppingCart, Menu, X, ArrowRight, CheckCircle2, AlertCircle, Truck } from "lucide-react";
import { type Workspace, money } from "../lib/domain";
import { Context, type Result } from "./context";
import { Brand, Dialog, CloseButton, Art, Empty } from "./ui";
import { Intro } from "./Welcome";
import { Home, Marketplace, ProductDetail } from "./Storefront";
import { Cart, Checkout, Orders, OrderDetail, Tracking, Account, Lists, Notifications, Information, Insights } from "./Workflows";
import { Admin } from "./Admin";

const nav=[{href:"/",label:"Home",icon:HomeIcon},{href:"/marketplace",label:"Marketplace",icon:ShoppingBasket},{href:"/orders",label:"My orders",icon:ClipboardList},{href:"/track",label:"Track order",icon:Truck}];
export function FasalApp() {
  const pathname=usePathname(), router=useRouter();
  const [data,setData]=useState<Workspace|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  const [intro,setIntro]=useState(false),[cartOpen,setCartOpen]=useState(false),[menu,setMenu]=useState(false);
  const [message,setMessage]=useState(""),[bad,setBad]=useState(false);
  const [theme,setThemeState]=useState<"light"|"dark">("light");
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>{
      try{if(localStorage.getItem("ff-theme")==="dark"){setThemeState("dark");document.documentElement.dataset.theme="dark";}}catch{}
    });
    return ()=>cancelAnimationFrame(frame);
  },[]);
  const setTheme=useCallback((value:"light"|"dark")=>{
    setThemeState(value);document.documentElement.dataset.theme=value;
    try{localStorage.setItem("ff-theme",value);}catch{}
  },[]);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const previousPath=useRef<string|null>(null);
  const toast=useCallback((msg:string,isBad=false)=>{setMessage(msg);setBad(isBad);if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>setMessage(""),4500);},[]);
  const load=useCallback(async()=>{
    try {const r=await fetch("/api/workspace",{cache:"no-store"});const j=await r.json();if(!r.ok)throw new Error(j.error);setError("");setData(j.workspace);}
    catch(e){setError(e instanceof Error?e.message:"Could not open the workspace.");}
  },[]);
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>void load());
    return ()=>cancelAnimationFrame(frame);
  },[load]);
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>{
      if(previousPath.current===null){
        if(pathname==="/")setIntro(true);
      }else if(previousPath.current!==pathname){setIntro(false);}
      previousPath.current=pathname;
      setMenu(false);setCartOpen(false);
    });
    return ()=>cancelAnimationFrame(frame);
  },[pathname]);
  const closeIntro=()=>setIntro(false);
  const act=useCallback(async(action:string,fields:Record<string,unknown>={})=>{
    setBusy(true);
    try{
      const r=await fetch("/api/workspace",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...fields,action})});
      const j=await r.json();if(!r.ok)throw new Error(j.error??"Request failed.");
      setData(j.workspace);return j as Result;
    }catch(e){const msg=e instanceof Error?e.message:"Request failed.";toast(msg,true);throw e;}
    finally{setBusy(false);}
  },[toast]);
  if(!data)return <div className="loading-screen"><Brand/>{error?<><p>{error}</p><button className="btn btn-dark" onClick={load}>Retry</button></>:<div className="loader"/>}</div>;
  const count=data.cart.length;
  const segments=pathname.split("/").filter(Boolean);
  let content:React.ReactNode;
  switch(segments[0]??""){
    case "":content=<Home/>;break;
    case "marketplace":content=<Marketplace key={pathname}/>;break;
    case "product":content=<ProductDetail key={segments[1]} id={segments[1]??""}/>;break;
    case "cart":content=<Cart/>;break;
    case "checkout":content=<Checkout/>;break;
    case "orders":content=segments[1]?<OrderDetail id={segments[1]}/>:<Orders/>;break;
    case "confirmation":content=<OrderDetail id={segments[1]??""} confirmed/>;break;
    case "track":content=<Tracking id={segments[1]}/>;break;
    case "account":content=<Account/>;break;
    case "lists":content=<Lists/>;break;
    case "notifications":content=<Notifications/>;break;
    case "insights":content=<Insights/>;break;
    case "admin":content=<Admin/>;break;
    case "about":case "help":case "policies":content=<Information section={segments.join("/")}/>;break;
    default:content=<Empty title="Page not found"><Link className="btn btn-dark" href="/">Go home</Link></Empty>;
  }
  return <Context.Provider value={{data,act,busy,toast,replay:()=>setIntro(true),theme,setTheme}}>
    <a className="skip-link" href="#main-content">Skip to main content</a>
    <header className="site-header">
      <div className="header-inner"><Brand/>
        <nav className={"main-nav "+(menu?"menu-open":"")} aria-label="Main navigation">
          {nav.map(n=><Link key={n.href} className={(n.href==="/"?pathname==="/":pathname.startsWith(n.href))?"nav-active":""} href={n.href}><n.icon size={17}/><span>{n.label}</span></Link>)}
          <Link className="mobile-only" href="/account"><UserRound size={17}/> Account</Link>
        </nav>
        <div className="header-tools">
          <Link className="location-pill" href="/account"><MapPin size={17}/><span><small>Delivering to</small><b>{data.institution.name}</b></span></Link>
          <Link className="header-icon account-icon" href="/account" aria-label="Account"><UserRound size={20}/></Link>
          <button className="cart-trigger" onClick={()=>setCartOpen(true)} aria-label={"Open cart, "+count+" products"}><ShoppingCart size={19}/><span>{count}</span></button>
          <button className="header-icon menu-trigger" onClick={()=>setMenu(!menu)} aria-label="Toggle navigation" aria-expanded={menu}>{menu?<X size={21}/>:<Menu size={21}/>}</button>
        </div>
      </div>
    </header>
    <main id="main-content" tabIndex={-1} className="main-container" key={pathname+"-"+(data.workspaceId??"")}>{content}</main>
    <footer className="site-footer"><div className="footer-inner"><div><Brand/><p>Fresh from the farm. Straight to your kitchen.</p><span className="demo-tag">Demo workspace</span></div>
      <div className="footer-links"><Link href="/about">About</Link><Link href="/help">Help & support</Link><Link href="/policies/privacy">Privacy</Link><Link href="/policies/terms">Terms</Link><Link href="/policies/refunds">Refunds</Link><Link href="/policies/delivery">Delivery & quality</Link><Link href="/admin">Operations</Link></div></div></footer>
    {intro&&<Intro onClose={closeIntro}/>}
    {cartOpen&&<Dialog label="Procurement cart" onClose={()=>setCartOpen(false)}>
      <div className="modal-heading"><div><div className="eyebrow">PROCUREMENT</div><h2>Your cart</h2></div><CloseButton onClick={()=>setCartOpen(false)}/></div>
      {count? <><div className="drawer-items">{data.cart.map(i=>{const p=data.products.find(p=>p.id===i.productId);return p&&<div className="drawer-item" key={p.id}><Art image={p.image} name={p.name}/><div><b>{p.name}</b><small>{i.quantity} kg · {money(i.price*i.quantity)}</small></div><button className="icon-button" aria-label={"Remove "+p.name} disabled={busy} onClick={()=>void act("cartSet",{productId:p.id,quantity:0}).catch(()=>{})}><X size={16}/></button></div>;})}</div>
      <div className="summary-line"><b>Subtotal</b><strong>{money(data.cart.reduce((s,i)=>s+i.price*i.quantity,0))}</strong></div>
      <button className="btn btn-dark wide" onClick={()=>{setCartOpen(false);router.push("/cart");}}>Review cart <ArrowRight size={18}/></button></>:<Empty title="Your cart is empty"><button className="btn btn-dark" onClick={()=>{setCartOpen(false);router.push("/marketplace");}}>Browse produce</button></Empty>}
    </Dialog>}
    {message&&<div className={"toast "+(bad?"toast-error":"")} role={bad?"alert":"status"}>{bad?<AlertCircle size={18}/>:<CheckCircle2 size={18}/>} {message}</div>}
  </Context.Provider>;
}
