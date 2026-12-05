/* COME HERE — POSTS AND REELS (table: videos)
   Posts and Reels share one table; is_reel tells them apart.
   Who can see a row, and who can like/comment, is decided by the database
   (migrations/002_content_privacy.sql), not by this file. */
(function () {
  "use strict";

  const VISIBILITY = ["everyone", "friends", "only_me"];
  const db = () => window.comeHereSupabase;

  async function me() {
    const { data, error } = await db().auth.getUser();
    if (error || !data.user) throw new Error("Please login first.");
    return data.user;
  }

  // options: { file, description, visibility, isReel, allowComments, allowLikes, allowDownloads, allowSharing }
  async function create(o) {
    const user = await me();
    const visibility = VISIBILITY.includes(o.visibility) ? o.visibility : "friends";
    const description = String(o.description || "").trim().slice(0, 2000);

    if (!o.file && !description) throw new Error("Write something or choose a file.");
    if (o.isReel && !o.file) throw new Error("A Reel needs a video.");

    let uploaded = null;
    if (o.file) {
      uploaded = await window.ComeHereStorage.upload(o.file, { bucket: "videos" });
      if (o.isReel && uploaded.media_type !== "video") {
        await window.ComeHereStorage.remove("videos", uploaded.path).catch(() => {});
        throw new Error("A Reel must be a video.");
      }
    }

    const row = {
      user_id: user.id,
      title: description.slice(0, 80) || null,
      description: description || null,
      visibility: visibility,
      is_reel: Boolean(o.isReel),
      allow_comments: o.allowComments !== false,
      allow_likes: o.allowLikes !== false,
      allow_downloads: Boolean(o.allowDownloads),
      allow_sharing: o.allowSharing !== false,
      storage_path: uploaded ? uploaded.path : null,
      media_type: uploaded ? uploaded.media_type : null
    };

    const { data, error } = await db().from("videos").insert(row).select().single();
    if (error) {
      if (uploaded) await window.ComeHereStorage.remove("videos", uploaded.path).catch(() => {});
      throw error;
    }
    return data;
  }

  // The database only returns rows I am allowed to see.
  async function list(isReel, limit) {
    const { data, error } = await db()
      .from("videos").select("*")
      .eq("is_reel", Boolean(isReel))
      .order("created_at", { ascending: false })
      .limit(limit || 30);
    if (error) throw error;
    return data || [];
  }

  async function remove(post) {
    const { error } = await db().from("videos").delete().eq("id", post.id);
    if (error) throw error;
    if (post.storage_path) await window.ComeHereStorage.remove("videos", post.storage_path).catch(() => {});
    return true;
  }

  window.ComeHerePosts = { create, list, remove, VISIBILITY };
})();
