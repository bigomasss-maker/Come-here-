/* COME HERE — PRIVATE CHAT (friends only; enforced by the database).
   Messages are fetched every few seconds while a chat is open. */
(function () {
  "use strict";
  const U = () => window.ComeHereUI;
  const db = () => window.comeHereSupabase;
  const POLL_MS = 4000;

  // Conversation list: every friend, newest conversation first
  async function conversations(myId) {
    const ids = await window.ComeHereFriends.friendIds(myId);
    if (!ids.length) return [];
    const { data, error } = await db().from("messages").select("*")
      .order("created_at", { ascending: false }).limit(500);
    if (error) throw error;
    const last = {};
    (data || []).forEach((m) => {
      const other = m.sender_id === myId ? m.receiver_id : m.sender_id;
      if (!last[other]) last[other] = m;
    });
    const cards = await U().loadCards(ids);
    return ids.map((id) => ({ userId: id, card: cards[id], last: last[id] || null }))
      .sort((a, b) => (b.last ? new Date(b.last.created_at) : 0) - (a.last ? new Date(a.last.created_at) : 0));
  }

  async function thread(myId, friendId) {
    const { data, error } = await db().from("messages").select("*")
      .or("sender_id.eq." + friendId + ",receiver_id.eq." + friendId)
      .order("created_at", { ascending: true }).limit(300);
    if (error) throw error;
    return data || [];
  }

  async function send(myId, friendId, text) {
    const content = String(text || "").trim();
    if (!content) return null;
    if (content.length > 2000) throw new Error("Message is too long (max 2000).");
    const { data, error } = await db().from("messages")
      .insert({ sender_id: myId, receiver_id: friendId, content: content }).select().single();
    if (error) throw error;
    return data;
  }

  async function open(myId, friend, onClosed) {
    const { el, t, toast, panel, shownName, avatar, timeAgo, confirmBox } = U();
    const list = el("div", { class: "msg-list", "aria-live": "polite" });
    const input = el("input", { type: "text", maxlength: "2000", placeholder: t("typeMessage"), "aria-label": t("typeMessage") });
    const sendBtn = el("button", { class: "btn btn-primary", type: "button", text: t("send") });
    const unfriendBtn = el("button", { class: "btn btn-outline small-btn", type: "button", text: t("unfriend") });
    const body = el("div", { class: "chat-body" }, [list, el("div", { class: "row comment-form" }, [input, sendBtn]), unfriendBtn]);
    let timer = null, lastKey = "";
    const p = panel(shownName(friend), body, { onClose: () => { clearInterval(timer); if (onClosed) onClosed(); } });
    p.overlay.classList.add("chat");

    async function load() {
      try {
        const rows = await thread(myId, friend.user_id);
        const key = rows.length + ":" + (rows.length ? rows[rows.length - 1].id : "");
        if (key === lastKey) return;
        lastKey = key;
        const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
        list.replaceChildren();
        if (!rows.length) list.append(el("p", { class: "muted center-text", text: t("noMessages") }));
        rows.forEach((m) => list.append(el("div", { class: "msg " + (m.sender_id === myId ? "mine" : "theirs") }, [
          el("span", { text: m.content }),
          el("small", { class: "muted", text: timeAgo(m.created_at) })
        ])));
        if (atBottom || rows.length) list.scrollTop = list.scrollHeight;
      } catch (e) { /* keep showing what we have */ }
    }

    async function doSend() {
      const text = input.value;
      if (!text.trim()) return;
      sendBtn.disabled = true;
      try { await send(myId, friend.user_id, text); input.value = ""; await load(); }
      catch (e) { toast(e.message || t("failed"), true); }
      sendBtn.disabled = false; input.focus();
    }
    sendBtn.addEventListener("click", doSend);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); doSend(); } });
    unfriendBtn.addEventListener("click", async () => {
      if (!(await confirmBox(t("confirmUnfriend", { u: friend.username || "" }), t("unfriend")))) return;
      try { await window.ComeHereFriends.remove(friend.user_id); U().forgetCards(); p.close(); }
      catch (e) { toast(e.message || t("failed"), true); }
    });

    await load();
    timer = setInterval(load, POLL_MS);
  }

  window.ComeHereChat = { conversations, thread, send, open };
})();
