"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ArrowUpRight, Search, MapPin, CalendarDays, Package, SlidersHorizontal, Plus, Minus, ShoppingBasket, Sprout, ClipboardCheck, Truck } from "lucide-react";
import { categories, freeStock, matches, money, quantityError, unitPrice, type Product } from "../lib/domain";
import { Art, Empty, PageTitle, ProductArt, photoCredit } from "./ui";
import { useApp } from "./context";

const categoryArt=["tomato.svg","carrot.svg","spinach.svg","cabbage.svg","banana.svg"];
const tones=["peach","sand","sage","mist","butter"];
export function ProductCard({p,index=0}:{p:Product;index?:number}) {
  const {act,busy,toast}=useApp();
  async function add(){
    try {await act("cartAdd",{productId:p.id,quantity:p.moq});toast(p.name+" added to cart");}catch{}
  }
  return <article className="product-card">
    <Link href={"/product/"+p.id} className={"product-image "+tones[index%5]}>
      <ProductArt product={p}/><span className="image-arrow"><ArrowUpRight size={16}/></span>
    </Link>
    <div className="product-body">
      <div className="product-category">{p.category}</div>
      <Link className="product-name" href={"/product/"+p.id}>{p.name}</Link>
      <div className="product-meta"><span className={p.available&&freeStock(p)>0?"stock-dot":"stock-dot off"}/>{p.available&&freeStock(p)>0?freeStock(p)+" kg available":"Unavailable"}</div>
      {p.grade&&<div className="product-meta">Quality grade {p.grade}</div>}
      <div className="product-bottom"><div><strong>{money(p.price)}</strong><span> / kg</span></div>
        <button className="add-small" disabled={busy||!!quantityError(p,p.moq)} onClick={add} aria-label={"Add "+p.name+" to cart"}><Plus size={16}/> Add</button></div>
      <div className="product-foot">Min. {p.moq} kg <span>·</span> Bulk tiers available</div>
    </div>
  </article>;
}
export function Home() {
  const {data,act,busy,toast}=useApp(), router=useRouter();
  const [query,setQuery]=useState("");
  const recent=data.orders.find(o=>o.status!=="Cancelled");
  async function reorder(){
    if(!recent||data.cart.length&&!window.confirm("Replace the current cart with this order?"))return;
    try{await act("reorder",{id:recent.id,replace:true});toast("Current prices applied");router.push("/cart");}catch{}
  }
  return <div className="home-content">
    <section className="hero">
      <figure className="hero-produce-photo">
        <img src="/produce/onion.jpg" alt="Red onions, including a freshly cut onion" />
        <figcaption><span>Produce spotlight</span><strong>Red onions</strong></figcaption>
        <a href={photoCredit("onion.svg")?.source} target="_blank" rel="noreferrer">Pexels <ArrowUpRight size={12}/></a>
      </figure>
      <div className="hero-copy">
        <div className="eyebrow hero-eyebrow"><span className="eyebrow-line"/> FARM-TO-INSTITUTION</div>
        <h1>Fresh from the farm.<br/>Straight to your <em>kitchen.</em></h1>
        <p>Smarter bulk procurement for the kitchens that feed thousands.</p>
        <form className="hero-search" onSubmit={e=>{e.preventDefault();router.push("/marketplace"+(query?"?q="+encodeURIComponent(query):""));}}>
          <Search size={19}/><input aria-label="Search produce" placeholder="Search vegetables, fruits..." value={query} onChange={e=>setQuery(e.target.value)}/>
          <button aria-label="Search marketplace"><ArrowRight size={19}/></button>
        </form>
        <div className="hero-actions"><Link className="btn btn-lime" href="/marketplace">Explore marketplace <ArrowRight size={17}/></Link><Link className="hero-secondary" href="/orders">View orders <ArrowUpRight size={15}/></Link></div>
      </div>
    </section>
    <section className="overview" aria-label="Procurement overview">
      <div className="overview-item"><span className="overview-icon"><MapPin size={21}/></span><div><small>Institution</small><strong>{data.institution.name}</strong></div></div>
      <div className="overview-item"><span className="overview-icon"><Package size={21}/></span><div><small>Delivery location</small><strong>{data.institution.address}</strong></div></div>
      <div className="overview-item"><span className="overview-icon"><CalendarDays size={21}/></span><div><small>Next delivery</small><strong>{data.orders.filter(o=>["Order placed","Order confirmed","Being prepared","Quality checked","Dispatched","Out for delivery"].includes(o.status)).sort((a,b)=>a.date.localeCompare(b.date))[0]?.date??"No delivery scheduled"}</strong></div></div>
      <Link href="/account" className="overview-link">Account <ArrowUpRight size={15}/></Link>
    </section>
    <section className="home-section">
      <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> THE PRODUCE MARKET</div><h2>Browse by category</h2></div><Link className="text-link" href="/marketplace">View all produce <ArrowRight size={17}/></Link></div>
      <div className="category-grid">{categories.map((c,i)=><Link className={"category-card "+tones[i]} href={"/marketplace?category="+encodeURIComponent(c)} key={c}>
        <div className="category-art"><Art image={categoryArt[i]} name=""/></div>
        <div className="category-label"><span>{c}</span><ArrowUpRight size={17}/></div>
      </Link>)}</div>
    </section>
    <section className="home-section">
      <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> DEMO CATALOGUE</div><h2>Fresh produce picks</h2></div><Link className="text-link" href="/marketplace">Open marketplace <ArrowRight size={17}/></Link></div>
      <div className="product-grid">{data.products.slice(0,4).map((p,i)=><ProductCard key={p.id} p={p} index={i}/>)}</div>
    </section>
    <section className="sourcing-band">
      <div><div className="eyebrow"><span className="eyebrow-line"/> THE FASALFLOW APPROACH</div><h2>From farm to institution.</h2><p>Explore how sourcing, quality checks and procurement fit together.</p><Link className="text-link" href="/about">About FasalFlow <ArrowRight size={17}/></Link></div>
      <div className="sourcing-steps">{[{icon:Sprout,label:"Farm sourcing"},{icon:ClipboardCheck,label:"Quality checks"},{icon:Truck,label:"Kitchen delivery"}].map(({icon:Icon,label},i)=><div className="sourcing-visual" key={label}>
        <span className="sourcing-icon"><Icon size={38} strokeWidth={1.5}/></span><span>{label}</span><small>0{i+1}</small>
      </div>)}</div>
    </section>
    {recent&&<section className="home-section">
      <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> PROCUREMENT HISTORY</div><h2>Order again</h2></div><Link className="text-link" href="/orders">My orders <ArrowRight size={17}/></Link></div>
      <div className="panel order-card"><div><span className="status-pill">{recent.id}</span><p>{recent.items.map(i=>i.name+" · "+i.quantity+" kg").join(" / ")}</p><small>Reorder uses current availability and prices.</small></div>
        <button className="btn btn-dark" disabled={busy} onClick={()=>void reorder()}>Reorder <ArrowRight size={17}/></button></div>
    </section>}
  </div>;
}
export function Marketplace() {
  const {data}=useApp(), params=useSearchParams();
  const [q,setQ]=useState(params.get("q")??"");
  const [category,setCategory]=useState(params.get("category")??"All");
  const [sort,setSort]=useState("recommended"),[available,setAvailable]=useState(false),[max,setMax]=useState("");
  const [grade,setGrade]=useState("All"),[supplier,setSupplier]=useState("All"),[delivery,setDelivery]=useState("");
  const [recent,setRecent]=useState<string[]>([]);
  const [focus,setFocus]=useState(false);
  const [active,setActive]=useState(-1);
  const suggestions=q?data.products.filter(p=>matches(p,q)).slice(0,5).map(p=>p.name):recent;
  let list=data.products.filter(p=>matches(p,q)&&(category==="All"||p.category===category)&&(!available||(p.available&&freeStock(p)>0))&&(!max||p.price<=Number(max)*100)
    &&(grade==="All"||p.grade?.startsWith(grade))&&(supplier==="All"||p.supplierName===supplier)
    &&(!delivery||((!p.deliveryFrom||delivery>=p.deliveryFrom)&&(!p.deliveryUntil||delivery<=p.deliveryUntil))));
  if(sort==="low")list=[...list].sort((a,b)=>a.price-b.price);
  if(sort==="high")list=[...list].sort((a,b)=>b.price-a.price);
  if(sort==="name")list=[...list].sort((a,b)=>a.name.localeCompare(b.name));
  if(sort==="new")list=[...list].sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  function remember(){if(q.trim()){const next=[q.trim(),...recent.filter(x=>x!==q.trim())].slice(0,5);setRecent(next);try{localStorage.setItem("ff-searches",JSON.stringify(next));}catch{}}}
  function loadRecent(){setFocus(true);try{setRecent(JSON.parse(localStorage.getItem("ff-searches")??"[]"));}catch{}}
  return <div className="screen">
    <PageTitle kicker="PRODUCE CATALOGUE · DEMO" title="Marketplace" description="Browse vegetables and fruits for bulk institutional orders."/>
    <div className="market-controls">
      <div className="search-wrap"><Search size={19}/><input aria-label="Search catalogue" placeholder="Search produce or aliases, e.g. aloo" value={q} onChange={e=>{setQ(e.target.value);setActive(-1);}} onFocus={loadRecent} onBlur={()=>{setFocus(false);remember();}} onKeyDown={e=>{
        if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();setActive(a=>Math.max(0,Math.min(suggestions.length-1,a+(e.key==="ArrowDown"?1:-1))));}
        if(e.key==="Escape"){setFocus(false);setActive(-1);}
        if(e.key==="Enter"){if(active>=0&&suggestions[active])setQ(suggestions[active]);remember();e.currentTarget.blur();}
      }}/>
        {focus&&suggestions.length>0&&<div className="suggestions">{suggestions.map((r,i)=><button className={active===i?"suggestion-active":""} key={r} onMouseDown={e=>e.preventDefault()} onClick={()=>{setQ(r);setFocus(false);setActive(-1);}}>{r}</button>)}</div>}
      </div>
      <label className="select-control"><SlidersHorizontal size={16}/><select aria-label="Sort products" value={sort} onChange={e=>setSort(e.target.value)}><option value="recommended">Recommended</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="name">Name</option><option value="new">Recently available</option></select></label>
    </div>
    <div className="chips">{["All",...categories].map(c=><button className={category===c?"chip active":"chip"} key={c} onClick={()=>setCategory(c)}>{c}</button>)}</div>
    <div className="filter-row"><label><input type="checkbox" checked={available} onChange={e=>setAvailable(e.target.checked)}/> Available only</label><label>Max ₹/kg <input type="number" min="0" value={max} onChange={e=>setMax(e.target.value)} placeholder="Any"/></label>
      <label>Grade <select value={grade} onChange={e=>setGrade(e.target.value)}>{["All","A","B","C"].map(g=><option key={g}>{g}</option>)}</select></label>
      <label>Supplier <select value={supplier} onChange={e=>setSupplier(e.target.value)}>{["All",...new Set(data.products.flatMap(p=>p.supplierName?[p.supplierName]:[]))].map(s=><option key={s}>{s}</option>)}</select></label>
      <label>Delivery <input aria-label="Delivery date filter" type="date" value={delivery} onChange={e=>setDelivery(e.target.value)}/></label><span>{list.length} products</span></div>
    {list.length?<div className="product-grid market-grid">{list.map((p,i)=><ProductCard key={p.id} p={p} index={i}/>)}</div>:<Empty title="No matching produce"><p>Try another search or clear your filters.</p><button className="btn btn-dark" onClick={()=>{setQ("");setCategory("All");setMax("");setAvailable(false);setGrade("All");setSupplier("All");setDelivery("");}}>Clear filters</button></Empty>}
  </div>;
}
export function Quantity({product:p,value,onChange}:{product:Product;value:number;onChange:(q:number)=>void}) {
  return <div className="quantity"><button type="button" aria-label="Decrease quantity" disabled={value<=p.moq} onClick={()=>onChange(Math.max(p.moq,value-p.step))}><Minus size={16}/></button>
    <input aria-label="Quantity in kilograms" type="number" min={p.moq} max={freeStock(p)} step={p.step} value={Number.isNaN(value)?"":value} onChange={e=>onChange(e.target.valueAsNumber)}/>
    <span>kg</span><button type="button" aria-label="Increase quantity" disabled={value+p.step>freeStock(p)} onClick={()=>onChange(value+p.step)}><Plus size={16}/></button></div>;
}
export function ProductDetail({id}:{id:string}) {
  const {data,act,busy,toast}=useApp(), router=useRouter();
  const p=data.products.find(x=>x.id===id);
  const [q,setQ]=useState(p?.moq??10);
  if(!p)return <Empty title="Product unavailable"><Link href="/marketplace" className="text-link">Back to marketplace</Link></Empty>;
  const err=quantityError(p,q);
  async function add(){try{await act("cartAdd",{productId:id,quantity:q});toast(p!.name+" added to cart");router.push("/cart");}catch{}}
  return <div className="screen"><Link className="back-link" href="/marketplace">← Marketplace</Link>
    <div className="detail-layout"><div className="detail-art sage"><ProductArt product={p}/></div><div className="detail-copy">
      <div className="eyebrow"><span className="eyebrow-line"/>{p.category}</div><h1>{p.name}</h1><p>{p.description}</p>
      {p.grade&&<p>Quality grade {p.grade}</p>}{p.supplierName&&<p>Supplier · {p.supplierName}</p>}
      <div className="detail-price">{money(unitPrice(p,Number.isFinite(q)?q:0))} <small>/ kg</small></div>
      <div className="product-meta"><span className="stock-dot"/>{freeStock(p)} kg available · Minimum {p.moq} kg</div>
      <div className="tier-box"><strong>Bulk pricing</strong>{[{min:p.moq,price:p.price},...p.tiers].map(t=><div key={t.min}><span>{t.min}+ kg</span><b>{money(t.price)} / kg</b></div>)}</div>
      <label className="field-label">Order quantity</label><Quantity product={p} value={q} onChange={setQ}/>
      {err&&<p className="error-text">{err}</p>}
      <button className="btn btn-dark" disabled={!!err||busy} onClick={add}><ShoppingBasket size={18}/> Add to cart · {money(err?0:unitPrice(p,q)*q)}</button>
    </div></div>
    {photoCredit(p.image)&&<p className="photo-credit">Reference photograph · <a href={photoCredit(p.image).source} target="_blank" rel="noreferrer">Pexels</a> · <a href={photoCredit(p.image).licenseUrl} target="_blank" rel="noreferrer">{photoCredit(p.image).license}</a></p>}
  </div>;
}


