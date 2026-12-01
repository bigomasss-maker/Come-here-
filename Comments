
/* ==================================
   COME HERE — COMMENTS SYSTEM
   PART 17
================================== */

(function () {
  "use strict";

  const TABLE = "comments";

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

  // CREATE COMMENT
  async function createComment(postId, content) {
    const db = getDB();
    const user = await getCurrentUser();

    if (!postId) {
      throw new Error("Post ID is required.");
    }

    const message = String(content || "").trim();

    if (!message) {
      throw new Error("Comment cannot be empty.");
    }

    if (message.length > 1000) {
      throw new Error("Comment cannot exceed 1000 characters.");
    }

    const { data, error } = await db
      .from(TABLE)
      .insert({
        post_id: postId,
        user_id: user.id,
        content: message
      })
      .select()
      .single();

    if (error) throw error;

    return data;
  }

  // GET COMMENTS
  async function getComments(postId, page = 0) {
    const db = getDB();

    if (!postId) {
      throw new Error("Post ID is required.");
    }

    const safePage = Math.max(0, Number(page) || 0);
    const pageSize = 20;

    const { data, error } = await db
      .from(TABLE)
      .select("*")
      .eq("post_id", postId)
      .order("created_at", { ascending: true })
      .range(
        safePage * pageSize,
        safePage * pageSize + pageSize - 1
      );

    if (error) throw error;

    return data || [];
  }

  // UPDATE OWN COMMENT
  async function updateComment(commentId, content) {
    const db = getDB();
    const user = await getCurrentUser();

    const message = String(content || "").trim();

    if (!commentId || !message) {
      throw new Error("Comment ID and content are required.");
    }

    if (message.length > 1000) {
      throw new Error("Comment cannot exceed 1000 characters.");
    }

    const { data, error } = await db
      .from(TABLE)
      .update({
        content: message,
        updated_at: new Date().toISOString()
      })
      .eq("id", commentId)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) throw error;

    return data;
  }

  // DELETE OWN COMMENT
  async function deleteComment(commentId) {
    const db = getDB();
    const user = await getCurrentUser();

    if (!commentId) {
      throw new Error("Comment ID is required.");
    }

    const { data, error } = await db
      .from(TABLE)
      .delete()
      .eq("id", commentId)
      .eq("user_id", user.id)
      .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {
      throw new Error("Comment not found or access denied.");
    }

    return true;
  }

  // EXPORT FUNCTIONS
  window.ComeHereComments = {
    create: createComment,
    get: getComments,
    update: updateComment,
    delete: deleteComment
  };

  console.log("Come Here: Comments system loaded.");

})();
