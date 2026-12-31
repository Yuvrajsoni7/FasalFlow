import { categories, stages, type Product, type Workspace } from "./domain";

export function seedWorkspace(): Workspace {
  const rows: [string, string, number, number, number, string[]][] = [
    ["Tomato","Everyday vegetables",3200,420,10,["tamatar"]],
    ["Onion","Everyday vegetables",3600,680,10,["pyaaz","vengayam"]],
    ["Potato","Root vegetables",2800,850,10,["aloo","urulai"]],
    ["Carrot","Root vegetables",4400,320,10,["gajar"]],
    ["Spinach","Leafy greens",3800,90,5,["palak","keerai"]],
    ["Cabbage","Seasonal vegetables",2600,240,10,[]],
    ["Cauliflower","Seasonal vegetables",4200,180,10,[]],
    ["Green beans","Seasonal vegetables",5800,120,5,["beans"]],
    ["Green chilli","Everyday vegetables",6400,75,5,["mirchi"]],
    ["Brinjal","Everyday vegetables",3400,220,10,["eggplant","baingan"]],
    ["Cucumber","Everyday vegetables",3000,160,10,["kheera"]],
    ["Beetroot","Root vegetables",3600,140,10,[]],
    ["Coriander","Leafy greens",5200,55,5,["dhania","kothamalli"]],
    ["Banana","Fruits",4800,310,10,["kela"]],
    ["Apple","Fruits",11800,120,10,[]],
    ["Orange","Fruits",6800,200,10,[]],
    ["Papaya","Fruits",4600,160,10,[]],
    ["Watermelon","Fruits",3200,220,10,[]]
  ];
  const now = new Date().toISOString();
  const products: Product[] = rows.map(([name, category, price, stock, moq, aliases]) => ({
    id: name.toLowerCase().replace(/ /g,"-"), name, category: category as typeof categories[number],
    image: name.toLowerCase().replace("green chilli","chilli").replace("green beans","beans") + ".svg",
    description: "Fresh " + name.toLowerCase() + " for institutional kitchens. Illustrative catalogue entry for the FasalFlow demo.",
    aliases, price, tiers: [{min:50,price:price-200},{min:100,price:price-400}],
    moq, step: 1, stock, reserved: 0, incoming: 0, available: true, createdAt: now
  }));
  const past = new Date(Date.now()-3*86400000);
  const items = products.slice(0,3).map(p=>({productId:p.id,name:p.name,quantity:25,price:p.price,image:p.image}));
  const order = {
    id:"FF-DEMO-1001", createdAt:past.toISOString(), institution:"VIT Vellore", contact:"Procurement desk",
    phone:"", address:"VIT Vellore, Tamil Nadu", date:past.toISOString().slice(0,10), slot:"06:00–09:00",
    notes:"Illustrative previous order", payment:"COD Collected" as const, items,
    total:items.reduce((s,i)=>s+i.quantity*i.price,0), status:"Delivered" as const,
    events:stages.map((status,i)=>({status,at:new Date(past.getTime()+i*3600000).toISOString(),actor:"Demo operations"})),
    receiver:"Demo receiving desk"
  };
  return { products, cart:[], orders:[order],
    institution:{name:"VIT Vellore",contact:"",phone:"",address:"VIT Vellore, Tamil Nadu",approved:true},
    lists:[], suppliers:[], inspections:[], movements:[],
    notifications:[{id:"welcome",at:now,text:"Your demo workspace is ready.",read:false}], admin:false,demo:true };
}
