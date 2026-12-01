
/* ==================================
   COME HERE — SUPABASE CONNECTION
================================== */

(function () {
  "use strict";

  // Supabase project URL
  const SUPABASE_URL =
    "https://vndmprdfibbmnhkpfjwt.supabase.co";

  // Supabase Publishable Key
  const SUPABASE_ANON_KEY =
    "SHIRA_PUBLISHABLE_KEY_YAWE_HANO";

  // Check Supabase library
  if (
    !window.supabase ||
    !window.supabase.createClient
  ) {
    console.error(
      "Come Here: Supabase library is not loaded."
    );

    window.comeHereSupabase = null;
    window.isComeHereSupabaseReady = false;
    return;
  }

  // Check API credentials
  if (
    !SUPABASE_URL ||
    SUPABASE_ANON_KEY ===
      "SHIRA_PUBLISHABLE_KEY_YAWE_HANO"
  ) {
    console.error(
      "Come Here: Supabase Publishable Key is missing."
    );

    window.comeHereSupabase = null;
    window.isComeHereSupabaseReady = false;
    return;
  }

  // Connect to Supabase
  try {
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
