/* COME HERE — FRIENDS
   All changes go through database functions (migrations/003): the browser
   cannot write to friend_requests or friendships directly. */
(function () {
  "use strict";
  const db = () => window.comeHereSupabase;

  async function rpc(name, args) {
    const { data, error } = await db().rpc(name, args);
    if (error) throw new Error(error.message || "Request failed.");
    return data;
  }

  const search = (q) => rpc("search_users", { q: String(q || "") });
  const send = (userId) => rpc("send_friend_request", { target: userId });
  const respond = (requestId, accept) => rpc("respond_friend_request", { request_id: requestId, accept: Boolean(accept) });
  const cancel = (requestId) => rpc("cancel_friend_request", { request_id: requestId });
  const remove = (userId) => rpc("remove_friend", { other: userId });

  // Ids of my accepted friends
  async function friendIds(myId) {
    const { data, error } = await db().from("friendships").select("user_id,friend_id");
    if (error) throw error;
    return (data || []).map((f) => (f.user_id === myId ? f.friend_id : f.user_id));
  }

  // Pending requests: { incoming:[...], outgoing:[...] }
  async function pending(myId) {
    const { data, error } = await db().from("friend_requests").select("*").eq("status", "pending");
    if (error) throw error;
    const rows = data || [];
    return {
      incoming: rows.filter((r) => r.receiver_id === myId),
      outgoing: rows.filter((r) => r.sender_id === myId)
    };
  }

  window.ComeHereFriends = { search, send, respond, cancel, remove, friendIds, pending };
})();
