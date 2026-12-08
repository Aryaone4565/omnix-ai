/* OMNIX Creator Studio — local draft and preview layer.
   No credentials, uploads, or external requests are handled in this first milestone. */
(() => {
  const $ = id => document.getElementById(id);
  let format = "video";
  let selectedFile = null;
  let previewUrl = null;
  const message = text => { $("message").textContent = text; };
  const fields = ["topic","title","description","tags","privacy","music"];
  const readDraft = () => Object.fromEntries(fields.map(id => [id,$(id).value]));
  const updateCount = () => $("titleCount").textContent = $("title").value.length + " / 100";
  document.querySelectorAll("[data-format]").forEach(button => button.addEventListener("click", () => {
    format = button.dataset.format;
    document.querySelectorAll("[data-format]").forEach(item => item.classList.toggle("active",item===button));
    message(format === "short" ? "YouTube Shorts format selected. Vertical 9:16 video is recommended." : "Standard YouTube video format selected.");
  }));
  $("title").addEventListener("input",updateCount);
  $("videoFile").addEventListener("change", event => {
    selectedFile = event.target.files?.[0] || null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    $("preview").replaceChildren();
    if (!selectedFile) { $("preview").textContent="No video selected"; $("fileInfo").textContent="Your selected file stays in this browser preview. It is not uploaded anywhere."; return; }
    if (!selectedFile.type.startsWith("video/")) { selectedFile=null; $("preview").textContent="Unsupported file"; return; }
    previewUrl=URL.createObjectURL(selectedFile);
    const video=document.createElement("video"); video.src=previewUrl; video.controls=true; video.playsInline=true;
    $("preview").append(video);
    $("fileInfo").textContent=selectedFile.name+" · "+(selectedFile.size/1024/1024).toFixed(1)+" MB · local preview only";
    message("Video selected locally. Nothing has been uploaded.");
  });
  $("prepare").addEventListener("click", () => {
    const topic=$("topic").value.trim();
    if (!topic) { message("Add a short description of your video first."); $("topic").focus(); return; }
    if (!$("title").value.trim()) $("title").value = (format==="short" ? "Minecraft: " : "") + topic.slice(0,85);
    if (!$("description").value.trim()) $("description").value = topic + "\n\nThanks for watching! Subscribe for more videos.\n\n#"+(format==="short"?"Shorts ":"")+"#Gaming";
    if (!$("tags").value.trim()) $("tags").value = format==="short" ? "youtube shorts, gaming, minecraft" : "gaming, minecraft, gameplay";
    updateCount();
    message("Basic draft prepared. These are editable starter suggestions, not AI-optimized metadata. Review every field before use.");
  });
  $("saveDraft").addEventListener("click", () => {
    const draft={format,...readDraft(),fileName:selectedFile?.name||"",savedAt:new Date().toISOString()};
    try { localStorage.setItem("omnix_creator_draft",JSON.stringify(draft)); message("Draft saved locally on this device."); }
    catch { message("Could not save draft in this browser."); }
  });
  $("copyDraft").addEventListener("click", async () => {
    const d={format,...readDraft()};
    const text=["OMNIX CREATOR DRAFT","Format: "+(format==="short"?"YouTube Short":"YouTube video"),"Topic: "+d.topic,"Title: "+d.title,"Description:",d.description,"Tags: "+d.tags,"Visibility: "+d.privacy,"Music plan:",d.music].join("\n");
    try { await navigator.clipboard.writeText(text); message("Draft copied to clipboard."); }
    catch { message("Clipboard permission unavailable. Use Save draft on this device instead."); }
  });
  try {
    const saved=JSON.parse(localStorage.getItem("omnix_creator_draft")||"null");
    if (saved) { fields.forEach(id=>{if(saved[id]!=null)$(id).value=saved[id];}); format=saved.format||"video"; document.querySelectorAll("[data-format]").forEach(b=>b.classList.toggle("active",b.dataset.format===format)); updateCount(); message("Previous local draft restored. Select your video again to preview it."); }
  } catch {}
})();