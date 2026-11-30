// Renders 1200x630 social cards: the site default and one per post in _posts/ and _drafts/.
// A post without an `image:` gets one pointing at its card. Run from the site root:
//   npm i --no-save playwright@1.49.0
//   npx playwright@1.49.0 install chromium && node scripts/social-card.js
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const host = (fs.readFileSync('_config.yml', 'utf8').match(/^url:\s*"?https?:\/\/([^"\s]+)/m) || [])[1] || '';

function frontMatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---/);
  const data = {};
  if (!m) return data;
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) data[kv[1]] = kv[2].trim().replace(/^["']|["']$/g, '');
  }
  return data;
}

function card({ title, description, label }) {
  const size = title.length > 70 ? 52 : title.length > 45 ? 60 : 68;
  return `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;800&display=swap">
<style>
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;font-family:Inter,"DejaVu Sans",Arial,sans-serif;color:#f4f4f5;background:#0c0c0e;position:relative;overflow:hidden}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:48px 48px}
.glow{position:absolute;top:-260px;right:-220px;width:820px;height:820px;background:radial-gradient(circle,rgba(20,184,166,.32),transparent 65%)}
.wrap{position:relative;height:100%;padding:60px 72px 64px;display:flex;flex-direction:column}
.top{display:flex;align-items:center;gap:16px;font-size:26px;font-weight:600}
.mark{width:52px;height:52px;border-radius:14px;background:linear-gradient(135deg,#0f766e,#14b8a6);display:grid;place-items:center;font-weight:800;font-size:20px;color:#fff}
.main{margin:auto 0}
.label{font-size:22px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#2dd4bf}
h1{margin-top:16px;font-size:${size}px;line-height:1.1;font-weight:800;letter-spacing:-.03em;max-width:1010px}
p{margin-top:22px;font-size:28px;line-height:1.4;color:#a1a1aa;max-width:960px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.bottom{font-size:22px;color:#a1a1aa}
.bar{position:absolute;left:0;right:0;bottom:0;height:8px;background:linear-gradient(90deg,#0f766e,#2dd4bf)}
</style></head><body><div class="grid"></div><div class="glow"></div>
<div class="wrap"><div class="top"><div class="mark">AA</div>Adir Atias</div>
<div class="main"><div class="label">${esc(label)}</div><h1>${esc(title)}</h1>${description ? `<p>${esc(description)}</p>` : ''}</div>
<div class="bottom">${esc(host)}</div></div><div class="bar"></div></body></html>`;
}

(async () => {
  const outDir = 'assets/images/social';
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const render = async (data, out) => {
    await page.setContent(card(data), { waitUntil: 'networkidle', timeout: 15000 }).catch(() => {});
    await page.screenshot({ path: out });
    console.log('wrote', out);
  };

  await render({ title: 'Kubernetes, autoscaling and cloud infrastructure', description: 'Projects, deep dives and lessons learned.', label: 'Blog' }, 'assets/images/social-default.png');

  const files = ['_posts', '_drafts'].flatMap((d) => (fs.existsSync(d) ? fs.readdirSync(d).filter((f) => /\.(md|markdown|html)$/.test(f)).map((f) => path.join(d, f)) : []));
  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8');
    const data = frontMatter(src);
    if (!data.title) continue;
    if (data.image && !data.image.startsWith('/assets/images/social/')) { console.log('keeps its own image:', file); continue; }
    const slug = path.basename(file).replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.\w+$/, '');
    const label = data.series ? `${data.series}${data.series_part ? ` \u00b7 Part ${data.series_part}` : ''}` : 'Blog';
    await render({ title: data.title, description: data.description, label }, path.join(outDir, `${slug}.png`));
    if (!data.image) {
      fs.writeFileSync(file, src.replace(/^---\n([\s\S]*?)\n---/, (m, body) => `---\n${body}\nimage: /assets/images/social/${slug}.png\n---`));
    }
  }
  await browser.close();
})();
