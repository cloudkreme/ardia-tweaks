import * as fs from "ardia/fs";
import {fetch as request} from "ardia/net";
import * as chrome from "ardia/chrome";
import * as tabs from "ardia/tabs";
import * as scripts from "ardia/scripts";
import {hostFromUrl,syncAllBoosts} from "./boosts-core.js";

syncAllBoosts().catch(e=>console.warn("Boosts init skipped",String(e)));

// Inject the floating draggable Site Boosts Shadow DOM card script onto all http/https pages
async function registerBoostsPageScript(){
  try{
    const dir=fs.paths().pluginDir+"/";
    const code=await fs.readText(dir+"boosts-page.js");
    try{scripts.unregisterScript("tweaks-boosts-page")}catch{}
    scripts.registerScript({
      id:"tweaks-boosts-page",
      matches:["http://*/*","https://*/*"],
      code,
      runAt:"document_idle",
      world:"ISOLATED",
      allFrames:false
    });
  }catch(e){console.warn("Could not register Boosts page script",String(e))}
}
registerBoostsPageScript();

let signalCount=0;
async function toggleBoosts(){
  try{
    const tab=await tabs.active();
    const host=hostFromUrl(tab?.url||"");
    const matches=host?["http://"+host+"/*","https://"+host+"/*"]:["http://*/*","https://*/*"];
    signalCount++;
    const css=":root { --ardia-boosts-nonce: "+Date.now()+"-"+signalCount+"; }";
    try{scripts.unregisterStyle("tweaks-boosts-signal")}catch{}
    scripts.registerStyle({
      id:"tweaks-boosts-signal",
      matches,
      css,
      allFrames:false
    });
  }catch(e){console.warn("Could not toggle Site Boosts",String(e))}
}

try{
  chrome.command.on(ev=>{
    const id=ev?.command||ev?.id||ev;
    if(id==="tweaks.boosts")toggleBoosts();
  });
}catch(e){console.warn("Boosts command hook skipped",String(e))}

const api="https://api.github.com/repos/cloudkreme/ardia-tweaks";
const day=86400000;
let busy=false;
async function get(path,raw=false){
  const response=await request(api+path,{timeoutMs:15000,headers:{
    "User-Agent":"Tweaks-for-Ardia",
    Accept:raw?"application/vnd.github.raw+json":"application/vnd.github+json"
  }});
  if(response.status!==200||!response.body)throw Error("GitHub HTTP "+response.status);
  return raw?response.body:JSON.parse(response.body);
}
function newer(next,old){
  const a=next.split(".").map(Number),b=old.split(".").map(Number);
  for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]>b[i];
  return false;
}
async function check(){
  if(busy)return;
  busy=true;
  try{
    const dir=fs.paths().pluginDir+"/",target=dir+"settings.js";
    const stamp="last-update-check.txt";
    const now=Date.now();
    if(await fs.exists(stamp)){
      const elapsed=now-Number(await fs.readText(stamp));
      if(elapsed>=0&&elapsed<day)return;
    }
    await fs.writeText(stamp,String(now),{});
    const release=await get("/releases/latest");
    const tag=release.tag_name;
    if(release.draft||release.prerelease||!/^v\d+\.\d+\.\d+$/.test(tag))return;
    const current=await fs.readText(target);
    const old=current.match(/^\/\/ Tweaks for Ardia (\d+\.\d+\.\d+)/)?.[1];
    if(!old||!newer(tag.slice(1),old))return;
    const sha=(await get("/commits/"+tag)).sha;
    if(!/^[a-f0-9]{40}$/.test(sha))throw Error("Invalid revision");
    const read=name=>get("/contents/tweaks-for-ardia/"+name+"?ref="+sha,true);
    const local=JSON.parse(await fs.readText(dir+"plugin.json"));
    const next=JSON.parse(await read("plugin.json"));
    if(next.version!==tag.slice(1))return;
    for(const key of ["id","manifest","main","capabilities","contributes"])
      if(JSON.stringify(local[key])!==JSON.stringify(next[key]))return;
    const normalize=text=>text.replace(/\r\n/g,"\n").trim();
    if(normalize(await read("updates.js"))!==normalize(await fs.readText(dir+"updates.js")))return;
    const code=await read("settings.js");
    if(!normalize(code).startsWith("// Tweaks for Ardia "+next.version+"\n")||
       !code.trim().endsWith("// End of Tweaks")||!code.includes("export default function Settings("))return;
    const temp=target+".tmp";
    await fs.writeText("previous-settings.bak",current,{});
    await fs.writeText(temp,code,{});
    if(await fs.readText(temp)!==code||await fs.readText(target)!==current)return;
    await fs.rename(temp,target);
  }catch(e){console.warn("Tweaks update skipped",String(e))}
  finally{busy=false}
}
check();
setInterval(check,day);
