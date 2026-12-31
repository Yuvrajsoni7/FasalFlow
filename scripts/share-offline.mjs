import { createServer } from "node:http";
import { readFileSync } from "node:fs";
const classic=process.argv.includes("--classic");
const port=classic?3011:3010;
const html=readFileSync(new URL(classic?"../FasalFlow-Classic-Demo.html":"../FasalFlow-Offline-Demo.html",import.meta.url));
const server=createServer((req,res)=>{
  const path=new URL(req.url||"/","http://localhost").pathname;
  if(path!=="/"||!["GET","HEAD"].includes(req.method||"")){
    res.writeHead(404);res.end("Not found");return;
  }
  res.writeHead(200,{
    "Content-Type":"text/html; charset=utf-8",
    "Content-Length":html.length,
    "Cache-Control":"no-store",
    "X-Content-Type-Options":"nosniff",
    "Content-Security-Policy":"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
  });
  res.end(req.method==="HEAD"?undefined:html);
});
server.listen(port,"127.0.0.1",()=>console.log("Standalone demo listening on http://127.0.0.1:"+port));
