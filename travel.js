// Community travel reviews backed by Supabase (requires supabase/upgrade-features.sql).
(() => {
  "use strict";
  document.addEventListener("DOMContentLoaded", () => {
    const client = window.omnihubSupabase;
    document.querySelectorAll(".destination").forEach(card => {
      const heading = card.querySelector("h3");
      if (!heading) return;
      const slug = heading.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const area = document.createElement("div");
      area.className = "travel-community-reviews";
      area.style.cssText = "border-top:1px solid #e5e7ef;margin-top:14px;padding-top:12px";
      const summary = document.createElement("p"); summary.textContent = "Loading community reviews…";
      const list = document.createElement("div");
      const form = document.createElement("form");
      form.style.cssText = "display:grid;gap:8px;margin-top:10px";
      const rating = document.createElement("select"); rating.setAttribute("aria-label", "Your rating");
      [5,4,3,2,1].forEach(value => { const option=document.createElement("option"); option.value=String(value); option.textContent=value+" stars"; rating.appendChild(option); });
      const review = document.createElement("textarea"); review.rows=2; review.maxLength=1500; review.required=true; review.minLength=5; review.placeholder="Share an honest visitor review";
      const submit = document.createElement("button"); submit.type="submit"; submit.className="secondary"; submit.textContent="Post review";
      const status = document.createElement("p"); status.setAttribute("role","status"); status.style.fontSize="12px";
      form.append(rating,review,submit,status); area.append(summary,list,form); card.querySelector(".destination-body")?.appendChild(area);
      async function load() {
        if (!client) { summary.textContent="Community reviews require account service setup."; return; }
        const {data,error}=await client.from("travel_reviews").select("rating,review,created_at").eq("destination_slug",slug).order("created_at",{ascending:false}).limit(20);
        list.replaceChildren();
        if(error){summary.textContent="Community reviews will appear after the feature upgrade SQL is applied.";return;}
        if(!data?.length){summary.textContent="No community reviews yet.";return;}
        const average=data.reduce((sum,row)=>sum+row.rating,0)/data.length;
        summary.textContent="Community rating: "+average.toFixed(1)+" / 5 · "+data.length+" recent review(s)";
        data.forEach(row=>{const p=document.createElement("p");p.style.fontSize="13px";p.textContent="★ "+row.rating+" · "+row.review;list.appendChild(p);});
      }
      form.addEventListener("submit",async event=>{
        event.preventDefault();
        if(!client){status.textContent="Review service is not connected.";return;}
        const {data,error}=await client.auth.getUser();
        if(error||!data.user){status.textContent="Please sign in to post a review.";return;}
        submit.disabled=true;status.textContent="Posting review…";
        try{const {error:insertError}=await client.from("travel_reviews").upsert({user_id:data.user.id,destination_slug:slug,rating:Number(rating.value),review:review.value.trim()},{onConflict:"user_id,destination_slug"});if(insertError)throw insertError;review.value="";status.textContent="Your review was saved.";await load();}
        catch(err){status.textContent="Could not save review: "+(err.message||"Check feature database setup.");}
        finally{submit.disabled=false;}
      });
      load();
    });
  });
})();