
const TELEGRAM = "https://t.me/paigespiranacfantasyshop";

const WALLETS = {
  "Bitcoin (BTC)": "1A2jPgQ3YKJEii4HsBCMjAuytREMFuMWub",
  "USDT (TRC20)": "THowjVVtw8oqkgRq1ykRgeyU1coD1yp1tG",
  "USDT (ERC20)": "0x581e0fe0558a1e21e71fa6854d6d76a763571965"
};

let products = [];
let cart = [];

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
  Object.entries(sections).forEach(([category, elementId]) => {
    const container = document.getElementById(elementId);

    if (!container) return;

    const items = products.filter(p =>
      p.active !== false && p.category === category
    );

    container.innerHTML = items.length
      ? items.map(p => `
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
      `).join("")
      : "<p class='muted'>New arrivals coming soon.</p>";

    container.querySelectorAll("[data-add]").forEach(button => {
      button.onclick = () => addToCart(button.dataset.add);
    });
  });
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

