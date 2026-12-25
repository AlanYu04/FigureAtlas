// Free-composition academic figure builder on top of AtlasScene.
// Defaults are deliberately anti-AI-slop: borderless pure color fills, bold high-contrast typography
// (Avenir Next default, zero muted grey text), sculpted block/curved arrows, and native 5,038-icon support.
// Emits pure AtlasScene v1 nodes so every figure automatically passes team.reviews and exports natively
// to editable SVG, PowerPoint DrawingML (.pptx), and Figma layers.
(() => {
  'use strict';
  if (typeof module !== 'undefined') {
    require('./scene');
    require('./vectors');
    require('./template');
  }
  const S = globalThis.AtlasScene;
  const T = globalThis.AtlasTemplate;
  const V = globalThis.AtlasVectors;
  const R = S.round;

  function parseHex(hex) {
    if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex)) return null;
    return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  }
  function toHex([r, g, b]) {
    return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  function mix(hexA, hexB, t = 0.5) {
    const a = parseHex(hexA), b = parseHex(hexB);
    if (!a || !b) return hexA || '#112233';
    return toHex([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
  }
  const lighten = (hex, t = 0.82) => mix(hex, '#FFFFFF', t);
  const darken = (hex, t = 0.35) => mix(hex, '#0F172A', t);
  function luminance(hex) {
    const rgb = parseHex(hex);
    if (!rgb) return 1;
    const [r, g, b] = rgb.map(v => v / 255).map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrastInk(bgHex, dark = '#112233', light = '#FFFFFF') {
    const lBg = luminance(bgHex), lD = luminance(dark), lL = luminance(light);
    const rD = (Math.max(lBg, lD) + 0.05) / (Math.min(lBg, lD) + 0.05);
    const rL = (Math.max(lBg, lL) + 0.05) / (Math.min(lBg, lL) + 0.05);
    return rD >= rL ? dark : light;
  }
  function toGrayscale(hex) {
    if (!hex || hex === 'none') return hex || 'none';
    const rgb = parseHex(hex);
    if (!rgb) return hex;
    const y = Math.round(0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]);
    const mapped = y > 225 ? Math.min(255, y + 8) : y > 165 ? Math.round(235 + (y - 165) * 0.25) : y > 85 ? Math.round(75 + (y - 85) * 1.1) : Math.max(24, y);
    return toHex([mapped, mapped, mapped]);
  }

  function measureText(str, size) {
    return Array.from(String(str || '')).reduce((v, c) =>
      v + (/[\u2e80-\uffff]/u.test(c) ? 1.02 : /[ iI.,'|!]/.test(c) ? 0.29 : /[MW%m@]/.test(c) ? 0.88 : /[A-Z0-9]/.test(c) ? 0.67 : 0.54), 0) * size;
  }

  function wrapLines(text, maxWidth, size) {
    const raw = String(text ?? '');
    if (!raw.trim()) return [];
    const limit = Math.max(size * 2, maxWidth * 0.98);
    const out = [];
    for (const para of raw.split('\n')) {
      if (measureText(para, size) <= limit) {
        out.push(para);
        continue;
      }
      const hasSpaces = /\s/.test(para.trim());
      const tokens = hasSpaces ? para.trim().split(/(\s+)/) : Array.from(para.trim());
      let line = '';
      for (const tok of tokens) {
        if (!line && /^\s+$/.test(tok)) continue;
        const cand = line + tok;
        if (measureText(cand, size) <= limit || !line) {
          line = cand;
        } else {
          out.push(line.trimEnd());
          line = tok.trimStart();
        }
      }
      if (line.trim()) out.push(line.trimEnd());
    }
    return out;
  }

  function create(name, width = 1440, height = 760, options = {}) {
    const wireframe = options.wireframe === true;
    const paint = c => (wireframe ? toGrayscale(c) : c);
    const minFont = Math.max(14, Math.ceil(width / 96));
    const c = S.canvas(name, width, height);
    // Default to modern crisp sans-serif (never generic Arial)
    c.scene.font = options.font || 'Avenir Next';
    const notices = new Set();
    const usedIcons = new Set();

    if (options.background !== 'none') {
      c.rect('Canvas Background', 0, 0, width, height, paint(options.background || '#FFFFFF'), 0, 'none', 0);
    }

    const stack = [c.scene.nodes];
    function pushNodes(nodes) {
      stack[stack.length - 1].push(...nodes);
    }
    function group(gName, fn) {
      const children = [];
      stack.push(children);
      try {
        fn();
      } finally {
        stack.pop();
      }
      if (children.length) stack[stack.length - 1].push({ type: 'group', name: gName, children });
    }
    const addNode = node => stack[stack.length - 1].push(node);
    const rect = (n, x, y, w, h, fill = 'none', r = 0, stroke = 'none', sw = 1, dash = false) => {
      if (dash && stroke && stroke !== 'none') {
        const rx = Math.min(r || 0, w / 2, h / 2);
        const x1 = R(x), y1 = R(y), x2 = R(x + w), y2 = R(y + h);
        if (fill && fill !== 'none') addNode({ type: 'rect', name: `${n} Fill`, x: x1, y: y1, w: R(w), h: R(h), fill: paint(fill), r: R(rx), stroke: 'none', sw: 0 });
        const d = rx > 0
          ? `M ${R(x1 + rx)} ${y1} L ${R(x2 - rx)} ${y1} Q ${x2} ${y1} ${x2} ${R(y1 + rx)} L ${x2} ${R(y2 - rx)} Q ${x2} ${y2} ${R(x2 - rx)} ${y2} L ${R(x1 + rx)} ${y2} Q ${x1} ${y2} ${x1} ${R(y2 - rx)} L ${x1} ${R(y1 + rx)} Q ${x1} ${y1} ${R(x1 + rx)} ${y1} Z`
          : `M ${x1} ${y1} L ${x2} ${y1} L ${x2} ${y2} L ${x1} ${y2} Z`;
        addNode({ type: 'path', name: `${n} Border`, d, fill: 'none', stroke: paint(stroke), sw, dash: true });
      } else {
        addNode({ type: 'rect', name: n, x: R(x), y: R(y), w: R(w), h: R(h), fill: paint(fill), r: R(r), stroke: paint(stroke), sw });
      }
    };
    const oval = (n, cx, cy, rx, ry, fill = 'none', stroke = 'none', sw = 1) =>
      addNode({ type: 'ellipse', name: n, x: R(cx - rx), y: R(cy - ry), w: R(rx * 2), h: R(ry * 2), fill: paint(fill), stroke: paint(stroke), sw });
    const path = (n, d, fill = 'none', stroke = 'none', sw = 1, dash = false) =>
      addNode({ type: 'path', name: n, d, fill: paint(fill), stroke: paint(stroke), sw, dash });
    const line = (n, x1, y1, x2, y2, stroke = '#112233', sw = 2.4, dash = false) =>
      path(n, `M ${R(x1)} ${R(y1)} L ${R(x2)} ${R(y2)}`, 'none', stroke, sw, dash);
    const text = (n, str, x, y, w, size = minFont + 2, fill = '#112233', bold = true, align = 'left') =>
      addNode({ type: 'text', name: n, x: R(x), y: R(y), w: R(w), h: R(size * 1.24), text: String(str), size, fill: paint(fill), bold, align });

    function iconInGroup(label, iconId, x, y, size = 36, color = '#112233', starter) {
      const entry = V?.get(iconId);
      const starterKit = globalThis.AtlasStarterIcons;
      const isStarter = starterKit?.has(iconId);
      if (!isStarter && (!entry || !entry.nativeReady)) {
        const hints = V ? V.search(iconId.replace(/^[a-z]+-/, ''), '', true).slice(0, 4).map(i => i.id).join(', ') : '';
        throw Error(`图标 "${iconId}" 不存在或不支持原生导出${hints ? `（可选：${hints}）` : ''}`);
      }
      const sub = T.fromIcon(iconId, paint(color), R(x), R(y), R(size), starter);
      for (const notice of sub.notices || []) notices.add(notice);
      usedIcons.add(iconId);
      const repaint = nodes => nodes.map(n => {
        if (n.type === 'group') return { ...n, children: repaint(n.children) };
        if (!wireframe) return n;
        return { ...n, fill: paint(n.fill), stroke: paint(n.stroke) };
      });
      group(label || `Icon ${iconId}`, () => pushNodes(repaint(sub.nodes)));
    }

    function textLines(prefix, str, x, y, w, size = minFont + 1, color = '#112233', opts = {}) {
      const lines = wrapLines(str, w, size);
      const lineGap = opts.lineGap ?? Math.round(size * 1.32);
      const bold = opts.bold !== false;
      const align = opts.align || 'left';
      lines.forEach((ln, i) => {
        text(lines.length === 1 ? prefix : `${prefix} ${i + 1}`, ln, x, y + i * lineGap, w, size, color, bold, align);
      });
      return lines.length * lineGap;
    }

    // -------------------------------------------------------------------------
    // FIRST-CLASS ANTI-AI-SLOP HUMAN-CRAFTED PRIMITIVES
    // -------------------------------------------------------------------------

    // Borderless floating color island with whisper-soft shadow (zero harsh outer strokes!)
    function island(iName, x, y, w, h, fill = '#F5F5F4', opts = {}) {
      const r = opts.r ?? 22;
      const shadow = opts.shadow !== false;
      const shColor = opts.shadowColor || '#EAEAEA';
      const titleSize = opts.titleSize || Math.max(21, minFont + 7);
      group(iName, () => {
        if (shadow) rect(`${iName} Shadow`, x + (opts.dx ?? 5), y + (opts.dy ?? 7), w, h, shColor, r, 'none', 0);
        rect(`${iName} Body`, x, y, w, h, fill, r, 'none', 0);
        if (opts.title) {
          const tAlign = opts.titleAlign || 'left';
          const tW = opts.titleWidth || (tAlign === 'left' ? Math.min(w - 48, Math.ceil(measureText(opts.title, titleSize) * 1.12) + 18) : w - 48);
          text(`${iName} Title`, opts.title, x + 24, y + 18, tW, titleSize, opts.titleColor || contrastInk(fill), true, tAlign);
        }
      });
    }

    // Borderless solid-fill speech bubble with automatic vertical centering & directional pointer
    function bubble(bName, x, y, w, h, str, opts = {}) {
      const fill = opts.fill || '#FFFFFF';
      const tc = opts.textColor || contrastInk(fill);
      const size = opts.size || Math.max(16, minFont + 1);
      const r = opts.r ?? 14;
      const tailDir = opts.tail || 'down';
      const tailX = opts.tailX ?? (x + w / 2);
      group(bName, () => {
        rect(`${bName} Box`, x, y, w, h, fill, r, 'none', 0);
        if (tailDir === 'down') {
          path(`${bName} Tail`, `M ${R(tailX - 9)} ${R(y + h - 2)} L ${R(tailX)} ${R(y + h + 13)} L ${R(tailX + 9)} ${R(y + h - 2)} Z`, fill, 'none', 0);
        } else if (tailDir === 'down-left') {
          path(`${bName} Tail`, `M ${R(tailX)} ${R(y + h - 2)} L ${R(tailX - 14)} ${R(y + h + 14)} L ${R(tailX + 14)} ${R(y + h - 2)} Z`, fill, 'none', 0);
        } else if (tailDir === 'down-right') {
          path(`${bName} Tail`, `M ${R(tailX - 14)} ${R(y + h - 2)} L ${R(tailX + 14)} ${R(y + h + 14)} L ${R(tailX)} ${R(y + h - 2)} Z`, fill, 'none', 0);
        } else if (tailDir === 'up') {
          path(`${bName} Tail`, `M ${R(tailX - 9)} ${R(y + 2)} L ${R(tailX)} ${R(y - 13)} L ${R(tailX + 9)} ${R(y + 2)} Z`, fill, 'none', 0);
        }
        const lines = wrapLines(str, w - 24, size);
        const gap = Math.round(size * 1.32);
        const totalH = (lines.length - 1) * gap + size * 1.24;
        const startY = y + Math.round((h - totalH) / 2);
        textLines(`${bName} Txt`, str, x + 12, startY, w - 24, size, tc, { bold: opts.bold !== false, align: opts.align || 'center', lineGap: gap });
      });
    }

    // Circular badge rendered with rect(r=radius) so team.reviews recognizes background contrast with 0 false positives
    function badge(bName, cx, cy, radius, label, opts = {}) {
      const fill = opts.fill || '#246BCE';
      const tc = opts.textColor || contrastInk(fill);
      const size = opts.size || Math.max(minFont, Math.round(radius * 1.15));
      const d = radius * 2;
      group(bName, () => {
        rect(`${bName} Disk`, cx - radius, cy - radius, d, d, fill, radius, 'none', 0);
        text(`${bName} Txt`, String(label), cx - radius, cy - (size * 1.24) / 2, d, size, tc, true, 'center');
      });
    }

    // Sleek concave barbed arrowhead (refined academic look, not a chunky blunt triangle)
    function sleekHead(hName, tipX, tipY, angle, len = 12, color = '#112233') {
      const spread = 0.44;
      const x1 = R(tipX - len * Math.cos(angle - spread));
      const y1 = R(tipY - len * Math.sin(angle - spread));
      const x2 = R(tipX - len * Math.cos(angle + spread));
      const y2 = R(tipY - len * Math.sin(angle + spread));
      const bx = R(tipX - len * 0.68 * Math.cos(angle));
      const by = R(tipY - len * 0.68 * Math.sin(angle));
      path(hName, `M ${x1} ${y1} L ${R(tipX)} ${R(tipY)} L ${x2} ${y2} L ${bx} ${by} Z`, color, 'none', 0);
    }

    // Thick sculpted solid block arrow (inter-island transitions & bold timelines)
    function blockArrow(aName, x1, y1, x2, y2, opts = {}) {
      const color = opts.color || '#246BCE';
      const thickness = opts.thickness ?? 14;
      const headW = opts.headW ?? Math.round(thickness * 2);
      const headL = opts.headL ?? 16;
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
      const ux = dx / len, uy = dy / len;
      const nx = -uy, ny = ux;
      const shaftLen = Math.max(4, len - headL);
      const sx = x1 + ux * shaftLen, sy = y1 + uy * shaftLen;
      const ht = thickness / 2, hh = headW / 2;
      const pts = [
        [x1 + nx * ht, y1 + ny * ht],
        [sx + nx * ht, sy + ny * ht],
        [sx + nx * hh, sy + ny * hh],
        [x2, y2],
        [sx - nx * hh, sy - ny * hh],
        [sx - nx * ht, sy - ny * ht],
        [x1 - nx * ht, y1 - ny * ht],
      ];
      path(aName, 'M ' + pts.map(p => `${R(p[0])} ${R(p[1])}`).join(' L ') + ' Z', color, 'none', 0);
    }

    // Sweeping quadratic curved ribbon arrow with sleek barbed head
    function curvedArrow(aName, x1, y1, cx, cy, x2, y2, opts = {}) {
      const color = opts.color || '#246BCE';
      const sw = opts.sw ?? 6;
      const head = opts.head ?? 14;
      const dash = !!opts.dash;
      const ang = Math.atan2(y2 - cy, x2 - cx);
      const ex = x2 - Math.cos(ang) * head * 0.6;
      const ey = y2 - Math.sin(ang) * head * 0.6;
      group(aName, () => {
        path(`${aName} Arc`, `M ${R(x1)} ${R(y1)} Q ${R(cx)} ${R(cy)} ${R(ex)} ${R(ey)}`, 'none', color, sw, dash);
        sleekHead(`${aName} Head`, x2, y2, ang, head, color);
        if (opts.label) {
          const lSize = opts.labelSize || Math.max(15, minFont);
          const mx = 0.25 * x1 + 0.5 * cx + 0.25 * x2 + (opts.labelDx || 0);
          const my = 0.25 * y1 + 0.5 * cy + 0.25 * y2 + (opts.labelDy ?? -18);
          const lw = Math.ceil(measureText(opts.label, lSize) + 16);
          text(`${aName} Label`, opts.label, mx - lw / 2, my - (lSize * 1.24) / 2, lw, lSize, opts.labelColor || color, true, 'center');
        }
      });
    }

    // Smooth cubic S-curve arrow with horizontal tangents (great for branching & converging!)
    function sArrow(aName, x1, y1, x2, y2, opts = {}) {
      const color = opts.color || '#0E7C6B';
      const sw = opts.sw ?? 3.2;
      const head = opts.head ?? 12;
      const dash = !!opts.dash;
      const tension = opts.tension ?? 0.48;
      const dx = (x2 - x1) * tension;
      const endX = x2 - (x2 >= x1 ? head * 0.65 : -head * 0.65);
      const angle = x2 >= x1 ? 0 : Math.PI;
      group(aName, () => {
        path(`${aName} Curve`, `M ${R(x1)} ${R(y1)} C ${R(x1 + dx)} ${R(y1)} ${R(x2 - dx)} ${R(y2)} ${R(endX)} ${R(y2)}`, 'none', color, sw, dash);
        sleekHead(`${aName} Head`, x2, y2, angle, head, color);
      });
    }

    // Clean borderless palette swatch row
    function swatchRow(sName, x, y, hexes, opts = {}) {
      const size = opts.size || 16;
      const gap = opts.gap ?? 12;
      group(sName, () => {
        hexes.forEach((hex, idx) => {
          rect(`${sName} ${idx + 1}`, x + idx * (size + gap), y, size, size, hex, Math.round(size / 2), opts.stroke || 'none', opts.sw || 0);
        });
      });
    }

    // -------------------------------------------------------------------------
    // STANDARD ACADEMIC BUILDING BLOCKS (borderless & high-contrast by default)
    // -------------------------------------------------------------------------

    function ribbon(rName, x, y, w, h, label, opts = {}) {
      const fill = opts.fill || '#C6EFE6';
      const stroke = opts.stroke || 'none';
      const sw = opts.sw ?? 0;
      const size = opts.size || Math.max(minFont + 4, 19);
      const tc = opts.textColor || contrastInk(fill);
      const notch = opts.chevron === false ? 0 : (opts.notch ?? Math.min(20, Math.round(h * 0.45)));
      group(rName, () => {
        if (notch > 0) {
          const x1 = R(x), y1 = R(y), x2 = R(x + w), y2 = R(y + h), ym = R(y + h / 2);
          const d = opts.leftNotch
            ? `M ${x1} ${y1} L ${R(x2 - notch)} ${y1} L ${x2} ${ym} L ${R(x2 - notch)} ${y2} L ${x1} ${y2} L ${R(x1 + notch)} ${ym} Z`
            : `M ${x1} ${y1} L ${R(x2 - notch)} ${y1} L ${x2} ${ym} L ${R(x2 - notch)} ${y2} L ${x1} ${y2} Z`;
          path(`${rName} Shape`, d, fill, stroke, sw);
        } else {
          rect(`${rName} Bar`, x, y, w, h, fill, opts.r ?? 10, stroke, sw);
        }
        const padX = notch > 0 ? notch + 12 : 16;
        const ty = y + (h - size * 1.24) / 2;
        text(`${rName} Label`, label, x + padX, ty, w - padX * 2, size, tc, opts.bold !== false, opts.align || 'center');
      });
    }

    function zone(zName, x, y, w, h, opts = {}) {
      const fill = opts.fill || '#F6F6F5';
      const stroke = opts.stroke || 'none';
      const sw = opts.sw ?? (stroke === 'none' ? 0 : 1.8);
      const r = opts.r ?? 18;
      const dash = !!opts.dash;
      const headerFill = opts.headerFill || null;
      const hh = opts.headerHeight ?? (opts.title ? Math.max(42, minFont + 26) : 0);
      const tSize = opts.titleSize || (minFont + 4);
      group(zName, () => {
        rect(`${zName} Frame`, x, y, w, h, fill, r, stroke, sw, dash);
        if (opts.title) {
          if (headerFill) {
            rect(`${zName} Header`, x + 6, y + 6, w - 12, hh - 6, headerFill, Math.max(0, r - 6), 'none', 0);
          }
          const tColor = opts.titleColor || (headerFill ? contrastInk(headerFill) : '#112233');
          const ty = y + (hh - tSize * 1.24) / 2 + 1;
          const sSize = opts.subSize || minFont;
          const subW = opts.subtitle ? Math.min(w * 0.45, Math.ceil(measureText(opts.subtitle, sSize) + 20)) : 0;
          const titleW = w - 28 - (subW ? subW + 10 : 0);
          text(`${zName} Title`, opts.title, x + 16, ty, titleW, tSize, tColor, true, opts.titleAlign || 'left');
          if (opts.subtitle) {
            const sy = y + (hh - sSize * 1.24) / 2 + 1;
            text(`${zName} Subtitle`, opts.subtitle, x + w - 16 - subW, sy, subW, sSize, opts.subColor || tColor, true, 'right');
          }
        }
      });
      return { innerX: x + 14, innerY: y + hh + 10, innerW: w - 28, innerH: h - hh - 20 };
    }

    function box(bName, x, y, w, h, label, opts = {}) {
      const fill = opts.fill || '#FFFFFF';
      const stroke = opts.stroke || 'none';
      const sw = opts.sw ?? (stroke === 'none' ? 0 : 1.8);
      const r = opts.r ?? 14;
      const size = opts.size || (minFont + 2);
      const subSize = opts.subSize || minFont;
      const tc = opts.textColor || contrastInk(fill);
      // High-contrast sublabel color (never washed-out grey!)
      const sc = opts.subColor || tc;
      const pad = opts.pad ?? 12;
      group(bName, () => {
        rect(`${bName} Box`, x, y, w, h, fill, r, stroke, sw, !!opts.dash);
        let tx = x + pad, tw = w - pad * 2, topY = y + pad, availH = h - pad * 2;
        if (opts.icon) {
          const isz = opts.iconSize || 30;
          const pos = opts.iconPos || 'left';
          if (pos === 'top') {
            iconInGroup(`${bName} Icon`, opts.icon, x + (w - isz) / 2, y + pad, isz, opts.iconColor || tc);
            topY += isz + 8;
            availH -= isz + 8;
          } else {
            iconInGroup(`${bName} Icon`, opts.icon, x + pad, y + (h - isz) / 2, isz, opts.iconColor || tc);
            tx += isz + 10;
            tw -= isz + 10;
          }
        }
        const mainLines = wrapLines(label, tw, size);
        const subLines = opts.sublabel ? wrapLines(opts.sublabel, tw, subSize) : [];
        const mainGap = Math.round(size * 1.28);
        const subGap = Math.round(subSize * 1.28);
        const totalH = mainLines.length * mainGap + (subLines.length ? 4 + subLines.length * subGap : 0);
        const startY = topY + Math.max(0, (availH - totalH) / 2);
        const align = opts.align || (opts.icon && opts.iconPos !== 'top' ? 'left' : 'center');
        mainLines.forEach((ln, i) => text(mainLines.length === 1 ? `${bName} Label` : `${bName} Label ${i + 1}`, ln, tx, startY + i * mainGap, tw, size, tc, opts.bold !== false, align));
        if (subLines.length) {
          const sy = startY + mainLines.length * mainGap + 4;
          subLines.forEach((ln, i) => text(subLines.length === 1 ? `${bName} Sub` : `${bName} Sub ${i + 1}`, ln, tx, sy + i * subGap, tw, subSize, sc, opts.subBold !== false, align));
        }
      });
    }

    function pill(pName, x, y, w, h, label, opts = {}) {
      box(pName, x, y, w, h, label, {
        ...opts,
        r: Math.round(h / 2),
        size: opts.size || minFont,
        pad: opts.pad ?? 8,
        stroke: opts.stroke || 'none',
        sw: opts.sw ?? (opts.stroke ? 1.4 : 0),
      });
    }

    function arrow(aName, x1, y1, x2, y2, opts = {}) {
      const color = opts.color || '#112233';
      const sw = opts.sw ?? 2.8;
      const head = opts.head ?? 12;
      const dash = !!opts.dash;
      const bidir = !!opts.bidir;
      group(aName, () => {
        let d, endAngle, startAngle, midX, midY;
        if (opts.elbow) {
          const mid = typeof opts.elbow === 'number' ? opts.elbow : (opts.elbow === 'v' ? (y1 + y2) / 2 : (x1 + x2) / 2);
          if (opts.elbow === 'v') {
            const sx = x1, sy = y1 + (bidir ? Math.sign(mid - y1 || 1) * (head * 0.7) : 0);
            const ey = y2 - Math.sign(y2 - mid || 1) * (head * 0.7);
            d = `M ${R(sx)} ${R(sy)} L ${R(x1)} ${R(mid)} L ${R(x2)} ${R(mid)} L ${R(x2)} ${R(ey)}`;
            endAngle = Math.atan2(y2 - mid, 0);
            startAngle = Math.atan2(y1 - mid, 0);
            midX = (x1 + x2) / 2; midY = mid;
          } else {
            const sx = x1 + (bidir ? Math.sign(mid - x1 || 1) * (head * 0.7) : 0);
            const ex = x2 - Math.sign(x2 - mid || 1) * (head * 0.7);
            d = `M ${R(sx)} ${R(y1)} L ${R(mid)} ${R(y1)} L ${R(mid)} ${R(y2)} L ${R(ex)} ${R(y2)}`;
            endAngle = Math.atan2(0, x2 - mid);
            startAngle = Math.atan2(0, x1 - mid);
            midX = mid; midY = (y1 + y2) / 2;
          }
        } else if (opts.curve) {
          const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
          const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len, ny = dx / len;
          const cx = mx + nx * opts.curve, cy = my + ny * opts.curve;
          endAngle = Math.atan2(y2 - cy, x2 - cx);
          startAngle = Math.atan2(y1 - cy, x1 - cx);
          const sx = x1 - (bidir ? Math.cos(startAngle) * head * 0.65 : 0);
          const sy = y1 - (bidir ? Math.sin(startAngle) * head * 0.65 : 0);
          const ex = x2 - Math.cos(endAngle) * head * 0.65;
          const ey = y2 - Math.sin(endAngle) * head * 0.65;
          d = `M ${R(sx)} ${R(sy)} Q ${R(cx)} ${R(cy)} ${R(ex)} ${R(ey)}`;
          midX = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
          midY = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
        } else {
          endAngle = Math.atan2(y2 - y1, x2 - x1);
          startAngle = endAngle + Math.PI;
          const sx = x1 + (bidir ? Math.cos(endAngle) * head * 0.65 : 0);
          const sy = y1 + (bidir ? Math.sin(endAngle) * head * 0.65 : 0);
          const ex = x2 - Math.cos(endAngle) * head * 0.65;
          const ey = y2 - Math.sin(endAngle) * head * 0.65;
          d = `M ${R(sx)} ${R(sy)} L ${R(ex)} ${R(ey)}`;
          const t = opts.labelPos ?? 0.5;
          midX = x1 + (x2 - x1) * t; midY = y1 + (y2 - y1) * t;
        }
        path(`${aName} Shaft`, d, 'none', color, sw, dash);
        sleekHead(`${aName} Head`, x2, y2, endAngle, head, color);
        if (bidir) sleekHead(`${aName} Tail`, x1, y1, startAngle, head, color);
        if (opts.label) {
          const lSize = opts.labelSize || minFont;
          const lw = Math.ceil(measureText(opts.label, lSize) + 16);
          const lh = Math.round(lSize * 1.45);
          const lx = midX - lw / 2 + (opts.labelDx || 0);
          const ly = midY - lh / 2 + (opts.labelDy ?? -18);
          if (opts.labelBg && opts.labelBg !== 'none') {
            rect(`${aName} Label Bg`, lx, ly, lw, lh, opts.labelBg, 6, 'none', 0);
          }
          text(`${aName} Label`, opts.label, lx + 4, ly + (lh - lSize * 1.24) / 2, lw - 8, lSize, opts.labelColor || color, opts.labelBold !== false, 'center');
        }
      });
    }

    function polylineArrow(pName, points, opts = {}) {
      if (!Array.isArray(points) || points.length < 2) throw Error('polylineArrow 需要至少 2 个坐标点');
      const color = opts.color || '#112233';
      const sw = opts.sw ?? 2.8;
      const head = opts.head ?? 12;
      const dash = !!opts.dash;
      const pts = points.map(p => [...p]);
      const n = pts.length;
      const endAngle = Math.atan2(pts[n - 1][1] - pts[n - 2][1], pts[n - 1][0] - pts[n - 2][0]);
      const tip = [...pts[n - 1]];
      pts[n - 1] = [tip[0] - Math.cos(endAngle) * head * 0.65, tip[1] - Math.sin(endAngle) * head * 0.65];
      group(pName, () => {
        const d = 'M ' + pts.map(p => `${R(p[0])} ${R(p[1])}`).join(' L ');
        path(`${pName} Path`, d, 'none', color, sw, dash);
        sleekHead(`${pName} Head`, tip[0], tip[1], endAngle, head, color);
        if (opts.label) {
          const idx = Math.floor((n - 1) / 2);
          const mx = (points[idx][0] + points[idx + 1][0]) / 2 + (opts.labelDx || 0);
          const my = (points[idx][1] + points[idx + 1][1]) / 2 + (opts.labelDy ?? -18);
          const lSize = opts.labelSize || minFont;
          const lw = Math.ceil(measureText(opts.label, lSize) + 16);
          const lh = Math.round(lSize * 1.45);
          if (opts.labelBg && opts.labelBg !== 'none') rect(`${pName} Label Bg`, mx - lw / 2, my - lh / 2, lw, lh, opts.labelBg, 6, 'none', 0);
          text(`${pName} Label`, opts.label, mx - lw / 2 + 4, my - (lSize * 1.24) / 2, lw - 8, lSize, opts.labelColor || color, opts.labelBold !== false, 'center');
        }
      });
    }

    function stack3d(sName, x, y, w, h, count = 3, opts = {}) {
      const dx = opts.dx ?? 8, dy = opts.dy ?? 0;
      const fills = opts.fills || ['#C6EFE6', '#9FE0D3', '#6ECBB9'];
      const stroke = opts.stroke || 'none';
      const sw = opts.sw ?? (stroke === 'none' ? 0 : 1.6);
      const r = opts.r ?? 6;
      group(sName, () => {
        for (let i = 0; i < count; i++) {
          rect(`${sName} Layer ${i + 1}`, x + i * dx, y + i * dy, w, h, fills[i % fills.length], r, stroke, sw);
        }
        const topX = x + (count - 1) * dx, topY = y + (count - 1) * dy;
        if (opts.icon) {
          const isz = opts.iconSize || Math.min(w, h) * 0.58;
          iconInGroup(`${sName} Icon`, opts.icon, topX + (w - isz) / 2, topY + (h - isz) / 2, isz, opts.iconColor || '#112233');
        }
        if (opts.label) {
          const totalW = w + (count - 1) * Math.abs(dx);
          const lSize = opts.labelSize || minFont;
          const lw = Math.max(totalW + 24, Math.ceil(measureText(opts.label, lSize) + 12));
          const lx = x + totalW / 2 - lw / 2;
          text(`${sName} Label`, opts.label, lx, y + h + (count - 1) * Math.max(0, dy) + 8, lw, lSize, opts.labelColor || '#112233', opts.bold !== false, 'center');
        }
      });
    }

    function grid(gName, x, y, cols, rows, cellW, cellH, opts = {}) {
      const gap = opts.gap ?? 4;
      const stroke = opts.stroke || 'none';
      const sw = opts.sw ?? (stroke === 'none' ? 0 : 1.1);
      const r = opts.r ?? 4;
      const fills = opts.fills || null;
      const defFill = opts.defaultFill || '#EFEFED';
      group(gName, () => {
        for (let rr = 0; rr < rows; rr++) {
          for (let cc = 0; cc < cols; cc++) {
            const cx = x + cc * (cellW + gap), cy = y + rr * (cellH + gap);
            const f = typeof fills === 'function' ? fills(rr, cc) : Array.isArray(fills) ? (Array.isArray(fills[rr]) ? fills[rr][cc] : fills[(rr * cols + cc) % fills.length]) : defFill;
            rect(`${gName} ${rr}-${cc}`, cx, cy, cellW, cellH, f || defFill, r, stroke, sw);
          }
        }
        if (opts.label) {
          const totalW = cols * cellW + (cols - 1) * gap;
          const totalH = rows * cellH + (rows - 1) * gap;
          const lSize = opts.labelSize || minFont;
          const lw = Math.max(totalW + 16, Math.ceil(measureText(opts.label, lSize) + 12));
          const lx = x + totalW / 2 - lw / 2;
          const ly = opts.labelPos === 'top' ? y - lSize * 1.45 : y + totalH + 6;
          text(`${gName} Label`, opts.label, lx, ly, lw, lSize, opts.labelColor || '#112233', opts.bold !== false, 'center');
        }
      });
    }

    function legend(lName, x, y, items, opts = {}) {
      const size = opts.size || minFont;
      const gap = opts.gap ?? 26;
      const tc = opts.textColor || '#112233';
      let curX = x;
      group(lName, () => {
        items.forEach((it, idx) => {
          const kind = it.kind || 'rect';
          const sw = 22;
          if (kind === 'line' || kind === 'dash') {
            line(`${lName} Swatch ${idx + 1}`, curX, y + size * 0.62, curX + sw + 6, y + size * 0.62, it.color || '#112233', it.sw || 3.2, kind === 'dash');
            curX += sw + 12;
          } else if (kind === 'dot') {
            rect(`${lName} Swatch ${idx + 1}`, curX, y + 2, 14, 14, it.color || '#112233', 7, 'none', 0);
            curX += 20;
          } else if (kind === 'icon' && it.icon) {
            iconInGroup(`${lName} Icon ${idx + 1}`, it.icon, curX, y - 2, size + 6, it.color || tc);
            curX += size + 12;
          } else {
            rect(`${lName} Swatch ${idx + 1}`, curX, y + 1, 18, 16, it.color || '#CBE1FB', 4, it.stroke || 'none', it.stroke ? 1.2 : 0);
            curX += 24;
          }
          const lw = Math.ceil(measureText(it.label, size) + 8);
          text(`${lName} Label ${idx + 1}`, it.label, curX, y, lw, size, it.textColor || tc, it.bold !== false, 'left');
          curX += lw + gap;
        });
      });
    }

    function barChart(cName, x, y, w, h, items, opts = {}) {
      const maxV = opts.max || Math.max(...items.map(i => i.value), 1);
      const axisColor = opts.axisColor || '#112233';
      const size = opts.size || minFont;
      const labelH = opts.title ? 26 : 0;
      const botH = 28, leftPad = 14, rightPad = 12, topPad = labelH + 24;
      const plotW = w - leftPad - rightPad, plotH = h - topPad - botH;
      const gap = Math.max(8, Math.round(plotW * 0.08));
      const barW = Math.max(14, (plotW - gap * (items.length + 1)) / items.length);
      group(cName, () => {
        if (opts.bg) rect(`${cName} Bg`, x, y, w, h, opts.bg, 12, opts.border || 'none', opts.border ? 1.4 : 0);
        if (opts.title) text(`${cName} Title`, opts.title, x + 8, y + 4, w - 16, size + 2, '#112233', true, 'center');
        const baseY = y + topPad + plotH;
        line(`${cName} Axis X`, x + leftPad, baseY, x + w - rightPad, baseY, axisColor, 2.0);
        line(`${cName} Axis Y`, x + leftPad, y + topPad, x + leftPad, baseY, axisColor, 2.0);
        items.forEach((it, i) => {
          const bx = x + leftPad + gap + i * (barW + gap);
          const bh = Math.max(4, (it.value / maxV) * plotH);
          const by = baseY - bh;
          rect(`${cName} Bar ${i + 1}`, bx, by, barW, bh, it.color || '#246BCE', 5, 'none', 0);
          const vText = it.display ?? String(it.value);
          const vw = Math.max(barW + 10, Math.ceil(measureText(vText, size) + 8));
          text(`${cName} Val ${i + 1}`, vText, bx + barW / 2 - vw / 2, by - size * 1.35, vw, size, it.valColor || '#112233', true, 'center');
          const lw = Math.max(barW + 10, Math.ceil(measureText(it.label, size) + 8));
          text(`${cName} Cat ${i + 1}`, it.label, bx + barW / 2 - lw / 2, baseY + 5, lw, size, '#112233', true, 'center');
        });
      });
    }

    function build() {
      if (notices.size) c.scene.notices = [...notices];
      return S.validate(c.scene);
    }

    return {
      scene: c.scene,
      width,
      height,
      wireframe,
      minFont,
      // Anti-AI-slop first-class primitives
      island, bubble, badge, blockArrow, curvedArrow, sArrow, sleekHead, swatchRow,
      // Academic blocks
      group, zone, ribbon, box, pill, icon: iconInGroup, arrow, polylineArrow,
      stack3d, grid, legend, barChart, textLines,
      // Low-level primitives
      rect, oval, path, line, text,
      // Helpers
      mix, lighten, darken, contrastInk, measureText, wrapLines,
      usedIcons: () => [...usedIcons],
      build,
    };
  }

  const api = { create, mix, lighten, darken, contrastInk, measureText, wrapLines };
  globalThis.AtlasPrecision = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
