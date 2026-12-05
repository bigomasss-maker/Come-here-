/* COME HERE — LIKES (table: likes). One like per person per post;
   "likes off" and visibility are enforced by the database. */
(function () {
  "use strict";
  const db = () => window.comeHereSupabase;

  // Returns { [videoId]: { count, mine } }
  async function summary(videoIds, myId) {
    const out = {};
    videoIds.forEach((id) => { out[id] = { count: 0, mine: false }; });
    if (!videoIds.length) return out;
    const { data, error } = await db().from("likes").select("video_id,user_id").in("video_id", videoIds);
    if (error) throw error;
    (data || []).forEach((l) => {
      if (!out[l.video_id]) return;
      out[l.video_id].count += 1;
      if (l.user_id === myId) out[l.video_id].mine = true;
    });
    return out;
  }

  async function like(videoId, myId) {
    const { error } = await db().from("likes").insert({ video_id: videoId, user_id: myId });
    if (error && error.code !== "23505") throw error;
  }

  async function unlike(videoId, myId) {
    const { error } = await db().from("likes").delete().eq("video_id", videoId).eq("user_id", myId);
    if (error) throw error;
  }

  window.ComeHereLikes = { summary, like, unlike };
})();
