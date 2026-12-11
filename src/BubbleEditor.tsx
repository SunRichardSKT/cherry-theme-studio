import { useState, type CSSProperties } from "react";
import { bubbleVariables, type BubblePair, type BubbleStyle } from "./contract/cherryTheme";
import "./bubbleSkin.css";

const presets = [
  ["春信","#fae3eb","#632035"],["奶油","#fff0cb","#62471e"],["湖光","#d2eeff","#164463"],
  ["苔青","#d5ebdb","#1e4937"],["雨天","#e0e4ed","#2a3142"],["蜜桃","#ffdfcf","#622f23"],
  ["初雪","#ffffff","#33313b"],["纸笺","#faf7ee","#51402d"],["薄荷","#c8f5ea","#16463c"],
  ["晴空","#d7e9ff","#143569"],["雾紫","#eae2ff","#3d2b62"],["落日","#ffd6b6","#612e16"],
  ["樱桃","#903351","#fff7f4"],["夜航","#203046","#eaf1f7"],["深林","#233630","#f1f5e3"],
  ["墨色","#29252c","#fff4ec"],["焦糖","#724728","#fff3dc"],["靛蓝","#364b8e","#f8faff"],
  ["葡萄","#503766","#fff3ff"],["茶屋","#f4ebd5","#483d25"],["黑胶","#171718","#fcfcfc"],
  ["芥末","#e2e8b7","#3b441f"],
] as const;

function preset(i:number):BubbleStyle {
  const [,fill,ink]=presets[i]!;
  return {fill,ink,radius:[17,8,22,13][i%4]!,tail:i%3===0,shadow:i%3===1,motion:false};
}

async function prepareSticker(file:File, clear:boolean) {
  if(!/^image\/(png|jpeg|webp)$/.test(file.type)) throw Error("请选择 PNG、JPEG 或 WebP 图片");
  const img=new Image(), url=URL.createObjectURL(file);
  try{
    img.src=url;await img.decode();
    const canvas=document.createElement("canvas"), ratio=Math.min(1,256/Math.max(img.width,img.height));
    canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));
    const ctx=canvas.getContext("2d")!;
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    if(clear) {
      const frame=ctx.getImageData(0,0,canvas.width,canvas.height), px=frame.data;
      const [r,g,b]=px;
      for(let i=0;i<px.length;i+=4) {
        if(Math.hypot(px[i]!-r!,px[i+1]!-g!,px[i+2]!-b!)<38) px[i+3]=0;
      }
      ctx.putImageData(frame,0,0);
    }
    return canvas.toDataURL("image/png");
  }finally{ URL.revokeObjectURL(url); }
}

export function BubbleEditor({pair,change,download,act}:{
  pair?:BubblePair;change:(pair?:BubblePair)=>void;download:()=>void;act:(work:()=>Promise<void>)=>void;
}){
  const [side,setSide]=useState<keyof BubblePair>("sent");
  const [sample,setSample]=useState("我在老地方等你。");
  const [clear,setClear]=useState(false);
  const [busy,setBusy]=useState(false);
  const current=pair?.[side]??preset(side==="sent"?0:6);
  function edit(patch:Partial<BubbleStyle>){change({...pair,[side]:{...current,...patch}});}
  return <fieldset className="bubble-workshop" disabled={busy}>
    <legend>对话气泡</legend>
    <div className="segmented">
      {(["received","sent"] as const).map(id=><button type="button" key={id} aria-pressed={side===id}
        onClick={()=>setSide(id)}>{id==="sent"?"我发出的":"对方发来的"}</button>)}
    </div>
    <div className="bubble-sample" data-side={side}>
      <span data-cc={side} key={String(current.motion)+side+current.fill} style={bubbleVariables(current) as CSSProperties}>{sample || "写一句话试试"}</span>
    </div>
    <label>试写一句<input value={sample} maxLength={200} onChange={e=>setSample(e.target.value)}/></label>
    <div className="bubble-swatches" aria-label="气泡预设">
      {presets.map(([name,fill,ink],i)=><button type="button" key={fill} aria-pressed={current.fill===fill && !!pair?.[side]}
        style={{background:fill,color:ink}} onClick={()=>edit(preset(i))}>{name}</button>)}
    </div>
    <div className="color-grid">
      <label><input type="color" value={current.fill} onChange={e=>edit({fill:e.target.value})}/>底色</label>
      <label><input type="color" value={current.ink} onChange={e=>edit({ink:e.target.value})}/>文字</label>
    </div>
    <label>圆角 · {current.radius}<input type="range" min="0" max="32" value={current.radius} onChange={e=>edit({radius:Number(e.target.value)})}/></label>
    <div>{([["tail","尾巴"],["shadow","阴影"],["motion","轻弹入场"]] as const).map(([key,label])=>
      <label key={key} className="check"><input type="checkbox" checked={current[key]} onChange={e=>edit({[key]:e.target.checked})}/>{label}</label>)}</div>
    <details><summary>贴纸与抠图</summary>
      <label className="check"><input type="checkbox" checked={clear} onChange={e=>setClear(e.target.checked)}/>上传时去掉与左上角相近的底色</label>
      <label>选择贴纸<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{
        const file=e.target.files?.[0];e.target.value="";
        if(file)act(async()=>{setBusy(true);try{edit({sticker:await prepareSticker(file,clear)});}finally{setBusy(false);}});
      }}/></label>
      {current.sticker && <>
        <label>大小<input type="range" min="14" max="46" value={current.size??24} onChange={e=>edit({size:Number(e.target.value)})}/></label>
        <label>位置<select value={current.corner??"end"} onChange={e=>edit({corner:e.target.value==="start"?"start":"end"})}>
          <option value="start">左下角</option><option value="end">右下角</option></select></label>
        <button type="button" onClick={()=>edit({sticker:undefined})}>去掉贴纸</button>
      </>}
    </details>
    <div className="actions">
      <button type="button" onClick={()=>{const next={...pair};delete next[side];change(next.received||next.sent?next:undefined);}}>这侧跟随主题</button>
      <button type="button" disabled={!pair} className="primary" onClick={download}>单独导出气泡</button>
    </div>
    <small>在 Cherry 的「主题 → 导入」使用气泡包。未编辑的那一侧保留原样。</small>
  </fieldset>;
}
