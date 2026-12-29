const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
import { readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import assert from "node:assert/strict";
const dist=path.resolve("dist");
const sitemap=await readFile(path.join(dist,"sitemap.xml"),"utf8");
const paths=[...new Set([...sitemap.matchAll(/<loc>https:\/\/alsamatourscr\.com([^<]*)<\/loc>/g)].map(m=>m[1]||"/"))];
assert(paths.length>=114,"Sitemap unexpectedly small");
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css",".json":"application/json",".svg":"image/svg+xml",".webp":"image/webp",".png":"image/png",".jpg":"image/jpeg",".woff2":"font/woff2"};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,"http://localhost");
  const p=decodeURIComponent(url.pathname);
  const file=path.resolve(dist,"."+p+(p.endsWith("/")?"index.html":""));
  if(!file.startsWith(dist+path.sep)){res.writeHead(403);res.end();return}
  const data=await readFile(file);
  res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream"});
  res.end(data);
 }catch{res.writeHead(404);res.end()}
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const origin="http://127.0.0.1:"+server.address().port;
let browser;
const failed=[];
try{
 browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 let next=0;
 async function worker(){
  while(next<paths.length){
   const pathname=paths[next++];
   const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:"reduce"});
   const page=await ctx.newPage();
   const pageErrors=[];
   page.on("pageerror", error => pageErrors.push(error.message));
   try{
    // No external service calls or POSTs from the build. The normal fallback
    // catalog is rendered, explicitly as estimates, and live rates load on visit.
    await page.route("**/*",r=>r.request().method()==="GET"&&r.request().url().startsWith(origin+"/")?r.continue():r.abort());
    const result=await page.goto(origin+pathname,{waitUntil:"domcontentloaded",timeout:45000});
    assert(result?.ok(),"Missing static entry point");
    await page.waitForFunction(()=>document.querySelector("#root main h1")&&document.querySelector("#alsama-local-business-schema")&&document.querySelector('[data-price-status="unavailable"]'),{},{timeout:30000});
    await page.waitForTimeout(350);
    const expected="https://alsamatourscr.com"+pathname;
    const snapshot=await page.evaluate(()=>{
     const root=document.querySelector("#root");
     const main=root.querySelector("main");
     const title=main.querySelector("h1").textContent.trim();
     // Capture the actual app content. Remove transient canvas DOM only;
     // leave the existing layout, text, links and forms intact.
     root.querySelectorAll(".maplibregl-canvas-container,.maplibregl-control-container").forEach(e=>e.remove());
     main.querySelectorAll("[style]").forEach(e=>{
      if(e.style.opacity==="0"&&e.style.transform.includes("translate")){
       e.style.removeProperty("opacity");e.style.removeProperty("transform");
      }
     });
     const status=root.querySelector("[data-price-status]");
     if(status){
      status.textContent=({en:"Displayed catalog rates are estimates until live rates load.",es:"Las tarifas del catálogo son estimadas hasta cargar las tarifas en línea.",fr:"Les tarifs du catalogue sont estimatifs jusqu’à l’actualisation."})[document.documentElement.lang]||"Displayed rates are estimates.";
      status.setAttribute("data-price-status","static");
     }
     root.setAttribute("data-prerendered","true");
     return {html:"<!doctype html>\n"+document.documentElement.outerHTML,canonical:document.querySelector('link[rel="canonical"]').href,title,description:document.querySelector('meta[name="description"]').content,links:root.querySelectorAll("a[href]").length,text:main.textContent.trim().length,robots:document.querySelector('meta[name="robots"]').content};
    });
    assert.equal(snapshot.canonical,expected,"canonical mismatch");
    assert(snapshot.title&&snapshot.text>150&&snapshot.links>3,"Incomplete content");
    assert(!snapshot.robots.includes("noindex"),"Indexable route was marked noindex");
    assert(snapshot.description.length>20,"Missing description");
    assert(!snapshot.html.includes('href="'+origin),"Localhost leaked into link");
    const file=path.join(dist,pathname.replace(/^\/+/,""),"index.html");
    await writeFile(file,snapshot.html);
    console.log("Prerendered",pathname,snapshot.text,"characters");
   }catch(e){failed.push({pathname,error:e.message,pageErrors});console.error("FAILED",pathname,e.message,pageErrors.join(" | "))}
   finally{await ctx.close()}
  }
 }
 await Promise.all(Array.from({length:4},worker));
 assert.equal(failed.length,0,JSON.stringify(failed));
 console.log("Verified",paths.length,"indexable HTML pages.");
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve))}
