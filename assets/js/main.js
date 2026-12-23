(function () {
  "use strict";

  var GITHUB = "https://github.com/Fizgrad";
  var CHOPPER_REPO = GITHUB + "/TheChopper";

  var I18N = {
    zh: {
      lang: "zh-CN",
      navHome: "首页",
      navMenu: "导航菜单",
      navProjects: "项目",
      projectsView: "项目视图",
      gridView: "网格视图",
      listView: "列表视图",
      play: "在线游玩",
      source: "GitHub 源码",
      navRepos: "仓库",
      navRec: "推荐",
      greet: "Hello, world. 我是",
      pagesTitle: "GitHub Pages 项目",
      reposTitle: "开源仓库",
      recTitle: "推荐",
      ctaTitle: "想出现在这里？",
      ctaText: "欢迎把你的站点或项目发给我。",
      ctaBtn: "联系我",
      navBlog: "博客",
      blogTitle: "博客",
      blogAll: "全部文章 →",
      blogCount: "{count} 篇",
      blogCountOne: "1 篇",
      blogOverview: "{topics} 个主题 · {total} 篇文章",
      blogLoading: "加载中...",
      blogLoadError: "博客列表加载失败，请刷新重试",
      toolsTitle: "工具",
      toolsHeading: "站内工具",
      footerBuilt: "使用 GLM-5.2 构建",
      backTop: "回到顶部 ↑",
      skip: "跳到主内容",
      soon: "敬请期待",
      langBtn: "EN",
      langBtnAria: "EN · Switch to English",
      scrollAria: "向下滚动查看项目"
    },
    en: {
      lang: "en",
      navHome: "Home",
      navMenu: "Navigation menu",
      navProjects: "Projects",
      projectsView: "Project layout",
      gridView: "Grid view",
      listView: "List view",
      play: "Play now",
      source: "GitHub source",
      navRepos: "Repos",
      navRec: "Links",
      greet: "Hello, world. I'm",
      pagesTitle: "GitHub Pages Projects",
      reposTitle: "Open Source",
      recTitle: "Recommended Links",
      ctaTitle: "Want to be here?",
      ctaText: "Send me a link to your site or project.",
      ctaBtn: "Contact me",
      navBlog: "Blog",
      blogTitle: "Blog",
      blogAll: "All articles →",
      blogCount: "{count} articles",
      blogCountOne: "1 article",
      blogOverview: "{topics} topics · {total} articles",
      blogLoading: "Loading...",
      blogLoadError: "Could not load articles. Please refresh to try again.",
      toolsTitle: "Tools",
      toolsHeading: "Tools",
      footerBuilt: "Built with GLM-5.2",
      backTop: "Back to top \u2191",
      skip: "Skip to main content",
      soon: "Coming soon",
      langBtn: "\u4e2d",
      langBtnAria: "\u5207\u6362\u5230\u4e2d\u6587",
      scrollAria: "Scroll down to see projects"
    }
  };

  // Use coverImage for an individual cover or cover for a position in the sprite.
  var pagesProjects = [
    {
      title: "TheChopper · 削球手",
      titleEn: "TheChopper",
      desc: "一款 Q 版乒乓球游戏。用削球的旋转变化逼出高球，再用正手反攻。支持单人生涯和双人局域网对战。",
      descEn: "Vary your backspin to set up a forehand smash in this Chinese-language table tennis game. Play career mode or face a friend over LAN.",
      url: "https://fizgrad.github.io/TheChopper/",
      source: CHOPPER_REPO,
      action: "play",
      glow: "#38bdf8",
      coverImage: "assets/img/the-chopper.webp"
    },
    {
      title: "Paratopia",
      desc: "《伞国》改编自同名小说的单人第一人称 3D 像素探索解谜 RPG。",
      descEn: "Paratopia, a single-player first-person 3D pixel exploration and puzzle RPG adapted from the novel of the same name.",
      soon: true,
      tags: ["Three.js", "3D", "RPG"],
      glow: "#fb7185",
      cover: "0% 0%"
    },
    {
      title: "BlackHoleSimulation",
      desc: "基于原生 WebGL2 渲染的史瓦西黑洞模拟，光线弯曲与吸积盘效果。",
      descEn: "A Schwarzschild black hole simulation rendered in raw WebGL2, with light bending and accretion disk effects.",
      url: "https://fizgrad.github.io/BlackHoleSimulation/",
      tags: ["WebGL2", "Graphics", "Shader"],
      glow: "#8b5cf6",
      cover: "100% 0%"
    },
    {
      title: "WebRacingCar",
      desc: "极简的浏览器 3D 赛车模拟器，基于 Babylon.js + Rapier3D 物理引擎。",
      descEn: "A minimal browser-based 3D racing simulator built with Babylon.js + Rapier3D physics.",
      url: "https://fizgrad.github.io/WebRacingCar/",
      tags: ["Babylon.js", "Rapier3D", "Vite"],
      glow: "#22d3ee",
      cover: "0% 50%"
    },
    {
      title: "RallyTraceLab",
      desc: "在浏览器运行的乒乓球模拟器：对比套胶、逐拍回放双人回合、从录像重建球路，还能用手机当球拍。",
      descEn: "A browser-based table tennis simulator: compare rubbers, inspect rallies stroke by stroke, reconstruct ball trajectories from video, and use your phone as a racket.",
      url: "https://fizgrad.github.io/RallyTraceLab/",
      tags: ["Physics", "Simulation", "CV"],
      glow: "#34d399",
      cover: "100% 50%"
    },
    {
      title: "Mermaid2PowerPoint",
      desc: "将 Mermaid 图表转换为可编辑 PowerPoint (.pptx) 演示文稿的工具。",
      descEn: "A tool that converts Mermaid diagrams into editable PowerPoint presentations.",
      url: "https://fizgrad.github.io/Mermaid2PowerPoint/",
      tags: ["Mermaid", "PPT", "Tool"],
      glow: "#f59e0b",
      cover: "0% 100%"
    },
    {
      title: "leetcode_graph_visualizer",
      desc: "将 LeetCode 测试用例绘制成图结构的可视化工具，方便调试图论题目。",
      descEn: "A tool that visualizes LeetCode test cases as graph structures, handy for debugging graph problems.",
      url: "https://fizgrad.github.io/leetcode_graph_visualizer/",
      tags: ["LeetCode", "Graph", "Web"],
      glow: "#60a5fa",
      cover: "100% 100%"
    }
  ];

  var otherRepos = [
    {
      title: "TheChopper",
      desc: "《削球手》的游戏源码。用 Canvas 2D 绘制球场和击球动作，通过 WebRTC 实现双人对战，也可打包成离线单文件版。",
      descEn: "Source for TheChopper, with Canvas 2D animation, WebRTC multiplayer, and a single-file build for offline play.",
      url: CHOPPER_REPO,
      tags: ["JavaScript", "Canvas", "WebRTC"],
      glow: "#38bdf8",
      icon: "paddle"
    },
    {
      title: "SigmaDown",
      desc: "基于 Tauri 与系统 WebView 的 Markdown 桌面阅读与编辑应用，支持分栏实时预览、代码高亮、数学公式与 Mermaid 图表。",
      descEn: "A desktop Markdown reader and editor built with Tauri and the system WebView, with split-pane live preview, code highlighting, math formulas, and Mermaid diagrams.",
      url: GITHUB + "/SigmaDown",
      tags: ["Tauri", "Markdown", "Desktop"],
      glow: "#7c8cff",
      icon: "document"
    },
    {
      title: "XiaoXinAir14-2020-ARE-Tools",
      desc: "联想小新 Air 14 2020 锐龙版的硬件管理工具，支持风扇与散热模式、电池养护等，提供 Linux GTK 与 Windows WPF 版本。",
      descEn: "Hardware management tool for the Lenovo XiaoXin Air 14 2020 AMD edition, covering fan control, thermal modes and battery care, with Linux GTK and Windows WPF builds.",
      url: GITHUB + "/XiaoXinAir14-2020-ARE-Tools",
      tags: ["C#", "Python", "Linux"],
      glow: "#38bdf8",
      icon: "laptop"
    }
  ];

  var recommend = [
    {
      title: "Starki",
      desc: "Starki 的个人主页。",
      descEn: "Starki's personal homepage.",
      url: "https://starkij.github.io/",
      tags: ["Homepage"],
      glow: "#f472b6",
      icon: "SK",
      recommend: true
    },
    {
      title: "Yfs's Box",
      desc: "Yfs 的个人主页。",
      descEn: "Yfs's personal homepage.",
      url: "https://yfsbox.github.io/",
      tags: ["Homepage"],
      glow: "#2dd4bf",
      icon: "YB",
      recommend: true
    },
    {
      title: "CanoeChen",
      desc: "CanoeChen 的个人主页，放着他拍的照片和写过的项目。",
      descEn: "CanoeChen's personal homepage, featuring his photos and projects.",
      url: "https://pilotmiku.github.io/",
      tags: ["Homepage"],
      glow: "#fb7185",
      icon: "CC",
      recommend: true
    },
    {
      title: "icecoins",
      desc: "技术仙人",
      descEn: "Tech immortal",
      url: "https://github.com/icecoins",
      tags: ["GitHub"],
      glow: "#38bdf8",
      icon: "IC",
      recommend: true
    },
    {
      title: "Gensoul",
      desc: "Life is about to rain.",
      descEn: "Life is about to rain.",
      url: "https://github.com/LeisureGensoul",
      tags: ["GitHub"],
      glow: "#a78bfa",
      icon: "GS",
      recommend: true
    },
    {
      title: "AndroidRuntime",
      desc: "comsoft@WHU 的 AndroidRuntime 知识页面。",
      descEn: "AndroidRuntime knowledge page by comsoft@WHU.",
      url: "https://comsoftwhu.github.io/aosp/AndroidRuntime/",
      tags: ["Android", "ART"],
      glow: "#34d399",
      icon: "AR",
      recommend: true
    },
    {
      title: "十三步入冥",
      desc: "改编自 Su-Yee Lin 短篇小说的中文叙事探索游戏：走下石阶，去冥界寻找妻子。",
      descEn: "A narrative exploration game adapted from Su-Yee Lin's short story Thirteen Steps in the Underworld.",
      url: "https://truelysia0.github.io/thirteen-steps/",
      tags: ["Game", "Narrative"],
      glow: "#c084fc",
      icon: "13",
      recommend: true
    },
    {
      title: "樱顶漫游",
      desc: "从樱花大道拾级而上，在三维实景重建中漫游武汉大学樱顶、老斋舍与老图书馆。",
      descEn: "An interactive 3D walk through Wuhan University's Yingding, Old Dormitories and Old Library.",
      url: "https://truelysia0.github.io/yingding/",
      tags: ["3D", "WHU"],
      glow: "#f59e0b",
      icon: "YD",
      recommend: true
    },
    {
      title: "无穷回廊",
      desc: "一款第一人称心理悬疑游戏。",
      descEn: "A first-person psychological suspense game.",
      url: "https://walkingunderiver.github.io/endless-corridor/",
      tags: ["Game", "Suspense"],
      glow: "#60a5fa",
      icon: "EC",
      recommend: true
    }
  ];

  var tools = [
    {
      title: "Markdown 阅读器", titleEn: "Markdown Reader", url: "reader.html",
      desc: "打开或粘贴 Markdown，预览代码、图表和公式。",
      descEn: "Open or paste Markdown to preview code, diagrams, and math.",
      icon: "document", glow: "#63cdff"
    },
    {
      title: "AI 对话", titleEn: "AI Chat", url: "chat.html",
      desc: "用自己的 API Key 与 DeepSeek V4 Pro 或 Flash 对话，支持思考模式和流式输出。",
      descEn: "Chat with DeepSeek V4 Pro or Flash using your own key, with thinking mode and streamed replies.",
      icon: "chat", glow: "#b397ff"
    },
    {
      title: "Systems Lab", url: "systems-lab.html",
      desc: "练习 Linux 系统调用、并发与可靠 I/O，支持 DeepSeek 评审和本地测试。",
      descEn: "Practice Linux system calls, concurrency, and reliable I/O with DeepSeek review and local tests.",
      icon: "terminal", glow: "#f7b66a"
    },
    {
      title: "单词练习", titleEn: "Word Practice", url: "words.html",
      desc: "练习 GRE 单词释义与拼写，复习答错的单词。",
      descEn: "Practice GRE meanings and spelling, then review missed words.",
      icon: "book", glow: "#55dfca"
    }
  ];

  var icons = {
    paddle: "M5.5 13.5a7.5 7.5 0 1 1 9 5L11 18l-5 4-3-3 4-5z M6 9l9 9 M5 5a1.75 1.75 0 1 1-3.5 0A1.75 1.75 0 0 1 5 5Z",
    play: "M6 4v16l13-8z",
    document: "M14 2H5a1 1 0 0 0-1 1v18a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V8z M14 2v6h6 M8 12h8 M8 16h5",
    laptop: "M4 17V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v12M2 17h20l-1 3H3zM9 9l-2 2 2 2m6-4 2 2-2 2",
    chat: "M20 16a3 3 0 0 1-3 3h-7l-6 3 1-5a4 4 0 0 1-2-3V7a3 3 0 0 1 3-3h6M18 2c.3 3.5 1 4.5 4 5-3 .5-3.7 1.5-4 5-.3-3.5-1-4.5-4-5 3-.5 3.7-1.5 4-5ZM8 11h4m-4 3h6",
    terminal: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm2 5 3 3-3 3m6 0h5",
    book: "M12 6C9 4 6 3.5 2 4v15c4-.5 7 0 10 2 3-2 6-2.5 10-2V4c-4-.5-7 0-10 2Zm0 0v15",
    arrow: "M5 19 19 5M6 5h13v13",
    plus: "M12 4v16M4 12h16"
  };

  var lang = BlogCatalog.detectLang();
  var blogPosts = null;
  var blogLoadFailed = false;

  function t(key) { return I18N[lang][key]; }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        node.setAttribute(k, attrs[k]);
      }
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach(function (c) {
        if (c == null) return;
        node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
      });
    }
    return node;
  }

  function icon(name, className) {
    var holder = el("span", { class: className, "aria-hidden": "true" });
    if (!icons[name]) {
      holder.textContent = name;
      return holder;
    }
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    var path = document.createElementNS(svg.namespaceURI, "path");
    svg.setAttribute("class", "icon");
    svg.setAttribute("viewBox", "0 0 24 24");
    path.setAttribute("d", icons[name]);
    svg.appendChild(path);
    holder.appendChild(svg);
    return holder;
  }

  function cardLink(url, className, label, children) {
    var link = el("a", { class: className, href: url }, children);
    if (/^https?:/.test(url)) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute("aria-label", label + (lang === "en" ? " (opens in a new tab)" : "（在新标签页打开）"));
    }
    return link;
  }

  function buildCard(item) {
    var title = BlogCatalog.localized(item, "title", lang);
    var card = el("article", { class: item.soon ? "card card-soon" : "card" });
    card.style.setProperty("--card-glow", item.glow);

    if (item.cover || item.coverImage) {
      var cover = el("div", { class: "project-cover", "aria-hidden": "true" });
      if (item.coverImage) {
        cover.appendChild(el("img", { src: item.coverImage, alt: "", decoding: "async" }));
      } else {
        cover.style.setProperty("--cover-position", item.cover);
      }
      card.appendChild(cover);
    } else {
      card.appendChild(icon(item.icon, "card-icon"));
    }

    var heading = el("h3", { class: "card-title" });
    if (item.soon) {
      heading.textContent = title;
      card.appendChild(el("span", { class: "badge" }, t("soon")));
    } else if (item.source) {
      card.classList.add("card-featured");
      heading.textContent = title;
    } else {
      var link = cardLink(item.url, "card-link", title, title);
      if (item.recommend && item.tags) link.title = item.tags.join(" · ");
      heading.appendChild(link);
      card.appendChild(icon("arrow", "card-arrow"));
    }
    card.appendChild(heading);
    card.appendChild(el("p", { class: "card-desc" }, BlogCatalog.localized(item, "desc", lang)));
    if (item.source) {
      card.appendChild(el("div", { class: "project-actions" }, [
        cardLink(item.url, "card-link project-play", t(item.action) + " · " + title, [
          icon("play", "project-action-icon"), t(item.action)
        ]),
        cardLink(item.source, "project-source", t("source") + " · " + title, [
          t("source"), icon("arrow", "project-action-icon")
        ])
      ]));
    }
    if (item.tags && !item.recommend) {
      card.appendChild(el("div", { class: "card-tags" }, item.tags.map(function (tag) {
        return el("span", { class: "tag" }, tag);
      })));
    }
    return card;
  }

  function buildCtaCard() {
    return el("a", { class: "card cta-card", href: "mailto:davidchenms@hotmail.com" }, [
      icon("plus", "card-icon"),
      el("h3", { class: "card-title" }, t("ctaTitle")),
      el("p", { class: "card-desc" }, t("ctaText")),
      el("span", { class: "cta-btn" }, t("ctaBtn"))
    ]);
  }

  function buildBlogFolder(group) {
    var category = group.category;
    var card = el("a", {
      class: "card blog-folder",
      href: BlogCatalog.listURL({ category: category.id }, "blog/")
    });
    card.style.setProperty("--card-glow", category.color);
    card.appendChild(el("div", { class: "card-top" }, [
      el("span", { class: "blog-folder-icon" }, BlogCatalog.icon("folder")),
      el("span", { class: "blog-folder-count" }, group.posts.length === 1 ? t("blogCountOne")
        : t("blogCount").replace("{count}", group.posts.length))
    ]));
    card.appendChild(el("h3", { class: "card-title" }, BlogCatalog.localized(category, "title", lang)));
    card.appendChild(el("p", { class: "card-desc" }, BlogCatalog.localized(category, "description", lang)));
    return card;
  }

  function loadBlogPosts(callback) {
    if (blogPosts) return callback(blogPosts);
    BlogCatalog.loadPosts("blog/posts.json")
      .then(function (data) {
        blogPosts = data;
        blogLoadFailed = false;
        callback(blogPosts);
      })
      .catch(function () { blogLoadFailed = true; callback(null); });
  }

  function renderBlogFolders() {
    var grid = document.getElementById("blog-grid");
    var status = document.getElementById("blog-status");
    if (!grid) return;
    if (!blogPosts) {
      if (status) status.textContent = t(blogLoadFailed ? "blogLoadError" : "blogLoading");
      return;
    }
    var groups = BlogCatalog.groups(blogPosts);
    grid.replaceChildren();
    groups.forEach(function (group) {
      grid.appendChild(buildBlogFolder(group));
    });
    if (status) status.textContent = t("blogOverview")
      .replace("{topics}", groups.length).replace("{total}", blogPosts.length);
  }

  function renderCards() {
    function fill(id, items) {
      document.getElementById(id).replaceChildren(...items.map(buildCard));
    }
    fill("pages-grid", pagesProjects);
    fill("repos-grid", otherRepos);
    fill("tools-grid", tools);
    fill("rec-grid", recommend);
    document.getElementById("rec-grid").appendChild(buildCtaCard());
    renderBlogFolders();
  }

  function applyLang(l) {
    lang = l;
    document.documentElement.lang = t("lang");
    document.querySelectorAll("[data-i18n]").forEach(function (node) {
      node.textContent = t(node.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (node) {
      node.setAttribute("aria-label", t(node.dataset.i18nAria));
      if (node.dataset.view) node.title = t(node.dataset.i18nAria);
    });
    renderCards();
    try { localStorage.setItem("lang", lang); } catch (e) {}
  }

  function projectLayout() {
    var grid = document.getElementById("pages-grid");
    var buttons = document.querySelectorAll(".view-toggle button");
    function select(view) {
      grid.classList.toggle("is-list", view === "list");
      buttons.forEach(function (button) {
        button.setAttribute("aria-pressed", String(button.dataset.view === view));
      });
    }
    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        select(button.dataset.view);
        try { localStorage.setItem("fizgrad.project-view", button.dataset.view); } catch (e) {}
      });
    });
    try {
      if (localStorage.getItem("fizgrad.project-view") === "list") select("list");
    } catch (e) {}
  }

  function navScroll() {
    var nav = document.querySelector(".nav");
    var main = document.getElementById("main");
    var links = Array.from(document.querySelectorAll("#nav-menu a"));
    var sections = links.map(function (link) { return document.querySelector(link.hash); });
    var current = 0;
    var height = 0;
    var pinned = null;
    function update() {
      var target = links.findIndex(function (link) { return link.hash === location.hash; });
      var nextHeight = main.offsetHeight;
      // Loading the word or blog folders and translating the cards can move an
      // anchored heading. Only realign while the reader is still at that anchor.
      if (target > 0 && height !== nextHeight && (pinned === target || (!height && !window.scrollY))) {
        sections[target].scrollIntoView({ behavior: "instant" });
      }
      height = nextHeight;
      nav.classList.toggle("scrolled", window.scrollY > 20);
      var atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      var clearance = parseFloat(getComputedStyle(sections[1]).scrollMarginTop);
      var targetTop = target > 0 ? sections[target].getBoundingClientRect().top : -1;
      pinned = targetTop >= clearance - 2 && (atEnd || targetTop <= clearance + 2) ? target : null;
      var index = 0;
      sections.forEach(function (section, i) {
        if (section.getBoundingClientRect().top <= clearance + 24) index = i;
      });
      if (atEnd) index = pinned === null ? links.length - 1 : pinned;
      if (current === index) return;
      links[current].removeAttribute("aria-current");
      links[index].setAttribute("aria-current", "location");
      current = index;
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("hashchange", update);
    if (window.ResizeObserver) new ResizeObserver(update).observe(main);
    update();
  }

  // A static sky costs one draw on resize. Only the small foreground layers move.
  function drawSky() {
    var canvas = document.getElementById("bg-canvas");
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    function draw() {
      var scale = Math.min(window.devicePixelRatio || 1, 2);
      var width = canvas.clientWidth, height = canvas.clientHeight;
      canvas.width = width * scale;
      canvas.height = height * scale;
      ctx.scale(scale, scale);
      var seed = 107;
      function random() {
        seed = seed * 16807 % 2147483647;
        return seed / 2147483647;
      }
      for (var i = 0; i < width * height / 2400; i++) {
        var x = random() * width, y = random() * height;
        var size = 0.35 + Math.pow(random(), 5) * 1.15;
        ctx.fillStyle = i % 3 ? "#b1caff" : "#ffffff";
        ctx.globalAlpha = 0.16 + random() * 0.63;
        if (size > 1.35) {
          ctx.shadowColor = "#74acff";
          ctx.shadowBlur = 7;
        }
        ctx.beginPath();
        ctx.arc(x, y, size, 0, 2 * Math.PI);
        ctx.fill();
        if (i % 47 === 0) {
          var r = size * 3 + 3;
          ctx.beginPath();
          ctx.moveTo(x - r, y);
          ctx.quadraticCurveTo(x, y, x, y - r * 1.3);
          ctx.quadraticCurveTo(x, y, x + r, y);
          ctx.quadraticCurveTo(x, y, x, y + r * 1.3);
          ctx.quadraticCurveTo(x, y, x - r, y);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
      }
    }
    draw();
    var timer;
    window.addEventListener("resize", function () {
      clearTimeout(timer);
      timer = setTimeout(draw, 150);
    });
  }

  function glassEffects() {
    var pointer = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    var hero = document.querySelector(".hero");
    var system = document.querySelector(".orbit-system");
    var main = document.getElementById("main");
    function move(event) {
      if (!pointer.matches) return;
      var surface = event.target.closest(".card, .daily-word");
      if (surface) {
        var box = surface.getBoundingClientRect();
        surface.style.setProperty("--light-x", (event.clientX - box.left) + "px");
        surface.style.setProperty("--light-y", (event.clientY - box.top) + "px");
      }
      if (hero.contains(event.target)) {
        var bounds = hero.getBoundingClientRect();
        system.style.setProperty("--shift-x", ((event.clientX - bounds.left) / bounds.width - 0.5) * 22 + "px");
        system.style.setProperty("--shift-y", ((event.clientY - bounds.top) / bounds.height - 0.5) * 15 + "px");
      }
    }
    main.addEventListener("pointermove", move, { passive: true });
    hero.addEventListener("pointerleave", function () {
      system.style.removeProperty("--shift-x");
      system.style.removeProperty("--shift-y");
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    // Keep bookmarked links to the former homepage search/pagination usable.
    var legacy = new URLSearchParams(window.location.search);
    if (legacy.has("blogPage") || legacy.has("blogSearch")) {
      window.location.replace(BlogCatalog.listURL(BlogCatalog.readState(window.location.search), "blog/"));
      return;
    }
    applyLang(lang);
    projectLayout();
    navScroll();
    document.getElementById("year").textContent = new Date().getFullYear();
    drawSky();
    glassEffects();
    loadBlogPosts(renderBlogFolders);
    var toggle = document.getElementById("lang-toggle");
    var hamburger = document.getElementById("nav-hamburger");
    var navMenu = document.getElementById("nav-menu");
    var navOverlay = document.getElementById("nav-overlay");
    var bodyEl = document.body;
    var main = document.getElementById("main");
    var footer = document.querySelector(".footer");
    var closeMenu = null;
    if (hamburger && navMenu) {
      var mobileMenu = window.matchMedia("(max-width: 800px)");
      var previousBodyOverflow = null;
      var menuWidth;
      hamburger.setAttribute("aria-controls", navMenu.id);
      hamburger.setAttribute("aria-expanded", "false");
      closeMenu = function (restoreFocus) {
        var wasOpen = navMenu.classList.contains("open");
        navMenu.classList.remove("open");
        hamburger.classList.remove("open");
        hamburger.setAttribute("aria-expanded", "false");
        if (navOverlay) navOverlay.classList.remove("open");
        if (wasOpen) {
          main.inert = false;
          footer.inert = false;
        }
        if (previousBodyOverflow !== null) {
          // Restore this menu's lock without clearing another component's change.
          if (bodyEl.style.overflow === "hidden") bodyEl.style.overflow = previousBodyOverflow;
          previousBodyOverflow = null;
        }
        if (wasOpen && restoreFocus === true && mobileMenu.matches) {
          hamburger.focus({ preventScroll: true });
        }
      };
      function openMenu() {
        if (!mobileMenu.matches || navMenu.classList.contains("open")) return;
        menuWidth = window.innerWidth;
        previousBodyOverflow = bodyEl.style.overflow;
        navMenu.classList.add("open");
        hamburger.classList.add("open");
        hamburger.setAttribute("aria-expanded", "true");
        if (navOverlay) navOverlay.classList.add("open");
        main.inert = true;
        footer.inert = true;
        bodyEl.style.overflow = "hidden";
      }
      hamburger.addEventListener("click", function () {
        if (navMenu.classList.contains("open")) { closeMenu(); }
        else { openMenu(); }
      });
      if (navOverlay) {
        navOverlay.addEventListener("click", function () { closeMenu(true); });
      }
      navMenu.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", closeMenu);
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && navMenu.classList.contains("open")) {
          event.preventDefault();
          closeMenu(true);
        }
      });
      window.addEventListener("resize", function () {
        if (navMenu.classList.contains("open") && menuWidth !== window.innerWidth) closeMenu();
      });
      document.querySelector(".nav-logo").addEventListener("click", closeMenu);
    }
    if (toggle) {
      toggle.addEventListener("click", function () {
        applyLang(lang === "zh" ? "en" : "zh");
        if (closeMenu && navMenu && navMenu.classList.contains("open")) {
          closeMenu();
        }
      });
    }
  });
})();
