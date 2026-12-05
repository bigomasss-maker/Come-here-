/* COME HERE — HOME PAGE CONTROLLER */
(function () {
  "use strict";
  const U = window.ComeHereUI;
  const { el, $, t, toast, confirmBox, panel, loadCards, shownName, avatar } = U;
  const HOLD_KEY = "comeHereHold", PRIV_KEY = "comeHereDefaultPrivacy";
  let myId = null, myCard = null, current = "home", pollTimer = null;

  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  function applyText() {
    document.querySelectorAll("[data-t]").forEach((n) => { n.textContent = t(n.getAttribute("data-t")); });
    const map = { tEditProfile: "editProfile", tLanguage: "language", tTheme: "theme", tDefPrivacy: "defaultPrivacy", tHold: "holdSetting", tLogout: "logout" };
    Object.keys(map).forEach((id) => { $(id).textContent = t(map[id]); });
    const dp = $("defPrivacy");
    ["everyone", "friends", "onlyMe"].forEach((k, i) => { dp.options[i].textContent = t(k); });
    $("btnSearch").setAttribute("aria-label", t("search"));
    $("btnPlus").setAttribute("aria-label", t("addFriends"));
    $("btnBell").setAttribute("aria-label", t("notifications"));
  }

  /* ---------- tabs ---------- */
  async function show(tab) {
    current = tab;
    ["home", "reels", "chat", "settings"].forEach((n) => { $("view-" + n).hidden = n !== tab; });
    document.querySelectorAll(".nav-btn[data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    if (tab === "home") await Promise.all([loadStatus(), loadFeed()]);
    if (tab === "reels") await loadReels();
    if (tab === "chat") await loadChats();
  }

  async function loadFeed() {
    const box = $("feed");
    box.replaceChildren(el("p", { class: "empty", text: t("loading") }));
    try { await window.ComeHereFeed.render(box, await window.ComeHerePosts.list(false), { myId }); }
    catch (e) { box.replaceChildren(el("p", { class: "empty", text: t("failed") })); }
  }
  async function loadReels() {
    const box = $("reelList");
    box.replaceChildren(el("p", { class: "empty", text: t("loading") }));
    try { await window.ComeHereFeed.render(box, await window.ComeHerePosts.list(true), { myId, reel: true }); }
    catch (e) { box.replaceChildren(el("p", { class: "empty", text: t("failed") })); }
  }

  /* ---------- status ---------- */
  async function loadStatus() {
    const strip = $("statusStrip");
    strip.replaceChildren();
    const add = el("button", { class: "story-item add", type: "button", onclick: () => $("statusFile").click() }, [
      el("span", { class: "ring", text: "+" }), el("span", { class: "n", text: t("addStatus") })
    ]);
    strip.append(add);
    try {
      const groups = window.ComeHereStatus.group(await window.ComeHereStatus.active(), myId);
      const cards = await loadCards(groups.map((g) => g.userId));
      groups.forEach((g) => {
        const c = cards[g.userId];
        const img = avatar(c, 56);
        strip.append(el("button", { class: "story-item", type: "button",
          onclick: () => window.ComeHereStatus.view(g.items, c, myId, loadStatus) }, [
          el("span", { class: "ring" }, [img]),
          el("span", { class: "n", text: g.userId === myId ? t("yourStatus") : shownName(c) })
        ]));
      });
    } catch (e) { /* strip keeps only the add button */ }
  }

  /* ---------- chat list ---------- */
  async function loadChats() {
    const box = $("chatList");
    box.replaceChildren(el("p", { class: "empty", text: t("loading") }));
    try {
      const rows = await window.ComeHereChat.conversations(myId);
      box.replaceChildren();
      if (!rows.length) { box.append(el("p", { class: "empty", text: t("noChats") })); return; }
      rows.forEach((r) => box.append(el("button", { class: "setting", type: "button", onclick: () => window.ComeHereChat.open(myId, r.card, loadChats) }, [
        avatar(r.card, 44),
        el("div", { class: "grow" }, [
          el("div", { class: "name", text: shownName(r.card) }),
          el("div", { class: "muted small", text: r.last ? r.last.content.slice(0, 60) : t("noMessages") })
        ])
      ])));
    } catch (e) { box.replaceChildren(el("p", { class: "empty", text: t("failed") })); }
  }

  /* ---------- create ---------- */
  function openCreate() {
    let kind = "post";
    const tabPost = el("button", { class: "btn btn-outline on", type: "button", text: t("post") });
    const tabReel = el("button", { class: "btn btn-outline", type: "button", text: t("reel") });
    const text = el("textarea", { maxlength: "2000", placeholder: t("whatsOnMind"), "aria-label": t("whatsOnMind") });
    const file = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" });
    const vis = el("select", { "aria-label": t("privacy") }, ["everyone", "friends", "only_me"].map((v) =>
      el("option", { value: v, text: t(v === "only_me" ? "onlyMe" : v) })));
    vis.value = lsGet(PRIV_KEY, "friends");
    const box = (label, on) => { const i = el("input", { type: "checkbox" }); i.checked = on; return { i, row: el("label", { class: "opt" }, [el("span", { text: label }), i]) }; };
    const cm = box(t("allowComments"), true), lk = box(t("allowLikes"), true), dl = box(t("allowDownloads"), false), sh = box(t("allowSharing"), true);
    const go = el("button", { class: "btn btn-primary btn-block", type: "button", text: t("publish") });
    const setKind = (k) => {
      kind = k; tabPost.classList.toggle("on", k === "post"); tabReel.classList.toggle("on", k === "reel");
      text.placeholder = t("whatsOnMind");
      file.accept = k === "reel" ? "video/mp4,video/webm,video/quicktime" : file.accept;
    };
    tabPost.addEventListener("click", () => setKind("post"));
    tabReel.addEventListener("click", () => setKind("reel"));
    const body = el("div", { class: "sheet-body" }, [
      el("div", { class: "tabs" }, [tabPost, tabReel]), text, el("div", { class: "form-group" }, [file]),
      el("label", { class: "opt" }, [el("span", { text: t("privacy") }), vis]),
      cm.row, lk.row, dl.row, sh.row, go
    ]);
    const p = panel(t("create"), body);
    go.addEventListener("click", async () => {
      go.disabled = true; go.textContent = t("uploading");
      try {
        await window.ComeHerePosts.create({
          file: file.files[0] || null, description: text.value, visibility: vis.value, isReel: kind === "reel",
          allowComments: cm.i.checked, allowLikes: lk.i.checked, allowDownloads: dl.i.checked, allowSharing: sh.i.checked
        });
        p.close(); toast(t("posted"));
        show(kind === "reel" ? "reels" : "home");
      } catch (e) { toast(e.message || t("failed"), true); go.disabled = false; go.textContent = t("publish"); }
    });
  }

  /* ---------- hold-to-add button ---------- */
  function addButton(person, refresh) {
    const needHold = lsGet(HOLD_KEY, "1") === "1";
    const btn = el("button", { class: needHold ? "hold" : "btn btn-primary small-btn", type: "button",
      "aria-label": needHold ? t("holdToAdd") : t("add"), title: needHold ? t("holdToAdd") : t("add") }, [el("span", { text: needHold ? "+" : t("add") })]);
    async function ask() {
      if (!(await confirmBox(t("confirmAdd", { u: person.username }), t("add")))) return;
      try { await window.ComeHereFriends.send(person.user_id); toast(t("requested")); refresh(); }
      catch (e) { toast(e.message || t("failed"), true); }
    }
    if (!needHold) { btn.addEventListener("click", ask); return btn; }
    let timer = null;
    const start = (e) => { e.preventDefault(); btn.classList.add("holding"); timer = setTimeout(() => { timer = null; btn.classList.remove("holding"); ask(); }, 3000); };
    const stop = () => { if (timer) { clearTimeout(timer); timer = null; } btn.classList.remove("holding"); };
    btn.addEventListener("pointerdown", start);
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => btn.addEventListener(ev, stop));
    btn.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); ask(); } }); // keyboard users
    return btn;
  }

  /* ---------- search people ---------- */
  function openSearch() {
    const input = el("input", { type: "search", placeholder: t("searchPeople"), "aria-label": t("searchPeople"), maxlength: "30" });
    const out = el("div");
    panel(t("search"), el("div", { class: "sheet-body" }, [el("div", { class: "row" }, [input]), out]));
    let seq = 0, timer = null;
    async function run() {
      const q = input.value.trim().replace(/^@/, ""); const me = ++seq;
      if (q.length < 2) { out.replaceChildren(); return; }
      try {
        const rows = await window.ComeHereFriends.search(q);
        if (me !== seq) return;
        out.replaceChildren();
        if (!rows.length) out.append(el("p", { class: "empty", text: t("noResults") }));
        const cards = await loadCards(rows.map((r) => r.user_id));
        rows.forEach((r) => {
          let action;
          if (r.relation === "friends") action = el("span", { class: "muted small", text: t("friendsLabel") });
          else if (r.relation === "sent") action = el("button", { class: "btn btn-outline small-btn", type: "button", text: t("cancelRequest"),
            onclick: async () => { try { await window.ComeHereFriends.cancel(r.request_id); run(); } catch (e) { toast(e.message, true); } } });
          else if (r.relation === "received") action = el("button", { class: "btn btn-primary small-btn", type: "button", text: t("accept"),
            onclick: async () => { try { await window.ComeHereFriends.respond(r.request_id, true); U.forgetCards(); run(); } catch (e) { toast(e.message, true); } } });
          else action = addButton(r, run);
          out.append(el("div", { class: "person" }, [avatar(cards[r.user_id], 40), el("div", { class: "grow name", text: "@" + r.username }), action]));
        });
      } catch (e) { out.replaceChildren(el("p", { class: "empty", text: t("failed") })); }
    }
    input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 300); });
    setTimeout(() => input.focus(), 50);
  }

  /* ---------- friends & requests ---------- */
  async function openFriends() {
    const body = el("div", { class: "sheet-body" });
    const p = panel(t("addFriends"), body, { onClose: () => { if (current === "chat") loadChats(); } });
    async function load() {
      body.replaceChildren(el("p", { class: "muted", text: t("loading") }));
      try {
        const [ids, pend] = await Promise.all([window.ComeHereFriends.friendIds(myId), window.ComeHereFriends.pending(myId)]);
        const cards = await loadCards(ids.concat(pend.incoming.map((r) => r.sender_id), pend.outgoing.map((r) => r.receiver_id)));
        body.replaceChildren(el("h3", { text: t("requests") }));
        if (!pend.incoming.length && !pend.outgoing.length) body.append(el("p", { class: "muted", text: t("noRequests") }));
        pend.incoming.forEach((r) => body.append(el("div", { class: "person" }, [avatar(cards[r.sender_id], 40),
          el("div", { class: "grow name", text: shownName(cards[r.sender_id]) }),
          el("button", { class: "btn btn-primary small-btn", type: "button", text: t("accept"), onclick: async () => { try { await window.ComeHereFriends.respond(r.id, true); U.forgetCards(); load(); } catch (e) { toast(e.message, true); } } }),
          el("button", { class: "btn btn-outline small-btn", type: "button", text: t("decline"), onclick: async () => { try { await window.ComeHereFriends.respond(r.id, false); load(); } catch (e) { toast(e.message, true); } } })])));
        pend.outgoing.forEach((r) => body.append(el("div", { class: "person" }, [avatar(cards[r.receiver_id], 40),
          el("div", { class: "grow name", text: shownName(cards[r.receiver_id]) }),
          el("button", { class: "btn btn-outline small-btn", type: "button", text: t("cancelRequest"), onclick: async () => { try { await window.ComeHereFriends.cancel(r.id); load(); } catch (e) { toast(e.message, true); } } })])));
        body.append(el("h3", { text: t("myFriends") }));
        if (!ids.length) body.append(el("p", { class: "muted", text: t("noFriends") }));
        ids.forEach((id) => body.append(el("div", { class: "person" }, [avatar(cards[id], 40),
          el("div", { class: "grow name", text: shownName(cards[id]) }),
          el("button", { class: "btn btn-primary small-btn", type: "button", text: t("message"), onclick: () => { p.close(); window.ComeHereChat.open(myId, cards[id], loadChats); } }),
          el("button", { class: "btn btn-outline small-btn", type: "button", text: t("unfriend"), onclick: async () => {
            if (!(await confirmBox(t("confirmUnfriend", { u: cards[id].username || "" }), t("unfriend")))) return;
            try { await window.ComeHereFriends.remove(id); U.forgetCards(); load(); } catch (e) { toast(e.message, true); } } })])));
      } catch (e) { body.replaceChildren(el("p", { class: "empty", text: t("failed") })); }
    }
    await load();
  }

  /* ---------- notifications bell ---------- */
  async function refreshBell() {
    try {
      const n = await window.ComeHereNotifications.unreadCount();
      $("bellDot").hidden = n === 0; $("bellDot").textContent = n > 99 ? "99+" : String(n);
    } catch (e) { /* notifications table may not exist yet */ }
  }

  /* ---------- start ---------- */
  async function start() {
    applyText();
    if (!window.isComeHereSupabaseReady || !window.comeHereSupabase) { toast("Supabase is not connected. Check supabase.js.", true); return; }
    const session = await window.ComeHereAuth.requireSession();
    if (!session) return;
    window.ComeHereAuth.onAuthChange((ev) => { if (ev === "SIGNED_OUT") location.replace("index.html"); });
    myId = session.user.id;
    try { await window.ComeHereProfile.ensure(); } catch (e) { toast(e.message || t("failed"), true); }
    const cards = await loadCards([myId]); myCard = cards[myId];

    document.querySelectorAll(".nav-btn[data-tab]").forEach((b) => b.addEventListener("click", () => show(b.dataset.tab)));
    $("btnCreate").addEventListener("click", openCreate);
    $("btnSearch").addEventListener("click", openSearch);
    $("btnPlus").addEventListener("click", openFriends);
    $("btnBell").addEventListener("click", () => window.ComeHereNotifications.open(myId, refreshBell));
    $("btnLogout").addEventListener("click", async () => { try { await window.ComeHereAuth.logout(); } catch (e) {} location.replace("index.html"); });
    $("defPrivacy").value = lsGet(PRIV_KEY, "friends");
    $("defPrivacy").addEventListener("change", (e) => lsSet(PRIV_KEY, e.target.value));
    $("holdToggle").checked = lsGet(HOLD_KEY, "1") === "1";
    $("holdToggle").addEventListener("change", (e) => lsSet(HOLD_KEY, e.target.checked ? "1" : "0"));
    $("statusFile").addEventListener("change", async (e) => {
      const f = e.target.files[0]; e.target.value = ""; if (!f) return;
      toast(t("uploading"));
      try { await window.ComeHereStatus.add(f); toast(t("posted")); loadStatus(); } catch (err) { toast(err.message || t("failed"), true); }
    });
    document.addEventListener("comehere:languageChanged", () => { applyText(); });

    refreshBell();
    pollTimer = setInterval(() => { if (!document.hidden) refreshBell(); }, 30000);
    await show("home");
  }

  start();
})();
