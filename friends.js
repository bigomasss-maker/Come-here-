
/* ==================================
   COME HERE — FRIENDS SYSTEM
   PART 19
================================== */

(function () {
  "use strict";

  const TABLE = "friendships";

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

  // SEND FRIEND REQUEST
  async function sendRequest(friendId) {
    const db = getDB();
    const user = await getCurrentUser();

    if (!friendId || friendId === user.id) {
      throw new Error("Invalid friend.");
    }

    const { data: existing, error: checkError } = await db
      .from(TABLE)
      .select("id,status")
      .or(
        `and(user_id.eq.${user.id},friend_id.eq.${friendId}),and(user_id.eq.${friendId},friend_id.eq.${user.id})`
      );

    if (checkError) throw checkError;

    if (existing && existing.length > 0) {
      throw new Error("A friendship or request already exists.");
    }

    const { data, error } = await db
      .from(TABLE)
      .insert({
        user_id: user.id,
        friend_id: friendId,
        status: "pending"
      })
      .select()
      .single();

    if (error) throw error;

    return data;
  }

  // ACCEPT FRIEND REQUEST
  async function acceptRequest(requestId) {
    const db = getDB();
    const user = await getCurrentUser();

    const { data, error } = await db
      .from(TABLE)
      .update({
        status: "accepted",
        updated_at: new Date().toISOString()
      })
      .eq("id", requestId)
      .eq("friend_id", user.id)
      .eq("status", "pending")
      .select()
      .single();

    if (error) throw error;

    return data;
  }

  // REJECT FRIEND REQUEST
  async function rejectRequest(requestId) {
    const db = getDB();
    const user = await getCurrentUser();

    const { data, error } = await db
      .from(TABLE)
      .delete()
      .eq("id", requestId)
      .eq("friend_id", user.id)
      .eq("status", "pending")
      .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {
      throw new Error("Request not found.");
    }

    return true;
  }

  // GET INCOMING REQUESTS
  async function getIncomingRequests() {
    const db = getDB();
    const user = await getCurrentUser();

    const { data, error } = await db
      .from(TABLE)
      .select("*")
      .eq("friend_id", user.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return data || [];
  }

  // GET MY FRIENDS
  async function getFriends() {
    const db = getDB();
    const user = await getCurrentUser();

    const { data, error } = await db
      .from(TABLE)
      .select("*")
      .eq("status", "accepted")
      .or(
        `user_id.eq.${user.id},friend_id.eq.${user.id}`
      );

    if (error) throw error;

    return (data || []).map((friendship) => ({
      friendship_id: friendship.id,
      friend_id:
        friendship.user_id === user.id
          ? friendship.friend_id
          : friendship.user_id,
      created_at: friendship.created_at
    }));
  }

  // REMOVE FRIEND
  async function removeFriend(friendId) {
    const db = getDB();
    const user = await getCurrentUser();

    if (!friendId || friendId === user.id) {
      throw new Error("Invalid friend.");
    }

    const { data, error } = await db
      .from(TABLE)
      .delete()
      .eq("status", "accepted")
      .or(
        `and(user_id.eq.${user.id},friend_id.eq.${friendId}),and(user_id.eq.${friendId},friend_id.eq.${user.id})`
      )
      .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {
      throw new Error("Friendship not found.");
    }

    return true;
  }

  // GET EVERY FRIENDSHIP ROW I AM PART OF (pending and accepted)
  // Used to show "Add friend", "Request sent" or "Friends" correctly.
  async function getRelations() {
    const db = getDB();
    const user = await getCurrentUser();

    const { data, error } = await db
      .from(TABLE)
      .select("*")
      .or(
        `user_id.eq.${user.id},friend_id.eq.${user.id}`
      );

    if (error) throw error;

    const relations = {};

    (data || []).forEach((row) => {
      const otherId =
        row.user_id === user.id ? row.friend_id : row.user_id;

      let state = "friends";

      if (row.status === "pending") {
        state =
          row.user_id === user.id ? "sent" : "received";
      }

      relations[otherId] = {
        id: row.id,
        state: state
      };
    });

    return relations;
  }

  // CANCEL A REQUEST I SENT
  async function cancelRequest(friendId) {
    const db = getDB();
    const user = await getCurrentUser();

    const { data, error } = await db
      .from(TABLE)
      .delete()
      .eq("user_id", user.id)
      .eq("friend_id", friendId)
      .eq("status", "pending")
      .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {
      throw new Error("Request not found.");
    }

    return true;
  }

  // EXPORT FUNCTIONS
  window.ComeHereFriends = {
    sendRequest,
    acceptRequest,
    rejectRequest,
    cancelRequest,
    getIncomingRequests,
    getRelations,
    getFriends,
    removeFriend
  };

  console.log("Come Here: Friends system loaded.");

})();
