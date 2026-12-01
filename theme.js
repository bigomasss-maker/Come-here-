
/* ==========================================
   COME HERE — THEME SYSTEM
   PART 5: theme.js
   ========================================== */

(function () {
  "use strict";

  const THEMES = {
    purple: {
      name: "Purple",
      bg: "#10152B",
      bgSecondary: "#151B35",
      surface: "#191F3B",
      surfaceLight: "#222B4D",
      primary: "#7957FF",
      primaryHover: "#6844F0",
      blue: "#42C8FF",
      blueSoft: "#80DDFF",
      text: "#FFFFFF",
      textSecondary: "#AAB2D0",
      border: "#343B61"
    },

    blue: {
      name: "Blue",
      bg: "#081B32",
      bgSecondary: "#0D2542",
      surface: "#102B49",
      surfaceLight: "#183A5D",
      primary: "#1677FF",
      primaryHover: "#075ED8",
      blue: "#42C8FF",
      blueSoft: "#8AE2FF",
      text: "#FFFFFF",
      textSecondary: "#B2C7DF",
      border: "#294968"
    },

    green: {
      name: "Green",
      bg: "#0B211D",
      bgSecondary: "#102C25",
      surface: "#14352D",
      surfaceLight: "#1D463B",
      primary: "#159B72",
      primaryHover: "#0F805D",
      blue: "#65E6B8",
      blueSoft: "#9AF0D0",
      text: "#FFFFFF",
      textSecondary: "#B4D8CB",
      border: "#315B4E"
    },

    red: {
      name: "Red",
      bg: "#241018",
      bgSecondary: "#30141F",
      surface: "#381925",
      surfaceLight: "#4A2231",
      primary: "#D94765",
      primaryHover: "#BE3150",
      blue: "#FF9EAC",
      blueSoft: "#FFC0C9",
      text: "#FFFFFF",
      textSecondary: "#DAB5BF",
      border: "#643447"
    },

    dark: {
      name: "Dark",
      bg: "#090909",
      bgSecondary: "#111111",
      surface: "#191919",
      surfaceLight: "#252525",
      primary: "#555555",
      primaryHover: "#707070",
      blue: "#BBBBBB",
      blueSoft: "#E0E0E0",
      text: "#FFFFFF",
      textSecondary: "#B0B0B0",
      border: "#383838"
    }
  };

  const DEFAULT_THEME = "purple";

  function applyTheme(themeName) {
    const theme = THEMES[themeName] || THEMES[DEFAULT_THEME];

    const root = document.documentElement;

    // Apply all theme colors
    Object.entries(theme).forEach(([key, value]) => {
      if (key !== "name") {
        const variableName =
          "--" + key.replace(/[A-Z]/g, letter =>
            "-" + letter.toLowerCase()
          );

        root.style.setProperty(variableName, value);
      }
    });

    // Save selected theme on the page
    root.setAttribute("data-theme", themeName);

    // Update theme selector
    const selector = document.getElementById("theme");

    if (selector) {
      selector.value = themeName;
    }

    // Remember user's selection
    try {
      localStorage.setItem("comeHereTheme", themeName);
    } catch (error) {
      // Theme still works if storage is unavailable.
    }

    window.currentComeHereTheme = themeName;

    // Notify other app components
    document.dispatchEvent(
      new CustomEvent("comehere:themeChanged", {
        detail: {
          theme: themeName,
          colors: theme
        }
      })
    );
  }

  function initializeTheme() {
    const selector = document.getElementById("theme");

    let savedTheme = DEFAULT_THEME;

    try {
      savedTheme =
        localStorage.getItem("comeHereTheme") || DEFAULT_THEME;
    } catch (error) {}

    if (!THEMES[savedTheme]) {
      savedTheme = DEFAULT_THEME;
    }

    if (selector) {
      selector.addEventListener("change", function () {
        applyTheme(this.value);
      });
    }

    applyTheme(savedTheme);
  }

  // Public theme controls for the entire app
  window.ComeHereTheme = {
    themes: THEMES,

    set: applyTheme,

    get: function () {
      return window.currentComeHereTheme || DEFAULT_THEME;
    },

    reset: function () {
      applyTheme(DEFAULT_THEME);
    }
  };

  // Start theme system
  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initializeTheme
    );
  } else {
    initializeTheme();
  }

})();
