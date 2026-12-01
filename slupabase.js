/* ==================================
   COME HERE — SUPABASE CONNECTION
   Part 6
================================== */

(function () {
  "use strict";

  // Supabase project credentials
  const SUPABASE_URL = "YOUR_SUPABASE_URL";
  const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";

  // Check that Supabase library is loaded
  if (!window.supabase || !window.supabase.createClient) {
    console.error(
      "Come Here: Supabase library is not loaded."
    );

    window.comeHereSupabase = null;
    window.isComeHereSupabaseReady = false;
    return;
  }

  // Check credentials
  if (
    SUPABASE_URL === "YOUR_SUPABASE_URL" ||
    SUPABASE_ANON_KEY === "YOUR_SUPABASE_ANON_KEY"
  ) {
    console.warn(
      "Come Here: Add your Supabase URL and anon key."
    );

    window.comeHereSupabase = null;
    window.isComeHereSupabaseReady = false;
    return;
  }

  try {
    // Create shared Supabase connection
    window.comeHereSupabase =
      window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_ANON_KEY
      );

    window.isComeHereSupabaseReady = true;

    console.log(
      "Come Here: Supabase connected successfully."
    );

  } catch (error) {
    console.error(
      "Come Here: Supabase connection failed.",
      error
    );

    window.comeHereSupabase = null;
    window.isComeHereSupabaseReady = false;
  }
})();
