(function (root) {
  "use strict";
  let uid = 0;
  const nextId = (p) => p + (++uid);

  const COLORS = {
    gold: "#f0c14b",
    turf: "#1f8a4c",
    turfDark: "#146338",
    ocean: "#1270a0",
    deep: "#0b4f78",
    foam: "#d7f3ff",
    ink: "#123028",
    paper: "#f4fbf6",
    coral: "#e85d4c",
    sand: "#f3e2b3"
  };

  function svg(w, h, inner, label) {
    return '<svg class="fig" viewBox="0 0 ' + w + " " + h + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + (label || "איור") + '">' + inner + "</svg>";
  }

  function text(x, y, value, size, fill) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" dominant-baseline="middle" font-family="Heebo, Arial, sans-serif" font-size="' + (size || 20) + '" font-weight="800" fill="' + (fill || COLORS.ink) + '">' + value + "</text>";
  }

  function fractionBar(num, den, opt) {
    const o = opt || {};
    const w = 320, h = 78;
    const x0 = 16, y0 = 18, bw = 288, bh = 42;
    const gap = 3;
    const cell = (bw - gap * (den - 1)) / den;
    let inner = '<rect x="8" y="8" width="304" height="62" rx="14" fill="#e8f6ee" stroke="#1f8a4c" stroke-width="2"/>';
    for (let i = 0; i < den; i++) {
      const x = x0 + i * (cell + gap);
      const fill = i < num ? (o.fill || COLORS.turf) : "#ffffff";
      inner += '<rect x="' + x.toFixed(1) + '" y="' + y0 + '" width="' + cell.toFixed(1) + '" height="' + bh + '" rx="6" fill="' + fill + '" stroke="#146338" stroke-width="2"/>';
    }
    if (o.caption) inner += text(160, 68, o.caption, 14, "#146338");
    return svg(w, h, inner, "פס שברים " + num + "/" + den);
  }

  function pizza(num, den, opt) {
    const o = opt || {};
    const cx = 110, cy = 110, r = 88;
    let inner = '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 8) + '" fill="#f3e2b3" stroke="#c9a24a" stroke-width="4"/>';
    inner += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#fff6d8" stroke="#8a5a12" stroke-width="3"/>';
    for (let i = 0; i < den; i++) {
      const a0 = (Math.PI * 2 * i) / den - Math.PI / 2;
      const a1 = (Math.PI * 2 * (i + 1)) / den - Math.PI / 2;
      const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
      const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      const large = (a1 - a0) > Math.PI ? 1 : 0;
      const fill = i < num ? (o.fill || "#e85d4c") : "#fff6d8";
      inner += '<path d="M' + cx + " " + cy + " L" + x0.toFixed(1) + " " + y0.toFixed(1) + " A" + r + " " + r + " 0 " + large + " 1 " + x1.toFixed(1) + " " + y1.toFixed(1) + ' Z" fill="' + fill + '" stroke="#8a5a12" stroke-width="2"/>';
    }
    inner += '<circle cx="' + cx + '" cy="' + cy + '" r="10" fill="#f0c14b" stroke="#8a5a12" stroke-width="2"/>';
    return svg(220, 220, inner, "עיגול מחולק ל־" + den + " חלקים");
  }

  function pitchFraction(num, den) {
    const w = 320, h = 190;
    let inner = '<rect x="10" y="10" width="300" height="170" rx="12" fill="#1f8a4c" stroke="#f0c14b" stroke-width="4"/>';
    inner += '<rect x="22" y="22" width="276" height="146" fill="none" stroke="#e8ffe8" stroke-width="2"/>';
    inner += '<line x1="160" y1="22" x2="160" y2="168" stroke="#e8ffe8" stroke-width="2"/>';
    inner += '<circle cx="160" cy="95" r="22" fill="none" stroke="#e8ffe8" stroke-width="2"/>';
    inner += '<rect x="22" y="62" width="28" height="66" fill="none" stroke="#e8ffe8" stroke-width="2"/>';
    inner += '<rect x="270" y="62" width="28" height="66" fill="none" stroke="#e8ffe8" stroke-width="2"/>';
    const cols = den === 4 ? 2 : den;
    const rows = den === 4 ? 2 : 1;
    const pw = 276 / cols, ph = 146 / rows;
    for (let i = 0; i < den; i++) {
      const c = i % cols, r = Math.floor(i / cols);
      if (i < num) {
        inner += '<rect x="' + (22 + c * pw) + '" y="' + (22 + r * ph) + '" width="' + pw + '" height="' + ph + '" fill="#f0c14b55"/>';
      }
    }
    inner += text(160, 178, num + "/" + den + " מהמגרש", 14, "#e8ffe8");
    return svg(w, h, inner, "מגרש כדורגל מחולק");
  }

  function fishCatch(caught, total) {
    const cols = Math.min(total, 8);
    const rows = Math.ceil(total / cols);
    const w = 36 + cols * 36, h = 28 + rows * 40;
    let inner = '<rect x="4" y="4" width="' + (w - 8) + '" height="' + (h - 8) + '" rx="12" fill="#d7f3ff" stroke="#1270a0" stroke-width="2"/>';
    for (let i = 0; i < total; i++) {
      const c = i % cols, r = Math.floor(i / cols);
      const x = 22 + c * 36, y = 24 + r * 40;
      const fill = i < caught ? "#f0c14b" : "#8fb9cc";
      inner += '<ellipse cx="' + x + '" cy="' + y + '" rx="14" ry="8" fill="' + fill + '" stroke="#0b4f78" stroke-width="1.5"/>';
      inner += '<polygon points="' + (x + 12) + "," + y + " " + (x + 20) + "," + (y - 6) + " " + (x + 20) + "," + (y + 6) + '" fill="' + fill + '" stroke="#0b4f78" stroke-width="1.5"/>';
      inner += '<circle cx="' + (x - 6) + '" cy="' + (y - 1) + '" r="1.6" fill="#123028"/>';
    }
    return svg(w, h, inner, "שלל דיג: " + caught + " מתוך " + total);
  }

  function hundredGrid(filled) {
    const size = 18, gap = 2, origin = 16;
    const w = origin * 2 + 10 * size + 9 * gap;
    const h = w;
    let inner = '<rect x="4" y="4" width="' + (w - 8) + '" height="' + (h - 8) + '" rx="12" fill="#eef8ff" stroke="#1270a0" stroke-width="2"/>';
    for (let i = 0; i < 100; i++) {
      const c = i % 10, r = Math.floor(i / 10);
      const x = origin + c * (size + gap);
      const y = origin + r * (size + gap);
      inner += '<rect x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '" rx="3" fill="' + (i < filled ? "#1f8a4c" : "#ffffff") + '" stroke="#8fb9cc" stroke-width="1"/>';
    }
    return svg(w, h, inner, "לוח מאה עם " + filled + " משבצות צבועות");
  }

  function gauge(percent) {
    const p = Math.max(0, Math.min(100, percent));
    const cx = 120, cy = 118, r = 86;
    const start = Math.PI, end = Math.PI + Math.PI * (p / 100);
    const x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start);
    const x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end);
    const large = p > 50 ? 1 : 0;
    let inner = '<path d="M' + (cx - r) + " " + cy + " A" + r + " " + r + " 0 0 1 " + (cx + r) + " " + cy + '" fill="none" stroke="#d7e8df" stroke-width="18" stroke-linecap="round"/>';
    if (p > 0) {
      inner += '<path d="M' + x1.toFixed(1) + " " + y1.toFixed(1) + " A" + r + " " + r + " 0 " + large + " 1 " + x2.toFixed(1) + " " + y2.toFixed(1) + '" fill="none" stroke="#1f8a4c" stroke-width="18" stroke-linecap="round"/>';
    }
    inner += text(cx, cy - 8, p + "%", 28, "#146338");
    inner += text(cx, cy + 22, "מד דיוק", 14, "#0b4f78");
    return svg(240, 150, inner, "מד של " + percent + " אחוז");
  }

  function balance(left, right, tilt) {
    const t = tilt || 0;
    let inner = '<rect x="108" y="150" width="24" height="18" rx="4" fill="#8a5a12"/>';
    inner += '<rect x="116" y="70" width="8" height="84" fill="#c9a24a"/>';
    inner += '<g transform="rotate(' + t + ' 120 70)">';
    inner += '<rect x="28" y="66" width="184" height="8" rx="4" fill="#f0c14b"/>';
    inner += '<line x1="48" y1="74" x2="48" y2="108" stroke="#8a5a12" stroke-width="3"/>';
    inner += '<line x1="192" y1="74" x2="192" y2="108" stroke="#8a5a12" stroke-width="3"/>';
    inner += '<ellipse cx="48" cy="118" rx="34" ry="12" fill="#d7f3ff" stroke="#0b4f78" stroke-width="2"/>';
    inner += '<ellipse cx="192" cy="118" rx="34" ry="12" fill="#e8f6ee" stroke="#146338" stroke-width="2"/>';
    inner += text(48, 118, left, 14);
    inner += text(192, 118, right, 14);
    inner += "</g>";
    return svg(240, 180, inner, "מאזניים");
  }

  function bars(labels, values, opt) {
    const o = opt || {};
    const max = Math.max.apply(null, values.concat([1]));
    const w = 320, h = 190;
    const base = 150, left = 36, gap = 16;
    const bw = (w - left - 20 - gap * (values.length - 1)) / values.length;
    let inner = '<rect x="6" y="6" width="308" height="178" rx="12" fill="#f4fbf6" stroke="#1f8a4c" stroke-width="2"/>';
    inner += '<line x1="28" y1="20" x2="28" y2="' + base + '" stroke="#146338" stroke-width="2"/>';
    inner += '<line x1="28" y1="' + base + '" x2="304" y2="' + base + '" stroke="#146338" stroke-width="2"/>';
    values.forEach((v, i) => {
      const bh = (v / max) * 110;
      const x = left + i * (bw + gap);
      const y = base - bh;
      inner += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="6" fill="' + (o.colors ? o.colors[i] : COLORS.ocean) + '"/>';
      inner += text(x + bw / 2, y - 10, String(v), 13);
      inner += text(x + bw / 2, base + 16, labels[i], 12);
    });
    return svg(w, h, inner, o.label || "גרף עמודות");
  }

  function rectPitch(len, wid) {
    const w = 300, h = 180;
    let inner = '<rect x="30" y="28" width="240" height="110" rx="8" fill="#1f8a4c" stroke="#f0c14b" stroke-width="4"/>';
    inner += text(150, 18, len + " מ׳", 16, "#146338");
    inner += text(18, 83, wid + " מ׳", 16, "#146338");
    inner += text(150, 160, "מגרש אימונים", 14, "#0b4f78");
    return svg(w, h, inner, "מלבן מגרש " + len + " על " + wid);
  }

  function lakeRect(len, wid) {
    const w = 300, h = 180;
    let inner = '<ellipse cx="150" cy="88" rx="120" ry="58" fill="#1270a0" stroke="#0b4f78" stroke-width="4"/>';
    inner += '<ellipse cx="150" cy="88" rx="96" ry="42" fill="#4aa3c7"/>';
    inner += text(150, 18, "אורך " + len + " מ׳", 15, "#0b4f78");
    inner += text(150, 162, "רוחב " + wid + " מ׳", 15, "#0b4f78");
    return svg(w, h, inner, "אגם מלבני בקירוב");
  }

  function fishAnatomy() {
    let inner = '<ellipse cx="150" cy="100" rx="92" ry="42" fill="#4aa3c7" stroke="#0b4f78" stroke-width="3"/>';
    inner += '<polygon points="242,100 286,72 286,128" fill="#1270a0" stroke="#0b4f78" stroke-width="3"/>';
    inner += '<polygon points="150,58 168,28 186,58" fill="#1f8a4c" stroke="#0b4f78" stroke-width="2"/>';
    inner += '<polygon points="128,142 150,168 172,142" fill="#1f8a4c" stroke="#0b4f78" stroke-width="2"/>';
    inner += '<path d="M92 78 Q108 100 92 122" fill="none" stroke="#e85d4c" stroke-width="4"/>';
    inner += '<ellipse cx="168" cy="100" rx="22" ry="14" fill="#d7f3ff" stroke="#0b4f78" stroke-width="2"/>';
    inner += '<circle cx="78" cy="92" r="6" fill="#123028"/>';
    inner += text(78, 70, "עין", 12);
    inner += text(100, 148, "זימים", 12, "#e85d4c");
    inner += text(168, 100, "שלפוחית", 11);
    inner += text(168, 22, "סנפיר גב", 12);
    inner += text(268, 148, "זנב", 12);
    return svg(310, 180, inner, "מבנה גוף של דג");
  }

  function waterCycle() {
    let inner = '<rect x="8" y="8" width="304" height="164" rx="14" fill="#eaf6ff" stroke="#1270a0" stroke-width="2"/>';
    inner += '<circle cx="56" cy="46" r="22" fill="#f0c14b"/>';
    inner += '<ellipse cx="150" cy="48" rx="46" ry="20" fill="#ffffff" stroke="#8fb9cc" stroke-width="2"/>';
    inner += '<path d="M40 130 Q90 110 140 130 T250 128 L250 156 L40 156 Z" fill="#1270a0"/>';
    inner += '<path d="M70 118 L70 78" stroke="#1f8a4c" stroke-width="3" marker-end="url(#arr)"/>';
    inner += text(56, 86, "אידוי", 12);
    inner += text(150, 48, "ענן", 13);
    inner += text(210, 86, "משקעים", 12);
    inner += text(150, 146, "אגם / ים", 13, "#fff");
    inner += '<path d="M196 62 L214 108" stroke="#0b4f78" stroke-width="3"/>';
    return svg(320, 180, inner, "מחזור המים");
  }

  function foodChain() {
    const items = [
      [50, "אצות"],
      [120, "דגיגונים"],
      [190, "דג טורף"],
      [260, "אנפה"]
    ];
    let inner = '<rect x="8" y="20" width="304" height="120" rx="14" fill="#eaf6ff" stroke="#1270a0" stroke-width="2"/>';
    items.forEach((it, i) => {
      inner += '<circle cx="' + it[0] + '" cy="78" r="28" fill="' + (i % 2 ? "#1f8a4c" : "#1270a0") + '"/>';
      inner += text(it[0], 78, it[1], 11, "#fff");
      if (i < items.length - 1) inner += '<path d="M' + (it[0] + 30) + ' 78 L' + (items[i + 1][0] - 30) + ' 78" stroke="#f0c14b" stroke-width="4"/>';
    });
    return svg(320, 160, inner, "שרשרת מזון במים");
  }

  function soccerBall(cx, cy, r) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#f4f7fb" stroke="#123" stroke-width="3"/>' +
      '<polygon points="' + cx + "," + (cy - r * 0.45) + " " + (cx + r * 0.42) + "," + (cy - r * 0.12) + " " + (cx + r * 0.26) + "," + (cy + r * 0.38) + " " + (cx - r * 0.26) + "," + (cy + r * 0.38) + " " + (cx - r * 0.42) + "," + (cy - r * 0.12) + '" fill="#1a1a1a"/>';
  }

  function forceKick() {
    let inner = '<rect x="8" y="118" width="304" height="28" rx="6" fill="#1f8a4c"/>';
    inner += soccerBall(70, 100, 22);
    inner += '<path d="M100 100 L210 100" stroke="#e85d4c" stroke-width="6"/>';
    inner += '<polygon points="210,90 232,100 210,110" fill="#e85d4c"/>';
    inner += text(160, 78, "כוח הבעיטה", 14, "#e85d4c");
    inner += text(160, 162, "הכדור נע בכיוון הכוח", 13);
    return svg(320, 180, inner, "כוח ותנועה של כדור");
  }

  function frictionSurfaces() {
    let inner = '<rect x="16" y="28" width="88" height="110" rx="10" fill="#1f8a4c"/>';
    inner += '<rect x="116" y="28" width="88" height="110" rx="10" fill="#8a8f98"/>';
    inner += '<rect x="216" y="28" width="88" height="110" rx="10" fill="#d7f3ff" stroke="#8fb9cc"/>';
    inner += soccerBall(60, 78, 16);
    inner += soccerBall(160, 78, 16);
    inner += soccerBall(260, 78, 16);
    inner += text(60, 154, "דשא", 13);
    inner += text(160, 154, "אספלט", 13);
    inner += text(260, 154, "קרח", 13);
    return svg(320, 176, inner, "חיכוך על משטחים שונים");
  }

  function circuit(closed) {
    let inner = '<rect x="20" y="30" width="280" height="120" rx="12" fill="#f4fbf6" stroke="#146338" stroke-width="2"/>';
    inner += '<rect x="40" y="78" width="36" height="24" rx="4" fill="#f0c14b" stroke="#8a5a12"/>';
    inner += text(58, 90, "סוללה", 10);
    inner += '<circle cx="250" cy="90" r="16" fill="' + (closed ? "#ffe08a" : "#d7e8df") + '" stroke="#8a5a12" stroke-width="2"/>';
    inner += text(250, 90, "נורה", 10);
    inner += '<path d="M76 90 H120" stroke="#123028" stroke-width="4"/>';
    inner += '<path d="M160 90 H234" stroke="#123028" stroke-width="4"/>';
    inner += '<path d="M58 78 V50 H250 V74" stroke="#123028" stroke-width="4" fill="none"/>';
    inner += '<path d="M58 102 V130 H250 V106" stroke="#123028" stroke-width="4" fill="none"/>';
    if (!closed) inner += '<rect x="120" y="82" width="40" height="16" fill="#f4fbf6"/>';
    inner += text(140, 70, closed ? "מעגל סגור" : "מעגל פתוח", 13, closed ? "#146338" : "#e85d4c");
    return svg(320, 180, inner, closed ? "מעגל חשמלי סגור" : "מעגל חשמלי פתוח");
  }

  function planets() {
    const names = ["חמה", "נוגה", "ארץ", "מאדים"];
    const cols = ["#c9a24a", "#e0b070", "#4aa3c7", "#e85d4c"];
    let inner = '<circle cx="36" cy="90" r="22" fill="#f0c14b"/>';
    inner += text(36, 128, "שמש", 12);
    names.forEach((n, i) => {
      const x = 90 + i * 55;
      inner += '<circle cx="' + x + '" cy="90" r="' + (10 + i * 2) + '" fill="' + cols[i] + '"/>';
      inner += text(x, 128, n, 12);
    });
    return svg(320, 150, inner, "כוכבי הלכת הקרובים לשמש");
  }

  function shadow() {
    let inner = '<circle cx="48" cy="48" r="22" fill="#f0c14b"/>';
    inner += '<rect x="120" y="70" width="28" height="70" fill="#1f8a4c"/>';
    inner += '<polygon points="148,140 250,140 148,118" fill="#8a8f98"/>';
    inner += text(48, 86, "אור", 12);
    inner += text(134, 160, "גוף", 12);
    inner += text(210, 160, "צל", 12);
    return svg(280, 176, inner, "אור וצל");
  }

  function heartLungs() {
    let inner = '<ellipse cx="110" cy="96" rx="42" ry="58" fill="#d7f3ff" stroke="#0b4f78" stroke-width="3"/>';
    inner += '<ellipse cx="210" cy="96" rx="42" ry="58" fill="#d7f3ff" stroke="#0b4f78" stroke-width="3"/>';
    inner += '<path d="M160 70 C148 48 118 58 128 82 C136 100 160 118 160 118 C160 118 184 100 192 82 C202 58 172 48 160 70 Z" fill="#e85d4c" stroke="#8a2a22" stroke-width="2"/>';
    inner += text(110, 168, "ריאה", 13);
    inner += text(210, 168, "ריאה", 13);
    inner += text(160, 96, "לב", 13, "#fff");
    return svg(320, 186, inner, "לב וריאות");
  }

  function angleFig(deg) {
    const rad = (deg * Math.PI) / 180;
    const x2 = 70 + 110 * Math.cos(-rad);
    const y2 = 140 + 110 * Math.sin(-rad);
    let inner = '<line x1="70" y1="140" x2="230" y2="140" stroke="#146338" stroke-width="4"/>';
    inner += '<line x1="70" y1="140" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#1270a0" stroke-width="4"/>';
    inner += '<path d="M110 140 A40 40 0 0 0 ' + (70 + 40 * Math.cos(-rad)).toFixed(1) + " " + (140 + 40 * Math.sin(-rad)).toFixed(1) + '" fill="none" stroke="#f0c14b" stroke-width="4"/>';
    inner += text(150, 40, deg + "°", 20, "#0b4f78");
    return svg(260, 170, inner, "זווית של " + deg + " מעלות");
  }

  function symmetryFish() {
    let inner = '<line x1="160" y1="16" x2="160" y2="164" stroke="#e85d4c" stroke-dasharray="6 5" stroke-width="3"/>';
    inner += '<ellipse cx="160" cy="90" rx="88" ry="40" fill="#4aa3c7" stroke="#0b4f78" stroke-width="3"/>';
    inner += '<polygon points="248,90 292,64 292,116" fill="#1270a0" stroke="#0b4f78" stroke-width="3"/>';
    inner += '<circle cx="92" cy="82" r="5" fill="#123028"/>';
    inner += text(160, 168, "ציר סימטרייה", 13, "#e85d4c");
    return svg(310, 180, inner, "דג עם ציר סימטרייה");
  }

  function statesMatter() {
    let inner = '<rect x="12" y="28" width="88" height="110" rx="12" fill="#d7f3ff" stroke="#0b4f78" stroke-width="2"/>';
    inner += '<rect x="116" y="28" width="88" height="110" rx="12" fill="#e8f6ee" stroke="#146338" stroke-width="2"/>';
    inner += '<rect x="220" y="28" width="88" height="110" rx="12" fill="#fff6d8" stroke="#8a5a12" stroke-width="2"/>';
    inner += '<rect x="34" y="78" width="44" height="36" rx="4" fill="#9ad7f0" stroke="#0b4f78"/>';
    inner += '<path d="M132 108 Q160 70 188 108 Z" fill="#4aa3c7"/>';
    inner += '<circle cx="248" cy="70" r="8" fill="#f0c14b"/><circle cx="268" cy="86" r="6" fill="#f0c14b"/><circle cx="256" cy="100" r="7" fill="#f0c14b"/>';
    inner += text(56, 156, "מוצק", 14);
    inner += text(160, 156, "נוזל", 14);
    inner += text(264, 156, "גז", 14);
    return svg(320, 176, inner, "שלושת מצבי הצבירה");
  }

  function floatSink() {
    let inner = '<rect x="10" y="20" width="300" height="140" rx="16" fill="#d7f3ff" stroke="#0b4f78" stroke-width="3"/>';
    inner += '<path d="M10 78 Q80 68 160 78 T310 78 L310 160 L10 160 Z" fill="#4aa3c7"/>';
    inner += '<ellipse cx="90" cy="78" rx="22" ry="14" fill="#e85d4c" stroke="#8a2a22" stroke-width="2"/>';
    inner += '<rect x="86" y="58" width="8" height="16" fill="#f0c14b"/>';
    inner += text(90, 48, "מצוף", 13);
    inner += '<rect x="210" y="118" width="28" height="22" rx="4" fill="#8a8f98" stroke="#123" stroke-width="2"/>';
    inner += text(224, 112, "משקולת", 13);
    inner += text(160, 168, "מצוף צף · משקולת שוקעת", 13, "#0b4f78");
    return svg(320, 186, inner, "מצוף צף ומשקולת שוקעת");
  }

  function materialsBoard() {
    const items = [
      [50, "מתכת", "#8a8f98"],
      [120, "עץ", "#c9a24a"],
      [190, "פלסטיק", "#1f8a4c"],
      [260, "זכוכית", "#9ad7f0"]
    ];
    let inner = "";
    items.forEach((it) => {
      inner += '<rect x="' + (it[0] - 28) + '" y="36" width="56" height="70" rx="10" fill="' + it[2] + '" stroke="#123028" stroke-width="2"/>';
      inner += text(it[0], 128, it[1], 13);
    });
    return svg(310, 150, inner, "סוגי חומרים");
  }

  function heroScene() {
    let inner = '<rect width="320" height="180" rx="18" fill="#0b4f78"/>';
    inner += '<rect y="118" width="320" height="62" fill="#1f8a4c"/>';
    inner += '<circle cx="250" cy="42" r="18" fill="#f0c14b"/>';
    inner += soccerBall(86, 108, 26);
    inner += '<path d="M210 40 L246 108" stroke="#f0c14b" stroke-width="5" stroke-linecap="round"/>';
    inner += '<path d="M246 108 C258 122 248 140 232 134" fill="none" stroke="#d7f3ff" stroke-width="3"/>';
    inner += '<ellipse cx="232" cy="142" rx="16" ry="8" fill="#f0c14b"/>';
    return svg(320, 180, inner, "כדורגל ודיג");
  }

  root.EitanSvg = {
    COLORS, svg, text, nextId,
    fractionBar, pizza, pitchFraction, fishCatch, hundredGrid, gauge,
    balance, bars, rectPitch, lakeRect, fishAnatomy, waterCycle, foodChain,
    forceKick, frictionSurfaces, circuit, planets, shadow, heartLungs,
    angleFig, symmetryFish, statesMatter, floatSink, materialsBoard, heroScene, soccerBall
  };
})(typeof window !== "undefined" ? window : globalThis);
