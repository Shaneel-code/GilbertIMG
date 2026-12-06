(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.GilbertIMG = root.GilbertIMG || {};
    root.GilbertIMG.storageService = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const LANGUAGE_KEY = "gilbert-lang";
  const THEME_KEY = "gilbert-theme";

  function read(key) {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      console.warn("localStorage is unavailable", error);
      return null;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      console.warn("localStorage is unavailable", error);
    }
  }

  return {
    LANGUAGE_KEY,
    THEME_KEY,
    readLanguage: () => read(LANGUAGE_KEY),
    saveLanguage: (value) => write(LANGUAGE_KEY, value),
    readTheme: () => read(THEME_KEY),
    saveTheme: (value) => write(THEME_KEY, value)
  };
});
