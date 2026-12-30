// OmniHub server-backed marketplace listings (requires the Supabase schema).
(() => {
  "use strict";
  document.addEventListener("DOMContentLoaded", () => {
    const client = window.omnihubSupabase;
    const section = document.getElementById("market");
    const grid = document.getElementById("marketProducts");
    if (!section || !grid) return;

    const panel = document.createElement("div");
    panel.className = "card";
    panel.id = "omniSellerPanel";
    panel.style.marginBottom = "18px";
    panel.innerHTML = `
      <h3>Seller centre</h3>
      <p>Signed-in business users can publish product listings. Checkout and payments are not enabled.</p>
      <form id="omniProductForm" style="display:grid;gap:9px;max-width:620px">
        <label for="omniProductTitle">Product name</label>
        <input id="omniProductTitle" maxlength="120" required placeholder="e.g. Handmade notebook">
        <label for="omniProductDescription">Description</label>
        <textarea id="omniProductDescription" maxlength="2000" rows="3" placeholder="Describe the product"></textarea>
        <label for="omniProductPrice">Price</label>
        <input id="omniProductPrice" type="number" min="0.01" max="99999999" step="0.01" required placeholder="19.99">
        <label for="omniProductCurrency">Currency</label>
        <select id="omniProductCurrency">
          <option value="USD">USD</option><option value="MYR">MYR</option><option value="BDT">BDT</option><option value="EUR">EUR</option><option value="GBP">GBP</option>
        </select>
        <label for="omniProductImage">Image URL (optional)</label>
        <input id="omniProductImage" type="url" maxlength="1000" placeholder="https://example.com/photo.jpg">
        <button class="primary" type="submit">Publish listing</button>
      </form>
      <p id="omniMarketStatus" role="status" aria-live="polite">Checking marketplace connection…</p>
    `;
    section.insertBefore(panel, grid);

    const $ = (selector) => panel.querySelector(selector);
    const status = (message) => { $("#omniMarketStatus").textContent = message; };
    const formatPrice = (price, currency) => {
      try { return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(Number(price)); }
      catch { return Number(price).toFixed(2) + " " + currency; }
    };

    function renderListing(product) {
      const card = document.createElement("article");
      card.className = "card market-product";
      card.dataset.category = "seller";
      if (product.image_url) {
        const image = document.createElement("img");
        image.src = product.image_url;
        image.alt = product.title;
        image.loading = "lazy";
        image.referrerPolicy = "no-referrer";
        image.style.width = "100%";
        image.style.aspectRatio = "16 / 9";
        image.style.objectFit = "cover";
        image.addEventListener("error", () => image.remove(), { once: true });
        card.appendChild(image);
      } else {
        const icon = document.createElement("div");
        icon.className = "product-img";
        icon.textContent = "🛍️";
        card.appendChild(icon);
      }
      const label = document.createElement("span");
      label.className = "eyebrow";
      label.textContent = "OMNIHUB SELLER";
      const title = document.createElement("h3");
      title.textContent = product.title;
      const description = document.createElement("p");
      description.textContent = product.description || "No description provided.";
      const price = document.createElement("strong");
      price.textContent = formatPrice(product.price, product.currency || "USD");
      card.append(label, title, description, price);
      const add = document.createElement("button");
      add.type = "button"; add.className = "primary addcart"; add.textContent = "Add to cart";
      add.dataset.currency = product.currency || "USD"; add.dataset.price = String(product.price); add.dataset.productId = product.id;
      card.appendChild(add);
      return card;
    }

    async function loadListings() {
      if (!client) {
        status("Marketplace listings need the Supabase connection and the database schema.");
        return;
      }
      const { data, error } = await client.from("products")
        .select("id,title,description,price,currency,image_url,created_at")
        .eq("is_active", true).order("created_at", { ascending: false }).limit(30);
      if (error) {
        status("Live listings are unavailable until the database is configured: " + error.message);
        return;
      }
      grid.querySelectorAll("[data-live-listing='true']").forEach((node) => node.remove());
      (data || []).forEach((product) => {
        const card = renderListing(product);
        card.dataset.liveListing = "true";
        grid.prepend(card);
      });
      status((data?.length || 0) + " live seller listing(s) loaded. Payments and checkout are not active.");
    }

    $("#omniProductForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!client) {
        status("Seller publishing is not configured. The site owner must connect Supabase and apply supabase/schema.sql.");
        return;
      }
      const { data: authData, error: authError } = await client.auth.getUser();
      if (authError || !authData.user) {
        status("Please sign in with your OmniHub business account before publishing.");
        return;
      }
      const role = authData.user.user_metadata?.role;
      if (role !== "business") {
        status("Please create or use a business account to publish seller listings.");
        return;
      }
      const title = $("#omniProductTitle").value.trim();
      const description = $("#omniProductDescription").value.trim();
      const price = Number($("#omniProductPrice").value);
      const currency = $("#omniProductCurrency").value;
      const imageUrl = $("#omniProductImage").value.trim();
      if (!title || !Number.isFinite(price) || price <= 0) {
        status("Enter a product name and a valid price greater than zero.");
        return;
      }
      if (imageUrl && !/^https?:\/\//i.test(imageUrl)) {
        status("The image URL must start with https:// or http://.");
        return;
      }
      const submit = $("#omniProductForm button[type='submit']");
      submit.disabled = true;
      status("Publishing your listing…");
      try {
        const { error } = await client.from("products").insert({
          seller_id: authData.user.id, title, description, price, currency,
          image_url: imageUrl || null, is_active: true
        });
        if (error) throw error;
        $("#omniProductForm").reset();
        status("Your product listing was published.");
        await loadListings();
      } catch (error) {
        status("Could not publish listing: " + (error.message || "Please try again."));
      } finally {
        submit.disabled = false;
      }
    });

    loadListings();
    client?.auth.onAuthStateChange(() => loadListings());
  });
})();
