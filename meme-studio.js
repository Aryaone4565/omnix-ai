(() => {
"use strict";
const $=id=>document.getElementById(id);
const API_URL="https://omnix-brain.aryaone4565.workers.dev";
let mode="animated",assets=[],searchHits=[],renderUrl="",renderBlob=null,musicFile=null,sfxFile=null,youtubeConnected=false;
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
 const lines=wrap(caption,460,"900 43px Arial");const lineH=53;const pos=$("captionPosition")?.value||"lower";let y=(pos==="upper"?220:pos==="center"?480:660)-(lines.length*lineH)/2;
 ctx.lineWidth=5;ctx.strokeStyle="rgba(0,0,0,.85)";ctx.fillStyle="#fff";ctx.font="900 43px Arial";
 for(const line of lines){ctx.strokeText(line,270,y,470);ctx.fillText(line,270,y,470);y+=lineH;}
 if(ending){ctx.font="bold 27px Arial";ctx.lineWidth=4;ctx.strokeText(ending,270,875,470);ctx.fillText(ending,270,875,470);}
 ctx.font="bold 14px Arial";ctx.fillStyle="rgba(255,255,255,.8)";ctx.fillText("@OMNIX",270,925);
}
function drawPreview(){drawFrame(0,0);}
$("refreshPreview").onclick=drawPreview;
["caption","ending","captionPosition"].forEach(id=>$(id).addEventListener("input",drawPreview));
$("clipDuration").addEventListener("input",()=>{$("durationValue").textContent=$("clipDuration").value+" seconds";});
$("musicFile").addEventListener("change",e=>{musicFile=e.target.files?.[0]||null;say(musicFile?"Music selected: "+musicFile.name:"Music cleared.");});
$("sfxFile").addEventListener("change",e=>{sfxFile=e.target.files?.[0]||null;say(sfxFile?"Sound effect selected: "+sfxFile.name:"Sound effect cleared.");});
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
$("searchOpenverse").onclick=async()=>{
 const query=$("searchQuery").value.trim();if(!query){say("Enter a topic to search Openverse.");return;}
 const button=$("searchOpenverse");button.disabled=true;$("searchResults").replaceChildren();say("Searching Openverse for openly licensed images…");
 try{
  const url="https://api.openverse.org/v1/images/?q="+encodeURIComponent(query)+"&page_size=9&mature=false&license=cc0,by,by-sa";
  const res=await fetch(url);if(!res.ok)throw new Error("Openverse search returned HTTP "+res.status);
  const data=await res.json();
  searchHits=(data.results||[]).map(x=>({title:x.title||"Untitled image",url:x.thumbnail||x.url,license:String(x.license||"").toUpperCase()+" "+(x.license_version||""),licenseUrl:x.license_url||"",artist:x.creator||"Creator not listed",credit:x.attribution||"",sourceUrl:x.foreign_landing_url||x.detail_url||""})).filter(x=>x.url);
  const root=$("searchResults");root.replaceChildren();
  searchHits.forEach(hit=>{const card=document.createElement("div");card.className="result";const img=document.createElement("img");img.loading="lazy";img.src=hit.url;img.alt=hit.title;const info=document.createElement("div");const name=document.createElement("small");name.textContent=hit.title;const lic=document.createElement("small");lic.textContent="Licence: "+hit.license;const btn=document.createElement("button");btn.className="btn";btn.textContent="Use image";btn.onclick=()=>addAsset(hit.url,hit.title,hit.license,hit.credit||hit.artist,hit.sourceUrl,hit.licenseUrl);info.append(name,lic,btn);card.append(img,info);root.append(card);});
  say(searchHits.length?"Found "+searchHits.length+" Openverse images. Verify licence and attribution before publishing.":"No matching Openverse images found.",searchHits.length?"good":"warn");
 }catch(e){say("Openverse unavailable: "+e.message+". Try Wikimedia Commons.","warn");}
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
  const duration=Number($("clipDuration").value||8)*1000;
  let audioContext=null,audioNodes=[];
  try{
   if(musicFile||sfxFile){
    audioContext=new (window.AudioContext||window.webkitAudioContext)();
    const destination=audioContext.createMediaStreamDestination();
    stream.addTrack(destination.stream.getAudioTracks()[0]);
    const addAudio=async(file,delay=0,loop=false,volume=.7)=>{
     if(!file)return;
     const buffer=await audioContext.decodeAudioData(await file.arrayBuffer());
     const source=audioContext.createBufferSource();source.buffer=buffer;source.loop=loop;
     const gain=audioContext.createGain();gain.gain.value=volume;source.connect(gain).connect(destination);
     source.start(audioContext.currentTime+delay);audioNodes.push(source);
    };
    await addAudio(musicFile,0,true,.42);
    await addAudio(sfxFile,Math.min(1.2,duration/5000),false,.75);
   }
  }catch(audioError){sayRender("Audio mix unavailable: "+audioError.message+". Rendering without selected audio.","warn");}
  recorder.start(500);
  const count=mode==="animated"?1:Math.min(assets.length,6),started=performance.now();
  const tick=now=>{
   const elapsed=now-started;const slideDuration=duration/count;const idx=Math.min(count-1,Math.floor(elapsed/slideDuration));const local=(elapsed%slideDuration)/slideDuration;
   drawFrame(idx,local);
   if(elapsed<duration)requestAnimationFrame(tick);else recorder.stop();
  };
  requestAnimationFrame(tick);await stopped;
  audioNodes.forEach(node=>{try{node.stop()}catch{}});
  if(audioContext)await audioContext.close().catch(()=>{});
  stream.getTracks().forEach(t=>t.stop());renderBlob=new Blob(chunks,{type:mime});if(renderUrl)URL.revokeObjectURL(renderUrl);renderUrl=URL.createObjectURL(renderBlob);
  const video=document.createElement("video");video.controls=true;video.playsInline=true;video.src=renderUrl;video.style.width="100%";video.style.maxHeight="360px";video.style.marginTop="10px";
  const link=document.createElement("a");link.href=renderUrl;link.download="omnix-meme-short.webm";link.className="btn primary";link.textContent="Download finished Short";
  $("downloadArea").append(video,link);sayRender("Rendered successfully · "+(renderBlob.size/1024/1024).toFixed(1)+" MB · WebM","good");drawPreview();
 }catch(e){stream.getTracks().forEach(t=>t.stop());sayRender(e.message||"Could not render video.","warn");}
 finally{button.disabled=false;}
};
async function refreshYouTubeStatus(){
 const el=$("youtubeStatus"),button=$("refreshYouTube");
 if(!el){console.error("OMNIX Meme Studio: youtubeStatus element was not found.");return;}
 if(!window.omnixMemeAuth?.user){youtubeConnected=false;el.textContent="Sign in to OMNIX first.";el.className="status warn";updateUploadButton();return;}
 if(button){button.disabled=true;button.textContent="Checking…";}
 el.textContent="Checking YouTube connection…";
 el.className="status";
 try{
  const token=await window.omnixMemeAuth.getToken();
  const res=await fetch(API_URL+"/youtube/status",{headers:{Authorization:"Bearer "+token},cache:"no-store"});
  const data=await res.json().catch(()=>({}));
  if(!res.ok)throw new Error(data.error||"Connection check failed (HTTP "+res.status+").");
  youtubeConnected=Boolean(data.connected);
  el.textContent=youtubeConnected?"YouTube channel connected · upload permission saved.":"Not connected: Google authorization is not linked to this OMNIX account yet.";
  el.className="status "+(youtubeConnected?"good":"warn");
 }catch(e){
  youtubeConnected=false;
  el.textContent="Could not check YouTube: "+(e.message||"Network or sign-in error. Try again.");
  el.className="status warn";
 }finally{
  if(button){button.disabled=false;button.textContent="Refresh status";}
  updateUploadButton();
 }
}
function updateUploadButton(){const ready=Boolean(renderBlob&&youtubeConnected&&$("uploadCompliance").checked&&$("madeForKids").value);$("uploadYouTube").disabled=!ready;}
window.omnixMemeOnAuthChanged=user=>{const el=$("authStatus");el.textContent=user?"Signed in to OMNIX.":"Not signed in · Open OMNIX and sign in first.";el.className="status "+(user?"good":"warn");refreshYouTubeStatus();};
$("connectYouTube").onclick=async()=>{
 if(!window.omnixMemeAuth?.user){$("youtubeStatus").textContent="Sign in to OMNIX first.";return;}
 const b=$("connectYouTube");b.disabled=true;
 try{const token=await window.omnixMemeAuth.getToken();const res=await fetch(API_URL+"/youtube/oauth/start",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},body:"{}"});const data=await res.json();if(!res.ok)throw new Error(data.error||"Could not start Google authorization.");location.href=data.authorizationUrl;}
 catch(e){$("youtubeStatus").textContent=e.message;$("youtubeStatus").className="status warn";b.disabled=false;}
};
$("refreshYouTube").onclick=refreshYouTubeStatus;
$("uploadCompliance").addEventListener("change",updateUploadButton);
$("madeForKids").addEventListener("change",updateUploadButton);
$("uploadYouTube").onclick=async()=>{
 if(!renderBlob||!youtubeConnected||!$("uploadCompliance").checked||!$("madeForKids").value){$("uploadStatus").textContent="Finish rendering, connection and approval first.";return;}
 const title=$("title").value.trim();if(!title){$("uploadStatus").textContent="Add a YouTube title first.";return;}
 const b=$("uploadYouTube");b.disabled=true;$("uploadStatus").textContent="Creating YouTube upload session…";
 try{
  const token=await window.omnixMemeAuth.getToken();
  const tags=$("tags").value.split(",").map(x=>x.trim()).filter(Boolean).slice(0,20);
  const finalDescription=$("description").value+"\\n\\n"+$("hashtags").value;
  const start=await fetch(API_URL+"/youtube/upload/start",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},body:JSON.stringify({title,description:finalDescription,tags,mimeType:renderBlob.type||"video/webm",size:renderBlob.size,privacyStatus:$("privacyStatus").value,madeForKids:$("madeForKids").value==="true"})});
  const session=await start.json();if(!start.ok)throw new Error(session.error||"Could not start upload.");
  $("uploadStatus").textContent="Uploading video to YouTube… Keep this page open.";
  const uploaded=await fetch(session.uploadUrl,{method:"PUT",headers:{"Content-Type":renderBlob.type||"video/webm"},body:renderBlob});
  const video=await uploaded.json().catch(()=>({}));if(!uploaded.ok)throw new Error(video.error?.message||"YouTube upload failed (HTTP "+uploaded.status+").");
  const link=video.id?"https://youtu.be/"+video.id:"";$("uploadStatus").textContent=link?"Uploaded successfully · "+link:"YouTube accepted the upload. Check YouTube Studio for processing.";$("uploadStatus").className="status good";
  if(link){const a=document.createElement("a");a.href=link;a.target="_blank";a.rel="noopener";a.textContent="Open uploaded video";a.className="btn primary";$("uploadStatus").append(document.createElement("br"),a);}
 }catch(e){$("uploadStatus").textContent="Upload did not complete: "+e.message;$("uploadStatus").className="status warn";}
 finally{updateUploadButton();}
};
try{
 const saved=JSON.parse(localStorage.getItem("omnix_meme_draft")||"null");
 if(saved){for(const id of ["topic","caption","ending","title","description","hashtags","tags"])if(saved[id]!=null)$(id).value=saved[id];mode=saved.mode||"animated";document.querySelectorAll("[data-mode]").forEach(b=>b.classList.toggle("active",b.dataset.mode===mode));say("Previous draft restored. Re-add your photos to continue.");}
}catch{}
drawPreview();
updateUploadButton();
})();