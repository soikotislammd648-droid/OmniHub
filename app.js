// OmniHub frontend MVP interactions.
document.addEventListener("DOMContentLoaded", () => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));

  const modal = $("#modal");
  const modalTitle = $("#modalTitle");
  const modalText = $("#modalText");
  const modalAction = $("#modalAction");
  const modalInput = $("#nameInput");
  const closeButton = $("#closeModal");
  let pendingAction = null;
  let cartCount = 0;
  let modalReturnFocus = null;

  function openModal({ title, text, actionText = "Close", showInput = false, inputPlaceholder = "Your name", onAction = null }) {
    if (!modal) return;
    if (!modal.classList.contains("show")) modalReturnFocus = document.activeElement;
    modalTitle.textContent = title;
    modalText.textContent = text;
    if (modalAction) {
      modalAction.textContent = actionText;
      modalAction.style.display = actionText ? "inline-block" : "none";
    }
    if (modalInput) {
      modalInput.style.display = showInput ? "block" : "none";
      modalInput.placeholder = inputPlaceholder;
      modalInput.value = "";
    }
    modal.setAttribute("aria-hidden", "false");
    pendingAction = onAction;
    modal.classList.add("show");
    (showInput ? modalInput : closeButton)?.focus();
  }

  function hideModal() {
    if (!modal) return;
    modal.classList.remove("show");
    modal.setAttribute("aria-hidden", "true");
    pendingAction = null;
    if (modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  closeButton?.addEventListener("click", hideModal);
  modal?.addEventListener("click", (event) => {
    if (event.target === modal) hideModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hideModal();
  });

  modalAction?.addEventListener("click", () => {
    if (typeof pendingAction === "function") {
      const action = pendingAction;
      action();
      // Keep the action available when validation fails; openModal replaces it on success.
      if (pendingAction === action) pendingAction = action;
    } else {
      hideModal();
    }
  });

  function getName() {
    return localStorage.getItem("omnihub_name");
  }

  function updateLoginButton() {
    const button = $("#loginBtn");
    if (button) button.textContent = getName() ? "My account" : "Sign in";
  }

  function accountFlow(role = "member") {
    const existingName = getName();
    if (existingName && role === "member") {
      openModal({
        title: "Welcome back, " + existingName + "!",
        text: "This is a local demo profile saved only in this browser. It is not a secure online account.",
        actionText: "Close"
      });
      return;
    }

    const labels = {
      member: "Create your OmniHub demo profile",
      business: "Create a business demo profile",
      student: "Create a student demo profile"
    };
    openModal({
      title: labels[role] || labels.member,
      text: "Enter a display name. This demo stores it only on this device; it does not create a server account.",
      actionText: "Save demo profile",
      showInput: true,
      inputPlaceholder: "Display name",
      onAction: () => {
        const name = modalInput.value.trim();
        if (!name) {
          modalText.textContent = "Please enter a name first.";
          modalInput.focus();
          return;
        }
        localStorage.setItem("omnihub_name", name);
        localStorage.setItem("omnihub_role", role);
        updateLoginButton();
        openModal({
          title: "Demo profile saved",
          text: "Welcome to OmniHub, " + name + ". Your profile is stored on this device only. Secure online accounts are not connected yet.",
          actionText: "Continue"
        });
      }
    });
  }

  $("#loginBtn")?.addEventListener("click", () => accountFlow("member"));
  $("#businessBtn")?.addEventListener("click", () => accountFlow("business"));
  $("#studentBtn")?.addEventListener("click", () => accountFlow("student"));

  function info(title, text) {
    openModal({ title, text, actionText: "Close" });
  }

  function openMessages() {
    info("OmniHub Messages", "The message interface is a demo only. Real private messaging needs user accounts, a secure backend, message storage and abuse protection.");
  }

  $("#chatBtn")?.addEventListener("click", openMessages);
  $("#newChatBtn")?.addEventListener("click", openMessages);

  $("#videoBtn")?.addEventListener("click", () => {
    info("Video calls", "Video calling is not active yet. It requires WebRTC, signaling, a secure backend and safeguards before real users can call each other.");
  });
  $("#audioBtn")?.addEventListener("click", () => {
    info("Audio calls", "Audio calling is not active yet. It requires WebRTC, signaling, a secure backend and safeguards before real users can call each other.");
  });

  $$(".addcart").forEach((button) => {
    button.addEventListener("click", () => {
      cartCount += 1;
      button.textContent = "Added ✓";
      info("Cart updated", "Your demo cart contains " + cartCount + (cartCount === 1 ? " item." : " items.") + " Checkout and payments are not connected.");
      window.setTimeout(() => { button.textContent = "Add to cart"; }, 1200);
    });
  });

  $$(".lesson").forEach((button) => {
    button.addEventListener("click", () => {
      const card = button.closest(".card");
      const course = card?.querySelector("h3")?.textContent || "Course";
      info(course, "This is a course preview. Lesson materials, student progress and instructor tools have not been connected yet.");
    });
  });

  // Drawing canvas: pointer events support mouse, touch and stylus.
  const canvas = $("#canvas");
  const ctx = canvas?.getContext("2d");
  let drawing = false;
  let lastPoint = null;

  function pointFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height)
    };
  }

  if (canvas && ctx) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    canvas.addEventListener("pointerdown", (event) => {
      drawing = true;
      lastPoint = pointFromEvent(event);
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove", (event) => {
      if (!drawing || !lastPoint) return;
      const next = pointFromEvent(event);
      ctx.beginPath();
      ctx.moveTo(lastPoint.x, lastPoint.y);
      ctx.lineTo(next.x, next.y);
      ctx.strokeStyle = $("#color")?.value || "#6d5dfc";
      ctx.lineWidth = Number($("#size")?.value || 6);
      ctx.stroke();
      lastPoint = next;
    });
    const stopDrawing = () => { drawing = false; lastPoint = null; };
    canvas.addEventListener("pointerup", stopDrawing);
    canvas.addEventListener("pointercancel", stopDrawing);
    canvas.addEventListener("pointerleave", stopDrawing);
  }

  $("#clearCanvas")?.addEventListener("click", () => {
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  });

  $("#saveDrawing")?.addEventListener("click", () => {
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = "omnihub-drawing.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  });


  $$(".taskBtn").forEach((button) => {
    button.addEventListener("click", () => {
      const category = button.dataset.task || "Online tasks";
      info(category, "Task examples are being prepared. Real paid tasks, rates, verification and withdrawals are not active yet. Do not pay anyone to access a task.");
    });
  });

  $$(".category").forEach((button) => {
    button.addEventListener("click", () => {
      $$(".category").forEach((item) => item.classList.toggle("active", item === button));
      const category = button.dataset.category;
      $$(".market-product").forEach((product) => {
        product.hidden = category !== "all" && product.dataset.category !== category;
      });
    });
  });

  const photoInput = $("#photoInput");
  const photoStatus = $("#photoStatus");
  const photoPreview = $("#photoPreview");
  let photoObjectUrls = [];

  function clearPhotoPreviews() {
    photoObjectUrls.forEach((url) => URL.revokeObjectURL(url));
    photoObjectUrls = [];
    photoPreview?.replaceChildren();
  }

  photoInput?.addEventListener("change", () => {
    clearPhotoPreviews();
    const selectedFiles = Array.from(photoInput.files || []);
    const files = selectedFiles.filter((file) => file.type.startsWith("image/"));
    if (photoStatus) {
      const skipped = selectedFiles.length - files.length;
      photoStatus.textContent = files.length
        ? files.length + " image(s) selected" + (skipped ? "; " + skipped + " non-image file(s) skipped" : "")
        : "No photos selected";
    }
    if (photoPreview) {
      files.slice(0, 8).forEach((file) => {
        const image = document.createElement("img");
        image.alt = "Selected photo preview";
        const objectUrl = URL.createObjectURL(file);
        photoObjectUrls.push(objectUrl);
        image.src = objectUrl;
        photoPreview.appendChild(image);
      });
      if (files.length > 8) {
        const note = document.createElement("span");
        note.className = "upload-status";
        note.textContent = "Showing the first 8 photos.";
        photoPreview.appendChild(note);
      }
    }
  });
  window.addEventListener("pagehide", clearPhotoPreviews);
  $("#photoSubmit")?.addEventListener("click", () => {
    const count = photoInput?.files?.length || 0;
    info("Photo listing preparation", count
      ? count + " photo(s) selected. This is a local preview only; publishing, licensing, sales and payouts will become available after secure accounts and payment services are connected."
      : "Choose one or more original photos first. This tool currently previews photos on your device and does not upload or sell them.");
  });

  updateLoginButton();
});
