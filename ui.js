/* COME HERE — small UI helpers shared by the home page. */
(function () {
  "use strict";

  const t = (k, v) => window.ComeHereText.t(k, v);

  // Build an element. Text always goes in as textContent (never HTML).
  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    Object.keys(attrs || {}).forEach((k) => {
      const v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "class") node.className = v;
      else if (k === "text") node.textContent = v;
      else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? "" : v);
    });
    (children || []).forEach((c) => { if (c) node.append(c); });
    return node;
  }

  const $ = (id) => document.getElementById(id);

  function toast(message, isError) {
    const box = $("toast");
    if (!box) return;
    box.textContent = message;
    box.className = "toast show" + (isError ? " error" : "");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { box.className = "toast"; }, 3200);
  }

  // Simple yes/no dialog. Resolves true/false.
  function confirmBox(message, yesLabel) {
    return new Promise((resolve) => {
      const done = (v) => { overlay.remove(); resolve(v); };
      const overlay = el("div", { class: "overlay center", role: "dialog", "aria-modal": "true" }, [
        el("div", { class: "dialog" }, [
          el("p", { text: message }),
          el("div", { class: "row end" }, [
            el("button", { class: "btn btn-outline", type: "button", text: t("cancel"), onclick: () => done(false) }),
            el("button", { class: "btn btn-primary", type: "button", text: yesLabel || "OK", onclick: () => done(true) })
          ])
        ])
      ]);
      document.body.append(overlay);
    });
  }

  // Full-screen / bottom panel with a title and close button.
  function panel(title, body, opts) {
    const close = () => { overlay.remove(); if (opts && opts.onClose) opts.onClose(); };
    const overlay = el("div", { class: "overlay" + (opts && opts.center ? " center" : ""), role: "dialog", "aria-modal": "true" }, [
      el("div", { class: "sheet" }, [
        el("div", { class: "sheet-head" }, [
          el("strong", { text: title }),
          el("button", { class: "icon-btn", type: "button", "aria-label": t("close"), text: "✕", onclick: close })
        ]),
        body
      ])
    ]);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
    document.body.append(overlay);
    return { overlay: overlay, close: close };
  }

  const PLACEHOLDER =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      "<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'><rect width='96' height='96' fill='#7957FF'/>" +
      "<circle cx='48' cy='38' r='16' fill='white' opacity='.9'/><path d='M16 92c4-22 20-30 32-30s28 8 32 30z' fill='white' opacity='.9'/></svg>"
    );

  // Signed-URL cache (links last 1 hour; reuse for 50 minutes).
  const urlCache = new Map();
  async function signed(bucket, path, opts) {
    if (!path) return null;
    const key = bucket + "/" + path + (opts && opts.download ? "#dl" : "");
    const hit = urlCache.get(key);
    if (hit && hit.until > Date.now()) return hit.url;
    const url = await window.ComeHereStorage.getSignedUrl(bucket, path);
    if (url) urlCache.set(key, { url: url, until: Date.now() + 50 * 60 * 1000 });
    return url;
  }

  // Cards: username (public) + name/avatar (me and friends only)
  const cardCache = new Map();
  async function loadCards(ids) {
    const need = Array.from(new Set(ids)).filter((id) => id && !cardCache.has(id));
    if (need.length) {
      const { data } = await window.comeHereSupabase.rpc("get_cards", { ids: need });
      (data || []).forEach((c) => cardCache.set(c.user_id, c));
      need.forEach((id) => { if (!cardCache.has(id)) cardCache.set(id, { user_id: id, username: null }); });
    }
    const out = {};
    ids.forEach((id) => { out[id] = cardCache.get(id) || { user_id: id }; });
    return out;
  }
  function forgetCards() { cardCache.clear(); }

  function shownName(card) {
    if (!card) return "";
    return card.display_name || (card.username ? "@" + card.username : t("someone"));
  }

  function avatar(card, size) {
    const img = el("img", { class: "avatar-img", alt: "", width: size || 40, height: size || 40, src: PLACEHOLDER });
    if (card && card.avatar_path) {
      signed("avatars", card.avatar_path).then((u) => { if (u) img.src = u; });
    }
    return img;
  }

  function timeAgo(iso) {
    const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return t("justNow");
    if (s < 3600) return Math.floor(s / 60) + "m";
    if (s < 86400) return Math.floor(s / 3600) + "h";
    return Math.floor(s / 86400) + "d";
  }

  function db() { return window.comeHereSupabase; }

  window.ComeHereUI = {
    el, $, toast, confirmBox, panel, signed, loadCards, forgetCards,
    shownName, avatar, timeAgo, db, PLACEHOLDER, t
  };
})();
