// Authenticated photo portfolio uploads. Listings stay pending until reviewed; no sales or payouts are processed.
(() => {
 document.addEventListener("DOMContentLoaded",()=>{
  const section=document.getElementById("earn"),client=window.omnihubSupabase;if(!section)return;
  const panel=document.createElement("div");panel.className="card";panel.style.marginTop="18px";
  panel.innerHTML='<h3>Upload a photo portfolio listing</h3><p>Upload an original JPG, PNG or WebP image (maximum 10 MB). Listings are saved as pending review. No buyer checkout or creator payout is available yet.</p><form id="omniPhotoForm" style="display:grid;gap:9px"><label for="omniPhotoFile">Photo</label><input id="omniPhotoFile" type="file" accept="image/jpeg,image/png,image/webp" required><label for="omniPhotoTitle">Title</label><input id="omniPhotoTitle" maxlength="120" required><label for="omniPhotoDescription">Description</label><textarea id="omniPhotoDescription" rows="3" maxlength="1500"></textarea><label for="omniPhotoPrice">Proposed price</label><input id="omniPhotoPrice" type="number" min="0.01" max="999999" step="0.01" required><label for="omniPhotoCurrency">Currency</label><select id="omniPhotoCurrency"><option>USD</option><option>MYR</option><option>BDT</option><option>EUR</option><option>GBP</option></select><button class="primary" type="submit">Upload and submit listing</button></form><p id="omniPhotoStatus" role="status" aria-live="polite"></p><div id="omniPhotoHistory"></div>';
  section.appendChild(panel);const form=panel.querySelector("#omniPhotoForm"),status=panel.querySelector("#omniPhotoStatus"),history=panel.querySelector("#omniPhotoHistory");
  async function load(){if(!client)return;const {data,error}=await client.from("photo_listings").select("title,price,currency,status,created_at").order("created_at",{ascending:false}).limit(12);history.replaceChildren();if(error){status.textContent="Photo listings need the feature upgrade SQL.";return;}if(!data?.length)return;const h=document.createElement("h4");h.textContent="Your photo listings";history.appendChild(h);data.forEach(row=>{const p=document.createElement("p");p.textContent=row.title+" · "+row.price+" "+row.currency+" · "+row.status;history.appendChild(p);});}
  form.addEventListener("submit",async event=>{event.preventDefault();if(!client){status.textContent="Photo storage is not connected.";return;}const {data,error}=await client.auth.getUser();if(error||!data.user){status.textContent="Please sign in before uploading.";return;}const file=form.querySelector("#omniPhotoFile").files[0];if(!file){status.textContent="Choose a photo first.";return;}if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>10*1024*1024){status.textContent="Use JPG, PNG or WebP up to 10 MB.";return;}const title=form.querySelector("#omniPhotoTitle").value.trim(),price=Number(form.querySelector("#omniPhotoPrice").value),currency=form.querySelector("#omniPhotoCurrency").value;if(title.length<2||!Number.isFinite(price)||price<=0){status.textContent="Enter a title and a price above zero.";return;}const button=form.querySelector("button[type=submit]");button.disabled=true;status.textContent="Uploading photo…";const safeName=file.name.toLowerCase().replace(/[^a-z0-9._-]+/g,"-").slice(-90);const path=data.user.id+"/"+crypto.randomUUID()+"-"+safeName;try{const {error:uploadError}=await client.storage.from("omnihub-photos").upload(path,file,{contentType:file.type,upsert:false});if(uploadError)throw uploadError;const {error:insertError}=await client.from("photo_listings").insert({user_id:data.user.id,title,description:form.querySelector("#omniPhotoDescription").value.trim(),image_path:path,price,currency,status:"pending"});if(insertError){await client.storage.from("omnihub-photos").remove([path]);throw insertError;}const {data:signedData,error:signedError}=await client.storage.from("omnihub-photos").createSignedUrl(path,3600);form.reset();status.textContent="Photo uploaded and submitted for review. This is not a sale; no payment or payout was made.";if(!signedError&&signedData?.signedUrl){const img=document.createElement("img");img.src=signedData.signedUrl;img.alt=title;img.loading="lazy";img.style.cssText="max-width:180px;border-radius:12px;margin-top:10px";status.appendChild(img);}await load();}catch(err){status.textContent="Photo listing failed: "+(err.message||"Check storage setup.");}finally{button.disabled=false;}});
  client?.auth.getUser().then(({data})=>{if(data.user)load();});
 });
})();

/* Searchable free-photo catalogue powered by Openverse. Images remain hosted by their original providers. */
(() => {
 document.addEventListener("DOMContentLoaded", () => {
  const root=document.getElementById("photo-market");
  if(!root) return;
  const form=root.querySelector("#photoMarketSearch"),queryInput=root.querySelector("#photoMarketQuery");
  const grid=root.querySelector("#photoMarketGrid"),status=root.querySelector("#photoMarketStatus");
  const count=root.querySelector("#photoMarketCount"),pageLabel=root.querySelector("#photoMarketPage");
  const prev=root.querySelector("#photoMarketPrev"),next=root.querySelector("#photoMarketNext");
  let query="",page=1,pageCount=1,loading=false;
  const esc=value=>String(value||"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  function card(item){
   const title=esc(item.title||"Untitled photo"),creator=esc(item.creator||"Creator not listed");
   const license=esc((item.license||"").toUpperCase()+(item.license_version?" "+item.license_version:""));
   const image=item.thumbnail||item.url,source=item.foreign_landing_url||item.detail_url||item.url;
   const attribution=esc(item.attribution||((item.title||"Image")+" by "+(item.creator||"Unknown creator")+" · "+(item.license||"Check license")));
   const downloadable=item.url||source;
   return '<article class="photo-market-card"><a class="photo-market-image" href="'+esc(source)+'" target="_blank" rel="noopener noreferrer" aria-label="মূল ছবি ও লাইসেন্স দেখুন"><img src="'+esc(image)+'" alt="'+title+'" loading="lazy" referrerpolicy="no-referrer"></a><div class="photo-market-info"><h4>'+title+'</h4><p>ছবির নির্মাতা: '+creator+'</p><p class="photo-market-license">লাইসেন্স: '+(license||"মূল উৎসে যাচাই করুন")+'</p><div class="photo-market-actions"><a class="secondary" href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">উৎস ও লাইসেন্স</a><a class="primary" href="'+esc(downloadable)+'" target="_blank" rel="noopener noreferrer" download>ফ্রি ছবি নিন</a></div><small>'+attribution+'</small></div></article>';
  }
  async function search(nextPage=1){
   if(loading||!query)return;loading=true;page=nextPage;grid.replaceChildren();status.textContent="ছবি খোঁজা হচ্ছে…";prev.disabled=true;next.disabled=true;
   try{
    const url=new URL("https://api.openverse.org/v1/images/");
    url.searchParams.set("q",query);url.searchParams.set("page",String(page));url.searchParams.set("page_size","20");
    url.searchParams.set("license_type","commercial");url.searchParams.set("mature","false");
    const response=await fetch(url.toString(),{headers:{Accept:"application/json"}});
    if(!response.ok)throw new Error(response.status===429?"অনেক অনুরোধ হয়েছে। একটু পরে আবার চেষ্টা করুন।":"ছবির সার্ভার এখন উত্তর দিচ্ছে না।");
    const data=await response.json();pageCount=Math.max(1,Number(data.page_count)||1);
    const items=(data.results||[]).filter(item=>item.thumbnail&&(item.url||item.foreign_landing_url));
    count.textContent=(Number(data.result_count)||0).toLocaleString()+"টি ফলাফল";
    pageLabel.textContent="পৃষ্ঠা "+page+" / "+pageCount;
    if(!items.length){status.textContent="এই শব্দে ছবি পাওয়া যায়নি। অন্য শব্দ দিয়ে চেষ্টা করুন।";return;}
    grid.innerHTML=items.map(card).join("");
    status.textContent=items.length+"টি ছবি দেখানো হচ্ছে · মোট আনুমানিক "+(Number(data.result_count)||0).toLocaleString()+"টি ফলাফল।";
    prev.disabled=page<=1;next.disabled=page>=pageCount;
   }catch(error){status.textContent=error.message||"ছবি লোড করা যায়নি।";count.textContent="লোড হয়নি";}
   finally{loading=false;}
  }
  form.addEventListener("submit",event=>{event.preventDefault();query=queryInput.value.trim();if(query)search(1);});
  root.querySelectorAll("[data-photo-query]").forEach(button=>button.addEventListener("click",()=>{query=button.dataset.photoQuery;queryInput.value=query;search(1);}));
  prev.addEventListener("click",()=>{if(page>1)search(page-1);});
  next.addEventListener("click",()=>{if(page<pageCount)search(page+1);});
 });
})();
