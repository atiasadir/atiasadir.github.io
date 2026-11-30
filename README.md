# atiasadir.github.io

Personal website and blog of Adir Atias, built with Jekyll on GitHub Pages.

- `index.html`: blog post list (paginated)
- `_posts/`: published posts (`YYYY-MM-DD-title.md`); `_drafts/`: drafts
- `_projects/`: project case studies; `about.md`, `talks.md`: pages
- `_config.yml`: settings, author links, nav

RSS, SEO tags and sitemap come from GitHub Pages-supported plugins. Highlighted `[...]` markers are placeholders to fill in before publishing.

## Preview locally

```sh
docker run --rm -p 4000:4000 -v "$PWD":/srv/jekyll -w /srv/jekyll ruby:3.3 \
  sh -c 'bundle config set path vendor/bundle && bundle install && bundle exec jekyll serve --host 0.0.0.0 --drafts'
```

Open http://localhost:4000. Drop `--drafts` to see only what will be published.

## Series, tags and sharing

- Series: add `series: Argo CD at scale` and `series_part: 1` to a post's front matter. The post shows the series label, "Part N of M", the list of parts and previous/next links; `/series/` lists every series. Optional `series_total` sets M before all parts exist.
- Tags: `tags: [kubernetes, argo-cd]`; `/tags/` lists posts by tag.
- Sharing: each post ends with LinkedIn, X and copy-link buttons. Open Graph and Twitter cards come from `title`, `description` and `image`.
- Social images: `scripts/social-card.js` renders a 1200x630 card for every post (and the site default) and adds `image:` to posts that have none:

```sh
npm i --no-save playwright@1.49.0
npx playwright@1.49.0 install chromium && node scripts/social-card.js
```

## Publish a post

Move a draft to `_posts/YYYY-MM-DD-slug.md`. A future date schedules it: `future: false` keeps it off the site until that date, and the deploy workflow rebuilds every Monday at 06:00 UTC (and on every push).

## Deploy

`.github/workflows/pages.yml` builds with the official GitHub Pages Jekyll action and deploys on push to `main`, manually, and weekly. Pages source: GitHub Actions.

## Custom domain (later)

Add a `CNAME` file with the domain, configure DNS per GitHub's custom domain docs, update `url` in `_config.yml`, enable Enforce HTTPS.
