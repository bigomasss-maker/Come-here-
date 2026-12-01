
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

  // EXPORT FUNCTIONS
  window.ComeHereFeed = {
    get: getFeed,
    getPosts: getPosts,
    getReels: getReels,
    loadMore: loadMore,
    pageSize: PAGE_SIZE
  };

  console.log("Come Here: Feed system loaded.");

})();
