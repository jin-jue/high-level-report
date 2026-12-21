(function () {
  const THEME_KEY = "high-level-report-theme";
  const root = document.documentElement;
  const themeMeta = document.querySelector('meta[name="color-scheme"]');

  function readStoredTheme() {
    try {
      return localStorage.getItem(THEME_KEY);
    } catch {
      return null;
    }
  }

  function getActiveTheme() {
    return root.dataset.theme === "dark" ? "dark" : "light";
  }

  function applyTheme(theme, persist) {
    const next = theme === "dark" ? "dark" : "light";
    root.dataset.theme = next;
    if (themeMeta) themeMeta.content = next;
    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        /* private mode or blocked storage */
      }
    }
    const btn = document.getElementById("theme-toggle");
    const label = document.getElementById("theme-toggle-label");
    if (btn && label) {
      const isDark = next === "dark";
      label.textContent = isDark ? "Snowy Dark ❄️" : "Professional Light";
      btn.setAttribute(
        "aria-label",
        isDark ? "Switch to Professional Light theme" : "Switch to Snowy Dark theme"
      );
      btn.setAttribute("aria-pressed", String(isDark));
    }
    window.dispatchEvent(new CustomEvent("hlr-themechange", { detail: { theme: next } }));
  }

  function initTheme() {
    const stored = readStoredTheme();
    applyTheme(stored === "dark" ? "dark" : "light", false);
    document.getElementById("theme-toggle")?.addEventListener("click", function () {
      applyTheme(getActiveTheme() === "dark" ? "light" : "dark", true);
    });
    window.addEventListener("storage", function (event) {
      if (event.key === THEME_KEY) {
        applyTheme(event.newValue === "dark" ? "dark" : "light", false);
      }
    });
  }

  window.HLRTheme = { applyTheme, getActiveTheme, THEME_KEY };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTheme);
  } else {
    initTheme();
  }
})();
