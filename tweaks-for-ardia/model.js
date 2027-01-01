// A reset restores the value from the beginning of this visit.
export const groups = [
  ["Text size and font", "", [
    ["type.family","Browser font","Changes the font in Ardia. Websites keep their own fonts.","font","Inter"],
    ["type.scale","Browser text size","Scales text in menus, tabs and settings.",[85,130],100],
    ["settings.sidebarTextSize","Sidebar text size","Sets the base size before text scaling.",[11,20],13]
  ]],
  ["Tab spacing","These settings affect the tab list below your pinned tabs.",[
    ["metrics.rowHeight","Tab height","A taller row gives you more room to click.",[24,56],34],
    ["metrics.rowGap","Space between tabs","Changes the gap without changing tab height.",[0,12],3]
  ]],
  ["Show in the sidebar","Turn an item off to hide it. Your tabs and downloads stay where they are.",[
    ["hide.navButtons","Back, Forward and Reload"],
    ["hide.addressField","Address bar","Press Ctrl+L to enter an address even when the bar is hidden."],
    ["hide.pinned","Pinned tabs"],
    ["hide.newTab","New Tab button","You can still open a tab with Ctrl+T."],
    ["hide.downloads","Downloads button"],
    ["hide.profile","Profile switcher"]
  ]],
  ["Corner radius","Set a value to 0 for square corners. Higher values make corners rounder.",[
    ["row","Sidebar tabs",24,10],["pinned","Pinned tabs",24,10],["tile","App tiles",24,8],
    ["control","Buttons and fields",12,4],["toolbar","Toolbar",24,8],
    ["panel","Menus and panels",28,12],["sheet","Dialogs",32,16]
  ].map(([k,label,max,d])=>["metrics.radius."+k,label,"",[0,max],d])],
  ["Dark theme colors","Enter six hex digits for a solid color or add two more for opacity. The swatch shows the result.",[
    ["panel","Panel background","#0B0B10"],["card","Card background","#111117"],
    ["popoverFill","Menu background","#111117"],["tabSelected","Active tab background","#E4E3FF18"],
    ["tabHover","Tab background on hover","#E4E3FF0F"],["textPrimary","Main text","#F0EFF9"],
    ["textTab","Tab titles","#E1E0EF"],["icon","Icons","#C2C1D2"]
  ].map(([k,label,d])=>["dark."+k,label,"","color",d])]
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
    if(running||failed)return;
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
