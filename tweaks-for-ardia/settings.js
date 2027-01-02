// Tweaks for Ardia 1.4.0
import {jsx} from "ardia/ui";
import {Canvas,Icon,TextInput} from "ardia/widgets";
import {call} from "ardia/browser";
import * as tabs from "ardia/tabs";
import * as fs from "ardia/fs";
// A reset restores the value from the beginning of this visit.
export const groups = [
  ["Size and text", "", [
    ["type.family","Interface font","Websites keep their own fonts.","font","Inter"],
    ["type.scale","Text size","",[85,130],100],
    ["type.sizes.title","Input and headings","Command palette input and section titles.",[11,24],15],
    ["type.sizes.body","Main text","Command palette results and primary labels.",[10,21],13],
    ["type.sizes.small","Secondary text","URLs and secondary labels.",[9,19],12],
    ["type.sizes.caption","Caption text","Small descriptions and metadata.",[8,18],11],
  ]],
  ["Tabs","",[
    ["metrics.rowHeight","Tab height","",[24,56],34],
    ["metrics.rowGap","Space between tabs","",[0,12],3]
  ]],
  ["Sidebar","",[
    ["hide.navButtons","Show Back, Forward and Reload"],
    ["hide.addressField","Show address bar","Press Ctrl+L even when hidden."],
    ["hide.pinned","Show pinned tabs"],
    ["hide.newTab","Show New Tab button","Press Ctrl+T even when hidden."],
    ["hide.downloads","Show Downloads button"],

  ]],
  ["Corners","",[
    ["pinned","Pinned tiles",24,10],
    ["tile","Buttons and fields",24,8],
    ["control","Badges",12,4],
    ["toolbar","Toolbar",24,8],
    ["panel","Cards",28,12],
    ["sheet","Dialogs",32,16]
  ].map(([k,label,max,d])=>["metrics.radius."+k,label,"",[0,max],d])],
  ["Dark theme colors","",[
    ["panel","Panel background","For the sidebar, use Window color above.","#0B0B10"],
    ["card","Card background","","#111117"],
    ["popoverFill","Menu background","","#111117"],
    ["tabSelected","Selected tab","","#E4E3FF18"],
    ["tabHover","Tab on hover","","#E4E3FF0F"],
    ["textPrimary","Main text","","#F0EFF9"],
    ["textTab","Tab text","","#E1E0EF"],
    ["icon","Icons","","#C2C1D2"]
  ].map(([k,label,help,d])=>["dark."+k,label,help,"color",d])]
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
const baseColor={r:11/255,g:11/255,b:16/255};
const presets={plum:0xC07A98,blue:0x4691C3,purple:0x7873AF,pink:0xD37B8B,red:0xC1575C,orange:0xD87249,yellow:0xE3AC38,green:0x3EB489,neutral:0x8E8E93};
const presetRgb=name=>{const h=presets[name];return h==null?null:{r:((h>>16)&255)/255,g:((h>>8)&255)/255,b:(h&255)/255}};
const graphite={mode:"dark",angle:315,intensity:1,grain:0,texture:"grain",translucency:0,
  stops:[{x:0.5,y:0.5,color:{...baseColor,a:1}}]};
function tintedLook(theme,color,tint){
  const t=Math.min(0.4,Math.max(0,(Number(tint)||0)/100));
  if(t<=0)return graphite;
  const stops=theme?.stops?.length?theme.stops:(presetRgb(color)?[{x:0.5,y:0.5,color:presetRgb(color)}]:null);
  if(!stops)return graphite;
  return {mode:"dark",angle:typeof theme?.angle==="number"?theme.angle:315,intensity:1,grain:0,texture:"grain",translucency:0,
    stops:stops.map(st=>{
      const c=st?.color||baseColor;
      return {x:st.x??0.5,y:st.y??0.5,color:{
        r:baseColor.r+(c.r-baseColor.r)*t,
        g:baseColor.g+(c.g-baseColor.g)*t,
        b:baseColor.b+(c.b-baseColor.b)*t,a:1
      }};
    })};
}
async function setGraphite(s,restore,tint=0){
  const profiles=await call("profiles.list",{});
  if(!Array.isArray(profiles)||!profiles.length||profiles.some(p=>!p.id||!("theme" in p)))throw Error("Unable to read profile colors.");
  const keys=["settings.appearance","settings.spacesFollowAppearance","settings.extendWebsiteColor","layout.spaceTint"];
  let saved;
  const exists=await fs.exists(backup);
  if(restore){
    saved=JSON.parse(await fs.readText(backup));
  }else if(exists){
    saved=JSON.parse(await fs.readText(backup));
    for(const live of profiles){
      const entry=saved.profiles.find(x=>x.id===live.id);
      if(!entry)saved.profiles.push({id:live.id,theme:live.theme,color:live.color});
      else if(!entry.color&&live.color)entry.color=live.color;
    }
    saved.tint=tint;
    await fs.writeText(backup,JSON.stringify(saved),{});
  }else{
    saved={profiles:profiles.map(({id,theme,color})=>({id,theme,color})),values:keys.map(k=>({v:field(s.data,k)})),tint};
    await fs.writeText(backup,JSON.stringify(saved),{});
  }
  const values=["dark",true,false,"full"];
  keys.forEach((k,i)=>s.change(k,restore?saved.values[i].v:values[i]));
  await s.flush();
  if(s.failed)throw Error("Could not save the theme. Reopen Tweaks and restore your colors.");
  for(const p of saved.profiles){
    const live=profiles.find(x=>x.id===p.id);
    if(!live)continue;
    const look=restore?p.theme:tintedLook(p.theme,p.color||live.color,tint);
    const result=await call("profiles.setLook",{profile:p.id,theme:look});
    if(!restore&&!result?.theme?.stops?.length)
      throw Error("Ardia did not confirm the sidebar color. Use Restore colors to undo.");
  }
  if(restore)await fs.remove(backup,{});
}
const box=(style,children,props={})=>jsx("div",{class:style,children,...props});
const titleText=s=>box("text-sm leading-[18px]",s);
const headingText=s=>box("font-semibold text-sm leading-[18px] px-[14px]",s);
const hint=s=>box("text-xs leading-[15px] text-muted",s);
const blue="#0A84FF";
function cornersPreview(data,active){
  const val=(part,d)=>display(data,["metrics.radius."+part,"","",[0,32],d]);
  const cap=(v,max)=>Math.min(max,Math.max(0,v));
  const style=part=>active==="metrics.radius."+part
    ?{fill:"#0A84FF1F",stroke:blue,width:1.5}
    :{fill:"#1A1A22",stroke:"#343440",width:1};
  const rPinned=cap(val("pinned",10),16);
  const rTile=cap(val("tile",8),11);
  const rControl=cap(val("control",4),8);
  const rToolbar=cap(val("toolbar",8),11);
  const rPanel=cap(val("panel",12),16);
  const rSheet=cap(val("sheet",16),18);
  const commands=[
    // Outer miniature browser frame
    {type:"rect",x:1,y:1,w:418,h:122,radius:8,fill:"#0B0B10",stroke:"#262630",width:1},
    // Sidebar background divider
    {type:"rect",x:126,y:1,w:1,h:122,radius:0,fill:"#22222C"},
    // Pinned tiles (2 large Top Apps tiles in sidebar)
    {type:"rect",x:12,y:12,w:48,h:34,radius:rPinned,...style("pinned")},
    {type:"circle",cx:36,cy:29,r:5,fill:"#6E6E7C"},
    {type:"rect",x:66,y:12,w:48,h:34,radius:rPinned,...style("pinned")},
    {type:"circle",cx:90,cy:29,r:5,fill:"#6E6E7C"},
    // Buttons and fields (sidebar address bar / field)
    {type:"rect",x:12,y:54,w:102,h:22,radius:rTile,...style("tile")},
    {type:"rect",x:20,y:63.5,w:46,h:3,radius:1.5,fill:"#6E6E7C"},
    // Sidebar tab row + Badges pill
    {type:"rect",x:12,y:86,w:66,h:18,radius:4,fill:"#14141B"},
    {type:"rect",x:20,y:93.5,w:36,h:3,radius:1.5,fill:"#555562"},
    {type:"rect",x:84,y:87,w:30,h:16,radius:rControl,...style("control")},
    {type:"rect",x:92,y:93.5,w:14,h:3,radius:1.5,fill:active==="metrics.radius.control"?"#FFFFFF":"#8A8A9A"},
    // Toolbar (top of main area)
    {type:"rect",x:138,y:12,w:268,h:22,radius:rToolbar,...style("toolbar")},
    {type:"circle",cx:150,cy:23,r:3,fill:"#555562"},
    {type:"circle",cx:161,cy:23,r:3,fill:"#555562"},
    {type:"rect",x:174,y:19,w:120,h:8,radius:4,fill:"#262632"},
    // Cards (bottom-left of main area)
    {type:"rect",x:138,y:44,w:128,h:68,radius:rPanel,...style("panel")},
    {type:"rect",x:150,y:58,w:64,h:3.5,radius:1.5,fill:"#7A7A88"},
    {type:"rect",x:150,y:68,w:104,h:1,radius:0,fill:"#2A2A36"},
    {type:"rect",x:150,y:78,w:52,h:3.5,radius:1.5,fill:"#555562"},
    {type:"rect",x:150,y:88,w:104,h:1,radius:0,fill:"#2A2A36"},
    {type:"rect",x:150,y:98,w:72,h:3.5,radius:1.5,fill:"#555562"},
    // Dialogs (bottom-right of main area)
    {type:"rect",x:278,y:44,w:128,h:68,radius:rSheet,...style("sheet")},
    {type:"rect",x:292,y:58,w:58,h:4,radius:1.5,fill:"#8A8A9A"},
    {type:"rect",x:292,y:68,w:92,h:3,radius:1.5,fill:"#4E4E5A"},
    {type:"rect",x:292,y:76,w:74,h:3,radius:1.5,fill:"#4E4E5A"},
    {type:"rect",x:346,y:91,w:46,h:12,radius:4,fill:blue}
  ];
  return box("flex flex-col items-center justify-center w-full py-3 bg-surface border border-border rounded-[2px] shrink-0",[
    jsx(Canvas,{class:"w-[420px] h-[124px] shrink-0",commands})
  ]);
}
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
  const [tint,setTint]=cx.useState(15);
  const [peekMode,setPeekMode]=cx.useState("0");
  const [fourthAction,setFourthAction]=cx.useState("boosts");
  const [paletteScale,setPaletteScale]=cx.useState(100);
  const [paletteRows,setPaletteRows]=cx.useState(6);
  const [extIconSize,setExtIconSize]=cx.useState(15);
  const [openMenu,setOpenMenu]=cx.useState("");
  const working=cx.useRef(false),tintTimer=cx.useRef(null),palTimer=cx.useRef(null),extTimer=cx.useRef(null);
  const [expanded,expand]=cx.useState(false);
  const [activeCorner,setActiveCorner]=cx.useState(null);
  const header=box("flex flex-row items-center justify-between w-full h-[46px] px-[14px] border border-border rounded-[2px] bg-surface hover:bg-surface-hover cursor-pointer",[
    titleText("Tweaks"),jsx(Icon,{name:expanded?"ChevronDown":"ChevronRight",size:14,color:"muted"})
  ],{onClick:()=>expand(!expanded)});
  if(!expanded)return header;
  const peekFile=()=>fs.paths().configDir+"/peek-animation.txt";
  const fourthFile=()=>fs.paths().configDir+"/site-fourth-action.txt";
  const palFile=()=>fs.paths().configDir+"/command-palette-scale.txt";
  const rowsFile=()=>fs.paths().configDir+"/command-palette-rows.txt";
  const extIconFile=()=>fs.paths().configDir+"/site-ext-icon-size.txt";
  if(!started.current){
    started.current=true;
    const readPeek=()=>fs.exists(peekFile()).then(async e=>e?(await fs.readText(peekFile())).trim():"0").catch(()=>"0");
    const readFourth=()=>fs.exists(fourthFile()).then(async e=>e?(await fs.readText(fourthFile())).trim():"boosts").catch(()=>"boosts");
    const readPal=()=>fs.exists(palFile()).then(async e=>e?Number((await fs.readText(palFile())).trim()):100).catch(()=>100);
    const readRows=()=>fs.exists(rowsFile()).then(async e=>e?Number((await fs.readText(rowsFile())).trim()):6).catch(()=>6);
    const readExtIcon=()=>fs.exists(extIconFile()).then(async e=>e?Number((await fs.readText(extIconFile())).trim()):15).catch(()=>15);
    Promise.all([connect(fs,signal),fs.exists(backup).then(async exists=>exists?JSON.parse(await fs.readText(backup)):null),readPeek(),readFourth(),readPal(),readRows(),readExtIcon()])
      .then(([s,saved,pm,fa,ps,pr,ei])=>{setBackup(!!saved);if(saved&&typeof saved.tint==="number")setTint(saved.tint);if(pm)setPeekMode(pm);if(fa)setFourthAction(fa);if(Number.isFinite(ps)&&ps>=75&&ps<=125)setPaletteScale(ps);if(Number.isFinite(pr)&&pr>=4&&pr<=10)setPaletteRows(pr);if(Number.isFinite(ei)&&ei>=10&&ei<=24)setExtIconSize(ei);state.current=s;signal("")})
      .catch(e=>signal(String(e.message||e)));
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
      const isCorner=k.startsWith("metrics.radius.");
      control=box("flex flex-row items-center gap-2",[
        slider(kind,value,next=>{if(isCorner)setActiveCorner(k);s.change(k,k==="type.scale"?next/100:next)}),
        box("w-14 text-sm leading-[18px] text-muted text-right",value+(k==="type.scale"?"%":" pt"))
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
    const isCorner=k.startsWith("metrics.radius.");
    return box("flex flex-row w-full items-center gap-3 px-[14px] py-[8px] min-h-[40px] shrink-0 "+(index?"border-t border-border":""),[
      box("flex flex-col flex-1 min-w-0 gap-[2px]",[titleText(title),help?hint(help):null,invalid?box("text-xs leading-[15px] text-[#E87566]",invalid):null]),
      reset(k,dirty),control
    ],isCorner?{key:k,onClick:()=>setActiveCorner(k)}:{key:k});
  }
  function profiles(){
    async function switchColors(restore,nextTint){
      if(working.current||s.failed)return;
      working.current=true;
      signal("Updating profile colors…");
      try{
        await setGraphite(s,restore,nextTint);
        setBackup(!restore);signal("");
      }catch(e){setBackup(await fs.exists(backup));signal(String(e.message||e))}
      finally{working.current=false}
    }
    function changeTint(next){
      setTint(next);
      if(!hasBackup)return;
      clearTimeout(tintTimer.current);
      tintTimer.current=setTimeout(()=>switchColors(false,next),220);
    }
    return box("flex flex-col gap-2 w-full shrink-0",[
      headingText("Window color"),
      box("flex flex-col bg-surface border border-border rounded-[2px] w-full shrink-0",[
        box("flex flex-row items-center gap-3 px-[14px] py-[8px] min-h-[40px] w-full shrink-0",[
          box("flex flex-col flex-1 min-w-0 gap-[2px]",[
            titleText("Graphite sidebar"),
            hint(hasBackup?"Restore your saved profile colors and appearance.":"Darken every profile, turn on dark mode, and turn off website tinting.")
          ]),
          box("rounded-[4px] bg-surface-hover cursor-pointer text-sm leading-[18px] px-3 py-1.5 shrink-0",hasBackup?"Restore colors":"Use Graphite",{onClick:()=>switchColors(hasBackup,tint)})
        ]),
        box("flex flex-row items-center gap-3 px-[14px] py-[8px] min-h-[40px] border-t border-border w-full shrink-0",[
          box("flex flex-col flex-1 min-w-0 gap-[2px]",[
            titleText("Profile tint"),
            hint("Keep a subtle darkened tint of each profile's original color.")
          ]),
          box("flex flex-row items-center gap-2",[
            slider([0,40],tint,changeTint),
            box("w-14 text-sm leading-[18px] text-muted text-right",tint+"%")
          ])
        ])
      ])
    ]);
  }
  function dropdownRow(id,title,help,current,choices,onPick,rowKey){
    const open=openMenu===id;
    const currentLabel=choices.find(c=>String(c[0])===String(current))?.[1]||String(current);
    return box("flex flex-col w-full border-t border-border shrink-0",[
      box("flex flex-row w-full items-center gap-3 px-[14px] py-[8px] min-h-[40px]",[
        box("flex flex-col flex-1 min-w-0 gap-[2px]",[titleText(title),help?hint(help):null]),
        box("flex flex-row items-center gap-1.5 h-8 px-2.5 rounded-[5px] hover:bg-surface-hover cursor-pointer text-sm leading-[18px] text-foreground shrink-0",[
          box("truncate",currentLabel),
          jsx(Icon,{name:"ChevronUpDown",size:12,color:"muted"})
        ],{onClick:()=>setOpenMenu(open?"":id)})
      ]),
      open?box("flex flex-col w-[200px] self-end mr-[14px] mb-[10px] p-1 rounded-[8px] bg-elevated border border-border",choices.map(([val,lbl])=>{
        const active=String(current)===String(val);
        return box("flex flex-row items-center justify-between gap-2 px-2.5 py-1.5 rounded-[5px] cursor-pointer text-sm leading-[18px] "+(active?"bg-selected text-foreground":"text-foreground hover:bg-surface-hover"),[
          box("truncate",lbl),
          active?jsx(Icon,{name:"Check",size:13,color:"foreground"}):null
        ],{key:String(val),onClick:()=>{setOpenMenu("");onPick(val)}});
      })):null
    ],{key:rowKey});
  }
  function peekRow(){
    const modes=[["0","Instant"],["content","Content fade"],["60","Fast"],["150","Default"]];
    async function pick(val){
      setPeekMode(String(val));
      try{await fs.writeText(peekFile(),String(val)+"\n",{})}
      catch(e){signal("Could not save autohide animation. "+String(e.message||e))}
    }
    return dropdownRow("peek","Autohide animation","Instant and Content fade avoid Windows slide trails.",peekMode,modes,pick,"peek-animation");
  }
  function fourthActionRow(){
    const choices=[["boosts","Boosts"],["capture","Screenshot"],["zap","Zap"],["reader","Reader"],["none","None"]];
    async function pick(id){
      setFourthAction(id);
      try{await fs.writeText(fourthFile(),id+"\n",{})}
      catch(e){signal("Could not save site button. "+String(e.message||e))}
    }
    return dropdownRow("fourth","Site popover 4th button","Choose the extra action in the site controls popover.",fourthAction,choices,pick,"site-fourth-action");
  }
  function paletteScaleRow(){
    function changePal(next){
      setPaletteScale(next);
      clearTimeout(palTimer.current);
      palTimer.current=setTimeout(async()=>{
        try{await fs.writeText(palFile(),String(next)+"\n",{})}
        catch(e){signal("Could not save command palette scale. "+String(e.message||e))}
      },120);
    }
    return box("flex flex-row w-full items-center gap-3 px-[14px] py-[8px] min-h-[40px] border-t border-border shrink-0",[
      box("flex flex-col flex-1 min-w-0 gap-[2px]",[
        titleText("Command palette scale"),
        hint("Scales command palette input, rows, and hints independently.")
      ]),
      box("flex flex-row items-center gap-2",[
        slider([75,125],paletteScale,changePal),
        box("w-14 text-sm leading-[18px] text-muted text-right",paletteScale+"%")
      ])
    ],{key:"command-palette-scale"});
  }
  function paletteRowsRow(){
    const choices=[4,5,6,7,8,9,10].map(n=>[n,n+" rows"]);
    async function pick(n){
      setPaletteRows(Number(n));
      try{await fs.writeText(rowsFile(),String(n)+"\n",{})}
      catch(e){signal("Could not save command palette rows. "+String(e.message||e))}
    }
    return dropdownRow("pal-rows","Command palette rows","Maximum suggestions shown before scrolling.",paletteRows,choices,pick,"command-palette-rows");
  }
  function extIconSizeRow(){
    function changeExt(next){
      setExtIconSize(next);
      clearTimeout(extTimer.current);
      extTimer.current=setTimeout(async()=>{
        try{await fs.writeText(extIconFile(),String(next)+"\n",{})}
        catch(e){signal("Could not save extension icon size. "+String(e.message||e))}
      },120);
    }
    return box("flex flex-row w-full items-center gap-3 px-[14px] py-[8px] min-h-[40px] border-t border-border shrink-0",[
      box("flex flex-col flex-1 min-w-0 gap-[2px]",[
        titleText("Extension icon size"),
        hint("Size of extension icons inside the Site Controls popover.")
      ]),
      box("flex flex-row items-center gap-2",[
        slider([10,24],extIconSize,changeExt),
        box("w-14 text-sm leading-[18px] text-muted text-right",extIconSize+" px")
      ])
    ],{key:"site-ext-icon-size"});
  }
  const section=([title,description,items])=>box("flex flex-col gap-2 w-full shrink-0",[
    headingText(title),
    title==="Corners"?cornersPreview(s.data,activeCorner):null,
    box("flex flex-col bg-surface border border-border rounded-[2px] w-full shrink-0",[
      ...items.map(row),
      ...(title==="Size and text"?[paletteScaleRow(),paletteRowsRow()]:[]),
      ...(title==="Sidebar"?[peekRow(),fourthActionRow(),extIconSizeRow()]:[])
    ])
  ],{key:title});
  function docsCard(){
    const openUrl=url=>{try{tabs.open(url,{})}catch{}};
    return box("flex flex-col gap-2 w-full shrink-0",[
      headingText("Documentation"),
      box("flex flex-col bg-surface border border-border rounded-[2px] w-full shrink-0",[
        box("flex flex-row items-center justify-between gap-3 px-[14px] py-[9px] min-h-[40px] hover:bg-surface-hover cursor-pointer",[
          box("flex flex-col flex-1 min-w-0 gap-[2px]",[
            titleText("Tweaks for Ardia on GitHub"),
            hint("Setup notes, Site Boosts guide, disclaimers, and source code.")
          ]),
          jsx(Icon,{name:"ArrowUpRight",size:13,color:"muted"})
        ],{onClick:()=>openUrl("https://github.com/cloudkreme/ardia-tweaks")}),
        box("flex flex-row items-center justify-between gap-3 px-[14px] py-[9px] min-h-[40px] border-t border-border hover:bg-surface-hover cursor-pointer",[
          box("flex flex-col flex-1 min-w-0 gap-[2px]",[
            titleText("Ardia Window Buttons (Windows DLL patches)"),
            hint("Patched Windows builds, autohide, command palette scaling, and auto-updater.")
          ]),
          jsx(Icon,{name:"ArrowUpRight",size:13,color:"muted"})
        ],{onClick:()=>openUrl("https://github.com/cloudkreme/ardia-window-buttons")})
      ])
    ],{key:"docs"});
  }
  return box("flex flex-col w-full gap-5 text-foreground shrink-0",[
    header,status.text&&status.text!=="Saving…"?hint(status.text):null,
    ...(s?[profiles(),...groups.map(section),docsCard()]:[])
  ]);
}
// End of Tweaks
