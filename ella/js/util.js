(function (root) {
  "use strict";
  const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = (arr) => arr[rand(0, arr.length - 1)];
  const shuffle = (arr) => {
    const b = [...arr];
    for (let i = b.length - 1; i > 0; i--) {
      const j = rand(0, i);
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
  const uniq = (arr) => [...new Set(arr)];
  function choiceOpts(correct, distractors) {
    const opts = uniq([String(correct), ...distractors.map(String)]);
    let bump = 1;
    while (opts.length < 4) {
      const candidate = Number.isFinite(Number(correct))
        ? String(Number(correct) + bump)
        : String(correct) + " " + bump;
      if (!opts.includes(candidate) && candidate !== String(correct)) opts.push(candidate);
      bump += 1;
    }
    return shuffle(opts.slice(0, 4));
  }
  function pad(n) { return String(n).padStart(2, "0"); }
  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    return pad(Math.floor(s / 60)) + ":" + pad(s % 60);
  }
  function todayISO() {
    const d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function daysUntil(iso) {
    const t = new Date(iso + "T00:00:00");
    const n = new Date();
    const a = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate());
    const b = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
    return Math.round((a - b) / 86400000);
  }
  root.EllaUtil = { rand, pick, shuffle, esc, uniq, choiceOpts, formatTime, todayISO, daysUntil };
})(typeof window !== "undefined" ? window : globalThis);
