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

/* Searchable free-photo catalogue: Openverse first, Wikimedia Commons fallback. */
(() => {
 document.addEventListener("DOMContentLoaded", () => {
  const root=document.getElementById("photo-market"); if(!root)return;
  const form=root.querySelector("#photoMarketSearch"),input=root.querySelector("#photoMarketQuery");
  const grid=root.querySelector("#photoMarketGrid"),status=root.querySelector("#photoMarketStatus");
  const count=root.querySelector("#photoMarketCount"),pageLabel=root.querySelector("#photoMarketPage");
  const prev=root.querySelector("#photoMarketPrev"),next=root.querySelector("#photoMarketNext");
  let query="",page=1,loading=false,sourceMode="commons";
  const esc=v=>String(v||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function renderCard(x){
   const title=esc(x.title),creator=esc(x.creator||"নির্মাতার তথ্য দেখুন"),license=esc(x.license||"লাইসেন্স যাচাই করুন");
   const image=x.image,source=x.source,download=x.download||x.image,credit=esc(x.credit||"মূল উৎসে ছবির শর্ত দেখুন");
   return '<article class="photo-market-card"><a class="photo-market-image" href="'+esc(source)+'" target="_blank" rel="noopener noreferrer"><img src="'+esc(image)+'" alt="'+title+'" loading="lazy" referrerpolicy="no-referrer"></a><div class="photo-market-info"><h4>'+title+'</h4><p>ছবির নির্মাতা: '+creator+'</p><p class="photo-market-license">লাইসেন্স: '+license+'</p><div class="photo-market-actions"><a class="secondary" href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">উৎস ও লাইসেন্স</a><a class="primary" href="'+esc(download)+'" target="_blank" rel="noopener noreferrer" download>ফ্রি ছবি নিন</a></div><small>'+credit+'</small></div></article>';
  }
  async function searchCommons(q,p){
   const u=new URL("https://commons.wikimedia.org/w/api.php");
   Object.entries({action:"query",format:"json",origin:"*",generator:"search",gsrsearch:"filetype:bitmap "+q,gsrnamespace:"6",gsrlimit:"20",gsroffset:String((p-1)*20),prop:"imageinfo",iiprop:"url|extmetadata",iiurlwidth:"640"}).forEach(([k,v])=>u.searchParams.set(k,v));
   const r=await fetch(u.toString());if(!r.ok)throw new Error("Wikimedia Commons সার্ভার উত্তর দিচ্ছে না ("+r.status+")");
   const d=await r.json(),pages=Object.values(d.query?.pages||{});
   return pages.filter(z=>z.imageinfo?.[0]?.thumburl||z.imageinfo?.[0]?.url).map(z=>{
    const info=z.imageinfo[0],meta=info.extmetadata||{};
    const clean=v=>String(v?.value||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
    const license=clean(meta.LicenseShortName)||clean(meta.UsageTerms)||"উৎসে যাচাই করুন";
    const creator=clean(meta.Artist)||"Wikimedia contributor";
    return {title:z.title.replace(/^File:/,""),creator,license,image:info.thumburl||info.url,download:info.url,source:info.descriptionurl||"https://commons.wikimedia.org",credit:creator+" · "+license};
   });
  }
  async function searchOpenverse(q,p){
   const u=new URL("https://api.openverse.org/v1/images/");
   u.searchParams.set("q",q);u.searchParams.set("page",String(p));u.searchParams.set("page_size","20");u.searchParams.set("mature","false");
   const r=await fetch(u.toString(),{headers:{Accept:"application/json"}});
   if(!r.ok)throw new Error("Openverse "+r.status);
   const d=await r.json();
   return (d.results||[]).filter(x=>x.thumbnail&&(x.url||x.foreign_landing_url)).map(x=>({title:x.title||"Untitled photo",creator:x.creator,license:(x.license||"").toUpperCase()+" "+(x.license_version||""),image:x.thumbnail,download:x.url,source:x.foreign_landing_url||x.detail_url||x.url,credit:x.attribution}));
  }
  async function search(p=1){
   if(loading||!query)return;loading=true;page=p;grid.replaceChildren();status.textContent="অনুমোদিত ছবি খোঁজা হচ্ছে…";prev.disabled=next.disabled=true;
   try{
    let items=[];
    try{items=await searchOpenverse(query,p);sourceMode="openverse";}catch(e){items=[];}
    if(!items.length){items=await searchCommons(query,p);sourceMode="commons";}
    if(!items.length){status.textContent="এই শব্দে ছবি পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজুন।";count.textContent="০টি ছবি";pageLabel.textContent="পৃষ্ঠা ১";return;}
    grid.innerHTML=items.map(renderCard).join("");
    count.textContent="ছবি "+items.length+"টি";
    
    pageLabel.textContent="পৃষ্ঠা "+p+" · "+(sourceMode==="commons"?"Wikimedia Commons":"Openverse");
    status.textContent=items.length+"টি উন্মুক্ত লাইসেন্সের ছবি পাওয়া গেছে। আরও দেখতে পরের পৃষ্ঠা চাপুন।";
    prev.disabled=p<=1;next.disabled=items.length<20;
   }catch(e){status.textContent="ছবি লোড হয়নি: "+(e.message||"ইন্টারনেট সংযোগ পরীক্ষা করুন");count.textContent="লোড হয়নি";}
   finally{loading=false;}
  }
  form.addEventListener("submit",e=>{e.preventDefault();query=input.value.trim();if(query)search(1);});
  root.querySelectorAll("[data-photo-query]").forEach(b=>b.addEventListener("click",()=>{query=b.dataset.photoQuery==="all"?"nature":b.dataset.photoQuery;input.value=query;search(1);}));
  prev.addEventListener("click",()=>{if(page>1)search(page-1);});
  next.addEventListener("click",()=>{if(!loading&&!next.disabled)search(page+1);});
  query="nature landscape";input.value=query;search(1);
 });
})();
