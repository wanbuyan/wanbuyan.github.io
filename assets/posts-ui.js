"use strict";
(() => {
  const posts = BlogPosts.normalize(window.BLOG_POSTS);
  const by = id => document.getElementById(id);
  const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text != null) node.textContent = text; return node; };
  const search = by("post-search"), category = by("post-category"), year = by("post-year");
  const content = by("post-content"), reader = by("post-reader"), toc = by("post-toc-list");
  let state = { q: "", category: "", year: "", tag: "", view: "list" }, listHref = "#posts";
  let activePost = null, headings = [], tocLinks = [], imageButtons = [], imageIndex = 0, progressFrame = 0;
  function browseHref(values) {
    const params = new URLSearchParams();
    for (const key of ["q", "category", "year", "tag", "view"]) if (values[key] && !(key === "view" && values[key] === "list")) params.set(key, values[key]);
    return "#posts" + (params.size ? "?" + params : "");
  }
  function tags(post) {
    const row = el("div", "post-tags");
    for (const name of post.tags) { const a = el("a", "post-tag", name); a.href = browseHref({ tag: name }); a.setAttribute("aria-label", "查看标签：" + name); row.append(a); }
    return row;
  }
  function card(post, compact = false) {
    const article = el("article", "post-card"), meta = el("div", "post-meta");
    const time = el("time", "", post.date); time.dateTime = post.date;
    const cat = el("a", "post-category-link", post.category); cat.href = browseHref({ category: post.category }); meta.append(time, cat);
    const heading = el(compact ? "h3" : "h2"), link = el("a", "", post.title); link.href = "#posts/" + post.id; heading.append(link);
    const excerpt = el("p", "", post.excerpt), read = el("a", "text-link", "阅读全文 →"); read.href = link.href; read.setAttribute("aria-label", "阅读全文：" + post.title);
    article.append(meta, heading, excerpt); if (!compact && post.tags.length) article.append(tags(post)); article.append(read); return article;
  }
  const home = by("home-post-list"); home.replaceChildren(...posts.slice(0, 3).map(p => card(p, true))); if (!posts.length) home.textContent = "暂无帖子";
  for (const name of [...new Set(posts.map(p => p.category))]) category.add(new Option(`${name}（${posts.filter(p => p.category === name).length}）`, name));
  for (const name of [...new Set(posts.map(p => p.date.slice(0, 4)))]) year.add(new Option(`${name} 年`, name));
  const tagCounts = new Map(); posts.forEach(p => p.tags.forEach(tag => tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1)));
  for (const [name, count] of [["", posts.length], ...[...tagCounts].sort((a, b) => b[1] - a[1])]) {
    const button = el("button", "", name ? `${name} ${count}` : "全部标签"); button.type = "button"; button.dataset.postTag = name;
    button.addEventListener("click", () => updateFilters({ tag: name })); by("post-tag-filters").append(button);
  }
  function renderList() {
    const matched = BlogPosts.filter(posts, state);
    const archive = by("post-archive"), list = by("post-list");
    list.hidden = state.view === "archive"; archive.hidden = state.view !== "archive";
    list.replaceChildren(...(list.hidden ? [] : matched.map(p => card(p)))); archive.replaceChildren();
    if (!archive.hidden) {
      const groups = new Map();
      matched.forEach(post => { const key = post.date.slice(0, 7); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(post); });
      for (const [month, items] of groups) {
        const section = el("section", "archive-month"), heading = el("h2", "", `${month.slice(0, 4)} 年 ${Number(month.slice(5))} 月`);
        heading.append(el("span", "", `${items.length} 篇`)); section.append(heading);
        const ul = el("ul");
        for (const post of items) {
          const li = el("li"), time = el("time", "", post.date.slice(5).replace("-", "/")); time.dateTime = post.date;
          const a = el("a", "", post.title); a.href = "#posts/" + post.id;
          li.append(time, a, el("span", "archive-category", post.category)); ul.append(li);
        }
        section.append(ul); archive.append(section);
      }
    }
    by("post-count").textContent = `${matched.length} 篇帖子 / 共 ${posts.length} 篇`;
    by("post-empty").hidden = Boolean(matched.length);
    by("clear-post-filters").hidden = ![state.q, state.category, state.year, state.tag].some(Boolean);
    document.querySelectorAll("[data-post-tag]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.postTag === state.tag)));
    document.querySelectorAll("[data-post-view]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.postView === state.view)));
  }
  function updateFilters(values) {
    Object.assign(state, values); listHref = browseHref(state);
    history.replaceState(null, "", listHref); renderList();
  }
  search.addEventListener("input", () => updateFilters({ q: search.value }));
  category.addEventListener("change", () => updateFilters({ category: category.value })); year.addEventListener("change", () => updateFilters({ year: year.value }));
  document.querySelectorAll("[data-post-view]").forEach(b => b.addEventListener("click", () => updateFilters({ view: b.dataset.postView })));
  by("clear-post-filters").addEventListener("click", () => { search.value = category.value = year.value = ""; updateFilters({ q: "", category: "", year: "", tag: "" }); });

  async function copyText(text) {
    try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; } } catch {}
    const area = el("textarea"); area.value = text; area.className = "clipboard-fallback"; document.body.append(area); area.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch {} area.remove(); return ok;
  }
  function enhanceCode() {
    for (const pre of content.querySelectorAll("pre")) {
      const block = el("div", "code-block"), toolbar = el("div", "code-toolbar"), copy = el("button", "quiet-button", "复制代码"); copy.type = "button";
      const label = el("span", "", pre.dataset.language || "代码");
      copy.setAttribute("aria-live", "polite");
      copy.addEventListener("click", async () => {
        const ok = await copyText(pre.textContent); copy.textContent = ok ? "已复制" : "请手动选择复制";
        if (!ok) { const range = document.createRange(); range.selectNodeContents(pre); const selection = getSelection(); selection.removeAllRanges(); selection.addRange(range); }
        copy.focus({ preventScroll: true }); setTimeout(() => { if (copy.isConnected) copy.textContent = "复制代码"; }, 2200);
      });
      toolbar.append(label, copy); pre.before(block); block.append(toolbar, pre);
    }
  }
  function buildToc(post) {
    headings = [...content.querySelectorAll("h2,h3,h4")]; tocLinks = []; toc.replaceChildren();
    headings.forEach((heading, index) => {
      heading.id = "section-" + (index + 1); heading.tabIndex = -1;
      const title = heading.textContent, href = `#posts/${post.id}/${heading.id}`;
      const link = el("a", "toc-level-" + heading.tagName.slice(1), title); link.href = href;
      link.addEventListener("click", () => { if (innerWidth < 1000) by("post-toc-details").open = false; if (location.hash === href) scrollSection(heading.id); });
      toc.append(link); tocLinks.push(link);
      const permalink = el("a", "heading-permalink", "#"); permalink.href = href; permalink.setAttribute("aria-label", "章节链接：" + title); heading.append(permalink);
    });
    by("post-toc").hidden = !headings.length; by("post-toc-details").open = innerWidth >= 1000; reader.classList.toggle("has-toc", Boolean(headings.length));
  }
  function scrollSection(section) {
    requestAnimationFrame(() => {
      if (BlogPosts.parseRoute(location.hash).id !== activePost?.id) return;
      const target = headings.find(h => h.id === section);
      if (target) { target.scrollIntoView({ block: "start", behavior: "instant" }); target.focus({ preventScroll: true }); }
      updateReading();
    });
  }
  function updateReading() {
    progressFrame = 0;
    const route = BlogPosts.parseRoute(location.hash);
    if (!activePost || route.page !== "posts" || route.id !== activePost.id || reader.hidden) return;
    const rect = content.getBoundingClientRect(), top = rect.top + scrollY;
    const range = Math.max(1, content.offsetHeight - innerHeight + 88);
    const percent = Math.round(Math.max(0, Math.min(1, (scrollY + 64 - top) / range)) * 100);
    by("reading-percent").textContent = `阅读进度 ${percent}%`; by("reading-progress").style.transform = `scaleX(${percent / 100})`;
    let selected = 0; headings.forEach((h, i) => { if (h.getBoundingClientRect().top <= 120) selected = i; });
    tocLinks.forEach((a, i) => { if (i === selected) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current"); });
  }
  function scheduleProgress() { if (!progressFrame) progressFrame = requestAnimationFrame(updateReading); }
  addEventListener("scroll", scheduleProgress, { passive: true }); addEventListener("resize", scheduleProgress);
  if (typeof ResizeObserver === "function") new ResizeObserver(scheduleProgress).observe(content);
  by("post-to-top").addEventListener("click", () => {
    history.replaceState(null, "", "#posts/" + activePost.id);
    reader.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  });
  function adjacent(post) {
    const nav = by("post-pagination"); nav.replaceChildren();
    const index = posts.indexOf(post);
    for (const [label, other] of [["上一篇", posts[index + 1]], ["下一篇", posts[index - 1]]]) {
      if (!other) continue;
      const a = el("a", label === "下一篇" ? "next-post" : "previous-post"); a.href = "#posts/" + other.id;
      a.append(el("span", "", label), el("strong", "", other.title)); nav.append(a);
    }
  }
  const imageDialog = by("post-image-dialog"), imageStage = by("post-image-stage"), zoom = by("post-image-zoom");
  function showImage(index) {
    imageIndex = index;
    const img = imageButtons[index]?.querySelector("img"); if (!img) return;
    by("post-image-large").src = img.src; by("post-image-large").alt = img.alt;
    by("post-image-caption").textContent = img.alt || "文章配图"; by("post-image-number").textContent = `${index + 1} / ${imageButtons.length}`;
    by("post-image-original").href = img.src;
    by("post-image-previous").disabled = index === 0; by("post-image-next").disabled = index === imageButtons.length - 1;
    imageStage.classList.remove("is-zoomed"); zoom.textContent = "放大"; zoom.setAttribute("aria-pressed", "false"); imageStage.scrollTop = imageStage.scrollLeft = 0;
  }
  function enhanceImages() {
    imageButtons = [];
    for (const img of content.querySelectorAll("img")) {
      const button = el("button", "post-image-trigger"); button.type = "button"; button.setAttribute("aria-label", "放大图片：" + (img.alt || "文章配图"));
      const index = imageButtons.length; img.before(button); button.append(img); imageButtons.push(button);
      button.addEventListener("click", () => { showImage(index); imageDialog.showModal(); });
    }
  }
  by("close-post-image").addEventListener("click", () => imageDialog.close());
  by("post-image-previous").addEventListener("click", () => { if (imageIndex > 0) showImage(imageIndex - 1); });
  by("post-image-next").addEventListener("click", () => { if (imageIndex < imageButtons.length - 1) showImage(imageIndex + 1); });
  zoom.addEventListener("click", () => { const on = imageStage.classList.toggle("is-zoomed"); zoom.textContent = on ? "适应窗口" : "放大"; zoom.setAttribute("aria-pressed", String(on)); });
  imageDialog.addEventListener("keydown", e => { if (e.key === "ArrowLeft" && imageIndex > 0) { e.preventDefault(); showImage(imageIndex - 1); } if (e.key === "ArrowRight" && imageIndex < imageButtons.length - 1) { e.preventDefault(); showImage(imageIndex + 1); } });
  imageDialog.addEventListener("click", e => { if (e.target === imageDialog) { const r = imageDialog.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) imageDialog.close(); } });
  const pauseVideos = () => content.querySelectorAll("video").forEach(video => video.pause());
  window.addEventListener("hashchange", () => { const route = BlogPosts.parseRoute(location.hash); if (route.page !== "posts" || route.id !== activePost?.id) pauseVideos(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pauseVideos(); });
  window.addEventListener("pagehide", pauseVideos);
  window.renderBlogPosts = (id, section, params = new URLSearchParams()) => {
    if (id !== activePost?.id) pauseVideos();
    by("posts-browse").hidden = Boolean(id); reader.hidden = !id;
    if (!id) {
      activePost = null;
      state = { q: params.get("q") || "", category: params.get("category") || "", year: params.get("year") || "", tag: params.get("tag") || "", view: params.get("view") === "archive" ? "archive" : "list" };
      search.value = state.q; category.value = state.category; year.value = state.year; state.category = category.value; state.year = year.value; listHref = browseHref(state); renderList(); return;
    }
    if (activePost?.id === id) { document.title = activePost.title + " | 万不言的博客"; if (section) scrollSection(section); return; }
    const post = posts.find(p => p.id === id); activePost = post || null;
    by("post-title").textContent = post?.title ?? "帖子不存在";
    by("post-date").textContent = post ? post.date + " · " + post.category : "该帖子可能已移除，或链接有误。";
    content.replaceChildren(); toc.replaceChildren(); headings = []; tocLinks = []; by("post-reader-tags").replaceChildren(); by("post-pagination").replaceChildren(); by("post-toc").hidden = true; by("reading-tools").hidden = !post; reader.classList.remove("has-toc");
    document.querySelectorAll(".post-back").forEach(a => { a.href = listHref; });
    if (!post) return;
    BlogPosts.render(post.content, content); by("post-reader-tags").replaceChildren(...tags(post).childNodes);
    buildToc(post); enhanceCode(); enhanceImages(); adjacent(post);
    document.title = post.title + " | 万不言的博客";
    if (section) scrollSection(section); else scheduleProgress();
  };
})();
