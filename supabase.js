
/* ==================================
   COME HERE — SUPABASE CONNECTION
================================== */

(function () {
  "use strict";

  const SUPABASE_URL =
    "https://vndmprdfibbmnhkpfjwt.supabase.co";

  const SUPABASE_ANON_KEY =
    "sb_publishable_PCfW9ENlTnRzGCYMzwwqbw_5lGNuN9K";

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

  try {
    window.comeHereSupabase =
      window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_ANON_KEY
      );

    window.isComeHereSupabaseReady = true;

    console.log(
      "Come Here: Supabase client initialized."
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
