// Tweaks for Ardia 1.1.0
import {jsx} from "ardia/ui";
import {Canvas,TextInput} from "ardia/widgets";
import {call} from "ardia/browser";
import * as fs from "ardia/fs";
// A reset restores the value from the beginning of this visit.
export const groups = [
  ["Size and text", "", [
    ["type.family","Interface font","Doesn’t change website fonts.","font","Inter"],
    ["type.scale","Text size","Scales text in menus, tabs and settings.",[85,130],100],
    ["settings.sidebarTextSize","Sidebar text size","",[11,20],13]
  ]],
  ["Tabs","",[
    ["metrics.rowHeight","Tab height","Applies to tabs below the pinned section.",[24,56],34],
    ["metrics.rowGap","Space between tabs","",[0,12],3]
  ]],
  ["Sidebar","",[
    ["hide.navButtons","Show Back, Forward and Reload"],
    ["hide.addressField","Show address bar","Press Ctrl+L even when hidden."],
    ["hide.pinned","Show pinned tabs"],
    ["hide.newTab","Show New Tab button","You can still open a tab with Ctrl+T."],
    ["hide.downloads","Show Downloads button"],
    ["hide.profile","Show profile switcher"]
  ]],
  ["Corners","Set a corner to 0 pt to make it square.",[
    ["row","Sidebar tabs",24,10],["pinned","Pinned tabs",24,10],["tile","App tiles",24,8],
    ["control","Buttons and fields",12,4],["toolbar","Toolbar",24,8],
    ["panel","Menus and panels",28,12],["sheet","Dialogs",32,16]
  ].map(([k,label,max,d])=>["metrics.radius."+k,label,"",[0,max],d])],
  ["Dark theme colors","Use #RRGGBB for solid colors or #RRGGBBAA to include opacity.",[
    ["panel","Panel background","#0B0B10"],["card","Card background","#111117"],
    ["popoverFill","Menu background","#111117"],["tabSelected","Selected tab","#E4E3FF18"],
    ["tabHover","Tab on hover","#E4E3FF0F"],["textPrimary","Main text","#F0EFF9"],
    ["textTab","Tab text","#E1E0EF"],["icon","Icons","#C2C1D2"]
  ].map(([k,label,d])=>["dark."+k,label,k==="panel"?"For the sidebar, see Window color.":"","color",d])]
];
export const rows=groups.flatMap(g=>g[2]);
export const fileIndex=k=>k.startsWith("settings.")?0:1;
export function field(data,k){
  const doc=data[fileIndex(k)];
  if(k.startsWith("hide."))return !(doc.layout?.hide||[]).includes(k.slice(5));
  return k.split(".").reduce((obj,key)=>obj?.[key],doc);
}
export function display(data,[k,,,opt,d]){
  const v=field(data,k);
  if(v==null)return d;
  if(k==="type.scale")return Math.round(v*100);
  if(k==="settings.sidebarTextSize")return ({default:13,large:15,larger:17})[v]??v;
  return v;
}
export const colorOK=v=>/^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(v);
export function assign(data,k,v){
  let obj=data[fileIndex(k)];
  if(k.startsWith("hide.")){
    const token=k.slice(5);
    if(!v){obj.layout??={};obj.layout.hide??=[];if(!obj.layout.hide.includes(token))obj.layout.hide.push(token)}
    else if(obj.layout?.hide) obj.layout.hide=obj.layout.hide.filter(item=>item!==token);
    return;
  }
  const parts=k.split("."),last=parts.pop();
  for(const p of parts){if(v===undefined&&!obj[p])return;obj[p]??={};obj=obj[p]}
  if(v===undefined)delete obj[last];else obj[last]=v;
}
export async function connect(fs,signal){
  const root=fs.paths().configDir;
  if(!root)throw Error("Ardia could not locate the configuration folder.");
  const files=[root+"/config.json"];
  const raw=[await fs.readText(files[0])];
  const config=JSON.parse(raw[0]);
  if(!/^[a-z0-9_-]+$/i.test(config.theme||""))throw Error("Choose a local JSON theme in Ardia first.");
  files.push(root+"/themes/"+config.theme+".json");
  raw.push(await fs.readText(files[1]));
  const initial=raw.map(x=>JSON.parse(x)),data=raw.map(x=>JSON.parse(x));
  if(!data[1]?.dark)throw Error("This theme has no dark palette. Choose a theme with dark colors.");
  const dirty=new Set(), backed=new Set();
  let timer,running=false,failed=false;
  const tag=Date.now()+"-"+Math.random().toString(36).slice(2,9);
  async function verify(i){
    if(await fs.readText(files[i])!==raw[i])throw Error("The file changed outside Tweaks. Reopen this page to load the latest version.");
  }
  async function flush(){
    if(failed)return;
    if(running){await new Promise(resolve=>setTimeout(resolve,30));return flush()}
    running=true;
    try{
      while(dirty.size){
        const i=dirty.values().next().value;
        dirty.delete(i);
        const next=JSON.stringify(data[i],null,2)+"\n";
        if(next===raw[i])continue;
        await verify(0);
        if(i)await verify(i);
        if(!backed.has(i)){
          await fs.writeText(files[i]+"."+tag+".bak",raw[i],{});
          backed.add(i);
        }
        const tmp=files[i]+"."+tag+".tmp";
        await fs.writeText(tmp,next,{});
        if(await fs.readText(tmp)!==next)throw Error("Could not verify the new settings.");
        await verify(i);
        await fs.rename(tmp,files[i]);
        raw[i]=next;
      }
      signal("");
    }catch(e){failed=true;signal("Could not save. "+String(e.message||e))}
    finally{running=false}
  }
  function change(k,v){
    if(failed||Object.is(field(data,k),v))return;
    assign(data,k,v);
    dirty.add(fileIndex(k));
    signal("Saving…");
    clearTimeout(timer);timer=setTimeout(flush,220);
  }
  return {initial,data,change,flush,get failed(){return failed}};
}


const backup="graphite-profiles.json";
const graphite={mode:"dark",angle:315,intensity:1,grain:0,texture:"grain",translucency:0,
  stops:[{x:0.5,y:0.5,color:{r:11/255,g:11/255,b:16/255,a:1}}]};
async function setGraphite(s,restore){
  const profiles=await call("profiles.list",{});
  if(!Array.isArray(profiles)||!profiles.length||profiles.some(p=>!p.id||!("theme" in p)))throw Error("Unable to read profile colors.");
  const keys=["settings.appearance","settings.spacesFollowAppearance","settings.extendWebsiteColor","layout.spaceTint"];
  let saved;
  if(restore)saved=JSON.parse(await fs.readText(backup));
  else{
    if(await fs.exists(backup))throw Error("Reopen Tweaks to restore the previous colors first.");
    saved={profiles:profiles.map(({id,theme})=>({id,theme})),values:keys.map(k=>({v:field(s.data,k)}))};
    await fs.writeText(backup,JSON.stringify(saved),{});
  }
  const values=["dark",true,false,"full"];
  keys.forEach((k,i)=>s.change(k,restore?saved.values[i].v:values[i]));
  await s.flush();
  if(s.failed)throw Error("Could not save the theme. Reopen Tweaks and restore your colors.");
  for(const p of saved.profiles){
    if(!profiles.some(x=>x.id===p.id))continue;
    const result=await call("profiles.setLook",{profile:p.id,theme:restore?p.theme:graphite});
    if(!restore&&(!result?.theme?.stops?.length||result.theme.stops[0].color.b>0.12))
      throw Error("Ardia did not confirm the sidebar color. Use Restore colors to undo.");
  }
  if(restore)await fs.remove(backup,{});
}
const box=(style,children,props={})=>jsx("div",{class:style,children,...props});
const hint=s=>box("text-xs text-muted",s);
const blue="#0A84FF";
function slider(range,v,change){
  const [min,max]=range;
  const x=9+144*Math.min(1,Math.max(0,(v-min)/(max-min)));
  const point=e=>change(min+Math.round((max-min)*Math.min(1,Math.max(0,(e.x-9)/144))));
  return jsx(Canvas,{class:"w-[162px] h-[28px] cursor-pointer shrink-0",
    commands:[
      {type:"rect",x:9,y:12,w:144,h:4,radius:2,fill:"#88889066"},
      {type:"rect",x:9,y:12,w:x-9,h:4,radius:2,fill:blue},
      {type:"circle",cx:x,cy:15,r:9,fill:"#00000033"},
      {type:"circle",cx:x,cy:14,r:8,fill:"#FFFFFF",stroke:"#00000022",width:1}
    ],onPointerDown:point,onPointerMove:e=>{if(e.pressed)point(e)},onPointerUp:point,onClick:point});
}
function toggle(on,fn){
  return box("flex flex-row items-center p-[2px] rounded-full cursor-pointer w-[36px] h-[20px] "+
    (on?"justify-end bg-[#0A84FF]":"justify-start bg-[#777780]"),box("bg-white size-4 rounded-full",""),{onClick:()=>fn(!on)});
}
export default function Settings(props,cx){
  const state=cx.useRef(null),draft=cx.useRef({}),started=cx.useRef(false);
  const [status,update]=cx.useState({text:"Loading settings…"});
  const signal=text=>update({text});
  const [hasBackup,setBackup]=cx.useState(null);
  const working=cx.useRef(false);
  const [expanded,expand]=cx.useState(false);
  const header=box("flex flex-row items-center justify-between w-full h-[46px] px-[13px] border border-border rounded-[2px] bg-surface hover:bg-surface-hover cursor-pointer",[
    box("text-sm","Tweaks"),box("text-muted text-lg",expanded?"⌄":"›")
  ],{onClick:()=>expand(!expanded)});
  if(!expanded)return header;
  if(!started.current){
    started.current=true;
    Promise.all([connect(fs,signal),fs.exists(backup)]).then(([s,exists])=>{setBackup(exists);state.current=s;signal("")}).catch(e=>signal(String(e.message||e)));
  }
  const s=state.current;
  const refresh=()=>update(prev=>({text:prev.text}));
  const reset=(k,dirty)=>dirty?box("text-muted text-base w-6 cursor-pointer","↶",{
    onClick:()=>{delete draft.current[k];s.change(k,field(s.initial,k));refresh()}
  }):null;
  function row(spec,index){
    const [k,title,help,kind,fallback]=spec;
    const value=display(s.data,spec),v=draft.current[k]??value;
    const dirty=field(s.initial,k)!==field(s.data,k)||draft.current[k]!=null;
    let invalid="",control;
    if(!kind)control=toggle(value,next=>s.change(k,next));
    else if(Array.isArray(kind)){
      control=box("flex flex-row items-center gap-2",[
        slider(kind,value,next=>s.change(k,k==="type.scale"?next/100:next)),
        box("w-14 text-sm text-muted text-right",value+(k==="type.scale"?"%":" pt"))
      ]);
    }else{
      const valid=t=>kind==="font"?t.trim().length>0&&t.length<=120:colorOK(t);
      if(!valid(v))invalid=kind==="font"?"Enter a font name.":"Use #RRGGBB or #RRGGBBAA.";
      const input=t=>{
        if(s.failed)return;
        draft.current[k]=t;
        if(valid(t)){s.change(k,t);delete draft.current[k]}
        update(prev=>({text:prev.text}));
      };
      control=box("flex flex-row items-center gap-2",[
        kind==="color"?box("size-5 rounded-full border border-border bg-["+value+"]",""):null,
        jsx(TextInput,{class:"w-[146px] h-8",value:String(v),placeholder:fallback,onChange:input,onSubmit:input})
      ]);
    }
    return box("flex flex-row w-full items-center gap-3 px-3 py-2 min-h-[46px] shrink-0 "+(index?"border-t border-border":""),[
      box("flex flex-col flex-1 min-w-0 gap-1",[box("text-sm",title),help?hint(help):null,invalid?box("text-xs text-[#E87566]",invalid):null]),
      reset(k,dirty),control
    ],{key:k});
  }
  function profiles(){
    async function switchColors(){
      if(working.current||s.failed)return;
      working.current=true;
      signal("Updating profile colors…");
      try{
        await setGraphite(s,hasBackup);
        setBackup(!hasBackup);signal("");
      }catch(e){setBackup(await fs.exists(backup));signal(String(e.message||e))}
      finally{working.current=false}
    }
    return box("flex flex-col gap-2 w-full shrink-0",[
      box("font-semibold text-sm px-[14px]","Window color"),
      box("flex flex-row items-center gap-3 px-3 py-3 rounded-[2px] bg-surface border border-border w-full shrink-0",[
        box("flex flex-col flex-1 min-w-0 gap-1",[
          box("text-sm","Graphite sidebar"),
          hint(hasBackup?"Restore your saved profile colors and appearance.":"Use near-black in every profile."),
          hasBackup?null:hint("Turns on dark mode and turns off website tinting.")
        ]),
        box("rounded-[4px] bg-surface-hover cursor-pointer text-sm px-3 py-1 shrink-0",hasBackup?"Restore colors":"Use Graphite",{onClick:switchColors})
      ])
    ]);
  }
  const section=([title,description,items])=>box("flex flex-col gap-2 w-full shrink-0",[
    box("font-semibold text-sm px-[14px]",title),description?hint(description):null,
    box("flex flex-col bg-surface border border-border rounded-[2px] w-full shrink-0",items.map(row))
  ],{key:title});
  return box("flex flex-col w-full gap-5 text-foreground shrink-0",[
    header,status.text&&status.text!=="Saving…"?hint(status.text):null,
    ...(s?[profiles(),...groups.map(section)]:[])
  ]);
}
// End of Tweaks
