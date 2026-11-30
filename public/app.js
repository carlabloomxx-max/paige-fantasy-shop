
const TELEGRAM = "https://t.me/paigespiranacfantasyshop";

const WALLETS = {
  "Bitcoin (BTC)": "1A2jPgQ3YKJEii4HsBCMjAuytREMFuMWub",
  "USDT (TRC20)": "THowjVVtw8oqkgRq1ykRgeyU1coD1yp1tG",
  "USDT (ERC20)": "0x581e0fe0558a1e21e71fa6854d6d76a763571965"
};

let products = [];
let cart = [];
const galleryIndexes = new Map();

const $ = s => document.querySelector(s);

const money = n => new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD"
}).format(n);

const sections = {
  "Fan Cards": "fan-cards",
  "Men's Collection": "mens-collection",
  "Personal Collection": "personal-collection",
  "Golf Equipment": "golf-equipment",
  "Adult Lifestyle": "adult-lifestyle",
  "Golf Wardrobe": "golf-wardrobe"
};

// Only these two categories receive image slideshows.
const SLIDESHOW_CATEGORIES = [
  "Men's Collection",
  "Adult Lifestyle"
];

function getProductImages(p) {
  const multiple = Array.isArray(p.images)
    ? p.images
    : Array.isArray(p.gallery)
      ? p.gallery
      : [];

  const images = multiple
    .filter(src => typeof src === "string" && src.trim())
    .map(src => src.trim());

  if (images.length) return [...new Set(images)];

  return p.image ? [p.image] : [];
}

async function loadProducts() {
  try {
    const r = await fetch("/.netlify/functions/shop-data");

    if (!r.ok) throw new Error("Shop data unavailable");

    const d = await r.json();
    products = d.products || [];

  } catch (error) {
    try {
      const r = await fetch("/products.json");

      if (!r.ok) throw new Error("Catalogue unavailable");

      products = await r.json();

    } catch (fallbackError) {
      Object.values(sections).forEach(id => {
        const el = document.getElementById(id);

        if (el) {
          el.innerHTML =
            "<p class='muted'>Collection temporarily unavailable.</p>";
        }
      });

      return;
    }
  }

  renderProducts();
}

function renderProducts() {
  galleryIndexes.clear();

  Object.entries(sections).forEach(([category, elementId]) => {
    const container = document.getElementById(elementId);

    if (!container) return;

    const items = products.filter(p =>
      p.active !== false && p.category === category
    );

    container.innerHTML = items.length
      ? items.map(p => {
          const useSlideshow =
            SLIDESHOW_CATEGORIES.includes(p.category);

          const images = getProductImages(p);

          if (useSlideshow) {
            galleryIndexes.set(p.id, 0);

            return `
              <article class="product-card">

                <div class="product-image"
                  data-gallery="${esc(p.id)}"
                  style="position:relative;overflow:hidden;">

                  ${images.length
                    ? `
                      <img
                        data-gallery-image="${esc(p.id)}"
                        src="${esc(images[0])}"
                        alt="${esc(p.name)}"
                        style="width:100%;height:100%;object-fit:cover;">
                    `
                    : `
                      <div
                        style="width:100%;height:100%;min-height:180px;
                        display:flex;align-items:center;justify-content:center;
                        font-size:42px;">
                        ✦
                      </div>
                    `
                  }

                  ${images.length > 1 ? `
                    <button
                      type="button"
                      data-slide-prev="${esc(p.id)}"
                      aria-label="Previous image"
                      style="position:absolute;left:10px;top:50%;
                      transform:translateY(-50%);border:0;
                      border-radius:50%;width:34px;height:34px;
                      background:rgba(0,0,0,.7);color:white;
                      font-size:22px;cursor:pointer;">
                      ‹
                    </button>

                    <button
                      type="button"
                      data-slide-next="${esc(p.id)}"
                      aria-label="Next image"
                      style="position:absolute;right:10px;top:50%;
                      transform:translateY(-50%);border:0;
                      border-radius:50%;width:34px;height:34px;
                      background:rgba(0,0,0,.7);color:white;
                      font-size:22px;cursor:pointer;">
                      ›
                    </button>

                    <div
                      data-gallery-count="${esc(p.id)}"
                      style="position:absolute;right:10px;bottom:10px;
                      background:rgba(0,0,0,.7);color:white;
                      padding:4px 9px;border-radius:20px;
                      font-size:11px;">
                      1 / ${images.length}
                    </div>
                  ` : ""}

                </div>

                ${images.length > 1 ? `
                  <div
                    data-gallery-dots="${esc(p.id)}"
                    style="display:flex;justify-content:center;
                    align-items:center;gap:7px;padding:10px 0;">

                    ${images.map((src, index) => `
                      <button
                        type="button"
                        data-slide-to="${index}"
                        data-slide-product="${esc(p.id)}"
                        aria-label="View image ${index + 1}"
                        style="width:8px;height:8px;padding:0;
                        border:0;border-radius:50%;
                        background:${index === 0 ? "#c8a45d" : "#888"};
                        cursor:pointer;">
                      </button>
                    `).join("")}

                  </div>
                ` : ""}

                <div class="product-info">
                  <small>${esc(p.category)}</small>
                  <h3>${esc(p.name)}</h3>
                  <p>${esc(p.description)}</p>

                  <div class="product-buy">
                    <b>${money(Number(p.price))}</b>

                    <button class="add-button"
                      data-add="${esc(p.id)}">
                      ADD TO BAG
                    </button>
                  </div>
                </div>

              </article>
            `;
          }

          // All other categories retain their original single-image cards.
          return `
            <article class="product-card">
              <div class="product-image">
                ${p.image
                  ? `<img src="${esc(p.image)}" alt="${esc(p.name)}">`
                  : "✦"}
              </div>

              <div class="product-info">
                <small>${esc(p.category)}</small>
                <h3>${esc(p.name)}</h3>
                <p>${esc(p.description)}</p>

                <div class="product-buy">
                  <b>${money(Number(p.price))}</b>

                  <button class="add-button" data-add="${esc(p.id)}">
                    ADD TO BAG
                  </button>
                </div>
              </div>
            </article>
          `;
        }).join("")
      : "<p class='muted'>New arrivals coming soon.</p>";

    // Add-to-bag buttons.
    container.querySelectorAll("[data-add]").forEach(button => {
      button.onclick = () => addToCart(button.dataset.add);
    });

    // Previous-image buttons.
    container.querySelectorAll("[data-slide-prev]").forEach(button => {
      button.onclick = () => {
        changeSlide(button.dataset.slidePrev, -1);
      };
    });

    // Next-image buttons.
    container.querySelectorAll("[data-slide-next]").forEach(button => {
      button.onclick = () => {
        changeSlide(button.dataset.slideNext, 1);
      };
    });

    // Individual image dots.
    container.querySelectorAll("[data-slide-to]").forEach(button => {
      button.onclick = () => {
        const id = button.dataset.slideProduct;
        const index = Number(button.dataset.slideTo);
        showSlide(id, index);
      };
    });

    // Swipe support for mobile phones.
    container.querySelectorAll("[data-gallery]").forEach(gallery => {
      let startX = 0;

      gallery.addEventListener("touchstart", e => {
        startX = e.changedTouches[0].screenX;
      }, { passive: true });

      gallery.addEventListener("touchend", e => {
        const endX = e.changedTouches[0].screenX;
        const distance = endX - startX;

        if (Math.abs(distance) > 40) {
          changeSlide(
            gallery.dataset.gallery,
            distance < 0 ? 1 : -1
          );
        }
      }, { passive: true });
    });
  });
}

function changeSlide(id, direction) {
  const p = products.find(x => x.id === id);

  if (!p) return;

  const images = getProductImages(p);

  if (images.length < 2) return;

  const current = galleryIndexes.get(id) || 0;
  const next = (current + direction + images.length) % images.length;

  showSlide(id, next);
}

function showSlide(id, index) {
  const p = products.find(x => x.id === id);

  if (!p) return;

  const images = getProductImages(p);

  if (!images.length) return;

  const next = Math.max(0, Math.min(index, images.length - 1));

  galleryIndexes.set(id, next);

  const image = document.querySelector(
    `[data-gallery-image="${id}"]`
  );

  if (image) {
    image.src = images[next];
  }

  const count = document.querySelector(
    `[data-gallery-count="${id}"]`
  );

  if (count) {
    count.textContent = `${next + 1} / ${images.length}`;
  }

  const dots = document.querySelector(
    `[data-gallery-dots="${id}"]`
  );

  if (dots) {
    dots.querySelectorAll("[data-slide-to]").forEach(dot => {
      const active = Number(dot.dataset.slideTo) === next;
      dot.style.background = active ? "#c8a45d" : "#888";
    });
  }
}

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function addToCart(id) {
  const p = products.find(x => x.id === id);

  if (!p) return;

  const item = cart.find(x => x.id === id);

  if (item) {
    item.quantity++;
  } else {
    cart.push({ id, quantity: 1 });
  }

  renderCart();
  openCart();
}

function renderCart() {
  $("#cart-count").textContent =
    cart.reduce((s, x) => s + x.quantity, 0);

  $("#cart-items").innerHTML = cart.length
    ? cart.map(x => {
        const p = products.find(y => y.id === x.id);

        return `<div class="cart-row">
          <span>${esc(p?.name)} × ${x.quantity}</span>

          <span>
            ${money((p?.price || 0) * x.quantity)}
            <button data-remove="${esc(x.id)}">Remove</button>
          </span>
        </div>`;
      }).join("")
    : "<p class='muted'>Your bag is empty.</p>";

  $("#cart-items").querySelectorAll("[data-remove]").forEach(b => {
    b.onclick = () => {
      cart = cart.filter(x => x.id !== b.dataset.remove);
      renderCart();
    };
  });

  $("#subtotal").textContent = money(
    cart.reduce((s, x) =>
      s + (products.find(p => p.id === x.id)?.price || 0) * x.quantity,
      0
    )
  );
}

function openCart() {
  $("#drawer").classList.add("open");
  $("#backdrop").classList.add("show");
}

function closeCart() {
  $("#drawer").classList.remove("open");
  $("#backdrop").classList.remove("show");
}

$("#cart-open").onclick = openCart;
$("#cart-close").onclick = closeCart;
$("#backdrop").onclick = closeCart;

$("#checkout-open").onclick = () => {
  if (!cart.length) return;

  closeCart();

  $("#checkout-modal").classList.add("show");
  $("#payment-result").hidden = true;
  $("#checkout-form").hidden = false;
};

$("#checkout-close").onclick = () =>
  $("#checkout-modal").classList.remove("show");

$("#checkout-modal").onclick = e => {
  if (e.target.id === "checkout-modal") {
    $("#checkout-modal").classList.remove("show");
  }
};

$("#checkout-form").onsubmit = async e => {
  e.preventDefault();

  $("#checkout-error").textContent = "";

  const btn = $("#place-order");
  btn.disabled = true;
  btn.textContent = "Creating order…";

  const f = new FormData(e.target);

  const customer = {
    name: f.get("name"),
    email: f.get("email"),
    address: f.get("address"),
    city: f.get("city"),
    postalCode: f.get("postalCode"),
    country: f.get("country")
  };

  const paymentMethod = f.get("paymentMethod");

  try {
    const r = await fetch("/.netlify/functions/create-order", {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        customer,
        paymentMethod,
        items: cart
      })
    });

    const data = await r.json();

    if (!r.ok) {
      throw new Error(data.error || "Could not create order");
    }

    const total = money(data.total);
    const id = data.orderId;

    $("#checkout-form").hidden = true;
    $("#payment-result").hidden = false;

    let html = `
      <h3>Order ${esc(id)} created</h3>

      <p class="fine">
        Order total: <b>${total}</b>.
        Your order is pending payment verification.
      </p>
    `;

    if (WALLETS[paymentMethod]) {
      html += `
        <div class="payment-box">
          <p><b>${esc(paymentMethod)} payment address</b></p>

          <code>${esc(WALLETS[paymentMethod])}</code><br>

          <button class="add-button" id="copy-wallet">
            COPY ADDRESS
          </button>

          <p class="fine">
            Send only ${esc(paymentMethod)} on the selected network.
            Contact the shop on Telegram with order ${esc(id)} to confirm
            the amount and payment. Do not send funds until you have
            confirmed the final amount and network with the seller.
          </p>

          <a class="gold-button full"
            href="${TELEGRAM}?text=${encodeURIComponent(
              "Hello, I placed order " + id + " for " + total +
              " using " + paymentMethod +
              ". Please confirm payment instructions."
            )}"
            target="_blank"
            rel="noopener">
            CONTACT SHOP ON TELEGRAM
          </a>
        </div>
      `;
    } else {
      html += `
        <p>
          Please continue to Telegram to arrange
          ${esc(paymentMethod)} payment and reference order
          <b>${esc(id)}</b>.
        </p>

        <a class="gold-button full"
          href="${TELEGRAM}?text=${encodeURIComponent(
            "Hello, I placed order " + id + " for " + total +
            ". I would like to arrange " + paymentMethod + " payment."
          )}"
          target="_blank"
          rel="noopener">
          CONTINUE TO TELEGRAM
        </a>
      `;
    }

    html += `
      <p class="fine">
        A payment is not confirmed until the shop verifies receipt.
        Keep your order reference.
      </p>
    `;

    $("#payment-result").innerHTML = html;

    const copy = $("#copy-wallet");

    if (copy) {
      copy.onclick = async () => {
        await navigator.clipboard.writeText(WALLETS[paymentMethod]);
        copy.textContent = "COPIED";
      };
    }

    cart = [];
    renderCart();

  } catch (err) {
    $("#checkout-error").textContent = err.message;

  } finally {
    btn.disabled = false;
    btn.textContent = "Place order";
  }
};

$("#year").textContent = new Date().getFullYear();

loadProducts();
