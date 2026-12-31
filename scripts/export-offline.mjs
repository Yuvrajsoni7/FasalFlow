import { readFileSync, writeFileSync } from "node:fs";
const read=p=>readFileSync(p);
const uri=(p,mime)=>"data:"+mime+";base64,"+read(p).toString("base64");
const seed=read("lib/seed.ts").toString();
const rows=JSON.parse(seed.match(/const rows:.*? = (\[[\s\S]*?\n  \]);/)[1]);
const products=rows.map(([name,category,price,stock,moq,aliases])=>{
  const id=name.toLowerCase().replace(/ /g,"-");
  const image=name.toLowerCase().replace("green chilli","chilli").replace("green beans","beans");
  return {id,name,category,price,stock,moq,aliases,art:uri("public/pixel/"+image+".png","image/png")};
});
const template=read("scripts/offline-template.html").toString();
const html=template.replace("__FONT__",uri("public/pixel/fasal-pixel.ttf","font/ttf"))
  .replaceAll("__FIELD__",uri("public/pixel/field.svg","image/svg+xml"))
  .replace("__PRODUCTS__",JSON.stringify(products).replace(/</g,"\\u003c"));
writeFileSync("FasalFlow-Offline-Demo.html",html);
const photos=products.map(p=>{
  const image=p.name.toLowerCase().replace("green chilli","chilli").replace("green beans","beans");
  return {...p,art:uri("public/produce/"+image+".jpg","image/jpeg")};
});
const classic=template
  .replace(/@font-face\{[^\n]*\}\n/,"")
  .replace("</style>",read("scripts/offline-classic.css").toString()+"\n</style>")
  .replaceAll("__FIELD__",uri("public/illustrations/landscape.svg","image/svg+xml"))
  .replaceAll("__CLASSIC_FIELD__",uri("public/illustrations/landscape.svg","image/svg+xml"))
  .replace("__PRODUCTS__",JSON.stringify(photos).replace(/</g,"\\u003c"))
  .replaceAll("FasalFlow · Pixel Demo","FasalFlow · Classic Demo")
  .replaceAll("fasalflow-offline-v1","fasalflow-classic-v1")
  .replaceAll("Pixel illustration of","Produce photo of")
  .replaceAll("● ● ● SYSTEM ONLINE","THE FASALFLOW EXPERIENCE")
  .replace("FIELD STUDY / 01 · FARM-TO-INSTITUTION","FARM-TO-INSTITUTION")
  .replace("◈ FasalFlow<small>PROCUREMENT</small>",'<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#173e2d" d="M7 32C13 15 26 8 42 6c-1 17-10 30-26 32L7 32Z"/><path d="M5 43C16 28 27 20 40 8" stroke="#d6e99a" stroke-width="2.5" fill="none"/></svg><span>FasalFlow<small>PROCUREMENT</small></span>');
writeFileSync("FasalFlow-Classic-Demo.html",classic);
console.log("Created FasalFlow-Offline-Demo.html and FasalFlow-Classic-Demo.html");
