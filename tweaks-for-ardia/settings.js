import {jsx} from "ardia/ui";
import {Canvas,TextInput} from "ardia/widgets";
import * as fs from "ardia/fs";
import {groups,field,display,connect,colorOK} from "./model.js";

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
  if(!started.current){
    started.current=true;
    connect(fs,signal).then(s=>{state.current=s;signal("")}).catch(e=>signal(String(e.message||e)));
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
    return box("flex flex-row w-full items-center gap-3 px-3 py-2 min-h-[44px] shrink-0 "+(index?"border-t border-border":""),[
      box("flex flex-col flex-1 min-w-0 gap-1",[box("text-sm",title),help?hint(help):null,invalid?box("text-xs text-[#E87566]",invalid):null]),
      reset(k,dirty),control
    ],{key:k});
  }
  function profiles(){
    const keys=["settings.appearance","settings.spacesFollowAppearance","settings.extendWebsiteColor"];
    const active=field(s.data,keys[0])==="dark"&&field(s.data,keys[1])===true&&field(s.data,keys[2])===false;
    const modified=keys.some(k=>field(s.data,k)!==field(s.initial,k));
    const restore=()=>keys.forEach(k=>s.change(k,field(s.initial,k)));
    const apply=()=>keys.forEach((k,i)=>s.change(k,["dark",true,false][i]));
    return box("flex flex-row items-center gap-3 px-3 py-3 rounded-md bg-surface border border-border w-full shrink-0",[
      box("flex flex-col flex-1 gap-1",[box("text-sm","Dark mode across profiles"),
        hint("Use dark mode in every profile and stop websites from tinting the toolbar. Each profile keeps its own accent color.")]),
      modified?box("text-muted text-base cursor-pointer","↶",{onClick:restore}):null,
      active?hint("Applied"):box("rounded-md bg-surface-hover cursor-pointer text-sm px-3 py-1","Apply",{onClick:apply})
    ]);
  }
  const section=([title,description,items])=>box("flex flex-col gap-2 w-full shrink-0",[
    box("font-semibold text-sm",title),description?hint(description):null,
    box("flex flex-col bg-surface border border-border rounded-md w-full shrink-0",items.map(row))
  ],{key:title});
  return box("size-full flex flex-col bg-background text-foreground",[
    box("flex flex-col w-full items-center py-4 gap-1 shrink-0",[
      box("font-semibold text-lg","Tweaks for Ardia"),
      status.text?hint(status.text):null
    ]),
    box("flex-1 min-h-0 overflow-y-scroll",box("flex flex-col items-center px-5 pb-10 w-full",
      box("flex flex-col gap-6 max-w-[680px] w-full shrink-0",s?[
        hint("Changes save automatically. Use ↶ to restore a setting to its value when you opened this page."),
        ...groups.slice(0,-1).map(section),profiles(),section(groups.at(-1))
      ]:[])))
  ]);
}
