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

  const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

  // CREATE ACCOUNT
  async function createComeHereAccount(userData) {
    const db = getSupabase();

    const {
      fullName,
      username,
      email,
      password,
      dateOfBirth,
      photo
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

    // Usernames are always saved in lowercase
    const cleanUsername = username.trim().toLowerCase();

    if (!USERNAME_PATTERN.test(cleanUsername)) {
      throw new Error(
        "Username must be 3–20 characters: lowercase letters, numbers or underscores."
      );
    }

    if (password.length < 8) {
      throw new Error("Password must be at least 8 characters.");
    }

    // Reject a wrong picture before the account is created
    if (photo && window.ComeHereStorage) {
      window.ComeHereStorage.validate(photo, "avatars");
    }

    // Friendly early check. If the database function is not
    // installed yet this is skipped; the database UNIQUE rule
    // still protects the username.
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
          display_name: fullName.trim(),
          username: cleanUsername,
          date_of_birth: dateOfBirth
        },
        emailRedirectTo: window.location.origin + "/home.html"
      }
    });

    if (error) throw error;

    // Save the profile picture only when the person is already
    // signed in. When email confirmation is required there is no
    // session yet, so the picture can be added from Edit Profile.
    let photoSaved = false;

    if (
      data &&
      data.session &&
      photo &&
      window.ComeHereProfile
    ) {
      try {
        await window.ComeHereProfile.ensure();
        await window.ComeHereProfile.setAvatar(photo);
        photoSaved = true;
      } catch (photoError) {
        console.warn(
          "Come Here: profile picture was not saved.",
          photoError
        );
      }
    }

    return { ...data, photoSaved: photoSaved };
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

  // PROTECTED PAGES: go to the login page when nobody is signed in
  async function requireComeHereSession() {
    const session = await getComeHereSession();

    if (!session) {
      window.location.replace("index.html");
      return null;
    }

    return session;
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
    requireSession: requireComeHereSession,
    onAuthChange: listenComeHereAuth,
    resendConfirmation: resendComeHereConfirmation
  };

  // Compatibility with signup.html
  window.createComeHereAccount =
    createComeHereAccount;

  console.log("Come Here: Authentication module loaded.");

})();
