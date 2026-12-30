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
    async function load(){
      if(!client){
        status.textContent="বিনামূল্যের উন্মুক্ত বই প্রস্তুত। পড়তে সাইন-ইন লাগবে না; আরও বই যোগ করা হচ্ছে।";
        renderDirectory(books);
        setStat("libraryBookCount",books.length);setStat("libraryCountryCount",new Set(books.map(b=>b.country)).size);
        setStat("libraryStudentCount",0);setStat("librarySubjectCount",new Set(books.map(b=>b.subject)).size);
        renderBooks();return;
      }
      status.textContent="বিনামূল্যের বই দেখানো হচ্ছে; OmniHub-এর অতিরিক্ত বই খোঁজা হচ্ছে…";
      const [bookRes,statsRes]=await Promise.all([
        client.from("learning_books").select("id,country,education_level,subject,book_title,description,language,publisher,source_url,chapter_count").eq("is_published",true).order("country").order("education_level").order("subject").order("book_title"),
        client.rpc("learning_library_stats")
      ]);
      if(bookRes.error){
        status.textContent="ডেটাবেস এখনো সেটআপ হয়নি। তবে নিচের বিনামূল্যের উন্মুক্ত বইগুলো এখনই পড়া যাবে।";
      } else {
        const dbBooks=(bookRes.data||[]).filter(b=>b.source_url);
        books=[...starterBooks,...dbBooks];
        status.textContent="বিনামূল্যের বই সবার জন্য উন্মুক্ত। আরও প্রকাশিত বই ডেটাবেস থেকে যুক্ত হয়েছে।";
      }
      renderDirectory(books);
      const stats=Array.isArray(statsRes.data)?statsRes.data[0]:statsRes.data;
      setStat("libraryBookCount",books.length);
      setStat("libraryCountryCount",new Set(books.map(b=>b.country)).size);
      setStat("libraryStudentCount",stats?.student_count??0);
      setStat("librarySubjectCount",new Set(books.map(b=>b.subject)).size);
      renderBooks();
    }
    $("findLearningBooks")?.addEventListener("click",renderBooks);
    $("resetLearningFilters")?.addEventListener("click",()=>{country.value="";level.value="";subject.value="";search.value="";renderBooks();});
    $("learningSubjectDirectory")?.addEventListener("click",e=>{const btn=e.target.closest("[data-subject]");if(!btn)return;subject.value=btn.dataset.subject;renderBooks();});
    load().catch(err=>{status.textContent="বইয়ের তালিকা লোড করা যায়নি: "+(err.message||"Unknown error")+"। নিচের উন্মুক্ত বইগুলো ব্যবহার করা যাবে।";books=starterBooks;renderDirectory(books);renderBooks();setStat("libraryBookCount",books.length);});
  });
})();
