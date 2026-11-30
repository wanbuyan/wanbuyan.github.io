(function (root) {
  "use strict";
  const fold = value => String(value || "").toLocaleLowerCase();
  function plain(value) {
    return String(value || "").replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/^```.*$/gm, "").replace(/^#{1,6}\s+/gm, "").replace(/\*\*|`/g, "").replace(/\s+/g, " ").trim();
  }
  function sectionFor(content, terms) {
    let fenced = false, section = 0;
    for (const line of content.split(/\r?\n/)) {
      if (line.startsWith("```")) { fenced = !fenced; continue; }
      if (!fenced && /^#{1,3}\s+/.test(line)) section++;
      if (section && terms.some(term => fold(line).includes(term))) return "section-" + section;
    }
    return "";
  }
  function build(posts, resources) {
    const entries = posts.map(post => ({ kind: "post", title: post.title, summary: post.excerpt, body: plain(post.content), meta: `${post.category} ${post.tags.join(" ")}`, href: "#posts/" + post.id, content: post.content, date: post.date }));
    const paths = new Set();
    for (const file of Array.isArray(resources) ? resources : []) {
      if (!file || typeof file.path !== "string" || paths.has(file.path)) continue;
      const parts = file.path.split("/");
      if (parts.some(p => !p || p === "." || p === ".." || /[\\:\u0000-\u001f]/.test(p))) continue;
      paths.add(file.path);
      const image = file.type === "image" || /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(file.path);
      entries.push({ kind: image ? "image" : "resource", title: file.name || parts.at(-1), summary: String(file.description || ""), body: String(file.description || ""), meta: file.path, href: "资料/" + parts.map(encodeURIComponent).join("/") });
    }
    return entries;
  }
  function snippet(text, terms, length = 132) {
    text = plain(text);
    const matches = terms.map(t => fold(text).indexOf(t)).filter(i => i >= 0);
    const start = Math.max(0, (matches.length ? Math.min(...matches) : 0) - 32);
    return (start ? "…" : "") + text.slice(start, start + length) + (start + length < text.length ? "…" : "");
  }
  function search(entries, query, kind = "all") {
    const terms = [...new Set(fold(query).trim().split(/\s+/).filter(Boolean))].slice(0, 12);
    if (!terms.length) return [];
    const matched = [];
    for (const entry of entries) {
      if (kind !== "all" && entry.kind !== kind) continue;
      const title = fold(entry.title), meta = fold(entry.meta), summary = fold(entry.summary), body = fold(entry.body);
      if (!terms.every(term => `${title} ${meta} ${summary} ${body}`.includes(term))) continue;
      const score = terms.reduce((n, term) => n + (title.includes(term) ? 100 : 0) + (meta.includes(term) ? 30 : 0) + (summary.includes(term) ? 20 : 0) + (body.includes(term) ? 5 : 0), 0);
      const section = entry.kind === "post" && !terms.every(term => title.includes(term) || meta.includes(term)) ? sectionFor(entry.content, terms) : "";
      matched.push({ ...entry, href: entry.href + (section ? "/" + section : ""), score, snippet: snippet(entry.kind === "post" ? entry.body : entry.summary || entry.meta, terms) });
    }
    return matched.sort((a, b) => b.score - a.score || (b.date || "").localeCompare(a.date || "") || a.title.localeCompare(b.title, "zh-CN"));
  }
  root.BlogSearch = { build, search, plain, snippet, sectionFor };
})(typeof window === "object" ? window : globalThis);
