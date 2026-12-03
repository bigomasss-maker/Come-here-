/* ==================================
   COME HERE — USER PROFILE SYSTEM

   Matches the live table:
     profiles(user_id, display_name, avatar_path,
              username, bio, updated_at)

   user_id is the primary key. There is no "id" column.
   The date of birth is NOT stored here; it stays private
   in the sign-up data of the account.
================================== */

(function () {
  "use strict";

  const TABLE = "profiles";

  const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;
  const NAME_MAX = 80;
  const BIO_MAX = 300;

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

  function cleanUsername(value) {
    return String(value || "").trim().toLowerCase();
  }

  function isDuplicate(error) {
    return Boolean(
      error &&
      (error.code === "23505" ||
        /duplicate key|already exists/i.test(error.message || ""))
    );
  }

  // GET MY PROFILE (returns null when none exists yet)
  async function getProfile() {
    const db = getDB();
    const user = await getCurrentUser();

    const { data, error } = await db
      .from(TABLE)
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) throw error;

    return data;
  }

  // MAKE SURE I HAVE A PROFILE ROW
  // The database normally creates it when the account is created.
  // This is the safety net for accounts without one, and for
  // Google sign-in. It never creates a second row.
  async function ensureProfile() {
    const existing = await getProfile();

    if (existing) return existing;

    const db = getDB();
    const user = await getCurrentUser();
    const meta = user.user_metadata || {};

    const row = {
      user_id: user.id,
      display_name:
        String(meta.display_name || meta.full_name || meta.name || "")
          .trim()
          .slice(0, NAME_MAX) || null
    };

    const username = cleanUsername(meta.username);

    if (USERNAME_PATTERN.test(username)) {
      row.username = username;
    }

    let result = await db.from(TABLE).insert(row).select().single();

    // Username already taken: create the profile without it.
    if (result.error && isDuplicate(result.error) && row.username) {
      const withoutUsername = { ...row };
      delete withoutUsername.username;

      result = await db
        .from(TABLE)
        .insert(withoutUsername)
        .select()
        .single();
    }

    // Created by the database a moment ago (race): read it.
    if (result.error && isDuplicate(result.error)) {
      const again = await getProfile();
      if (again) return again;
    }

    if (result.error) throw result.error;

    return result.data;
  }

  // CHECK IF A USERNAME IS FREE
  // Returns true, false, or null when it cannot be checked
  // (the final guarantee is the database's UNIQUE rule).
  async function isUsernameAvailable(username) {
    const db = getDB();
    const clean = cleanUsername(username);

    if (!USERNAME_PATTERN.test(clean)) return false;

    const { data, error } = await db.rpc("username_available", {
      check_username: clean
    });

    if (error || typeof data !== "boolean") return null;

    return data;
  }

  // CHANGE MY PROFILE (only these fields, only my own row)
  async function saveProfile(changes) {
    const db = getDB();
    const user = await getCurrentUser();

    await ensureProfile();

    const update = { updated_at: new Date().toISOString() };

    if (Object.prototype.hasOwnProperty.call(changes, "display_name")) {
      const name = String(changes.display_name || "").trim();

      if (!name) {
        throw new Error("Please enter your name.");
      }

      if (name.length > NAME_MAX) {
        throw new Error("Name must be " + NAME_MAX + " characters or fewer.");
      }

      update.display_name = name;
    }

    if (Object.prototype.hasOwnProperty.call(changes, "username")) {
      const username = cleanUsername(changes.username);

      if (!USERNAME_PATTERN.test(username)) {
        throw new Error(
          "Username must be 3–20 characters: lowercase letters, numbers or underscores."
        );
      }

      update.username = username;
    }

    if (Object.prototype.hasOwnProperty.call(changes, "bio")) {
      const bio = String(changes.bio || "").trim();

      if (bio.length > BIO_MAX) {
        throw new Error("Bio must be " + BIO_MAX + " characters or fewer.");
      }

      update.bio = bio;
    }

    if (Object.prototype.hasOwnProperty.call(changes, "avatar_path")) {
      const path = changes.avatar_path;

      if (path !== null && !String(path).startsWith(user.id + "/")) {
        throw new Error("Invalid profile picture.");
      }

      update.avatar_path = path;
    }

    const { data, error } = await db
      .from(TABLE)
      .update(update)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) {
      if (isDuplicate(error)) {
        throw new Error("This username is already taken.");
      }

      throw error;
    }

    return data;
  }

  // CHANGE MY PROFILE PICTURE (private avatars bucket)
  async function setAvatar(file) {
    if (!window.ComeHereStorage) {
      throw new Error("Storage is not loaded.");
    }

    const before = await ensureProfile();
    const uploaded = await window.ComeHereStorage.uploadAvatar(file);

    let saved;

    try {
      saved = await saveProfile({ avatar_path: uploaded.path });
    } catch (error) {
      // Do not leave an unused file behind
      try {
        await window.ComeHereStorage.remove("avatars", uploaded.path);
      } catch (cleanupError) {
        console.warn(cleanupError);
      }

      throw error;
    }

    if (before.avatar_path && before.avatar_path !== uploaded.path) {
      try {
        await window.ComeHereStorage.remove("avatars", before.avatar_path);
      } catch (cleanupError) {
        console.warn("Come Here: old picture was not removed.", cleanupError);
      }
    }

    return saved;
  }

  // LINK TO A PROFILE PICTURE (null when there is none)
  function getAvatarUrl(avatarPath) {
    if (!window.ComeHereStorage) return Promise.resolve(null);

    return window.ComeHereStorage.getSignedUrl("avatars", avatarPath);
  }

  window.ComeHereProfile = {
    get: getProfile,
    ensure: ensureProfile,
    save: saveProfile,
    update: saveProfile,
    setAvatar: setAvatar,
    getAvatarUrl: getAvatarUrl,
    isUsernameAvailable: isUsernameAvailable,
    usernamePattern: USERNAME_PATTERN
  };

  console.log("Come Here: Profile system loaded.");

})();
