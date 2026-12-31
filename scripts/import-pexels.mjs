// Source photographs selected from Pexels. License https://www.pexels.com/license/
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import sharp from "sharp";
const photos={
  tomato:[38444066,"fresh-red-tomatoes-on-white-background"], onion:[7890164,"a-red-onion-over-a-white-surface"],
  potato:[4110456,"top-photo-of-potatoes"], carrot:[6740693,"bunch-of-carrots-on-white-table"],
  spinach:[13376463,"fresh-spinach-in-white-strainer-and-glass-bowl"],
  cabbage:[13782643,"whole-cabbage-on-a-white-surface"],
  cauliflower:[7629862,"studio-shoot-with-cauliflower-on-white-background"],
  beans:[5179808,"green-beans-on-white-table"], chilli:[5501514,"green-chili-peppers-and-leaves"],
  brinjal:[6576750,"eggplant-on-white-surface"], cucumber:[4203056,"green-cucumber-on-white-surface"],
  beetroot:[5758605,"close-up-shot-of-beetroots-on-white-surface"],
  coriander:[3866618,"green-coriander-leaves"],
  banana:[4114144,"ripe-bananas-on-white-background"], apple:[7399832,"a-red-apple-over-a-white-surface"],
  orange:[15047189,"orange-on-white-background"], papaya:[4113833,"fresh-ripe-papaya-on-white-table"],
  watermelon:[25482631,"watermelon-on-white-background"]
};
mkdirSync("public/produce",{recursive:true});
const credits=existsSync("public/produce/credits.json")?JSON.parse(readFileSync("public/produce/credits.json","utf8")):{};
for(const [slug,[id,source]] of Object.entries(photos)){
  if(!process.argv.includes("--reprocess")&&credits[slug]?.source.endsWith("-"+id+"/"))continue;
  try{
    const url="https://images.pexels.com/photos/"+id+"/pexels-photo-"+id+".jpeg?auto=compress&cs=tinysrgb&w=1000";
    const raw=execFileSync("curl.exe",["--fail","--silent","--show-error","--location","--max-time","40",url],{maxBuffer:12*1024*1024});
    await sharp(raw).rotate().resize(900,650,{fit:"cover",position:sharp.strategy.attention}).jpeg({quality:86,mozjpeg:true}).toFile("public/produce/"+slug+".jpg");
    credits[slug]={title:source,source:"https://www.pexels.com/photo/"+source+"-"+id+"/",license:"Pexels License",licenseUrl:"https://www.pexels.com/license/"};
    writeFileSync("public/produce/credits.json",JSON.stringify(credits,null,2)+"\n");
    console.log(slug,"saved");
  }catch(e){console.warn(slug,String(e).slice(0,150));}
}
writeFileSync("public/produce/credits.json",JSON.stringify(credits,null,2)+"\n");
