"use strict";
(() => {
  const by = id => document.getElementById(id), dialog = by("site-search-dialog"), input = by("site-search-input"), results = by("site-search-results");
  const labels = { post: "帖子", resource: "资料", image: "图片" };
  let index, kind = "all", limit = 12, timer, composing = false;
  function highlight(text, query) {
    const fragment = document.createDocumentFragment(), terms = [...new Set(query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean))];
    const lowered = text.toLocaleLowerCase(); let offset = 0;
    while (offset < text.length) {
      let match = -1, length = 0;
      for (const term of terms) { const at = lowered.indexOf(term, offset); if (at >= 0 && (match < 0 || at < match || (at === match && term.length > length))) { match = at; length = term.length; } }
      if (match < 0) { fragment.append(document.createTextNode(text.slice(offset))); break; }
      fragment.append(document.createTextNode(text.slice(offset, match)));
      const mark = document.createElement("mark"); mark.textContent = text.slice(match, match + length); fragment.append(mark); offset = match + length;
    }
    return fragment;
  }
  function render() {
    clearTimeout(timer); results.replaceChildren(); by("site-search-more").hidden = true;
    const query = input.value.trim();
    if (!query) {
      by("site-search-status").textContent = "输入关键词搜索";
      const suggestions = document.createElement("div"); suggestions.className = "search-suggestions";
      for (const text of ["DC-2", "提权", "武松", "字典"]) { const button = document.createElement("button"); button.type = "button"; button.textContent = text; button.addEventListener("click", () => { input.value = text; input.focus(); limit = 12; render(); }); suggestions.append(button); }
      results.append(suggestions); return;
    }
    index ??= BlogSearch.build(BlogPosts.normalize(window.BLOG_POSTS), window.BLOG_RESOURCES);
    const matched = BlogSearch.search(index, query, kind);
    by("site-search-status").textContent = matched.length ? `找到 ${matched.length} 项，显示 ${Math.min(limit, matched.length)} 项` : "没有找到匹配内容，请调整关键词或搜索范围。";
    for (const entry of matched.slice(0, limit)) {
      const a = document.createElement("a"); a.className = "site-search-result"; a.href = entry.href;
      if (entry.kind !== "post") { a.target = "_blank"; a.rel = "noopener noreferrer"; }
      const meta = document.createElement("span"); meta.className = "search-result-meta"; meta.textContent = labels[entry.kind] + (entry.date ? " · " + entry.date : "");
      const heading = document.createElement("h3"); heading.append(highlight(entry.title, query));
      const snippet = document.createElement("p"); snippet.append(highlight(entry.snippet, query));
      a.append(meta, heading, snippet); results.append(a);
    }
    by("site-search-more").hidden = matched.length <= limit;
  }
  function open() { if (by("post-image-dialog").open) by("post-image-dialog").close(); if (!dialog.open) dialog.showModal(); render(); input.focus(); input.select(); }
  by("open-site-search").addEventListener("click", open);
  by("close-site-search").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => clearTimeout(timer));
  dialog.addEventListener("keydown", e => { if (e.key === "Escape" && !e.isComposing) { e.preventDefault(); dialog.close(); } });
  dialog.addEventListener("click", e => { if (e.target === dialog) { const r = dialog.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close(); } });
  results.addEventListener("click", e => { if (e.target.closest("a")) dialog.close(); });
  input.addEventListener("compositionstart", () => { composing = true; clearTimeout(timer); });
  input.addEventListener("compositionend", () => { composing = false; limit = 12; render(); });
  input.addEventListener("input", () => { limit = 12; clearTimeout(timer); if (!composing) timer = setTimeout(render, 100); });
  input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); render(); results.querySelector("a")?.click(); } });
  document.querySelectorAll("[data-search-kind]").forEach(button => button.addEventListener("click", () => {
    kind = button.dataset.searchKind; limit = 12;
    document.querySelectorAll("[data-search-kind]").forEach(b => b.setAttribute("aria-pressed", String(b === button))); render();
  }));
  by("site-search-more").addEventListener("click", () => { limit += 12; render(); });
  addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !e.altKey && !e.isComposing) { e.preventDefault(); open(); } });
  if (location.hash === "#home?search=1") open();
  if (/Mac|iPhone|iPad/.test(navigator.platform)) by("open-site-search").querySelector("kbd").textContent = "⌘ K";
})();
