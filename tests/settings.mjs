import assert from "node:assert/strict";
import {connect,field,display,rows,assign,fileIndex} from "../tweaks-for-ardia/model.js";
import {readFileSync} from "node:fs";
const manifest=JSON.parse(readFileSync(new URL("../tweaks-for-ardia/plugin.json",import.meta.url)));
assert.equal(manifest.contributes.slots.length,1);
assert.equal(manifest.contributes.slots[0].key,"tweaks-for-ardia/settings");
assert.equal(manifest.contributes.slots[0].slot,"page.root");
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
assert.equal(rows.length,26);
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
assert.equal(Object.keys(files).filter(k=>k.endsWith(".bak")).length,2);
for(const [k] of rows)s.change(k,field(s.initial,k));
await s.flush();
for(const [k] of rows)assert.equal(field(s.data,k),field(s.initial,k));
const old=await open();files[theme]+=" ";
old.change("type.family","Test");await old.flush();
assert(old.failed);assert.equal(JSON.parse(files[theme]).type.family,"Inter");
const blocked=await open();fs.rename=async()=>{throw Error("blocked")};
blocked.change("settings.sidebarTextSize",17);await blocked.flush();
assert(blocked.failed);assert.equal(JSON.parse(files[cfg]).settings.sidebarTextSize,12);
console.log("26 controls, reset, backups, external changes, failed write and route passed.");
