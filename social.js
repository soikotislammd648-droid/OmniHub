// OmniHub authenticated direct messaging (requires the Supabase schema to be deployed).
(() => {
  "use strict";
  document.addEventListener("DOMContentLoaded", () => {
    const client = window.omnihubSupabase;
    const modal = document.getElementById("modal");
    const box = modal?.querySelector(".modal-box");
    const openButtons = ["chatBtn", "newChatBtn"];
    if (!box || !modal) return;

    const panel = document.createElement("section");
    panel.id = "omniChatPanel";
    panel.hidden = true;
    panel.style.marginTop = "14px";
    panel.innerHTML = `
      <div style="display:grid;gap:10px">
        <label for="omniContactSearch"><strong>Find a member</strong></label>
        <input id="omniContactSearch" type="search" maxlength="80" placeholder="Search by display name" style="width:100%;box-sizing:border-box;padding:11px;border:1px solid #bbb;border-radius:8px">
        <div id="omniContactResults" aria-live="polite"></div>
        <hr style="width:100%;border:0;border-top:1px solid #ddd">
        <strong>Your conversations</strong>
        <div id="omniConversationList" style="display:grid;gap:6px"></div>
        <div id="omniThread" hidden>
          <strong id="omniThreadTitle">Conversation</strong>
          <div id="omniMessages" aria-live="polite" style="max-height:220px;overflow:auto;border:1px solid #ddd;border-radius:8px;padding:10px;margin:8px 0;display:grid;gap:8px"></div>
          <form id="omniSendForm" style="display:flex;gap:6px">
            <input id="omniMessageInput" maxlength="5000" required placeholder="Write a message" style="min-width:0;flex:1;padding:10px;border:1px solid #bbb;border-radius:8px">
            <button class="primary" type="submit">Send</button>
          </form>
        </div>
        <p id="omniChatStatus" role="status" style="font-size:13px;color:#626879"></p>
      </div>`;
    box.appendChild(panel);

    const $ = (s) => panel.querySelector(s);
    let activeConversation = null;
    let activeUser = null;
    let activeChannel = null;
    let busy = false;

    function status(message) { $("#omniChatStatus").textContent = message; }
    function show() {
      panel.hidden = false;
      $("#omniThread").hidden = true;
      modal.setAttribute("aria-hidden", "false");
      modal.classList.add("show");
      title("OmniHub Messages");
      if (!client) {
        status("Real messaging is not configured. The site owner must connect Supabase and apply supabase/schema.sql.");
        return;
      }
      client.auth.getUser().then(({ data, error }) => {
        if (error || !data.user) {
          status("Please sign in to use private messages.");
          return;
        }
        activeUser = data.user;
        status("Search for a member by display name to start a private conversation.");
        loadConversations();
      }).catch(() => status("Could not verify your account. Please sign in again."));
    }
    function title(value) {
      const heading = document.getElementById("modalTitle");
      if (heading) heading.textContent = value;
      const text = document.getElementById("modalText");
      if (text) text.textContent = "Private messages are visible only to conversation members.";
    }
    function addText(container, text, tag = "p") {
      const el = document.createElement(tag);
      el.textContent = text;
      container.appendChild(el);
      return el;
    }
    async function loadConversations() {
      const list = $("#omniConversationList");
      list.replaceChildren();
      const { data, error } = await client.from("conversation_members")
        .select("conversation_id").eq("user_id", activeUser.id).limit(50);
      if (error) { status("Could not load conversations: " + error.message); return; }
      if (!data?.length) addText(list, "No conversations yet.");
      for (const row of data || []) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "secondary";
        button.textContent = "Open conversation";
        button.addEventListener("click", () => openConversation(row.conversation_id));
        list.appendChild(button);
      }
    }
    async function searchContacts(query) {
      const results = $("#omniContactResults");
      results.replaceChildren();
      if (!query.trim()) return;
      const { data, error } = await client.from("profiles")
        .select("id,display_name").ilike("display_name", "%" + query.trim().replace(/[%_]/g, "") + "%")
        .neq("id", activeUser.id).limit(8);
      if (error) { status("Member search failed: " + error.message); return; }
      if (!data?.length) { addText(results, "No matching members found."); return; }
      for (const person of data) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "secondary";
        button.style.display = "block";
        button.style.width = "100%";
        button.style.margin = "4px 0";
        button.textContent = "Message " + person.display_name;
        button.addEventListener("click", () => startConversation(person));
        results.appendChild(button);
      }
    }
    async function startConversation(person) {
      status("Starting conversation…");
      const { data: conversation, error } = await client.from("conversations")
        .insert({ created_by: activeUser.id }).select("id").single();
      if (error) { status("Could not start conversation: " + error.message); return; }
      // Add both participants. Without the creator's membership row, the
      // conversation is invisible to the creator and message RLS checks fail.
      // The database trigger in supabase/schema.sql already adds the
      // creator as the first member. Insert only the other participant here;
      // inserting the creator again violates the conversation_members primary key.
      const { error: memberError } = await client.from("conversation_members")
        .insert({ conversation_id: conversation.id, user_id: person.id });
      if (memberError) {
        // Avoid leaving an orphaned conversation if the membership insert fails.
        await client.from("conversations").delete().eq("id", conversation.id);
        status("Could not add both conversation members: " + memberError.message);
        return;
      }
      await loadConversations();
      await openConversation(conversation.id, person.display_name);
    }
    async function openConversation(id, label = "Private conversation") {
      activeConversation = id;
      if (activeChannel) {
        await client.removeChannel(activeChannel);
        activeChannel = null;
      }
      $("#omniThread").hidden = false;
      $("#omniThreadTitle").textContent = label;
      await loadMessages();
      // Realtime requires the messages table to be enabled in Supabase Realtime.
      activeChannel = client.channel("omnihub-chat-" + id)
        .on("postgres_changes", {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: "conversation_id=eq." + id
        }, (payload) => {
          const msg = payload.new;
          if (msg && msg.conversation_id === activeConversation) loadMessages();
        })
        .subscribe((state) => {
          if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
            status("Live updates are unavailable. You can still send and refresh messages.");
          }
        });
    }
    async function loadMessages() {
      const target = $("#omniMessages");
      target.replaceChildren();
      const { data, error } = await client.from("messages")
        .select("sender_id,body,created_at").eq("conversation_id", activeConversation)
        .order("created_at", { ascending: true }).limit(100);
      if (error) { status("Could not load messages: " + error.message); return; }
      if (!data?.length) addText(target, "No messages yet.");
      for (const msg of data || []) {
        const item = document.createElement("div");
        item.style.padding = "7px 9px";
        item.style.borderRadius = "8px";
        item.style.background = msg.sender_id === activeUser.id ? "#efedff" : "#f1f3f6";
        addText(item, (msg.sender_id === activeUser.id ? "You: " : "Member: ") + msg.body);
        target.appendChild(item);
      }
      target.scrollTop = target.scrollHeight;
      status("Messages are stored in your OmniHub conversation.");
    }

    $("#omniContactSearch").addEventListener("input", (event) => {
      if (!activeUser || !client) return;
      const value = event.target.value;
      window.clearTimeout(searchContacts.timer);
      searchContacts.timer = window.setTimeout(() => searchContacts(value), 250);
    });
    $("#omniSendForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      if (busy || !activeConversation || !activeUser) return;
      const input = $("#omniMessageInput");
      const body = input.value.trim();
      if (!body) return;
      busy = true;
      const submit = $("#omniSendForm button");
      submit.disabled = true;
      try {
        const { error } = await client.from("messages").insert({
          conversation_id: activeConversation, sender_id: activeUser.id, body
        });
        if (error) throw error;
        input.value = "";
        await loadMessages();
      } catch (error) {
        status("Message was not sent: " + (error.message || "Please try again."));
      } finally {
        busy = false;
        submit.disabled = false;
      }
    });

    for (const id of openButtons) {
      document.getElementById(id)?.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        show();
      }, true);
    }
  });
})();
