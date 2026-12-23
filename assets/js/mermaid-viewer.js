(function (global) {
  "use strict";

  var document = global.document;
  if (!document) return;

  var MIN_SCALE = 0.1;
  var MAX_SCALE = 3;
  var SCALE_STEP = 0.1;
  var INITIAL_SCALE = 0.8;
  var states = new WeakMap();
  var activeWrapper = null;
  var listenersReady = false;
  var resizePending = false;

  function config() {
    var font = global.getComputedStyle(document.documentElement).getPropertyValue("--font-sans").trim()
      || '"MiSans VF", sans-serif';
    var light = document.documentElement.getAttribute("data-theme") === "light";
    return {
      startOnLoad: false,
      theme: light ? "default" : "dark",
      securityLevel: "strict",
      fontFamily: font,
      themeVariables: { fontFamily: font }
    };
  }

  function render() {
    function run() { return global.mermaid.run(); }
    // Measure diagram labels with the web font, not a temporary fallback font.
    if (document.fonts && typeof document.fonts.load === "function") {
      return document.fonts.load("16px " + config().fontFamily)
        .catch(function () {})
        .then(run);
    }
    return run();
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function text(state, key, fallback) {
    if (typeof state.label === "function") {
      var translated = state.label(key);
      if (translated && translated !== key) return translated;
    }
    return fallback;
  }

  function findWrappers(root) {
    if (!root) return [];
    var wrappers = [];
    if (root.matches && root.matches(".mermaid-wrapper")) wrappers.push(root);
    if (root.querySelectorAll) {
      wrappers = wrappers.concat(Array.from(root.querySelectorAll(".mermaid-wrapper")));
    }
    return wrappers;
  }

  function getMedia(state) {
    return state.diagram.querySelector(state.kind === "image" ? "img" : "svg");
  }

  function measure(state) {
    var svg = getMedia(state);
    if (!svg) return false;
    if (state.kind === "image") {
      if (!svg.complete || !svg.naturalWidth || !svg.naturalHeight) return false;
      state.baseWidth = svg.naturalWidth;
      state.baseHeight = svg.naturalHeight;
      return true;
    }

    var width = 0;
    var height = 0;
    if (svg.viewBox && svg.viewBox.baseVal) {
      width = svg.viewBox.baseVal.width;
      height = svg.viewBox.baseVal.height;
    }

    if (!width || !height) {
      var viewBox = (svg.getAttribute("viewBox") || "").trim().split(/\s+/);
      if (viewBox.length === 4) {
        width = parseFloat(viewBox[2]);
        height = parseFloat(viewBox[3]);
      }
    }

    if (!width || !height) {
      var rect = svg.getBoundingClientRect();
      width = rect.width || parseFloat(svg.getAttribute("width")) || 500;
      height = rect.height || parseFloat(svg.getAttribute("height")) || 300;
    }

    state.baseWidth = width;
    state.baseHeight = height;
    return true;
  }

  function updateControls(state) {
    var zoomInLabel = text(state, "zoomIn", "Zoom in");
    var zoomOutLabel = text(state, "zoomOut", "Zoom out");
    var fullscreenLabel = state.active
      ? text(state, "exitFullscreen", "Back to document")
      : text(state, "fullscreen", "Expand diagram to fill page");

    state.controls.setAttribute(
      "aria-label",
      text(state, "diagramControls", "Diagram controls")
    );
    state.zoomIn.setAttribute("aria-label", zoomInLabel);
    state.zoomIn.setAttribute("title", zoomInLabel);
    state.zoomOut.setAttribute("aria-label", zoomOutLabel);
    state.zoomOut.setAttribute("title", zoomOutLabel);
    var ready = state.kind !== "image" || measure(state);
    state.zoomIn.disabled = !ready || state.scale >= MAX_SCALE - 0.001;
    state.zoomOut.disabled = !ready || state.scale <= MIN_SCALE + 0.001;
    state.fullscreen.disabled = !ready && !state.active;

    state.fullscreen.setAttribute("aria-label", fullscreenLabel);
    state.fullscreen.setAttribute("title", fullscreenLabel);
    state.fullscreen.setAttribute("aria-pressed", String(state.active));
    if (state.active) {
      state.wrapper.setAttribute("aria-label", state.kind === "image" && getMedia(state).alt
        ? getMedia(state).alt : text(state, "diagramControls", "Diagram controls"));
      state.fullscreen.textContent = "\u2190 " + fullscreenLabel;
    } else {
      state.fullscreen.replaceChildren(state.fullscreenIcon);
    }
    if (state.kind === "image") {
      var image = getMedia(state);
      image.tabIndex = ready && !state.active ? 0 : -1;
      image.setAttribute("role", ready && !state.active ? "button" : "img");
      if (ready && !state.active) {
        image.setAttribute("aria-label", (image.alt ? image.alt + " — " : "") + fullscreenLabel);
        image.setAttribute("aria-haspopup", "dialog");
        image.title = fullscreenLabel;
      } else {
        image.removeAttribute("aria-label");
        image.removeAttribute("aria-haspopup");
        image.removeAttribute("title");
      }
    }
  }

  function applyScale(state) {
    var svg = getMedia(state);
    if (!svg && !measure(state)) return;
    svg = getMedia(state);
    if (!state.baseWidth || !state.baseHeight) {
      if (!measure(state)) return;
    }

    if (state.kind !== "image") {
      svg.removeAttribute("width");
      svg.removeAttribute("height");
    }
    svg.style.maxWidth = "none";
    svg.style.width = Math.max(1, state.baseWidth * state.scale) + "px";
    svg.style.height = Math.max(1, state.baseHeight * state.scale) + "px";
    state.wrapper.dataset.mermaidScale = state.scale.toFixed(2);
    updateControls(state);
  }

  function centerAfterResize(state, horizontalRatio, verticalRatio) {
    global.requestAnimationFrame(function () {
      var scroll = state.scroll;
      scroll.scrollLeft = Math.max(0, scroll.scrollWidth * horizontalRatio - scroll.clientWidth / 2);
      scroll.scrollTop = Math.max(0, scroll.scrollHeight * verticalRatio - scroll.clientHeight / 2);
    });
  }

  function changeScale(state, delta) {
    if (!state.baseWidth && !measure(state)) return;
    if (state.kind === "image" && !state.active) state.autoInline = false;

    var scroll = state.scroll;
    var horizontalRatio = scroll.scrollWidth
      ? (scroll.scrollLeft + scroll.clientWidth / 2) / scroll.scrollWidth
      : 0.5;
    var verticalRatio = scroll.scrollHeight
      ? (scroll.scrollTop + scroll.clientHeight / 2) / scroll.scrollHeight
      : 0.5;

    state.scale = clamp(
      Math.round((state.scale + delta) * 1000000) / 1000000,
      MIN_SCALE,
      MAX_SCALE
    );
    applyScale(state);
    centerAfterResize(state, horizontalRatio, verticalRatio);
  }

  function fitInlineImage(state) {
    if (!measure(state) || !state.scroll.clientWidth) return;
    var style = global.getComputedStyle(state.scroll);
    var horizontalPadding = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    var verticalPadding = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
    var availableWidth = Math.max(1, state.scroll.clientWidth - horizontalPadding);
    var availableHeight = Math.max(1, (parseFloat(style.maxHeight) || 600) - verticalPadding);
    state.scale = clamp(Math.min(1, availableWidth / state.baseWidth, availableHeight / state.baseHeight), MIN_SCALE, MAX_SCALE);
    state.inlineWidth = state.scroll.clientWidth;
    applyScale(state);
  }

  function fitPageFullscreen(state) {
    if (!measure(state)) return;

    var scrollStyle = global.getComputedStyle(state.scroll);
    var horizontalPadding = (parseFloat(scrollStyle.paddingLeft) || 0)
      + (parseFloat(scrollStyle.paddingRight) || 0);
    var verticalPadding = (parseFloat(scrollStyle.paddingTop) || 0)
      + (parseFloat(scrollStyle.paddingBottom) || 0);
    var scrollWidth = state.scroll.clientWidth || state.wrapper.clientWidth;
    var scrollHeight = state.scroll.clientHeight || state.wrapper.clientHeight;
    var availableWidth = Math.max(1, scrollWidth - horizontalPadding);
    var availableHeight = Math.max(1, scrollHeight - verticalPadding);
    state.scale = clamp(
      Math.min(availableWidth / state.baseWidth, availableHeight / state.baseHeight),
      MIN_SCALE,
      MAX_SCALE
    );
    applyScale(state);
    centerAfterResize(state, 0.5, 0.5);
  }

  function focusWithoutScrolling(element) {
    try {
      element.focus({ preventScroll: true });
    } catch (error) {
      element.focus();
    }
  }

  function savePosition(state, trigger) {
    state.restore = {
      scale: state.scale,
      scrollLeft: state.scroll.scrollLeft,
      scrollTop: state.scroll.scrollTop,
      pageX: global.scrollX || 0,
      pageY: global.scrollY || 0,
      focusTarget: trigger || document.activeElement
    };
  }

  function restorePosition(state) {
    var restore = state.restore;
    if (!restore) return;

    state.scale = restore.scale;
    applyScale(state);
    global.requestAnimationFrame(function () {
      if (state.active || state.restore !== restore) return;
      state.scroll.scrollLeft = restore.scrollLeft;
      state.scroll.scrollTop = restore.scrollTop;
      if (activeWrapper && activeWrapper !== state.wrapper) {
        state.restore = null;
        return;
      }
      var focusTarget = restore.focusTarget && restore.focusTarget.isConnected
        && restore.focusTarget !== document.body ? restore.focusTarget : state.fullscreen;
      focusWithoutScrolling(focusTarget);
      try {
        global.scrollTo({ left: restore.pageX, top: restore.pageY, behavior: "auto" });
      } catch (error) {
        global.scrollTo(restore.pageX, restore.pageY);
      }
      state.restore = null;
    });
  }

  function setActive(state, active) {
    if (state.active === active) {
      updateControls(state);
      return;
    }

    state.active = active;
    state.wrapper.classList.toggle("is-mermaid-page-fullscreen", active);
    if (active) {
      state.wrapper.setAttribute("role", "dialog");
      state.wrapper.setAttribute("aria-modal", "true");
      activeWrapper = state.wrapper;
      document.body.classList.add("mermaid-page-fullscreen-open");
      updateControls(state);
      global.requestAnimationFrame(function () {
        if (!state.active) return;
        fitPageFullscreen(state);
        focusWithoutScrolling(state.fullscreen);
      });
      return;
    }

    document.body.classList.remove("mermaid-page-fullscreen-open");
    state.wrapper.removeAttribute("role");
    state.wrapper.removeAttribute("aria-modal");
    state.wrapper.removeAttribute("aria-label");
    if (state.pagePlaceholder && state.pagePlaceholder.parentNode) {
      state.pagePlaceholder.parentNode.insertBefore(
        state.wrapper,
        state.pagePlaceholder
      );
      state.pagePlaceholder.remove();
    } else if (state.pagePlaceholder && !state.pagePlaceholder.parentNode) {
      state.wrapper.remove();
    }
    state.pagePlaceholder = null;
    if (activeWrapper === state.wrapper) activeWrapper = null;
    updateControls(state);
    restorePosition(state);
  }

  function enterPageFullscreen(state, trigger) {
    if (state.active || !measure(state)) return;
    if (activeWrapper && activeWrapper !== state.wrapper && states.has(activeWrapper)) {
      setActive(states.get(activeWrapper), false);
    }

    savePosition(state, trigger);
    if (state.wrapper.parentNode && state.wrapper.parentNode !== document.body) {
      state.pagePlaceholder = document.createComment("mermaid-page-fullscreen-placeholder");
      state.wrapper.parentNode.insertBefore(state.pagePlaceholder, state.wrapper);
      document.body.appendChild(state.wrapper);
    }
    setActive(state, true);
  }

  function leavePageFullscreen(state) {
    if (state.active) setActive(state, false);
  }

  function togglePageFullscreen(state, trigger) {
    if (state.active) leavePageFullscreen(state);
    else enterPageFullscreen(state, trigger);
  }

  function ensureGlobalListeners() {
    if (listenersReady) return;
    listenersReady = true;
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && activeWrapper && states.has(activeWrapper)) {
        event.preventDefault();
        leavePageFullscreen(states.get(activeWrapper));
      } else if (event.key === "Tab" && activeWrapper && states.has(activeWrapper)) {
        var buttons = Array.from(activeWrapper.querySelectorAll("button:not(:disabled)"));
        var first = buttons[0];
        var last = buttons[buttons.length - 1];
        if (!first) return;
        if (!activeWrapper.contains(document.activeElement)
            || (event.shiftKey && document.activeElement === first)
            || (!event.shiftKey && document.activeElement === last)) {
          event.preventDefault();
          focusWithoutScrolling(event.shiftKey ? last : first);
        }
      }
    });
    global.addEventListener("resize", function () {
      if (resizePending || !activeWrapper || !states.has(activeWrapper)) return;
      resizePending = true;
      global.requestAnimationFrame(function () {
        resizePending = false;
        if (activeWrapper && states.has(activeWrapper)) {
          fitPageFullscreen(states.get(activeWrapper));
        }
      });
    });
  }

  function makeButton(className, action, symbol) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "mermaid-control-btn " + className;
    button.dataset.action = action;
    button.textContent = symbol;
    return button;
  }

  function makeFullscreenIcon() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.classList.add("mermaid-fullscreen-icon");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5");
    svg.appendChild(path);
    return svg;
  }

  function createDiagram(source, options) {
    var diagram = document.createElement("div");
    diagram.className = "mermaid";
    diagram.textContent = source;
    return createViewer(diagram, "mermaid", options);
  }

  function createViewer(diagram, kind, options) {
    var settings = options || {};
    // Phrasing elements also allow images inside paragraphs to keep valid markup.
    var tagName = kind === "image" ? "span" : "div";
    var wrapper = document.createElement(tagName);
    wrapper.className = "mermaid-wrapper" + (kind === "image" ? " image-wrapper" : "");
    var scroll = document.createElement(tagName);
    scroll.className = "mermaid-scroll";
    if (kind === "mermaid") scroll.tabIndex = 0;
    scroll.appendChild(diagram);

    var controls = document.createElement(tagName);
    controls.className = "mermaid-controls";
    controls.setAttribute("role", "toolbar");
    var zoomIn = makeButton("mermaid-zoom-btn", "zoom-in", "+");
    zoomIn.dataset.zoom = "in";
    var zoomOut = makeButton("mermaid-zoom-btn", "zoom-out", "\u2212");
    zoomOut.dataset.zoom = "out";
    var fullscreen = makeButton("mermaid-fullscreen-btn", "fullscreen", "");
    var fullscreenIcon = makeFullscreenIcon();
    fullscreen.appendChild(fullscreenIcon);
    controls.appendChild(zoomIn);
    controls.appendChild(zoomOut);
    controls.appendChild(fullscreen);

    wrapper.appendChild(scroll);
    wrapper.appendChild(controls);

    var state = {
      wrapper: wrapper,
      kind: kind,
      scroll: scroll,
      diagram: diagram,
      controls: controls,
      zoomIn: zoomIn,
      zoomOut: zoomOut,
      fullscreen: fullscreen,
      fullscreenIcon: fullscreenIcon,
      label: settings.label,
      scale: INITIAL_SCALE,
      baseWidth: 0,
      baseHeight: 0,
      restore: null,
      pagePlaceholder: null,
      active: false,
      autoInline: kind === "image",
      inlineWidth: 0
    };
    states.set(wrapper, state);
    ensureGlobalListeners();

    zoomIn.addEventListener("click", function (event) {
      event.preventDefault();
      changeScale(state, SCALE_STEP);
    });
    zoomOut.addEventListener("click", function (event) {
      event.preventDefault();
      changeScale(state, -SCALE_STEP);
    });
    fullscreen.addEventListener("click", function (event) {
      event.preventDefault();
      togglePageFullscreen(state, fullscreen);
    });
    updateControls(state);
    return wrapper;
  }

  function createImage(image, options) {
    var diagram = document.createElement("span");
    diagram.className = "diagram-image";
    diagram.appendChild(image);
    var wrapper = createViewer(diagram, "image", options);
    var state = states.get(wrapper);
    function loaded() {
      updateControls(state);
      global.requestAnimationFrame(function () {
        if (!wrapper.isConnected || !measure(state)) return;
        if (state.active) fitPageFullscreen(state);
        else if (state.autoInline) fitInlineImage(state);
        else applyScale(state);
      });
    }
    image.addEventListener("load", loaded);
    image.addEventListener("error", function () { updateControls(state); });
    image.addEventListener("click", function (event) {
      event.preventDefault();
      enterPageFullscreen(state, image);
    });
    image.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        enterPageFullscreen(state, image);
      }
    });
    if (typeof global.ResizeObserver === "function") {
      var observer = new global.ResizeObserver(function () {
        if (state.autoInline && !state.active && state.scroll.clientWidth !== state.inlineWidth) {
          fitInlineImage(state);
        }
      });
      observer.observe(wrapper);
    }
    // Covers both cached images and load events after insertion.
    loaded();
    return wrapper;
  }

  function attachImages(root, options) {
    if (!root || !root.querySelectorAll) return;
    Array.from(root.querySelectorAll("img")).forEach(function (image) {
      if (image.closest(".mermaid-wrapper")) return;
      var target = image;
      var link = image.closest("a");
      if (link) {
        // Preserve captions while turning image links into in-page previews.
        link.replaceWith.apply(link, Array.from(link.childNodes));
      }
      var parent = target.parentElement;
      if (parent && parent.tagName === "P" && parent.children.length === 1 && !parent.textContent.trim()) {
        target = parent;
      }
      var placeholder = document.createComment("image-viewer-placeholder");
      target.replaceWith(placeholder);
      placeholder.replaceWith(createImage(image, options));
    });
  }

  function refresh(root) {
    findWrappers(root || document).forEach(function (wrapper) {
      var state = states.get(wrapper);
      if (!state || !measure(state)) return;
      if (state.active) fitPageFullscreen(state);
      else if (state.kind === "image" && state.autoInline) fitInlineImage(state);
      else applyScale(state);
    });
  }

  function updateLabels(root, label) {
    var wrappers = findWrappers(root || document);
    wrappers.forEach(function (wrapper) {
      var state = states.get(wrapper);
      if (!state) return;
      state.label = label;
      updateControls(state);
    });
    // Page fullscreen temporarily moves the active wrapper under <body>.
    // Keep its labels in sync even when callers update only their content root.
    if (activeWrapper && wrappers.indexOf(activeWrapper) === -1 && states.has(activeWrapper)) {
      var activeState = states.get(activeWrapper);
      activeState.label = label;
      updateControls(activeState);
    }
  }

  global.MermaidViewer = Object.freeze({
    config: config,
    render: render,
    createDiagram: createDiagram,
    createImage: createImage,
    attachImages: attachImages,
    refresh: refresh,
    updateLabels: updateLabels
  });
})(window);
