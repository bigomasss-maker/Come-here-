/* COME HERE — STATUS (24 hours). Table: stories, bucket: story-media.
   The database sets the 24-hour expiry and hides expired rows. */
(function () {
  "use strict";
  const U = () => window.ComeHereUI;
  const db = () => window.comeHereSupabase;

  async function add(file) {
    const { data: u } = await db().auth.getUser();
    if (!u.user) throw new Error("Please login first.");
    const up = await window.ComeHereStorage.upload(file, { bucket: "story-media" });
    const { error } = await db().from("stories").insert({ user_id: u.user.id, media_path: up.path, media_type: up.media_type });
    if (error) { await window.ComeHereStorage.remove("story-media", up.path).catch(() => {}); throw error; }
  }

  async function active() {
    const { data, error } = await db().from("stories").select("*")
      .gt("expires_at", new Date().toISOString()).order("created_at", { ascending: true }).limit(200);
    if (error) throw error;
    return data || [];
  }

  async function remove(story) {
    const { error } = await db().from("stories").delete().eq("id", story.id);
    if (error) throw error;
    await window.ComeHereStorage.remove("story-media", story.media_path).catch(() => {});
  }

  // Group by person: me first
  function group(rows, myId) {
    const map = new Map();
    rows.forEach((r) => { if (!map.has(r.user_id)) map.set(r.user_id, []); map.get(r.user_id).push(r); });
    const ids = Array.from(map.keys()).sort((a, b) => (a === myId ? -1 : b === myId ? 1 : 0));
    return ids.map((id) => ({ userId: id, items: map.get(id) }));
  }

  async function view(items, card, myId, onChanged) {
    const { el, t, signed, panel, shownName, avatar, timeAgo, confirmBox, toast } = U();
    let i = 0;
    const stage = el("div", { class: "story-stage" });
    const meta = el("div", { class: "story-meta" });
    const body = el("div", { class: "story-body" }, [stage, meta]);
    const p = panel(shownName(card), body);
    p.overlay.classList.add("story");

    async function show() {
      const s = items[i];
      stage.replaceChildren(el("p", { class: "muted", text: t("loading") }));
      const url = await signed("story-media", s.media_path);
      stage.replaceChildren();
      if (!url) { stage.append(el("p", { class: "muted", text: t("noMedia") })); }
      else if (s.media_type === "video") stage.append(el("video", { src: url, controls: true, autoplay: true, playsinline: true, class: "media" }));
      else stage.append(el("img", { src: url, alt: "", class: "media" }));
      const hoursLeft = Math.max(0, Math.ceil((new Date(s.expires_at) - Date.now()) / 3600000));
      meta.replaceChildren(
        el("span", { class: "muted small", text: timeAgo(s.created_at) + " · " + hoursLeft + "h " + t("expiresIn") + " · " + (i + 1) + "/" + items.length })
      );
      const nav = el("div", { class: "row" }, [
        el("button", { class: "btn btn-outline", type: "button", text: "‹", disabled: i === 0, "aria-label": t("back"), onclick: () => { i -= 1; show(); } }),
        el("button", { class: "btn btn-outline", type: "button", text: "›", disabled: i === items.length - 1, "aria-label": "Next", onclick: () => { i += 1; show(); } })
      ]);
      if (s.user_id === myId) nav.append(el("button", { class: "btn btn-outline", type: "button", text: t("delete"), onclick: async () => {
        if (!(await confirmBox(t("deleteStatus"), t("delete")))) return;
        try { await remove(s); p.close(); if (onChanged) onChanged(); } catch (e) { toast(t("failed"), true); }
      } }));
      meta.append(nav);
    }
    await show();
  }

  window.ComeHereStatus = { add, active, remove, group, view };
})();
