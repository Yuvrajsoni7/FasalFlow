export const categories = ["Everyday vegetables", "Root vegetables", "Leafy greens", "Seasonal vegetables", "Fruits"] as const;
export type Category = typeof categories[number];
export type Tier = { min: number; price: number };
export type Product = {
  id: string; name: string; category: Category; image: string; description: string;
  aliases: string[]; price: number; tiers: Tier[]; moq: number; step: number;
  stock: number; reserved: number; incoming: number; available: boolean;
  supplierId?: string; supplierName?: string; grade?: string; createdAt: string;
  deliveryFrom?: string; deliveryUntil?: string;
  priceHistory?: {price:number;at:string}[];
};
export type CartItem = { productId: string; quantity: number; price: number };
export type OrderItem = { productId: string; name: string; quantity: number; price: number; image: string };
export const stages = ["Order placed", "Order confirmed", "Being prepared", "Quality checked", "Dispatched", "Out for delivery", "Delivered"] as const;
export type Stage = typeof stages[number];
export type OrderStatus = Stage | "Cancelled" | "Cancellation requested" | "Partially fulfilled" | "Delivery failed" | "Returned" | "Disputed";
export type OrderEvent = { status: OrderStatus; at: string; actor: string; note?: string };
export type Order = {
  id: string; createdAt: string; institution: string; contact: string; phone: string;
  address: string; date: string; slot: string; notes: string; payment: "COD Pending" | "COD Collected";
  items: OrderItem[]; total: number; status: OrderStatus; events: OrderEvent[]; receiver?: string;
  previousStatus?: Stage; received?: Record<string,number>; fulfilledTotal?:number;
};
export type Institution = { name: string; contact: string; phone: string; address: string; approved: boolean };
export type SavedList = { id: string; name: string; items: { productId: string; quantity: number }[] };
export type Supplier = { id: string; name: string; contact: string; location: string; verified: boolean; products: string[]; verificationNote?:string };
export type Inspection = { id: string; productId: string; orderId?: string; at: string; scores: number[]; note: string };
export type Movement = { id: string; productId: string; at: string; delta: number; reason: string };
export type Notice = { id: string; at: string; text: string; read: boolean; orderId?: string };
export type SupportTicket = { id:string; message:string; at:string; orderId?:string; resolved?:boolean };
export type Workspace = {
  products: Product[]; cart: CartItem[]; orders: Order[]; institution: Institution;
  lists: SavedList[]; suppliers: Supplier[]; inspections: Inspection[]; movements: Movement[];
  notifications: Notice[]; admin: boolean; demo: true;
  preferences?: { inApp: boolean; defaultSlot: string };
  deliverySlots?: string[]; slotCapacity?: number;
  qualitySettings?: {weights:number[]; gradeA:number; gradeB:number};
  workspaces?: {id:string;name:string}[]; workspaceId?:string;
  tickets?: SupportTicket[];
  audit?: { at: string; action: string }[];
};
export const money = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100);
export const freeStock = (p: Product) => Math.max(0, p.stock - p.reserved);
export function unitPrice(p: Product, quantity: number): number {
  return [...p.tiers].sort((a,b) => b.min - a.min).find(t => quantity >= t.min)?.price ?? p.price;
}
export function quantityError(p: Product, q: number): string | null {
  if (!p.available) return p.name + " is unavailable.";
  if (!Number.isSafeInteger(q) || q < p.moq || (q - p.moq) % p.step !== 0) return "Enter at least " + p.moq + " kg in " + p.step + " kg increments.";
  if (q > freeStock(p)) return "Only " + freeStock(p) + " kg of " + p.name + " is available.";
  return null;
}
export function matches(p: Product, query: string): boolean {
  const haystack = [p.name, p.category, ...p.aliases].join(" ").toLowerCase();
  return query.trim().toLowerCase().split(/\s+/).every(word => haystack.includes(word));
}
export function canTransition(from: Order["status"], to: Order["status"]): boolean {
  if(from==="Cancellation requested")return to==="Cancelled";
  if(from==="Delivery failed")return to==="Out for delivery"||to==="Returned";
  if(from==="Dispatched"||from==="Out for delivery")if(to==="Delivery failed")return true;
  if(from==="Delivered"||from==="Partially fulfilled")return to==="Disputed"||to==="Returned";
  if (to === "Cancelled") return stages.indexOf(from as Stage) >= 0 && stages.indexOf(from as Stage) < 4;
  return stages.indexOf(from as Stage) >= 0 && stages.indexOf(to as Stage) === stages.indexOf(from as Stage) + 1;
}
export const slots = ["06:00–09:00", "09:00–12:00", "14:00–17:00"];
export function localDate(d = new Date()): string {
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
}
