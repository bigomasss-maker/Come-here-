
/* ==================================
   COME HERE — LIKES SYSTEM
   PART 15
================================== */

(function () {
  "use strict";

  const TABLE = "likes";

  function getDB() {
    if (
      !window.isComeHereSupabaseReady ||
      !window.comeHereSupabase
    ) {
      throw new Error("Supabase is not connected.");
    }

    return window.comeHereSupabase;
  }

  async function getCurrentUser() {
    const db = getDB();

    const { data, error } = await db.auth.getUser();

    if (error) throw error;

    if (!data.user) {
      throw new Error("Please login first.");
    }

    return data.user;
  }

  // LIKE A POST
  async function likePost(postId) {
    const db = getDB();
    const user = await getCurrentUser();

    if (!postId) {
      throw new Error("Post ID is required.");
    }

    const { data, error } = await db
      .from(TABLE)
      .upsert(
        {
          post_id: postId,
          user_id: user.id
        },
        {
          onConflict: "post_id,user_id",
          ignoreDuplicates: true
        }
      )
      .select()
      .maybeSingle();

    if (error) throw error;

    return data;
  }

  // UNLIKE A POST
  async function unlikePost(postId) {
    const db = getDB();
    const user = await getCurrentUser();

    if (!postId) {
      throw new Error("Post ID is required.");
    }

    const { error } = await db
      .from(TABLE)
      .delete()
      .eq("post_id", postId)
      .eq("user_id", user.id);

    if (error) throw error;

    return true;
  }

  // CHECK IF I LIKED A POST
  async function hasLiked(postId) {
    const db = getDB();
    const user = await getCurrentUser();

    const { data, error } = await db
      .from(TABLE)
      .select("id")
      .eq("post_id", postId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) throw error;

    return Boolean(data);
  }

  // GET TOTAL LIKES
  async function getLikeCount(postId) {
    const db = getDB();

    const { count, error } = await db
      .from(TABLE)
      .select("*", {
        count: "exact",
        head: true
      })
      .eq("post_id", postId);

    if (error) throw error;

    return count || 0;
  }

  // EXPORT FUNCTIONS
  window.ComeHereLikes = {
    like: likePost,
    unlike: unlikePost,
    hasLiked: hasLiked,
    count: getLikeCount
  };

  console.log("Come Here: Likes system loaded.");

})();
