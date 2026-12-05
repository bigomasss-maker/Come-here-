/* COME HERE — FEED AND REELS RENDERING */
(function () {
  "use strict";
  const U = () => window.ComeHereUI;

  const VIS_LABEL = { everyone: "everyone", friends: "friends", only_me: "onlyMe" };

  async function mediaNode(post, reel) {
    const { el, signed, t } = U();
    if (!post.storage_path) return null;
    const url = await signed("videos", post.storage_path);
    if (!url) return el("div", { class: "media-missing", text: t("noMedia") });
    if (post.media_type === "video") {
      return el("video", { src: url, controls: !reel, playsinline: true, loop: Boolean(reel), muted: Boolean(reel), preload: "metadata", class: "media" });
    }
    return el("img", { src: url, alt: "", class: "media", loading: "lazy" });
  }

  async function openComments(post, myId, onChange) {
    const { el, t, toast, loadCards, shownName, avatar, panel, timeAgo, confirmBox } = U();
    const C = window.ComeHereComments;
    const list = el("div", { class: "comment-list" });
    const input = el("input", { type: "text", maxlength: "1000", placeholder: t("writeComment"), "aria-label": t("writeComment") });
    const sendBtn = el("button", { class: "btn btn-primary", type: "button", text: t("send") });
    const form = el("div", { class: "row comment-form" }, [input, sendBtn]);
    const body = el("div", { class: "sheet-body" }, [list, post.allow_comments === false ? el("p", { class: "muted", text: t("commentsOff") }) : form]);
    const p = panel(t("comments"), body, { onClose: onChange });

    async function load() {
      list.replaceChildren(el("p", { class: "muted", text: t("loading") }));
      try {
        const rows = await C.list(post.id);
        const cards = await loadCards(rows.map((r) => r.user_id));
        list.replaceChildren();
        if (!rows.length) list.append(el("p", { class: "muted", text: t("noComments") }));
        rows.forEach((r) => {
          const mineOrOwner = r.user_id === myId || post.user_id === myId;
          list.append(el("div", { class: "comment" }, [
            avatar(cards[r.user_id], 32),
            el("div", { class: "grow" }, [
              el("strong", { text: shownName(cards[r.user_id]) + " " }),
              el("span", { class: "muted small", text: timeAgo(r.created_at) }),
              el("p", { text: r.content })
            ]),
            mineOrOwner ? el("button", { class: "icon-btn", type: "button", "aria-label": t("delete"), text: "🗑",
              onclick: async () => {
                if (!(await confirmBox(t("delete") + "?", t("delete")))) return;
                try { await C.remove(r.id); load(); } catch (e) { toast(t("failed"), true); }
              } }) : null
          ]));
        });
      } catch (e) { list.replaceChildren(el("p", { class: "muted", text: t("failed") })); }
    }

    sendBtn.addEventListener("click", async () => {
      sendBtn.disabled = true;
      try { await C.add(post.id, myId, input.value); input.value = ""; await load(); }
      catch (e) { toast(e.message || t("failed"), true); }
      sendBtn.disabled = false;
    });
    await load();
    return p;
  }

  async function share(post) {
    const { t, toast } = U();
    const url = location.origin + location.pathname.replace(/[^/]*$/, "") + "home.html";
    try {
      if (navigator.share) await navigator.share({ title: "Come Here", text: post.description || "", url });
      else { await navigator.clipboard.writeText(url); toast(t("linkCopied")); }
    } catch (e) { /* user cancelled */ }
  }

  async function download(post) {
    const { t, toast } = U();
    const { data, error } = await window.comeHereSupabase.storage.from("videos")
      .createSignedUrl(post.storage_path, 300, { download: true });
    if (error || !data) return toast(t("failed"), true);
    const a = document.createElement("a");
    a.href = data.signedUrl; a.download = ""; a.rel = "noopener";
    document.body.append(a); a.click(); a.remove();
  }

  // posts: rows from ComeHerePosts.list ; ctx: { myId, reel, onDeleted }
  async function render(container, posts, ctx) {
    const { el, t, toast, loadCards, shownName, avatar, timeAgo, confirmBox } = U();
    container.replaceChildren();
    if (!posts.length) {
      container.append(el("p", { class: "empty", text: ctx.reel ? t("reelsEmpty") : t("feedEmpty") }));
      return;
    }
    const ids = posts.map((p) => p.id);
    const [cards, likes, counts] = await Promise.all([
      loadCards(posts.map((p) => p.user_id)),
      window.ComeHereLikes.summary(ids, ctx.myId).catch(() => ({})),
      window.ComeHereComments.counts(ids).catch(() => ({}))
    ]);

    for (const post of posts) {
      const card = cards[post.user_id];
      const state = likes[post.id] || { count: 0, mine: false };
      const likeBtn = el("button", { class: "act" + (state.mine ? " on" : ""), type: "button", "aria-pressed": String(state.mine) });
      const paintLike = () => {
        likeBtn.textContent = (state.mine ? "♥ " : "♡ ") + state.count;
        likeBtn.className = "act" + (state.mine ? " on" : "");
        likeBtn.setAttribute("aria-pressed", String(state.mine));
        likeBtn.setAttribute("aria-label", t("like"));
      };
      paintLike();
      if (post.allow_likes === false) likeBtn.disabled = true;
      likeBtn.addEventListener("click", async () => {
        likeBtn.disabled = true;
        try {
          if (state.mine) { await window.ComeHereLikes.unlike(post.id, ctx.myId); state.mine = false; state.count -= 1; }
          else { await window.ComeHereLikes.like(post.id, ctx.myId); state.mine = true; state.count += 1; }
          paintLike();
        } catch (e) { toast(t("failed"), true); }
        likeBtn.disabled = post.allow_likes === false;
      });

      let n = counts[post.id] || 0;
      const commentBtn = el("button", { class: "act", type: "button", "aria-label": t("comment") });
      commentBtn.textContent = "💬 " + n;
      commentBtn.addEventListener("click", () => openComments(post, ctx.myId, async () => {
        try { const c = await window.ComeHereComments.counts([post.id]); commentBtn.textContent = "💬 " + c[post.id]; } catch (e) {}
      }));

      const actions = el("div", { class: "actions-row" }, [likeBtn, commentBtn]);
      if (post.allow_sharing !== false) actions.append(el("button", { class: "act", type: "button", text: "↗ " + t("share"), onclick: () => share(post) }));
      if (post.allow_downloads && post.storage_path) actions.append(el("button", { class: "act", type: "button", text: "⬇ " + t("download"), onclick: () => download(post) }));

      const head = el("div", { class: "post-head" }, [
        avatar(card, 40),
        el("div", { class: "grow" }, [
          el("strong", { text: post.user_id === ctx.myId ? t("you") : shownName(card) }),
          el("div", { class: "muted small", text: timeAgo(post.created_at) + " · " + t(VIS_LABEL[post.visibility] || "onlyMe") })
        ]),
        post.user_id === ctx.myId ? el("button", { class: "icon-btn", type: "button", "aria-label": t("delete"), text: "🗑", onclick: async () => {
          if (!(await confirmBox(t("deletePost"), t("delete")))) return;
          try { await window.ComeHerePosts.remove(post); node.remove(); if (ctx.onDeleted) ctx.onDeleted(post); }
          catch (e) { toast(t("failed"), true); }
        } }) : null
      ]);

      const node = el("article", { class: ctx.reel ? "reel" : "post", "data-id": post.id }, [head]);
      if (post.description) node.append(el("p", { class: "post-text", text: post.description }));
      const holder = el("div", { class: "media-holder" });
      node.append(holder, actions);
      container.append(node);

      mediaNode(post, ctx.reel).then((m) => { if (m) holder.append(m); });
    }

    if (ctx.reel) {
      const io = new IntersectionObserver((entries) => entries.forEach((en) => {
        const v = en.target.querySelector("video");
        if (!v) return;
        if (en.isIntersecting) v.play().catch(() => {}); else v.pause();
      }), { threshold: 0.6 });
      container.querySelectorAll(".reel").forEach((r) => io.observe(r));
    }
  }

  window.ComeHereFeed = { render, openComments };
})();
