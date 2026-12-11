# Writing a blog post

1. Create `blog/posts/<slug>.md` in Markdown. Don't add a title: it comes from `posts.json`.
   Math works with `$inline$` and `$$display$$` (KaTeX).
2. Add an entry to `blog/posts.json`:

   ```json
   {
     "slug": "my-new-post",
     "title": "My new post",
     "date": "2026-12-20",
     "readingTime": "5 min read",
     "summary": "One or two sentences shown in the post list.",
     "tags": ["quantum", "notes"],
     "draft": false
   }
   ```

   Set `"draft": true` to keep a post hidden while you work on it.
3. Preview locally with `python3 -m http.server` from the repo root, then open
   http://localhost:8000/blog/ (opening the files directly won't work: the browser blocks `fetch` on `file://`).
4. Commit and push. The newest three posts also appear on the home page.
