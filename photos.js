// Authenticated photo portfolio uploads. Listings stay pending until reviewed; no sales or payouts are processed.
(() => {
 document.addEventListener("DOMContentLoaded",()=>{
  const section=document.getElementById("photo-market"),client=window.omnihubSupabase;if(!section)return;
  const panel=document.createElement("details");panel.className="photo-upload-details";
  panel.innerHTML='<summary>নিজের তোলা ছবি আপলোড / বিক্রির জন্য জমা দিন</summary><div class="photo-upload-inner"><h3>Upload a photo portfolio listing</h3><p>Upload an original JPG, PNG or WebP image (maximum 10 MB). Listings are saved as pending review. No buyer checkout or creator payout is available yet.</p><form id="omniPhotoForm" style="display:grid;gap:9px"><label for="omniPhotoFile">Photo</label><input id="omniPhotoFile" type="file" accept="image/jpeg,image/png,image/webp" required><label for="omniPhotoTitle">Title</label><input id="omniPhotoTitle" maxlength="120" required><label for="omniPhotoDescription">Description</label><textarea id="omniPhotoDescription" rows="3" maxlength="1500"></textarea><label for="omniPhotoPrice">Proposed price</label><input id="omniPhotoPrice" type="number" min="0.01" max="999999" step="0.01" required><label for="omniPhotoCurrency">Currency</label><select id="omniPhotoCurrency"><option>USD</option><option>MYR</option><option>BDT</option><option>EUR</option><option>GBP</option></select><button class="primary" type="submit">Upload and submit listing</button></form><p id="omniPhotoStatus" role="status" aria-live="polite"></p><div id="omniPhotoHistory"></div></div>';
  section.appendChild(panel);const form=panel.querySelector("#omniPhotoForm"),status=panel.querySelector("#omniPhotoStatus"),history=panel.querySelector("#omniPhotoHistory");
  async function load(){if(!client)return;const {data,error}=await client.from("photo_listings").select("title,price,currency,status,created_at").order("created_at",{ascending:false}).limit(12);history.replaceChildren();if(error){status.textContent="Photo listings need the feature upgrade SQL.";return;}if(!data?.length)return;const h=document.createElement("h4");h.textContent="Your photo listings";history.appendChild(h);data.forEach(row=>{const p=document.createElement("p");p.textContent=row.title+" · "+row.price+" "+row.currency+" · "+row.status;history.appendChild(p);});}
  form.addEventListener("submit",async event=>{event.preventDefault();if(!client){status.textContent="Photo storage is not connected.";return;}const {data,error}=await client.auth.getUser();if(error||!data.user){status.textContent="Please sign in before uploading.";return;}const file=form.querySelector("#omniPhotoFile").files[0];if(!file){status.textContent="Choose a photo first.";return;}if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>10*1024*1024){status.textContent="Use JPG, PNG or WebP up to 10 MB.";return;}const title=form.querySelector("#omniPhotoTitle").value.trim(),price=Number(form.querySelector("#omniPhotoPrice").value),currency=form.querySelector("#omniPhotoCurrency").value;if(title.length<2||!Number.isFinite(price)||price<=0){status.textContent="Enter a title and a price above zero.";return;}const button=form.querySelector("button[type=submit]");button.disabled=true;status.textContent="Uploading photo…";const safeName=file.name.toLowerCase().replace(/[^a-z0-9._-]+/g,"-").slice(-90);const path=data.user.id+"/"+crypto.randomUUID()+"-"+safeName;try{const {error:uploadError}=await client.storage.from("omnihub-photos").upload(path,file,{contentType:file.type,upsert:false});if(uploadError)throw uploadError;const {error:insertError}=await client.from("photo_listings").insert({user_id:data.user.id,title,description:form.querySelector("#omniPhotoDescription").value.trim(),image_path:path,price,currency,status:"pending"});if(insertError){await client.storage.from("omnihub-photos").remove([path]);throw insertError;}const {data:signedData,error:signedError}=await client.storage.from("omnihub-photos").createSignedUrl(path,3600);form.reset();status.textContent="Photo uploaded and submitted for review. This is not a sale; no payment or payout was made.";if(!signedError&&signedData?.signedUrl){const img=document.createElement("img");img.src=signedData.signedUrl;img.alt=title;img.loading="lazy";img.style.cssText="max-width:180px;border-radius:12px;margin-top:10px";status.appendChild(img);}await load();}catch(err){status.textContent="Photo listing failed: "+(err.message||"Check storage setup.");}finally{button.disabled=false;}});
  client?.auth.getUser().then(({data})=>{if(data.user)load();});
 });
})();

/* Searchable, paginated free-photo library: Openverse + Wikimedia Commons. */
(() => {
 document.addEventListener("DOMContentLoaded", () => {
  const root=document.getElementById("photo-market"); if(!root)return;
  const form=root.querySelector("#photoMarketSearch"),input=root.querySelector("#photoMarketQuery");
  const grid=root.querySelector("#photoMarketGrid"),status=root.querySelector("#photoMarketStatus");
  const count=root.querySelector("#photoMarketCount"),pageLabel=root.querySelector("#photoMarketPage");
  const prev=root.querySelector("#photoMarketPrev"),next=root.querySelector("#photoMarketNext");
  let query="",loading=false,rerun=false,provider="openverse",openversePage=1,openversePageCount=1;
  let commonsContinue=null,commonsPage=0,history=[],historyIndex=-1;
  const esc=v=>String(v||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function renderCard(x){
   const title=esc(x.title),creator=esc(x.creator||"নির্মাতার তথ্য দেখুন"),license=esc(x.license||"মূল উৎসে যাচাই করুন");
   const image=esc(x.image),source=esc(x.source||x.image),download=esc(x.download||x.image),credit=esc(x.credit||"মূল উৎসে ছবির শর্ত দেখুন");
   return '<article class="photo-market-card"><button class="photo-market-image photo-preview-trigger" type="button" data-preview-image="'+image+'" data-preview-title="'+title+'" data-preview-creator="'+creator+'" data-preview-license="'+license+'" data-preview-source="'+source+'" data-preview-download="'+download+'" aria-label="ছবিটি বড় করে দেখুন"><img src="'+image+'" alt="'+title+'" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentElement.parentElement.remove()"><span class="photo-preview-hint">ছবি বড় করে দেখুন</span></button><div class="photo-market-info"><h4>'+title+'</h4><p>ছবির নির্মাতা: '+creator+'</p><p class="photo-market-license">লাইসেন্স: '+license+'</p><div class="photo-market-actions"><a class="secondary" href="'+source+'" target="_blank" rel="noopener noreferrer">উৎস ও লাইসেন্স</a><a class="primary" href="'+download+'" target="_blank" rel="noopener noreferrer">ছবি খুলুন / সংরক্ষণ</a></div><small>'+credit+'</small></div></article>'
  }
  async function fetchOpenverse(p){
   const u=new URL("https://api.openverse.org/v1/images/");
   u.searchParams.set("q",query);u.searchParams.set("page",String(p));u.searchParams.set("page_size","20");u.searchParams.set("mature","false");
   const r=await fetch(u.toString(),{headers:{Accept:"application/json"}});
   if(!r.ok)throw new Error("Openverse "+r.status);
   const d=await r.json();
   const items=(d.results||[]).filter(x=>x.thumbnail&&(x.url||x.foreign_landing_url)).map(x=>({
    title:x.title||"Untitled photo",creator:x.creator,
    license:[x.license,x.license_version].filter(Boolean).join(" ").toUpperCase(),
    image:x.thumbnail,download:x.url||x.thumbnail,
    source:x.foreign_landing_url||x.detail_url||x.url||x.thumbnail,credit:x.attribution
   }));
   return {items,pageCount:Number(d.page_count)||1};
  }
  // Load three API pages together so a category opens with up to 60 results.
  async function fetchOpenverseBatch(startPage){
   const pages=[startPage,startPage+1,startPage+2].filter(p=>p<=openversePageCount||openversePageCount===1);
   const results=await Promise.all(pages.map(fetchOpenverse));
   const unique=new Map();
   results.flatMap(x=>x.items).forEach(item=>{if(!unique.has(item.image))unique.set(item.image,item);});
   return {items:[...unique.values()],pageCount:Math.max(1,...results.map(x=>x.pageCount))};
  }
  async function fetchCommons(){
   const u=new URL("https://commons.wikimedia.org/w/api.php");
   const params={action:"query",format:"json",origin:"*",generator:"search",gsrsearch:"filetype:bitmap "+query,gsrnamespace:"6",gsrlimit:"20",prop:"imageinfo",iiprop:"url|extmetadata",iiurlwidth:"640"};
   if(commonsContinue)Object.assign(params,commonsContinue);
   Object.entries(params).forEach(([k,v])=>u.searchParams.set(k,String(v)));
   const r=await fetch(u.toString());
   if(!r.ok)throw new Error("Wikimedia Commons "+r.status);
   const d=await r.json(),pages=Object.values(d.query?.pages||{});
   commonsContinue=d.continue||null;commonsPage++;
   const items=pages.filter(z=>z.imageinfo?.[0]?.thumburl||z.imageinfo?.[0]?.url).map(z=>{
    const info=z.imageinfo[0],meta=info.extmetadata||{};
    const clean=v=>String(v?.value||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
    const license=clean(meta.LicenseShortName)||clean(meta.UsageTerms)||"উৎসে যাচাই করুন";
    const creator=clean(meta.Artist)||"Wikimedia contributor";
    return {title:z.title.replace(/^File:/,""),creator,license,image:info.thumburl||info.url,download:info.url,source:info.descriptionurl||"https://commons.wikimedia.org",credit:creator+" · "+license};
   });
   return {items,hasMore:!!commonsContinue};
  }
  function showPage(entry,index){
   grid.innerHTML=entry.items.map(renderCard).join("");
   count.textContent=entry.items.length+"টি ছবি";
   pageLabel.textContent=entry.label;
   status.textContent=entry.items.length+"টি ছবি পাওয়া গেছে। আরও দেখতে পরের পৃষ্ঠা চাপুন; ছবি মূল উৎস থেকে লোড হয়।";
   prev.disabled=index===0;next.disabled=!entry.hasMore;
  }
  async function search(reset=true){
   if(!query)return;if(loading){rerun=true;return;}
   loading=true;
   if(reset){history=[];historyIndex=-1;provider="openverse";openversePage=1;openversePageCount=1;commonsContinue=null;commonsPage=0;}
   grid.replaceChildren();status.textContent="অনলাইন ছবির সংগ্রহ থেকে খোঁজা হচ্ছে…";prev.disabled=next.disabled=true;
   try{
    let result,entry;
    if(provider==="openverse"){
     try{
      result=await fetchOpenverseBatch(openversePage);
      if(result.items.length){
       openversePageCount=result.pageCount;
       entry={items:result.items,label:"Openverse · ছবি "+((openversePage-1)*20+1)+"–"+((openversePage-1)*20+result.items.length),hasMore:openversePage+2<openversePageCount};
      }else{provider="commons";result=await fetchCommons();entry={items:result.items,label:"Wikimedia Commons · পৃষ্ঠা "+commonsPage,hasMore:result.hasMore};}
     }catch(error){
      if(openversePage>1)throw error;
      provider="commons";result=await fetchCommons();entry={items:result.items,label:"Wikimedia Commons · পৃষ্ঠা "+commonsPage,hasMore:result.hasMore};
     }
    }else{
     result=await fetchCommons();entry={items:result.items,label:"Wikimedia Commons · পৃষ্ঠা "+commonsPage,hasMore:result.hasMore};
    }
    if(!entry.items.length){
     status.textContent="এই ক্যাটাগরিতে আপাতত আর ছবি পাওয়া যায়নি। অন্য ক্যাটাগরি বা সার্চ শব্দ চেষ্টা করুন।";
     count.textContent="০টি ছবি";pageLabel.textContent="আরও ফলাফল নেই";return;
    }
    history=history.slice(0,historyIndex+1);history.push(entry);historyIndex=history.length-1;showPage(entry,historyIndex);
   }catch(e){
    status.textContent="ছবি লোড হয়নি: "+(e.message||"ইন্টারনেট সংযোগ পরীক্ষা করুন");
    count.textContent="লোড হয়নি";
   }finally{loading=false;if(rerun){rerun=false;search(true);}}
  }
  form.addEventListener("submit",e=>{e.preventDefault();query=input.value.trim();if(query)search(true);});
  const categoryButtons=[...root.querySelectorAll("[data-photo-query]")];
  categoryButtons.forEach(b=>{
   const badge=document.createElement("small");badge.className="photo-category-count";badge.textContent=" · ছবি গণনা হচ্ছে";badge.setAttribute("aria-label","ছবির সংখ্যা গণনা হচ্ছে");b.appendChild(badge);
   b.addEventListener("click",()=>{
    query=b.dataset.photoQuery==="all"?"nature | mountain | river | forest | waterfall | ocean | wildlife | flower | travel":b.dataset.photoQuery;
    input.value=query;search(true);
   });
  });
  // Live totals come from Openverse; no fixed or invented numbers.
  async function loadCategoryCount(button){
   const badge=button.querySelector(".photo-category-count");
   const q=button.dataset.photoQuery==="all"?"nature | mountain | river | forest | waterfall | ocean | wildlife | flower | travel":button.dataset.photoQuery;
   try{
    const u=new URL("https://api.openverse.org/v1/images/");u.searchParams.set("q",q);u.searchParams.set("page","1");u.searchParams.set("page_size","1");u.searchParams.set("mature","false");
    const r=await fetch(u.toString(),{headers:{Accept:"application/json"}});if(!r.ok)throw new Error("count unavailable");
    const data=await r.json();const total=Number(data.result_count);if(!Number.isFinite(total))throw new Error("count unavailable");
    badge.textContent=" · "+total.toLocaleString("bn-BD")+"টি ছবি";badge.setAttribute("aria-label","মোট "+total+"টি ছবি");
   }catch(_){badge.textContent=" · সংখ্যা পাওয়া যায়নি";badge.setAttribute("aria-label","এই মুহূর্তে ছবির সংখ্যা পাওয়া যায়নি");}
  }
  (async()=>{for(let i=0;i<categoryButtons.length;i+=2){await Promise.all(categoryButtons.slice(i,i+2).map(loadCategoryCount));if(i+2<categoryButtons.length)await new Promise(resolve=>setTimeout(resolve,350));}})();
  prev.addEventListener("click",()=>{if(loading||historyIndex<=0)return;historyIndex--;showPage(history[historyIndex],historyIndex);});
  next.addEventListener("click",()=>{
   if(loading||next.disabled)return;
   if(historyIndex<history.length-1){historyIndex++;showPage(history[historyIndex],historyIndex);return;}
   if(provider==="openverse"&&openversePage+2<openversePageCount){openversePage+=3;search(false);}
   else{provider="commons";search(false);}
  });

  const viewer=document.createElement("div");
  viewer.className="photo-viewer";viewer.hidden=true;
  viewer.innerHTML='<div class="photo-viewer-backdrop" data-viewer-close></div><section class="photo-viewer-dialog" role="dialog" aria-modal="true" aria-label="ছবি দেখুন"><button type="button" class="photo-viewer-close" data-viewer-close aria-label="বন্ধ করুন">×</button><img class="photo-viewer-image" alt=""><div class="photo-viewer-caption"><h3 class="photo-viewer-title"></h3><p class="photo-viewer-meta"></p><p class="photo-viewer-license"></p><div class="photo-viewer-actions"><a class="secondary photo-viewer-source" target="_blank" rel="noopener noreferrer">মূল উৎস ও লাইসেন্স</a><a class="primary photo-viewer-download" target="_blank" rel="noopener noreferrer">ছবি খুলুন / সংরক্ষণ</a></div></div></section>';
  root.appendChild(viewer);
  const closeViewer=()=>{viewer.hidden=true;document.body.classList.remove("photo-viewer-open");};
  root.addEventListener("click",e=>{
   const trigger=e.target.closest(".photo-preview-trigger");
   if(trigger){
    const d=trigger.dataset;
    viewer.querySelector(".photo-viewer-image").src=d.previewImage;
    viewer.querySelector(".photo-viewer-image").alt=d.previewTitle;
    viewer.querySelector(".photo-viewer-title").textContent=d.previewTitle;
    viewer.querySelector(".photo-viewer-meta").textContent="নির্মাতা: "+(d.previewCreator||"তথ্য দেওয়া নেই");
    viewer.querySelector(".photo-viewer-license").textContent="লাইসেন্স: "+(d.previewLicense||"মূল উৎসে যাচাই করুন");
    viewer.querySelector(".photo-viewer-source").href=d.previewSource;
    viewer.querySelector(".photo-viewer-download").href=d.previewDownload;
    viewer.hidden=false;document.body.classList.add("photo-viewer-open");
   }
   if(e.target.closest("[data-viewer-close]"))closeViewer();
  });
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!viewer.hidden)closeViewer();});
  query="nature landscape";input.value=query;search(true);
 });
})();
