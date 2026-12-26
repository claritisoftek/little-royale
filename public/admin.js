// SPDX-License-Identifier: GPL-3.0-or-later
import { $, all, e, format, api, icon as I } from "./common.js";
const pages = {
  shop: ["Shop settings", "user-round"],
  products: ["Products", "bag"],
  banners: ["Banners & offers", "gift"],
  occasions: ["Occasions", "party-popper"],
  looks: ["Style inspiration", "camera"],
  reviews: ["Reviews", "heart"],
  benefits: ["Benefits", "badge-check"],
  orders: ["Orders", "package"],
  subscribers: ["Subscribers", "mail"],
};
const labels = {
  id: "Product code",
  first: "First line",
  title: "Title",
  name: "Name",
  announcement: "Announcement bar",
  shippingThreshold: "Free shipping from (PKR)",
  deliveryFee: "Shipping fee (PKR)",
  email: "Contact email",
  about: "Our story",
  shipping: "Shipping & payment",
  returns: "Return policy",
  sizing: "Size guide",
  button: "Button label",
  dark: "Use light text on a dark photograph",
  original: "Price before discount (PKR)",
  price: "Selling price (PKR)",
  group: "Product type",
  newArrival: "New arrival",
  bestSeller: "Best seller",
  available: "Available for purchase",
  sample: "Show sample review label",
  rating: "Rating out of 5",
  items: "Product codes in this look",
  collection: "Collection to open",
  sizes: "Sizes",
  occasions: "Occasions",
};
const hints = {
  original: "Use 0 for a full-price product.",
  group: "For example, Dresses, Shoes or Gifts.",
  occasions:
    "Separate occasion names with commas. Match the labels on the storefront.",
  collection: "Use All, Sale, a category, an occasion or a product type.",
  sizes: "Separate sizes with commas or enter One size.",
  items: "Separate codes with commas. Find codes in Products.",
  id: "Used in style inspiration and saved bags.",
};
const instructions = {
  products:
    "Open a piece to edit sizes, stock, pricing and collections. The first five pieces marked as new arrivals or best sellers appear on the homepage.",
  banners:
    "The first image is the opening campaign. The other two also appear as seasonal offers. Choose wide photos with the subject on the right.",
  reviews:
    "Starter reviews are examples. Replace them with customer feedback you have permission to use, then clear the sample label.",
  occasions:
    "When renaming an occasion, update the matching occasion text on each product too.",
  looks: "Link each styling idea to one or more products by code.",
  benefits:
    "These five benefits open payment, shipping, gift packaging, returns and sizing information in that order.",
};
const statuses = [
  "Received",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
];
let data,
  version,
  orders,
  current = "shop",
  dirty = false,
  pending = 0;
const save = $("#save"),
  editor = $("#editor");
function msg(s, bad = false) {
  $("#status").textContent = s;
  $("#status").className = bad ? "error" : "";
}
function update() {
  save.disabled = !!pending || !dirty;
}
function change() {
  dirty = true;
  msg("You have unsaved changes.");
  update();
}
window.onbeforeunload = (ev) => {
  if (dirty) {
    ev.preventDefault();
    ev.returnValue = true;
  }
};
const option = (s, v) =>
  "<option " + (s === v ? "selected" : "") + ">" + e(s) + "</option>";
function field(k, v) {
  const name = labels[k] || k[0].toUpperCase() + k.slice(1),
    hint = hints[k] ? "<small>" + hints[k] + "</small>" : "";
  if (k === "image")
    return (
      '<div class="full image"><img src="' +
      e(v) +
      '" alt=""><label>Upload image<input type="file" accept="image/png,image/jpeg,image/webp"><small>JPG, PNG or WebP up to 5 MB</small></label></div>'
    );
  if (typeof v === "boolean")
    return (
      '<label class="check"><input type="checkbox" data-k="' +
      k +
      '" ' +
      (v ? "checked" : "") +
      ">" +
      name +
      "</label>"
    );
  if (k === "category")
    return (
      '<label>Category<select data-k="category">' +
      ["Girls", "Boys", "Baby", "Accessories", "Gifts"]
        .map((s) => option(s, v))
        .join("") +
      "</select></label>"
    );
  const big = [
    "about",
    "returns",
    "shipping",
    "sizing",
    "description",
    "quote",
  ].includes(k);
  const type =
    typeof v === "number" ? "number" : k === "email" ? "email" : "text";
  const item = big
    ? '<textarea data-k="' + k + '" maxlength="1800">' + e(v) + "</textarea>"
    : '<input type="' +
      type +
      '" data-k="' +
      k +
      '" value="' +
      e(v) +
      '" ' +
      (k === "id" ? "readonly" : "") +
      ' min="' +
      (["rating", "price"].includes(k) ? 1 : 0) +
      '" max="' +
      (k === "rating" ? 5 : 10000000) +
      '" maxlength="220">';
  return (
    '<label class="' +
    (big ? "full" : "") +
    '">' +
    name +
    item +
    hint +
    "</label>"
  );
}
function makeFields(el, row) {
  el.innerHTML =
    '<div class="fields">' +
    Object.entries(row)
      .sort(([k], [l]) => (l === "image") - (k === "image"))
      .map(([k, v]) => field(k, v))
      .join("") +
    "</div>";
  el.querySelectorAll("[data-k]").forEach(
    (input) =>
      (input.oninput = () => {
        const k = input.dataset.k;
        row[k] =
          input.type === "checkbox"
            ? input.checked
            : input.type === "number"
              ? input.valueAsNumber
              : input.value;
        if (["name", "title"].includes(k) && el.querySelector("summary strong"))
          el.querySelector("summary strong").textContent = input.value;
        change();
      }),
  );
  const file = el.querySelector("[type=file]");
  if (file)
    file.onchange = async () => {
      const f = file.files[0];
      if (!f) return;
      if (f.size > 5000000) {
        msg("Choose a file up to 5 MB.", true);
        return;
      }
      pending++;
      update();
      file.disabled = true;
      msg("Uploading image…");
      try {
        row.image = (await api("admin/upload", "POST", f)).url;
        el.querySelectorAll("img").forEach((im) => (im.src = row.image));
        change();
      } catch (err) {
        msg(err.message, true);
      } finally {
        pending--;
        file.disabled = false;
        update();
      }
    };
}
function draw(key, opened = -1) {
  current = key;
  $("#save").hidden = ["orders", "subscribers"].includes(key);
  document.querySelector("h1").textContent = pages[key][0];
  all("#pages button").forEach((b) =>
    b.classList.toggle("active", b.id === key),
  );
  msg(dirty ? "You have unsaved changes." : "");
  editor.innerHTML = instructions[key]
    ? '<p class="hint">' + instructions[key] + "</p>"
    : "";
  if (key === "orders" || key === "subscribers") {
    inbox(key);
    return;
  }
  if (key === "shop") {
    const el = document.createElement("div");
    el.className = "panel";
    makeFields(el, data.shop);
    editor.append(el);
    return;
  }
  const rows = data[key],
    allow = ["products", "looks", "reviews", "occasions"].includes(key);
  if (allow) {
    const bar = document.createElement("div");
    bar.className = "tools-row";
    bar.innerHTML =
      '<input aria-label="Search records" placeholder="Search ' +
      pages[key][0].toLowerCase() +
      '"><button class="btn" id="add">Add ' +
      {
        products: "product",
        reviews: "review",
        looks: "look",
        occasions: "occasion",
      }[key] +
      "</button>";
    editor.append(bar);
    bar.querySelector("input").oninput = (ev) =>
      all(".product").forEach(
        (el, i) =>
          (el.hidden = !JSON.stringify(rows[i])
            .toLowerCase()
            .includes(ev.target.value.toLowerCase().trim())),
      );
    $("#add").onclick = () => {
      const blank = {
        products: {
          ...rows[0],
          id: "p" + crypto.randomUUID().slice(0, 8),
          title: "New product",
          price: 1,
          original: 0,
          description: "",
          available: false,
          bestSeller: false,
          newArrival: false,
        },
        looks: {
          title: "New look",
          description: "",
          items: data.products[0].id,
          image: data.products[0].image,
        },
        reviews: { name: "", quote: "", sample: false, rating: 5 },
        occasions: { title: "New occasion", image: "/art/i0.webp" },
      };
      rows.unshift(blank[key]);
      draw(key, 0);
      change();
    };
  }
  rows.forEach((row, i) => {
    const el = document.createElement("details");
    el.className = "product panel";
    makeFields(el, row);
    const sum = document.createElement("summary");
    sum.innerHTML =
      (row.image ? '<img src="' + e(row.image) + '" alt="">' : "") +
      "<span><strong>" +
      e(row.title || row.name || "New review") +
      "</strong><small>" +
      (key === "products"
        ? e(row.id) +
          " · PKR " +
          format(row.price) +
          (row.available ? "" : " · Sold out")
        : key === "banners"
          ? ["Main campaign", "Seasonal feature", "Sale feature"][i]
          : "") +
      "</small></span>" +
      I("chevron-down");
    el.prepend(sum);
    el.open = i === opened;
    if (allow) {
      const tools = document.createElement("div");
      tools.className = "record-actions";
      if (i > 0) {
        const up = document.createElement("button");
        up.textContent = "Move to first";
        up.onclick = () => {
          rows.splice(i, 1);
          rows.unshift(row);
          draw(key, 0);
          change();
          window.scrollTo(0, 0);
        };
        tools.append(up);
      }
      if (rows.length > 1) {
        const remove = document.createElement("button");
        remove.className = "remove";
        remove.textContent = "Remove";
        remove.onclick = () => {
          if (
            confirm("Remove this entry? The change goes live when you save.")
          ) {
            rows.splice(i, 1);
            draw(key);
            change();
          }
        };
        tools.append(remove);
      }
      el.append(tools);
    }
    editor.append(el);
  });
}
function count() {
  $("#orders b").textContent = orders.filter(
    (o) => o.status === "Received",
  ).length;
}
async function inbox(key) {
  try {
    const rows = await api("admin/" + key);
    if (current !== key) return;
    if (key === "subscribers") {
      editor.innerHTML =
        '<div class="panel"><h3>' +
        rows.length +
        " subscribers</h3>" +
        rows
          .map(
            (r) =>
              '<div class="line"><span>' +
              e(r.email) +
              "</span><small>" +
              new Date(r.created).toLocaleDateString() +
              "</small></div>",
          )
          .join("") +
        "</div>";
      return;
    }
    orders = rows;
    count();
    editor.innerHTML =
      '<div class="tools-row"><input aria-label="Search orders" placeholder="Order number or customer"><select aria-label="Filter status"><option>All orders</option>' +
      statuses.map((s) => option(s)).join("") +
      '</select></div><div id="list"></div>';
    const filter = $(".tools-row select"),
      query = $(".tools-row input");
    function list() {
      const visible = orders.filter(
        (o) =>
          (filter.selectedIndex === 0 || o.status === filter.value) &&
          JSON.stringify(o)
            .toLowerCase()
            .includes(query.value.trim().toLowerCase()),
      );
      $("#list").innerHTML =
        visible
          .map((o) => {
            const c = o.customer;
            return `<article class="panel order"><div class="between"><h3>${e(o.id)}</h3><select aria-label="Order status">${statuses.map((s) => option(s, o.status)).join("")}</select></div><small>${new Date(o.created).toLocaleString()}</small><p><b>${e(c.name)}</b><br>${e(o.email)} · ${e(c.phone)}<br>${e(c.address)}, ${e(c.city)}</p>${c.gift ? "<p>Gift packaging · " + e(c.note) + "</p>" : ""}<div class="summary">${o.items.map((i) => "<div>" + i.qty + " × " + e(i.title) + " · " + e(i.size) + " · PKR " + format(i.price * i.qty) + "</div>").join("")}</div><div>Shipping · PKR ${format(o.delivery)}</div><b>Cash on delivery · PKR ${format(o.total)}</b></article>`;
          })
          .join("") || '<div class="panel">No matching orders.</div>';
      all(".order select").forEach(
        (s, i) =>
          (s.onchange = async () => {
            const o = visible[i];
            s.disabled = true;
            try {
              await api("admin/orders", "PATCH", { id: o.id, status: s.value });
              o.status = s.value;
              count();
              if (current === "orders") {
                list();
                msg(
                  "Order updated. The customer can see the new status in Track Order.",
                );
              }
            } catch (err) {
              msg(err.message, true);
              s.value = o.status;
              s.disabled = false;
            }
          }),
      );
    }
    list();
    filter.onchange = query.oninput = list;
  } catch (err) {
    msg(err.message, true);
  }
}
save.onclick = async () => {
  for (const [key, value] of Object.entries(data)) {
    const rows = Array.isArray(value) ? value : [value];
    for (const [i, row] of rows.entries())
      for (const [k, v] of Object.entries(row)) {
        if (
          (typeof v === "string" && !v.trim()) ||
          (typeof v === "number" &&
            (!Number.isInteger(v) ||
              v < 0 ||
              v > 10000000 ||
              (k === "price" && !v) ||
              (k === "rating" && (v < 1 || v > 5)))) ||
          (k === "email" && !/^\S+@\S+\.\S+$/.test(v))
        ) {
          draw(key, i);
          msg("Check the " + (labels[k] || k) + " field.", true);
          const input = all('[data-k="' + k + '"]')[i];
          input?.focus();
          return;
        }
      }
  }
  const snapshot = JSON.stringify(data);
  pending++;
  update();
  msg("Saving changes…");
  try {
    const r = await api("admin/content", "PUT", { data, version });
    version = r.version;
    dirty = JSON.stringify(data) !== snapshot;
    if (!dirty && !["orders", "subscribers"].includes(current)) draw(current);
    msg(
      dirty
        ? "New edits still need saving."
        : "Changes saved to the storefront.",
    );
  } catch (err) {
    msg(err.message, true);
  } finally {
    pending--;
    update();
  }
};
async function init() {
  try {
    orders = await api("admin/orders");
    ({ data, version } = await api("content"));
    $("#pages").innerHTML = Object.entries(pages)
      .map(
        ([key, [label, ic]]) =>
          (key === "shop"
            ? "<p>Storefront</p>"
            : key === "orders"
              ? "<p>Customers</p>"
              : "") +
          '<button id="' +
          key +
          '">' +
          I(ic) +
          label +
          (key === "orders" ? "<b></b>" : "") +
          "</button>",
      )
      .join("");
    all("#pages button").forEach(
      (b) =>
        (b.onclick = () => {
          draw(b.id);
          window.scrollTo(0, 0);
        }),
    );
    count();
    draw("shop");
  } catch (err) {
    $(".layout").style.display = "block";
    $("aside").hidden = true;
    $("h1").textContent = "Owner access required";
    save.hidden = true;
    msg(err.message, true);
    editor.innerHTML =
      '<a class="link" target="_top" href="/signin-with-chatgpt?return_to=/admin">Sign in with ChatGPT</a>';
  }
}
init();
