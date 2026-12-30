// OmniHub real account UI. Requires supabase-config.js and Supabase JS v2.
(() => {
  "use strict";
  document.addEventListener("DOMContentLoaded", () => {
    const config = window.OMNIHUB_SUPABASE_CONFIG || {};
    const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.url || "") &&
      typeof config.anonKey === "string" && config.anonKey.length > 20 &&
      !config.anonKey.includes("YOUR_SUPABASE");
    let client = null;
    let clientInitError = "";
    try {
      if (configured && window.supabase?.createClient) {
        client = window.supabase.createClient(config.url, config.anonKey, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
        });
      } else if (!configured) {
        clientInitError = "Supabase URL or public key is missing or invalid.";
      } else {
        clientInitError = "Supabase library did not load. Check your internet connection and reload the page.";
      }
    } catch (error) {
      clientInitError = error?.message || "Supabase could not be initialized.";
      console.error("OmniHub authentication initialization failed:", error);
    }
    window.omnihubSupabase = client;

    const modal = document.getElementById("modal");
    const title = document.getElementById("modalTitle");
    const message = document.getElementById("modalText");
    const nameInput = document.getElementById("nameInput");
    const action = document.getElementById("modalAction");
    const close = document.getElementById("closeModal");
    const box = modal?.querySelector(".modal-box");
    if (!modal || !box || !title || !message) return;

    const authPanel = document.createElement("form");
    authPanel.id = "omniAuthPanel";
    authPanel.noValidate = true;
    authPanel.style.display = "none";
    authPanel.style.marginTop = "14px";
    authPanel.innerHTML = `
      <label style="display:block;margin:10px 0 5px" for="omniDisplayName">Full name</label>
      <input id="omniDisplayName" name="displayName" autocomplete="name" maxlength="80" placeholder="Your name" style="display:block;width:100%;box-sizing:border-box;margin-bottom:10px;padding:12px;border:1px solid #bbb;border-radius:8px">
      <label style="display:block;margin:10px 0 5px" for="omniEmail">Email address</label>
      <input id="omniEmail" name="email" type="email" autocomplete="email" required placeholder="you@example.com" style="display:block;width:100%;box-sizing:border-box;margin-bottom:10px;padding:12px;border:1px solid #bbb;border-radius:8px">
      <label style="display:block;margin:10px 0 5px" for="omniPassword">Password</label>
      <input id="omniPassword" name="password" type="password" autocomplete="new-password" minlength="8" required placeholder="At least 8 characters" style="display:block;width:100%;box-sizing:border-box;margin-bottom:12px;padding:12px;border:1px solid #bbb;border-radius:8px">
      <button type="submit" id="omniAuthSubmit" class="primary" style="width:100%">Create account</button>
      <button type="button" id="omniSwitchMode" class="linkbtn" style="width:100%;margin-top:8px">Already have an account? Sign in</button>
      <button type="button" id="omniForgotPassword" class="linkbtn" style="width:100%;margin-top:6px">Forgot password?</button>
    `;
    box.appendChild(authPanel);
    let mode = "signup";
    let selectedRole = "member";
    let busy = false;
    let currentUser = null;

    function showBaseControls(show) {
      if (nameInput) nameInput.style.display = show ? "" : "none";
      if (action) action.style.display = show ? "" : "none";
    }
    function openAuth(nextMode, role = "member") {
      mode = nextMode;
      selectedRole = role;
      authPanel.style.display = "block";
      showBaseControls(false);
      const display = authPanel.querySelector("#omniDisplayName");
      display.style.display = mode === "signup" ? "block" : "none";
      authPanel.querySelector('label[for="omniDisplayName"]').style.display = mode === "signup" ? "block" : "none";
      authPanel.querySelector("#omniPassword").autocomplete = mode === "signin" ? "current-password" : "new-password";
      authPanel.querySelector("#omniAuthSubmit").textContent = mode === "signup" ? "Create account" : (mode === "recovery" ? "Save new password" : "Sign in");
      authPanel.querySelector("#omniForgotPassword").style.display = mode === "signin" ? "block" : "none";
      authPanel.querySelector("#omniSwitchMode").style.display = mode === "recovery" ? "none" : "block";
      authPanel.querySelector("#omniSwitchMode").textContent = mode === "signup" ? "Already have an account? Sign in" : "New to OmniHub? Create an account";
      title.textContent = mode === "signup" ? "Create your OmniHub account" : "Sign in to OmniHub";
      message.textContent = mode === "signup"
        ? "Use your email and a password of at least 8 characters. We will send an email verification link."
        : (mode === "recovery" ? "Choose a new password of at least 8 characters." : "Sign in with the email and password you used to register.");
      authPanel.reset();
      modal.setAttribute("aria-hidden", "false");
      modal.classList.add("show");
      authPanel.querySelector("#omniEmail").focus();
    }
    function closeAuth() {
      authPanel.style.display = "none";
      showBaseControls(true);
    }

    // Keep the injected auth form in sync whenever the shared modal closes.
    close?.addEventListener("click", closeAuth);
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeAuth();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeAuth();
    });
    function setStatus(text) {
      message.textContent = text;
      message.style.display = "block";
      message.setAttribute("role", "status");
      message.setAttribute("aria-live", "polite");
    }
    function setBusy(value) {
      busy = value;
      const submit = authPanel.querySelector("#omniAuthSubmit");
      submit.disabled = value;
      submit.textContent = value ? "Please wait…" : (mode === "signup" ? "Create account" : "Sign in");
    }
    function updateButton(user) {
      currentUser = user || null;
      const button = document.getElementById("loginBtn");
      if (button) button.textContent = currentUser ? "My account" : "Sign in";
    }
    function showAccount(user) {
      const label = user.user_metadata?.display_name || user.email || "OmniHub member";
      title.textContent = "Your OmniHub account";
      message.textContent = "Signed in as " + label + (user.email_confirmed_at ? " · Email verified" : " · Email not yet verified");
      showBaseControls(false);
      authPanel.style.display = "none";
      let panel = box.querySelector("#omniAccountActions");
      if (!panel) {
        panel = document.createElement("div");
        panel.id = "omniAccountActions";
        panel.style.marginTop = "14px";
        panel.innerHTML = '<button type="button" class="primary" id="omniSignOut" style="width:100%">Sign out</button>';
        box.appendChild(panel);
        panel.querySelector("#omniSignOut").addEventListener("click", async () => {
          if (!client) return;
          const { error } = await client.auth.signOut();
          if (error) setStatus(error.message);
          else { updateButton(null); panel.remove(); close.click(); }
        });
      }
      modal.setAttribute("aria-hidden", "false");
      modal.classList.add("show");
    }

    authPanel.querySelector("#omniSwitchMode").addEventListener("click", () => openAuth(mode === "signup" ? "signin" : "signup", selectedRole));
    authPanel.querySelector("#omniForgotPassword").addEventListener("click", async () => {
      if (!client) return setStatus("Password recovery is unavailable because the account service is not connected.");
      const email = authPanel.querySelector("#omniEmail").value.trim();
      if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
        return setStatus("Enter your registered email address first, then tap Forgot password.");
      }
      const resetButton = authPanel.querySelector("#omniForgotPassword");
      resetButton.disabled = true;
      setStatus("Sending password reset email…");
      try {
        const { error } = await client.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + window.location.pathname
        });
        if (error) throw error;
        setStatus("If this email is registered, a password reset link has been sent. Check your inbox and spam folder.");
      } catch (error) {
        setStatus(error.message || "Could not send the password reset email. Please try again.");
      } finally {
        resetButton.disabled = false;
      }
    });
    async function handleAuthSubmit(event) {
      event?.preventDefault();
      if (busy) return;
      if (!client) {
        setStatus("Account service is not ready: " + (clientInitError || "Supabase is unavailable.") + " Please reload the page. If this continues, the site administrator must check the Supabase configuration and database setup.");
        return;
      }
      const email = authPanel.querySelector("#omniEmail").value.trim();
      const password = authPanel.querySelector("#omniPassword").value;
      const displayName = authPanel.querySelector("#omniDisplayName").value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setStatus("Please enter a valid email address.");
      if (password.length < 8) return setStatus("Password must contain at least 8 characters.");
      if (mode === "signup" && !displayName) return setStatus("Please enter your name.");
      setStatus("Connecting to OmniHub account service…");
      setBusy(true);
      try {
        if (mode === "recovery") {
          const { error } = await client.auth.updateUser({ password });
          if (error) throw error;
          mode = "signin";
          authPanel.querySelector("#omniPassword").value = "";
          setStatus("Your password has been updated. You can now sign in with the new password.");
          authPanel.querySelector("#omniAuthSubmit").textContent = "Sign in";
          authPanel.querySelector("#omniForgotPassword").style.display = "block";
          authPanel.querySelector("#omniSwitchMode").style.display = "block";
        } else if (mode === "signup") {
          const { data, error } = await client.auth.signUp({
            email, password,
            options: {
              data: { display_name: displayName, role: ["member", "business", "student"].includes(selectedRole) ? selectedRole : "member" },
              emailRedirectTo: window.location.origin + window.location.pathname
            }
          });
          if (error) throw error;
          if (data.session) {
            updateButton(data.user);
            setStatus("Your OmniHub account has been created and you are signed in.");
          } else {
            setStatus("Registration received. Check your email and click the verification link before signing in.");
          }
          authPanel.reset();
        } else {
          const { data, error } = await client.auth.signInWithPassword({ email, password });
          if (error) throw error;
          updateButton(data.user);
          showAccount(data.user);
        }
      } catch (error) {
        setStatus(error.message || "We could not complete this request. Please try again.");
      } finally {
        setBusy(false);
      }
    }
    authPanel.addEventListener("submit", handleAuthSubmit);
    authPanel.querySelector("#omniAuthSubmit").addEventListener("click", (event) => {
      event.preventDefault();
      handleAuthSubmit(event);
    });

    function intercept(buttonId, role) {
      const button = document.getElementById(buttonId);
      button?.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (currentUser && role === "member") showAccount(currentUser);
        else openAuth("signup", role);
      }, true);
    }
    intercept("loginBtn", "member");
    intercept("businessBtn", "business");
    intercept("studentBtn", "student");

    if (client) {
      client.auth.getSession().then(({ data }) => updateButton(data.session?.user || null));
      client.auth.onAuthStateChange((event, session) => {
        updateButton(session?.user || null);
        if (event === "PASSWORD_RECOVERY") {
          mode = "recovery";
          authPanel.style.display = "block";
          showBaseControls(false);
          authPanel.querySelector("#omniDisplayName").style.display = "none";
          authPanel.querySelector('label[for="omniDisplayName"]').style.display = "none";
          authPanel.querySelector("#omniPassword").value = "";
          authPanel.querySelector("#omniPassword").autocomplete = "new-password";
          authPanel.querySelector("#omniAuthSubmit").textContent = "Save new password";
          authPanel.querySelector("#omniForgotPassword").style.display = "none";
          authPanel.querySelector("#omniSwitchMode").style.display = "none";
          title.textContent = "Choose a new password";
          setStatus("Enter a new password with at least 8 characters.");
          modal.setAttribute("aria-hidden", "false");
          modal.classList.add("show");
        }
      });
    } else {
      // Keep demo controls from silently pretending to create a real account.
      const login = document.getElementById("loginBtn");
      if (login) login.textContent = "Account setup";
    }
  });
})();
