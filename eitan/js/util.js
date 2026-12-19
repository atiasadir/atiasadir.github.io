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
  function yesterdayISO() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { const t = b; b = a % b; a = t; }
    return a || 1;
  }
  function frac(n, d) {
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d);
    return (n / g) + "/" + (d / g);
  }
  root.EitanUtil = { rand, pick, shuffle, esc, uniq, choiceOpts, formatTime, todayISO, yesterdayISO, gcd, frac };
})(typeof window !== "undefined" ? window : globalThis);
