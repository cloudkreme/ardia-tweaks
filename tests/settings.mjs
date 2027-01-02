import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../tweaks-for-ardia/settings.js",import.meta.url),"utf8");
const model=source.slice(source.indexOf("// A reset"),source.indexOf("const backup="));
const {connect,field,display,rows,assign,fileIndex}=await import("data:text/javascript;base64,"+Buffer.from(model).toString("base64"));
const manifest=JSON.parse(readFileSync(new URL("../tweaks-for-ardia/plugin.json",import.meta.url)));
assert.equal(manifest.contributes.slots.length,1);
assert.equal(manifest.contributes.slots[0].key,"appearance");
assert.equal(manifest.contributes.slots[0].slot,"settings.section");
const cfg="dir/config.json",theme="dir/themes/graphite-night.json";
const files={[cfg]:JSON.stringify({theme:"graphite-night",settings:{sidebarTextSize:12,compactToolbar:true}}),
 [theme]:JSON.stringify({dark:{card:"#111117"},layout:{hide:["sidebarButton"]},type:{family:"Inter"}})};
const original={...files};
const fs={paths:()=>({configDir:"dir"}),readText:async k=>files[k],
 writeText:async(k,x)=>{files[k]=x},rename:async(a,b)=>{files[b]=files[a];delete files[a]}};
let msg;
const open=()=>connect(fs,m=>{msg=m});
const s=await open();
assert.deepEqual(original,files);
assert.equal(rows.length,27);
for(const key of ["settings.sidebarTextSize","metrics.radius.row","hide.profile"])assert(!rows.some(r=>r[0]===key));
for(const spec of rows){
 const [k,,,kind]=spec;
 const v=!kind?false:kind==="font"?"Test":kind==="color"?"#AABBCCDD":kind[1];
 const raw=k==="type.scale"?v/100:v;
 s.change(k,raw);assert.equal(display(s.data,spec),v);
}
await s.flush();
assert.equal(msg,"");
for(const [k] of rows)assert.equal(field([JSON.parse(files[cfg]),JSON.parse(files[theme])],k),field(s.data,k));
assert.equal(JSON.parse(files[cfg]).settings.compactToolbar,true);
assert(JSON.parse(files[theme]).layout.hide.includes("sidebarButton"));
assert.equal(Object.keys(files).filter(k=>k.endsWith(".bak")).length,1);
for(const [k] of rows)s.change(k,field(s.initial,k));
await s.flush();
for(const [k] of rows)assert.equal(field(s.data,k),field(s.initial,k));
const old=await open();files[theme]+=" ";
old.change("type.family","Test");await old.flush();
assert(old.failed);assert.equal(JSON.parse(files[theme]).type.family,"Inter");
const blocked=await open();fs.rename=async()=>{throw Error("blocked")};
blocked.change("settings.sidebarTextSize",17);await blocked.flush();
assert(blocked.failed);assert.equal(JSON.parse(files[cfg]).settings.sidebarTextSize,12);
console.log("27 controls, reset, backups, external changes, failed write and route passed.");

const io={...fs,paths:()=>({configDir:"dir",pluginDir:"plugin"}),exists:async p=>p in files,remove:async p=>delete files[p],rename:async(a,b)=>{files[b]=files[a];delete files[a]}};
files[cfg]=original[cfg];files[theme]=original[theme];
const fresh=await connect(io,()=>{});
const profiles=[{id:"one",color:"blue",theme:{stops:[{color:{r:0.2,g:0.4,b:.8}}]}},{id:"two",color:"green",theme:null}];
const before=JSON.stringify(profiles);
async function call(method,p){
 if(method==="profiles.list")return profiles;
 assert.equal(method,"profiles.setLook");
 const row=profiles.find(a=>a.id===p.profile);
 row.theme=p.theme;return row;
}
const toggle=Function("fs","call","field",source.slice(source.indexOf("const backup="),source.indexOf("const box="))+";return setGraphite")(io,call,field);
await toggle(fresh,false,0);
assert(profiles.every(p=>p.theme.stops[0].color.b<0.1));
assert.equal(JSON.parse(files[theme]).layout.spaceTint,"full");
await toggle(fresh,false,25);
assert(profiles[0].theme.stops[0].color.b>0.2 && profiles[0].theme.stops[0].color.b<0.3);
assert(profiles[1].theme.stops[0].color.g>0.18 && profiles[1].theme.stops[0].color.g<0.25);
profiles.push({id:"three",color:"orange",theme:null});
await toggle(fresh,false,25);
assert(profiles[2].theme.stops[0].color.r>0.2 && profiles[2].theme.stops[0].color.r<0.3);
await toggle(fresh,true);
assert.equal(JSON.stringify(profiles.slice(0,2)),before);
assert.equal(profiles[2].theme,null);
assert.equal(JSON.parse(files[theme]).layout.spaceTint,undefined);
const loader=readFileSync(new URL("../tweaks-for-ardia/updates.js",import.meta.url),"utf8");
const run=Function("fs","request",loader.slice(loader.indexOf("const api="),loader.lastIndexOf("\ncheck();"))+";return check");
files["plugin/plugin.json"]=JSON.stringify(manifest);
files["plugin/settings.js"]=source;
files["plugin/updates.js"]=loader;
let restricted=true;
async function request(url){
 const future=structuredClone(manifest);future.version="1.3.4";
 if(restricted)future.capabilities.process=true;
 const body=url.endsWith("/latest")?'{"tag_name":"v1.3.4"}':url.includes("/commits/")?JSON.stringify({sha:"a".repeat(40)}):url.includes("plugin.json")?JSON.stringify(future):url.includes("updates.js")?loader:source.replace("1.3.3","1.3.4");
 return {status:200,body};
}
const check=run(io,request);
await check();assert.equal(files["plugin/settings.js"],source);
restricted=false;delete files["last-update-check.txt"];
await check();assert(files["plugin/settings.js"].startsWith("// Tweaks for Ardia 1.3.4"));
assert.equal(files["previous-settings.bak"],source);
console.log("Mocked profile restore, permission guard and automatic update passed.");
