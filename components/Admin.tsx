"use client";
import { useState, type FormEvent } from "react";
import { BarChart3, Boxes, ClipboardCheck, Package, Sprout, Truck, LockKeyhole, LogOut, Save, Plus } from "lucide-react";
import { categories, canTransition, freeStock, money, slots, stages, type Product, type Supplier, type Order } from "../lib/domain";
import { useApp } from "./context";
import { PageTitle, dateLabel, Empty } from "./ui";

const tabs=[["Overview",BarChart3],["Products",Package],["Inventory",Boxes],["Suppliers",Sprout],["Orders",Truck],["Quality",ClipboardCheck],["Delivery slots",Truck],["Support",ClipboardCheck],["Audit",ClipboardCheck]] as const;
export function Admin() {
  const {data,act,busy,toast}=useApp();const [password,setPassword]=useState(""),[tab,setTab]=useState("Overview");
  if(!data.admin)return <div className="screen"><PageTitle kicker="OPERATIONS" title="Operations workspace" description="Sign in to manage the demo catalogue, inventory and orders."/>
    <form className="panel form-grid narrow" onSubmit={e=>{e.preventDefault();void act("adminLogin",{password}).then(()=>{setPassword("");toast("Administrator signed in");}).catch(()=>{});}}>
      <LockKeyhole size={26}/><h2>Administrator sign-in</h2><label>Demo administrator password<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
      <p className="muted">The default local demo password is <b>harvest-demo</b>. A configured password takes precedence.</p>
      <button className="btn btn-dark" disabled={busy}>Sign in</button>
    </form></div>;
  const pending=data.orders.filter(o=>o.status!=="Delivered"&&o.status!=="Cancelled");
  return <div className="screen"><PageTitle kicker="FASALFLOW OPERATIONS" title="Operations dashboard" description="Manage the records in this isolated demo workspace.">
    <button className="btn btn-outline" disabled={busy} onClick={()=>void act("adminLogout").catch(()=>{})}><LogOut size={16}/> Sign out</button></PageTitle>
    <div className="chips admin-tabs">{tabs.map(([label,Icon])=><button key={label} className={"chip "+(tab===label?"active":"")} onClick={()=>setTab(label)}><Icon size={16}/> {label}</button>)}</div>
    {tab==="Overview"&&<><div className="metric-grid">{[["Open orders",pending.length],["Delivered",data.orders.filter(o=>o.status==="Delivered").length],["Order value",money(data.orders.filter(o=>o.status!=="Cancelled").reduce((s,o)=>s+o.total,0))],["Low stock",data.products.filter(p=>freeStock(p)<50).length]].map(([label,value])=><div className="panel metric" key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
      <div className="two-column"><div className="panel"><h2>Order pipeline</h2>{stages.map(s=>{const n=data.orders.filter(o=>o.status===s).length;return <div className="bar-row" key={s}><span>{s}</span><div><i style={{width:(n/Math.max(1,data.orders.length)*100)+"%"}}/></div><b>{n}</b></div>;})}</div>
      <div className="panel"><h2>Inventory attention</h2>{data.products.filter(p=>freeStock(p)<50).map(p=><div className="summary-line" key={p.id}><b>{p.name}</b><span>{freeStock(p)} kg</span></div>)}{!data.products.some(p=>freeStock(p)<50)&&<p className="muted">No products below 50 kg.</p>}</div></div></>}
    {tab==="Products"&&<Products/>}{tab==="Inventory"&&<Inventory/>}{tab==="Suppliers"&&<Suppliers/>}{tab==="Orders"&&<OrderOperations/>}{tab==="Quality"&&<Quality/>}
    {tab==="Delivery slots"&&<SlotSettings/>}
    {tab==="Support"&&<div className="panel stack"><h2>Support requests</h2>{data.tickets?.length?data.tickets.map(t=><div className="list-entry" key={t.id}>
      <small>{dateLabel(t.at)} {t.orderId&&"· "+t.orderId}</small><p>{t.message}</p>
      {t.resolved?<span className="status-pill">Resolved</span>:<button className="btn btn-outline" disabled={busy} onClick={()=>void act("resolveTicket",{id:t.id}).catch(()=>{})}>Mark resolved</button>}
    </div>):<p>No support requests recorded.</p>}</div>}
    {tab==="Audit"&&<div className="panel stack"><h2>Operations audit log</h2>{data.audit?.length?data.audit.map((a,i)=><div className="summary-line" key={i}><b>{a.action}</b><small>{new Date(a.at).toLocaleString("en-IN")}</small></div>):<p className="muted">No operations recorded.</p>}</div>}
  </div>;
}
function SlotSettings(){
  const {data,act,busy,toast}=useApp();
  const [windows,setWindows]=useState((data.deliverySlots??slots).join("\n")),[capacity,setCapacity]=useState(data.slotCapacity??20);
  return <form className="panel form-grid narrow" onSubmit={e=>{e.preventDefault();void act("slotSettings",{slots:windows.split("\n").map(s=>s.trim()).filter(Boolean),capacity}).then(()=>toast("Delivery slots saved")).catch(()=>{});}}>
    <h2>Delivery windows</h2><label>One window per line<textarea required value={windows} onChange={e=>setWindows(e.target.value)} placeholder="06:00–09:00"/></label>
    <label>Orders per window per day<input type="number" required min="1" max="10000" value={capacity} onChange={e=>setCapacity(e.target.valueAsNumber)}/></label>
    <button className="btn btn-dark" disabled={busy}>Save windows</button>
  </form>;
}
function Products() {
  const {data,act,busy,toast}=useApp();const [editing,setEditing]=useState<Product|null>(null);
  const [tiers,setTiers]=useState("");
  function edit(p:Product){setEditing({...p});setTiers(p.tiers.map(t=>t.min+":"+t.price/100).join(", "));}
  function create(){edit({id:"",name:"",category:categories[0],image:"tomato.svg",description:"",aliases:[],price:1000,tiers:[],moq:10,step:1,stock:0,reserved:0,incoming:0,available:true,createdAt:""});}
  function update<K extends keyof Product>(key:K,value:Product[K]){setEditing(p=>p?{...p,[key]:value}:p);}
  function save(e:FormEvent){e.preventDefault();if(!editing)return;
    const parsed=tiers.trim()?tiers.split(",").map(t=>{const [min,price]=t.trim().split(":").map(Number);return {min,price:Math.round(price*100)};}):[];
    void act("productSave",{product:{...editing,tiers:parsed}}).then(()=>{setEditing(null);toast("Product saved");}).catch(()=>{});
  }
  return <div className="two-column"><div className="panel stack"><div className="summary-line"><h2>Catalogue</h2><button className="btn btn-outline" onClick={create}><Plus size={16}/> New</button></div>
    {data.products.map(p=><button className="table-button" key={p.id} onClick={()=>edit(p)}><b>{p.name}</b><span>{money(p.price)} / kg</span></button>)}</div>
    <div className="panel">{editing?<form className="form-grid" onSubmit={save}><h2>{editing.id?"Edit product":"New product"}</h2>
      <label>Name<input required value={editing.name} onChange={e=>update("name",e.target.value)}/></label>
      <label>Category<select value={editing.category} onChange={e=>update("category",e.target.value as Product["category"])}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
      <label>Description<textarea value={editing.description} onChange={e=>update("description",e.target.value)}/></label>
      <label>Base price (₹/kg)<input required type="number" min=".01" step=".01" value={editing.price/100} onChange={e=>update("price",Math.round(e.target.valueAsNumber*100))}/></label>
      <div className="form-pair"><label>Minimum kg<input required type="number" min="1" value={editing.moq} onChange={e=>update("moq",e.target.valueAsNumber)}/></label>
        <label>Increment kg<input required type="number" min="1" value={editing.step} onChange={e=>update("step",e.target.valueAsNumber)}/></label></div>
      <label>Tiers (minimum kg: ₹/kg)<input value={tiers} onChange={e=>setTiers(e.target.value)} placeholder="50:28, 100:26"/></label>
      <label>Illustration<select value={editing.image.startsWith("data:")?"upload":editing.image} onChange={e=>update("image",e.target.value)}>{editing.image.startsWith("data:")&&<option value="upload">Uploaded image</option>}{["tomato","onion","potato","carrot","spinach","cabbage","cauliflower","beans","chilli","brinjal","cucumber","beetroot","coriander","banana","apple","orange","papaya","watermelon"].map(n=><option value={n+".svg"} key={n}>{n}</option>)}</select></label>
      <label>Upload image (PNG, JPEG, WebP)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>2000000||!["image/png","image/jpeg","image/webp"].includes(f.type)){toast("Choose a PNG, JPEG or WebP under 2 MB");return;}const r=new FileReader();r.onload=()=>update("image",String(r.result));r.readAsDataURL(f);}}/></label>
      <label>Supplier<select value={editing.supplierId??""} onChange={e=>update("supplierId",e.target.value)}><option value="">Unassigned</option>{data.suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <div className="form-pair"><label>Delivery from<input type="date" value={editing.deliveryFrom??""} onChange={e=>update("deliveryFrom",e.target.value)}/></label>
        <label>Delivery until<input type="date" value={editing.deliveryUntil??""} onChange={e=>update("deliveryUntil",e.target.value)}/></label></div>
      <label className="check-label"><input type="checkbox" checked={editing.available} onChange={e=>update("available",e.target.checked)}/> Available in catalogue</label>
      <div className="button-row"><button className="btn btn-dark" disabled={busy}><Save size={16}/> Save</button><button className="btn btn-outline" type="button" onClick={()=>setEditing(null)}>Cancel</button></div>
    </form>:<Empty title="Select a product"><p>Choose a catalogue entry to edit its pricing and availability.</p></Empty>}</div></div>;
}
function Inventory() {
  const {data,act,busy,toast}=useApp();const [id,setId]=useState(""),[stock,setStock]=useState(""),[incoming,setIncoming]=useState(""),[reason,setReason]=useState("");
  function select(v:string){setId(v);const p=data.products.find(p=>p.id===v);setStock(String(p?.stock??0));setIncoming(String(p?.incoming??0));}
  return <div className="two-column"><div className="panel stack"><h2>Stock levels</h2>{data.products.map(p=><button className="table-button" key={p.id} onClick={()=>select(p.id)}><b>{p.name}</b><span>{freeStock(p)} kg available · {p.reserved} reserved</span></button>)}</div>
    <div className="stack"><form className="panel form-grid" onSubmit={e=>{e.preventDefault();void act("stock",{productId:id,stock:Number(stock),incoming:Number(incoming),reason}).then(()=>{setReason("");toast("Stock adjustment recorded");}).catch(()=>{});}}>
      <h2>Adjust inventory</h2><label>Product<select required value={id} onChange={e=>select(e.target.value)}><option value="">Select product</option>{data.products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>Current stock (kg)<input type="number" min="0" required value={stock} onChange={e=>setStock(e.target.value)}/></label><label>Incoming (kg)<input type="number" min="0" required value={incoming} onChange={e=>setIncoming(e.target.value)}/></label>
      <label>Reason<input required value={reason} onChange={e=>setReason(e.target.value)}/></label><button className="btn btn-dark" disabled={busy}>Record adjustment</button>
    </form><div className="panel stack"><h2>Inventory history</h2>{data.movements.slice(0,20).map(m=><div className="summary-line" key={m.id}><span>{data.products.find(p=>p.id===m.productId)?.name} · {m.reason}</span><b>{m.delta>0?"+":""}{m.delta} kg</b></div>)}{!data.movements.length&&<p className="muted">No adjustments recorded.</p>}</div></div></div>;
}
function Suppliers() {
  const {data,act,busy,toast}=useApp();const [form,setForm]=useState({id:"",name:"",contact:"",location:"",verified:false,verificationNote:"",products:[] as string[]});
  function edit(s:Supplier){setForm({...s,verificationNote:s.verificationNote??""});}
  return <div className="two-column"><div className="panel stack"><h2>Supplier records</h2>{data.suppliers.map(s=><button className="table-button" key={s.id} onClick={()=>edit(s)}><b>{s.name}</b><span>{s.verified?"Verification recorded":"Unverified"}</span></button>)}{!data.suppliers.length&&<p className="muted">No suppliers recorded.</p>}</div>
    <form className="panel form-grid" onSubmit={e=>{e.preventDefault();void act("supplier",form).then(()=>{setForm({id:"",name:"",contact:"",location:"",verified:false,verificationNote:"",products:[]});toast("Supplier saved");}).catch(()=>{});}}>
      <h2>{form.id?"Edit supplier":"Add supplier"}</h2>
      {(["name","contact","location"] as const).map(k=><label key={k}>{k}<input required value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/></label>)}
      <label>Supplied products<select multiple value={form.products} onChange={e=>setForm({...form,products:Array.from(e.target.selectedOptions,o=>o.value)})}>{data.products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label className="check-label"><input type="checkbox" checked={form.verified} onChange={e=>setForm({...form,verified:e.target.checked})}/> Verification completed by operations</label>
      {form.verified&&<label>Verification record<textarea required value={form.verificationNote} onChange={e=>setForm({...form,verificationNote:e.target.value})} placeholder="Record the verification evidence and date"/></label>}
      <button className="btn btn-dark" disabled={busy}>Save supplier</button>
    </form></div>;
}
function OrderOperations() {
  const {data}=useApp();
  return <div className="stack">{data.orders.map(o=><OrderOperation key={o.id} order={o}/>)}</div>;
}
function OrderOperation({order:o}:{order:Order}){
  const {act,busy,toast}=useApp();
  const [note,setNote]=useState("");
  const [received,setReceived]=useState<Record<string,number>>(Object.fromEntries(o.items.map(i=>[i.productId,i.quantity])));
  const index=stages.indexOf(o.status as typeof stages[number]);
  const next=index>=0?stages[index+1]:undefined;
  function transition(status:Order["status"]){
    void act("transition",{id:o.id,status,note,received}).then(()=>{setNote("");toast("Order status updated");}).catch(()=>{});
  }
  return <div className="panel form-grid">
    <div className="summary-line"><h2>{o.id}</h2><span className="status-pill">{o.status}</span></div>
    <p>{o.institution} · {dateLabel(o.date)} · {o.slot} · {money(o.total)}</p>
    <p className="muted">{o.items.map(i=>i.name+" "+i.quantity+" kg").join(" · ")}</p>
    {(next||o.status==="Delivery failed"||canTransition(o.status,"Disputed"))&&<label>{next==="Delivered"?"Receiver name":"Update / dispatch details"}<input value={note} onChange={e=>setNote(e.target.value)}/></label>}
    {next==="Delivered"&&o.items.map(i=><label key={i.productId}>{i.name} received (kg)<input type="number" min="0" max={i.quantity} value={received[i.productId]} onChange={e=>setReceived({...received,[i.productId]:e.target.valueAsNumber})}/></label>)}
    <div className="button-row">
      {next&&<button className="btn btn-dark" disabled={busy||((next==="Delivered"||next==="Dispatched")&&!note.trim())} onClick={()=>transition(next)}>Mark {next.toLowerCase()}</button>}
      {canTransition(o.status,"Cancelled")&&<button className="btn btn-outline" disabled={busy} onClick={()=>{if(window.confirm("Cancel this order and restore stock?"))transition("Cancelled");}}>Cancel order</button>}
      {o.status==="Cancellation requested"&&<button className="btn btn-outline" disabled={busy} onClick={()=>void act("cancelReject",{id:o.id}).catch(()=>{})}>Decline cancellation</button>}
      {canTransition(o.status,"Delivery failed")&&<button className="btn btn-outline" disabled={busy} onClick={()=>transition("Delivery failed")}>Record delivery failure</button>}
      {o.status==="Delivery failed"&&<><button className="btn btn-dark" disabled={busy} onClick={()=>transition("Out for delivery")}>Retry delivery</button><button className="btn btn-outline" disabled={busy} onClick={()=>transition("Returned")}>Record return</button></>}
      {canTransition(o.status,"Disputed")&&<button className="btn btn-outline" disabled={busy||!note.trim()} onClick={()=>transition("Disputed")}>Record dispute</button>}
      {canTransition(o.status,"Returned")&&o.status!=="Delivery failed"&&<button className="btn btn-outline" disabled={busy||!note.trim()} onClick={()=>transition("Returned")}>Record return</button>}
      {["Delivered","Partially fulfilled"].includes(o.status)&&o.payment==="COD Pending"&&<button className="btn btn-outline" disabled={busy} onClick={()=>void act("collect",{id:o.id}).catch(()=>{})}>Record COD collected</button>}
    </div>
  </div>;
}
const parameters=["Appearance","Size uniformity","Maturity","Defects","Surface damage","Harvest timeliness"];
function Quality() {
  const {data,act,busy,toast}=useApp();const [id,setId]=useState(""),[orderId,setOrderId]=useState(""),[scores,setScores]=useState<number[]>([3,3,3,3,3,3]),[note,setNote]=useState("");
  const order=data.orders.find(o=>o.id===orderId);
  return <><div className="two-column"><form className="panel form-grid" onSubmit={e=>{e.preventDefault();void act("inspect",{productId:id,orderId,scores,note}).then(()=>{setNote("");toast("Inspection recorded");}).catch(()=>{});}}>
    <h2>Record quality inspection</h2><label>Product<select required value={id} onChange={e=>setId(e.target.value)}><option value="">Select product</option>{data.products.filter(p=>!order||order.items.some(i=>i.productId===p.id)).map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label>
    <label>Link to order<select value={orderId} onChange={e=>{setOrderId(e.target.value);setId("");}}><option value="">Catalogue inspection</option>{data.orders.filter(o=>o.status!=="Cancelled").map(o=><option key={o.id}>{o.id}</option>)}</select></label>
    {parameters.map((p,i)=><label key={p}>{p} · score 1–5<input type="number" min="1" max="5" required value={scores[i]} onChange={e=>setScores(scores.map((v,j)=>j===i?e.target.valueAsNumber:v))}/></label>)}
    <label>Inspection notes<textarea value={note} onChange={e=>setNote(e.target.value)}/></label><button className="btn btn-dark" disabled={busy}>Record inspection</button>
  </form><div className="panel stack"><h2>Inspection history</h2>{data.inspections.map(i=><div className="list-entry" key={i.id}><b>{data.products.find(p=>p.id===i.productId)?.name}</b><small>{dateLabel(i.at)} · {i.scores.join(" / ")} {i.orderId&&"· "+i.orderId}</small><p>{i.note}</p></div>)}{!data.inspections.length&&<p className="muted">No inspections recorded.</p>}</div></div><QualitySettings/></>;
}
function QualitySettings(){
  const {data,act,busy,toast}=useApp();
  const [settings,setSettings]=useState(data.qualitySettings??{weights:[1,1,1,1,1,1],gradeA:4.5,gradeB:3});
  return <details className="panel preferences"><summary>Quality scoring settings</summary>
    <form className="form-grid" onSubmit={e=>{e.preventDefault();void act("qualitySettings",settings).then(()=>toast("Scoring settings saved")).catch(()=>{});}}>
      {parameters.map((p,i)=><label key={p}>{p} weight<input required type="number" min="1" max="10" value={settings.weights[i]} onChange={e=>setSettings({...settings,weights:settings.weights.map((w,j)=>i===j?e.target.valueAsNumber:w)})}/></label>)}
      <div className="form-pair"><label>Grade A threshold<input type="number" min="1" max="5" step=".1" value={settings.gradeA} onChange={e=>setSettings({...settings,gradeA:e.target.valueAsNumber})}/></label>
        <label>Grade B threshold<input type="number" min="1" max="5" step=".1" value={settings.gradeB} onChange={e=>setSettings({...settings,gradeB:e.target.valueAsNumber})}/></label></div>
      <button className="btn btn-dark" disabled={busy}>Save scoring settings</button>
    </form>
  </details>;
}
