(() => {
"use strict";
const $=id=>document.getElementById(id);
const API_URL="https://omnix-brain.aryaone4565.workers.dev";
let mode="animated",assets=[],searchHits=[],renderUrl="",renderBlob=null;
const canvas=$("canvas"),ctx=canvas.getContext("2d");
const say=(message,kind="")=>{$("status").textContent=message;$("status").className="status "+kind;};
const sayRender=(message,kind="")=>{$("renderStatus").textContent=message;$("renderStatus").className="status "+kind;};
const safe=(value,max=200)=>String(value||"").slice(0,max);
function addAsset(src,name,license="User supplied",credit="",sourceUrl="",licenseUrl=""){
 const img=new Image();img.crossOrigin="anonymous";
 img.onload=()=>{assets.push({src,name,license,credit,sourceUrl,licenseUrl,img});renderAssets();drawPreview();say("Added "+name+".");};
 img.onerror=()=>say("Could not load "+name+". Try another image or a local upload.","warn");
 img.src=src;
}
function renderAssets(){
 const root=$("assets");root.replaceChildren();
 assets.forEach((a,i)=>{const card=document.createElement("div");card.className="asset";const img=document.createElement("img");img.src=a.src;img.alt=a.name;const info=document.createElement("small");info.textContent=a.name+" · "+a.license+(a.credit?" · "+a.credit.replace(/<[^>]*>/g," ").slice(0,90):"");const remove=document.createElement("button");remove.className="btn";remove.textContent="Remove";remove.onclick=()=>{assets.splice(i,1);renderAssets();drawPreview();};card.append(img,info,remove);root.append(card);});
}
$("files").addEventListener("change",e=>{
 for(const file of Array.from(e.target.files||[]).slice(0,8)){
  if(!file.type.startsWith("image/"))continue;
  if(file.size>12*1024*1024){say(file.name+" is over 12 MB. Choose a smaller image.","warn");continue;}
  addAsset(URL.createObjectURL(file),file.name);
 }
 e.target.value="";
});
document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>{mode=b.dataset.mode;document.querySelectorAll("[data-mode]").forEach(x=>x.classList.toggle("active",x===b));drawPreview();}));
function drawCover(img,zoom=1){
 const W=canvas.width,H=canvas.height,scale=Math.max(W/img.width,H/img.height)*zoom,w=img.width*scale,h=img.height*scale;
 ctx.drawImage(img,(W-w)/2,(H-h)/2,w,h);
}
function wrap(text,maxWidth,font){
 ctx.font=font;const words=String(text||"").split(/\s+/);const lines=[];let line="";
 for(const word of words){const test=line?line+" "+word:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word;}else line=test;}
 if(line)lines.push(line);return lines.slice(0,5);
}
function drawFrame(index=0,progress=0){
 ctx.clearRect(0,0,canvas.width,canvas.height);
 if(!assets.length){ctx.fillStyle="#171717";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="bold 32px Arial";ctx.fillText("OMNIX MEME STUDIO",270,430);ctx.font="20px Arial";ctx.fillStyle="#c9c9c9";ctx.fillText("Add a photo to preview",270,480);return;}
 const a=assets[Math.min(index,assets.length-1)],zoom=1+Math.min(.08,progress*.08);
 drawCover(a.img,zoom);
 const grad=ctx.createLinearGradient(0,250,0,960);grad.addColorStop(0,"rgba(0,0,0,.04)");grad.addColorStop(.48,"rgba(0,0,0,.12)");grad.addColorStop(1,"rgba(0,0,0,.88)");ctx.fillStyle=grad;ctx.fillRect(0,0,540,960);
 const caption=safe($("caption").value,500).trim()||"YOUR MEME CAPTION";const ending=safe($("ending").value,160).trim();
 ctx.textAlign="center";ctx.textBaseline="middle";
 const lines=wrap(caption,460,"900 43px Arial");const lineH=53;let y=660-(lines.length*lineH)/2;
 ctx.lineWidth=5;ctx.strokeStyle="rgba(0,0,0,.85)";ctx.fillStyle="#fff";ctx.font="900 43px Arial";
 for(const line of lines){ctx.strokeText(line,270,y,470);ctx.fillText(line,270,y,470);y+=lineH;}
 if(ending){ctx.font="bold 27px Arial";ctx.lineWidth=4;ctx.strokeText(ending,270,875,470);ctx.fillText(ending,270,875,470);}
 ctx.font="bold 14px Arial";ctx.fillStyle="rgba(255,255,255,.8)";ctx.fillText("@OMNIX",270,925);
}
function drawPreview(){drawFrame(0,0);}
$("refreshPreview").onclick=drawPreview;
["caption","ending"].forEach(id=>$(id).addEventListener("input",drawPreview));
$("searchImages").onclick=async()=>{
 const query=$("searchQuery").value.trim();if(!query){say("Enter a topic to search Wikimedia Commons.");return;}
 const button=$("searchImages");button.disabled=true;$("searchResults").replaceChildren();say("Searching Wikimedia Commons…");
 try{
  const url="https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch="+encodeURIComponent("filetype:bitmap "+query)+"&gsrnamespace=6&gsrlimit=9&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=500&format=json&origin=*";
  const res=await fetch(url);if(!res.ok)throw new Error("Commons search returned HTTP "+res.status);
  const data=await res.json();const pages=Object.values(data.query?.pages||{});
  searchHits=pages.map(p=>{const info=p.imageinfo?.[0]||{},meta=info.extmetadata||{};return {title:p.title,url:info.thumburl||info.url,license:meta.LicenseShortName?.value||"Licence not stated",licenseUrl:meta.LicenseUrl?.value||"",artist:meta.Artist?.value||"",credit:meta.Credit?.value||"",sourceUrl:"https://commons.wikimedia.org/wiki/"+encodeURIComponent(p.title.replace(/ /g,"_"))};}).filter(x=>x.url);
  const root=$("searchResults");root.replaceChildren();
  searchHits.forEach((hit,i)=>{const card=document.createElement("div");card.className="result";const img=document.createElement("img");img.loading="lazy";img.src=hit.url;img.alt=hit.title;const info=document.createElement("div");const name=document.createElement("small");name.textContent=hit.title.replace(/^File:/,"");const lic=document.createElement("small");lic.textContent="Licence: "+hit.license;const btn=document.createElement("button");btn.className="btn";btn.textContent="Use image";btn.onclick=()=>addAsset(hit.url,hit.title.replace(/^File:/,""),hit.license,hit.artist,hit.sourceUrl,hit.licenseUrl);info.append(name,lic,btn);card.append(img,info);root.append(card);});
  say(searchHits.length?"Found "+searchHits.length+" Commons images. Check each licence before publishing.":"No matching Commons images found.",searchHits.length?"good":"warn");
 }catch(e){say("Image search failed: "+e.message,"warn");}
 finally{button.disabled=false;}
};
function parseJson(text){
 const raw=String(text||"").replace(/^\s*\x60\x60\x60(?:json)?/i,"").replace(/\x60\x60\x60\s*$/,"").trim();
 const start=raw.indexOf("{"),end=raw.lastIndexOf("}");if(start<0||end<start)throw new Error("OMNIX did not return structured metadata. Try again.");return JSON.parse(raw.slice(start,end+1));
}
$("aiWrite").onclick=async()=>{
 const topic=$("topic").value.trim(),caption=$("caption").value.trim();
 if(!topic&&!caption){say("Add a topic or a rough caption first.");return;}
 if(!window.omnixMemeAuth?.user){say("Sign in to OMNIX first, then return to Meme Studio.","warn");return;}
 const btn=$("aiWrite");btn.disabled=true;say("OMNIX is writing caption and YouTube details…");
 try{
  const token=await window.omnixMemeAuth.getToken();
  if(!assets.length)throw new Error("Add at least one photo so OMNIX can understand the image.");
  const prompt="Create original, concise, funny, relatable meme copy for a YouTube Short using the visible image content. Topic/context from the user: "+topic+". Existing caption idea: "+caption+". Ending idea: "+$("ending").value+". Format: "+mode+". Return ONLY valid JSON with keys caption, ending, title, description, hashtags, tags. Caption should be punchy and readable on a phone. Title max 85 characters. Description 1-2 short sentences. Hashtags 3-5 relevant hashtags including #Shorts. Tags as comma-separated text. Avoid copyrighted quotes, slurs, harassment, and jokes targeting protected traits.";
  const images=await Promise.all(assets.slice(0,4).map(async asset=>{
   const temp=document.createElement("canvas"),max=768,scale=Math.min(1,max/Math.max(asset.img.naturalWidth,asset.img.naturalHeight));
   temp.width=Math.max(1,Math.round(asset.img.naturalWidth*scale));temp.height=Math.max(1,Math.round(asset.img.naturalHeight*scale));
   const c=temp.getContext("2d");c.drawImage(asset.img,0,0,temp.width,temp.height);
   const dataUrl=temp.toDataURL("image/jpeg",.76);
   return {mimeType:"image/jpeg",data:dataUrl.split(",")[1]};
  }));
  const response=await fetch(API_URL+"/meme/analyze",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},body:JSON.stringify({prompt,images}),cache:"no-store"});
  const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"OMNIX image analysis failed.");
  const result=parseJson(data.reply);
  $("caption").value=safe(result.caption,500);$("ending").value=safe(result.ending,160);$("title").value=safe(result.title,100);$("description").value=safe(result.description,2000);$("hashtags").value=safe(result.hashtags,300);$("tags").value=safe(result.tags,500);
  const credits=assets.filter(a=>a.sourceUrl).map(a=>a.name+" — "+(a.credit||"creator not listed")+", "+a.license+"; "+a.sourceUrl+(a.licenseUrl?" · licence: "+a.licenseUrl:""));
  if(credits.length)$("description").value+="\n\nImage credits / licence details (verify before publishing):\n"+credits.join("\n");
  drawPreview();say("OMNIX prepared your caption and YouTube metadata. Review and edit before use.","good");
 }catch(e){say(e.message,"warn");}
 finally{btn.disabled=false;}
};
$("saveDraft").onclick=()=>{
 const draft={mode,topic:$("topic").value,caption:$("caption").value,ending:$("ending").value,title:$("title").value,description:$("description").value,hashtags:$("hashtags").value,tags:$("tags").value,savedAt:new Date().toISOString()};
 try{localStorage.setItem("omnix_meme_draft",JSON.stringify(draft));say("Draft saved on this device.","good");}catch{say("Could not save draft in this browser.","warn");}
};
$("copyMetadata").onclick=async()=>{
 const text=["Title: "+$("title").value,"Description: "+$("description").value,"Hashtags: "+$("hashtags").value,"Tags: "+$("tags").value].join("\n");
 try{await navigator.clipboard.writeText(text);say("YouTube details copied.","good");}catch{say("Clipboard permission unavailable.","warn");}
};
function supportedMime(){return ["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(type=>window.MediaRecorder&&MediaRecorder.isTypeSupported(type))||"";}
$("exportVideo").onclick=async()=>{
 if(!assets.length){sayRender("Add at least one photo first.","warn");return;}
 if(!window.MediaRecorder||!canvas.captureStream){sayRender("This browser does not support video rendering. Try a current Chrome browser.","warn");return;}
 const mime=supportedMime();if(!mime){sayRender("No supported WebM encoder was found in this browser.","warn");return;}
 const button=$("exportVideo");button.disabled=true;$("downloadArea").replaceChildren();sayRender("Rendering your Short on this device…");
 const stream=canvas.captureStream(30),chunks=[];let recorder;
 try{
  recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4500000});
  const stopped=new Promise((resolve,reject)=>{recorder.onstop=resolve;recorder.onerror=()=>reject(new Error("Video rendering failed."));});
  recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
  recorder.start(500);
  const count=mode==="animated"?1:Math.min(assets.length,6),duration=mode==="animated"?7000:Math.max(2500,count*2500),started=performance.now();
  const tick=now=>{
   const elapsed=now-started;const slideDuration=duration/count;const idx=Math.min(count-1,Math.floor(elapsed/slideDuration));const local=(elapsed%slideDuration)/slideDuration;
   drawFrame(idx,local);
   if(elapsed<duration)requestAnimationFrame(tick);else recorder.stop();
  };
  requestAnimationFrame(tick);await stopped;
  stream.getTracks().forEach(t=>t.stop());renderBlob=new Blob(chunks,{type:mime});if(renderUrl)URL.revokeObjectURL(renderUrl);renderUrl=URL.createObjectURL(renderBlob);
  const video=document.createElement("video");video.controls=true;video.playsInline=true;video.src=renderUrl;video.style.width="100%";video.style.maxHeight="360px";video.style.marginTop="10px";
  const link=document.createElement("a");link.href=renderUrl;link.download="omnix-meme-short.webm";link.className="btn primary";link.textContent="Download finished Short";
  $("downloadArea").append(video,link);sayRender("Rendered successfully · "+(renderBlob.size/1024/1024).toFixed(1)+" MB · WebM","good");drawPreview();
 }catch(e){stream.getTracks().forEach(t=>t.stop());sayRender(e.message||"Could not render video.","warn");}
 finally{button.disabled=false;}
};
try{
 const saved=JSON.parse(localStorage.getItem("omnix_meme_draft")||"null");
 if(saved){for(const id of ["topic","caption","ending","title","description","hashtags","tags"])if(saved[id]!=null)$(id).value=saved[id];mode=saved.mode||"animated";document.querySelectorAll("[data-mode]").forEach(b=>b.classList.toggle("active",b.dataset.mode===mode));say("Previous draft restored. Re-add your photos to continue.");}
}catch{}
drawPreview();
})();