/* ==================================
   COME HERE — USER PROFILE SYSTEM
   Part 8
================================== */

(function () {
  "use strict";

  const TABLE = "profiles";

  function getDB() {
    if (
      !window.isComeHereSupabaseReady ||
      !window.comeHereSupabase
    ) {
      throw new Error("Supabase is not connected.");
    }

    return window.comeHereSupabase;
  }

  // GET LOGGED-IN USER
  async function getCurrentUser() {
    const db = getDB();

    const { data, error } = await db.auth.getUser();

    if (error) throw error;
    if (!data.user) {
      throw new Error("Please login first.");
    }

    return data.user;
  }

  // GET PROFILE
  async function getProfile(userId) {
    const db = getDB();
    const user = await getCurrentUser();

    const id = userId || user.id;

    if (id !== user.id) {
      throw new Error("You can only access your own profile.");
    }

    const { data, error } = await db
      .from(TABLE)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;

    return data;
  }

  // CREATE OR UPDATE PROFILE
  async function saveProfile(profileData) {
    const db = getDB();
    const user = await getCurrentUser();

    const allowedFields = [
      "full_name",
      "username",
      "bio",
      "avatar_url",
      "date_of_birth"
    ];

    const profile = {
      id: user.id,
      updated_at: new Date().toISOString()
    };

    allowedFields.forEach((field) => {
      if (
        Object.prototype.hasOwnProperty.call(
          profileData,
          field
        )
      ) {
        profile[field] = profileData[field];
      }
    });

    if (profile.username) {
      profile.username = profile.username
        .trim()
        .toLowerCase();

      if (!/^[a-z0-9_]{3,20}$/.test(profile.username)) {
        throw new Error(
          "Username must be 3–20 characters using letters, numbers or underscores."
        );
      }

      const available = await isUsernameAvailable(
        profile.username
      );

      if (!available) {
        throw new Error("This username is already taken.");
      }
    }

    const { data, error } = await db
      .from(TABLE)
      .upsert(profile, { onConflict: "id" })
      .select()
      .single();

    if (error) throw error;

    return data;
  }

  // CHECK USERNAME AVAILABILITY
  async function isUsernameAvailable(username) {
    const db = getDB();
    const user = await getCurrentUser();

    const cleanUsername = username.trim().toLowerCase();

    const { data, error } = await db
      .from(TABLE)
      .select("id")
      .eq("username", cleanUsername)
      .neq("id", user.id)
      .maybeSingle();

    if (error) throw error;

    return !data;
  }

  // UPDATE PROFILE
  async function updateProfile(profileData) {
    return saveProfile(profileData);
  }

  // DELETE OWN PROFILE
  async function deleteProfile() {
    const db = getDB();
    const user = await getCurrentUser();

    const { error } = await db
      .from(TABLE)
      .delete()
      .eq("id", user.id);

    if (error) throw error;

    return true;
  }

  // GET SAFE PUBLIC INFORMATION FOR MANY USERS
  // Returns an object like { userId: { id, full_name, username, ... } }
  // Needs profiles_public.sql. If it is missing, returns an empty object
  // so the app still works (names fall back to "Member").
  async function getPublicProfiles(userIds) {
    const db = getDB();

    const ids = Array.from(new Set(userIds || [])).filter(Boolean);

    if (ids.length === 0) return {};

    const { data, error } = await db
      .from("public_profiles")
      .select("id, full_name, username, bio, avatar_url")
      .in("id", ids);

    if (error) {
      console.warn(
        "Come Here: public_profiles is not available. Run profiles_public.sql.",
        error.message
      );
      return {};
    }

    const map = {};

    (data || []).forEach((profile) => {
      map[profile.id] = profile;
    });

    return map;
  }

  // SEARCH MEMBERS BY NAME OR USERNAME
  async function searchProfiles(text) {
    const db = getDB();
    const user = await getCurrentUser();

    // Remove characters that have a special meaning in the filter
    const cleaned = String(text || "")
      .trim()
      .replace(/[%_,()*\\]/g, "")
      .slice(0, 40);

    if (cleaned.length < 2) return [];

    const { data, error } = await db
      .from("public_profiles")
      .select("id, full_name, username, bio, avatar_url")
      .or(
        `username.ilike.%${cleaned}%,full_name.ilike.%${cleaned}%`
      )
      .neq("id", user.id)
      .limit(20);

    if (error) throw error;

    return data || [];
  }

  // EXPORT PROFILE FUNCTIONS
  window.ComeHereProfile = {
    get: getProfile,
    save: saveProfile,
    update: updateProfile,
    getPublic: getPublicProfiles,
    search: searchProfiles,
    isUsernameAvailable,
    delete: deleteProfile
  };

  console.log("Come Here: Profile system loaded.");

})();
