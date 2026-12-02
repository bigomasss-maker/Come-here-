/* ==================================
   COME HERE — AUTHENTICATION SYSTEM
   Part 7
================================== */

(function () {
  "use strict";

  function getSupabase() {
    if (
      !window.isComeHereSupabaseReady ||
      !window.comeHereSupabase
    ) {
      throw new Error(
        "Supabase is not configured. Check supabase.js."
      );
    }

    return window.comeHereSupabase;
  }

  // CREATE ACCOUNT
  async function createComeHereAccount(userData) {
    const db = getSupabase();

    const {
      fullName,
      username,
      email,
      password,
      dateOfBirth
    } = userData || {};

    if (
      !fullName ||
      !username ||
      !email ||
      !password ||
      !dateOfBirth
    ) {
      throw new Error("Please complete all required fields.");
    }

    const cleanUsername = username.trim().toLowerCase();

    if (!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
      throw new Error(
        "Username must be 3–20 characters using letters, numbers or underscores."
      );
    }

    // Check the username is free. If profiles_public.sql has not
    // been run yet this check is skipped and signup still works.
    try {
      const { data: free, error: freeError } = await db.rpc(
        "username_available",
        { check_username: cleanUsername }
      );

      if (!freeError && free === false) {
        throw new Error("This username is already taken.");
      }
    } catch (checkError) {
      if (checkError.message === "This username is already taken.") {
        throw checkError;
      }
    }

    const { data, error } = await db.auth.signUp({
      email: email.trim(),
      password: password,
      options: {
        data: {
          full_name: fullName.trim(),
          username: cleanUsername,
          date_of_birth: dateOfBirth
        },
        emailRedirectTo: window.location.origin + "/home.html"
      }
    });

    if (error) throw error;

    // Upload the profile photo only when a session exists.
    // If email confirmation is required there is no session yet,
    // so the photo can be added later from the Profile tab.
    if (
      data &&
      data.session &&
      data.user &&
      userData.photo &&
      window.ComeHereStorage
    ) {
      try {
        const uploaded = await window.ComeHereStorage.upload(
          userData.photo
        );

        await db
          .from("profiles")
          .update({ avatar_url: uploaded.media_url })
          .eq("id", data.user.id);
      } catch (photoError) {
        console.warn(
          "Come Here: profile photo was not saved.",
          photoError
        );
      }
    }

    return data;
  }

  // LOGIN
  async function loginComeHere(email, password) {
    const db = getSupabase();

    const { data, error } =
      await db.auth.signInWithPassword({
        email: email.trim(),
        password: password
      });

    if (error) throw error;

    return data;
  }

  // LOGOUT
  async function logoutComeHere() {
    const db = getSupabase();

    const { error } = await db.auth.signOut();

    if (error) throw error;

    return true;
  }

  // GET CURRENT USER
  async function getComeHereUser() {
    const db = getSupabase();

    const { data, error } = await db.auth.getUser();

    if (error) throw error;

    return data.user;
  }

  // GET CURRENT SESSION
  async function getComeHereSession() {
    const db = getSupabase();

    const { data, error } =
      await db.auth.getSession();

    if (error) throw error;

    return data.session;
  }

  // LISTEN FOR AUTH CHANGES
  function listenComeHereAuth(callback) {
    const db = getSupabase();

    return db.auth.onAuthStateChange(
      (event, session) => {
        if (typeof callback === "function") {
          callback(event, session);
        }
      }
    );
  }

  // RESEND EMAIL CONFIRMATION
  async function resendComeHereConfirmation(email) {
    const db = getSupabase();

    const { data, error } =
      await db.auth.resend({
        type: "signup",
        email: email.trim()
      });

    if (error) throw error;

    return data;
  }

  // EXPORT FUNCTIONS
  window.ComeHereAuth = {
    createAccount: createComeHereAccount,
    login: loginComeHere,
    logout: logoutComeHere,
    getUser: getComeHereUser,
    getSession: getComeHereSession,
    onAuthChange: listenComeHereAuth,
    resendConfirmation: resendComeHereConfirmation
  };

  // Compatibility with signup.html
  window.createComeHereAccount =
    createComeHereAccount;

  console.log("Come Here: Authentication module loaded.");

})();
