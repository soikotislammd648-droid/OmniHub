// OmniHub Learning Portal: database-backed book catalogue, subject counts and learner stats.
(() => {
  "use strict";
  document.addEventListener("DOMContentLoaded", () => {
    const $ = id => document.getElementById(id);
    const country=$("learningCountry"), level=$("learningLevel"), subject=$("learningSubject");
    const search=$("learningBookSearch"), results=$("learningBookResults");
    const status=$("learningLibraryStatus"), resultCount=$("learningResultCount");
    const client=window.omnihubSupabase;
    const subjects=["Bangla","English","Mathematics","Science","Physics","Chemistry","Biology","ICT","Computer Science","Programming","History","Geography","Social Studies","Economics","Accounting","Business Studies","Arts","Religion & Ethics"];
    let books=[];
    const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    const setStat=(id,value)=>{const el=$(id);if(el)el.textContent=Number(value||0).toLocaleString();};
    function renderDirectory(list){
      const counts=new Map(subjects.map(s=>[s,0]));
      list.forEach(b=>counts.set(b.subject,(counts.get(b.subject)||0)+1));
      $("learningSubjectDirectory").innerHTML=subjects.map(s=>'<button type="button" class="learning-subject-item" data-subject="'+esc(s)+'"><span>'+esc(s)+'</span><span>'+((counts.get(s)||0).toLocaleString())+'</span></button>').join("");
      $("librarySubjectCount").textContent=String([...counts.values()].filter(n=>n>0).length);
    }
    function renderBooks(){
      const c=country.value, l=level.value, s=subject.value, q=search.value.trim().toLowerCase();
      const filtered=books.filter(b=>(!c||b.country===c)&&(!l||b.education_level===l)&&(!s||b.subject===s)&&(!q||[b.book_title,b.description,b.subject,b.chapter_titles].join(" ").toLowerCase().includes(q)));
      resultCount.textContent=filtered.length+"টি বই";
      if(!filtered.length){results.innerHTML='<article class="card learning-resource"><h3>এখনো কোনো বই পাওয়া যায়নি</h3><p>এই ফিল্টারে OmniHub ক্যাটালগে প্রকাশিত বই নেই। অন্য শ্রেণি/বিষয় বেছে নাও। নতুন বই যাচাই করে যুক্ত হলে এখানে দেখা যাবে।</p></article>';return;}
      results.innerHTML=filtered.map(b=>'<article class="card learning-resource"><span class="eyebrow">'+esc(b.country)+' · '+esc(b.education_level)+'</span><h3>'+esc(b.book_title)+'</h3><p>'+esc(b.description||"এই বইয়ের বিস্তারিত তথ্য শিগগির যোগ করা হবে।")+'</p><p class="book-meta">বিষয়: '+esc(b.subject)+' · ভাষা: '+esc(b.language||"উল্লেখ নেই")+(b.chapter_count!=null?' · অধ্যায়: '+esc(b.chapter_count):"")+'</p><p class="book-meta">'+esc(b.publisher||"")+'</p>'+(b.source_url?'<a class="primary" href="'+esc(b.source_url)+'" target="_blank" rel="noopener">বই পড়ুন ↗</a>':"")+'<button type="button" class="secondary learning-enroll" data-book-id="'+esc(b.id)+'">আমার পড়ার তালিকায় যোগ করুন</button></article>').join("");
    }
    async function load(){
      if(!client){
        status.textContent="লাইব্রেরি ডেটাবেস এখনো সংযুক্ত হয়নি। Supabase সেটআপ প্রয়োজন; বইয়ের সংখ্যা বা শিক্ষার্থীর সংখ্যা অনুমান করে দেখানো হচ্ছে না।";
        ["libraryBookCount","libraryCountryCount","libraryStudentCount","librarySubjectCount"].forEach(id=>setStat(id,0));
        results.innerHTML='<article class="card learning-resource"><h3>লাইব্রেরি ডেটাবেস সংযোগ প্রয়োজন</h3><p>Supabase-এ learning-library-schema.sql চালালে বইয়ের ক্যাটালগ, শিক্ষার্থীর তালিকা এবং প্রকৃত পরিসংখ্যান চালু হবে।</p></article>';renderDirectory([]);return;
      }
      status.textContent="OmniHub লাইব্রেরি থেকে বই ও পরিসংখ্যান আনা হচ্ছে…";
      const [bookRes,statsRes]=await Promise.all([
        client.from("learning_books").select("id,country,education_level,subject,book_title,description,language,publisher,source_url,chapter_count").eq("is_published",true).order("country").order("education_level").order("subject").order("book_title"),
        client.rpc("learning_library_stats")
      ]);
      if(bookRes.error){
        status.textContent="লাইব্রেরি ডেটাবেস টেবিল পাওয়া যায়নি বা অনুমতি নেই। Supabase SQL Editor-এ learning-library-schema.sql চালাতে হবে।";
        results.innerHTML='<article class="card learning-resource"><h3>ডেটাবেস সেটআপ বাকি</h3><p>'+esc(bookRes.error.message)+'</p><p>SQL schema চালানোর পর এখানে বইয়ের তালিকা ও বাস্তব সংখ্যা দেখা যাবে।</p></article>';renderDirectory([]);return;
      }
      books=bookRes.data||[];renderDirectory(books);
      const stats=Array.isArray(statsRes.data)?statsRes.data[0]:statsRes.data;
      setStat("libraryBookCount",stats?.book_count??books.length);
      setStat("libraryCountryCount",stats?.country_count??new Set(books.map(b=>b.country)).size);
      setStat("libraryStudentCount",stats?.student_count??0);
      status.textContent=statsRes.error?"বইয়ের তালিকা লোড হয়েছে; শিক্ষার্থী পরিসংখ্যানের জন্য database function সেটআপ যাচাই করুন।":"ডেটাবেস থেকে হালনাগাদ তথ্য দেখানো হচ্ছে।";
      renderBooks();
    }
    $("findLearningBooks")?.addEventListener("click",renderBooks);
    $("resetLearningFilters")?.addEventListener("click",()=>{country.value="";level.value="";subject.value="";search.value="";renderBooks();});
    $("learningSubjectDirectory")?.addEventListener("click",e=>{const btn=e.target.closest("[data-subject]");if(!btn)return;subject.value=btn.dataset.subject;renderBooks();});
    results?.addEventListener("click",async e=>{
      const btn=e.target.closest("[data-book-id]");if(!btn)return;
      if(!client){status.textContent="পড়ার তালিকায় যোগ করতে অনলাইন অ্যাকাউন্ট প্রয়োজন।";return;}
      btn.disabled=true;btn.textContent="যোগ হচ্ছে…";
      const {data:{user}}=await client.auth.getUser();
      if(!user){btn.disabled=false;btn.textContent="আমার পড়ার তালিকায় যোগ করুন";status.textContent="আগে OmniHub-এ সাইন ইন করো, তারপর বই যোগ করতে পারবে।";return;}
      const {error}=await client.from("learning_enrollments").upsert({user_id:user.id,book_id:btn.dataset.bookId},{onConflict:"user_id,book_id"});
      btn.disabled=false;btn.textContent=error?"আবার চেষ্টা করুন":"পড়ার তালিকায় যোগ হয়েছে ✓";
      if(error)status.textContent="বই যোগ করা যায়নি: "+error.message;
    });
    load().catch(err=>{status.textContent="লাইব্রেরি লোড করা যায়নি: "+(err.message||"Unknown error");});
  });
})();
