
/* ==================================
   COME HERE — HOME FEED SYSTEM
   PART 14
================================== */

(function () {
  "use strict";

  const TABLE = "posts";
  const PAGE_SIZE = 10;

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

  // LOAD FEED
  async function getFeed(options = {}) {
    const db = getDB();

    await getCurrentUser();

    const page = Number.isInteger(options.page)
      ? Math.max(0, options.page)
      : 0;

    const type = options.type || "all";

    if (!["all", "post", "reel"].includes(type)) {
      throw new Error("Invalid feed type.");
    }

    const from = page * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    let query = db
      .from(TABLE)
      .select("*")
      .order("created_at", { ascending: false })
      .range(from, to);

    if (type !== "all") {
      query = query.eq("post_type", type);
    }

    const { data, error } = await query;

    if (error) throw error;

    return {
      posts: data || [],
      page: page,
      hasMore: (data || []).length === PAGE_SIZE
    };
  }

  // LOAD ONLY POSTS
  async function getPosts(page = 0) {
    return getFeed({
      page: page,
      type: "post"
    });
  }

  // LOAD ONLY REELS
  async function getReels(page = 0) {
    return getFeed({
      page: page,
      type: "reel"
    });
  }

  // LOAD MORE POSTS
  async function loadMore(page = 0, type = "all") {
    return getFeed({
      page: page,
      type: type
    });
  }

  // ADD AUTHOR, LIKE AND COMMENT INFORMATION TO A LIST OF POSTS
  // Uses 3 requests for the whole page instead of 3 per post.
  async function enrichPosts(posts) {
    const db = getDB();
    const user = await getCurrentUser();

    if (!posts || posts.length === 0) return [];

    const postIds = posts.map((post) => post.id);
    const authorIds = posts.map((post) => post.user_id);

    const [authors, likesResult, commentsResult] =
      await Promise.all([
        window.ComeHereProfile
          ? window.ComeHereProfile.getPublic(authorIds)
          : Promise.resolve({}),

        db
          .from("likes")
          .select("post_id, user_id")
          .in("post_id", postIds),

        db
          .from("comments")
          .select("post_id")
          .in("post_id", postIds)
      ]);

    if (likesResult.error) throw likesResult.error;
    if (commentsResult.error) throw commentsResult.error;

    const likeCount = {};
    const likedByMe = {};
    const commentCount = {};

    (likesResult.data || []).forEach((like) => {
      likeCount[like.post_id] =
        (likeCount[like.post_id] || 0) + 1;

      if (like.user_id === user.id) {
        likedByMe[like.post_id] = true;
      }
    });

    (commentsResult.data || []).forEach((comment) => {
      commentCount[comment.post_id] =
        (commentCount[comment.post_id] || 0) + 1;
    });

    return posts.map((post) => ({
      ...post,
      author: authors[post.user_id] || null,
      like_count: likeCount[post.id] || 0,
      liked_by_me: Boolean(likedByMe[post.id]),
      comment_count: commentCount[post.id] || 0,
      is_mine: post.user_id === user.id
    }));
  }

  // LOAD FEED WITH EVERYTHING NEEDED TO DRAW IT
  async function getFeedEnriched(options = {}) {
    const result = await getFeed(options);

    return {
      ...result,
      posts: await enrichPosts(result.posts)
    };
  }

  // EXPORT FUNCTIONS
  window.ComeHereFeed = {
    get: getFeed,
    getEnriched: getFeedEnriched,
    enrich: enrichPosts,
    getPosts: getPosts,
    getReels: getReels,
    loadMore: loadMore,
    pageSize: PAGE_SIZE
  };

  console.log("Come Here: Feed system loaded.");

})();
