// OmniHub one-to-one audio/video calling via WebRTC + Supabase Realtime signaling.
// Requires supabase/upgrade-features.sql to be applied and two signed-in users.
(() => {
  "use strict";
  document.addEventListener("DOMContentLoaded", () => {
    const client = window.omnihubSupabase;
    const modal = document.getElementById("modal");
    const box = modal?.querySelector(".modal-box");
    if (!box || !modal) return;

    const panel = document.createElement("section");
    panel.id = "omniCallPanel";
    panel.hidden = true;
    panel.style.cssText = "margin-top:14px;display:none";
    panel.innerHTML = [
      '<div id="omniCallSearch" style="display:grid;gap:8px">',
      '<label for="omniCallContact"><strong>Find a member to call</strong></label>',
      '<input id="omniCallContact" type="search" maxlength="80" placeholder="Search member name" style="width:100%;box-sizing:border-box;padding:11px;border:1px solid #bbb;border-radius:8px">',
      '<div id="omniCallResults" aria-live="polite"></div></div>',
      '<div id="omniCallIncoming" hidden style="padding:12px;background:#f1f3ff;border-radius:10px;margin:10px 0">',
      '<strong id="omniIncomingText">Incoming call</strong><div style="display:flex;gap:8px;margin-top:8px">',
      '<button type="button" class="primary" id="omniAcceptCall">Accept</button>',
      '<button type="button" class="secondary" id="omniRejectCall">Decline</button></div></div>',
      '<div id="omniCallStage" hidden style="display:grid;gap:8px">',
      '<video id="omniRemoteVideo" autoplay playsinline style="width:100%;max-height:260px;background:#17152f;border-radius:10px"></video>',
      '<video id="omniLocalVideo" autoplay muted playsinline style="width:120px;max-height:100px;background:#17152f;border-radius:8px;justify-self:end"></video>',
      '<p id="omniCallState" role="status" aria-live="polite">Connecting…</p>',
      '<div style="display:flex;gap:8px;flex-wrap:wrap">',
      '<button type="button" class="secondary" id="omniMuteCall">Mute mic</button>',
      '<button type="button" class="secondary" id="omniCameraCall">Turn camera off</button>',
      '<button type="button" class="primary" id="omniEndCall">End call</button></div></div>',
      '<p id="omniCallStatus" role="status" aria-live="polite" style="font-size:13px;color:#626879"></p>'
    ].join("");
    box.appendChild(panel);

    const $ = (selector) => panel.querySelector(selector);
    let user = null, channel = null, pc = null, stream = null;
    let activeCallId = null, peerId = null, pendingOffer = null, callMode = "video";
    let muted = false, cameraOff = false, seenSignals = new Set();
    let localIceReady = false, queuedLocalIce = [], queuedRemoteIce = [];

    function status(message) { $("#omniCallStatus").textContent = message; }
    function openPanel(mode) {
      callMode = mode;
      panel.hidden = false;
      panel.style.display = "block";
      $("#omniCallSearch").hidden = false;
      $("#omniCallStage").hidden = true;
      $("#omniCallIncoming").hidden = true;
      modal.setAttribute("aria-hidden", "false");
      modal.classList.add("show");
      const heading = document.getElementById("modalTitle");
      const description = document.getElementById("modalText");
      if (heading) heading.textContent = mode === "audio" ? "OmniHub Audio Call" : "OmniHub Video Call";
      if (description) description.textContent = "Call another signed-in OmniHub member.";
      if (!client) { status("Supabase is not connected. Calls cannot start."); return; }
      client.auth.getUser().then(({ data, error }) => {
        if (error || !data.user) { status("Please sign in before making or receiving calls."); return; }
        user = data.user;
        subscribeSignals();
        status("Search for a member by display name.");
      }).catch(() => status("Could not verify your account. Please sign in again."));
    }
    function showStage(message) {
      $("#omniCallSearch").hidden = true;
      $("#omniCallIncoming").hidden = true;
      $("#omniCallStage").hidden = false;
      $("#omniCallState").textContent = message;
    }
    function sendSignal(type, payload = {}) {
      if (!client || !user || !peerId || !activeCallId) return Promise.resolve({ error: new Error("Call is not ready.") });
      return client.from("call_signals").insert({
        call_id: activeCallId, sender_id: user.id, recipient_id: peerId,
        signal_type: type, payload
      });
    }
    function subscribeSignals() {
      if (channel) return;
      channel = client.channel("omnihub-call-signals-" + user.id)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "call_signals", filter: "recipient_id=eq." + user.id }, async (event) => {
          const signal = event.new;
          if (!signal || seenSignals.has(signal.id)) return;
          seenSignals.add(signal.id);
          if (seenSignals.size > 300) seenSignals.clear();
          if (signal.signal_type === "offer") {
            if (pc || pendingOffer) {
              await client.from("call_signals").insert({
                call_id: signal.call_id, sender_id: user.id, recipient_id: signal.sender_id,
                signal_type: "busy", payload: {}
              });
              return;
            }
            pendingOffer = signal;
            activeCallId = signal.call_id;
            peerId = signal.sender_id;
            callMode = signal.payload?.mode === "audio" ? "audio" : "video";
            openIncoming(signal.payload?.name || "OmniHub member");
          } else if (signal.call_id === activeCallId && signal.sender_id === peerId) {
            if (signal.signal_type === "answer" && pc) {
              await pc.setRemoteDescription(signal.payload);
              $("#omniCallState").textContent = "Connected";
            } else if (signal.signal_type === "ice" && signal.payload?.candidate) {
              if (pc?.remoteDescription) {
                try { await pc.addIceCandidate(signal.payload.candidate); } catch (error) { console.warn("ICE candidate rejected", error); }
              } else {
                queuedRemoteIce.push(signal.payload.candidate);
              }
            } else if (signal.signal_type === "reject") {
              status("The member declined your call.");
              cleanup();
            } else if (signal.signal_type === "busy") {
              status("The member is already on another call.");
              cleanup();
            } else if (signal.signal_type === "hangup") {
              status("The other member ended the call.");
              cleanup();
            }
          }
        })
        .subscribe((state) => {
          if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") status("Call signaling is unavailable. Apply the latest Supabase upgrade SQL and check Realtime.");
        });
    }
    function openIncoming(name) {
      panel.hidden = false;
      panel.style.display = "block";
      $("#omniCallSearch").hidden = true;
      $("#omniCallIncoming").hidden = false;
      $("#omniCallStage").hidden = true;
      $("#omniIncomingText").textContent = (callMode === "audio" ? "Audio" : "Video") + " call from " + name;
      modal.setAttribute("aria-hidden", "false");
      modal.classList.add("show");
      const heading = document.getElementById("modalTitle");
      if (heading) heading.textContent = "Incoming OmniHub call";
    }
    async function searchMembers(query) {
      const results = $("#omniCallResults");
      results.replaceChildren();
      if (!query.trim() || !user) return;
      const { data, error } = await client.from("profiles").select("id,display_name")
        .ilike("display_name", "%" + query.trim().replace(/[%_]/g, "") + "%")
        .neq("id", user.id).limit(8);
      if (error) { status("Member search failed: " + error.message); return; }
      if (!data?.length) { status("No matching members found."); return; }
      for (const person of data) {
        const button = document.createElement("button");
        button.type = "button"; button.className = "secondary";
        button.style.cssText = "display:block;width:100%;margin:4px 0";
        button.textContent = "Call " + person.display_name;
        button.addEventListener("click", () => startCall(person));
        results.appendChild(button);
      }
    }
    async function makePeerConnection() {
      // STUN enables direct paths. A TURN service is still required for reliable
      // calls across restrictive mobile/carrier/firewall networks.
      pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
      pc.onicecandidate = (event) => {
        if (!event.candidate) return;
        const candidate = event.candidate.toJSON();
        if (localIceReady) sendSignal("ice", { candidate });
        else queuedLocalIce.push(candidate);
      };
      pc.ontrack = (event) => {
        const remote = $("#omniRemoteVideo");
        if (remote && event.streams?.[0]) remote.srcObject = event.streams[0];
      };
      pc.onconnectionstatechange = () => {
        if (!pc) return;
        if (pc.connectionState === "connected") $("#omniCallState").textContent = "Connected";
        if (pc.connectionState === "failed") $("#omniCallState").textContent = "Connection failed. A TURN server may be required.";
        if (pc.connectionState === "disconnected") $("#omniCallState").textContent = "Connection interrupted…";
      };
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: callMode === "video" });
      $("#omniLocalVideo").srcObject = stream;
      $("#omniLocalVideo").hidden = callMode === "audio";
      $("#omniRemoteVideo").hidden = callMode === "audio";
      stream.getTracks().forEach(track => pc.addTrack(track, stream));
    }
    async function startCall(person) {
      if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) {
        status("This browser does not support WebRTC calling. Open OmniHub over HTTPS in a modern browser.");
        return;
      }
      peerId = person.id;
      activeCallId = crypto.randomUUID();
      showStage("Requesting microphone/camera permission…");
      try {
        await makePeerConnection();
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        const { error } = await sendSignal("offer", { ...pc.localDescription.toJSON(), mode: callMode, name: user.user_metadata?.display_name || "OmniHub member" });
        if (error) throw error;
        localIceReady = true;
        for (const candidate of queuedLocalIce.splice(0)) await sendSignal("ice", { candidate });
        $("#omniCallState").textContent = "Calling " + person.display_name + "…";
      } catch (error) {
        status("Could not start call: " + (error.message || "Check permissions and Supabase setup."));
        cleanup();
      }
    }
    async function acceptCall() {
      if (!pendingOffer || !peerId) return;
      if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) { status("WebRTC is not supported in this browser."); return; }
      try {
        showStage("Connecting…");
        await makePeerConnection();
        await pc.setRemoteDescription(pendingOffer.payload);
        for (const candidate of queuedRemoteIce.splice(0)) {
          try { await pc.addIceCandidate(candidate); } catch (error) { console.warn("Queued ICE candidate rejected", error); }
        }
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        const { error } = await sendSignal("answer", pc.localDescription.toJSON());
        if (error) throw error;
        localIceReady = true;
        for (const candidate of queuedLocalIce.splice(0)) await sendSignal("ice", { candidate });
        pendingOffer = null;
        $("#omniCallState").textContent = "Connecting…";
      } catch (error) {
        status("Could not accept call: " + (error.message || "Check microphone/camera permission."));
        cleanup();
      }
    }
    async function rejectCall() {
      if (pendingOffer && peerId && activeCallId) await sendSignal("reject");
      pendingOffer = null; cleanup();
      status("Call declined.");
    }
    async function cleanup() {
      if (pc) { pc.onicecandidate = null; pc.ontrack = null; pc.close(); pc = null; }
      if (stream) { stream.getTracks().forEach(track => track.stop()); stream = null; }
      $("#omniLocalVideo").srcObject = null;
      $("#omniRemoteVideo").srcObject = null;
      $("#omniCallStage").hidden = true;
      $("#omniCallIncoming").hidden = true;
      $("#omniCallSearch").hidden = false;
      $("#omniLocalVideo").hidden = false;
      activeCallId = null; peerId = null; pendingOffer = null; muted = false; cameraOff = false;
      localIceReady = false; queuedLocalIce = []; queuedRemoteIce = [];
      $("#omniMuteCall").textContent = "Mute mic";
      $("#omniCameraCall").textContent = "Turn camera off";
    }
    async function endCall() {
      if (peerId && activeCallId) await sendSignal("hangup");
      await cleanup();
      status("Call ended.");
    }

    $("#omniCallContact").addEventListener("input", (event) => {
      clearTimeout(searchMembers.timer);
      const query = event.target.value;
      searchMembers.timer = setTimeout(() => searchMembers(query), 250);
    });
    $("#omniAcceptCall").addEventListener("click", acceptCall);
    $("#omniRejectCall").addEventListener("click", rejectCall);
    $("#omniEndCall").addEventListener("click", endCall);
    $("#omniMuteCall").addEventListener("click", () => {
      muted = !muted;
      stream?.getAudioTracks().forEach(track => { track.enabled = !muted; });
      $("#omniMuteCall").textContent = muted ? "Unmute mic" : "Mute mic";
    });
    $("#omniCameraCall").addEventListener("click", () => {
      cameraOff = !cameraOff;
      stream?.getVideoTracks().forEach(track => { track.enabled = !cameraOff; });
      $("#omniCameraCall").textContent = cameraOff ? "Turn camera on" : "Turn camera off";
    });

    client?.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        user = session.user;
        subscribeSignals();
      } else {
        if (channel) client.removeChannel(channel);
        channel = null;
        user = null;
        cleanup();
      }
    });

    for (const [id, mode] of [["videoBtn", "video"], ["audioBtn", "audio"]]) {
      document.getElementById(id)?.addEventListener("click", (event) => {
        event.preventDefault(); event.stopImmediatePropagation();
        openPanel(mode);
      }, true);
    }
    window.addEventListener("beforeunload", () => {
      if (pc) pc.close();
      if (stream) stream.getTracks().forEach(track => track.stop());
      if (channel) client.removeChannel(channel);
    });
  });
})();