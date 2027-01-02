// Tweaks for Ardia - Site Boosts (1.3.1)
import {jsx} from "ardia/ui";
import {Canvas,TextInput} from "ardia/widgets";
import {call} from "ardia/browser";
import * as chrome from "ardia/chrome";
import * as fs from "ardia/fs";
import * as tabs from "ardia/tabs";
import * as scripts from "ardia/scripts";

const store="site-boosts.json";
const blue="#0A84FF";
const defaults={enabled:true,brightness:100,contrast:100,saturate:100,hue:0,tint:"",tintOpacity:0,size:100,textCase:"none",css:""};

export function hostFromUrl(url){
  try{
    const u=new URL(url||"");
    if(u.protocol!=="http:"&&u.protocol!=="https:")return "";
    return u.hostname.toLowerCase();
  }catch{return ""}
}

export function buildBoostCss(b){
  if(!b||!b.enabled)return "";
  const rules=[];
  const filters=[];
  if(b.brightness!==100)filters.push("brightness("+(b.brightness/100)+")");
  if(b.contrast!==100)filters.push("contrast("+(b.contrast/100)+")");
  if(b.saturate!==100)filters.push("saturate("+(b.saturate/100)+")");
  if(b.hue)filters.push("hue-rotate("+b.hue+"deg)");
  if(filters.length)rules.push("html { filter: "+filters.join(" ")+" !important; }");
  if(b.size&&b.size!==100)rules.push("html { font-size: "+b.size+"% !important; }");
  if(b.textCase&&b.textCase!=="none")rules.push("body, body * { text-transform: "+b.textCase+" !important; }");
  if(/^#[0-9a-f]{6}$/i.test(b.tint||"")&&b.tintOpacity>0){
    const a=Math.min(0.45,Math.max(0,b.tintOpacity/100)).toFixed(2);
    rules.push("html::after { content: ''; position: fixed; inset: 0; pointer-events: none; z-index: 2147483647; background: "+b.tint+"; opacity: "+a+"; mix-blend-mode: color; }");
  }
  if((b.css||"").trim())rules.push(b.css.trim());
  return rules.join("\n");
}

export function applyBoostStyle(host,b){
  const id="tweaks-boost:"+host;
  const css=buildBoostCss(b);
  try{scripts.unregisterStyle(id)}catch{}
  if(css){
    scripts.registerStyle({
      id,
      matches:["http://"+host+"/*","https://"+host+"/*"],
      css,
      allFrames:false
    });
  }
}

export async function loadAllBoosts(){
  if(!(await fs.exists(store)))return {};
  try{return JSON.parse(await fs.readText(store))||{}}catch{return {}}
}

export async function syncAllBoosts(){
  const all=await loadAllBoosts();
  for(const [host,b] of Object.entries(all))applyBoostStyle(host,b);
}

const box=(style,children,props={})=>jsx("div",{class:style,children,...props});
const label=s=>box("text-sm leading-[18px]",s);
const hint=s=>box("text-xs leading-[15px] text-muted",s);
const heading=s=>box("font-semibold text-xs leading-[15px] text-muted uppercase px-1",s);

function slider(range,v,change){
  const [min,max]=range;
  const x=9+124*Math.min(1,Math.max(0,(v-min)/(max-min)));
  const point=e=>change(min+Math.round((max-min)*Math.min(1,Math.max(0,(e.x-9)/124))));
  return jsx(Canvas,{class:"w-[142px] h-[24px] cursor-pointer shrink-0",
    commands:[
      {type:"rect",x:9,y:10,w:124,h:4,radius:2,fill:"#88889066"},
      {type:"rect",x:9,y:10,w:x-9,h:4,radius:2,fill:blue},
      {type:"circle",cx:x,cy:12,r:7,fill:"#FFFFFF",stroke:"#00000022",width:1}
    ],onPointerDown:point,onPointerMove:e=>{if(e.pressed)point(e)},onPointerUp:point,onClick:point});
}

function toggle(on,fn){
  return box("flex flex-row items-center p-[2px] rounded-full cursor-pointer w-[36px] h-[20px] shrink-0 "+
    (on?"justify-end bg-[#0A84FF]":"justify-start bg-[#777780]"),box("bg-white size-4 rounded-full",""),{onClick:()=>fn(!on)});
}

export default function Boosts(props,cx){
  const [host,setHost]=cx.useState("");
  const [all,setAll]=cx.useState({});
  const [msg,setMsg]=cx.useState("");
  const [pos,setPos]=cx.useState({right:16,top:16});
  const drag=cx.useRef(null);
  const started=cx.useRef(false);
  const saveTimer=cx.useRef(null);

  async function refreshHost(){
    try{
      const tab=await tabs.active();
      setHost(hostFromUrl(tab?.url||""));
    }catch{setHost("")}
  }

  if(!started.current){
    started.current=true;
    loadAllBoosts().then(data=>setAll(data));
    refreshHost();
    try{
      tabs.on?.("activeChanged",()=>refreshHost());
      tabs.on?.("updated",()=>refreshHost());
    }catch{}
  }

  const current=host?{...defaults,...(all[host]||{})}:null;

  function patch(changes){
    if(!host)return;
    const nextBoost={...current,...changes};
    const nextAll={...all,[host]:nextBoost};
    setAll(nextAll);
    try{applyBoostStyle(host,nextBoost);setMsg("")}
    catch(e){setMsg(String(e.message||e))}
    clearTimeout(saveTimer.current);
    saveTimer.current=setTimeout(async()=>{
      try{await fs.writeText(store,JSON.stringify(nextAll,null,2),{})}
      catch(e){setMsg("Could not save: "+String(e.message||e))}
    },200);
  }

  function resetSite(){
    if(!host)return;
    const nextAll={...all};
    delete nextAll[host];
    setAll(nextAll);
    applyBoostStyle(host,null);
    fs.writeText(store,JSON.stringify(nextAll,null,2),{}).catch(()=>{});
    setMsg("Reset boost for "+host);
  }

  async function runZap(){
    try{await call("commands.run",{command:"hideElement"})}
    catch{
      try{await call("window.command",{command:"hideElement"})}
      catch(e){setMsg("Use Command Palette -> Hide Element")}
    }
  }

  function closeSelf(){
    try{chrome.commands?.("tweaks.boosts")}catch{}
    try{call("commands.run",{command:"tweaks.boosts"})}catch{}
  }

  const cardWrap=children=>box("absolute w-[252px] bg-[#14141B] border border-border rounded-[10px] shadow-lg text-foreground flex flex-col overflow-hidden shrink-0",children,{
    style:{right:pos.right+"px",top:pos.top+"px",zIndex:9999}
  });

  const dragHeader=(subtitle)=>box("flex flex-row items-center justify-between gap-2 px-3 py-2 border-b border-border bg-surface cursor-grab",[
    box("flex flex-col min-w-0 flex-1",[
      box("font-semibold text-sm leading-[18px] truncate",host||"Site Boosts"),
      subtitle?hint(subtitle):null
    ]),
    host?toggle(current.enabled,v=>patch({enabled:v})):null,
    box("text-muted hover:text-foreground cursor-pointer text-base px-1","×",{onClick:closeSelf})
  ],{
    onPointerDown:e=>{drag.current={x:e.x,y:e.y,right:pos.right,top:pos.top}},
    onPointerMove:e=>{
      if(!drag.current||!e.pressed)return;
      setPos({
        right:Math.max(8,drag.current.right-(e.x-drag.current.x)),
        top:Math.max(8,drag.current.top+(e.y-drag.current.y))
      });
    },
    onPointerUp:()=>{drag.current=null}
  });

  if(!host){
    return cardWrap([
      dragHeader(""),
      box("p-3",hint("Open an http or https webpage to customize it with a Boost."))
    ]);
  }

  const sliderRow=(title,key,range,unit)=>box("flex flex-row items-center justify-between gap-2 py-0.5",[
    box("text-xs leading-[15px] w-16 shrink-0",title),
    slider(range,current[key],v=>patch({[key]:v})),
    box("text-xs leading-[15px] text-muted w-9 text-right shrink-0",current[key]+unit)
  ],{key});

  const cases=[["none","Default"],["lowercase","abc"],["uppercase","ABC"],["capitalize","Abc"]];

  return cardWrap([
    dragHeader("Works with Adaptive Dark Mode"),
    box("flex flex-col p-3 gap-3 shrink-0",[
      msg?hint(msg):null,
      box("flex flex-col gap-1 bg-surface border border-border rounded-[6px] p-2",[
        heading("Color & tone"),
        sliderRow("Brightness","brightness",[60,140],"%"),
        sliderRow("Contrast","contrast",[60,150],"%"),
        sliderRow("Saturation","saturate",[0,200],"%"),
        sliderRow("Hue","hue",[0,360],"°"),
        box("flex flex-row items-center justify-between gap-2 pt-1",[
          box("text-xs leading-[15px] w-16 shrink-0","Tint"),
          jsx(TextInput,{class:"w-[92px] h-7",value:current.tint||"",placeholder:"#6C63FF",onChange:v=>patch({tint:v})}),
          box("text-xs leading-[15px] text-muted w-9 text-right shrink-0",current.tintOpacity+"%")
        ]),
        sliderRow("Tint level","tintOpacity",[0,40],"%")
      ]),
      box("flex flex-col gap-1.5 bg-surface border border-border rounded-[6px] p-2",[
        heading("Text"),
        sliderRow("Size","size",[80,150],"%"),
        box("flex flex-row items-center justify-between gap-2",[
          box("text-xs leading-[15px]","Case"),
          box("flex flex-row gap-1",cases.map(([k,t])=>
            box("rounded-[4px] cursor-pointer text-xs px-1.5 py-1 "+(current.textCase===k?"bg-[#0A84FF] text-white":"bg-surface-hover text-foreground"),t,{key:k,onClick:()=>patch({textCase:k})})
          ))
        ])
      ]),
      box("flex flex-row items-center gap-2",[
        box("flex-1 text-center rounded-[4px] bg-surface border border-border hover:bg-surface-hover cursor-pointer text-xs py-1.5","⚡ Zap element",{onClick:runZap}),
        box("rounded-[4px] bg-surface border border-border hover:bg-surface-hover cursor-pointer text-xs px-2.5 py-1.5","Reset",{onClick:resetSite})
      ]),
      box("flex flex-col gap-1 bg-surface border border-border rounded-[6px] p-2",[
        heading("Custom CSS"),
        jsx(TextInput,{class:"w-full h-7",value:current.css||"",placeholder:"body { max-width: 900px; }",onChange:v=>patch({css:v})})
      ])
    ])
  ]);
}
