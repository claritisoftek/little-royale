// SPDX-License-Identifier: GPL-3.0-or-later
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import worker from "../dist/server/index.js";
import { database } from "./dev.mjs";
const storage = new Map();
const env = {
  DB: database(":memory:"),
  ADMIN_EMAIL: "owner@example.org",
  BUCKET: {
    put(k, body, { httpMetadata }) {
      storage.set(k, { body, httpMetadata });
    },
    get(k) {
      return storage.get(k);
    },
  },
};
const origin = "https://boutique.example.org";
function client(path, init = {}, owner = true) {
  const headers = new Headers(init.headers);
  if (owner) headers.set("oai-authenticated-user-email", env.ADMIN_EMAIL);
  return worker.fetch(new Request(origin + path, { ...init, headers }), env);
}
import { build } from "esbuild";
function write(method, data) {
  return {
    method,
    body: JSON.stringify(data),
    headers: { "x-boutique": "1", origin, "content-type": "application/json" },
  };
}
const wait = () => new Promise((r) => setTimeout(r, 55));
async function dom(path, name) {
  const html = await (await client(path)).text();
  const { window: w } = new JSDOM(html, {
    url: origin + path,
    runScripts: "outside-only",
  });
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    if (this.open) {
      this.open = false;
      this.onclose?.();
    }
  };
  w.scrollTo = () => {};
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.document.fonts = { ready: Promise.resolve() };
  w.fetch = (p, i) => client(p, i, path === "/admin");
  const js = await build({
    entryPoints: ["public/" + name + ".js"],
    write: false,
    bundle: true,
    format: "iife",
    external: ["/motion.js"],
  });
  w.eval(js.outputFiles[0].text);
  await wait();
  return { $: (s) => w.document.querySelector(s), w };
}
test("Packaged assets and all catalog photos", async () => {
  for (const path of [
    "/",
    "/admin",
    "/style.css",
    "/admin.css",
    "/admin.js",
    "/store.js",
    "/icons.js",
    "/common.js",
    "/motion.js",
    "/script.woff2",
    "/dm-sans.woff2",
    "/italic.woff2",
    "/cormorant-garamond.woff2",
    "/crown.svg",
  ]) {
    const r = await client(path);
    assert.equal(r.status, 200, path);
    assert.ok((await r.arrayBuffer()).byteLength > 200);
  }
  const { data } = await (await client("/api/content")).json();
  for (const [, path] of JSON.stringify(data).matchAll(/"image":"([^"]+)"/g))
    assert.equal((await client(path)).status, 200);
});
test("Admin authorization and origin checks", async () => {
  for (const path of [
    "/api/admin/orders",
    "/api/admin/content",
    "/api/admin/upload",
    "/api/admin/subscribers",
  ])
    assert.equal((await client(path, {}, false)).status, 403);
  const init = write("POST", {});
  init.headers.origin = "https://different.example.com";
  assert.equal((await client("/api/orders", init)).status, 403);
  assert.equal(
    (await client("/api/orders", write("POST", {}), false)).status,
    400,
  );
});
test("Navigation, search, currency, wishlist, collections and signup", async () => {
  const { $, w } = await dom("/", "store");
  assert.equal($("h1 strong").textContent, "Big Celebrations");
  assert.equal(w.document.querySelectorAll(".category").length, 8);
  $('[data-slide="2"]').click();
  assert.equal($("h1 strong").textContent, "Up to 50% Off");
  $("#search").click();
  $("#finder input").value = "shoes";
  $("#finder input").oninput();
  $(".searchlist button").click();
  assert.match($("#inner h2").textContent, /Mary Janes/);
  $(".savelink").click();
  $(".close").click();
  $("[data-do=wishlist]").click();
  await wait();
  assert.equal($("#catalog .card-name").textContent, "Pearl Bow Mary Janes");
  $(`nav a[href="#shop/Boys"]`).click();
  await wait();
  assert.match($("#catalog .card-name").textContent, /Tuxedo/);
  $("[data-do=currency]").click();
  $("[data-currency=USD]").click();
  assert.match($("#catalog .price").textContent, /USD/);
  $("#subscribe input").value = "person@example.com";
  $("#subscribe").requestSubmit();
  await wait();
  assert.match($("#subscribe").textContent, /Thank you/);
  assert.equal(
    (await (await client("/api/admin/subscribers")).json()).length,
    1,
  );
  w.close();
});
const person = {
  name: "Test Customer",
  phone: "03001234567",
  city: "Lahore",
  address: "Test street",
  email: "test@example.org",
};
let order;
test("Choose a size, change quantity, add gift note and place a COD order", async () => {
  const { $, w } = await dom("/", "store");
  $("#new .card-link").click();
  $("#add").click();
  assert.match($(".notice").textContent, /choose/);
  $(".sizes button").click();
  $("#add").click();
  assert.match($(".summary").textContent, /7,750/);
  $("[data-plus]").click();
  assert.match($(".summary").textContent, /15,000/);
  assert.match($(".summary").textContent, /Free/);
  $("[data-do=checkout]").click();
  const form = $("#checkout");
  for (const [k, v] of Object.entries(person)) form.elements[k].value = v;
  $("#gift").click();
  $("textarea").value = "Best wishes";
  form.requestSubmit();
  await wait();
  assert.match($("#inner").textContent, /Order received/);
  order = $("#inner h3").textContent;
  assert.match(order, /LR-/);
  assert.equal($("[data-do=bag] b").textContent, "0");
  const r = await (await client("/api/admin/orders")).json();
  assert.equal(r[0].customer.note, "Best wishes");
  w.close();
});
test("Order status changes and private tracking", async () => {
  const { $, w } = await dom("/admin", "admin");
  $("#orders").click();
  await wait();
  $(".order select").value = "Shipped";
  await $(".order select").onchange();
  const read = (email) =>
    client("/api/track", write("POST", { id: order, email }), false);
  assert.equal((await read("another@example.org")).status, 404);
  assert.equal((await (await read(person.email)).json()).status, "Shipped");
  w.close();
});
test("Server calculates total and rejects invalid size and quantity", async () => {
  const item = { id: "p0", size: "3Y", qty: 1, price: 3 };
  const place = (i) =>
    client(
      "/api/orders",
      write("POST", { ...person, version: 0, items: [i] }),
      false,
    );
  assert.equal((await (await place(item)).json()).total, 7750);
  assert.equal((await place({ ...item, size: "37Y" })).status, 400);
  assert.equal((await place({ ...item, qty: -1 })).status, 400);
});
test("Admin edits product, refresh shows new price, stale saves rejected", async () => {
  const { $, w } = await dom("/admin", "admin");
  $("#products").click();
  $(".product summary").click();
  const field = $("[data-k=price]");
  field.value = "7990";
  field.oninput();
  await $("#save").onclick();
  assert.match($("#status").textContent, /saved to the storefront/);
  const site = await dom("/", "store");
  assert.equal(site.$("#new .price").textContent, "PKR 7,990");
  const payload = await (await client("/api/content")).json();
  assert.equal(
    (
      await client(
        "/api/admin/content",
        write("PUT", { ...payload, version: 0 }),
      )
    ).status,
    409,
  );
  assert.equal(
    (
      await client(
        "/api/orders",
        write("POST", {
          ...person,
          version: 0,
          items: [{ id: "p0", size: "3Y", qty: 1 }],
        }),
      )
    ).status,
    409,
  );
  site.w.close();
  w.close();
});
test("Image upload and replacement", async () => {
  const bytes = readFileSync("public/art/p0.webp");
  const { url } = await (
    await client("/api/admin/upload", {
      method: "POST",
      headers: { "x-boutique": "1", "Content-Type": "image/webp" },
      body: bytes,
    })
  ).json();
  assert.deepEqual(Buffer.from(await (await client(url)).arrayBuffer()), bytes);
  const payload = await (await client("/api/content")).json();
  payload.data.products[0].image = url;
  assert.equal(
    (await client("/api/admin/content", write("PUT", payload))).status,
    200,
  );
});
test("Gift box and celebration animation work without WebGL", async () => {
  const { window: w } = new JSDOM(
    '<div id="preview"></div><div id="foil"></div>',
    { runScripts: "outside-only" },
  );
  w.matchMedia = () => ({ matches: false });
  w.HTMLCanvasElement.prototype.getContext = () => null;
  const js = await build({
    entryPoints: ["motion.js"],
    write: false,
    bundle: true,
    format: "iife",
    globalName: "gift",
  });
  const m = w.eval(js.outputFiles[0].text + ";gift;");
  const host = w.document.querySelector("#preview"),
    foil = w.document.querySelector("#foil");
  const stop = m.present(host);
  assert.ok(host.querySelector(".parcel"));
  host.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Enter" }));
  assert.ok(host.querySelector(".opened"));
  m.celebrate(foil);
  assert.ok(foil.children.length > 0);
  stop();
  w.close();
});
