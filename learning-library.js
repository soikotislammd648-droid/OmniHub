// OmniHub Learning Portal: free public starter catalogue + optional Supabase catalogue.
(() => {
  "use strict";
  document.addEventListener("DOMContentLoaded", () => {
    const $ = id => document.getElementById(id);
    const country=$("learningCountry"), level=$("learningLevel"), subject=$("learningSubject");
    const search=$("learningBookSearch"), results=$("learningBookResults");
    const status=$("learningLibraryStatus"), resultCount=$("learningResultCount");
    const client=window.omnihubSupabase;
    const subjects=["Bangla","English","Mathematics","Science","Physics","Chemistry","Biology","ICT","Computer Science","Programming","History","Geography","Social Studies","Economics","Accounting","Business Studies","Arts","Religion & Ethics"];
    const starterBooks=[{"country":"International","education_level":"Class 9","subject":"Mathematics","book_title":"Algebra 1","description":"Free online mathematics textbook from OpenStax.","language":"English","publisher":"OpenStax","source_url":"https://openstax.org/books/algebra-1/pages/1-introduction","chapter_count":null},{"country":"International","education_level":"Bachelor's Degree","subject":"Mathematics","book_title":"College Algebra 2e","description":"Open textbook with explanations, examples and practice.","language":"English","publisher":"OpenStax","source_url":"https://openstax.org/books/college-algebra-2e/pages/1-introduction","chapter_count":null},{"country":"International","education_level":"Bachelor's Degree","subject":"Mathematics","book_title":"Calculus Volume 1","description":"Free calculus textbook with worked examples and exercises.","language":"English","publisher":"OpenStax","source_url":"https://openstax.org/books/calculus-volume-1/pages/1-introduction","chapter_count":null},{"country":"International","education_level":"Bachelor's Degree","subject":"Biology","book_title":"Biology 2e","description":"Openly licensed biology textbook with full online reading.","language":"English","publisher":"OpenStax","source_url":"https://openstax.org/books/biology-2e/pages/1-introduction","chapter_count":null},{"country":"International","education_level":"Bachelor's Degree","subject":"Chemistry","book_title":"Chemistry 2e","description":"Free chemistry textbook with examples and review questions.","language":"English","publisher":"OpenStax","source_url":"https://openstax.org/books/chemistry-2e/pages/1-introduction","chapter_count":null},{"country":"International","education_level":"Bachelor's Degree","subject":"Physics","book_title":"College Physics 2e","description":"Free introductory physics textbook and exercises.","language":"English","publisher":"OpenStax","source_url":"https://openstax.org/books/college-physics-2e/pages/1-introduction","chapter_count":null},{"country":"International","education_level":"Bachelor's Degree","subject":"Computer Science","book_title":"Introduction to Python Programming","description":"Free introductory book for learning Python programming.","language":"English","publisher":"OpenStax","source_url":"https://openstax.org/books/introduction-python-programming/pages/1-introduction","chapter_count":null},{"country":"International","education_level":"Bachelor's Degree","subject":"Economics","book_title":"Principles of Economics 3e","description":"Free economics textbook with chapters and learning examples.","language":"English","publisher":"OpenStax","source_url":"https://openstax.org/books/principles-economics-3e/pages/1-introduction","chapter_count":null},{"country":"International","education_level":"Bachelor's Degree","subject":"Accounting","book_title":"Principles of Accounting, Volume 1","description":"Free financial accounting textbook.","language":"English","publisher":"OpenStax","source_url":"https://openstax.org/books/principles-financial-accounting/pages/1-why-it-matters","chapter_count":null}];
    let books=starterBooks;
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
      const filtered=books.filter(b=>(!c||b.country===c)&&(!l||b.education_level===l)&&(!s||b.subject===s)&&(!q||[b.book_title,b.description,b.subject].join(" ").toLowerCase().includes(q)));
      resultCount.textContent=filtered.length+"টি বই";
      if(!filtered.length){results.innerHTML='<article class="card learning-resource"><h3>এখনো বই যোগ করা হয়নি</h3><p>এই দেশ/শ্রেণি/বিষয়ের যাচাইকৃত উন্মুক্ত বই এখনো ক্যাটালগে নেই। বাংলাদেশি NCTB বই যাচাই করে পরের ধাপে যুক্ত করা হবে।</p></article>';return;}
      results.innerHTML=filtered.map((b,i)=>'<article class="card learning-resource"><span class="eyebrow">'+esc(b.country)+' · '+esc(b.education_level)+'</span><h3>'+esc(b.book_title)+'</h3><p>'+esc(b.description||"বিনামূল্যে অনলাইনে পড়ুন।")+'</p><p class="book-meta">বিষয়: '+esc(b.subject)+' · ভাষা: '+esc(b.language||"উল্লেখ নেই")+'</p><p class="book-meta">'+esc(b.publisher||"")+' · উন্মুক্ত অনলাইন বই</p><button type="button" class="primary book-read" data-book-index="'+i+'">বই পড়ুন বিনামূল্যে</button></article>').join("");
      results.querySelectorAll(".book-read").forEach(btn=>btn.addEventListener("click",()=>openReader(filtered[Number(btn.dataset.bookIndex)])));
    }
    async function openReader(book){
      let source=book&&(book.viewer_url||book.source_url);
      if(book&&book.storage_path&&client?.storage){
        const {data}=client.storage.from("learning-books").getPublicUrl(book.storage_path);
        if(data?.publicUrl) source=data.publicUrl;
      }
      if(!source){
        status.textContent="এই বইটির অনুমোদিত পড়ার কপি এখনো যোগ করা হয়নি।";
        return;
      }
      const dialog=$("learningReader"), frame=$("learningReaderFrame"), title=$("learningReaderTitle"), textPane=$("learningReaderText"), readerStatus=$("learningReaderStatus");
      if(!dialog||!frame||!title){
        status.textContent="OmniHub Reader পাওয়া যায়নি। পৃষ্ঠাটি রিফ্রেশ করে আবার চেষ্টা করুন.";
        return;
      }
      title.textContent=book.book_title||"বই পড়ুন";
      if(textPane){textPane.hidden=true;textPane.textContent="";}
      frame.hidden=false;
      frame.src="about:blank";
      if(readerStatus) readerStatus.textContent="বই খোলা হচ্ছে…";
      if(typeof dialog.showModal==="function") dialog.showModal();
      else {status.textContent="এই ডিভাইসে OmniHub Reader চালু করা যাচ্ছে না।";return;}
      // Plain-text public-domain editions are rendered directly in OmniHub.
      // Other licensed/publisher pages are displayed in the in-app frame.
      if(source.toLowerCase().split("?")[0].endsWith(".txt")||source.toLowerCase().split("?")[0].endsWith(".txt.utf-8")){
        try{
          const response=await fetch(source,{headers:{Accept:"text/plain"}});
          if(!response.ok) throw new Error("বইয়ের লেখা পাওয়া যায়নি");
          const body=await response.text();
          if(!dialog.open) return;
          if(textPane){textPane.textContent=body;textPane.hidden=false;frame.hidden=true;}
          if(readerStatus) readerStatus.textContent="উন্মুক্ত বইয়ের লেখা OmniHub Reader-এ দেখানো হচ্ছে।";
          return;
        }catch(error){
          if(readerStatus) readerStatus.textContent="এই বইয়ের সরাসরি লেখা আনা যায়নি; উৎসের পৃষ্ঠা Reader-এ খোলার চেষ্টা করা হচ্ছে।";
        }
      }
      frame.src=source;
      if(readerStatus) readerStatus.textContent="প্রকাশকের পৃষ্ঠা OmniHub Reader-এর ভিতরে দেখানো হচ্ছে।";
    }
    document.addEventListener("click",e=>{
      const portal=e.target.closest(".library-portal-open");
      if(portal){openReader({book_title:portal.dataset.title,source_url:portal.dataset.url});return;}
      const learningLink=e.target.closest("#learning-library a[href]");
      if(learningLink){
        const href=learningLink.getAttribute("href");
        if(href.startsWith("https://")||href.startsWith("http://")){
          e.preventDefault();
          openReader({book_title:learningLink.textContent.trim()||"Learning resource",source_url:href});
        }
      }
    });
    $("learningReaderClose")?.addEventListener("click",()=>$("learningReader").close());
    $("learningReader")?.addEventListener("close",()=>{const frame=$("learningReaderFrame");if(frame)frame.src="about:blank";const pane=$("learningReaderText");if(pane){pane.hidden=true;pane.textContent="";}});
    // Render the free catalogue immediately; remote database data is optional.
    function renderStarterCatalogue(){
      books=starterBooks;
      renderDirectory(books);
      setStat("libraryBookCount",books.length);
      setStat("libraryCountryCount",new Set(books.map(b=>b.country)).size);
      setStat("libraryStudentCount",0);
      setStat("librarySubjectCount",new Set(books.map(b=>b.subject)).size);
      renderBooks();
    }
    async function load(){
      renderStarterCatalogue();
      if(!client){
        status.textContent="বিনামূল্যের উন্মুক্ত বই প্রস্তুত। পড়তে সাইন-ইন লাগবে না।";
        return;
      }
      status.textContent="বিনামূল্যের বই দেখানো হচ্ছে; অতিরিক্ত বই খোঁজা হচ্ছে…";
      let timeoutId;
      try {
        const remote=Promise.all([
          client.from("learning_books").select("id,country,education_level,subject,book_title,description,language,publisher,source_url,viewer_url,storage_path,license_name,chapter_count").eq("is_published",true).order("country").order("education_level").order("subject").order("book_title"),
          client.rpc("learning_library_stats")
        ]);
        const timeout=new Promise((_,reject)=>{timeoutId=setTimeout(()=>reject(new Error("ডেটাবেস সংযোগে সময় বেশি লাগছে")),8000);});
        const [bookRes,statsRes]=await Promise.race([remote,timeout]);
        if(bookRes.error) throw bookRes.error;
        const dbBooks=(bookRes.data||[]).filter(b=>b.source_url);
        const byUrl=new Map();
        [...starterBooks,...dbBooks].forEach(b=>byUrl.set(b.source_url,b));
        books=[...byUrl.values()];
        const stats=Array.isArray(statsRes.data)?statsRes.data[0]:statsRes.data;
        renderDirectory(books);
        setStat("libraryBookCount",books.length);
        setStat("libraryCountryCount",new Set(books.map(b=>b.country)).size);
        setStat("libraryStudentCount",Number(stats?.student_count)||0);
        setStat("librarySubjectCount",new Set(books.map(b=>b.subject)).size);
        renderBooks();
        status.textContent="বিনামূল্যের বই সবার জন্য উন্মুক্ত। প্রকাশিত অতিরিক্ত বইও যুক্ত হয়েছে।";
      } catch(err) {
        renderStarterCatalogue();
        status.textContent="ডেটাবেসে সংযোগ হয়নি বা সেটআপ বাকি। তবে নিচের উন্মুক্ত বইগুলো এখনই পড়া যাবে; তালিকা আটকে থাকবে না.";
      } finally {
        if(timeoutId) clearTimeout(timeoutId);
      }
    }
    // Search OmniHub's own verified exam-paper catalogue (Supabase table).
    const examResults=$("examPaperResults"), examCount=$("examPaperCount"), examStatus=$("examPaperStatus");
    function examCard(p){
      const meta=[p.country,p.education_level,p.exam_name,p.board,p.subject,p.exam_year].filter(Boolean).join(" · ");
      return '<article class="card learning-resource"><span class="eyebrow">OMNIHUB QUESTION PAPER</span><h3>'+esc(p.title)+'</h3><p class="book-meta">'+esc(meta)+'</p><p>'+esc(p.description||"যাচাইকৃত পরীক্ষার প্রশ্নপত্র।")+'</p><div class="paper-actions"><button type="button" class="primary" data-paper-read="'+esc(p.id)+'">OmniHub-এ পড়ুন</button></div></article>';
    }
    async function searchExamPapers(){
      const db=window.omnihubSupabase;
      if(!db){examCount.textContent="ডেটাবেস সংযুক্ত নয়";examStatus.textContent="প্রশ্নপত্রের নিজস্ব সংগ্রহ চালু করতে Supabase-এ learning-library.sql migration চালাতে হবে।";examResults.innerHTML='<article class="card learning-resource"><p>প্রশ্নপত্রের ক্যাটালগ প্রস্তুত, কিন্তু ডেটাবেস এখনো সংযুক্ত নয়।</p></article>';return;}
      examStatus.textContent="OmniHub-এর প্রশ্নপত্র খোঁজা হচ্ছে…";
      examResults.innerHTML='<article class="card learning-resource"><p>খোঁজা হচ্ছে…</p></article>';
      try{
        let query=db.from("learning_exam_papers").select("id,country,education_level,exam_name,board,subject,exam_year,title,description,source_url,viewer_url").eq("is_published",true).order("exam_year",{ascending:false}).order("title");
        const countryValue=$("paperCountry").value, levelValue=$("paperLevel").value, examValue=$("paperExam").value.trim(), boardValue=$("paperBoard").value.trim(), subjectValue=$("paperSubject").value.trim(), yearValue=$("paperYear").value.trim();
        if(countryValue) query=query.eq("country",countryValue);
        if(levelValue) query=query.eq("education_level",levelValue);
        if(examValue) query=query.ilike("exam_name","%"+examValue+"%");
        if(boardValue) query=query.ilike("board","%"+boardValue+"%");
        if(subjectValue) query=query.ilike("subject","%"+subjectValue+"%");
        if(yearValue) query=query.eq("exam_year",Number(yearValue));
        const {data,error}=await query.limit(100);
        if(error) throw error;
        window.omniHubExamPapers=data||[];
        examCount.textContent=window.omniHubExamPapers.length.toLocaleString()+"টি প্রশ্নপত্র";
        examResults.innerHTML=window.omniHubExamPapers.length?window.omniHubExamPapers.map(examCard).join(""):'<article class="card learning-resource"><p>এই ফিল্টারে এখনো কোনো যাচাইকৃত প্রশ্নপত্র যোগ করা হয়নি।</p></article>';
        examStatus.textContent="শুধু প্রকাশিত ও যাচাইকৃত প্রশ্নপত্র দেখানো হচ্ছে। নতুন প্রশ্নপত্র যোগ হলে এখানে পাওয়া যাবে।";
      }catch(error){
        examCount.textContent="তালিকা পাওয়া যায়নি";
        examStatus.textContent="প্রশ্নপত্রের টেবিল এখনো তৈরি হয়নি অথবা সংযোগে সমস্যা হয়েছে। Supabase-এ supabase/learning-library.sql চালাতে হবে।";
        examResults.innerHTML='<article class="card learning-resource"><p>প্রশ্নব্যাংক চালু করতে ডেটাবেস সেটআপ প্রয়োজন।</p></article>';
      }
    }
    $("searchExamPapers")?.addEventListener("click",searchExamPapers);
    $("resetExamPapers")?.addEventListener("click",()=>{["paperCountry","paperLevel","paperExam","paperBoard","paperSubject","paperYear"].forEach(id=>$(id).value="");searchExamPapers();});
    examResults?.addEventListener("click",e=>{const btn=e.target.closest("[data-paper-read]");if(!btn)return;const paper=(window.omniHubExamPapers||[]).find(p=>String(p.id)===btn.dataset.paperRead);if(paper)openReader({book_title:paper.title,source_url:paper.source_url,viewer_url:paper.viewer_url});});
    searchExamPapers();

    // Live global book discovery via Open Library; results are paginated and access rights vary.
    const wideResults=$("wideBookResults"), wideCount=$("wideBookCount"), wideStatus=$("wideBookStatus"), wideMore=$("wideBookMoreBtn");
    let widePage=1, wideTotal=0, wideQueryToken=0;
    function wideBookCard(book){
      const authors=(book.author_name||[]).slice(0,2).join(", ")||"লেখক উল্লেখ নেই";
      const year=book.first_publish_year||"";
      const key=book.key||"";
      const canRead=book.ebook_access==="public"||book.ebook_access==="borrowable"||book.has_fulltext===true;
      const detail=key?"https://openlibrary.org"+key:"https://openlibrary.org/";
      const title=book.title||"শিরোনাম নেই";
      const readAction='<button type="button" class="'+(canRead?"primary":"secondary")+'" data-wide-read="'+esc(detail)+'" data-wide-title="'+esc(title)+'">'+(canRead?"পড়ার / ধার নেওয়ার পৃষ্ঠা খুলুন":"বইয়ের তথ্য দেখুন")+'</button>';
      return '<article class="card learning-resource"><span class="eyebrow">OPEN LIBRARY · '+esc(year)+'</span><h3>'+esc(title)+'</h3><p>'+esc(authors)+'</p><p class="book-meta">'+esc((book.subject||[]).slice(0,3).join(" · ")||"বিষয় উল্লেখ নেই")+'</p><div class="paper-actions">'+readAction+'<button type="button" class="secondary" data-save-wide="'+esc(detail)+'" data-save-title="'+esc(title)+'" data-save-author="'+esc(authors)+'">পরে পড়ার জন্য রাখুন ☆</button></div></article>';
    }
    async function searchWideBooks(reset=true){
      const token=++wideQueryToken;
      const term=$("wideBookSearch").value.trim();
      const levelTerm=$("wideBookLevel").value;
      const query=[term,levelTerm].filter(Boolean).join(" ")||"textbooks education";
      if(reset){widePage=1;wideTotal=0;wideResults.innerHTML='<article class="card learning-resource"><p>বিশ্বব্যাপী বই খোঁজা হচ্ছে…</p></article>';}
      wideStatus.textContent="Open Library থেকে বইয়ের তথ্য আনা হচ্ছে…";
      wideMore.hidden=true;
      try{
        const params=new URLSearchParams({q:query,page:String(widePage),limit:"50",fields:"key,title,author_name,first_publish_year,subject,ebook_access,has_fulltext"});
        const response=await fetch("https://openlibrary.org/search.json?"+params.toString(),{headers:{Accept:"application/json"}});
        if(!response.ok)throw new Error("ক্যাটালগ সার্ভার উত্তর দেয়নি");
        const data=await response.json();
        if(token!==wideQueryToken)return;
        wideTotal=Number(data.numFound)||0;
        const docs=data.docs||[];
        if(reset)wideResults.innerHTML="";
        if(docs.length)wideResults.insertAdjacentHTML("beforeend",docs.map(wideBookCard).join(""));
        wideCount.textContent=wideTotal.toLocaleString()+"টি ক্যাটালগ রেকর্ড · "+((widePage-1)*50+docs.length).toLocaleString()+"টি দেখানো";
        if(!docs.length&&reset)wideResults.innerHTML='<article class="card learning-resource"><p>এই অনুসন্ধানে বই পাওয়া যায়নি। অন্য বিষয় বা শ্রেণির নাম লিখুন।</p></article>';
        wideMore.hidden=docs.length===0||widePage*50>=wideTotal;
        wideStatus.textContent="এটি বাইরের ক্যাটালগের বইয়ের তথ্য। বইয়ের কপি, ভাষা, ধার নেওয়া বা বিনামূল্যে পড়ার অনুমতি বইভেদে আলাদা; Read বোতাম না থাকলে তথ্যের পাতায় প্রাপ্যতা দেখুন।";
      }catch(error){
        if(token!==wideQueryToken)return;
        wideCount.textContent="তথ্য পাওয়া যায়নি";
        wideStatus.textContent="এই মুহূর্তে Open Library-তে সংযোগ করা যাচ্ছে না। কিছুক্ষণ পর আবার চেষ্টা করুন।";
        if(reset)wideResults.innerHTML='<article class="card learning-resource"><p>লাইভ ক্যাটালগে সংযোগ হয়নি।</p></article>';
      }
    }
    const SAVED_BOOKS_KEY="omnihub_saved_learning_books_v1";
    function readSavedBooks(){
      try{const value=JSON.parse(localStorage.getItem(SAVED_BOOKS_KEY)||"[]");return Array.isArray(value)?value:[];}
      catch(_){return [];}
    }
    function renderSavedBooks(){
      const host=$("savedLearningBooks");
      if(!host)return;
      const saved=readSavedBooks();
      host.innerHTML=saved.length?saved.map((b,i)=>'<article class="card learning-resource"><h4>'+esc(b.title)+'</h4><p class="book-meta">'+esc(b.author||"")+'</p><div class="paper-actions"><button type="button" class="primary" data-saved-read="'+i+'">পড়ুন</button><button type="button" class="secondary" data-saved-remove="'+i+'">তালিকা থেকে সরান</button></div></article>').join(""):'<p class="book-meta">এখনো কোনো বই সংরক্ষণ করা হয়নি। বইয়ের পাশে ☆ বোতাম চাপুন।</p>';
    }
    wideResults?.addEventListener("click",e=>{
      const read=e.target.closest("[data-wide-read]");
      if(read){openReader({book_title:read.dataset.wideTitle,source_url:read.dataset.wideRead});return;}
      const save=e.target.closest("[data-save-wide]");
      if(save){
        const saved=readSavedBooks();
        const url=save.dataset.saveWide;
        if(!saved.some(b=>b.url===url)){
          saved.unshift({url,title:save.dataset.saveTitle,author:save.dataset.saveAuthor});
          try{localStorage.setItem(SAVED_BOOKS_KEY,JSON.stringify(saved.slice(0,100)));}catch(_){}
        }
        renderSavedBooks();
        save.textContent="সংরক্ষিত ✓";
        save.disabled=true;
      }
    });
    $("savedLearningBooks")?.addEventListener("click",e=>{
      const read=e.target.closest("[data-saved-read]");
      const remove=e.target.closest("[data-saved-remove]");
      const saved=readSavedBooks();
      if(read){const b=saved[Number(read.dataset.savedRead)];if(b)openReader({book_title:b.title,source_url:b.url});}
      if(remove){saved.splice(Number(remove.dataset.savedRemove),1);try{localStorage.setItem(SAVED_BOOKS_KEY,JSON.stringify(saved));}catch(_){}renderSavedBooks();}
    });
    renderSavedBooks();
    $("wideBookSearchBtn")?.addEventListener("click",()=>searchWideBooks(true));
    $("wideBookResetBtn")?.addEventListener("click",()=>{$("wideBookSearch").value="";$("wideBookLevel").value="";searchWideBooks(true);});
    $("wideBookSearch")?.addEventListener("keydown",e=>{if(e.key==="Enter")searchWideBooks(true);});
    wideMore?.addEventListener("click",()=>{widePage++;searchWideBooks(false);});
    searchWideBooks(true);

    // Search the live Project Gutenberg public-domain catalogue (32 results per page).
    const openResults=$("openBookResults"), openCount=$("openBookCount"), openStatus=$("openBookStatus"), moreOpen=$("loadMoreOpenBooks");
    let openNext=null, openTotal=0, openLoaded=0, openRequest=0;
    function openBookCard(book){
      const formats=book.formats||{};
      const readUrl=formats["text/plain; charset=utf-8"]||formats["text/plain"]||formats["text/html"]||formats["text/html; charset=utf-8"]||formats["application/epub+zip"];
      const author=(book.authors||[]).map(a=>a.name).join(", ")||"লেখক উল্লেখ নেই";
      const topics=(book.subjects||[]).slice(0,2).join(" · ");
      return '<article class="card learning-resource"><span class="eyebrow">PUBLIC DOMAIN · '+esc((book.languages||[]).join(", ").toUpperCase())+'</span><h3>'+esc(book.title)+'</h3><p>'+esc(author)+'</p><p class="book-meta">'+esc(topics||"উন্মুক্ত ডিজিটাল বই")+'</p><p class="book-meta">ডাউনলোড: '+Number(book.download_count||0).toLocaleString()+'</p>'+(readUrl?'<div class="paper-actions"><button type="button" class="primary" data-open-gutenberg="'+esc(readUrl)+'" data-book-title="'+esc(book.title)+'">OmniHub-এর ভিতরে পড়ুন</button></div>':'<span class="book-meta">অনলাইন পড়ার ফরম্যাট পাওয়া যায়নি</span>')+'</article>';
    }
    async function loadOpenBooks(append=false){
      const request=++openRequest;
      const q=$("openBookSearch")?.value.trim()||"", topic=$("openBookTopic")?.value.trim()||"", lang=$("openBookLanguage")?.value||"";
      const params=new URLSearchParams(); params.set("page_size","32"); params.set("sort","popular");
      if(q) params.set("search",q);
      if(topic) params.set("topic",topic);
      if(lang) params.set("languages",lang);
      const url=append&&openNext?openNext:"https://gutendex.com/books/?"+params.toString();
      if(!append){openResults.innerHTML='<article class="card learning-resource"><p>বই খোঁজা হচ্ছে…</p></article>';openLoaded=0;openTotal=0;}
      openStatus.textContent="উন্মুক্ত বইয়ের ক্যাটালগ থেকে তথ্য আনা হচ্ছে…";
      moreOpen.hidden=true;
      try{
        const response=await fetch(url,{headers:{Accept:"application/json"}});
        if(!response.ok) throw new Error("ক্যাটালগ সার্ভার উত্তর দেয়নি ("+response.status+")");
        const data=await response.json();
        if(request!==openRequest) return;
        openTotal=Number(data.count)||0;openNext=data.next||null;
        const items=data.results||[];
        if(!append) openResults.innerHTML="";
        if(items.length) openResults.insertAdjacentHTML("beforeend",items.map(openBookCard).join(""));
        openLoaded+=items.length;
        openCount.textContent=openTotal.toLocaleString()+"টি পাওয়া যায় · "+openLoaded.toLocaleString()+"টি দেখানো হচ্ছে";
        if(!openLoaded) openResults.innerHTML='<article class="card learning-resource"><p>এই অনুসন্ধানে বই পাওয়া যায়নি। অন্য নাম বা বিষয় দিয়ে চেষ্টা করুন।</p></article>';
        moreOpen.hidden=!openNext;
        openStatus.textContent="বইগুলো Project Gutenberg-এর উন্মুক্ত পাবলিক-ডোমেইন ক্যাটালগ থেকে এসেছে। OmniHub-এ কপি করে রাখা হয়নি; মূল উৎসে বিনামূল্যে পড়ুন।";
      }catch(error){
        if(request!==openRequest) return;
        openCount.textContent="তথ্য পাওয়া যায়নি";
        openStatus.textContent="বাহ্যিক বইয়ের ক্যাটালগে এখন সংযোগ করা যাচ্ছে না। কিছুক্ষণ পর আবার চেষ্টা করুন।";
        if(!append) openResults.innerHTML='<article class="card learning-resource"><p>এই মুহূর্তে উন্মুক্ত বইয়ের সার্ভারে সংযোগ নেই।</p></article>';
      }
    }
    openResults?.addEventListener("click",e=>{const btn=e.target.closest("[data-open-gutenberg]");if(!btn)return;openReader({book_title:btn.dataset.bookTitle,source_url:btn.dataset.openGutenberg});});
    $("searchOpenBooks")?.addEventListener("click",()=>loadOpenBooks(false));
    $("resetOpenBooks")?.addEventListener("click",()=>{$("openBookSearch").value="";$("openBookTopic").value="";$("openBookLanguage").value="";loadOpenBooks(false);});
    moreOpen?.addEventListener("click",()=>loadOpenBooks(true));
    $("openBookSearch")?.addEventListener("keydown",e=>{if(e.key==="Enter")loadOpenBooks(false);});
    $("openBookTopic")?.addEventListener("keydown",e=>{if(e.key==="Enter")loadOpenBooks(false);});
    loadOpenBooks();

    const voiceButton=$("learningVoiceBtn");
    const voiceStatus=$("learningVoiceStatus");
    if(voiceButton){
      voiceButton.addEventListener("click",()=>{
        if(!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)){
          voiceStatus.textContent="এই ব্রাউজারে ভয়েস সুবিধা নেই। Chrome দিয়ে চেষ্টা করুন।";
          return;
        }
        if(window.speechSynthesis.speaking){
          window.speechSynthesis.cancel();
          voiceButton.textContent="▶ পরিচিতি শুনুন";
          voiceStatus.textContent="ভয়েস বন্ধ করা হয়েছে";
          return;
        }
        const narration="ওমনি হাব লার্নিং লাইব্রেরিতে আপনাকে স্বাগতম। এখানে নার্সারি থেকে মাস্টার্স পর্যন্ত শেখার সুযোগ তৈরি করা হচ্ছে। বাংলা, ইংরেজি, গণিত, বিজ্ঞান, তথ্যপ্রযুক্তি এবং আরও অনেক বিষয়ের বই ও পাঠ থাকবে। দেশ, শ্রেণি এবং বিষয় বেছে নিয়ে বিনামূল্যের উন্মুক্ত বই পড়ুন। মোবাইল থেকেই শিখুন, নিজের গতিতে এগিয়ে যান। আপনার শেখার সঙ্গী, ওমনি হাব।";
        const utterance=new SpeechSynthesisUtterance(narration);
        utterance.lang="bn-BD";
        utterance.rate=0.92;
        utterance.pitch=1;
        const voices=window.speechSynthesis.getVoices();
        const bengaliVoice=voices.find(v=>/^bn([-_]|$)/i.test(v.lang));
        if(bengaliVoice) utterance.voice=bengaliVoice;
        utterance.onstart=()=>{voiceButton.textContent="■ ভয়েস বন্ধ করুন";voiceStatus.textContent=bengaliVoice?"বাংলা ভয়েস চলছে":"ডিভাইসের উপলভ্য ভয়েসে চলছে";};
        utterance.onend=()=>{voiceButton.textContent="▶ আবার শুনুন";voiceStatus.textContent="পরিচিতি শেষ";};
        utterance.onerror=()=>{voiceButton.textContent="▶ আবার শুনুন";voiceStatus.textContent="ভয়েস চালানো যায়নি। ডিভাইসের Text-to-speech সেটিংস দেখুন।";};
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
      });
    }
    $("findLearningBooks")?.addEventListener("click",renderBooks);
    $("resetLearningFilters")?.addEventListener("click",()=>{country.value="";level.value="";subject.value="";search.value="";renderBooks();});
    $("learningSubjectDirectory")?.addEventListener("click",e=>{const btn=e.target.closest("[data-subject]");if(!btn)return;subject.value=btn.dataset.subject;renderBooks();});
    load().catch(err=>{status.textContent="বইয়ের তালিকা লোড করা যায়নি: "+(err.message||"Unknown error")+"। নিচের উন্মুক্ত বইগুলো ব্যবহার করা যাবে।";books=starterBooks;renderDirectory(books);renderBooks();setStat("libraryBookCount",books.length);});
  });
})();
