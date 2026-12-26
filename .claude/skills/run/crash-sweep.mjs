// Opens every app as corey on a phone-sized screen and lists the ones that crash, answer an error, scroll sideways or draw almost
// nothing. Read each line: a 403 or 404 can be the app being right. Run it after touching anything shared. Needs up.sh; run it
// twice on a cold start, because Vite reloads pages while it warms up.   node .claude/skills/run/crash-sweep.mjs [tab…]
import pw from "/opt/node22/lib/node_modules/playwright/index.js"; import fs from "fs";
import { fileURLToPath } from "url";
const B="http://localhost:5174", src=fs.readFileSync(fileURLToPath(new URL("../../../src/App.jsx", import.meta.url)),"utf8");
const keys=[...src.matchAll(/^\s*\{ key: "(\w+)", label:/gm)].map(m=>m[1]).filter(k=>k!=="toolz"&&(!process.argv[2]||process.argv.slice(2).includes(k)));
const slug=k=>({}[k]||(k.endsWith("z")?k.slice(0,-1):k));
const b=await pw.chromium.launch(); const c=await b.newContext({viewport:{width:412,height:860},isMobile:true,hasTouch:true}); const p0=await c.newPage();
await p0.goto(B+"/login"); await p0.locator("input:not([type=password]):not([readonly])").first().fill("corey"); await p0.locator("input[type=password]").first().fill("pw12345!"); await p0.keyboard.press("Enter"); await p0.waitForTimeout(4000); await p0.close();
const out=[]; let i=0; async function w(){ const p=await c.newPage(); let ev=[]; p.on("pageerror",e=>ev.push("ERR "+e.message.slice(0,140))); p.on("response",r=>{ if(r.status()>=400&&r.url().includes("/api/")) ev.push(r.status()+" "+r.url().replace(B,"").slice(0,90)); });
 while(i<keys.length){ const k=keys[i++]; ev=[]; try{ await p.goto(`${B}/${slug(k)}`,{waitUntil:"domcontentloaded",timeout:20000}); await p.waitForTimeout(2600); const r=await p.evaluate(()=>({t:(document.querySelector("main")||document.body).innerText.replace(/\s+/g," "),w:document.documentElement.scrollWidth-screen.width,path:location.pathname})); const bad=/something went wrong|couldn't load|didn't load|try again/i.exec(r.t); if(ev.length||r.w>0||bad||r.t.length<260||r.path!=="/"+slug(k)) out.push([k,r.path,"len "+r.t.length,r.w>0?"WIDE "+r.w:"",bad?bad[0]:"",...new Set(ev)].filter(Boolean).join(" | ")); }catch(e){ out.push(k+" FAIL "+e.message.slice(0,100)); } } }
await Promise.all([w(),w(),w(),w(),w()]); console.log(keys.length,"apps\n"+out.sort().join("\n")); await b.close();
