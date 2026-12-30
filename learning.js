// Sync built-in course progress to the signed-in user's Supabase account.
(() => {
 "use strict";
 document.addEventListener("DOMContentLoaded", () => {
  const client=window.omnihubSupabase;
  const courses=["Mathematics","Programming","Languages"];
  const localValue=course=>Math.min(3,Math.max(0,Number(localStorage.getItem("omnihub_progress_"+course)||0)));
  const render=(course,value)=>{
   const label=document.querySelector('[data-course-progress="'+course+'"]');
   if(label){label.textContent=value+" / 3 lessons completed";label.setAttribute("aria-label",course+": "+value+" of 3 lessons completed");}
  };
  let currentUser=null;
  const sync=async(user,course,value)=>{
   if(!client||!user)return;
   const {error}=await client.from("learning_progress").upsert({user_id:user.id,course_slug:course,completed_lessons:value,updated_at:new Date().toISOString()},{onConflict:"user_id,course_slug"});
   if(error)console.warn("OmniHub learning progress sync:",error.message);
  };
  if(client){
   client.auth.getUser().then(async({data,error})=>{
    if(error||!data.user)return;
    currentUser=data.user;
    const {data:rows,error:readError}=await client.from("learning_progress").select("course_slug,completed_lessons").eq("user_id",currentUser.id);
    if(readError){console.warn("OmniHub learning progress read:",readError.message);return;}
    for(const course of courses){
     const row=(rows||[]).find(item=>item.course_slug===course);
     const value=Math.max(localValue(course),Number(row?.completed_lessons)||0);
     localStorage.setItem("omnihub_progress_"+course,String(value));render(course,value);
     if(!row||value!==row.completed_lessons)await sync(currentUser,course,value);
    }
   }).catch(error=>console.warn("OmniHub learning sync:",error.message));
   client.auth.onAuthStateChange((_event,session)=>{currentUser=session?.user||null;if(currentUser)courses.forEach(course=>sync(currentUser,course,localValue(course)));});
  }
  document.addEventListener("omnihub:course-progress",event=>{
   const {course,completed}=event.detail||{};
   if(!courses.includes(course))return;
   render(course,completed);
   if(currentUser)sync(currentUser,course,completed);
  });
 });
})();
