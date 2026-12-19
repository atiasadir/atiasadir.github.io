(function (root) {
  "use strict";
  const COLORS = {
    gold: "#f0b429",
    cyan: "#2ec4c6",
    purple: "#8b6cf0",
    pink: "#e56aa8",
    green: "#3cb371",
    orange: "#f08b3a",
    navy: "#2a3a78",
    ink: "#1c2750",
    paper: "#eef2ff"
  };

  function svg(w, h, inner, label) {
    return '<svg class="fig" viewBox="0 0 ' + w + " " + h + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + (label || "איור") + '">' + inner + "</svg>";
  }

  function text(x, y, value, size, fill) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" dominant-baseline="middle" font-family="Heebo, Arial, sans-serif" font-size="' + (size || 22) + '" font-weight="800" fill="' + (fill || COLORS.ink) + '">' + value + "</text>";
  }

  function shapePath(kind, cx, cy, s, rot) {
    const r = s / 2;
    const t = ' transform="rotate(' + (rot || 0) + " " + cx + " " + cy + ')"';
    if (kind === "circle") return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"' + t;
    if (kind === "square") return '<rect x="' + (cx - r) + '" y="' + (cy - r) + '" width="' + s + '" height="' + s + '" rx="4"' + t;
    if (kind === "diamond") {
      const p = cx + "," + (cy - r) + " " + (cx + r) + "," + cy + " " + cx + "," + (cy + r) + " " + (cx - r) + "," + cy;
      return '<polygon points="' + p + '"' + t;
    }
    if (kind === "triangle") {
      const p = cx + "," + (cy - r) + " " + (cx + r) + "," + (cy + r * 0.85) + " " + (cx - r) + "," + (cy + r * 0.85);
      return '<polygon points="' + p + '"' + t;
    }
    if (kind === "pentagon") {
      const pts = [];
      for (let i = 0; i < 5; i++) {
        const a = Math.PI / 180 * (i * 72 - 90);
        pts.push((cx + r * Math.cos(a)).toFixed(1) + "," + (cy + r * Math.sin(a)).toFixed(1));
      }
      return '<polygon points="' + pts.join(" ") + '"' + t;
    }
    if (kind === "hex") {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 180 * (60 * i - 30);
        pts.push((cx + r * Math.cos(a)).toFixed(1) + "," + (cy + r * Math.sin(a)).toFixed(1));
      }
      return '<polygon points="' + pts.join(" ") + '"' + t;
    }
    if (kind === "star") {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = Math.PI / 180 * (i * 36 - 90);
        const rr = i % 2 === 0 ? r : r * 0.42;
        pts.push((cx + rr * Math.cos(a)).toFixed(1) + "," + (cy + rr * Math.sin(a)).toFixed(1));
      }
      return '<polygon points="' + pts.join(" ") + '"' + t;
    }
    if (kind === "arrow") {
      const p = (cx - r) + "," + (cy - r * 0.28) + " " + (cx + r * 0.15) + "," + (cy - r * 0.28) + " " + (cx + r * 0.15) + "," + (cy - r * 0.7) + " " + (cx + r) + "," + cy + " " + (cx + r * 0.15) + "," + (cy + r * 0.7) + " " + (cx + r * 0.15) + "," + (cy + r * 0.28) + " " + (cx - r) + "," + (cy + r * 0.28);
      return '<polygon points="' + p + '"' + t;
    }
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"' + t;
  }

  function drawShape(kind, cx, cy, s, opt) {
    const o = opt || {};
    const fill = o.fill === "none" ? "none" : (o.color || COLORS.gold);
    const stroke = o.stroke || COLORS.navy;
    const sw = o.sw || 3;
    let extra = "";
    if (o.fill === "stripe") {
      extra = ' fill="url(#stripe)"';
    } else {
      extra = ' fill="' + fill + '"';
    }
    return shapePath(kind, cx, cy, s, o.rot || 0) + extra + ' stroke="' + stroke + '" stroke-width="' + sw + '"/>';
  }

  const defs = '<defs><pattern id="stripe" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="8" height="8" fill="#fff6d8"/><rect width="4" height="8" fill="#f0b429"/></pattern></defs>';

  function cell(x, y, size, desc) {
    if (!desc) {
      return '<rect x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '" rx="10" fill="#fff" stroke="#8ea0d8" stroke-width="2"/>' +
        text(x + size / 2, y + size / 2, "?", 28, "#8a74f0");
    }
    const cx = x + size / 2;
    const cy = y + size / 2;
    let inner = '<rect x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '" rx="10" fill="#f4f7ff" stroke="#8ea0d8" stroke-width="2"/>';
    const s = Math.round(size * (desc.size || 0.62));
    inner += drawShape(desc.kind || "circle", cx, cy, s, desc);
    if (desc.dots) {
      const n = desc.dots;
      for (let i = 0; i < n; i++) {
        const dx = cx - ((n - 1) * 8) / 2 + i * 8;
        inner += '<circle cx="' + dx + '" cy="' + (cy + size * 0.28) + '" r="3.2" fill="#1c2750"/>';
      }
    }
    return inner;
  }

  function rowFigures(items, missingLast) {
    const size = 58;
    const gap = 6;
    const w = items.length * size + (items.length - 1) * gap + 16;
    const h = size + 16;
    let inner = defs;
    items.forEach((it, i) => {
      const x = 8 + i * (size + gap);
      inner += cell(x, 8, size, missingLast && i === items.length - 1 ? null : it);
    });
    return svg(w, h, inner, "סדרת צורות");
  }

  function matrixFigures(rows) {
    const size = 54;
    const gap = 6;
    const cols = rows[0].length;
    const w = cols * size + (cols - 1) * gap + 16;
    const h = rows.length * size + (rows.length - 1) * gap + 16;
    let inner = defs;
    rows.forEach((row, r) => {
      row.forEach((it, c) => {
        inner += cell(8 + c * (size + gap), 8 + r * (size + gap), size, it);
      });
    });
    return svg(w, h, inner, "מטריצת צורות");
  }

  function optionFigure(desc) {
    return svg(88, 88, defs + cell(6, 6, 76, desc), "אפשרות");
  }

  function circleQuads(vals) {
    const cx = 110, cy = 110, r = 92;
    let inner = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#eef2ff" stroke="#3e4f96" stroke-width="4"/>';
    inner += '<line x1="' + cx + '" y1="' + (cy - r) + '" x2="' + cx + '" y2="' + (cy + r) + '" stroke="#3e4f96" stroke-width="3"/>';
    inner += '<line x1="' + (cx - r) + '" y1="' + cy + '" x2="' + (cx + r) + '" y2="' + cy + '" stroke="#3e4f96" stroke-width="3"/>';
    const pos = [[cx - 42, cy - 38], [cx + 42, cy - 38], [cx - 42, cy + 42], [cx + 42, cy + 42]];
    vals.forEach((v, i) => { inner += text(pos[i][0], pos[i][1], v, 26); });
    return svg(220, 220, inner, "עיגול עם ארבעה רבעים");
  }

  function triangleNums(vals) {
    const inner =
      '<polygon points="110,18 198,188 22,188" fill="#eef2ff" stroke="#3e4f96" stroke-width="4"/>' +
      text(110, 62, vals[0], 24) +
      text(62, 158, vals[1], 24) +
      text(158, 158, vals[2], 24) +
      text(110, 128, vals[3], 26, "#8a3d8f");
    return svg(220, 210, inner, "משולש מספרים");
  }

  function pyramid(rows) {
    const cellW = 46, cellH = 40;
    const max = rows[rows.length - 1].length;
    const w = max * cellW + 20;
    const h = rows.length * cellH + 16;
    let inner = "";
    rows.forEach((row, r) => {
      const offset = ((max - row.length) * cellW) / 2;
      row.forEach((v, c) => {
        const x = 10 + offset + c * cellW;
        const y = 8 + r * cellH;
        inner += '<rect x="' + x + '" y="' + y + '" width="' + (cellW - 4) + '" height="' + (cellH - 4) + '" rx="8" fill="#eef2ff" stroke="#3e4f96" stroke-width="2"/>';
        inner += text(x + (cellW - 4) / 2, y + (cellH - 4) / 2, v, 18);
      });
    });
    return svg(w, h, inner, "פירמידת מספרים");
  }

  function gridNums(rows) {
    const cellS = 52;
    const w = rows[0].length * cellS + 16;
    const h = rows.length * cellS + 16;
    let inner = "";
    rows.forEach((row, r) => {
      row.forEach((v, c) => {
        const x = 8 + c * cellS;
        const y = 8 + r * cellS;
        inner += '<rect x="' + x + '" y="' + y + '" width="' + (cellS - 4) + '" height="' + (cellS - 4) + '" rx="8" fill="#eef2ff" stroke="#3e4f96" stroke-width="2"/>';
        inner += text(x + (cellS - 4) / 2, y + (cellS - 4) / 2, v, 20);
      });
    });
    return svg(w, h, inner, "טבלת מספרים");
  }

  function carpet(tiles, missR, missC) {
    const size = 46;
    const gap = 3;
    const rows = tiles.length;
    const cols = tiles[0].length;
    const w = cols * size + (cols - 1) * gap + 20;
    const h = rows * size + (rows - 1) * gap + 20;
    let inner = defs + '<rect x="4" y="4" width="' + (w - 8) + '" height="' + (h - 8) + '" rx="12" fill="#2a2158" stroke="#ffd76c" stroke-width="3"/>';
    tiles.forEach((row, r) => {
      row.forEach((it, c) => {
        const x = 10 + c * (size + gap);
        const y = 10 + r * (size + gap);
        inner += cell(x, y, size, r === missR && c === missC ? null : it);
      });
    });
    return svg(w, h, inner, "שטיח עם חתיכה חסרה");
  }

  function seriesCircles(groups) {
    const w = groups.length * 118 + 10;
    const h = 130;
    let inner = "";
    groups.forEach((g, i) => {
      const cx = 64 + i * 118;
      inner += '<circle cx="' + cx + '" cy="62" r="50" fill="#eef2ff" stroke="#3e4f96" stroke-width="3"/>';
      inner += text(cx - 16, 46, g[0], 20);
      inner += text(cx + 16, 46, g[1], 20);
      inner += text(cx, 86, g[2], 22, "#8a3d8f");
    });
    return svg(w, h, inner, "עיגולי מספרים");
  }

  root.EllaSvg = {
    COLORS, svg, drawShape, rowFigures, matrixFigures, optionFigure,
    circleQuads, triangleNums, pyramid, gridNums, carpet, seriesCircles, cell
  };
})(typeof window !== "undefined" ? window : globalThis);
