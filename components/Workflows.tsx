"use client";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowLeft, Check, CheckCircle2, ClipboardList, Download, Truck, Search, RotateCcw, Bell, Save, MapPin, Plus, Trash2, Play, Send, ShieldCheck } from "lucide-react";
import { canTransition, localDate, money, quantityError, slots, stages, unitPrice, type Order, type SavedList } from "../lib/domain";
import { useApp } from "./context";
import { Art, Empty, PageTitle, dateLabel } from "./ui";
import { Quantity } from "./Storefront";

export function Cart() {
  const {data,act,busy,toast}=useApp();
  const [listName,setListName]=useState("");
  const total=data.cart.reduce((s,i)=>s+i.price*i.quantity,0);
  const changed=data.cart.some(i=>{const p=data.products.find(p=>p.id===i.productId);return !p||unitPrice(p,i.quantity)!==i.price||!!quantityError(p,i.quantity);});
  if(!data.cart.length)return <div className="screen"><PageTitle kicker="PROCUREMENT" title="Your cart"/><Empty title="Your cart is empty"><p>Choose produce and bulk quantities to start an order.</p><Link href="/marketplace" className="btn btn-dark">Browse marketplace <ArrowRight size={17}/></Link></Empty></div>;
  return <div className="screen"><PageTitle kicker="PROCUREMENT" title="Your cart" description="Review quantities and current bulk pricing before checkout."/>
    <div className="two-column"><div className="panel stack">
      {data.cart.map(i=>{const p=data.products.find(p=>p.id===i.productId);return p&&<CartRow key={p.id} p={p} item={i}/>;})}
      <Link href="/marketplace" className="text-link"><Plus size={16}/> Continue browsing</Link>
    </div><aside className="panel summary"><h2>Order summary</h2>
      <div className="summary-line"><span>Products</span><b>{data.cart.length}</b></div>
      <div className="summary-line"><span>Total quantity</span><b>{data.cart.reduce((s,i)=>s+i.quantity,0)} kg</b></div>
      <div className="summary-line total"><span>Subtotal</span><strong>{money(total)}</strong></div>
      <p className="muted">Demo totals include no delivery fees or taxes.</p>
      {changed&&<div className="warning">Availability or pricing has changed. Update the cart before checkout.</div>}
      <button className="btn btn-dark wide" disabled={busy} onClick={()=>void act("cartRefresh").then(()=>toast("Cart prices refreshed")).catch(()=>{})}>Refresh prices <RotateCcw size={16}/></button>
      <Link href="/checkout" className={"btn btn-lime wide "+(changed?"disabled-link":"")}>Proceed to checkout <ArrowRight size={17}/></Link>
      <form className="inline-form" onSubmit={e=>{e.preventDefault();void act("listSave",{name:listName,items:data.cart}).then(()=>{setListName("");toast("Procurement list saved");}).catch(()=>{});}}>
        <input placeholder="List name" aria-label="Saved list name" required value={listName} onChange={e=>setListName(e.target.value)}/>
        <button className="icon-button" disabled={busy} aria-label="Save cart as list"><Save size={19}/></button>
      </form>
    </aside></div>
  </div>;
}
function CartRow({p,item}:{p:ReturnType<typeof useApp>["data"]["products"][number];item:ReturnType<typeof useApp>["data"]["cart"][number]}) {
  const {act,busy}=useApp();const [q,setQ]=useState(item.quantity);
  const err=quantityError(p,q);
  return <div className="cart-row"><div className="cart-art sage"><Art image={p.image} name={p.name}/></div><div className="cart-row-main">
    <Link href={"/product/"+p.id}><b>{p.name}</b></Link><small>{money(item.price)} / kg</small>
    <Quantity product={p} value={q} onChange={setQ}/>
    {q!==item.quantity&&<button className="text-link" disabled={!!err||busy} onClick={()=>void act("cartSet",{productId:p.id,quantity:q}).catch(()=>{})}>Update quantity</button>}
    {err&&<small className="error-text">{err}</small>}
  </div><div className="cart-row-end"><b>{money(item.price*item.quantity)}</b><button className="icon-button" aria-label={"Remove "+p.name} disabled={busy} onClick={()=>void act("cartSet",{productId:p.id,quantity:0}).catch(()=>{})}><Trash2 size={17}/></button></div></div>;
}
export function Checkout() {
  const {data,act,busy}=useApp(),router=useRouter();
  const windows=data.deliverySlots??slots;
  const [review,setReview]=useState(false);
  const [form,setForm]=useState({contact:data.institution.contact,phone:data.institution.phone,address:data.institution.address,date:"",slot:data.preferences?.defaultSlot??windows[0],notes:"",payment:"COD"});
  const key=useRef<string>("");
  const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);
  const end=new Date();end.setDate(end.getDate()+14);
  if(!data.cart.length)return <div className="screen"><Empty title="Your cart is empty"><Link href="/marketplace" className="btn btn-dark">Browse produce</Link></Empty></div>;
  const field=(name:keyof typeof form,value:string)=>setForm(f=>({...f,[name]:value}));
  async function place(){if(!key.current)key.current=crypto.randomUUID();try{const r=await act("checkout",{...form,key:key.current});router.push("/confirmation/"+r.orderId);}catch{}}
  return <div className="screen"><PageTitle kicker="PROCUREMENT" title="Checkout" description="Schedule your institutional delivery and review the order."/>
    <div className="steps"><span className={!review?"current":"done"}>01 · Delivery details</span><span className={review?"current":""}>02 · Review order</span></div>
    <div className="two-column"><div className="panel">
      {review?<><h2>Review delivery</h2><div className="review-lines"><p><b>{data.institution.name}</b></p><p>{form.contact} · {form.phone}</p><p>{form.address}</p><p>{dateLabel(form.date)} · {form.slot}</p><p>{form.notes||"No procurement notes"}</p><p>Cash on delivery · COD Pending</p></div>
        <div className="button-row"><button className="btn btn-outline" onClick={()=>setReview(false)}><ArrowLeft size={16}/> Edit details</button><button className="btn btn-dark" disabled={busy} onClick={()=>void place()}>Place demo order <ArrowRight size={17}/></button></div></>:
      <form className="form-grid" onSubmit={(e:FormEvent)=>{e.preventDefault();setReview(true);}}>
        <h2>Delivery details</h2><label>Institution<input value={data.institution.name} readOnly/></label>
        <label>Contact person<input required maxLength={200} value={form.contact} onChange={e=>field("contact",e.target.value)}/></label>
        <label>Phone number<input required type="tel" pattern="[+]?[0-9][0-9 -]{8,17}" value={form.phone} onChange={e=>field("phone",e.target.value)}/></label>
        <label>Delivery address<textarea required value={form.address} onChange={e=>field("address",e.target.value)}/></label>
        <div className="form-pair"><label>Delivery date<input required type="date" min={localDate(tomorrow)} max={localDate(end)} value={form.date} onChange={e=>field("date",e.target.value)}/></label>
          <label>Time slot<select value={form.slot} onChange={e=>field("slot",e.target.value)}>{windows.map(s=>{const full=data.orders.filter(o=>o.date===form.date&&o.slot===s&&o.status!=="Cancelled").length>=(data.slotCapacity??20);return <option disabled={full} key={s} value={s}>{s}{full?" · Full":""}</option>;})}</select></label></div>
        <label>Procurement notes<textarea maxLength={1000} value={form.notes} onChange={e=>field("notes",e.target.value)} placeholder="Delivery instructions (optional)"/></label>
        <label>Payment method<select value={form.payment} onChange={e=>field("payment",e.target.value)}><option value="COD">Cash on delivery</option><option disabled>UPI / cards — gateway not configured</option></select></label>
        <button className="btn btn-dark">Review order <ArrowRight size={17}/></button>
      </form>}
    </div><aside className="panel summary"><h2>Order summary</h2>{data.cart.map(i=><div className="summary-line" key={i.productId}><span>{data.products.find(p=>p.id===i.productId)?.name} · {i.quantity} kg</span><b>{money(i.price*i.quantity)}</b></div>)}
      <div className="summary-line total"><span>Total</span><strong>{money(data.cart.reduce((s,i)=>s+i.price*i.quantity,0))}</strong></div><p className="muted">Illustrative demo prices and delivery slots. No real payment is collected.</p>
    </aside></div>
  </div>;
}
export function Orders() {
  const {data}=useApp();const [q,setQ]=useState(""),[status,setStatus]=useState("All");
  const orders=data.orders.filter(o=>(status==="All"||o.status===status)&&matchesOrder(o,q));
  return <div className="screen"><PageTitle kicker="PROCUREMENT HISTORY" title="My orders" description="Review previous orders and repeat a purchase at current prices."/>
    <div className="market-controls"><div className="search-wrap"><Search size={18}/><input placeholder="Search order ID" value={q} onChange={e=>setQ(e.target.value)}/></div>
      <select aria-label="Filter order status" value={status} onChange={e=>setStatus(e.target.value)}>{["All",...stages,"Cancellation requested","Cancelled","Partially fulfilled","Delivery failed","Returned","Disputed"].map(s=><option key={s}>{s}</option>)}</select></div>
    {orders.length?<div className="stack">{orders.map(o=><article className="panel order-card" key={o.id}><div><span className="status-pill">{o.status}</span><h2>{o.id}</h2><p>{dateLabel(o.createdAt)} · {o.items.length} products · {o.items.reduce((s,i)=>s+i.quantity,0)} kg</p></div>
      <div><strong>{money(o.total)}</strong><Link className="btn btn-outline" href={"/orders/"+o.id}>View order <ArrowRight size={16}/></Link></div></article>)}</div>:<Empty title="No matching orders"><Link href="/marketplace" className="text-link">Browse produce</Link></Empty>}
  </div>;
}
function matchesOrder(o:Order,q:string){return (o.id+" "+o.institution).toLowerCase().includes(q.toLowerCase());}
export function OrderDetail({id,confirmed=false}:{id:string;confirmed?:boolean}) {
  const {data,act,busy,toast}=useApp(),router=useRouter();const o=data.orders.find(o=>o.id===id);
  const [issue,setIssue]=useState(""),[showIssue,setShowIssue]=useState(false);
  if(!o)return <div className="screen"><Empty title="Order not found"><Link href="/orders" className="text-link">My orders</Link></Empty></div>;
  async function reorder(){const replace=!data.cart.length||window.confirm("Replace your current cart with this order?");if(!replace)return;
    try{await act("reorder",{id,replace:true});toast("Current prices applied to reorder");router.push("/cart");}catch{}}
  function invoice(){
    if(!o)return;
    const content=["FASALFLOW · DEMO INVOICE",o.id,dateLabel(o.createdAt),o.institution,o.address,"",...o.items.map(i=>{const quantity=o.received?(o.received[i.productId]??0):i.quantity;return i.name+" | "+quantity+" kg | "+money(i.price)+"/kg | "+money(i.price*quantity);}),"","Total: "+money(o.fulfilledTotal??o.total),"Payment: "+o.payment,"Illustrative invoice. Not a tax invoice."].join("\n");
    const url=URL.createObjectURL(new Blob([content],{type:"text/plain"}));const a=document.createElement("a");a.href=url;a.download=o.id+"-demo-invoice.txt";a.click();URL.revokeObjectURL(url);
  }
  return <div className="screen"><Link href="/orders" className="back-link">← My orders</Link>
    {confirmed&&<div className="confirmation-banner"><CheckCircle2 size={28}/><div><b>Demo order placed</b><p>Your order has been saved to this workspace.</p></div></div>}
    <PageTitle kicker="ORDER DETAILS" title={o.id} description={dateLabel(o.createdAt)+" · "+o.institution}><span className="status-pill">{o.status}</span></PageTitle>
    <div className="two-column"><div className="panel stack"><h2>Ordered produce</h2>
      {o.items.map(i=><div className="drawer-item" key={i.productId}><Art image={i.image} name={i.name}/><div><b>{i.name}</b><small>{i.quantity} kg × {money(i.price)}</small></div><strong>{money(i.price*i.quantity)}</strong></div>)}
      <div className="summary-line total"><span>Order total</span><strong>{money(o.total)}</strong></div>
      {o.fulfilledTotal!==undefined&&o.fulfilledTotal!==o.total&&<div className="summary-line"><span>Received total</span><b>{money(o.fulfilledTotal)}</b></div>}
      {o.received&&o.items.map(i=><small key={i.productId}>{i.name} received · {o.received?.[i.productId]??0} kg</small>)}
      <div className="button-row"><Link className="btn btn-dark" href={"/track/"+o.id}><Truck size={17}/> Track order</Link><button className="btn btn-outline" disabled={busy} onClick={()=>void reorder()}><RotateCcw size={17}/> Reorder</button><button className="btn btn-outline" onClick={invoice}><Download size={17}/> Invoice</button></div>
      {canTransition(o.status,"Cancelled")&&o.status!=="Cancellation requested"&&<button className="btn btn-outline" disabled={busy} onClick={()=>{if(window.confirm("Request cancellation of this order?"))void act("requestCancel",{id}).then(()=>toast("Cancellation requested")).catch(()=>{});}}>Request cancellation</button>}
      <button className="text-link" onClick={()=>setShowIssue(!showIssue)}>{showIssue?"Close issue form":"Report a quality or quantity issue"}</button>
      {showIssue&&<form className="form-grid" onSubmit={e=>{e.preventDefault();void act("support",{orderId:id,message:issue}).then(()=>{setIssue("");setShowIssue(false);toast("Demo issue recorded");}).catch(()=>{});}}>
        <label>Issue details<textarea required maxLength={2000} value={issue} onChange={e=>setIssue(e.target.value)}/></label><button className="btn btn-dark" disabled={busy}>Record issue</button>
      </form>}
    </div><aside className="panel summary"><h2>Delivery details</h2><p><MapPin size={16}/> {o.address}</p><p>{dateLabel(o.date)} · {o.slot}</p><p><b>Contact</b><br/>{o.contact} {o.phone}</p><p><b>Payment</b><br/>{o.payment}</p><p><b>Notes</b><br/>{o.notes||"None"}</p>{o.receiver&&<p><b>Received by</b><br/>{o.receiver}</p>}</aside></div>
  </div>;
}
export function Tracking({id}:{id?:string}) {
  const {data}=useApp();const router=useRouter();const [query,setQuery]=useState("");
  const o=data.orders.find(o=>o.id===id);
  return <div className="screen"><PageTitle kicker="DELIVERY VISIBILITY" title="Track order" description="Follow recorded updates from order placement to delivery."/>
    <form className="market-controls" onSubmit={e=>{e.preventDefault();router.push("/track/"+encodeURIComponent(query.trim().toUpperCase()));}}><div className="search-wrap"><Search size={18}/><input required placeholder="Enter order ID" value={query} onChange={e=>setQuery(e.target.value)}/></div><button className="btn btn-dark">Track <ArrowRight size={17}/></button></form>
    {id&&!o&&<Empty title="Order not found"><p>Check the ID or choose an order from your history.</p></Empty>}
      {o?<div className="two-column"><div className="panel"><h2>{o.id}</h2><div className="timeline">{[...stages.filter(s=>s!=="Delivered"||o.status!=="Partially fulfilled"),...(!stages.includes(o.status as typeof stages[number])?[o.status]:[])].map(s=>{const event=[...o.events].reverse().find(e=>e.status===s);return <div className={"timeline-step "+(event?"complete":"")} key={s}><span>{event?<Check size={15}/>:<span/>}</span><div><b>{s}</b><small>{event?new Date(event.at).toLocaleString("en-IN"):"Awaiting update"}</small>{event?.note&&<small>{event.note}</small>}</div></div>;})}</div></div>
      <aside className="panel summary"><Truck size={26}/><h2>Shipment summary</h2><p><b>{o.status}</b></p><p>{o.address}</p><p>Requested window<br/>{dateLabel(o.date)} · {o.slot}</p><p className="muted">Updates are recorded by operations. Live location is unavailable.</p><Link href={"/orders/"+o.id} className="text-link">Order details <ArrowRight size={16}/></Link></aside></div>:
    !id&&<div className="panel stack"><h2>Recent orders</h2>{data.orders.slice(0,5).map(o=><Link className="summary-line" href={"/track/"+o.id} key={o.id}><b>{o.id}</b><span>{o.status} <ArrowRight size={15}/></span></Link>)}</div>}
  </div>;
}
export function Account() {
  const {theme,setTheme}=useApp();
  const {data,act,busy,toast}=useApp();const [contact,setContact]=useState(data.institution.contact),[phone,setPhone]=useState(data.institution.phone),[address,setAddress]=useState(data.institution.address);
  const [inApp,setInApp]=useState(data.preferences?.inApp??true),[defaultSlot,setDefaultSlot]=useState(data.preferences?.defaultSlot??slots[0]);
  const [newName,setNewName]=useState(""),[newAddress,setNewAddress]=useState("");
  return <div className="screen"><PageTitle kicker="INSTITUTION WORKSPACE" title="Account" description="Manage delivery contact details and workspace preferences."/>
    <section className="panel appearance-settings"><h2>Appearance</h2><p className="muted">Choose how FasalFlow looks on this device.</p>
      <div className="appearance-options" role="group" aria-label="Color theme">
        {(["light","dark"] as const).map(t=><button key={t} type="button" className={"theme-option "+(theme===t?"selected":"")} aria-pressed={theme===t} onClick={()=>setTheme(t)}><span className={"theme-swatch "+t}/>{t==="light"?"Light":"Dark"}{theme===t&&<Check size={16}/>}</button>)}
      </div>
    </section>
    <div className="two-column"><form className="panel form-grid" onSubmit={e=>{e.preventDefault();void act("profile",{contact,phone,address}).then(()=>toast("Account details saved")).catch(()=>{});}}>
      <h2>Institution profile</h2><label>Institution<input value={data.institution.name} readOnly/></label>
      <label>Contact person<input value={contact} onChange={e=>setContact(e.target.value)}/></label><label>Phone<input type="tel" value={phone} onChange={e=>setPhone(e.target.value)}/></label>
      <label>Delivery address<textarea required value={address} onChange={e=>setAddress(e.target.value)}/></label><button className="btn btn-dark" disabled={busy}>Save profile <Save size={16}/></button>
    </form><aside className="panel summary"><h2>Workspace</h2><p className="muted">This is an isolated demo workspace. Production identity and institution approval require configuration.</p>
      <Link href="/lists" className="summary-line">Saved lists <ArrowRight size={16}/></Link><Link href="/notifications" className="summary-line">Notifications <ArrowRight size={16}/></Link>
      <Link href="/insights" className="summary-line">Procurement insights <ArrowRight size={16}/></Link>
      <Link href="/admin" className="summary-line">Operations workspace <ArrowRight size={16}/></Link></aside></div>
    <form className="panel form-grid preferences" onSubmit={e=>{e.preventDefault();void act("preferences",{inApp,defaultSlot}).then(()=>toast("Preferences saved")).catch(()=>{});}}>
      <h2>Preferences</h2><label>Default delivery slot<select value={defaultSlot} onChange={e=>setDefaultSlot(e.target.value)}>{(data.deliverySlots??slots).map(s=><option key={s}>{s}</option>)}</select></label>
      <label className="check-label"><input type="checkbox" checked={inApp} onChange={e=>setInApp(e.target.checked)}/> In-app notifications</label><button className="btn btn-dark" disabled={busy}>Save preferences</button>
    </form>
    <div className="two-column preferences"><div className="panel form-grid"><h2>Institution workspaces</h2>
      <p className="muted">Each demo institution has separate orders, inventory and settings.</p>
      <label>Active workspace<select value={data.workspaceId??""} disabled={busy} onChange={e=>void act("workspaceSwitch",{id:e.target.value}).then(()=>toast("Workspace switched")).catch(()=>{})}>
        {data.workspaces?.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
    </div><form className="panel form-grid" onSubmit={e=>{e.preventDefault();void act("workspaceCreate",{name:newName,address:newAddress}).then(()=>toast("Demo institution created")).catch(()=>{});}}>
      <h2>Add demo institution</h2><label>Institution name<input required maxLength={120} value={newName} onChange={e=>setNewName(e.target.value)}/></label>
      <label>Delivery address<textarea required value={newAddress} onChange={e=>setNewAddress(e.target.value)}/></label>
      <button className="btn btn-dark" disabled={busy}>Create workspace</button>
    </form></div>
  </div>;
}
export function Insights() {
  const {data}=useApp();
  const orders=data.orders.filter(o=>o.status!=="Cancelled");
  const products=new Map<string,{name:string;count:number;quantity:number;prices:{price:number;date:string}[]}>();
  for(const o of orders)for(const i of o.items){
    const current=products.get(i.productId)??{name:i.name,count:0,quantity:0,prices:[]};
    current.count++;current.quantity+=i.quantity;current.prices.push({price:i.price,date:o.createdAt});products.set(i.productId,current);
  }
  const ranked=[...products.entries()].sort((a,b)=>b[1].quantity-a[1].quantity);
  return <div className="screen"><PageTitle kicker="PROCUREMENT INTELLIGENCE" title="Procurement insights" description="Insights calculated from orders in this workspace."/>
    <div className="metric-grid">{[["Orders",orders.length],["Order value",money(orders.reduce((s,o)=>s+o.total,0))],["Produce quantity",orders.reduce((s,o)=>s+o.items.reduce((n,i)=>n+i.quantity,0),0)+" kg"],["Products ordered",ranked.length]].map(([k,v])=><div className="panel metric" key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
    <div className="panel stack"><h2>Purchase frequency and prices</h2>{ranked.length?ranked.map(([id,p])=><div className="list-entry" key={id}>
      <div className="summary-line"><Link className="text-link" href={"/product/"+id}>{p.name} <ArrowRight size={15}/></Link><b>{p.quantity} kg · {p.count} orders</b></div>
      <p className="muted">Last ordered unit price {money(p.prices[0].price)} on {dateLabel(p.prices[0].date)} · Current catalogue {money(data.products.find(x=>x.id===id)?.price??0)} / kg</p>
    </div>):<p>No orders recorded yet.</p>}</div>
  </div>;
}
export function Lists() {
  const {data,act,busy,toast}=useApp(),router=useRouter();const [name,setName]=useState(""),[items,setItems]=useState<{productId:string;quantity:number}[]>([]),[id,setId]=useState<string|undefined>();
  const [selected,setSelected]=useState("");
  function edit(l:SavedList){setId(l.id);setName(l.name);setItems(l.items.map(i=>({...i})));}
  function add(){const p=data.products.find(p=>p.id===selected);if(p&&!items.some(i=>i.productId===p.id))setItems([...items,{productId:p.id,quantity:p.moq}]);setSelected("");}
  return <div className="screen"><PageTitle kicker="REPEAT PROCUREMENT" title="Saved lists" description="Build reusable produce lists for recurring kitchen orders."/>
    <div className="two-column"><form className="panel form-grid" onSubmit={e=>{e.preventDefault();void act("listSave",{id,name,items}).then(()=>{setId(undefined);setName("");setItems([]);toast("List saved");}).catch(()=>{});}}>
      <h2>{id?"Edit list":"Create a list"}</h2><label>List name<input required value={name} onChange={e=>setName(e.target.value)} placeholder="Daily mess vegetables"/></label>
      <div className="inline-form"><select aria-label="Select product" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose produce</option>{data.products.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select><button type="button" className="btn btn-outline" disabled={!selected} onClick={add}><Plus size={16}/> Add</button></div>
      {items.map(i=><div className="summary-line" key={i.productId}><b>{data.products.find(p=>p.id===i.productId)?.name}</b><input aria-label="List quantity" type="number" value={i.quantity} onChange={e=>setItems(items.map(x=>x===i?{...x,quantity:e.target.valueAsNumber}:x))}/><button type="button" className="icon-button" onClick={()=>setItems(items.filter(x=>x!==i))} aria-label="Remove list item"><Trash2 size={16}/></button></div>)}
      <div className="button-row"><button className="btn btn-dark" disabled={busy||!items.length}>Save list</button>{id&&<button type="button" className="btn btn-outline" onClick={()=>{setId(undefined);setName("");setItems([]);}}>Cancel edit</button>}</div>
    </form><aside className="panel stack"><h2>Your lists</h2>{data.lists.length?data.lists.map(l=><div className="list-entry" key={l.id}><b>{l.name}</b><small>{l.items.length} products</small><div className="button-row"><button className="btn btn-outline" onClick={()=>edit(l)}>Edit</button><button className="btn btn-dark" disabled={busy} onClick={()=>{if(data.cart.length&&!window.confirm("Replace current cart?"))return;void act("listCart",{id:l.id,replace:true}).then(()=>router.push("/cart")).catch(()=>{});}}>Add to cart</button><button className="icon-button" aria-label="Delete list" onClick={()=>{if(window.confirm("Delete this list?"))void act("listDelete",{id:l.id}).catch(()=>{});}}><Trash2 size={16}/></button></div></div>):<p className="muted">No saved lists yet.</p>}</aside></div>
  </div>;
}
export function Notifications() {
  const {data,act,busy}=useApp();
  return <div className="screen"><PageTitle kicker="WORKSPACE UPDATES" title="Notifications"><button className="btn btn-outline" disabled={busy} onClick={()=>void act("readNotices").catch(()=>{})}><Check size={16}/> Mark all read</button></PageTitle>
    <div className="panel stack">{data.notifications.map(n=><div className="notice" key={n.id}><Bell size={19}/><div><b>{n.text}</b><small>{dateLabel(n.at)} {n.read?"· Read":"· Unread"}</small>{n.orderId&&<Link href={"/orders/"+n.orderId} className="text-link">View order</Link>}</div></div>)}</div>
  </div>;
}
const policyText:Record<string,[string,string[]]>={
  privacy:["Privacy policy",["This draft describes the intended handling of institution contacts, delivery addresses and procurement records.","The demo stores workspace data on the application server and uses an HTTP-only session cookie. Avoid entering sensitive personal information.","Production retention, access requests and data processors require business and legal review."]],
  terms:["Terms and conditions",["FasalFlow is intended for institutional produce procurement. Demo orders and prices are illustrative and do not create a commercial commitment.","Production eligibility, payment obligations and service terms must be agreed with each institution before launch."]],
  refunds:["Refund and cancellation policy",["Demo orders may be cancelled by operations before dispatch. Stock is returned when a cancellation is recorded.","Production refund eligibility, timelines and payment handling require business and legal approval."]],
  delivery:["Delivery and quality policy",["Delivery windows in this workspace are illustrative. Operations records each order milestone and the receiving contact.","Quality inspections record appearance, uniformity, maturity, defects, surface damage and harvest timeliness. Production acceptance criteria require review."]]
};
export function Information({section}:{section:string}) {
  const {replay,act,busy,toast}=useApp();const [message,setMessage]=useState("");
  if(section==="about")return <div className="screen"><PageTitle kicker="ABOUT FASALFLOW" title="A clearer route from farm to kitchen." description="FasalFlow connects institutional procurement with agricultural supply."/>
    <div className="panel prose"><h2>Our approach</h2><p>Direct farmgate sourcing, transparent pricing and quality records help institutions understand the journey of their produce. Fasal Service Partners are envisioned to support collection, sorting and dispatch.</p><p>The Quality Intelligence Engine starts with manual inspections. Automated grading and a partner network are future capabilities.</p>
      <p>Catalogue photographs are reference imagery from <a href="https://www.pexels.com/license/" target="_blank" rel="noreferrer">Pexels</a>. They do not depict verified supplier stock.</p>
      <div className="button-row"><button className="btn btn-dark" onClick={replay}><Play size={16}/> Replay introduction</button><Link href="/marketplace" className="btn btn-outline">Explore marketplace</Link></div></div></div>;
  if(section==="help")return <div className="screen"><PageTitle kicker="SUPPORT" title="Help center" description="Find procurement guidance or record a support request."/>
    <div className="two-column"><div className="panel prose"><h2>Ordering guide</h2><p>Browse the marketplace, select a quantity in kilograms and add produce to your cart. Review current prices before checkout.</p><p>Use My orders to view past purchases, track recorded updates or reorder at current prices.</p><Link href="/orders" className="text-link"><ClipboardList size={16}/> My orders</Link></div>
      <form className="panel form-grid" onSubmit={e=>{e.preventDefault();void act("support",{message}).then(()=>{setMessage("");toast("Demo support request recorded");}).catch(()=>{});}}><h2>Contact support</h2><label>Describe the issue<textarea required maxLength={2000} value={message} onChange={e=>setMessage(e.target.value)}/></label><button className="btn btn-dark" disabled={busy}><Send size={16}/> Record request</button><small>Demo requests are stored locally on the server.</small></form></div></div>;
  const key=section.split("/")[1],p=policyText[key];
  return <div className="screen"><PageTitle kicker="POLICIES · DRAFT" title={p?.[0]??"Policy not found"}/><div className="panel prose"><div className="warning"><ShieldCheck size={18}/> Draft for business and legal review.</div>{p?.[1].map(t=><p key={t}>{t}</p>)}</div></div>;
}
