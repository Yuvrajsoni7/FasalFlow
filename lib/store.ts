import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { categories, canTransition, quantityError, slots, unitPrice, localDate, type Workspace, type Product, type Order, type Stage, type Category } from "./domain";
import { seedWorkspace } from "./seed";

type State = Workspace & { requests: Record<string,string>; tickets: NonNullable<Workspace["tickets"]>; audit: { at: string; action: string }[] };
type Session = { token:string; id: string; admin: number; attempts: number; blocked_until: number; expires: number };
let database: DatabaseSync | undefined;
export function closeStore() { database?.close(); database=undefined; }
function db() {
  if (!database) {
    const dir = process.env.FASALFLOW_DATA_DIR || (process.env.VERCEL ? join(tmpdir(), "fasalflow") : join(process.cwd(), ".data"));
    mkdirSync(dir, { recursive:true });
    database = new DatabaseSync(join(dir,"demo.sqlite"));
    database.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS workspaces (id TEXT PRIMARY KEY, state TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, id TEXT NOT NULL, admin INTEGER NOT NULL DEFAULT 0,
        attempts INTEGER NOT NULL DEFAULT 0, blocked_until INTEGER NOT NULL DEFAULT 0, expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS session_workspaces (token TEXT NOT NULL, workspace_id TEXT NOT NULL, PRIMARY KEY(token,workspace_id));
      INSERT OR IGNORE INTO session_workspaces SELECT token,id FROM sessions;`);
  }
  return database;
}
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const now = () => new Date().toISOString();
export class Fault extends Error { status: number; constructor(message:string,status=400){super(message);this.status=status;} }
export function sessionFor(token?:string): Session | undefined {
  if (!token || token.length !== 64) return undefined;
  const s = db().prepare("SELECT * FROM sessions WHERE token=? AND expires>?").get(hash(token),Date.now()) as Session | undefined;
  return s;
}
export function createSession() {
  const token=randomBytes(32).toString("hex"), id=randomUUID();
  const state:State={...seedWorkspace(),requests:{},tickets:[],audit:[]};
  const d=db(); d.exec("BEGIN IMMEDIATE");
  try {
    d.prepare("INSERT INTO workspaces VALUES (?,?)").run(id,JSON.stringify(state));
    d.prepare("INSERT INTO sessions (token,id,expires) VALUES (?,?,?)").run(hash(token),id,Date.now()+7*86400000);
    d.prepare("INSERT INTO session_workspaces VALUES (?,?)").run(hash(token),id);
    d.exec("COMMIT");
  } catch(e){d.exec("ROLLBACK");throw e;}
  return token;
}
function read(id:string):State {
  const row=db().prepare("SELECT state FROM workspaces WHERE id=?").get(id) as {state:string} | undefined;
  if(!row) throw new Fault("Workspace expired. Refresh to start a new demo.",401);
  return JSON.parse(row.state);
}
function view(s:State, admin:boolean, session?:Session):Workspace {
  const { requests, tickets, audit, ...publicState }=s;
  void requests; void tickets; void audit;
  const products=s.products.map(p=>{
    const supplier=s.suppliers.find(x=>x.id===p.supplierId);
    return {...p,supplierName:supplier? supplier.name+(supplier.verified?"":" (unverified)"):undefined};
  });
  const workspaces=session?(db().prepare("SELECT w.id,w.state FROM workspaces w JOIN session_workspaces m ON m.workspace_id=w.id WHERE m.token=?").all(session.token) as {id:string;state:string}[])
    .map(w=>({id:w.id,name:(JSON.parse(w.state) as State).institution.name})):undefined;
  return {...publicState,products,admin,workspaces,workspaceId:session?.id,...(admin?{audit,tickets}:{suppliers:[],inspections:[],movements:[]})};
}
export function getWorkspace(s:Session) { return view(read(s.id),!!s.admin,s); }
function str(v:unknown, label:string, max=200, optional=false):string {
  if(typeof v!=="string" || v.trim().length>max || (!optional && !v.trim())) throw new Fault("Enter a valid "+label+".");
  return v.trim();
}
function integer(v:unknown,label:string,min=0,max=1000000):number {
  if(typeof v!=="number" || !Number.isSafeInteger(v) || v<min || v>max) throw new Fault("Invalid "+label+".");
  return v;
}
function validImage(image:string) {
  if(/^(tomato|onion|potato|carrot|spinach|cabbage|cauliflower|beans|chilli|brinjal|cucumber|beetroot|coriander|banana|apple|orange|papaya|watermelon)\.svg$/.test(image))return true;
  const match=image.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if(!match)return false;
  const b=Buffer.from(match[2],"base64");
  if(b.length>2000000)return false;
  return match[1]==="png"?b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):
    match[1]==="jpeg"?b[0]===255&&b[1]===216&&b[2]===255:
    b.toString("ascii",0,4)==="RIFF"&&b.toString("ascii",8,12)==="WEBP";
}
function product(s:State,id:unknown):Product {
  const p=s.products.find(p=>p.id===id); if(!p) throw new Fault("Product no longer exists.",404); return p;
}
function notify(s:State,text:string,orderId?:string) { if(s.preferences?.inApp!==false)s.notifications.unshift({id:randomUUID(),at:now(),text,read:false,orderId}); }
function audit(s:State,action:string) { s.audit.unshift({at:now(),action}); }
function adminOnly(session:Session) { if(!session.admin) throw new Fault("Administrator sign-in required.",403); }
function validDate(value:unknown):string {
  const date=str(value,"delivery date",10);
  const end=new Date(); end.setDate(end.getDate()+14);
  const tomorrow=new Date(); tomorrow.setDate(tomorrow.getDate()+1);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date) || localDate(new Date(date+"T12:00:00"))!==date || date<localDate(tomorrow) || date>localDate(end)) throw new Fault("Choose a delivery date within the next 14 days.");
  return date;
}
const configuredSlots=(s:State)=>s.deliverySlots??[...slots];
export function execute(session:Session, token:string, input:Record<string,unknown>) {
  const action=str(input.action,"action",40);
  if(action==="workspaceCreate"||action==="workspaceSwitch"){
    const d=db();d.exec("BEGIN IMMEDIATE");
    try{
      let id:string;
      if(action==="workspaceCreate"){
        const name=str(input.name,"institution name",120), address=str(input.address,"address",400);
        id=randomUUID();const fresh:State={...seedWorkspace(),requests:{},tickets:[],audit:[]};
        fresh.institution={name,address,contact:"",phone:"",approved:true};fresh.orders=[];
        d.prepare("INSERT INTO workspaces VALUES (?,?)").run(id,JSON.stringify(fresh));
        d.prepare("INSERT INTO session_workspaces VALUES (?,?)").run(session.token,id);
      } else {
        id=str(input.id,"workspace",80);
        if(!d.prepare("SELECT 1 FROM session_workspaces WHERE token=? AND workspace_id=?").get(session.token,id))throw new Fault("Workspace access denied.",403);
      }
      d.prepare("UPDATE sessions SET id=?,admin=0 WHERE token=?").run(id,session.token);
      d.exec("COMMIT");return {workspace:getWorkspace(sessionFor(token)!)};
    }catch(e){d.exec("ROLLBACK");throw e;}
  }
  if(action==="adminLogin"){
    const current=sessionFor(token);
    if(!current) throw new Fault("Session expired.",401);
    if(current.blocked_until>Date.now()) throw new Fault("Too many attempts. Try again in a minute.",429);
    const supplied=typeof input.password==="string"?input.password:"";
    const expected=process.env.FASALFLOW_DEMO_ADMIN_PASSWORD || "harvest-demo";
    const equal=timingSafeEqual(Buffer.from(hash(supplied)),Buffer.from(hash(expected)));
    if(!equal){
      const attempts=current.attempts+1;
      db().prepare("UPDATE sessions SET attempts=?,blocked_until=? WHERE token=?").run(attempts>=5?0:attempts,attempts>=5?Date.now()+60000:0,hash(token));
      throw new Fault("Incorrect demo administrator password.",401);
    }
    db().prepare("UPDATE sessions SET admin=1,attempts=0,blocked_until=0 WHERE token=?").run(hash(token));
    return {workspace:getWorkspace({...session,admin:1})};
  }
  if(action==="adminLogout"){
    db().prepare("UPDATE sessions SET admin=0 WHERE token=?").run(hash(token));
    return {workspace:getWorkspace({...session,admin:0})};
  }
  const d=db(); d.exec("BEGIN IMMEDIATE");
  try {
    const s=read(session.id);
    let orderId:string|undefined;
    if(action==="cartSet" || action==="cartAdd"){
      const p=product(s,input.productId), q=integer(input.quantity,"quantity");
      const quantity=action==="cartAdd"?q+(s.cart.find(i=>i.productId===p.id)?.quantity??0):q;
      if(quantity===0) s.cart=s.cart.filter(i=>i.productId!==p.id);
      else {
        const error=quantityError(p,quantity); if(error) throw new Fault(error);
        const item={productId:p.id,quantity,price:unitPrice(p,quantity)};
        s.cart=[...s.cart.filter(i=>i.productId!==p.id),item];
      }
    } else if(action==="cartRefresh"){
      s.cart=s.cart.map(i=>{const p=product(s,i.productId);const error=quantityError(p,i.quantity);if(error)throw new Fault(error);return {...i,price:unitPrice(p,i.quantity)};});
    } else if(action==="checkout"){
      const key=str(input.key,"request key",80);
      if(s.requests[key]) orderId=s.requests[key];
      else {
        if(!s.institution.approved) throw new Fault("Institution approval is required.",403);
        if(!s.cart.length) throw new Fault("Your cart is empty.");
        const contact=str(input.contact,"contact person"), phone=str(input.phone,"phone number",20);
        if(!/^\+?[0-9][0-9 -]{8,17}$/.test(phone)) throw new Fault("Enter a valid contact phone number.");
        const address=str(input.address,"delivery address",400), date=validDate(input.date), slot=str(input.slot,"delivery slot");
        if(!configuredSlots(s).includes(slot)) throw new Fault("Delivery slot is unavailable.");
        if(s.orders.filter(o=>o.date===date&&o.slot===slot&&o.status!=="Cancelled").length>=(s.slotCapacity??20))throw new Fault("This delivery slot is full. Select another window.");
        if(input.payment!=="COD") throw new Fault("Online payments are not configured in this demo.");
        const items=s.cart.map(i=>{
          const p=product(s,i.productId), error=quantityError(p,i.quantity);
          if(error) throw new Fault(error);
          if((p.deliveryFrom&&date<p.deliveryFrom)||(p.deliveryUntil&&date>p.deliveryUntil))throw new Fault(p.name+" is unavailable on the selected delivery date.");
          if(i.price!==unitPrice(p,i.quantity)) throw new Fault("Prices changed. Review the current cart prices before checkout.",409);
          return {productId:p.id,name:p.name,quantity:i.quantity,price:i.price,image:p.image};
        });
        orderId="FF-"+randomBytes(4).toString("hex").toUpperCase();
        const order:Order={id:orderId,createdAt:now(),institution:s.institution.name,contact,phone,address,date,slot,
          notes:str(input.notes??"","notes",1000,true),payment:"COD Pending",items,total:items.reduce((a,i)=>a+i.price*i.quantity,0),
          status:"Order placed",events:[{status:"Order placed",at:now(),actor:contact}]};
        for(const i of items){const p=product(s,i.productId);p.stock-=i.quantity;s.movements.unshift({id:randomUUID(),productId:p.id,at:now(),delta:-i.quantity,reason:orderId});}
        s.orders.unshift(order);s.requests[key]=orderId;s.cart=[];notify(s,"Order "+orderId+" was placed.",orderId);audit(s,"Placed "+orderId);
      }
    } else if(action==="reorder"){
      const order=s.orders.find(o=>o.id===input.id); if(!order)throw new Fault("Order not found.",404);
      const next=order.items.map(i=>{const p=product(s,i.productId);const err=quantityError(p,i.quantity);if(err)throw new Fault(err);return {productId:p.id,quantity:i.quantity,price:unitPrice(p,i.quantity)};});
      if(s.cart.length && input.replace!==true) throw new Fault("Confirm replacing the current cart.",409);
      s.cart=next;
    } else if(action==="requestCancel"){
      const o=s.orders.find(o=>o.id===input.id);
      if(!o||!canTransition(o.status,"Cancelled")||o.status==="Cancellation requested")throw new Fault("Cancellation cannot be requested at this stage.");
      o.previousStatus=o.status as Stage;o.status="Cancellation requested";
      o.events.push({status:o.status,at:now(),actor:"Demo buyer",note:str(input.note??"","reason",500,true)});
      notify(s,"Cancellation requested for "+o.id,o.id);audit(s,"Cancellation requested for "+o.id);
    } else if(action==="cancelReject"){
      adminOnly(session);const o=s.orders.find(o=>o.id===input.id);
      if(!o||o.status!=="Cancellation requested"||!o.previousStatus)throw new Fault("No cancellation request to review.");
      o.status=o.previousStatus;delete o.previousStatus;
      o.events.push({status:o.status,at:now(),actor:"Demo administrator",note:"Cancellation declined"});
      notify(s,"Cancellation declined for "+o.id,o.id);audit(s,"Declined cancellation for "+o.id);
    } else if(action==="profile"){
      s.institution.contact=str(input.contact??"","contact",200,true);
      s.institution.phone=str(input.phone??"","phone",20,true);
      s.institution.address=str(input.address,"address",400);
    } else if(action==="preferences"){
      const defaultSlot=str(input.defaultSlot,"default slot");
      if(!configuredSlots(s).includes(defaultSlot))throw new Fault("Invalid delivery slot.");
      s.preferences={inApp:input.inApp===true,defaultSlot};
    } else if(action==="slotSettings"){
      adminOnly(session);
      if(!Array.isArray(input.slots)||!input.slots.length||input.slots.length>12)throw new Fault("Enter at least one delivery slot.");
      const values=input.slots.map(v=>str(v,"delivery slot",11));
      if(values.some(v=>!/^([01]\d|2[0-3]):[0-5]\d–([01]\d|2[0-3]):[0-5]\d$/.test(v)||v.slice(0,5)>=v.slice(6))||new Set(values).size!==values.length)throw new Fault("Use unique windows such as 06:00–09:00.");
      s.deliverySlots=values;s.slotCapacity=integer(input.capacity,"slot capacity",1,10000);
      if(s.preferences&&!values.includes(s.preferences.defaultSlot))s.preferences.defaultSlot=values[0];
      audit(s,"Updated delivery slots");
    } else if(action==="qualitySettings"){
      adminOnly(session);
      if(!Array.isArray(input.weights)||input.weights.length!==6)throw new Fault("Enter six quality weights.");
      const weights=input.weights.map(w=>integer(w,"quality weight",1,10));
      const gradeA=input.gradeA,gradeB=input.gradeB;
      if(typeof gradeA!=="number"||typeof gradeB!=="number"||!Number.isFinite(gradeA)||!Number.isFinite(gradeB)||gradeB<1||gradeA>5||gradeA<=gradeB)throw new Fault("Enter valid grade thresholds.");
      s.qualitySettings={weights,gradeA,gradeB};audit(s,"Updated quality scoring");
    } else if(action==="listSave"){
      const name=str(input.name,"list name",80);
      const raw=input.items;
      if(!Array.isArray(raw)||!raw.length||raw.length>100) throw new Fault("Add at least one list item.");
      const seen=new Set<string>();
      const items=raw.map((i:Record<string,unknown>)=>{const p=product(s,i.productId),quantity=integer(i.quantity,"quantity",1);const e=quantityError(p,quantity);if(e)throw new Fault(e);if(seen.has(p.id))throw new Fault("Duplicate list item.");seen.add(p.id);return {productId:p.id,quantity};});
      const existing=s.lists.find(l=>l.id===input.id);
      if(existing){existing.name=name;existing.items=items;} else s.lists.push({id:randomUUID(),name,items});
    } else if(action==="listDelete"){
      s.lists=s.lists.filter(l=>l.id!==input.id);
    } else if(action==="listCart"){
      const list=s.lists.find(l=>l.id===input.id);if(!list)throw new Fault("List not found.");
      const next=list.items.map(i=>{const p=product(s,i.productId);const e=quantityError(p,i.quantity);if(e)throw new Fault(e);return {...i,price:unitPrice(p,i.quantity)};});
      if(s.cart.length && input.replace!==true)throw new Fault("Confirm replacing the current cart.",409);
      s.cart=next;
    } else if(action==="readNotices"){
      s.notifications.forEach(n=>n.read=true);
    } else if(action==="support"){
      const message=str(input.message,"support message",2000);
      const orderId=typeof input.orderId==="string"?input.orderId:undefined;
      if(orderId&&!s.orders.some(o=>o.id===orderId))throw new Fault("Order not found.");
      s.tickets.push({id:randomUUID(),message,at:now(),orderId});notify(s,"Your demo support request was recorded.",orderId);
    } else if(action==="resolveTicket"){
      adminOnly(session);const ticket=s.tickets.find(t=>t.id===input.id);
      if(!ticket)throw new Fault("Support request not found.");
      ticket.resolved=true;notify(s,"Your demo support request was resolved.",ticket.orderId);audit(s,"Resolved support request "+ticket.id);
    } else if(action==="productSave"){
      adminOnly(session);
      const raw=input.product as Record<string,unknown>;if(!raw||typeof raw!=="object")throw new Fault("Invalid product.");
      const existing=s.products.find(p=>p.id===raw.id);
      const category=str(raw.category,"category") as Category;if(!categories.includes(category))throw new Fault("Invalid category.");
      const price=integer(raw.price,"price",1), moq=integer(raw.moq,"minimum order",1), step=integer(raw.step,"increment",1);
      const tiers=Array.isArray(raw.tiers)?raw.tiers.map((t:Record<string,unknown>)=>({min:integer(t.min,"tier minimum",moq),price:integer(t.price,"tier price",1,price)})):[];
      if(new Set(tiers.map(t=>t.min)).size!==tiers.length)throw new Fault("Tier thresholds must be unique.");
      const image=str(raw.image,"image",3000000);
      if(!validImage(image))throw new Fault("Use a catalogue illustration or a PNG, JPEG or WebP image under 2 MB.");
      const deliveryFrom=typeof raw.deliveryFrom==="string"?raw.deliveryFrom:"",deliveryUntil=typeof raw.deliveryUntil==="string"?raw.deliveryUntil:"";
      for(const date of [deliveryFrom,deliveryUntil])if(date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||localDate(new Date(date+"T12:00:00"))!==date))throw new Fault("Invalid delivery eligibility date.");
      if(deliveryFrom&&deliveryUntil&&deliveryFrom>deliveryUntil)throw new Fault("Delivery dates are reversed.");
      const p:Product={id:existing?.id??randomUUID(),name:str(raw.name,"product name"),category,image,description:str(raw.description??"","description",1000,true),
        aliases:[],price,tiers,moq,step,stock:existing?.stock??0,reserved:existing?.reserved??0,incoming:existing?.incoming??0,
        available:raw.available===true,createdAt:existing?.createdAt??now(),supplierId:typeof raw.supplierId==="string"?raw.supplierId:undefined,deliveryFrom,deliveryUntil};
      if(existing){
        p.aliases=existing.aliases;p.grade=existing.grade;p.priceHistory=existing.priceHistory??[{price:existing.price,at:existing.createdAt}];
        if(existing.price!==price){p.priceHistory=[...p.priceHistory,{price,at:now()}];notify(s,p.name+" price changed.");}
        if(existing.available!==p.available)notify(s,p.name+(p.available?" is available again.":" is unavailable."));
        s.products=s.products.map(x=>x.id===p.id?p:x);
      }else {p.priceHistory=[{price,at:now()}];s.products.push(p);}
      audit(s,"Saved product "+p.name);
    } else if(action==="stock"){
      adminOnly(session);const p=product(s,input.productId), stock=integer(input.stock,"stock",p.reserved);
      const reason=str(input.reason,"adjustment reason",300);const delta=stock-p.stock;p.stock=stock;
      p.incoming=integer(input.incoming??p.incoming,"incoming stock");
      s.movements.unshift({id:randomUUID(),productId:p.id,at:now(),delta,reason});audit(s,"Adjusted stock for "+p.name);
      if(p.stock-p.reserved<50&&p.stock-p.reserved-delta>=50)notify(s,p.name+" stock is limited.");
    } else if(action==="supplier"){
      adminOnly(session);
      const name=str(input.name,"supplier name"), contact=str(input.contact,"supplier contact"), location=str(input.location,"farm location");
      const existing=s.suppliers.find(x=>x.id===input.id);
      const ids=Array.isArray(input.products)?input.products.map(id=>product(s,id).id):[];
      const verified=input.verified===true;
      const verificationNote=verified?str(input.verificationNote,"verification record",500):undefined;
      const supplier={id:existing?.id??randomUUID(),name,contact,location,verified,verificationNote,products:ids};
      s.suppliers=[...s.suppliers.filter(x=>x.id!==supplier.id),supplier];audit(s,"Saved supplier "+name);
    } else if(action==="inspect"){
      adminOnly(session);const p=product(s,input.productId);
      if(!Array.isArray(input.scores)||input.scores.length!==6)throw new Fault("Record all six quality parameters.");
      const scores=input.scores.map(v=>integer(v,"quality score",1,5));
      const orderId=typeof input.orderId==="string"&&input.orderId?input.orderId:undefined;
      if(orderId&&!s.orders.some(o=>o.id===orderId&&o.items.some(i=>i.productId===p.id)))throw new Fault("Product is not in this order.");
      s.inspections.unshift({id:randomUUID(),productId:p.id,orderId,at:now(),scores,note:str(input.note??"","inspection note",500,true)});
      const settings=s.qualitySettings??{weights:[1,1,1,1,1,1],gradeA:4.5,gradeB:3};
      const score=scores.reduce((a,b,i)=>a+b*settings.weights[i],0)/settings.weights.reduce((a,b)=>a+b,0);
      p.grade=(score>=settings.gradeA?"A":score>=settings.gradeB?"B":"C")+" · "+score.toFixed(1)+"/5";audit(s,"Inspected "+p.name);
    } else if(action==="transition"){
      adminOnly(session);const o=s.orders.find(o=>o.id===input.id);if(!o)throw new Fault("Order not found.");
      const status=input.status as Order["status"];
      if(!canTransition(o.status,status))throw new Fault("This order transition is not allowed.");
      const note=str(input.note??"","update details",500,true);
      if(status==="Quality checked" && o.items.some(i=>!s.inspections.some(x=>x.orderId===o.id&&x.productId===i.productId)))throw new Fault("Record an order-linked inspection for every product first.");
      if(status==="Dispatched" && !note)throw new Fault("Enter dispatch details.");
      if(status==="Delivered" && !note)throw new Fault("Enter the receiver name to record delivery.");
      let recorded=status;
      if(status==="Delivered"){
        const raw=input.received as Record<string,unknown>;
        if(!raw||typeof raw!=="object")throw new Fault("Record received quantities.");
        const received:Record<string,number>={};
        for(const i of o.items)received[i.productId]=integer(raw[i.productId],"received quantity",0,i.quantity);
        o.received=received;o.receiver=note;
        o.fulfilledTotal=o.items.reduce((sum,i)=>sum+i.price*received[i.productId],0);
        if(o.items.some(i=>received[i.productId]!==i.quantity))recorded="Partially fulfilled";
      }
      if(status==="Cancelled")for(const i of o.items){const p=product(s,i.productId);p.stock+=i.quantity;s.movements.unshift({id:randomUUID(),productId:p.id,at:now(),delta:i.quantity,reason:"Cancelled "+o.id});}
      o.status=recorded;o.events.push({status:recorded,at:now(),actor:"Demo administrator",note});
      notify(s,o.id+" · "+recorded,o.id);audit(s,o.id+" → "+recorded);
    } else if(action==="collect"){
      adminOnly(session);const o=s.orders.find(o=>o.id===input.id);if(!o||!["Delivered","Partially fulfilled"].includes(o.status)||o.payment!=="COD Pending")throw new Fault("Payment cannot be collected yet.");
      o.payment="COD Collected";notify(s,"COD collected for "+o.id,o.id);audit(s,"Collected COD for "+o.id);
    } else throw new Fault("Unknown action.");
    d.prepare("UPDATE workspaces SET state=? WHERE id=?").run(JSON.stringify(s),session.id);
    d.exec("COMMIT");
    return {workspace:view(s,!!session.admin,session),orderId};
  } catch(e){d.exec("ROLLBACK");throw e;}
}
