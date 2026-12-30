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
    function openReader(book){
      if(!book || !book.source_url) {
        status.textContent="এই বইটির পড়ার লিংক এখনো যোগ করা হয়নি।";
        return;
      }
      // Open the publisher's free reader directly. Many publishers block iframe embedding.
      const link=document.createElement("a");
      link.href=book.source_url;
      link.target="_blank";
      link.rel="noopener noreferrer";
      link.click();
    }
    $("learningReaderClose")?.addEventListener("click",()=>$("learningReader").close());
    $("learningReader")?.addEventListener("close",()=>{const frame=$("learningReaderFrame");if(frame)frame.src="about:blank";});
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
          client.from("learning_books").select("id,country,education_level,subject,book_title,description,language,publisher,source_url,chapter_count").eq("is_published",true).order("country").order("education_level").order("subject").order("book_title"),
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
    // Search the live Project Gutenberg public-domain catalogue (32 results per page).
    const openResults=$("openBookResults"), openCount=$("openBookCount"), openStatus=$("openBookStatus"), moreOpen=$("loadMoreOpenBooks");
    let openNext=null, openTotal=0, openLoaded=0, openRequest=0;
    function openBookCard(book){
      const formats=book.formats||{};
      const readUrl=formats["text/html"]||formats["text/html; charset=utf-8"]||formats["text/plain; charset=utf-8"]||formats["text/plain"]||formats["application/epub+zip"];
      const author=(book.authors||[]).map(a=>a.name).join(", ")||"লেখক উল্লেখ নেই";
      const topics=(book.subjects||[]).slice(0,2).join(" · ");
      return '<article class="card learning-resource"><span class="eyebrow">PUBLIC DOMAIN · '+esc((book.languages||[]).join(", ").toUpperCase())+'</span><h3>'+esc(book.title)+'</h3><p>'+esc(author)+'</p><p class="book-meta">'+esc(topics||"উন্মুক্ত ডিজিটাল বই")+'</p><p class="book-meta">ডাউনলোড: '+Number(book.download_count||0).toLocaleString()+'</p>'+(readUrl?'<a class="primary" href="'+esc(readUrl)+'" target="_blank" rel="noopener noreferrer">বই পড়ুন বিনামূল্যে ↗</a>':'<span class="book-meta">অনলাইন পড়ার ফরম্যাট পাওয়া যায়নি</span>')+'</article>';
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
