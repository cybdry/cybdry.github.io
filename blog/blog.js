// Blog engine: no build step.
// Posts live in blog/posts/<slug>.md and are listed in blog/posts.json.
(function () {
  const BASE = new URL(".", document.currentScript.src); // URL of the blog/ folder

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const fmtDate = (d) =>
    new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  async function loadPosts() {
    const res = await fetch(new URL("posts.json", BASE), { cache: "no-cache" });
    if (!res.ok) throw new Error("posts.json: " + res.status);
    const posts = await res.json();
    return posts.filter((p) => !p.draft).sort((a, b) => b.date.localeCompare(a.date));
  }

  const postUrl = (slug) => new URL("post.html?p=" + encodeURIComponent(slug), BASE).href;

  function card(p) {
    const tags = (p.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("");
    return `
      <article class="post-card">
        <p class="post-meta">${fmtDate(p.date)}${p.readingTime ? ", " + esc(p.readingTime) : ""}</p>
        <h3><a href="${postUrl(p.slug)}">${esc(p.title)}</a></h3>
        <p class="post-summary">${esc(p.summary || "")}</p>
        <div class="post-tags">${tags}</div>
      </article>`;
  }

  async function renderList(el) {
    const limit = parseInt(el.dataset.limit || "0", 10);
    try {
      let posts = await loadPosts();
      if (limit) posts = posts.slice(0, limit);
      el.innerHTML = posts.length ? posts.map(card).join("") : "<p>No posts yet. Add one to blog/posts.json.</p>";
    } catch (e) {
      el.innerHTML = `<p><a href="${BASE.href}">Read the blog</a></p>`;
      console.error(e);
    }
  }

  async function renderPost(el) {
    const slug = new URLSearchParams(location.search).get("p");
    try {
      const posts = await loadPosts();
      const i = posts.findIndex((p) => p.slug === slug);
      if (i < 0) throw new Error("Post not found");
      const p = posts[i];
      const res = await fetch(new URL("posts/" + p.slug + ".md", BASE), { cache: "no-cache" });
      if (!res.ok) throw new Error("Post not found");
      const md = await res.text();

      document.title = p.title + ", Arsène Adjevi";
      const tags = (p.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("");
      const newer = posts[i - 1], older = posts[i + 1];
      el.innerHTML = `
        <header class="post-header">
          <p class="post-meta">${fmtDate(p.date)}${p.readingTime ? ", " + esc(p.readingTime) : ""}</p>
          <h1>${esc(p.title)}</h1>
          <div class="post-tags">${tags}</div>
        </header>
        <div class="post-body">${renderMarkdown(md)}</div>
        <nav class="post-nav">
          <span>${older ? `Older: <a href="${postUrl(older.slug)}">${esc(older.title)}</a>` : ""}</span>
          <span>${newer ? `Newer: <a href="${postUrl(newer.slug)}">${esc(newer.title)}</a>` : ""}</span>
        </nav>`;

      if (window.renderMathInElement) {
        renderMathInElement(el.querySelector(".post-body"), {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false },
          ],
          throwOnError: false,
        });
      }
    } catch (e) {
      el.innerHTML = `<h1>Post not found</h1><p>This link may be out of date. <a href="${BASE.href}">See all posts</a>.</p>`;
      console.error(e);
    }
  }

  function renderMarkdown(md) {
    if (!window.marked) return `<pre>${esc(md)}</pre>`;
    // Keep $...$ math away from the Markdown parser so underscores and backslashes survive.
    const math = [];
    md = md.replace(/\$\$[\s\S]+?\$\$|\$[^\n$]+?\$/g, (m) => {
      math.push(m);
      return `%%MATH${math.length - 1}%%`;
    });
    let html = marked.parse(md);
    return html.replace(/%%MATH(\d+)%%/g, (_, i) => esc(math[i]));
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("#latest-posts, #all-posts").forEach(renderList);
    const post = document.getElementById("post");
    if (post) renderPost(post);
  });
})();
