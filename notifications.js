/* COME HERE — NOTIFICATIONS (created by the database; polled every 30 s) */
(function () {
  "use strict";
  const U = () => window.ComeHereUI;
  const db = () => window.comeHereSupabase;
  const TEXT_KEY = { friend_request: "nFriendRequest", friend_accept: "nFriendAccept", message: "nMessage", like: "nLike", comment: "nComment", status: "nStatus" };

  async function unreadCount() {
    const { count, error } = await db().from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);
    if (error) throw error;
    return count || 0;
  }

  async function list() {
    const { data, error } = await db().from("notifications").select("*")
      .order("created_at", { ascending: false }).limit(50);
    if (error) throw error;
    return data || [];
  }

  async function markRead(ids) {
    if (!ids.length) return;
    const { error } = await db().from("notifications").update({ read_at: new Date().toISOString() }).in("id", ids);
    if (error) throw error;
  }

  async function open(myId, onChanged) {
    const { el, t, toast, panel, loadCards, shownName, avatar, timeAgo } = U();
    const body = el("div", { class: "sheet-body" });
    const p = panel(t("notifications"), body, { onClose: onChanged });

    async function load() {
      body.replaceChildren(el("p", { class: "muted", text: t("loading") }));
      try {
        const rows = await list();
        const cards = await loadCards(rows.map((r) => r.actor_id).filter(Boolean));
        const pend = await window.ComeHereFriends.pending(myId).catch(() => ({ incoming: [] }));
        const pendingIds = new Set(pend.incoming.map((r) => r.id));
        body.replaceChildren();
        if (!rows.length) { body.append(el("p", { class: "empty", text: t("nothingYet") })); return; }
        const unread = rows.filter((r) => !r.read_at).map((r) => r.id);
        if (unread.length) body.append(el("button", { class: "btn btn-outline small-btn", type: "button", text: t("markAllRead"),
          onclick: async () => { try { await markRead(unread); load(); } catch (e) { toast(t("failed"), true); } } }));
        rows.forEach((r) => {
          const c = cards[r.actor_id];
          const item = el("div", { class: "notice" + (r.read_at ? "" : " unread") }, [
            avatar(c, 40),
            el("div", { class: "grow" }, [
              el("div", {}, [el("strong", { text: shownName(c) + " " }), el("span", { text: t(TEXT_KEY[r.type] || "someone") })]),
              el("div", { class: "muted small", text: timeAgo(r.created_at) })
            ])
          ]);
          if (r.type === "friend_request" && pendingIds.has(r.entity_id)) {
            const act = (accept) => async () => {
              try { await window.ComeHereFriends.respond(r.entity_id, accept); await markRead([r.id]); U().forgetCards(); load(); }
              catch (e) { toast(e.message || t("failed"), true); }
            };
            item.append(el("div", { class: "row" }, [
              el("button", { class: "btn btn-primary small-btn", type: "button", text: t("accept"), onclick: act(true) }),
              el("button", { class: "btn btn-outline small-btn", type: "button", text: t("decline"), onclick: act(false) })
            ]));
          }
          body.append(item);
        });
        // Opening the list counts as reading the plain ones (not pending requests)
        const plain = rows.filter((r) => !r.read_at && !(r.type === "friend_request" && pendingIds.has(r.entity_id))).map((r) => r.id);
        markRead(plain).catch(() => {});
      } catch (e) { body.replaceChildren(el("p", { class: "muted", text: t("failed") })); }
    }
    await load();
    return p;
  }

  window.ComeHereNotifications = { unreadCount, list, markRead, open };
})();
