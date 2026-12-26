// SPDX-License-Identifier: GPL-3.0-or-later
export { icon } from "./icons.js";
export const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
export const e = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export const parts = (s) =>
  s
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
export const format = (n) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);
export const logo = (s) =>
  '<img src="/crown.svg" alt=""><span>' +
  e(s.name) +
  "</span><small>" +
  e(s.tagline) +
  "</small>";
export async function api(path, method, body) {
  const r = await fetch("/api/" + path, {
    method,
    headers: {
      "x-boutique": "1",
      "Content-Type": body instanceof File ? body.type : "application/json",
    },
    body: body instanceof File ? body : JSON.stringify(body),
  });
  const res = await r.json();
  if (!r.ok) throw new Error(res.error || "Please try again.");
  return res;
}
