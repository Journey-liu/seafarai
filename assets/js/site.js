/**
 * SeafarAI — Minimal Gallery Interactive Controller
 */
(function () {
  "use strict";

  const data = window.SEAFAR_DATA || { cases: [], backerSources: [], config: {} };
  const cases = data.cases || [];
  const backerSources = data.backerSources || [];

  function formatBackers(n) {
    return Number(n || 0).toLocaleString("en-US") + " 位支持者";
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ========================================================================
     1. Mobile Navigation Drawer
     ======================================================================== */
  const menuBtn = document.querySelector("[data-menu-toggle]");
  const drawer = document.querySelector("[data-mobile-drawer]");
  if (menuBtn && drawer) {
    menuBtn.addEventListener("click", () => {
      const open = drawer.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        drawer.classList.remove("is-open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ========================================================================
     2. Shared Museum Lightbox
     ======================================================================== */
  let lbItems = [];
  let lbIndex = 0;

  function ensureLightbox() {
    let el = document.getElementById("gallery-lightbox");
    if (el) return el;
    el = document.createElement("div");
    el.id = "gallery-lightbox";
    el.className = "lightbox";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "原图预览");
    el.innerHTML = [
      '<div class="lightbox-dialog">',
      '  <div class="lightbox-bar">',
      '    <div class="lightbox-title-wrap">',
      '      <p class="lightbox-title" data-lb-title></p>',
      '      <p class="lightbox-meta tnum" data-lb-meta></p>',
      "    </div>",
      '    <div class="lightbox-actions">',
      '      <button type="button" class="icon-btn" data-lb-prev aria-label="上一张">←</button>',
      '      <button type="button" class="icon-btn" data-lb-next aria-label="下一张">→</button>',
      '      <button type="button" class="icon-btn" data-lb-close aria-label="关闭">关闭</button>',
      "    </div>",
      "  </div>",
      '  <div class="lightbox-body">',
      '    <img data-lb-img src="" alt="" />',
      "  </div>",
      "</div>"
    ].join("");
    document.body.appendChild(el);

    el.addEventListener("click", (e) => {
      if (e.target === el) closeLightbox();
    });
    el.querySelector("[data-lb-close]").addEventListener("click", closeLightbox);
    el.querySelector("[data-lb-prev]").addEventListener("click", () => stepLightbox(-1));
    el.querySelector("[data-lb-next]").addEventListener("click", () => stepLightbox(1));

    document.addEventListener("keydown", (e) => {
      if (!el.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    });

    return el;
  }

  function renderLightbox() {
    const el = ensureLightbox();
    const item = lbItems[lbIndex];
    if (!item) return;
    el.querySelector("[data-lb-title]").textContent = item.title;
    el.querySelector("[data-lb-meta]").textContent = item.meta;
    const img = el.querySelector("[data-lb-img]");
    img.src = item.src;
    img.alt = item.title;
    const multi = lbItems.length > 1;
    el.querySelector("[data-lb-prev]").style.display = multi ? "" : "none";
    el.querySelector("[data-lb-next]").style.display = multi ? "" : "none";
  }

  function openLightbox(items, index) {
    lbItems = items;
    lbIndex = Math.max(0, Math.min(index, items.length - 1));
    const el = ensureLightbox();
    renderLightbox();
    el.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function stepLightbox(delta) {
    if (!lbItems.length) return;
    lbIndex = (lbIndex + delta + lbItems.length) % lbItems.length;
    renderLightbox();
  }

  function closeLightbox() {
    const el = document.getElementById("gallery-lightbox");
    if (!el) return;
    el.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  function caseToLightboxItem(c) {
    return {
      title: c.title,
      meta: c.platform + " · " + c.amountDisplay + " · " + formatBackers(c.backers) + " · 发起方 " + c.creator,
      src: c.fullImage
    };
  }

  /* ========================================================================
     3. Hero Flagship 16:9 Interactive Stage
     ======================================================================== */
  const heroStage = document.querySelector("[data-hero-stage]");
  if (heroStage && cases.length) {
    const featured = cases.filter((c) => c.featured);
    const stageList = featured.length ? featured : cases.slice(0, 5);
    let current = 0;

    const mainBtn = heroStage.querySelector("[data-stage-open]");
    const mainImg = heroStage.querySelector("[data-stage-img]");
    const nameEl = heroStage.querySelector("[data-stage-name]");
    const subEl = heroStage.querySelector("[data-stage-sub]");
    const amountEl = heroStage.querySelector("[data-stage-amount]");
    const backersEl = heroStage.querySelector("[data-stage-backers]");
    const stripEl = heroStage.querySelector("[data-stage-strip]");

    function setStage(idx, animate) {
      current = idx;
      const c = stageList[current];
      if (!c) return;
      if (animate && mainImg) {
        mainImg.classList.add("is-fading");
        window.setTimeout(() => {
          mainImg.src = c.thumb;
          mainImg.alt = c.title;
          mainImg.classList.remove("is-fading");
        }, 120);
      } else if (mainImg) {
        mainImg.src = c.thumb;
        mainImg.alt = c.title;
      }
      if (nameEl) nameEl.textContent = c.shortTitle;
      if (subEl) subEl.textContent = c.platform + " · " + c.creator;
      if (amountEl) amountEl.textContent = c.amountDisplay;
      if (backersEl) backersEl.textContent = formatBackers(c.backers);

      if (stripEl) {
        stripEl.querySelectorAll(".strip-thumb").forEach((btn, i) => {
          const active = i === current;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", String(active));
        });
      }
    }

    if (stripEl) {
      stripEl.innerHTML = stageList
        .map((c, i) => {
          const small = c.thumbSmall || c.thumb;
          return (
            '<button type="button" class="strip-thumb' +
            (i === 0 ? " is-active" : "") +
            '" data-strip-index="' +
            i +
            '" aria-pressed="' +
            (i === 0 ? "true" : "false") +
            '" aria-label="预览 ' +
            escapeHtml(c.shortTitle) +
            '">' +
            '<img src="' +
            escapeHtml(small) +
            '" alt="' +
            escapeHtml(c.shortTitle) +
            '" width="400" height="225" />' +
            "</button>"
          );
        })
        .join("");

      stripEl.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-strip-index]");
        if (!btn) return;
        const idx = Number(btn.getAttribute("data-strip-index"));
        if (!Number.isNaN(idx) && idx !== current) setStage(idx, true);
      });
    }

    if (mainBtn) {
      mainBtn.addEventListener("click", () => {
        openLightbox(stageList.map(caseToLightboxItem), current);
      });
    }

    setStage(0, false);
  }

  /* ========================================================================
     4. Case Cards Renderer (Shared by Home & Campaigns Page)
     ======================================================================== */
  function renderCaseCards(container, list) {
    if (!list.length) {
      container.innerHTML =
        '<p style="grid-column:1/-1;color:var(--ink-3);padding:32px 0;">没有匹配的项目记录，可以调整筛选条件。</p>';
      return;
    }

    container.innerHTML = list
      .map((c, idx) => {
        const small = c.thumbSmall || c.thumb;
        const srcset = small !== c.thumb ? small + " 400w, " + c.thumb + " 800w" : c.thumb + " 800w";
        return [
          '<article class="case-card">',
          '  <button type="button" class="case-media" data-case-open="' + idx + '" aria-label="查看 ' + escapeHtml(c.shortTitle) + ' 完整众筹页截图">',
          '    <img src="' + escapeHtml(c.thumb) + '" srcset="' + escapeHtml(srcset) + '" sizes="(max-width: 640px) 92vw, (max-width: 1120px) 46vw, 440px" alt="' + escapeHtml(c.title) + '" width="800" height="450" decoding="async" />',
          '    <span class="case-media-badge">查看原图 ↗</span>',
          "  </button>",
          '  <div class="case-meta">',
          '    <div class="case-row-top">',
          '      <h3 class="case-name">' + escapeHtml(c.shortTitle) + "</h3>",
          '      <span class="case-amount tnum">' + escapeHtml(c.amountDisplay) + "</span>",
          "    </div>",
          '    <div class="case-row-bottom">',
          '      <span class="case-sub">' + escapeHtml(c.platform + " · " + c.creator + (c.category ? " · " + c.category : "")) + "</span>",
          '      <span class="case-backers tnum">' + escapeHtml(formatBackers(c.backers)) + "</span>",
          "    </div>",
          "  </div>",
          "</article>"
        ].join("");
      })
      .join("");

    container.onclick = (e) => {
      const btn = e.target.closest("[data-case-open]");
      if (!btn) return;
      const idx = Number(btn.getAttribute("data-case-open"));
      openLightbox(list.map(caseToLightboxItem), idx);
    };
  }

  // Home 12-case gallery + platform tabs
  const homeGrid = document.querySelector("[data-home-cases]");
  if (homeGrid) {
    let activePlatform = "all";
    const tabBtns = document.querySelectorAll("[data-home-filter]");

    function updateHomeGrid() {
      const filtered =
        activePlatform === "all" ? cases : cases.filter((c) => c.platform === activePlatform);
      renderCaseCards(homeGrid, filtered);
    }

    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        activePlatform = btn.getAttribute("data-home-filter") || "all";
        tabBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
        updateHomeGrid();
      });
    });

    updateHomeGrid();
  }

  // Campaigns page full filter + sort + search
  const catalogGrid = document.querySelector("[data-catalog-cases]");
  if (catalogGrid) {
    let activePlatform = "all";
    let activeSort = "amount-desc";
    let query = "";

    const tabBtns = document.querySelectorAll("[data-catalog-filter]");
    const sortEl = document.querySelector("[data-catalog-sort]");
    const searchEl = document.querySelector("[data-catalog-search]");
    const countEl = document.querySelector("[data-catalog-count]");

    function updateCatalog() {
      let list = cases.slice();
      if (activePlatform !== "all") {
        list = list.filter((c) => c.platform === activePlatform);
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        list = list.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.shortTitle.toLowerCase().includes(q) ||
            c.creator.toLowerCase().includes(q) ||
            (c.category || "").toLowerCase().includes(q)
        );
      }
      if (activeSort === "amount-desc") {
        list.sort((a, b) => (b.amountUsdApprox || 0) - (a.amountUsdApprox || 0));
      } else if (activeSort === "backers-desc") {
        list.sort((a, b) => (b.backers || 0) - (a.backers || 0));
      }

      if (countEl) {
        countEl.textContent = "当前显示 " + list.length + " / " + cases.length + " 个项目";
      }
      renderCaseCards(catalogGrid, list);
    }

    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        activePlatform = btn.getAttribute("data-catalog-filter") || "all";
        tabBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
        updateCatalog();
      });
    });

    if (sortEl) {
      sortEl.addEventListener("change", () => {
        activeSort = sortEl.value;
        updateCatalog();
      });
    }

    if (searchEl) {
      searchEl.addEventListener("input", () => {
        query = searchEl.value;
        updateCatalog();
      });
    }

    updateCatalog();
  }

  /* ========================================================================
     5. Kickstarter Backer Source Thumbnail Gallery (Click-to-Zoom)
     ======================================================================== */
  const proofGrid = document.querySelector("[data-proof-grid]");
  if (proofGrid && backerSources.length) {
    proofGrid.innerHTML = backerSources
      .map((item, idx) => {
        return [
          '<article class="proof-card">',
          '  <button type="button" class="proof-thumb-btn" data-proof-open="' + idx + '" aria-label="放大查看 Kickstarter Backer Source ' + escapeHtml(item.label) + '">',
          '    <img src="' + escapeHtml(item.image) + '" alt="Kickstarter Backer Source ' + escapeHtml(item.label) + "：" + item.pledges + " 笔，占比 " + item.percent + '%" width="580" height="415" decoding="async" />',
          '    <span class="case-media-badge">放大查看 ↗</span>',
          "  </button>",
          '  <div class="proof-card-meta">',
          '    <span class="proof-card-title">' + escapeHtml(item.label) + "</span>",
          '    <span class="proof-card-stat tnum">' + item.pledges + " 笔 · " + item.percent + "%</span>",
          "  </div>",
          "</article>"
        ].join("");
      })
      .join("");

    proofGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-proof-open]");
      if (!btn) return;
      const idx = Number(btn.getAttribute("data-proof-open"));
      openLightbox(
        backerSources.map((item) => ({
          title: "Kickstarter Backer Source · " + item.label,
          meta: "自定义来源 SeafarAI · " + item.pledges + " 笔支持 · 占项目总筹款 " + item.percent + "%",
          src: item.image
        })),
        idx
      );
    });
  }

  /* ========================================================================
     6. Inquiry Form — Clean Brief Generator
     ======================================================================== */
  const inquiryForm = document.querySelector("[data-inquiry-form]");
  if (inquiryForm) {
    const resultBox = document.querySelector("[data-form-result]");
    const summaryPre = document.querySelector("[data-summary-text]");
    const copyBtn = document.querySelector("[data-copy-summary]");

    inquiryForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!inquiryForm.reportValidity()) return;

      const fd = new FormData(inquiryForm);
      const payload = {
        name: String(fd.get("name") || "").trim(),
        contact: String(fd.get("contact") || "").trim(),
        service: String(fd.get("service") || "").trim(),
        stage: String(fd.get("stage") || "").trim(),
        timeline: String(fd.get("timeline") || "").trim(),
        details: String(fd.get("details") || "").trim()
      };

      const briefText = [
        "【SeafarAI 项目评估信息】",
        "联系人：" + payload.name,
        "联系方式：" + payload.contact,
        "需求类型：" + payload.service,
        "当前阶段：" + payload.stage,
        "计划上线时间：" + (payload.timeline || "待沟通"),
        "产品与预算补充：" + payload.details
      ].join("\n");

      const endpoint = (data.config && data.config.formEndpoint) || "";
      if (endpoint) {
        try {
          await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(payload)
          });
        } catch (_) {
          // Graceful fallback to structured summary copy
        }
      }

      if (summaryPre) summaryPre.textContent = briefText;
      if (resultBox) {
        resultBox.classList.add("is-visible");
        resultBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });

    if (copyBtn && summaryPre) {
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(summaryPre.textContent || "");
          copyBtn.textContent = "已复制项目摘要";
          window.setTimeout(() => {
            copyBtn.textContent = "复制项目摘要";
          }, 2200);
        } catch (_) {
          copyBtn.textContent = "请手动选中复制";
        }
      });
    }
  }
})();
