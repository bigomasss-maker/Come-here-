/* ==================================
   COME HERE — POSTS SYSTEM
   Part 10
================================== */

(function () {
  "use strict";

  const TABLE = "posts";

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

  // CREATE POST OR REEL
  async function createPost(postData) {
    const db = getDB();
    const user = await getCurrentUser();

    if (!postData || typeof postData !== "object") {
      throw new Error("Invalid post information.");
    }

    const postType = postData.post_type;

    if (!["post", "reel"].includes(postType)) {
      throw new Error("Choose post or reel.");
    }

    const content = String(postData.content || "").trim();
    const mediaUrl = postData.media_url || null;
    const mediaType = postData.media_type || "text";

    if (!content && !mediaUrl) {
      throw new Error("Add text or media before posting.");
    }

    if (content.length > 5000) {
      throw new Error("Your text is too long.");
    }

    if (!["text", "image", "video"].includes(mediaType)) {
      throw new Error("Unsupported media type.");
    }

    if (mediaUrl) {
      let parsedUrl;

      try {
        parsedUrl = new URL(mediaUrl);
      } catch {
        throw new Error("Invalid media URL.");
      }

      if (parsedUrl.protocol !== "https:") {
        throw new Error("Media URL must use HTTPS.");
      }
    }

    if (postType === "reel" && mediaType !== "video") {
      throw new Error("A Reel must contain a video.");
    }

    const newPost = {
      user_id: user.id,
      content: content,
      post_type: postType,
      media_type: mediaType,
      media_url: mediaUrl
    };

    const { data, error } = await db
      .from(TABLE)
      .insert(newPost)
      .select()
      .single();

    if (error) throw error;

    return data;
  }

  // GET MY POSTS
  async function getMyPosts() {
    const db = getDB();
    const user = await getCurrentUser();

    const { data, error } = await db
      .from(TABLE)
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return data;
  }

  // DELETE MY POST
  async function deletePost(postId) {
    const db = getDB();
    const user = await getCurrentUser();

    if (!postId) {
      throw new Error("Post ID is required.");
    }

    const { data, error } = await db
      .from(TABLE)
      .delete()
      .eq("id", postId)
      .eq("user_id", user.id)
      .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {
      throw new Error("Post not found or you cannot delete it.");
    }

    return true;
  }

  // EXPORT FUNCTIONS
  window.ComeHerePosts = {
    create: createPost,
    getMine: getMyPosts,
    delete: deletePost
  };

  console.log("Come Here: Posts system loaded.");

})();
