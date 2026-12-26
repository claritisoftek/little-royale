// SPDX-License-Identifier: GPL-3.0-or-later
import { $, all, e, logo, format, parts, api, icon as I } from "./common.js";
const get = (k, d = []) => {
  try {
    return JSON.parse(localStorage.getItem("lr-" + k)) ?? d;
  } catch {
    return d;
  }
};
const save = (k, v) => {
  try {
    localStorage.setItem("lr-" + k, JSON.stringify(v));
  } catch {}
};
let data,
  version,
  P,
  shop,
  slide = 0,
  bag = get("bag"),
  wishlist = get("wishlist"),
  currency = get("currency", "PKR"),
  gift = false,
  note = "",
  timer,
  cleanup = () => {};
const modal = $("#modal"),
  inner = $("#inner");
const product = (id) => P.find((p) => p.id === id);
const price = (n) =>
  currency === "PKR"
    ? "PKR " + format(n)
    : currency +
      " " +
      format(Math.round((n * 100) / (currency === "USD" ? 280 : 76)) / 100);
const money = (p) =>
  '<span class="price ' +
  (p.original > p.price ? "discount" : "") +
  '">' +
  price(p.price) +
  (p.original > p.price ? "<del>" + price(p.original) + "</del>" : "") +
  "</span>";
const href = (c) => "#shop/" + encodeURIComponent(c);
const link = (c) => '<a href="' + href(c) + '">' + e(c) + "</a>";
const action = (doit, label, cls = "") =>
  '<button class="' + cls + '" data-do="' + doit + '">' + label + "</button>";
const btn = (label, c) =>
  '<a class="btn" href="' +
  href(c) +
  '">' +
  e(label) +
  I("arrow-right") +
  "</a>";
const title = (t) => '<h2 id="dialog-title">' + e(t) + "</h2>";
const click = (n, t) =>
  '<button data-do="' +
  n +
  '" class="line">' +
  e(t) +
  I("chevron-right") +
  "</button>";
const chips = () =>
  data.occasions
    .map(
      (o) =>
        '<a class="category" href="' +
        href(o.title) +
        '"><span class="orb"><img src="' +
        e(o.image) +
        '" alt=""></span>' +
        e(o.title) +
        "</a>",
    )
    .join("");
function show(content, mode = "drawer") {
  cleanup();
  cleanup = () => {};
  modal.className = mode;
  inner.innerHTML =
    mode === "wide" ? content : '<div class="pad">' + content + "</div>";
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function alertText(t) {
  clearTimeout(timer);
  $("#toast").textContent = t;
  timer = setTimeout(() => ($("#toast").textContent = ""), 3200);
}
function header() {
  document.title = shop.name + " | Children’s Partywear";
  $("#message").innerHTML =
    "<span>" +
    I("gift") +
    " Free Shipping on Orders Over " +
    price(shop.shippingThreshold) +
    "</span><span>" +
    e(shop.announcement) +
    " " +
    I("magic") +
    "</span>";
  $("[data-do=currency]").innerHTML = currency + I("chevron-down");
  $(".logo").innerHTML = logo(shop);
  $("nav").innerHTML = [
    "Girls",
    "Boys",
    "Baby",
    "Occasions",
    "Accessories",
    "New In",
    "Sale",
  ]
    .map((c) =>
      c === "Occasions" ? '<a href="#occasions">Occasions</a>' : link(c),
    )
    .join("");
  for (const [name, sym] of Object.entries({
    menu: "menu",
    account: "user-round",
    bag: "bag",
    wishlist: "heart",
    close: "x",
  }))
    $("[data-do=" + name + "]").innerHTML = I(sym);
  $("#search").innerHTML = "<span>Search for partywear...</span>" + I("search");
  counts();
}
function counts() {
  $("[data-do=bag]").innerHTML =
    I("bag") + "<b>" + bag.reduce((n, i) => n + i.qty, 0) + "</b>";
  $("[data-do=wishlist]").innerHTML =
    I("heart") + (wishlist.length ? "<b>" + wishlist.length + "</b>" : "");
  all(".wish").forEach((b) =>
    b.setAttribute("aria-pressed", wishlist.includes(b.dataset.save)),
  );
  save("bag", bag);
  save("wishlist", wishlist);
}
function banner(i) {
  slide = i;
  const b = data.banners[i],
    h = $(".hero");
  h.classList.toggle("dark", b.dark);
  h.classList.toggle("alt", i !== 0);
  $(".campaign").src = b.image;
  $(".campaign").alt = b.title + " collection";
  $(".hero-copy").innerHTML =
    `<div class="appear"><h1><span>${e(b.first)}</span><strong>${e(b.title)}${i ? "" : '<svg viewBox="0 0 48 60" class="sketch" fill="none" aria-hidden="true"><path d="M23 55C22 42 3 26 5 14C6 1 17 6 22 21C27 3 41 -6 42 10C43 22 24 40 23 55Z" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/></svg>'}</strong></h1><p>${e(b.description)}</p>${btn(b.button, b.collection)}</div>`;
  $(".dots").innerHTML = data.banners
    .map(
      (b, n) =>
        '<button data-slide="' +
        n +
        '" aria-label="' +
        e(b.title) +
        '" aria-pressed="' +
        (i === n) +
        '"></button>',
    )
    .join("");
  $(".pledge").innerHTML = [
    "Premium<br>Quality",
    "Made for<br>Magical Moments",
    "Styles Kids<br>Love",
  ]
    .map((s, j) => "<div>" + I(["diamond", "magic", "heart"][j]) + s + "</div>")
    .join("");
  const fit = () => {
    const el = $(".hero h1 strong");
    if (!el.offsetWidth) return;
    el.style.fontSize = "";
    const limit = $(".hero").offsetWidth * (innerWidth > 760 ? 0.362 : 0.83);
    if (el.offsetWidth > limit)
      el.style.fontSize = limit / el.offsetWidth + "em";
  };
  document.fonts.ready.then(fit);
  window.onresize = fit;
}
function card(p) {
  const sale = p.original > p.price;
  return `<article class="card"><button data-open="${p.id}" class="card-link"><span class="photo"><img loading="lazy" src="${e(p.image)}" alt="${e(p.title)}">${!p.available || sale ? '<span class="badge">' + (!p.available ? "Sold out" : "−" + Math.round((1 - p.price / p.original) * 100) + "%") + "</span>" : ""}</span><span class="card-name">${e(p.title)}</span>${money(p)}</button><button class="wish" data-save="${p.id}" aria-pressed="${wishlist.includes(p.id)}" aria-label="Save ${e(p.title)}">${I("heart")}</button></article>`;
}
function matches(p, c) {
  if (c === "All") return true;
  if (c === "New In") return p.newArrival;
  if (c === "Best Sellers") return p.bestSeller;
  if (c === "Sale") return p.original > p.price;
  if (c === "Wishlist") return wishlist.includes(p.id);
  if (c.startsWith("Search: ")) return search(c.slice(8)).includes(p);
  return [p.category, p.group, ...parts(p.occasions)].includes(c);
}
const search = (q) =>
  P.filter((p) =>
    q
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((s) =>
        [p.title, p.category, p.group, p.occasions, p.description]
          .join(" ")
          .toLowerCase()
          .includes(s.replace(/s$/, "")),
      ),
  );
function shelf(id, name, caption, c) {
  let items = P.filter((p) => matches(p, c)).slice(0, 5);
  $(id).hidden = !items.length;
  $(id).innerHTML =
    '<div class="section-head"><h2>' +
    name +
    "</h2><p>" +
    caption +
    '</p><a class="more" href="' +
    href(c) +
    '">View All ' +
    I("arrow-right") +
    '</a></div><div class="grid">' +
    items.map(card).join("") +
    "</div>";
}
function home() {
  header();
  banner(slide);
  $(".occasions .more").innerHTML = "View All " + I("arrow-right");
  $(".categories").innerHTML = chips();
  shelf(
    "#new",
    "New Arrivals",
    "Fresh styles for brighter celebrations",
    "New In",
  );
  shelf(
    "#best",
    "Best Sellers",
    "Favourites from the collection",
    "Best Sellers",
  );
  $(".promos").innerHTML = data.banners
    .slice(1)
    .map(
      (b) =>
        '<article class="promo"><img loading="lazy" src="' +
        e(b.image) +
        '" alt=""><h2>' +
        e(b.title) +
        "</h2>" +
        btn(b.button, b.collection) +
        "</article>",
    )
    .join("");
  $(".inspiration .more").innerHTML = "View Gallery " + I("arrow-right");
  $("#looks").innerHTML = data.looks
    .slice(0, 4)
    .map(
      (l, i) =>
        '<button class="look" data-look="' +
        i +
        '"><img loading="lazy" src="' +
        e(l.image) +
        '" alt=""><span>' +
        e(l.title) +
        "</span></button>",
    )
    .join("");
  $("#reviews").innerHTML = data.reviews
    .map(
      (r) =>
        '<article class="review"><div class="stars" aria-label="' +
        r.rating +
        ' out of 5 stars">' +
        "★".repeat(r.rating) +
        "</div><p>“" +
        e(r.quote) +
        "”</p><b>" +
        e(r.name) +
        "</b>" +
        (r.sample ? "<small>Sample review</small>" : "") +
        "</article>",
    )
    .join("");
  $(".perks").innerHTML = data.benefits
    .map((b, i) =>
      action(
        ["shipping", "shipping", "gift", "returns", "size"][i],
        I(["shield-check", "truck", "gift", "leaf", "heart"][i]) +
          "<span><strong>" +
          e(b.title) +
          "</strong><small>" +
          e(b.description) +
          "</small></span>",
      ),
    )
    .join("");
  $("#join").innerHTML =
    I("mail") +
    "<div><h3>Join the " +
    e(shop.name) +
    " Family</h3><p>Be the first to know about new arrivals, offers and celebration ideas.</p></div>";
  $(".columns").innerHTML =
    `<div><a href="#home" class="logo">${logo(shop)}</a><p>${e(shop.about)}</p></div><div><h3>Shop</h3>${["Girls", "Boys", "Baby", "Accessories", "Gifts", "Sale"].map(link).join("")}</div><div><h3>Help</h3>${action("track", "Track Order") + action("shipping", "Shipping Info") + action("returns", "Returns & Exchanges") + action("size", "Size Guide") + action("help", "Contact Us")}</div><div><h3>About</h3>${action("about", "Our Story") + action("gift", "Gift Packaging")}<a href="#reviews">Reviews</a><a href="./admin/">Admin preview</a></div>`;
  $(".copyright").innerHTML =
    "<span>© " +
    new Date().getFullYear() +
    " " +
    e(shop.name) +
    ". All rights reserved.</span><span>Made with love for little celebrations.</span>";
}
function route(scroll = true) {
  if (modal.open) modal.close();
  const hash = location.hash,
    shopping = hash.startsWith("#shop/");
  $("#home").hidden = shopping;
  $("#catalog").hidden = !shopping;
  all("nav a").forEach((n) =>
    n.classList.toggle("active", hash === n.getAttribute("href")),
  );
  if (!shopping) {
    if (scroll && ["#occasions", "#reviews", "#new", "#best"].includes(hash))
      $(hash).scrollIntoView();
    else if (scroll) window.scrollTo(0, 0);
    return;
  }
  let c;
  try {
    c = decodeURIComponent(hash.slice(6));
  } catch {
    c = "All";
  }
  const list = P.filter((p) => matches(p, c));
  let tags = [
    "All",
    "New In",
    "Best Sellers",
    ...new Set(P.map((p) => p.group)),
    "Sale",
  ];
  $("#catalog").innerHTML =
    `<div class="breadcrumb"><a href="#home">Home</a> / ${e(c)}</div><div class="catalog-top"><h1>${c === "All" ? "Shop the Collection" : e(c)}</h1><select id="sort" aria-label="Sort products"><option>Featured</option><option>Price low to high</option><option>Price high to low</option></select></div><div class="filters">${tags.map(link).join("")}</div><div class="grid"></div>`;
  all(".filters a").forEach((a) =>
    a.classList.toggle("active", a.getAttribute("href") === hash),
  );
  const draw = () => {
    let direction = [0, 1, -1][$("#sort").selectedIndex];
    $("#catalog .grid").innerHTML =
      [...list]
        .sort((a, b) => (a.price - b.price) * direction)
        .map(card)
        .join("") ||
      '<div class="empty"><h3>' +
        (c === "Wishlist" ? "Your wishlist is empty" : "No matching pieces") +
        "</h3>" +
        btn("Shop the Collection", "All") +
        "</div>";
  };
  $("#sort").onchange = draw;
  draw();
  if (scroll) window.scrollTo(0, 0);
}
function row(p) {
  return (
    '<button class="line" data-open="' +
    p.id +
    '"><img src="' +
    e(p.image) +
    '" alt=""><span>' +
    e(p.title) +
    money(p) +
    "</span>" +
    I("chevron-right") +
    "</button>"
  );
}
function toggle(id) {
  wishlist = wishlist.includes(id)
    ? wishlist.filter((x) => x !== id)
    : [...wishlist, id];
  counts();
  if (location.hash === "#shop/Wishlist" && !modal.open) route(false);
  const b = $(".savelink");
  if (b) {
    b.classList.toggle("saved", wishlist.includes(id));
    b.innerHTML =
      I("heart") +
      (wishlist.includes(id) ? "Saved to wishlist" : "Save to wishlist");
  }
}
function detail(id) {
  const p = product(id),
    sizes = parts(p.sizes);
  let size = sizes.length === 1 ? sizes[0] : "";
  show(
    `<div class="detail"><img src="${e(p.image)}" alt="${e(p.title)}"><div class="pad">${title(p.title)}${money(p)}<p>${e(p.description)}</p><div class="between"><b>Choose size</b><button class="link" id="guide">Size guide</button></div><div class="sizes">${sizes.map((s) => '<button aria-pressed="' + (s === size) + '">' + e(s) + "</button>").join("")}</div><p id="sizeInfo" hidden>${e(shop.sizing)}</p><div class="notice" role="alert"></div><button class="btn" id="add" ${p.available ? "" : "disabled"}>${p.available ? "Add to Bag" : "Sold Out"} ${I("bag")}</button><button class="savelink ${wishlist.includes(id) ? "saved" : ""}" data-save="${id}">${I("heart")}${wishlist.includes(id) ? "Saved to wishlist" : "Save to wishlist"}</button></div></div>`,
    "wide",
  );
  $("#guide").onclick = () => ($("#sizeInfo").hidden = !$("#sizeInfo").hidden);
  all(".sizes button").forEach(
    (b) =>
      (b.onclick = () => {
        size = b.textContent;
        all(".sizes button").forEach((x) =>
          x.setAttribute("aria-pressed", x === b),
        );
        $(".notice").textContent = "";
      }),
  );
  $("#add").onclick = () => {
    if (!size) {
      $(".notice").textContent = "Please choose a size.";
      return;
    }
    const item = bag.find((i) => i.id === id && i.size === size);
    if (item && item.qty === 20) {
      $(".notice").textContent = "The limit is 20 per size.";
      return;
    }
    if (item) item.qty++;
    else bag.push({ id, size, qty: 1 });
    counts();
    shoppingBag();
  };
}
function totals() {
  const sub = bag.reduce((n, i) => n + product(i.id).price * i.qty, 0),
    delivery = sub >= shop.shippingThreshold ? 0 : shop.deliveryFee;
  return (
    '<div class="summary"><div class="between">Subtotal<span>' +
    price(sub) +
    '</span></div><div class="between">Shipping<span>' +
    (delivery ? price(delivery) : "Free") +
    '</span></div><div class="between"><b>Total</b><b>' +
    price(sub + delivery) +
    "</b></div></div>" +
    (currency !== "PKR"
      ? "<p>Estimated conversion. Pay PKR " +
        format(sub + delivery) +
        " on delivery in the full store.</p>"
      : "")
  );
}
function shoppingBag() {
  show(
    title("Shopping Bag") +
      (bag.length
        ? bag
            .map((item, n) => {
              const p = product(item.id);
              return `<div class="line"><img src="${e(p.image)}" alt=""><div>${e(p.title)}<small>${e(item.size)} · ${price(p.price * item.qty)}</small><div class="qty"><button aria-label="Decrease quantity" data-minus="${n}">${I("minus")}</button>${item.qty}<button aria-label="Increase quantity" data-plus="${n}" ${item.qty === 20 ? "disabled" : ""}>${I("plus")}</button></div></div><button aria-label="Remove ${e(p.title)}" data-remove="${n}">${I("trash-2")}</button></div>`;
            })
            .join("") +
          totals() +
          action("checkout", "Checkout", "btn") +
          action("gift", I("move-3d") + " Preview gift packaging", "savelink")
        : "<p>Your shopping bag is empty.</p>" +
          btn("Shop the Collection", "All")),
  );
  all("[data-minus],[data-plus],[data-remove]").forEach(
    (b) =>
      (b.onclick = () => {
        const i = Number(Object.values(b.dataset)[0]);
        bag[i].qty += b.hasAttribute("data-plus") ? 1 : -1;
        if (b.hasAttribute("data-remove") || bag[i].qty < 1) bag.splice(i, 1);
        counts();
        shoppingBag();
      }),
  );
}
function submit(el, fn) {
  el.onsubmit = async (ev) => {
    ev.preventDefault();
    const b = el.querySelector(".btn");
    b.disabled = true;
    try {
      await fn(Object.fromEntries(new FormData(el)));
    } catch (err) {
      el.querySelector(".notice").textContent = err.message;
    } finally {
      b.disabled = false;
    }
  };
}
function checkout() {
  show(
    title("Checkout") +
      '<p>Cash on delivery · Pakistan</p><form id="checkout"><p>Demo checkout with sample details. No order will be sent.</p>' +
      [
        ["name", "Full name"],
        ["email", "Email address", "email"],
        ["phone", "Phone number", "tel"],
        ["address", "Delivery address"],
        ["city", "City"],
      ]
        .map(
          ([k, label, t]) =>
            "<label>" +
            label +
            '<input required type="' +
            (t || "text") +
            '" name="' +
            k +
            '" maxlength="180"></label>',
        )
        .join("") +
      '<label class="check"><input type="checkbox" id="gift" ' +
      (gift ? "checked" : "") +
      '> Include gift packaging</label><textarea name="note" maxlength="250" aria-label="Gift note" placeholder="Optional gift note" ' +
      (gift ? "" : "hidden") +
      ">" +
      e(note) +
      "</textarea>" +
      totals() +
      '<div class="notice" role="alert"></div><button class="btn">Simulate order</button></form>' +
      action("bag", "Back to bag", "savelink"),
  );
  $("#gift").onchange = () => {
    gift = $("#gift").checked;
    $("textarea").hidden = !gift;
  };
  $("textarea").oninput = () => (note = $("textarea").value);
  submit($("#checkout"), async (vals) => {
    const result = await api("orders", "POST", {
      ...vals,
      gift,
      items: bag,
      version,
    });
    save("orders", [result.id, ...get("orders")]);
    bag = [];
    counts();
    gift = false;
    note = "";
    show(
      title("Demo order complete") +
        "<p>Try tracking this sample order. Nothing was submitted.</p><h3>" +
        result.id +
        "</h3><p>Pay PKR " +
        format(result.total) +
        " on delivery.</p>" +
        action("track", "Track order", "btn"),
    );
  });
}
function track(id = "") {
  show(
    title("Track Order") +
      '<form id="track"><p>Track a demo order from this tab.</p><label>Order number<input name="id" required placeholder="LR-XXXXXXXX" value="' +
      e(id || get("orders")[0] || "") +
      '"></label><label>Email address<input type="email" name="email" required></label><div class="notice" role="alert"></div><button class="btn">Find Order</button></form>',
  );
  submit($("#track"), async (v) => {
    const r = await api("track", "POST", v);
    show(
      title(r.id) +
        "<h3>" +
        e(r.status) +
        "</h3><p>" +
        new Date(r.created).toLocaleDateString() +
        "</p>" +
        r.items
          .map(
            (i) =>
              '<div class="line">' +
              i.qty +
              " × " +
              e(i.title) +
              " · " +
              e(i.size) +
              "</div>",
          )
          .join("") +
        '<div class="line">Total including shipping <b>PKR ' +
        format(r.total) +
        "</b></div>" +
        action("track", "Track another order", "btn"),
    );
  });
}
function gallery(i) {
  const l = data.looks[i];
  show(
    title(l.title) +
      "<p>" +
      e(l.description) +
      "</p>" +
      parts(l.items).map(product).filter(Boolean).map(row).join("") +
      '<div class="between"><button class="line" data-look="' +
      ((i + data.looks.length - 1) % data.looks.length) +
      '">Previous</button><button class="line" data-look="' +
      ((i + 1) % data.looks.length) +
      '">Next look ' +
      I("chevron-right") +
      "</button></div>",
  );
}
async function preview() {
  show(
    title("Gift Packaging") +
      '<div class="gift-preview" role="img" aria-label="Blush gift box with satin gold ribbon"></div><p id="gift-tip">Add a gift box and a personal note at checkout.</p>' +
      btn("Shop Gifts", "Gifts") +
      (bag.length ? action("bag", "Return to bag", "savelink") : ""),
  );
  const host = $(".gift-preview");
  try {
    const m = await import("./motion.js");
    if (host.isConnected) {
      cleanup = m.present(host);
      $("#gift-tip").textContent =
        "Drag to turn the box or tap to open it. Add a personal gift note at checkout.";
    }
  } catch {}
}
const actions = {
  close: () => modal.close(),
  bag: shoppingBag,
  checkout,
  track: () => track(),
  gallery: () => gallery(0),
  gift: preview,
  occasions: () =>
    show(
      title("Shop by Occasion") +
        '<div class="quick">' +
        chips() +
        "</div>" +
        btn("View all collections", "All"),
    ),
  wishlist: () => {
    modal.close();
    if (location.hash === "#shop/Wishlist") route();
    location.hash = href("Wishlist");
  },
  account: () => {
    show(
      title("My Orders") +
        "<p>Recent orders on this device</p>" +
        get("orders")
          .map(
            (id) =>
              '<button class="line" data-order="' +
              e(id) +
              '">' +
              e(id) +
              I("chevron-right") +
              "</button>",
          )
          .join("") +
        action("track", "Track an order", "btn") +
        action("wishlist", "View wishlist", "savelink"),
    );
    all("[data-order]").forEach(
      (b) => (b.onclick = () => track(b.dataset.order)),
    );
  },
  menu: () =>
    show(
      title("Shop") +
        [
          "Girls",
          "Boys",
          "Baby",
          "Accessories",
          "New In",
          "Best Sellers",
          "Gifts",
          "Sale",
        ]
          .map(
            (c) =>
              '<a class="line" href="' +
              href(c) +
              '">' +
              e(c) +
              I("chevron-right") +
              "</a>",
          )
          .join("") +
        click("occasions", "Occasions") +
        click("account", "My orders") +
        click("help", "Help") +
        click("currency", currency),
    ),
  currency: () => {
    show(
      title("Display currency") +
        "<p>Checkout is in PKR. USD and AED prices are estimates using fixed rates.</p>" +
        ["PKR", "USD", "AED"]
          .map(
            (c) =>
              '<button data-currency="' +
              c +
              '" class="line">' +
              c +
              (currency === c ? I("check") : "") +
              "</button>",
          )
          .join(""),
    );
    all("[data-currency]").forEach(
      (b) =>
        (b.onclick = () => {
          currency = b.dataset.currency;
          save("currency", currency);
          home();
          route(false);
        }),
    );
  },
  search: () => {
    show(
      title("Search") +
        '<form id="finder"><input type="search" aria-label="Search products" placeholder="Search for partywear..." autocomplete="off"></form><div class="searchlist"></div>',
    );
    const input = $("#finder input");
    input.focus();
    input.oninput = () => {
      const found = search(input.value);
      $(".searchlist").innerHTML = found.length
        ? "<p>" +
          (input.value ? "Matching pieces" : "New arrivals") +
          "</p>" +
          found.slice(0, 6).map(row).join("") +
          btn(
            "View all results",
            input.value ? "Search: " + input.value : "All",
          )
        : "<p>No results. Try “gown”, “shoes” or “vest”.</p>";
    };
    input.oninput();
    $("#finder").onsubmit = (ev) => {
      ev.preventDefault();
      modal.close();
      location.hash = href(input.value ? "Search: " + input.value : "All");
    };
  },
  help: () =>
    show(
      title("How can we help?") +
        click("shipping", "Shipping & payment") +
        click("track", "Track an order") +
        click("size", "Size guide") +
        click("returns", "Returns & exchanges") +
        click("gift", "Gift packaging") +
        '<p style="margin-top:2em">Contact us<br><a class="link" href="mailto:' +
        e(shop.email) +
        '">' +
        e(shop.email) +
        "</a></p>",
    ),
};
for (const [key, heading, field] of [
  ["size", "Size Guide", "sizing"],
  ["returns", "Returns & Exchanges", "returns"],
  ["shipping", "Shipping & Payment", "shipping"],
  ["about", "Our Story", "about"],
])
  actions[key] = () =>
    show(
      title(heading) +
        "<p>" +
        e(shop[field]) +
        "</p>" +
        action("help", "Contact us", "link"),
    );
function bind() {
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("button,a");
    if (!b) return;
    const d = b.dataset;
    if (b.tagName === "A" && modal.open) modal.close();
    if (d.do) actions[d.do]();
    if (d.open) detail(d.open);
    if (d.save) toggle(d.save);
    if (d.look !== undefined) gallery(Number(d.look));
    if (d.slide !== undefined) banner(Number(d.slide));
  });
  modal.onclick = (ev) => {
    if (ev.target === modal) modal.close();
  };
  modal.onclose = () => {
    cleanup();
    cleanup = () => {};
    inner.replaceChildren();
    if (location.hash === "#shop/Wishlist") route(false);
  };
  window.onhashchange = () => route();
  $("#subscribe").onsubmit = async (ev) => {
    ev.preventDefault();
    const form = ev.target;
    try {
      await api("subscribe", "POST", { email: form.elements.email.value });
      form.innerHTML =
        "<strong>Signup preview complete. No email was saved.</strong>";
    } catch (err) {
      alertText(err.message);
    }
  };
}
async function init() {
  ({ data, version } = await api("content"));
  P = data.products;
  shop = data.shop;
  bag = bag.filter(
    (i) =>
      product(i.id)?.available && parts(product(i.id).sizes).includes(i.size),
  );
  wishlist = wishlist.filter(product);
  bind();
  home();
  route();
  import("./motion.js").then((m) => m.celebrate($(".foil"))).catch(() => {});
}
init().catch(() => {
  $(".hero-copy").innerHTML =
    "<h2>Unable to load the boutique</h2><p>Please refresh the page.</p>";
});
