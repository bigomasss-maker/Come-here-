/* COME HERE — COMMENTS (table: comments). The database checks that
   comments are allowed on the post and that the viewer may see it. */
(function () {
  "use strict";
  const db = () => window.comeHereSupabase;

  async function list(videoId) {
    const { data, error } = await db().from("comments").select("*")
      .eq("video_id", videoId).order("created_at", { ascending: true }).limit(200);
    if (error) throw error;
    return data || [];
  }

  async function counts(videoIds) {
    const out = {};
    videoIds.forEach((id) => { out[id] = 0; });
    if (!videoIds.length) return out;
    const { data, error } = await db().from("comments").select("video_id").in("video_id", videoIds);
    if (error) throw error;
    (data || []).forEach((c) => { if (c.video_id in out) out[c.video_id] += 1; });
    return out;
  }

  async function add(videoId, myId, text) {
    const content = String(text || "").trim();
    if (!content) throw new Error("Write a comment first.");
    if (content.length > 1000) throw new Error("Comment is too long (max 1000).");
    const { data, error } = await db().from("comments")
      .insert({ video_id: videoId, user_id: myId, content: content }).select().single();
    if (error) throw error;
    return data;
  }

  async function remove(id) {
    const { error } = await db().from("comments").delete().eq("id", id);
    if (error) throw error;
  }

  window.ComeHereComments = { list, counts, add, remove };
})();
