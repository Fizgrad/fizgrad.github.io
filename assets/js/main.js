(function () {
  "use strict";

  var GITHUB = "https://github.com/Fizgrad";

  var I18N = {
    zh: {
      lang: "zh-CN",
      navProjects: "项目",
      navRepos: "仓库",
      navRec: "推荐",
      greet: "Hello, world. 我是",
      scroll: "向下探索",
      pagesTitle: "GitHub Pages 项目",
      pagesSub: "可直接访问的在线 Demo",
      reposTitle: "更多仓库",
      reposSub: "其他开源项目 · 点击前往 GitHub",
      recTitle: "推荐",
      recSub: "值得一看的站点",
      recBadge: "推荐",
      ctaTitle: "想出现在这里?",
      ctaText: "欢迎联系我,把你的站点或主页加进来。",
      ctaBtn: "联系我",
      navBlog: "博客",
      blogTitle: "博客",
      blogSub: "按主题整理的技术笔记",
      blogAll: "全部文章 →",
      blogCount: "{count} 篇",
      blogCountOne: "1 篇",
      blogOverview: "{topics} 个主题 · {total} 篇文章",
      blogLoading: "加载中...",
      blogLoadError: "博客列表加载失败，请刷新重试",
      toolsTitle: "工具",
      toolsSub: "站内小工具",
      footerBuilt: "使用 GLM-5.2 构建",
      backTop: "回到顶部 ↑",
      skip: "跳到主内容",
      contrib: "贡献",
      soon: "敬请期待",
      langBtn: "EN",
      langBtnAria: "Switch to English",
      scrollAria: "向下滚动查看项目",
      phrases: ["C++", "Compiler", "Runtime"]
    },
    en: {
      lang: "en",
      navProjects: "Projects",
      navRepos: "Repos",
      navRec: "Recommend",
      greet: "Hello, world. I'm",
      scroll: "Scroll down",
      pagesTitle: "GitHub Pages Projects",
      pagesSub: "Live demos you can try right away",
      reposTitle: "More Repositories",
      reposSub: "Other open-source projects \u00b7 open on GitHub",
      recTitle: "Recommend",
      recSub: "Sites worth visiting",
      recBadge: "Recommend",
      ctaTitle: "Want to be here?",
      ctaText: "Feel free to contact me to add your site or homepage.",
      ctaBtn: "Contact me",
      navBlog: "Blog",
      blogTitle: "Blog",
      blogSub: "Technical notes, organized by topic",
      blogAll: "All articles →",
      blogCount: "{count} articles",
      blogCountOne: "1 article",
      blogOverview: "{topics} topics · {total} articles",
      blogLoading: "Loading...",
      blogLoadError: "Could not load articles. Please refresh to try again.",
      toolsTitle: "Tools",
      toolsSub: "Built-in utilities",
      footerBuilt: "Built with GLM-5.2",
      backTop: "Back to top \u2191",
      skip: "Skip to main content",
      contrib: "Contrib",
      soon: "Coming soon",
      langBtn: "\u4e2d",
      langBtnAria: "\u5207\u6362\u5230\u4e2d\u6587",
      scrollAria: "Scroll down to see projects",
      phrases: ["C++", "Compiler", "Runtime"]
    }
  };

  var pagesProjects = [
    {
      title: "Paratopia",
      desc: "《伞国》改编自同名小说的单人第一人称 3D 像素探索解谜 RPG。",
      descEn: "Paratopia, a single-player first-person 3D pixel exploration and puzzle RPG adapted from the novel of the same name.",
      soon: true,
      tags: ["Three.js", "3D", "RPG"],
      glow: "#fb7185",
      icon: "PT"
    },
    {
      title: "BlackHoleSimulation",
      desc: "基于原生 WebGL2 渲染的史瓦西黑洞模拟，光线弯曲与吸积盘效果。",
      descEn: "A Schwarzschild black hole simulation rendered in raw WebGL2, with light bending and accretion disk effects.",
      url: "https://fizgrad.github.io/BlackHoleSimulation/",
      tags: ["WebGL2", "Graphics", "Shader"],
      glow: "#8b5cf6",
      icon: "BH"
    },
    {
      title: "WebRacingCar",
      desc: "极简的浏览器 3D 赛车模拟器，基于 Babylon.js + Rapier3D 物理引擎。",
      descEn: "A minimal browser-based 3D racing simulator built with Babylon.js + Rapier3D physics.",
      url: "https://fizgrad.github.io/WebRacingCar/",
      tags: ["Babylon.js", "Rapier3D", "Vite"],
      glow: "#22d3ee",
      icon: "RC"
    },
    {
      title: "RallyTraceLab",
      desc: "在浏览器运行的乒乓球模拟器：对比套胶、逐拍回放双人回合、从录像重建球路，还能用手机当球拍。",
      descEn: "A browser-based table tennis simulator: compare rubbers, inspect rallies stroke by stroke, reconstruct ball trajectories from video, and use your phone as a racket.",
      url: "https://fizgrad.github.io/RallyTraceLab/",
      tags: ["Physics", "Simulation", "CV"],
      glow: "#34d399",
      icon: "RT"
    },
    {
      title: "Mermaid2PowerPoint",
      desc: "将 Mermaid 图表转换为可编辑 PowerPoint (.pptx) 演示文稿的工具。",
      descEn: "A tool that converts Mermaid diagrams into editable PowerPoint presentations.",
      url: "https://fizgrad.github.io/Mermaid2PowerPoint/",
      tags: ["Mermaid", "PPT", "Tool"],
      glow: "#f59e0b",
      icon: "M2"
    },
    {
      title: "leetcode_graph_visualizer",
      desc: "将 LeetCode 测试用例绘制成图结构的可视化工具，方便调试图论题目。",
      descEn: "A tool that visualizes LeetCode test cases as graph structures, handy for debugging graph problems.",
      url: "https://fizgrad.github.io/leetcode_graph_visualizer/",
      tags: ["LeetCode", "Graph", "Web"],
      glow: "#60a5fa",
      icon: "LG"
    }
  ];

  var otherRepos = [
    {
      title: "SigmaDown",
      desc: "基于 Tauri 与系统 WebView 的 Markdown 桌面阅读与编辑应用，支持分栏实时预览、代码高亮、数学公式与 Mermaid 图表。",
      descEn: "A desktop Markdown reader and editor built with Tauri and the system WebView, with split-pane live preview, code highlighting, math formulas, and Mermaid diagrams.",
      url: GITHUB + "/SigmaDown",
      tags: ["Tauri", "Markdown", "Desktop"],
      glow: "#7c8cff",
      icon: "SD"
    },
    {
      title: "XiaoXinAir14-2020-ARE-Tools",
      desc: "联想小新 Air 14 2020 锐龙版的硬件管理工具，支持风扇与散热模式、电池养护等，提供 Linux GTK 与 Windows WPF 版本。",
      descEn: "Hardware management tool for the Lenovo XiaoXin Air 14 2020 AMD edition, covering fan control, thermal modes and battery care, with Linux GTK and Windows WPF builds.",
      url: GITHUB + "/XiaoXinAir14-2020-ARE-Tools",
      tags: ["C#", "Python", "Linux"],
      glow: "#38bdf8",
      icon: "XX"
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

  var lang = detectLang();
  var dict = I18N[lang];
  var phrases = dict.phrases;
  var typePi = 0, typeCi = 0, typeDeleting = false, typeTimer = null;
  var blogPosts = null;
  var blogLoadFailed = false;

  function detectLang() {
    return BlogCatalog.detectLang();
  }

  function t(key) { return I18N[lang][key]; }
  function descOf(item) { return lang === "en" ? (item.descEn || item.desc) : item.desc; }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (k === "class") node.className = attrs[k];
        else if (k === "style") node.setAttribute("style", attrs[k]);
        else if (k.indexOf("data-") === 0 || k.indexOf("aria-") === 0) node.setAttribute(k, attrs[k]);
        else node[k] = attrs[k];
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

  function tagChip(text) {
    return el("span", { class: "tag" }, text);
  }

  function arrow() {
    return el("span", {
      class: "card-arrow",
      innerHTML: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M7 17 17 7M9 7h8v8"/></svg>'
    });
  }

  function buildCard(item) {
    var card = el("article", { class: item.soon ? "card card-soon" : "card" });
    card.style.setProperty("--card-glow", item.glow);

    var top = el("div", { class: "card-top" }, [
      el("div", { class: "card-icon" }, item.icon),
      item.soon ? el("span", { class: "badge soon" }, t("soon")) : arrow()
    ]);

    var title = el("h3", { class: "card-title" }, item.title);
    var header = el("div", { class: "card-head" }, [title]);
    if (item.contrib) {
      header.appendChild(el("span", { class: "badge contrib" }, t("contrib")));
    }
    if (item.recommend) {
      header.appendChild(el("span", { class: "badge recommend" }, t("recBadge")));
    }
    var desc = el("p", { class: "card-desc" }, descOf(item));

    var tags = el("div", { class: "card-tags" }, (item.tags || []).map(tagChip));

    card.appendChild(top);
    card.appendChild(header);
    card.appendChild(desc);
    card.appendChild(tags);
    if (!item.soon) {
      card.appendChild(el("a", {
        class: "card-link",
        href: item.url,
        target: "_blank",
        rel: "noopener noreferrer",
        "aria-label": item.title + (lang === "en" ? " (opens in a new tab)" : "（在新标签页打开）")
      }));
    }
    return card;
  }

  function buildCtaCard() {
    var card = el("a", {
      class: "card cta-card",
      href: "mailto:davidchenms@hotmail.com",
      "aria-label": t("ctaBtn")
    });
    card.appendChild(el("span", { class: "cta-plus", "aria-hidden": "true" }, "+"));
    card.appendChild(el("span", { class: "cta-title" }, t("ctaTitle")));
    card.appendChild(el("span", { class: "cta-text" }, t("ctaText")));
    card.appendChild(el("span", { class: "cta-btn" }, t("ctaBtn")));
    return card;
  }

  function buildBlogFolder(group) {
    var category = group.category;
    var card = el("a", {
      class: "card blog-folder reveal",
      href: BlogCatalog.listURL({ category: category.id }, "blog/")
    });
    card.style.setProperty("--card-glow", category.color);
    card.appendChild(el("span", { class: "blog-folder-tab", "aria-hidden": "true" }));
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

  function renderToolsCards() {
    var grid = document.getElementById("tools-grid");
    if (!grid) return;
    grid.innerHTML = "";
    grid.appendChild(buildReaderCard());
    grid.appendChild(buildChatCard());
    grid.appendChild(buildSystemsLabCard());
    grid.appendChild(buildWordsCard());
  }

  function buildWordsCard() {
    var title = lang === "en" ? "Word Practice" : "单词练习";
    var card = el("article", { class: "card reader-card" });
    card.style.setProperty("--card-glow", "#34d399");
    card.appendChild(el("div", { class: "card-top" }, [el("div", { class: "card-icon" }, "Aa"), arrow()]));
    card.appendChild(el("h3", { class: "card-title" }, title));
    card.appendChild(el("p", { class: "card-desc" }, lang === "en"
      ? "GRE vocabulary: meaning choices, spelling, and mistake review."
      : "GRE 单词：选择释义、释义拼写与错词复习。"));
    card.appendChild(el("a", { class: "card-link", href: "words.html", "aria-label": title }));
    return card;
  }

  function buildSystemsLabCard() {
    var card = el("article", { class: "card reader-card" });
    card.style.setProperty("--card-glow", "#22d3ee");

    var top = el("div", { class: "card-top" }, [
      el("div", { class: "card-icon" }, "SL"),
      arrow()
    ]);

    var title = el("h3", { class: "card-title" }, "Systems Lab");
    var desc = el("p", { class: "card-desc" }, lang === "en"
      ? "Practice Linux system calls, concurrency, and reliable I/O with DeepSeek static review and reproducible local tests."
      : "练习 Linux 系统调用、并发与可靠 I/O，支持 DeepSeek 静态评审和可复现的本地测试。");

    var tags = el("div", { class: "card-tags" }, [
      el("span", { class: "tag" }, "C++20"),
      el("span", { class: "tag" }, "Linux"),
      el("span", { class: "tag" }, "AI Review")
    ]);

    var link = el("a", {
      class: "card-link",
      href: "systems-lab.html",
      "aria-label": "Systems Lab"
    });

    card.appendChild(top);
    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(tags);
    card.appendChild(link);
    return card;
  }

  function buildChatCard() {
    var card = el("article", { class: "card reader-card" });
    card.style.setProperty("--card-glow", "#c084fc");

    var top = el("div", { class: "card-top" }, [
      el("div", { class: "card-icon" }, "AI"),
      arrow()
    ]);

    var title = el("h3", { class: "card-title" }, lang === "en" ? "AI Chat" : "AI 对话");
    var desc = el("p", { class: "card-desc" }, lang === "en"
      ? "Chat with DeepSeek V4 Pro or Flash using your own API key, with thinking mode and streaming Markdown."
      : "使用自己的 API Key 与 DeepSeek V4 Pro / Flash 对话，支持思考模式与流式 Markdown。");

    var tags = el("div", { class: "card-tags" }, [
      el("span", { class: "tag" }, "DeepSeek V4"),
      el("span", { class: "tag" }, lang === "en" ? "Open" : "打开")
    ]);

    var link = el("a", {
      class: "card-link",
      href: "chat.html"
    });

    card.appendChild(top);
    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(tags);
    card.appendChild(link);
    return card;
  }

  function buildReaderCard() {
    var card = el("article", { class: "card reader-card" });
    card.style.setProperty("--card-glow", "#22d3ee");

    var top = el("div", { class: "card-top" }, [
      el("div", { class: "card-icon" }, "MD"),
      arrow()
    ]);

    var title = el("h3", { class: "card-title" }, lang === "en" ? "Markdown Reader" : "Markdown 阅读器");
    var desc = el("p", { class: "card-desc" }, lang === "en"
      ? "Upload a .md file to render with the blog engine."
      : "上传 Markdown 文件，用博客引擎渲染阅读。");

    var tags = el("div", { class: "card-tags" }, [
      el("span", { class: "tag" }, lang === "en" ? "Open" : "打开")
    ]);

    var link = el("a", {
      class: "card-link",
      href: "reader.html"
    });

    card.appendChild(top);
    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(tags);
    card.appendChild(link);
    return card;
  }

  function renderCards(forceReveal) {
    var pagesGrid = document.getElementById("pages-grid");
    var reposGrid = document.getElementById("repos-grid");
    var toolsGrid = document.getElementById("tools-grid");
    var recGrid = document.getElementById("rec-grid");
    pagesGrid.innerHTML = "";
    reposGrid.innerHTML = "";
    if (toolsGrid) toolsGrid.innerHTML = "";
    if (recGrid) recGrid.innerHTML = "";
    pagesProjects.forEach(function (p) { pagesGrid.appendChild(buildCard(p)); });
    otherRepos.forEach(function (r) { reposGrid.appendChild(buildCard(r)); });
    if (toolsGrid) {
      renderToolsCards();
    }
    if (recGrid) {
      recommend.forEach(function (r) { recGrid.appendChild(buildCard(r)); });
      recGrid.appendChild(buildCtaCard());
    }
    if (forceReveal) {
      document.querySelectorAll(".card").forEach(function (c) { c.classList.add("reveal"); });
    } else {
      observeCards();
    }
  }

  function observeCards() {
    var cards = document.querySelectorAll(".card");
    if (!("IntersectionObserver" in window)) {
      cards.forEach(function (c) { c.classList.add("reveal"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var target = entry.target;
          var delay = Array.from(target.parentElement.children).indexOf(target) % 6;
          target.style.transitionDelay = (delay * 70) + "ms";
          target.classList.add("reveal");
          io.unobserve(target);
        }
      });
    }, { threshold: 0.12 });
    cards.forEach(function (c) { io.observe(c); });
  }

  function updStaticText() {
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = I18N[lang][el.getAttribute("data-i18n")];
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      el.setAttribute("aria-label", I18N[lang][el.getAttribute("data-i18n-aria")]);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      el.setAttribute("placeholder", I18N[lang][el.getAttribute("data-i18n-placeholder")]);
    });
    var toggle = document.getElementById("lang-toggle");
    if (toggle) {
      toggle.textContent = t("langBtn");
      toggle.setAttribute("aria-label", t("langBtnAria"));
    }
  }

  function resetTyping() {
    typePi = 0;
    typeCi = 0;
    typeDeleting = false;
    if (typeTimer) clearTimeout(typeTimer);
    var host = document.getElementById("typed");
    if (host) host.textContent = "";
  }

  function startTyping() {
    resetTyping();
    typeTick();
  }

  function typeTick() {
    var host = document.getElementById("typed");
    if (!host) return;
    var word = phrases[typePi] || "";
    if (!typeDeleting) {
      typeCi++;
      host.textContent = word.slice(0, typeCi);
      if (typeCi >= word.length) { typeDeleting = true; typeTimer = setTimeout(typeTick, 1600); return; }
    } else {
      typeCi--;
      host.textContent = word.slice(0, typeCi);
      if (typeCi <= 0) { typeDeleting = false; typePi = (typePi + 1) % phrases.length; }
    }
    typeTimer = setTimeout(typeTick, typeDeleting ? 45 : 80);
  }

  function applyLang(l, isInitial) {
    lang = l;
    dict = I18N[lang];
    phrases = dict.phrases;
    document.documentElement.lang = dict.lang;
    updStaticText();
    renderCards(!isInitial);
    if (!isInitial) {
      renderBlogFolders();
      document.querySelectorAll(".card").forEach(function (c) { c.classList.add("reveal"); });
    }
    startTyping();
    try { localStorage.setItem("lang", lang); } catch (e) {}
  }

  function navScroll() {
    var nav = document.querySelector(".nav");
    var onScroll = function () {
      if (window.scrollY > 20) nav.classList.add("scrolled");
      else nav.classList.remove("scrolled");
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function footerYear() {
    document.getElementById("year").textContent = new Date().getFullYear();
  }

  function bgCanvas() {
    var canvas = document.getElementById("bg-canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var w, h, dpr, nodes;
    var COUNT = window.innerWidth < 640 ? 28 : 60;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.width = Math.floor(window.innerWidth * dpr);
      h = canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = window.innerWidth + "px";
      canvas.style.height = window.innerHeight + "px";
    }

    function initNodes() {
      nodes = [];
      for (var i = 0; i < COUNT; i++) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.25 * dpr,
          vy: (Math.random() - 0.5) * 0.25 * dpr,
          r: (Math.random() * 1.6 + 0.4) * dpr
        });
      }
    }

    var mouse = { x: -9999, y: -9999 };
    window.addEventListener("mousemove", function (e) {
      mouse.x = e.clientX * dpr;
      mouse.y = e.clientY * dpr;
    });
    window.addEventListener("mouseleave", function () {
      mouse.x = mouse.y = -9999;
    });

    var LINK = 140 * dpr;

    var raf;
    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        n.x += n.vx; n.y += n.vy;
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;

        var dxm = n.x - mouse.x, dym = n.y - mouse.y;
        var dm = Math.hypot(dxm, dym);
        if (dm < 120 * dpr) {
          n.x += (dxm / dm) * 0.8 * dpr;
          n.y += (dym / dm) * 0.8 * dpr;
        }

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(124,140,255,0.55)";
        ctx.fill();

        for (var j = i + 1; j < nodes.length; j++) {
          var m = nodes[j];
          var dx = n.x - m.x, dy = n.y - m.y;
          var dist = Math.hypot(dx, dy);
          if (dist < LINK) {
            var a = (1 - dist / LINK) * 0.22;
            ctx.strokeStyle = "rgba(124,140,255," + a + ")";
            ctx.lineWidth = 1 * dpr;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    }

    resize();
    initNodes();
    if (reduce) { draw(); }
    else draw();

    var rt;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () { resize(); initNodes(); }, 200);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    // Keep bookmarked links to the former homepage search/pagination usable.
    var legacy = new URLSearchParams(window.location.search);
    if (legacy.has("blogPage") || legacy.has("blogSearch")) {
      window.location.replace(BlogCatalog.listURL(BlogCatalog.readState(window.location.search), "blog/"));
      return;
    }
    applyLang(lang, true);
    renderBlogFolders();
    navScroll();
    footerYear();
    bgCanvas();
    loadBlogPosts(function () {
      renderBlogFolders();
      observeCards();
    });
    var toggle = document.getElementById("lang-toggle");
    var hamburger = document.getElementById("nav-hamburger");
    var navMenu = document.getElementById("nav-menu");
    var navOverlay = document.getElementById("nav-overlay");
    var bodyEl = document.body;
    var closeMenu = null;
    if (hamburger && navMenu) {
      var mobileMenu = window.matchMedia("(max-width: 480px)");
      var previousBodyOverflow = null;
      hamburger.setAttribute("aria-controls", navMenu.id);
      hamburger.setAttribute("aria-expanded", "false");
      closeMenu = function (restoreFocus) {
        var wasOpen = navMenu.classList.contains("open");
        navMenu.classList.remove("open");
        hamburger.classList.remove("open");
        hamburger.setAttribute("aria-expanded", "false");
        if (navOverlay) navOverlay.classList.remove("open");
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
        previousBodyOverflow = bodyEl.style.overflow;
        navMenu.classList.add("open");
        hamburger.classList.add("open");
        hamburger.setAttribute("aria-expanded", "true");
        if (navOverlay) navOverlay.classList.add("open");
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
      function updateMenuBreakpoint() {
        if (!mobileMenu.matches) closeMenu();
      }
      if (mobileMenu.addEventListener) mobileMenu.addEventListener("change", updateMenuBreakpoint);
      else mobileMenu.addListener(updateMenuBreakpoint);
    }
    if (toggle) {
      toggle.addEventListener("click", function () {
        applyLang(lang === "zh" ? "en" : "zh", false);
        if (closeMenu && navMenu && navMenu.classList.contains("open")) {
          closeMenu();
        }
      });
    }
  });
})();
