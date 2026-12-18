/**
 * SeafarAI — Interactive Controller
 */
(function () {
  "use strict";

  const data = window.SEAFAR_DATA || { cases: [], backerSources: [], config: {} };
  const cases = (data.cases || []).slice().sort((a, b) => b.amountUsdApprox - a.amountUsdApprox);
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
     2. Shared Lightbox
     ======================================================================== */
  let lbItems = [];
  let lbIndex = 0;
  let lbTrigger;

  function ensureLightbox() {
    let el = document.getElementById("gallery-lightbox");
    if (el) return el;
    el = document.createElement("div");
    el.id = "gallery-lightbox";
    el.className = "lightbox";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-labelledby", "preview-title");
    el.innerHTML = [
      '<div class="lightbox-dialog">',
      '  <div class="lightbox-bar">',
      '    <div class="lightbox-title-wrap">',
      '      <p id="preview-title" class="lightbox-title" data-lb-title></p>',
      '      <p class="lightbox-meta tnum" data-lb-meta></p>',
      "    </div>",
      '    <div class="lightbox-actions">',
      '      <button type="button" class="icon-btn" data-lb-prev aria-label="上一张">←</button>',
      '      <button type="button" class="icon-btn" data-lb-next aria-label="下一张">→</button>',
      '      <button type="button" class="icon-btn" data-lb-close aria-label="关闭">关闭</button>',
      "    </div>",
      "  </div>",
      '  <div class="lightbox-body">',
      '    <img data-lb-img alt="" />',
      "  </div>",
      '  <div class="lightbox-details" data-lb-details hidden>',
      '    <p data-lb-description></p>',
      '    <div class="lightbox-links">',
      '      <a data-lb-creator target="_blank" rel="noopener noreferrer">发起人主页 ↗</a>',
      '      <a data-lb-project class="btn btn-sm btn-yellow" target="_blank" rel="noopener noreferrer">查看众筹原页 ↗</a>',
      "    </div>",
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
      if (e.key === "Tab") {
        const controls = Array.from(el.querySelectorAll("button, a")).filter((node) => node.offsetWidth);
        const first = controls[0], last = controls[controls.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    return el;
  }

  function renderLightbox() {
    const el = ensureLightbox();
    const item = lbItems[lbIndex];
    if (!item) return;
    el.querySelector("[data-lb-title]").textContent = item.title;
    const meta = el.querySelector("[data-lb-meta]");
    const parts = Array.isArray(item.meta) ? item.meta : [item.meta];
    meta.replaceChildren(...parts.map((text) => {
      const part = document.createElement("span");
      part.textContent = text;
      return part;
    }));
    const details = el.querySelector("[data-lb-details]");
    if (!item.url && details.contains(document.activeElement)) el.querySelector("[data-lb-close]").focus();
    details.hidden = !item.url;
    if (item.url) {
      details.querySelector("[data-lb-description]").textContent = item.description;
      details.querySelector("[data-lb-project]").href = item.url;
      details.querySelector("[data-lb-creator]").href = item.creatorUrl;
    } else {
      details.querySelectorAll("a").forEach((link) => link.removeAttribute("href"));
    }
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
    lbTrigger = document.activeElement;
    renderLightbox();
    el.classList.add("is-open");
    document.body.style.overflow = "hidden";
    el.querySelector("[data-lb-close]").focus({ preventScroll: true });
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
    if (lbTrigger) lbTrigger.focus({ preventScroll: true });
  }

  function caseToLightboxItem(c) {
    const converted = c.currency && c.currency !== "USD"
      ? "约 US$" + c.amountUsdApprox.toLocaleString("en-US", { minimumFractionDigits: 2 })
      : "";
    return {
      title: c.title,
      meta: [c.platform, c.amountDisplay, converted, formatBackers(c.backers), "发起方 " + c.creator,
        c.endDate && c.endDate + " 结束"].filter(Boolean),
      description: c.description,
      url: c.url,
      creatorUrl: c.creatorUrl,
      src: c.fullImage
    };
  }

  /* ========================================================================
     3. Case Cards Renderer (Home & Campaigns Page)
     ======================================================================== */
  document.querySelectorAll("[data-case-total]").forEach((el) => {
    el.textContent = cases.length;
  });

  function byPlatform(platform) {
    return platform === "all" ? cases : cases.filter((c) => c.platform === platform);
  }

  document.querySelectorAll("[data-home-filter], [data-catalog-filter]").forEach((btn) => {
    const platform = btn.dataset.homeFilter || btn.dataset.catalogFilter;
    btn.textContent += " (" + byPlatform(platform).length + ")";
  });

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
        const title = c.url
          ? '<a href="' + escapeHtml(c.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(c.shortTitle) + ' <span aria-hidden="true">↗</span></a>'
          : escapeHtml(c.shortTitle);
        return [
          '<article class="case-card">',
          '  <button type="button" class="case-media" data-case-open="' + idx + '" aria-label="查看 ' + escapeHtml(c.shortTitle) + ' 详情">',
          '    <img src="' + escapeHtml(c.thumb) + '" srcset="' + escapeHtml(srcset) + '" sizes="(max-width: 640px) 92vw, (max-width: 1120px) 46vw, 440px" alt="' + escapeHtml(c.title) + '" width="800" height="450" loading="lazy" decoding="async" />',
          '    <span class="case-media-badge">' + (c.url ? "查看详情" : "查看原图") + "</span>",
          "  </button>",
          '  <div class="case-meta">',
          '    <div class="case-plat-row">',
          '      <span>' + escapeHtml(c.platform + (c.category ? " · " + c.category : "")) + "</span>",
          '      <span>' + escapeHtml(c.creator) + "</span>",
          "    </div>",
          '    <h3 class="case-name">' + title + "</h3>",
          '    <div class="case-nums-row tnum">',
          '      <span class="case-amount">' + escapeHtml(c.amountDisplay) + "</span>",
          '      <span class="case-backers">' + escapeHtml(formatBackers(c.backers)) + "</span>",
          "    </div>",
          "  </div>",
          "</article>"
        ].join("");
      })
      .join("");

    container.onclick = (e) => {
      const btn = e.target.closest("[data-case-open]");
      if (!btn) return;
      openLightbox(list.map(caseToLightboxItem), Number(btn.getAttribute("data-case-open")));
    };
  }

  // Home gallery
  const homeGrid = document.querySelector("[data-home-cases]");
  if (homeGrid) {
    let activePlatform = "all";
    const tabBtns = document.querySelectorAll("[data-home-filter]");
    const expand = document.querySelector("[data-home-expand]");
    const toggle = expand.querySelector("button");
    const previewSize = 12;
    let expanded = false;

    function updateHomeGrid() {
      const filtered = byPlatform(activePlatform);
      renderCaseCards(homeGrid, expanded ? filtered : filtered.slice(0, previewSize));
      expand.hidden = filtered.length <= previewSize;
      toggle.setAttribute("aria-expanded", String(expanded));
      if (!expand.hidden) toggle.textContent = expanded ? "收起项目 ↑" : "展开其余 " + (filtered.length - previewSize) + " 个项目 ↓";
    }

    toggle.addEventListener("click", () => {
      expanded = !expanded;
      updateHomeGrid();
      const target = expanded ? homeGrid.children[previewSize] : document.getElementById("cases");
      target.scrollIntoView({ block: "start" });
      if (expanded) target.querySelector("button").focus({ preventScroll: true });
    });

    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        activePlatform = btn.getAttribute("data-home-filter") || "all";
        expanded = false;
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
      let list = byPlatform(activePlatform).slice();
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        list = list.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.shortTitle.toLowerCase().includes(q) ||
            c.creator.toLowerCase().includes(q) ||
            (c.category || "").toLowerCase().includes(q) ||
            (c.description || "").toLowerCase().includes(q)
        );
      }
      if (activeSort === "backers-desc") {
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
     5. Kickstarter Backer Source — 2 Large Cards Per Row
     ======================================================================== */
  const proofGrid = document.querySelector("[data-proof-grid]");
  if (proofGrid && backerSources.length) {
    proofGrid.innerHTML = backerSources
      .map((item, idx) => {
        return [
          '<article class="proof-card-lg">',
          '  <div class="proof-card-head">',
          '    <div class="proof-card-id">SeafarAI <span>· Kickstarter ' + escapeHtml(item.label) + "</span></div>",
          '    <div class="proof-card-nums tnum">',
          '      <span class="proof-pledge-num">' + item.pledges + " 笔支持</span>",
          '      <span class="proof-pct-badge">占比 ' + item.percent + "%</span>",
          "    </div>",
          "  </div>",
          '  <button type="button" class="proof-img-btn" data-proof-open="' + idx + '" aria-label="放大查看 Kickstarter Backer Source ' + escapeHtml(item.label) + '">',
          '    <img src="' + escapeHtml(item.image) + '" alt="Kickstarter Backer Source ' + escapeHtml(item.label) + "：" + item.pledges + " 笔支持，占比 " + item.percent + '%" width="580" height="415" decoding="async" />',
          '    <span class="case-media-badge">放大原图 ↗</span>',
          "  </button>",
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

  // Shared contact details on the home, campaign and inquiry pages.
  const contact = document.querySelector("[data-contact-methods]");
  if (contact) {
    const { wechat, email, wechatQr } = data.config;
    contact.innerHTML = [
      '<div class="contact-links">',
      '  <div><span class="contact-label">微信扫码</span>',
      '    <div class="contact-id"><span data-wechat-id></span>',
      '      <button type="button" class="contact-copy" aria-label="复制微信号" aria-live="polite">复制</button>',
      '    </div>',
      '  </div>',
      '  <div><span class="contact-label">邮件咨询</span>',
      '    <a class="contact-mail" data-contact-email></a>',
      '  </div>',
      '</div>',
      '<a class="contact-qr" target="_blank" rel="noopener noreferrer" aria-label="查看微信二维码原图">',
      '  <img width="912" height="1355" alt="微信扫码添加好友" />',
      '</a>'
    ].join("");
    const qr = contact.querySelector(".contact-qr");
    qr.href = wechatQr;
    qr.querySelector("img").src = wechatQr;
    contact.querySelector("[data-wechat-id]").textContent = wechat;
    contact.querySelector(".contact-mail").textContent = email;
    document.querySelectorAll("[data-contact-email]").forEach((link) => {
      link.href = "mailto:" + email;
    });

    const copy = contact.querySelector(".contact-copy");
    let resetCopy;
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(wechat);
        copy.textContent = "已复制";
      } catch (_) {
        const range = document.createRange();
        range.selectNodeContents(contact.querySelector("[data-wechat-id]"));
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copy.textContent = "请手动复制";
      }
      window.clearTimeout(resetCopy);
      resetCopy = window.setTimeout(() => { copy.textContent = "复制"; }, 2200);
    });
  }

  /* ========================================================================
     6. Inquiry Form
     ======================================================================== */
  const inquiryForm = document.querySelector("[data-inquiry-form]");
  if (inquiryForm) {
    const endpoint = data.config.formEndpoint;
    const submitBtn = inquiryForm.querySelector('[type="submit"]');
    const submitLabel = endpoint ? "提交项目" : "生成项目摘要";
    if (!endpoint) {
      inquiryForm.querySelector(".form-hint").textContent = "生成摘要后，请通过微信或邮件发给我。";
    }
    const resultBox = inquiryForm.querySelector("[data-form-result]");
    const summaryPre = resultBox.querySelector("[data-summary-text]");
    const copyBtn = resultBox.querySelector("[data-copy-summary]");
    const fields = Array.from(inquiryForm.querySelectorAll(".field [name]"));
    const choices = new Map();
    for (const field of fields) {
      if (field.options) choices.set(field, Array.from(field.options, (option) => option.value));
    }

    // Keep retries idempotent in this tab, without saving personal details to browser storage.
    const attempts = new Map();
    function newId() {
      if (crypto.randomUUID) return crypto.randomUUID();
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
    }

    async function sendInquiry(payload, id) {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 25000);
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          credentials: "omit",
          redirect: "follow",
          referrerPolicy: "no-referrer",
          signal: controller.signal,
          body: JSON.stringify({ id, ...payload })
        });
        if (!response.ok) return false;
        const receipt = await response.json();
        return receipt?.ok === true && receipt.id === id;
      } catch (_) {
        return false;
      } finally {
        window.clearTimeout(timeout);
      }
    }

    inquiryForm.addEventListener("input", (e) => {
      if (!fields.includes(e.target) || e.target.disabled) return;
      e.target.setCustomValidity("");
      resultBox.classList.remove("is-visible");
      submitBtn.textContent = submitLabel;
      submitBtn.disabled = false;
    });

    inquiryForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (submitBtn.disabled || inquiryForm.elements.website.value) return;

      const payload = { website: "" };
      for (const field of fields) {
        const value = field.value.trim();
        let error = "";
        if (field.required && !value) error = "请填写此项。";
        if (choices.has(field) && !choices.get(field).includes(value)) error = "请选择列表中的选项。";
        if (field.maxLength > 0 && value.length > field.maxLength) error = "内容过长，请精简后再提交。";
        field.setCustomValidity(error);
        payload[field.name] = value;
      }
      if (!inquiryForm.reportValidity()) return;

      resultBox.classList.remove("is-visible");
      let received = false;
      if (endpoint) {
        const key = JSON.stringify(payload);
        if (!attempts.has(key)) attempts.set(key, { id: newId(), received: false });
        const attempt = attempts.get(key);
        submitBtn.disabled = true;
        submitBtn.textContent = "正在提交…";
        fields.forEach((field) => { field.disabled = true; });
        attempt.received = attempt.received || await sendInquiry(payload, attempt.id);
        received = attempt.received;
        fields.forEach((field) => { field.disabled = false; });
        submitBtn.disabled = received;
        submitBtn.textContent = received ? "已提交" : "重新提交";
      }

      resultBox.querySelector("h3").textContent = received
        ? "谢谢，已收到你的项目信息。"
        : endpoint ? "提交遇到问题，填写内容已保留。" : "项目摘要已生成";
      resultBox.querySelector("p").hidden = received;
      resultBox.querySelector("[data-retry-hint]").hidden = !endpoint;
      summaryPre.hidden = received;
      summaryPre.textContent = [
        "【SeafarAI 项目评估信息】",
        "联系人：" + payload.name,
        "联系方式：" + payload.contact,
        "需求类型：" + payload.service,
        "当前阶段：" + payload.stage,
        "上线时间与预算：" + (payload.timeline || "待沟通"),
        "产品简介与资料链接：" + payload.details
      ].join("\n");
      copyBtn.textContent = "复制项目摘要";
      resultBox.classList.add("is-visible");
      resultBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    submitBtn.textContent = submitLabel;
    submitBtn.disabled = false;

    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(summaryPre.textContent);
        copyBtn.textContent = "已复制项目摘要";
        window.setTimeout(() => { copyBtn.textContent = "复制项目摘要"; }, 2200);
      } catch (_) {
        summaryPre.hidden = false;
        copyBtn.textContent = "请手动选中复制";
      }
    });
  }
})();
