(function () {
  "use strict";

  var STORAGE_KEY = "theme";
  var root = document.documentElement;
  var mql = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;

  function storedTheme() {
    try {
      var value = localStorage.getItem(STORAGE_KEY);
      return value === "light" || value === "dark" ? value : null;
    } catch (e) {
      return null;
    }
  }

  function systemTheme() {
    return mql && mql.matches ? "light" : "dark";
  }

  function normalize(theme) {
    return theme === "light" ? "light" : "dark";
  }

  function current() {
    return normalize(root.getAttribute("data-theme"));
  }

  function updateMeta(theme) {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "theme-color");
      (document.head || root).appendChild(meta);
    }
    meta.setAttribute("content", theme === "light" ? "#edf4ff" : "#060915");
  }

  // Swap CDN stylesheets that only ship a dark variant (GitHub Markdown / highlight.js).
  function syncDependentStyles(theme) {
    if (!document.querySelectorAll) return;
    var links = document.querySelectorAll('link[rel="stylesheet"]');
    for (var i = 0; i < links.length; i++) {
      var link = links[i];
      var href = link.getAttribute("href") || "";
      var darkHref = link.getAttribute("data-theme-dark-href");
      if (!darkHref) {
        if (href.indexOf("github-markdown-dark.css") === -1 && href.indexOf("github-dark.min.css") === -1) continue;
        darkHref = href;
        link.setAttribute("data-theme-dark-href", darkHref);
      }
      var lightHref = darkHref
        .replace("github-markdown-dark.css", "github-markdown-light.css")
        .replace("github-dark.min.css", "github.min.css");
      var next = theme === "light" ? lightHref : darkHref;
      if (link.getAttribute("href") !== next) {
        link.removeAttribute("integrity");
        link.setAttribute("href", next);
      }
    }
  }

  function isZh() {
    var lang = root.getAttribute("lang") || navigator.language || "zh";
    return /^zh/i.test(lang);
  }

  function updateButtons(theme) {
    var buttons = document.querySelectorAll("#theme-toggle, .theme-toggle");
    var zh = isZh();
    var label = theme === "light"
      ? (zh ? "切换到深色模式" : "Switch to dark mode")
      : (zh ? "切换到浅色模式" : "Switch to light mode");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute("aria-label", label);
      buttons[i].setAttribute("title", label);
      buttons[i].setAttribute("aria-pressed", theme === "light" ? "true" : "false");
    }
  }

  function apply(theme, persist) {
    theme = normalize(theme);
    root.setAttribute("data-theme", theme);
    root.style.colorScheme = theme;
    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, theme); } catch (e) {}
    }
    syncDependentStyles(theme);
    updateMeta(theme);
    updateButtons(theme);
    try {
      document.dispatchEvent(new CustomEvent("themechange", { detail: { theme: theme } }));
    } catch (e) {}
  }

  function toggle() {
    apply(current() === "light" ? "dark" : "light", true);
  }

  function toggleFromButton(event) {
    if (!document.startViewTransition || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
      toggle();
      return;
    }
    var rect = event.currentTarget.getBoundingClientRect();
    root.style.setProperty("--theme-x", (rect.left + rect.width / 2) + "px");
    root.style.setProperty("--theme-y", (rect.top + rect.height / 2) + "px");
    var transition = document.startViewTransition(toggle);
    // Another click can skip this animation. Its theme update still runs.
    transition.ready.catch(function () {});
  }

  // Apply before first paint to avoid a flash of the wrong theme.
  var initialStored = storedTheme();
  var initial = initialStored || systemTheme();
  root.setAttribute("data-theme", initial);
  root.style.colorScheme = initial;
  syncDependentStyles(initial);
  updateMeta(initial);

  function initButtons() {
    updateButtons(current());
    var buttons = document.querySelectorAll("#theme-toggle, .theme-toggle");
    for (var i = 0; i < buttons.length; i++) {
      if (buttons[i].getAttribute("data-theme-bound") === "1") continue;
      buttons[i].setAttribute("data-theme-bound", "1");
      buttons[i].addEventListener("click", toggleFromButton);
    }
  }

  function onReady(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  onReady(function () {
    initButtons();
    // Re-sync once the body exists in case markup stylesheets were injected late.
    syncDependentStyles(current());
    updateButtons(current());
    if (typeof MutationObserver === "function") {
      var observer = new MutationObserver(function () { updateButtons(current()); });
      observer.observe(root, { attributes: true, attributeFilter: ["lang"] });
    }
  });

  if (mql) {
    var onSystemChange = function () {
      if (!storedTheme()) apply(systemTheme(), false);
    };
    if (mql.addEventListener) mql.addEventListener("change", onSystemChange);
    else if (mql.addListener) mql.addListener(onSystemChange);
  }

  window.addEventListener("storage", function (event) {
    if (event.key !== STORAGE_KEY) return;
    apply(normalize(event.newValue), false);
  });

  window.FizTheme = {
    current: current,
    set: function (theme) { apply(theme, true); },
    toggle: toggle
  };
})();
